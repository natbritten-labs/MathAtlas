import * as THREE from 'three';
import type { Letter, Vec } from '@/lib/measure-theory/freegroup';
import { placeAt, turnMatrix, wordAt, wordTable } from '@/lib/measure-theory/doubling';
import { DUST_FRAGMENT, DUST_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX } from './shaders';

/** The first start is the one that the opening follows. None of them lies on the axis of a short word. */
export const STARTS: readonly Vec[] = ([
  [0.786, -0.438, -0.437], [0.31, 0.62, 0.72], [-0.71, 0.22, 0.67], [-0.28, -0.83, 0.48],
  [0.55, 0.77, -0.32], [-0.64, 0.58, -0.51], [0.17, -0.36, -0.92], [-0.93, -0.33, 0.14],
] as Vec[]).map(([x, y, z]) => { const n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; });
/** a⁻¹, b⁻¹, a, b, a⁻¹ in the order in which they are made: every place on this way is on the near side */
export const WALK: readonly Letter[] = [1, 3, 0, 2, 1];

/** The upright axis of a is y in the room. The axis of b lies level, half turned to the viewer. */
const TILT = (35 * Math.PI) / 180;
export const BASE = new THREE.Matrix3().set(Math.cos(TILT), Math.sin(TILT), 0, 0, 0, 1, Math.sin(TILT), -Math.cos(TILT), 0);

const PAINT = [[0.78, 0.014, 0.030], [0.33, 0.050, 0.60], [0.012, 0.38, 0.25], [1.05, 0.55, 0.030], [0.95, 0.85, 0.65]].map((c) => new THREE.Vector3(...c));
const matrixOf = (l: Letter, part: number) => new THREE.Matrix3().set(...(turnMatrix(l, part) as [number, number, number, number, number, number, number, number, number]));

export interface Grain { start: number; word: number; first: number }

/** The grains, shared by both clouds: every start, every word, in an order that favours no colour */
export function createDust(depth: number) {
  const table = wordTable(depth);
  const total = table.count * STARTS.length;
  const place = new Float32Array(3 * total);
  const word = new Uint8Array(4 * total);
  const seed = new Float32Array(total);
  const which = new Uint32Array(total);
  let state = 7;
  const random = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  const half = total / 2;
  for (let i = 0; i < total; i++) which[i] = i;
  // The two halves of the starting points stay apart, so that half of them can be drawn alone
  for (const from of [0, half]) for (let i = half - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const t = which[from + i]; which[from + i] = which[from + j]; which[from + j] = t;
  }
  for (let i = 0; i < total; i++) {
    const start = Math.floor(which[i] / table.count), w = which[i] % table.count;
    place.set(placeAt(table, w, STARTS[start]), 3 * i);
    word[4 * i] = table.first[w];
    word[4 * i + 1] = w ? table.first[table.rest[w]] : 4;
    word[4 * i + 2] = table.length[w];
    word[4 * i + 3] = start;
    seed[i] = random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(place, 3));
  geometry.setAttribute('aWord', new THREE.BufferAttribute(word, 4));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

  const clouds = [0, 1].map(() => {
    const own = {
      uTurn: { value: [0, 1, 2, 3].map(() => new THREE.Matrix3()) }, uLie: { value: [0, 1, 2, 3].map(() => new THREE.Matrix3()) },
      uAt: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uShow: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
      uInk: { value: PAINT }, uGrow: { value: depth }, uStarts: { value: STARTS.length },
    };
    return own;
  });
  return {
    table, total, geometry, clouds,
    points(shared: Record<string, THREE.IUniform>): THREE.Points[] {
      return clouds.flatMap((own) => [-1, 1].map((side) => {
        const p = new THREE.Points(geometry, new THREE.ShaderMaterial({
          vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms: { ...shared, ...own, uSide: { value: side } },
          transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        }));
        p.frustumCulled = false;
        p.renderOrder = side < 0 ? 2 : 4;
        return p;
      }));
    },
    /** Set one piece: turned by its own letter, back, by this part, and carried to `at` */
    pose(cloud: number, l: Letter, spin: THREE.Matrix3, part: number, at: THREE.Vector3Tuple, alpha: number, flush: number, gold: number) {
      const own = clouds[cloud];
      const lie = own.uLie.value[l].copy(BASE).multiply(matrixOf((l ^ 1) as Letter, part));
      own.uTurn.value[l].copy(spin).multiply(lie);
      own.uAt.value[l].set(...at);
      own.uShow.value[l].set(alpha, flush, gold, 0);
    },
    /** The grain of a cloud that is seen nearest to a place of the screen, if one is near */
    nearest(cloud: number, x: number, y: number, within: number, camera: THREE.PerspectiveCamera, size: { w: number; h: number }): Grain | null {
      const own = clouds[cloud];
      const m = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
      let best = within * within, found = -1;
      const count = Math.min(total, geometry.drawRange.count);
      for (let i = 0; i < count; i++) {
        if (word[4 * i + 2] > own.uGrow.value || word[4 * i + 3] >= own.uStarts.value) continue;
        const l = word[4 * i] % 4;
        if (own.uShow.value[l].x < 0.3) continue;
        const t = own.uTurn.value[l].elements, at = own.uAt.value[l];
        const [p, q, r] = [place[3 * i], place[3 * i + 1], place[3 * i + 2]];
        const nx = t[0] * p + t[3] * q + t[6] * r, ny = t[1] * p + t[4] * q + t[7] * r, nz = t[2] * p + t[5] * q + t[8] * r;
        const wx = at.x + nx, wy = at.y + ny, wz = at.z + nz;
        if (nx * (camera.position.x - wx) + ny * (camera.position.y - wy) + nz * (camera.position.z - wz) < 0) continue;
        const k = m[3] * wx + m[7] * wy + m[11] * wz + m[15];
        const dx = ((m[0] * wx + m[4] * wy + m[8] * wz + m[12]) / k * 0.5 + 0.5) * size.w - x;
        const dy = (0.5 - (m[1] * wx + m[5] * wy + m[9] * wz + m[13]) / k * 0.5) * size.h - y;
        // A place reached early is drawn larger, and easier to hit
        const far = (dx * dx + dy * dy) * (0.25 + 0.75 * Math.min(1, word[4 * i + 2] / 6));
        if (far < best) { best = far; found = i; }
      }
      return found < 0 ? null : { start: word[4 * found + 3], word: which[found] % table.count, first: word[4 * found] };
    },
  };
}

const STEPS = 150;
/** The way of one point, turn after turn, drawn on the sphere */
export function createThread(shared: Record<string, THREE.IUniform>) {
  const geometry = new THREE.BufferGeometry();
  const most = 10;
  const place = new Float32Array(3 * (most * STEPS + most + 2)), along = new Float32Array(2 * (most * STEPS + most + 2));
  geometry.setAttribute('position', new THREE.BufferAttribute(place, 3));
  geometry.setAttribute('aAlong', new THREE.BufferAttribute(along, 2));
  const own = { uTurnAll: { value: new THREE.Matrix3() }, uMiddle: { value: new THREE.Vector3() }, uInk: { value: PAINT }, uLetters: { value: new Array<number>(10).fill(4) }, uDone: { value: 0 }, uAlpha: { value: 0 } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    vertexShader: THREAD_VERTEX, fragmentShader: THREAD_FRAGMENT, uniforms: { ...shared, ...own },
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  points.frustumCulled = false;
  points.renderOrder = 6;
  let stops: THREE.Vector3[] = [];
  let letters: readonly Letter[] = [];
  const at = (t: number) => {
    const k = Math.min(Math.floor(t), letters.length);
    return k === letters.length ? stops[k] : stops[k].clone().applyMatrix3(matrixOf(letters[k], t - k));
  };
  return {
    points, own,
    get turns() { return letters.length; },
    /** Letters in the order in which the turns are made */
    lay(start: Vec, made: readonly Letter[]) {
      letters = made;
      stops = [new THREE.Vector3(...start)];
      for (const l of made) stops.push(stops[stops.length - 1].clone().applyMatrix3(matrixOf(l, 1)));
      let i = 0;
      const put = (p: THREE.Vector3, t: number, kind: number) => { place.set([p.x, p.y, p.z], 3 * i); along.set([t, kind], 2 * i); i++; };
      for (let s = 0; s < made.length * STEPS; s++) put(at(s / STEPS), s / STEPS, 0);
      stops.forEach((p, k) => put(p, k, 1));
      put(stops[0], 0, 2);
      geometry.setDrawRange(0, i);
      own.uLetters.value = Array.from({ length: 10 }, (_, k) => (k && k <= made.length ? made[k - 1] : 4));
      for (const name of ['position', 'aAlong']) geometry.attributes[name].needsUpdate = true;
    },
    /** Move the bright head to where the point is after `done` turns */
    head(done: number) {
      if (!stops.length) return;
      own.uDone.value = done;
      const p = at(Math.min(done, letters.length));
      place.set([p.x, p.y, p.z], 3 * (geometry.drawRange.count - 1));
      geometry.attributes.position.needsUpdate = true;
    },
  };
}
/** The turns of a word in the order in which they are made */
export const made = (table: ReturnType<typeof wordTable>, word: number) => wordAt(table, word).reverse();
