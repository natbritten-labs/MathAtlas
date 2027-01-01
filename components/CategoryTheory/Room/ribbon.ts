import * as THREE from 'three';
import { pathInSpace, type Walk } from '@/lib/category-theory/shadows';

/** Rings along each side of the ribbon, and points round each ring */
const EACH = 1400, RINGS = 2 * EACH, AROUND = 20;
/** Half the width the shadows’ lines should have; half the breadth and half the thickness of the band */
const LINE = 0.049, BROAD = 0.063, THICK = 0.037;

/** A band of metal along a path: its middle, and the way its breadth points. The length of `side` makes it broader or narrower. */
interface Band { at: Float32Array; side: Float32Array }

/** Put a point of the path into the room: the left drawing’s right-hand side is towards the corner */
const inRoom = (u: number, h: number, v: number) => [v, h, -u] as const;

/** Average values round the closed band, each with its neighbours */
function soften(v: Float32Array, wide: number, size = 1): Float32Array {
  const n = v.length / size, reach = Math.ceil(wide * 2.6), out = new Float32Array(v.length);
  const weights = Array.from({ length: 2 * reach + 1 }, (_, k) => Math.exp(-0.5 * ((k - reach) / wide) ** 2)), all = weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) for (let q = 0; q < size; q++) {
    let sum = 0;
    for (let k = -reach; k <= reach; k++) sum += weights[k + reach] * v[((i + k + n) % n) * size + q];
    out[i * size + q] = sum / all;
  }
  return out;
}

/**
 * For both walls, the direction on the wall that lies across the drawn line at each ring. Where a pen stops and turns
 * back its shadow does not move for a moment, so the line is looked at over a longer and longer stretch until it shows.
 */
function acrossLines(at: Float32Array): [Float32Array, Float32Array] {
  const n = at.length / 3;
  const [a, b] = [0, 1].map((wall) => {
    const out = new Float32Array(n * 3), axis = wall ? 0 : 2;
    for (let i = 0; i < n; i++) {
      let du = 0, dy = 0, sure = 0;
      for (let k = 2; k <= 40; k = Math.ceil(k * 1.5)) {
        // The pen may have turned in between, so compare each side with the middle
        for (const s of [-k, k]) {
          const j = ((i + s + n) % n) * 3, u = at[j + axis] - at[i * 3 + axis], y = at[j + 1] - at[i * 3 + 1], l = Math.hypot(u, y);
          if (l < 1e-5) continue;
          const same = u * du + y * dy < 0 ? -1 : 1, w = Math.min(1, l / 0.04) / k;
          du += (same * u * w) / l; dy += (same * y * w) / l; sure += w;
        }
        if (sure > 0.5) break;
      }
      const l = Math.hypot(du, dy) || 1;
      out[i * 3 + axis] = -dy / l;
      out[i * 3 + 1] = du / l;
    }
    return out;
  });
  return [a, b];
}

/**
 * Turn the band so that both its shadows have lines as nearly LINE wide as they can, without sudden twists, and so
 * that it bends over its flat side where it bends sharply. The best turning is found step by step along the band.
 */
function layBand(at: Float32Array): Float32Array {
  const n = RINGS, step = 8, nodes = n / step, K = 32;
  const P = (i: number, k: number) => at[((i + n) % n) * 3 + k];
  const T = new Float32Array(n * 3), E = new Float32Array(n * 3), F = new Float32Array(n * 3);
  const t = new THREE.Vector3(), e = new THREE.Vector3(1, 0.3, 0.2), f = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    t.set(P(i + 2, 0) - P(i - 2, 0), P(i + 2, 1) - P(i - 2, 1), P(i + 2, 2) - P(i - 2, 2)).normalize();
    // Carry the same cross directions along, turned as little as possible
    e.addScaledVector(t, -e.dot(t)).normalize();
    f.crossVectors(t, e);
    for (const [to, v] of [[T, t], [E, e], [F, f]] as const) { to[i * 3] = v.x; to[i * 3 + 1] = v.y; to[i * 3 + 2] = v.z; }
  }
  const lines = acrossLines(at), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(), bend = new THREE.Vector3();
  const widths = (i: number) => lines.map((line) => { m.fromArray(line, i * 3); return Math.hypot(BROAD * b.dot(m), THICK * c.dot(m)); });
  const cost = new Float32Array(nodes * K);
  for (let j = 0; j < nodes; j++) {
    const i = j * step, a = (i + n - 9) % n, d = (i + 9) % n;
    t.fromArray(T, i * 3);
    e.fromArray(E, i * 3);
    f.fromArray(F, i * 3);
    bend.set(T[d * 3] - T[a * 3], T[d * 3 + 1] - T[a * 3 + 1], T[d * 3 + 2] - T[a * 3 + 2]);
    for (let k = 0; k < K; k++) {
      const turn = (2 * Math.PI * k) / K;
      b.copy(e).multiplyScalar(Math.cos(turn)).addScaledVector(f, Math.sin(turn));
      c.crossVectors(t, b);
      let sum = 0;
      for (const wide of widths(i)) sum += ((wide - LINE) / LINE) ** 2;
      cost[j * K + k] = sum + 0.10 * b.dot(bend) ** 2;
    }
  }
  // Once round, the carried directions come back turned by `gap`. The band has to close all the same.
  const turnBy = [-2, -1, 0, 1, 2], price = turnBy.map((d) => 0.03 * d * d), mod = (k: number) => ((k % K) + K) % K;
  t.fromArray(T, 0);
  e.fromArray(E, (n - 1) * 3);
  e.addScaledVector(t, -e.dot(t)).normalize();
  const gap = (Math.atan2(e.dot(f.fromArray(F, 0)), e.dot(b.fromArray(E, 0))) * K) / (2 * Math.PI);
  let least = Infinity, turns: number[] = [];
  for (let start = 0; start < K / 2; start += 2) {
    const came = new Int8Array((nodes + 1) * K), end = mod(start - Math.round(gap));
    let sums = new Float32Array(K).fill(1e9);
    sums[start] = cost[start];
    for (let j = 1; j <= nodes; j++) {
      const next = new Float32Array(K).fill(1e9);
      for (let k = 0; k < K; k++) for (let d = 0; d < 5; d++) {
        const sum = sums[mod(k - turnBy[d])] + price[d] + (j < nodes ? cost[j * K + k] : 0);
        if (sum < next[k]) { next[k] = sum; came[j * K + k] = d; }
      }
      sums = next;
    }
    if (sums[end] >= least) continue;
    least = sums[end];
    turns = new Array(nodes + 1).fill(0);
    for (let j = nodes, k = end; j > 0; j--) { const d = turnBy[came[j * K + k]]; turns[j - 1] = turns[j] - d; k = mod(k - d); }
    turns = turns.map((v, _, all) => v - all[0] + start);
  }
  const whole = Math.round((turns[nodes] - turns[0] + gap) / K) * K - gap;
  const turnAt = (j: number) => { const r = Math.floor(j / nodes); return turns[j - r * nodes] + r * whole; };
  // Soften the steps
  const soft = Array.from({ length: nodes }, (_, j) => { let sum = 0, all = 0; for (let q = -12; q <= 12; q++) { const w = Math.exp((-q * q) / 32); sum += w * turnAt(j + q); all += w; } return sum / all; });
  const side = new Float32Array(n * 3), scale = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = Math.floor(i / step), s = (i % step) / step, a = soft[j], z = j + 1 < nodes ? soft[j + 1] : soft[0] + whole;
    const turn = ((a + (z - a) * s) * 2 * Math.PI) / K, cos = Math.cos(turn), sin = Math.sin(turn);
    for (let q = 0; q < 3; q++) side[i * 3 + q] = cos * E[i * 3 + q] + sin * F[i * 3 + q];
    b.fromArray(side, i * 3);
    c.crossVectors(t.fromArray(T, i * 3), b);
    const [one, two] = widths(i);
    scale[i] = Math.min(1.2, Math.max(0.8, LINE / ((one + two) / 2)));
  }
  // A little broader where both shadows would be thin, and narrower where both would be thick
  soften(scale, 14).forEach((v, i) => { for (let q = 0; q < 3; q++) side[i * 3 + q] *= v; });
  return side;
}

/** The band for a pair of drawings that have been walked together */
export function bandFor(walk: Walk): Band {
  const { x, y, z } = pathInSpace(walk, EACH), at = new Float32Array(RINGS * 3);
  for (let i = 0; i < RINGS; i++) at.set(inRoom(x[i], y[i], z[i]), i * 3);
  const round = soften(at, 1.6, 3);
  return { at: round, side: layBand(round) };
}

/** The metal itself: one closed band, in whatever shape it is given */
export function createRibbon() {
  const geometry = new THREE.BufferGeometry();
  const place = new THREE.BufferAttribute(new Float32Array(RINGS * AROUND * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const out = new THREE.BufferAttribute(new Float32Array(RINGS * AROUND * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const along = new Float32Array(RINGS * AROUND), index: number[] = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < AROUND; j++) {
    along[i * AROUND + j] = i / RINGS;
    const i2 = (i + 1) % RINGS, j2 = (j + 1) % AROUND, [a, b, c, d] = [i * AROUND + j, i2 * AROUND + j, i2 * AROUND + j2, i * AROUND + j2];
    index.push(a, d, b, b, d, c);
  }
  geometry.setAttribute('position', place);
  geometry.setAttribute('normal', out);
  geometry.setAttribute('aAlong', new THREE.BufferAttribute(along, 1));
  geometry.setIndex(index);
  // A bar with full, rounded edges
  const bar = Array.from({ length: AROUND }, (_, j) => {
    const a = (2 * Math.PI * (j + 0.5)) / AROUND, power = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72;
    return [BROAD * power(Math.cos(a)), THICK * power(Math.sin(a))];
  });
  let at: Float32Array = new Float32Array(RINGS * 3);
  return {
    geometry,
    take(band: Band) {
      at = band.at;
      const { side } = band, p = place.array, q = out.array;
      for (let i = 0; i < RINGS; i++) {
        const a = ((i + RINGS - 1) % RINGS) * 3, z = ((i + 1) % RINGS) * 3, o = i * 3;
        let tx = at[z] - at[a], ty = at[z + 1] - at[a + 1], tz = at[z + 2] - at[a + 2];
        const l = Math.hypot(tx, ty, tz) || 1;
        tx /= l; ty /= l; tz /= l;
        const bx = side[o], by = side[o + 1], bz = side[o + 2];
        const cx = ty * bz - tz * by, cy = tz * bx - tx * bz, cz = tx * by - ty * bx;
        for (let j = 0; j < AROUND; j++) {
          const [u, v] = bar[j], k = (i * AROUND + j) * 3;
          p[k] = at[o] + u * bx + v * cx;
          p[k + 1] = at[o + 1] + u * by + v * cy;
          p[k + 2] = at[o + 2] + u * bz + v * cz;
        }
      }
      for (let i = 0; i < RINGS; i++) for (let j = 0; j < AROUND; j++) {
        const a = (((i + RINGS - 1) % RINGS) * AROUND + j) * 3, b = (((i + 1) % RINGS) * AROUND + j) * 3;
        const c = (i * AROUND + ((j + AROUND - 1) % AROUND)) * 3, d = (i * AROUND + ((j + 1) % AROUND)) * 3, k = (i * AROUND + j) * 3;
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[c], vy = p[d + 1] - p[c + 1], vz = p[d + 2] - p[c + 2];
        const x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, l = Math.hypot(x, y, z) || 1;
        q[k] = x / l; q[k + 1] = y / l; q[k + 2] = z / l;
      }
      place.needsUpdate = out.needsUpdate = true;
    },
    /** The middle of the band a part of the way along it */
    middle(part: number, v: THREE.Vector3) {
      const s = (((part % 1) + 1) % 1) * RINGS, i = Math.floor(s) % RINGS, j = (i + 1) % RINGS, k = s - Math.floor(s);
      return v.set(at[i * 3] + (at[j * 3] - at[i * 3]) * k, at[i * 3 + 1] + (at[j * 3 + 1] - at[i * 3 + 1]) * k, at[i * 3 + 2] + (at[j * 3 + 2] - at[i * 3 + 2]) * k);
    },
    dispose() { geometry.dispose(); },
  };
}
