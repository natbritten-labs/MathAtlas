import * as THREE from 'three';
import { toSofa, type Cut, type Pose } from '@/lib/frontier-geometry/hallway';
import { pathAngle, type Point, type SofaPath } from '@/lib/frontier-geometry/sofa';
import type { Shared } from './building';
import { THREAD_FRAGMENT, THREAD_VERTEX } from './shaders';

/** Every how many of the path's angles a wall leaves a thread behind */
const EVERY = 4;
/** Height of the threads over the floor */
const Z = 0.055;
const REACH = 0.42;
const TRACK = 97;

/** Fine lines of light: every wall where it stood as the corridor turned, the track of the corner, and where the sofa touches */
export function createThreads(scene: THREE.Scene, shared: Shared) {
  const own = { uShare: { value: 0 }, uSeen: { value: 0 }, uPixel: { value: 0.003 } };
  const material = (more: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({
    vertexShader: THREAD_VERTEX, fragmentShader: THREAD_FRAGMENT, uniforms: { ...shared, ...more },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
  });
  const line = (m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
    return mesh;
  };
  const walls = line(material(own));
  const trackSeen = { value: 0 };
  const track = line(material({ uShare: { value: 9 }, uSeen: trackSeen, uPixel: own.uPixel }));

  const build = (mesh: THREE.Mesh, lines: { a: Point; b: Point; from: number; to: number; at: number; kind: number }[]) => {
    const [position, thread, side, index]: number[][] = [[], [], [], []];
    for (const { a, b, from, to, at, kind } of lines) {
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, n = position.length / 3;
      for (const [p, f] of [[a, from], [b, to]] as const) for (const s of [-1, 1]) {
        position.push(p.x, p.y, Z);
        thread.push(f, s, at, kind);
        side.push(-(b.y - a.y) / l, (b.x - a.x) / l);
      }
      index.push(n, n + 1, n + 3, n, n + 3, n + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('aThread', new THREE.Float32BufferAttribute(thread, 4));
    g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 2));
    g.setIndex(index);
    mesh.geometry.dispose();
    mesh.geometry = g;
  };

  const spots = new THREE.BufferGeometry();
  spots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  spots.setDrawRange(0, 0);
  const spotSeen = { value: 0 }, spotSize = { value: 30 };
  const points = new THREE.Points(spots, new THREE.ShaderMaterial({
    uniforms: { uSeen: spotSeen, uSize: spotSize },
    vertexShader: 'uniform float uSize; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = uSize; }',
    fragmentShader: `uniform float uSeen; void main() {
      vec2 p = (gl_PointCoord - 0.5) * 2.0; float r = length(p);
      float ring = smoothstep(0.12, 0.0, abs(r - 0.52)), dot = smoothstep(0.24, 0.14, r), halo = exp(-r * r * 5.0) * smoothstep(1.0, 0.7, r);
      gl_FragColor = vec4(vec3(1.0, 0.74, 0.36) * (dot * 2.2 + ring * 0.55 + halo * 0.35) * uSeen, 1.0); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
  }));
  points.frustumCulled = false;
  points.renderOrder = 4;
  scene.add(points);

  // Studs where the pieces of Gerver's outline meet
  const studs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0125, 12, 8), new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vN; void main() { vN = normal; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vN; void main() { vec3 n = normalize(vN); gl_FragColor = vec4(vec3(1.0, 0.66, 0.26) * (0.35 + 0.45 * n.z + 1.5 * pow(max(0.0, dot(n, vec3(-0.35, 0.35, 0.87))), 20.0)), 1.0); }',
  }), 18);
  studs.frustumCulled = false;
  scene.add(studs);
  const matrix = new THREE.Matrix4();

  return {
    stud(places: { x: number; y: number; z: number }[]) {
      studs.count = places.length;
      places.forEach((p, i) => studs.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z)));
      studs.instanceMatrix.needsUpdate = true;
    },
    share: own.uShare, seen: own.uSeen, trackSeen, spotSeen,
    pixel(onFloor: number, buffer: number) { own.uPixel.value = onFloor; spotSize.value = buffer; },
    /** Threads for every position of the corridor: near the sofa for the outer walls, and out to the front for the inner ones */
    weave(path: SofaPath, cut: Cut) {
      const N = path.length - 1, lines: Parameters<typeof build>[1] = [];
      for (let i = 0; i <= N; i += EVERY) {
        const t = pathAngle(i, path), c = path[i], pose: Pose = { corner: c, angle: t };
        const [d, n] = [{ x: Math.cos(t), y: Math.sin(t) }, { x: -Math.sin(t), y: Math.cos(t) }];
        let [far, high] = [{ x: 0, y: 0, v: -Infinity }, { x: 0, y: 0, v: -Infinity }];
        cut.x.forEach((x, k) => {
          const y = cut.hi[k], u = d.x * x + d.y * y, v = n.x * x + n.y * y;
          if (u > far.v) far = { x, y, v: u };
          if (v > high.v) high = { x, y, v };
        });
        const at = i / N;
        for (const [p, q] of [[far, n], [high, d]] as const) {
          // No lower than the front, where the sofa ends
          const down = Math.abs(q.y) > 1e-6 ? Math.min(REACH, (p.y - cut.base) / Math.abs(q.y)) : REACH;
          const [l, r] = q.y > 0 ? [down, REACH] : [REACH, down];
          lines.push({ a: { x: p.x - q.x * l, y: p.y - q.y * l }, b: { x: p.x + q.x * r, y: p.y + q.y * r }, from: -l / REACH, to: r / REACH, at, kind: 0 });
        }
        for (const h of [{ x: 0, y: -1 }, { x: -1, y: 0 }]) {
          const end = toSofa(h, pose), down = c.y - end.y;
          if (down < 1e-3) continue;
          const k = Math.min(1.2, Math.max(0, (c.y - cut.base) / down));
          if (k > 0.02) lines.push({ a: c, b: toSofa({ x: h.x * k, y: h.y * k }, pose), from: 0, to: 0.85, at, kind: 0 });
        }
      }
      build(walls, lines);
    },
    follow(path: SofaPath) {
      const lines: Parameters<typeof build>[1] = [];
      for (let k = 1; k < TRACK; k++) {
        if (k % 4 > 1) continue;
        const [a, b] = [k - 1, k].map((j) => path[Math.round((j / (TRACK - 1)) * (path.length - 1))]);
        if (Math.hypot(a.x - b.x, a.y - b.y) > 1e-5) lines.push({ a, b, from: 0, to: 0, at: 8.97, kind: 1 });
      }
      build(track, lines);
    },
    touch(places: Point[]) {
      const p = spots.attributes.position as THREE.BufferAttribute;
      const n = Math.min(6, places.length);
      for (let i = 0; i < n; i++) p.setXYZ(i, places[i].x, places[i].y, Math.max(places[i].x, places[i].y) > 0.5 ? 0.35 : 0.11);
      p.needsUpdate = true;
      spots.setDrawRange(0, n);
    },
  };
}
