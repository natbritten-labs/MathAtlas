import * as THREE from 'three';
import { mulberry32 } from '@/lib/supply-and-demand/markets';
import { ANCHOR, BROAD, edgeBelow, levelAt, placeOnLevel, SHARP, STEP, SWAY, SWING, terraceAt, terraces } from '@/lib/consumer-choice/terraces';

/** Above this level the terraces end and the wood begins */
const TOP = 16.52;
/** How wide a pool is between one cross bank and the next */
const POOL = 11;
const HALF = Math.SQRT1_2;

/** The height of the ground for a level. Any other rising curve would rank the baskets the same way. */
export const rise = (level: number) => 0.30 * level + 0.006 * level * level;

/** From a basket (cups, strides) and a height to the room: cups to the right, the other good to the left, and both away from the eye */
export const toRoom = (x: number, z: number, high: number, out = new THREE.Vector3()) => out.set((x - z) * HALF, high, -(x + z) * HALF);
export const fromRoom = (p: THREE.Vector3): [number, number] => [(p.x - p.z) * HALF, (-p.x - p.z) * HALF];

/** The ground under a basket: flat on a terrace, with the banks a little sloped */
export function groundAt(bend: number, best: number, x: number, z: number): number {
  const level = levelAt(bend, x, z);
  const { from, to } = terraceAt(level, best);
  const climb = Math.min(1, Math.max(0, 1 - (to - level) / 0.07));
  return rise(from) + (rise(to) - rise(from)) * climb;
}

/** The same in the shaders */
export const LAND_GLSL = /* glsl */ `
  uniform float uBend;
  uniform float uBest;
  const float TOP = ${TOP.toFixed(2)};
  const float STEP = ${STEP.toFixed(3)}, ANCHOR = ${ANCHOR.toFixed(3)}, BROAD = ${BROAD.toFixed(3)}, POOL = ${POOL.toFixed(2)};
  float rise(float u) { return 0.30 * u + 0.006 * u * u; }
  float level(vec2 b) {
    float s = max(min(b.x, b.y), 0.0), l = max(b.x, b.y);
    if (uBend <= -${SHARP}) return s;
    if (uBend >= ${SHARP}) return 0.5 * (s + l);
    if (abs(uBend) < 1e-3) return sqrt(s * max(l, 0.0));
    float rho = uBend > 0.0 ? uBend : uBend / (1.0 + uBend);
    float e = pow(0.5 * (1.0 + pow(max(s / max(l, 1e-6), 1e-7), abs(rho))), 1.0 / rho);
    return rho < 0.0 ? s * e : l * e;
  }
  /** The way the level grows, for cups and for the other good */
  vec2 uphill(vec2 b, float u) {
    if (uBend <= -${SHARP}) return b.x < b.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    if (uBend >= ${SHARP}) return vec2(0.5);
    float rho = uBend > 0.0 ? uBend : uBend / (1.0 + uBend);
    return 0.5 * pow(clamp(vec2(u) / max(b, 1e-4), 1e-5, 1e5), vec2(1.0 - rho));
  }
  float edge(float k) { return ANCHOR + STEP * (k + ${SWAY} * sin(${SWING} * k)); }
  float edgeBelow(float u) {
    float k = floor((u - ANCHOR) / STEP) + 1.0;
    for (int i = 0; i < 3; i++) if (edge(k) > u + 1e-5) k -= 1.0;
    return k;
  }
  vec2 terrace(float u) {
    float top = uBest + BROAD;
    if (u >= uBest && u < top) return vec2(uBest, top);
    float k = edgeBelow(u);
    vec2 t = vec2(max(edge(k), 0.0), edge(k + 1.0));
    return u < uBest ? vec2(t.x, min(t.y, uBest)) : vec2(max(t.x, top), t.y);
  }
  vec3 toRoom(vec2 b, float h) { return vec3((b.x - b.y) * ${HALF}, h, -(b.x + b.y) * ${HALF}); }
  /** More than 0 where the wood has the ground: near the axes, where terraces would be too steep to keep, far out, and on the top */
  float forest(vec2 b, float u) {
    float ragged = 0.20 * sin(b.x * 0.9 + 2.0 * sin(b.y * 0.7)) + 0.16 * sin(b.y * 1.3 - 1.7 * sin(b.x * 0.5) + 1.0);
    float edge_ = max((length(uphill(b, u)) - 1.42) * 1.3, (max(b.x, b.y) - 29.0) * 0.2) + ragged * 0.5;
    return max(edge_, (u - TOP + 0.03) * 50.0);
  }
  float bandOf(vec2 t) { return abs(t.x - uBest) < 1e-4 ? 99.0 : edgeBelow(t.x); }
  float bank(float j, float band) { return (j + 0.66 * fract(j * 0.618034 + band * 0.754878 + 40.0)) * POOL; }
  /** Which pool of a terrace a place is in */
  float poolOf(float across, float band) {
    float j = floor(across / POOL);
    return across < bank(j, band) ? j - 1.0 : j;
  }
  /** How far a place is from the nearer of its two cross banks */
  float fromBank(float across, float pool, float band) { return min(across - bank(pool, band), bank(pool + 1.0, band) - across); }
  /** What a pool holds, 0 to 1 */
  float kindOf(float pool, float band) { return fract(sin(pool * 12.9898 + band * 78.233) * 437.585); }
`;

const PROFILE = 9;

/** One terrace, a strip along its level. Every terrace of the hill is a copy of it, put in its place by the graphics card. */
export function terraceShape(along: number) {
  const shape = new THREE.InstancedBufferGeometry();
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= along; i++) for (let k = 0; k < PROFILE; k++) at.push((i / along) * 2 - 1, k, 0);
  // Bank: 0 foot to 5 under the water. Water: 6 to 8.
  for (let i = 0; i < along; i++) for (let k = 0; k < PROFILE - 1; k++) {
    if (k === 5) continue;
    const a = i * PROFILE + k;
    const b = a + PROFILE;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setIndex(index);
  const bands = new THREE.InstancedBufferAttribute(new Float32Array(60 * 4), 4).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('aBand', bands);
  return {
    shape,
    lay(best: number) {
      const all = terraces(best, TOP);
      all.forEach((t, i) => bands.setXYZW(i, t.from, t.to, i ? rise(all[i - 1].from) : -0.5, rise(t.from)));
      bands.needsUpdate = true;
      shape.instanceCount = all.length;
    },
  };
}

const LENGTHS = 7;
/** Low banks of earth across the terraces, from one edge to the next */
export function crossBanks() {
  const shape = new THREE.BufferGeometry();
  const most = 1100;
  const rows = LENGTHS + 1;
  const places = new THREE.BufferAttribute(new Float32Array(most * rows * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const marks = new THREE.BufferAttribute(new Float32Array(most * rows * 4 * 2), 2).setUsage(THREE.DynamicDrawUsage);
  const index: number[] = [];
  for (let n = 0; n < most; n++) for (let i = 0; i < LENGTHS; i++) for (let k = 0; k < 3; k++) {
    const a = (n * rows + i) * 4 + k;
    index.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
  }
  shape.setAttribute('position', places);
  shape.setAttribute('aMark', marks);
  shape.setIndex(index);
  const p = new THREE.Vector3();
  const fract = (v: number) => v - Math.floor(v);
  return {
    shape,
    lay(bend: number, best: number) {
      let n = 0;
      for (const t of terraces(best, TOP)) {
        if (t.from < 0.8 || t.to - t.from < 0.3 || Math.abs(t.from - best) < 1e-4) continue;
        const band = edgeBelow(t.from);
        for (let j = -4; j <= 4 && n < most; j++) {
          const across = (j + 0.66 * fract(j * 0.618034 + band * 0.754878 + 40)) * POOL;
          const a = placeOnLevel(bend, t.from, across);
          const b = placeOnLevel(bend, t.to, across);
          if (!a || !b) continue;
          const sway = 1.3 * (fract(j * 3.7 + band * 1.31) - 0.5) * Math.min(1, (t.to - t.from) / STEP);
          for (let i = 0; i < rows; i++) {
            const s = i / LENGTHS;
            const mid = across + sway * Math.sin(s * Math.PI);
            const place = placeOnLevel(bend, t.from + (t.to - t.from) * s, mid) ?? a;
            for (let k = 0; k < 4; k++) {
              const side = [-0.19, -0.08, 0.08, 0.19][k];
              toRoom(place[0] + side * HALF, place[1] - side * HALF, rise(t.from) + (k === 0 || k === 3 ? -0.03 : 0.065), p);
              const v = (n * rows + i) * 4 + k;
              places.setXYZ(v, p.x, p.y, p.z);
              marks.setXY(v, side / 0.19, t.from);
            }
          }
          n++;
        }
      }
      shape.setDrawRange(0, n * LENGTHS * 18);
      places.needsUpdate = marks.needsUpdate = true;
    },
  };
}

/** The sides of the mountain round the terraces and the wooded top above them, as a net of places. Its heights come from the shader. */
export function flanks() {
  const lines: number[] = [];
  for (let v = -34; v < -6; v += 1) lines.push(v);
  for (let v = -6; v < 0; v += 0.4) lines.push(v);
  lines.push(0);
  for (let v = 0.5; v <= 50; v += 0.75) lines.push(v);
  for (let v = 53; v <= 140; v += 3) lines.push(v);
  const n = lines.length;
  const at: number[] = [];
  const index: number[] = [];
  for (const z of lines) for (const x of lines) at.push(x, z, 0);
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i;
    index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setIndex(index);
  return shape;
}

/** Places for the trees: thick everywhere but on the terraces, where the shader hides them */
export function wood(count: number) {
  const random = mulberry32(5);
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  const trees: number[] = [];
  while (trees.length < count * 4) {
    const x = -24 + random() * 74;
    const z = -24 + random() * 74;
    const inside = x > 0 && z > 0;
    // Inside, only where some taste or other leaves room for the wood
    if (inside && Math.min(x, z) > 0.24 * Math.max(x, z) + 1 && Math.max(x, z) < 26 && Math.sqrt(x * z) < 15.5) continue;
    if (!inside && x < 0.9 && z < 0.9 && x > -1.3 && z > -1.3) continue;
    // Beyond the axes a strip stays open for the path
    if (!inside && Math.max(-x * +(z > 0), -z * +(x > 0)) < 1.0 + random() * 0.8 && (x > 0 || z > 0)) continue;
    trees.push(x, z, 0.55 + 0.75 * random() ** 1.6, random());
  }
  shape.setAttribute('aTree', new THREE.InstancedBufferAttribute(new Float32Array(trees), 4));
  shape.instanceCount = count;
  return shape;
}

/** Young rice, in clumps of thin blades, set out in rows round the place where the opening begins */
export function shoots(count: number, middle: [number, number], reach: number) {
  const random = mulberry32(8);
  const shape = new THREE.InstancedBufferGeometry();
  const at: number[] = [];
  const index: number[] = [];
  for (let b = 0; b < 8; b++) {
    const turn = b * 2.4 + 0.4;
    const lean = 0.20 + 0.20 * (b % 3);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const base = at.length / 3;
    for (let i = 0; i <= 3; i++) {
      const t = i / 3;
      const wide = 0.036 * (1 - t * 0.94);
      const out = lean * t * t;
      const up = (0.75 + 0.1 * (b % 4)) * (t - 0.18 * t * t);
      at.push(c * out - s * wide, up, s * out + c * wide, c * out + s * wide, up, s * out - c * wide);
      if (i) { const a = base + i * 2; index.push(a - 2, a - 1, a, a, a - 1, a + 1); }
    }
  }
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setIndex(index);
  const roots: number[] = [];
  for (let i = 0; i < count; i++) {
    const r = reach * Math.sqrt(random());
    const a = random() * Math.PI * 2;
    const gap = 0.17;
    roots.push((Math.round((middle[0] + r * Math.cos(a)) / gap) + 0.3 * (random() - 0.5)) * gap, (Math.round((middle[1] + r * Math.sin(a)) / gap) + 0.3 * (random() - 0.5)) * gap, random());
  }
  shape.setAttribute('aRoot', new THREE.InstancedBufferAttribute(new Float32Array(roots), 3));
  shape.instanceCount = count;
  return shape;
}

/** A strip along the budget line, from the end on coffee to the other */
export function lineShape(pieces: number) {
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= pieces; i++) {
    at.push(i / pieces, -1, 0, i / pieces, 1, 0);
    if (i) { const a = i * 2; index.push(a - 2, a - 1, a, a, a - 1, a + 1); }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setIndex(index);
  return shape;
}
