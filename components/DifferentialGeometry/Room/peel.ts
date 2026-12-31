/** One strip of peel as a mesh that knows where it was on the ball and where it lies on the table */
import * as THREE from 'three';
import { cutOrange, onBall, onTable, pressFlat, reach, spine } from '@/lib/differential-geometry/orange-peel';
import type { Vec3 } from '@/lib/differential-geometry/types';

/** Thickness of the peel, as part of the radius */
export const THICK = 0.058;
const LINES_PER_TURN = 130;
/** Places across the strip, closer together at its edges, which are round */
const ROWS = [0, 0.035, 0.12, 0.3, 0.5, 0.7, 0.88, 0.965, 1];
const ACROSS = ROWS.length - 1;

export function makePeel(width: number) {
  const cut = cutOrange(width);
  const count = Math.ceil((cut.end / (2 * Math.PI)) * LINES_PER_TURN) + 1;
  const flat = pressFlat(cut, count);
  const phiOf = (i: number) => (i * cut.end) / (count - 1);
  // Put the middle of the flat strip at the origin, with its two eyes on the x axis
  const [ax, az] = onTable(cut, flat, 0, Math.PI);
  const [bx, bz] = onTable(cut, flat, count - 1, 0);
  const long = Math.hypot(bx - ax, bz - az);
  const [c, s] = [(bx - ax) / long, (bz - az) / long];
  const settle = (x: number, z: number): [number, number] => {
    const [dx, dz] = [x - (ax + bx) / 2, z - (az + bz) / 2];
    return [c * dx + s * dz, c * dz - s * dx];
  };
  const box = { x: 0, z: 0 };
  const middle = new Float64Array(count), length = new Float64Array(count);
  const base: [number, number][] = [], side: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const phi = phiOf(i);
    middle[i] = spine(cut, phi);
    base.push(settle(...onTable(cut, flat, i, middle[i])));
    const [cx, cz] = [Math.cos(flat.turn[i]), Math.sin(flat.turn[i])];
    side.push([c * cx + s * cz, c * cz - s * cx]);
    if (i) length[i] = length[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]);
    for (const t of reach(cut, phi)) {
      const [x, z] = settle(...onTable(cut, flat, i, t));
      box.x = Math.max(box.x, Math.abs(x));
      box.z = Math.max(box.z, Math.abs(z));
    }
  }

  /** How the ball stands on the table when it touches it at great circle phi: its turn, and the place */
  const stand = (phi: number, turn: THREE.Matrix4, at: THREE.Vector3) => {
    const k = Math.min(count - 1.0001, Math.max(0, (phi / cut.end) * (count - 1)));
    const i = Math.floor(k), f = k - i;
    const mix = (a: number, b: number) => a + (b - a) * f;
    const { point, across, along } = onBall(cut, phi, mix(middle[i], middle[i + 1]));
    const [nx, nz] = [mix(side[i][0], side[i + 1][0]), mix(side[i][1], side[i + 1][1])];
    const l = Math.hypot(nx, nz);
    const n = [nx / l, 0, nz / l], e = [nz / l, 0, -nx / l]; // e = n × down
    const row = (r: number) => [across, along, point].map((v, j) => [v.x, v.y, v.z].map((w) => w * [n, e, [0, -1, 0]][j][r])).reduce((a, b) => a.map((w, q) => w + b[q]));
    const [a, b, d] = [row(0), row(1), row(2)];
    turn.set(a[0], a[1], a[2], 0, b[0], b[1], b[2], 0, d[0], d[1], d[2], 0, 0, 0, 0, 1);
    at.set(mix(base[i][0], base[i + 1][0]), 1, mix(base[i][1], base[i + 1][1]));
  };

  // ---- the mesh
  const place: number[] = [], beside: number[] = [], table: number[] = [], strip: number[] = [], kind: number[] = [], mid: number[] = [];
  const index: number[] = [];
  let made = 0;
  const put = (p: Vec3, a: Vec3, f: number[], st: number[], k: number[], m: number) => {
    place.push(p.x, p.y, p.z); beside.push(a.x, a.y, a.z); table.push(...f); strip.push(...st); kind.push(...k); mid.push(m);
    return made++;
  };
  // Zest, pith, and the two cut sides. Each has its own corners, because their normals differ.
  const faces = [
    ...[0, 1].map((layer) => Array.from({ length: ACROSS + 1 }, (_, j) => ({ v: ROWS[j], layer, kind: layer, edge: j === 0 ? -1 : j === ACROSS ? 1 : 0 }))),
    ...[0, 1].map((v) => [0, 0.5, 1].map((layer) => ({ v, layer, kind: 2, edge: v ? 1 : -1 }))),
  ];
  for (const face of faces) {
    const first = made;
    for (let i = 0; i < count; i++) {
      const phi = phiOf(i), [low, high] = reach(cut, phi);
      for (const corner of face) {
        const t = low + (high - low) * corner.v;
        const { point, across } = onBall(cut, phi, t);
        put(point, across, [...base[i], ...side[i]], [length[i], t - middle[i], phi, corner.layer], [corner.kind, corner.edge], middle[i]);
      }
      if (!i) continue;
      const n = face.length, b = first + i * n;
      for (let j = 0; j + 1 < n; j++) index.push(b + j, b + j + 1, b + j - n, b + j + 1, b + j + 1 - n, b + j - n);
    }
  }
  // The two little caps go with the ends of the strip
  const turn = new THREE.Matrix4(), at = new THREE.Vector3(), q = new THREE.Vector3();
  const eyes = [0, 1].map((top) => {
    const phi = top ? cut.end : 0;
    stand(phi, turn, at);
    const put1 = (r: number, a: number, layer: number) => {
      const p = { x: Math.sin(r) * Math.cos(a), y: (top ? 1 : -1) * Math.cos(r), z: Math.sin(r) * Math.sin(a) };
      q.set(p.x, p.y, p.z).applyMatrix4(turn).add(at);
      const out = { x: -Math.sin(a), y: 0, z: Math.cos(a) };
      const w = q.set(out.x, out.y, out.z).applyMatrix4(turn).clone();
      q.set(p.x, p.y, p.z).applyMatrix4(turn).add(at);
      return put(p, out, [q.x, q.z, w.x, w.z], [top ? length[count - 1] : 0, 0, phi, layer], [layer, 0], Math.PI / 2);
    };
    for (const layer of [0, 1]) {
      const hub = put1(0, 0, layer);
      for (let j = 0; j < 24; j++) {
        const a = put1(cut.rho * 1.02, (j / 24) * 2 * Math.PI, layer), b = put1(cut.rho * 1.02, ((j + 1) / 24) * 2 * Math.PI, layer);
        index.push(hub, a, b);
      }
    }
    q.set(0, top ? 1 : -1, 0).applyMatrix4(turn).add(at);
    return new THREE.Vector2(q.x, q.z);
  });
  const geometry = new THREE.BufferGeometry();
  const add = (name: string, data: number[], size: number) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  add('position', place, 3); add('aAcross', beside, 3); add('aFlat', table, 4); add('aStrip', strip, 4); add('aKind', kind, 2); add('aMiddle', mid, 1);
  geometry.setIndex(index);

  // Near its ends the strip winds tightly. The ball should not race through that, nor crawl through the open middle.
  const pace = new Float64Array(count);
  for (let i = 1; i < count; i++) pace[i] = pace[i - 1] + 0.32 + Math.sin(Math.min(Math.PI, Math.max(0, middle[i])));
  return {
    cut, geometry, box, eyes, stand,
    /** Great circle reached after this part, 0 to 1, of the time it takes to roll */
    reached(part: number) {
      const want = Math.min(1, Math.max(0, part)) * pace[count - 1];
      let [a, b] = [0, count - 1];
      while (b - a > 1) { const m = (a + b) >> 1; if (pace[m] > want) b = m; else a = m; }
      return phiOf(a + (want - pace[a]) / (pace[b] - pace[a]));
    },
    /** The place on the middle line nearest to (x, z) of the flat strip: how far off, how far along, and how far from the upper pole */
    nearest(x: number, z: number) {
      let best = { off: Infinity, along: 0, middle: 0 };
      base.forEach(([a, b], i) => {
        const off = Math.hypot(a - x, b - z);
        if (off < best.off) best = { off, along: length[i], middle: middle[i] };
      });
      return best;
    },
    lengthAt(phi: number) {
      const k = Math.min(count - 1.0001, Math.max(0, (phi / cut.end) * (count - 1))), i = Math.floor(k);
      return length[i] + (length[i + 1] - length[i]) * (k - i);
    },
  };
}
export type Peel = ReturnType<typeof makePeel>;
