import * as THREE from 'three';
import { resinWidth, type Tree } from '@/lib/economic-growth/rings';

/** Dollars to one unit of length, the same for every tree */
export const UNIT = 40000;
/** Each tree has this many samples from heart to edge, in rows of a texture, closer together near the heart */
export const WIDE = 4096;
export const ROWS = 2;
const COUNT = WIDE * ROWS;

/**
 * The colour of wood by the year it grew, the same for every tree, in linear
 * light: near-black and wine-dark up to 1800, then red-brown, copper, amber,
 * honey, and pale new wood.
 */
export const ERAS: readonly (readonly [number, readonly [number, number, number]])[] = [
  [1000, [0.0085, 0.0021, 0.0027]], [1795, [0.0160, 0.0032, 0.0036]], [1815, [0.0750, 0.0145, 0.0070]], [1870, [0.1500, 0.0310, 0.0095]], [1900, [0.2700, 0.0640, 0.0120]],
  [1925, [0.4300, 0.1250, 0.0190]], [1950, [0.5200, 0.1950, 0.0270]], [1975, [0.5700, 0.2750, 0.0480]], [2000, [0.6200, 0.3750, 0.1050]], [2022, [0.8200, 0.6500, 0.3500]],
];
/** Where a year stands among the eras: 0 for the first, 1 for the last */
export function toneOf(year: number): number {
  const after = ERAS.findIndex(([y]) => y >= year);
  const i = after < 0 ? ERAS.length - 1 : Math.max(1, after);
  const [from, to] = [ERAS[i - 1][0], ERAS[i][0]];
  return (i - 1 + Math.min(1, Math.max(0, (year - from) / (to - from)))) / (ERAS.length - 1);
}

const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Everything a tree's rings hold, added up from the heart outwards: late
 * wood, resin, the pores of early wood, and the tone of the year. The mean
 * between any two distances is one subtraction, so that crowded rings blend
 * exactly and never flicker.
 */
export function ringTable(trees: Tree[]): THREE.DataTexture {
  const data = new Float32Array(COUNT * trees.length * 4);
  trees.forEach((tree, k) => {
    const sum = [0, 0, 0, 0];
    let [ring, pause] = [0, 0];
    const parts = 4;
    for (let i = 1; i < COUNT; i++) {
      const from = tree.reach * ((i - 1) / (COUNT - 1)) ** 2;
      const wide = (tree.reach * (i / (COUNT - 1)) ** 2 - from) / parts;
      for (let p = 0; p < parts; p++) {
        const r = from + (p + 0.5) * wide;
        while (ring < tree.rings.length - 1 && tree.rings[ring].outer < r) ring++;
        while (pause < tree.pauses.length - 1 && tree.pauses[pause].level < r) pause++;
        const { inner, outer, estimate, year } = tree.rings[ring];
        const f = (r - inner) / (outer - inner);
        const w = wide / UNIT;
        if (f > 0) {
          // Pale early wood, then dark late wood, then a sharp end. Years between estimates are fainter.
          sum[0] += w * (estimate ? 1 : 0.45) * (0.16 * f + 0.84 * step(0.45, 1, f) ** 1.4);
          sum[2] += w * Math.exp(-3.4 * f);
          sum[3] += w * toneOf(year);
        } else sum[3] += w * toneOf(tree.start);
        const { level } = tree.pauses[pause];
        if (r <= level && r > level - resinWidth(tree.pauses[pause])) sum[1] += w;
      }
      data.set(sum, (k * COUNT + i) * 4);
    }
  });
  const texture = new THREE.DataTexture(data, WIDE, ROWS * trees.length, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return texture;
}

/** A square that repeats: the wood's rays, its pores, soft noise, and short fibres */
export function grain(): THREE.DataTexture {
  const n = 512;
  const out = new Uint8Array(n * n * 4);
  const layers = [0, 1, 2, 3].map(() => new Float32Array(n * n));
  let seed = 7;
  const luck = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const dab = (layer: Float32Array, x: number, y: number, wide: number, long: number, dark: number) => {
    for (let j = -Math.ceil(long); j <= long; j++) for (let i = -Math.ceil(wide); i <= wide; i++) {
      const v = dark * Math.max(0, 1 - (i / wide) ** 2 - (j / long) ** 2);
      const at = ((Math.round(y) + j + 2 * n) % n) * n + ((Math.round(x) + i + 2 * n) % n);
      layer[at] = Math.max(layer[at], v);
    }
  };
  for (let i = 0; i < 700; i++) dab(layers[0], luck() * n, luck() * n, 1.3 + 2.6 * luck() ** 3, 24 + 110 * luck(), 0.25 + 0.75 * luck());
  for (let i = 0; i < 1500; i++) dab(layers[1], luck() * n, luck() * n, 2 + 2.6 * luck(), 2.2 + 3.4 * luck(), 0.45 + 0.55 * luck());
  for (let i = 0; i < 6000; i++) dab(layers[3], luck() * n, luck() * n, 1.2, 3 + 9 * luck(), 0.3 + 0.7 * luck());
  for (let size = 6, weight = 0.5; size < 300; size *= 2, weight *= 0.52) {
    const grid = Float32Array.from({ length: size * size }, luck);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const [u, v] = [(x / n) * size, (y / n) * size];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [a, b] = [step(0, 1, u - i), step(0, 1, v - j)];
      const [i1, j1] = [(i + 1) % size, (j + 1) % size];
      layers[2][y * n + x] += weight * ((grid[j * size + i] * (1 - a) + grid[j * size + i1] * a) * (1 - b) + (grid[j1 * size + i] * (1 - a) + grid[j1 * size + i1] * a) * b);
    }
  }
  layers.forEach((layer, c) => layer.forEach((v, i) => { out[4 * i + c] = 255 * Math.min(1, v); }));
  const texture = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
