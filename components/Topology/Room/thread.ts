/** Gold thread: tied round the handle with its ends on the table, and a loose loop laid on the glaze */
import * as THREE from 'three';
import { DEPTH_FRAGMENT, THREAD_DEPTH_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX } from './shaders';
import { MIRROR, SHADE } from './piece';

const SIDES = 7;

/** One length of thread, whose path can change from picture to picture */
function strand(points: number, closed: boolean, shared: Record<string, THREE.IUniform>) {
  const rings = closed ? points + 1 : points;
  const geometry = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(3 * rings * SIDES), 3).setUsage(THREE.DynamicDrawUsage);
  const normal = new THREE.BufferAttribute(new Float32Array(3 * rings * SIDES), 3).setUsage(THREE.DynamicDrawUsage);
  const twist = new THREE.BufferAttribute(new Float32Array(2 * rings * SIDES), 2).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', at);
  geometry.setAttribute('normal', normal);
  geometry.setAttribute('aTwist', twist);
  const index: number[] = [];
  for (let i = 0; i + 1 < rings; i++) for (let k = 0; k < SIDES; k++) {
    const [a, b] = [i * SIDES + k, i * SIDES + ((k + 1) % SIDES)];
    index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
  }
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: THREAD_VERTEX, fragmentShader: THREAD_FRAGMENT, uniforms: { ...shared } }));
  const shade = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: THREAD_DEPTH_VERTEX, fragmentShader: DEPTH_FRAGMENT }));
  mesh.frustumCulled = shade.frustumCulled = false;
  mesh.layers.enable(MIRROR);
  shade.layers.set(SHADE);
  const group = new THREE.Group();
  group.add(mesh, shade);
  const [t, u, v] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    group,
    lay(path: ArrayLike<number>, radius: number) {
      let along = 0;
      u.set(0.3, 0.9, 0.3);
      for (let i = 0; i < rings; i++) {
        const o = 3 * (i % points);
        const [p, q] = closed ? [3 * ((i + points - 1) % points), 3 * ((i + 1) % points)] : [3 * Math.max(0, i - 1), 3 * Math.min(points - 1, i + 1)];
        t.set(path[q] - path[p], path[q + 1] - path[p + 1], path[q + 2] - path[p + 2]);
        if (i) along += Math.hypot(path[o] - path[p], path[o + 1] - path[p + 1], path[o + 2] - path[p + 2]);
        t.normalize();
        u.addScaledVector(t, -u.dot(t)).normalize();
        v.crossVectors(t, u);
        for (let k = 0; k < SIDES; k++) {
          const a = (2 * Math.PI * k) / SIDES;
          const [c, s] = [Math.cos(a), Math.sin(a)];
          const [nx, ny, nz] = [c * u.x + s * v.x, c * u.y + s * v.y, c * u.z + s * v.z];
          normal.setXYZ(i * SIDES + k, nx, ny, nz);
          at.setXYZ(i * SIDES + k, path[o] + radius * nx, path[o + 1] + radius * ny, path[o + 2] + radius * nz);
          twist.setXY(i * SIDES + k, along, a);
        }
      }
      at.needsUpdate = normal.needsUpdate = twist.needsUpdate = true;
    },
  };
}

/** Points on a closed loop */
export const LOOP = 72;
const KNOT = 90;
const TAIL = 80;
const RADIUS = 0.0085;

/** Where a tail goes: down from the knot, over the bend where it meets the table, and on along it in curls */
function tail(from: THREE.Vector3, side: number): Float64Array {
  const out = new Float64Array(3 * TAIL);
  const step = (1.35 + 0.18 * side) / (TAIL - 1);
  const drop = Math.max(0.05, from.y - RADIUS);
  const bend = Math.min(0.12, drop * 0.6);
  let [x, y, z] = [from.x, from.y, from.z];
  let way = 0.16 * side + 0.35; // direction along the table
  for (let i = 0; i < TAIL; i++) {
    out.set([x, y, z], 3 * i);
    const s = i * step;
    // How steeply it falls here
    const angle = (Math.PI / 2) * (s < drop - bend ? 1 : Math.max(0, 1 - (s - drop + bend) / (bend * 1.55)));
    way += step * (side * 1.9 * Math.sin(s * 5.2 + side) + 0.9 * side);
    const across = Math.cos(angle) + (0.1 + 0.06 * side * Math.sin(s * 6)) * Math.sin(angle);
    x += step * across * Math.cos(way);
    y = Math.max(RADIUS, y - step * Math.sin(angle));
    z += step * across * Math.sin(way);
  }
  return out;
}

export function makeThread(shared: Record<string, THREE.IUniform>) {
  const loop = strand(LOOP, true, shared);
  const knot = strand(KNOT, true, shared);
  const tails = [strand(TAIL, false, shared), strand(TAIL, false, shared)];
  const second = strand(LOOP, true, shared);
  const group = new THREE.Group();
  group.add(loop.group, knot.group, tails[0].group, tails[1].group, second.group);
  second.group.visible = false;
  const p = new THREE.Vector3();
  return {
    group,
    /** `path` is the loop round the handle; its first point is where it is tied */
    tie(path: Float64Array) {
      loop.lay(path, RADIUS);
      const tight = 0.021;
      p.set(path[0], path[1], path[2]);
      const out = p.clone().sub(new THREE.Vector3(path[(LOOP / 2) * 3], path[(LOOP / 2) * 3 + 1], path[(LOOP / 2) * 3 + 2])).normalize();
      p.addScaledVector(out, 0.012);
      const wound = new Float64Array(3 * KNOT);
      for (let i = 0; i < KNOT; i++) {
        const a = (2 * Math.PI * i) / KNOT;
        // A trefoil, drawn small and tight
        const r = tight * (0.75 + 0.4 * Math.cos(3 * a));
        wound.set([p.x + r * Math.cos(2 * a) * 0.8, p.y + r * Math.sin(2 * a), p.z + tight * 0.55 * Math.sin(3 * a) + r * 0.3 * Math.cos(2 * a)], 3 * i);
      }
      knot.lay(wound, RADIUS * 0.95);
      tails.forEach((t, i) => t.lay(tail(p, i ? 1 : -1), RADIUS * 0.9));
    },
    /** The loose loop, or null once it has shrunk away */
    loose(path: Float64Array | null, fade: number) {
      second.group.visible = !!path;
      if (path) second.lay(path, RADIUS * Math.min(1, fade));
    },
  };
}
