import * as THREE from 'three';
import { mulberry32 } from '@/lib/supply-and-demand/markets';
import type { Network } from '@/lib/bubbles-and-panics/contagion';

/** Radius of every globe: in the model every bank is the same size */
export const RADIUS = 0.27;

interface Shape {
  /** Half the width, height and depth of the cloud of globes, and the height of its middle over the floor */
  half: [number, number, number];
  middle: number;
  /** How far the cloud bends up and down across its width */
  wave: number;
  /** Where the first bank hangs */
  first: [number, number, number];
}
export const WIDE: Shape = { half: [5.2, 1.4, 3], middle: 2.15, wave: 0.34, first: [0.5, 2.0, 2.85] };
export const TALL: Shape = { half: [1.95, 2.75, 2.2], middle: 3.35, wave: 0.12, first: [0.15, 3.0, 2.05] };

/** Places for n globes, well apart, in a long cloud. The first is where the first bank goes. */
export function sites(n: number, { half: [w, h, d], middle, wave, first }: Shape): THREE.Vector3[] {
  const rng = mulberry32(5);
  const out = [new THREE.Vector3(...first)];
  while (out.length < n) {
    let best = out[0];
    let room = -1;
    for (let k = 0; k < 60; k++) {
      const [x, y, z] = [2 * rng() - 1, 2 * rng() - 1, 2 * rng() - 1];
      if (x * x + y * y + z * z > 1) continue;
      const p = new THREE.Vector3(x * w, middle + y * h + wave * Math.sin(x * 4.2 + 0.6), z * d);
      // Nothing right in front of the first bank, which opens the show
      if (p.z > first[2] - 0.6 && Math.hypot(p.x - first[0], p.y - first[1]) < 0.9) continue;
      const gap = Math.min(...out.map((q) => q.distanceTo(p)));
      if (gap > room) { room = gap; best = p; }
    }
    if (room > 0) out.push(best);
  }
  return out;
}

/** Which place each bank gets: swap banks for as long as that shortens the loans, so the threads do not tangle */
export function hang(net: Network, places: THREE.Vector3[], first: number): THREE.Vector3[] {
  const rng = mulberry32(9);
  const at = Array.from({ length: net.n }, (_, i) => (i === first ? 0 : i === 0 ? first : i));
  const near: number[][] = Array.from({ length: net.n }, () => []);
  net.lends.forEach((loans, i) => loans.forEach((j) => { near[i].push(j); near[j].push(i); }));
  const reach = (i: number) => near[i].reduce((s, j) => s + places[at[i]].distanceTo(places[at[j]]), 0);
  for (let k = 0; k < 24000; k++) {
    const i = Math.floor(rng() * net.n);
    const j = Math.floor(rng() * net.n);
    if (i === j || i === first || j === first) continue;
    const before = reach(i) + reach(j);
    [at[i], at[j]] = [at[j], at[i]];
    // A little worse is allowed early on, which finds better places in the end
    if (reach(i) + reach(j) > before + 1.2 * Math.max(0, 1 - k / 16000) * rng()) [at[i], at[j]] = [at[j], at[i]];
  }
  return at.map((s) => places[s].clone());
}

/**
 * A globe of radius 1 broken into curved pieces, smaller near the +z point
 * where it is struck. The pieces are the spherical Voronoi cells of random
 * points, so they fit together exactly.
 */
export function brokenGlobe(pieces: number): THREE.InstancedBufferGeometry {
  const rng = mulberry32(21);
  const seeds: THREE.Vector3[] = [];
  for (let i = 0; i < pieces; i++) {
    const z = 1 - 2 * ((i + 0.1 + 0.8 * rng()) / pieces) ** 1.6;
    const turn = i * 2.39996 + (rng() - 0.5) * 2.6;
    const r = Math.sqrt(1 - z * z);
    seeds.push(new THREE.Vector3(r * Math.cos(turn), r * Math.sin(turn), z + (rng() - 0.5) * 0.2).normalize());
  }
  const at: number[] = [];
  const middle: number[] = [];
  const rim: number[] = [];
  const random: number[] = [];
  const index: number[] = [];
  for (const s of seeds) {
    const e1 = new THREE.Vector3(s.y, -s.x, 0.01).cross(s).normalize();
    const e2 = s.clone().cross(e1);
    // In the flat map s + u e1 + v e2, the points nearer to s than to another seed are a half plane
    let cell = Array.from({ length: 12 }, (_, k) => [3 * Math.cos((k * Math.PI) / 6), 3 * Math.sin((k * Math.PI) / 6)]);
    for (const t of seeds) {
      if (t === s) continue;
      const away = s.clone().sub(t);
      const side = ([u, v]: number[]) => away.dot(s) + u * away.dot(e1) + v * away.dot(e2);
      cell = cell.flatMap((p, k) => {
        const q = cell[(k + 1) % cell.length];
        const [a, b] = [side(p), side(q)];
        const cut = [p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)];
        return a >= 0 ? (b >= 0 ? [p] : [p, cut]) : b >= 0 ? [cut] : [];
      });
    }
    const outline = cell.flatMap((p, k) => {
      const q = cell[(k + 1) % cell.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.22));
      return Array.from({ length: steps }, (_, j) => [p[0] + ((q[0] - p[0]) * j) / steps, p[1] + ((q[1] - p[1]) * j) / steps]);
    });
    const centre = [0, 1].map((k) => outline.reduce((sum, p) => sum + p[k], 0) / outline.length);
    const point = (u: number, v: number) => s.clone().addScaledVector(e1, u).addScaledVector(e2, v).normalize();
    const c = point(centre[0], centre[1]);
    const luck = [rng(), rng(), rng()];
    const base = at.length / 3;
    const add = (p: THREE.Vector3, inside: number) => { at.push(...p); middle.push(...c); rim.push(inside); random.push(...luck); };
    add(c, 1);
    for (const f of [0.55, 1]) for (const p of outline) add(point(centre[0] + (p[0] - centre[0]) * f, centre[1] + (p[1] - centre[1]) * f), 1 - f);
    const m = outline.length;
    for (let k = 0; k < m; k++) {
      const [a, b] = [base + 1 + k, base + 1 + ((k + 1) % m)];
      index.push(base, a, b, a, a + m, b + m, a, b + m, b);
    }
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('aMiddle', new THREE.Float32BufferAttribute(middle, 3));
  geometry.setAttribute('aInside', new THREE.Float32BufferAttribute(rim, 1));
  geometry.setAttribute('aLuck', new THREE.Float32BufferAttribute(random, 3));
  geometry.setIndex(index);
  return geometry;
}
