import * as THREE from 'three';
import { mulberry32 } from '@/lib/statistics/random';
import { FOOT, frameAt, groundAt, HALF_PATH, INNER, LOG, OUTER, scaleAt, standAt, STEPS } from './path';

/** Rows of the mountain that are built: some below the foot of the path, and enough above to pass out of sight */
export const LOWEST = -11;
export const HIGHEST = 42;
/** Rows whose stones and trees are built in full, for someone on the path */
const NEAR: [number, number] = [-1, 2];

const wOfStep = (row: number, step: number) => row + Math.log(1 - 0.1 * (step / STEPS)) / LOG;

/** The way forward, for the shaders */
const wayAt = (w: number) => { const { ahead } = frameAt(w); return [ahead.x, ahead.z]; };

const normalAt = (w: number, x: number) => {
  const [across, along] = [groundAt(w, x + 0.7).sub(groundAt(w, x - 0.7)), groundAt(w + 0.008, x).sub(groundAt(w - 0.008, x))];
  return across.cross(along).normalize();
};

/** The mountain, as one strip that winds from below the foot to the summit, with the path along its middle */
export function mountain(small: boolean): THREE.BufferGeometry {
  // Across the strip, in metres from the middle of the path
  const near = [0.25, 0.5, 0.75, 1.0, HALF_PATH, 1.2, 1.35, 1.6, 1.9, 2.3, 2.8, 3.4, 4.1, 5, 6, 7.2];
  const across = [INNER, INNER, INNER * 0.92, INNER * 0.84, INNER * 0.74, INNER * 0.64, ...near.map((x) => -x).reverse(), 0, ...near, 8.6, 10, 11.5, 13, 14.5, 16, 17.5, OUTER, OUTER];
  const lines: { w: number; rise: number }[] = [];
  const coarse = small ? 26 : 44;
  for (let row = LOWEST; row < HIGHEST; row++) {
    if (row >= NEAR[0] && row < NEAR[1]) {
      for (let j = 0; j < STEPS; j++) {
        const rise = wOfStep(row, j + 0.5);
        for (const t of [0.002, 0.03, 0.35, 0.68, 0.97, 0.998]) lines.push({ w: wOfStep(row, j + t), rise });
      }
    } else for (let j = 0; j < coarse; j++) lines.push({ w: row + j / coarse, rise: row + j / coarse });
  }
  const [at, mark, way, index]: number[][] = [[], [], [], []];
  const n = across.length;
  lines.forEach(({ w, rise }, i) => {
    const forward = wayAt(w);
    across.forEach((x, j) => {
      // Only the stones are laid in steps: the earth beside them climbs evenly
      const stone = Math.abs(x) < 1.3;
      const p = groundAt(w, x, stone ? rise : w);
      // The edges are turned under, so there is no gap where one winding meets the next
      if (j === 0 || j === n - 1) p.y -= 3 * scaleAt(w);
      at.push(p.x, p.y, p.z);
      mark.push(w, x, standAt(w, x));
      way.push(...forward);
    });
    if (i) for (let j = 0; j < n - 1; j++) {
      const a = (i - 1) * n + j;
      index.push(a, a + 1, a + n, a + n, a + 1, a + n + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aMark', new THREE.Float32BufferAttribute(mark, 3));
  g.setAttribute('aWay', new THREE.Float32BufferAttribute(way, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Trees for every row, the same ones each time but smaller and turned. They stand in groups, and keep off the path, the clearings and the rock. */
export function forest(small: boolean) {
  const rng = mulberry32(1874);
  const [tree, spot, way, close, closeSpot, closeWay]: number[][] = [[], [], [], [], [], []];
  /** One row's worth: where, how high, and chance */
  const cell: { w: number; x: number; high: number; chance: number }[] = [];
  const taken: THREE.Vector3[] = [];
  for (let tries = 0; tries < 24000 && cell.length < (small ? 190 : 400); tries++) {
    const [w, x] = [rng(), INNER + (OUTER - INNER) * rng()];
    // The strip is longer further out
    if (rng() > (1 + x / FOOT) / (1 + OUTER / FOOT)) continue;
    // More room beside a great gate, and an open view over the valley just after it
    const great = Math.min(w, 1 - w) < 0.07;
    if (x > (great ? -6 : -2.5) && x < (w < 0.10 ? 17 : 5.6)) continue;
    const thick = standAt(w, x);
    if (thick < -0.62 + 0.3 * rng()) continue;
    const p = groundAt(w, x);
    // None on the rock faces
    if (normalAt(w, x).y < 0.44) continue;
    const room = (small ? 2.7 : 1.75) + (thick < 0 ? 1.4 : 0);
    if (taken.some((q) => q.distanceTo(p) < room)) continue;
    taken.push(p);
    // Trees just below the path are young, so they do not hide it. Old ones stand here and there in the thick of a group.
    const young = x > 0 ? THREE.MathUtils.smoothstep(x, 4, 12) : 1;
    const old = rng() < 0.10 ? 1.35 : 1;
    cell.push({ w, x, high: (4.4 + 5.2 * rng() ** 1.2 + 1.8 * Math.max(-0.6, Math.min(1, thick))) * (0.4 + 0.6 * young) * old, chance: rng() });
  }
  // Lower down they are lost in mist, and higher up they are too small to see
  for (let row = LOWEST + 3; row < 27; row++) for (const { w: w0, x, high, chance } of cell) {
    const w = w0 + row;
    const p = groundAt(w, x);
    const size = scaleAt(w);
    const near = w > NEAR[0] + 0.55 && w < NEAR[1] - 0.05 ? 1 : 0;
    const slope = normalAt(w, x);
    const forward = [...wayAt(w), slope.x, slope.z];
    tree.push(p.x, p.y, p.z, high * size);
    spot.push(w, x, chance, near);
    way.push(...forward);
    if (near) { close.push(p.x, p.y, p.z, high * size); closeSpot.push(w, x, chance, 1); closeWay.push(...forward); }
  }
  return { far: [tree, spot, way], near: [close, closeSpot, closeWay] };
}

/** Ferns on both banks, thick in some places and thin in others */
export function ferns(small: boolean) {
  const rng = mulberry32(99);
  const [plant, spot, way]: number[][] = [[], [], []];
  const many = small ? 900 : 2400;
  for (let i = 0; i < many;) {
    const w = NEAR[0] + 0.7 + rng() * (NEAR[1] - NEAR[0] - 0.75);
    const x = (rng() < 0.55 ? -1 : 1) * (1.62 + 4.6 * rng() ** 1.7);
    const f = w - Math.floor(w);
    if (Math.sin(f * 55 + x) + Math.sin(f * 131 - x * 2) + 1.7 * rng() < 0.55) continue;
    const p = groundAt(w, x);
    plant.push(p.x, p.y - 0.02, p.z, (0.45 + 0.75 * rng()) * scaleAt(Math.floor(w)));
    spot.push(w, x, rng(), 1);
    way.push(...wayAt(w));
    i++;
  }
  return [plant, spot, way];
}
