import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { kaleidoscope, type Kaleidoscope } from '@/lib/group-theory/petals';
import { cross, solid, unit, type Vec } from '@/lib/group-theory/solids';
import { EDGE_FRAGMENT, EDGE_VERTEX, LAMP_FRAGMENT, LAMP_VERTEX, PETAL_FRAGMENT, PETAL_VERTEX } from './shaders';

const PHI = (1 + Math.sqrt(5)) / 2;
/** In turn: the group, and what to say when it opens */
const GROUPS: { make: () => Kaleidoscope; words: string }[] = [
  { make: () => kaleidoscope('icosahedron', [0, 1, PHI]), words: 'Back to the 60 turns of an icosahedron.' },
  { make: () => kaleidoscope('octahedron', [0, 0, 1]), words: 'The same strokes, copied by the 24 turns of a cube.' },
  { make: () => kaleidoscope('tetrahedron', [1, 1, 1]), words: 'Now just the 12 turns of a tetrahedron.' },
  { make: () => kaleidoscope('icosahedron', [0, 1, PHI], true), words: 'The icosahedron again, with mirrors as well as turns. That makes 120 copies.' },
];
/** The petal is drawn, copied round its corner, and then copied everywhere. In seconds. */
const DRAWN = 4;
const ROUND = 5.2;
const EVERYWHERE = 10.5;
const FOLD = 1.3;

const POINTS = 64;
/** The petals that move by themselves, and then the visitor's own strokes */
const OWN = 3;
const YOURS = 4;
const SHELL = 1.36;
const COLOURS: [string, string, string][] = [
  ['#ff1f5a', '#ff7a2e', '#6a2cff'], ['#ffb02e', '#ff3d7f', '#2f7dff'], ['#ffe08a', '#ffd257', '#8ff0ff'],
  ['#ffd166', '#fff1c4', '#ff8a5c'], ['#5ef0d0', '#d5fff2', '#5aa9ff'], ['#ff7eb6', '#ffe0ef', '#b388ff'], ['#7cc4ff', '#eaf6ff', '#8affc1'],
];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.35, radius: 0.6, threshold: 0.55 }, sharpness: { max: 1.75, min: 0.8 }, samples: 4,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;

  const values = new Float32Array(POINTS * (OWN + YOURS) * 4);
  const points = new THREE.DataTexture(values, POINTS, OWN + YOURS, THREE.RGBAFormat, THREE.FloatType);
  points.minFilter = points.magFilter = THREE.NearestFilter;
  const shared = {
    uPoints: { value: points }, uGo: { value: new THREE.Vector2(0, 0) }, uSpin: { value: new THREE.Matrix3() },
    uOpen: { value: 1 }, uLight: { value: 1 }, uLamp: { value: 0 },
  };

  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  // A strip: x runs along the stroke, and y across it from −1 to 1
  const [long, wide] = small ? [56, 6] : [84, 8];
  const shape: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= long; i++) for (let j = 0; j <= wide; j++) {
    shape.push(i / long, (2 * j) / wide - 1, 0);
    if (!i || !j) continue;
    const k = i * (wide + 1) + j;
    faces.push(k - wide - 2, k - wide - 1, k, k - wide - 2, k, k - 1);
  }
  const petal = new THREE.InstancedBufferGeometry();
  petal.setAttribute('position', new THREE.Float32BufferAttribute(shape, 3));
  petal.setIndex(faces);
  const strokes = COLOURS.map(([from, to, far], i) => {
    const mesh = new THREE.Mesh(petal, new THREE.ShaderMaterial({
      vertexShader: PETAL_VERTEX, fragmentShader: PETAL_FRAGMENT, side: THREE.DoubleSide, ...glow,
      uniforms: {
        ...shared, uRow: { value: i }, uCount: { value: i < OWN ? POINTS : 2 }, uDrawn: { value: 1 }, uWide: { value: i < OWN ? 1 : 0 },
        uFrom: { value: new THREE.Color(from) }, uGlow: { value: i < OWN ? 1.7 : 1.5 }, uSheer: { value: i < OWN ? 0.16 : 0.6 }, uThreads: { value: i < OWN ? [11, 8, 5][i] : 4 }, uTo: { value: new THREE.Color(to) }, uFar: { value: new THREE.Color(far) },
      },
    }));
    mesh.frustumCulled = false;
    mesh.visible = i < OWN;
    scene.add(mesh);
    return mesh;
  });
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: LAMP_VERTEX, fragmentShader: LAMP_FRAGMENT, uniforms: shared, ...glow,
  }));
  lamp.frustumCulled = false;
  const frame = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    vertexShader: EDGE_VERTEX, fragmentShader: EDGE_FRAGMENT, uniforms: { uSpin: shared.uSpin, uSize: { value: 1.5 }, uSeen: { value: 0 } }, ...glow,
  }));
  frame.frustumCulled = false;
  scene.add(lamp, frame);

  let which = 0;
  let group = GROUPS[0].make();
  let [ex, ey]: [Vec, Vec] = [[1, 0, 0], [0, 1, 0]];
  const choose = () => {
    group = GROUPS[which].make();
    petal.setAttribute('aTurn', new THREE.InstancedBufferAttribute(new Float32Array(group.copies.flatMap((c) => [...c.axis, c.angle])), 4));
    petal.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(group.copies.flatMap((c) => [c.flip, c.wait, c.hue])), 3));
    petal.instanceCount = group.copies.length;
    ex = unit(cross(group.corner, Math.abs(group.corner[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]));
    ey = cross(group.corner, ex);
    const s = solid(group.name === 'octahedron' ? 'cube' : group.name);
    frame.geometry.setAttribute('position', new THREE.Float32BufferAttribute(s.edges.flatMap(([a, b]) => [...s.corners[a], ...s.corners[b]]), 3));
  };
  choose();

  /** The petals that move by themselves: each starts near the corner and winds away from it, always changing a little */
  const grow = (t: number, held: number) => {
    const wedge = Math.PI / group.about;
    // Fewer corners are further apart, and leave each flower more room
    const room = { 5: 1, 4: 1.35, 3: 1.6 }[group.about] ?? 1;
    for (let k = 0; k < OWN; k++) {
      const a = t * 0.11 + k * 2.1;
      // The outer petals open far enough to meet the next flower, and draw back again
      const reach = ([0.60, 0.42, 0.25][k] + [0.16, 0.08, 0.03][k] * Math.sin(a * 1.3 - 0.6)) * room;
      const wind = [0.75, -0.8, 0.6][k] * Math.sin(a * 0.9 + 0.8);
      const bend = 0.35 * Math.sin(a * 0.71 + k);
      const arch = [0.20, 0.16, 0.10][k] + 0.06 * Math.sin(a * 1.1);
      const base = [1.0, 1.06, 1.10][k];
      for (let i = 0; i < POINTS; i++) {
        const s = i / (POINTS - 1);
        const tilt = 0.035 + reach * Math.pow(s, 0.85);
        const angle = wedge * (k * 0.67) + wind * s * s + bend * Math.sin(Math.PI * s);
        const r = (base + arch * Math.sin(Math.PI * Math.pow(s, 0.8)) + [0.06, 0.12, 0.16][k] * s) * (1 - 0.24 * held);
        const [u, v, w] = [r * Math.sin(tilt) * Math.cos(angle), r * Math.sin(tilt) * Math.sin(angle), r * Math.cos(tilt)];
        const o = (k * POINTS + i) * 4;
        for (let j = 0; j < 3; j++) values[o + j] = ex[j] * u + ey[j] * v + group.corner[j] * w;
        values[o + 3] = [0.20, 0.125, 0.066][k] * (0.35 + 0.9 * s) * Math.sqrt(room);
      }
    }
  };

  // ---- the visitor's strokes
  interface Stroke { path: Vec[]; born: number; }
  const yours: (Stroke | null)[] = Array(YOURS).fill(null);
  let pen = -1;
  let last = -1e3; // when the finger last moved, by the room's clock and by the wall's
  let lastMove = -1e3;
  let held = 0;    // how far the first petals have drawn in to make room
  const spin = new THREE.Quaternion();
  const store = (i: number) => {
    const { path } = yours[i]!;
    path.forEach((p, j) => { values.set(p, ((OWN + i) * POINTS + j) * 4); values[((OWN + i) * POINTS + j) * 4 + 3] = 0.06; });
    strokes[OWN + i].material.uniforms.uCount.value = path.length;
    strokes[OWN + i].visible = path.length > 2;
  };
  /** The place on the shell under the finger, before any turning */
  const under = (x: number, y: number): Vec => {
    const ray = new THREE.Vector3((2 * x) / size.w - 1, 1 - (2 * y) / size.h, 0.5).unproject(camera).sub(camera.position).normalize();
    const middle = -camera.position.dot(ray);
    const miss = camera.position.lengthSq() - middle * middle;
    const at = camera.position.clone().addScaledVector(ray, middle - Math.sqrt(Math.max(0, SHELL * SHELL - miss)));
    at.setLength(SHELL).applyQuaternion(spin.clone().invert());
    return [at.x, at.y, at.z];
  };

  // Turn the first corner to the front, a little above the middle
  spin.setFromUnitVectors(new THREE.Vector3(...group.corner), new THREE.Vector3(0.10, 0.12, 1).normalize());
  const drift = new THREE.Vector2();
  let skip = 0;
  let now = 0;
  let folding = -1;
  let opened = -1; // when the present group began to open, or −1 for the first
  stage.run((dt, clock) => {
    now = clock + skip;
    if (folding >= 0 && (now - folding > FOLD || calm)) {
      which = (which + 1) % GROUPS.length;
      choose();
      folding = -1;
      opened = now;
      say(GROUPS[which].words);
    }
    const go = shared.uGo.value;
    if (calm) go.set(1, 1);
    else if (folding >= 0) go.set(1, 1).multiplyScalar(1 - smooth((now - folding) / FOLD));
    else if (opened >= 0) go.set((now - opened) / 1.2, (now - opened - 0.5) / 3);
    else go.set((now - ROUND) / 2.6, (now - EVERYWHERE) / 4.2);
    go.clampScalar(0, 1);

    const drawing = now - last < 0.25;
    held += ((yours.some(Boolean) ? 1 : 0) - held) * (1 - Math.exp(-dt * 2));
    grow(calm ? 11 : now, held);
    points.needsUpdate = true;
    const first = calm ? 1 : smooth(now / DRAWN);
    strokes.forEach((s, i) => {
      if (i < OWN) {
        s.material.uniforms.uDrawn.value = calm ? 1 : Math.max(0.001, smooth((now - i * 0.7) / (DRAWN - 1)));
        s.material.uniforms.uWide.value = 1 - 0.25 * held;
      } else if (yours[i - OWN]) s.material.uniforms.uWide.value = calm ? 1 : Math.min(1, (now - yours[i - OWN]!.born) * 3);
    });
    shared.uLamp.value = first * (0.35 + 0.65 * go.y) * (calm ? 1 : 1 + 0.06 * Math.sin(now * 1.7));
    const since = opened >= 0 ? now - opened : now - EVERYWHERE + 1;
    frame.material.uniforms.uSeen.value = calm ? 0 : 0.42 * smooth(since / 1.5) * (1 - smooth((since - 6) / 3)) * (folding >= 0 ? 0 : 1);

    // Turning slowly by itself, and slower while you draw
    const pace = calm ? 0 : (drawing ? 0.05 : 0.16) * smooth((now - EVERYWHERE) / 4);
    const step = new THREE.Quaternion().setFromEuler(new THREE.Euler(drift.y * dt + pace * 0.35 * dt, drift.x * dt + pace * dt, 0));
    spin.premultiply(step).normalize();
    drift.multiplyScalar(Math.exp(-dt * 3));
    shared.uSpin.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(spin));

    const portrait = Math.max(1, 0.8 / camera.aspect);
    const near = 3.3 + (5.5 - 3.3) * (calm || opened >= 0 ? 1 : smooth((now - ROUND) / (EVERYWHERE + 3 - ROUND)));
    camera.position.set(0, 0.0, near * portrait);
    camera.lookAt(0, 0.27 * portrait, 0);
    camera.updateMatrixWorld();
  });

  return {
    drag(dx, dy, at) {
      if (!at) { drift.set(dx * 0.03, dy * -0.03); if (calm) spin.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * -0.005, dx * 0.005, 0))); return; }
      if (folding >= 0) return;
      if (!calm && opened < 0 && now < EVERYWHERE + 4.2) skip += EVERYWHERE + 4.2 - now;
      const time = performance.now() / 1000;
      if (time - lastMove > 0.3 || pen < 0) {
        pen = (pen + 1) % YOURS;
        yours[pen] = { path: [], born: now };
      }
      lastMove = time;
      last = now;
      const stroke = yours[pen]!;
      let p = under(at.x, at.y);
      const before = stroke.path[stroke.path.length - 1];
      if (before) {
        // Take the shake out of the hand
        p = unit([0, 1, 2].map((j) => before[j] * 0.45 + p[j] * 0.55) as unknown as Vec).map((v) => v * SHELL) as unknown as Vec;
        if (Math.hypot(p[0] - before[0], p[1] - before[1], p[2] - before[2]) < 0.02) return;
      }
      stroke.path.push(p);
      if (stroke.path.length === POINTS) stroke.path = stroke.path.filter((_, i) => i % 2 === 0 || i === POINTS - 1);
      store(pen);
    },
    tap() {
      if (folding >= 0) return;
      if (!calm && opened < 0 && now < EVERYWHERE + 4.2) { skip += EVERYWHERE + 4.2 - now; return; }
      folding = now;
    },
    dispose() {
      points.dispose();
      stage.dispose();
    },
  };
}
