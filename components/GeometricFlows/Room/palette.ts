import * as THREE from 'three';
import type { Shape } from '@/lib/geometric-flows/wild-lines';

/** What a stone is called on its button, and its colours from the rim to the eye */
export type Stone = Shape | 'drawn';

/** One band: colour of the light that comes through, width, how softly it passes into the next (0 to 1), milkiness */
type Band = [string, number, number, number];
/** Hair-thin lines packed together: how many, their colour, the colour between them, width of them all, milkiness of the lines */
type Pack = [number, string, string, number, number];

/**
 * From the rim to the eye. Widths are shares of the way. The colours are chosen for looks, after photographs of
 * cut agates: a rusty rim, packs of hairlines, and broad quiet bands of almost clear stone beside them.
 */
const FAMILIES: Record<Stone, (Band | Pack)[]> = {
  // Smoke, honey and milk with a rusty rim
  coast: [
    ['6b220c', 0.7, 0.8, 0], ['bf480e', 1.1, 0.9, 0], ['f2952c', 0.7, 0.6, 0], ['fff4e0', 0.25, 0, 1], [8, 'fff1da', '552513', 3.2, 0.9], ['a9a29c', 3.4, 0.7, 0], ['fffaf0', 0.22, 0, 1],
    [11, 'fffaf0', '2a150c', 4.8, 1], ['d07a1c', 0.8, 0.8, 0], ['e2a550', 3.6, 0.8, 0], ['fff6e6', 0.1, 0, 1], ['ecc07c', 2.8, 0.8, 0], [5, 'fff6e8', '71401c', 1.7, 1], ['fbf0e0', 1.3, 0.7, 0.9],
    ['8d8580', 2.3, 0.7, 0], ['fffdf6', 0.25, 0.1, 1], ['e6dacb', 8.0, 0.5, 0],
  ],
  // Garnet red and straw, mostly dark
  star: [
    ['2c0907', 1.8, 0.8, 0], ['8c1d0c', 2.0, 0.9, 0], ['ffdf9a', 0.16, 0, 0.8], [5, 'ffd990', '4a0f0a', 1.9, 0.6], ['7a1a0e', 2.8, 0.7, 0], [9, 'ffeccc', '8a2413', 2.8, 0.9], ['d98a3c', 1.0, 0.8, 0.1], ['b59a80', 3.4, 0.7, 0.1],
    ['fff6e4', 0.3, 0.1, 1], ['a33a18', 0.8, 0.8, 0], [8, 'fff3da', '5d2016', 2.3, 1], ['cdb79c', 2.6, 0.7, 0.2], ['fffaf0', 0.5, 0.3, 1], ['e6dacb', 2.2, 0.5, 0.1],
  ],
  // Rose grey and milk, like stones from Botswana
  flower: [
    ['4a2226', 1.2, 0.8, 0], ['c07a72', 1.0, 0.8, 0.1], [9, 'fff0ea', '8a5a5c', 3.0, 1], ['a8979a', 3.0, 0.7, 0.1], ['fff8f4', 0.2, 0, 1], [6, 'ffe9e0', 'a4686a', 1.9, 0.9], ['e2bfb4', 1.4, 0.8, 0.5], ['93898f', 2.2, 0.8, 0.1],
    [14, 'ffffff', '75636a', 3.6, 1], ['f2ddd4', 1.5, 0.7, 0.8], ['b06a5e', 0.3, 0.5, 0], ['d8cbca', 2.8, 0.6, 0.2], ['fffaf8', 0.5, 0.2, 1], ['ece4e2', 2.0, 0.5, 0.1],
  ],
  // Moss, olive and grey
  leaf: [
    ['1f2612', 1.5, 0.8, 0], ['6e7136', 1.3, 0.9, 0], [6, 'eef0d2', '485026', 2.1, 0.9], ['8f9c86', 3.0, 0.7, 0.1], ['f8f8e6', 0.2, 0, 1], ['a79a4a', 1.0, 0.9, 0], [11, 'f6f6e4', '56603c', 3.2, 1], ['a9b4a4', 3.2, 0.7, 0.2],
    ['5f6a30', 0.4, 0.6, 0], ['f0eed8', 0.9, 0.5, 0.9], [7, 'ffffff', '76806a', 1.9, 1], ['d2d8c8', 2.6, 0.6, 0.2], ['e8ebe0', 2.0, 0.5, 0.1],
  ],
  // Blue-grey and white, with a brown rim
  spiral: [
    ['261a16', 1.1, 0.8, 0], ['8a6a50', 0.5, 0.7, 0], [6, 'f4f8fa', '43586a', 2.3, 1], ['6f8ba0', 2.8, 0.8, 0.1], ['ffffff', 0.18, 0, 1], ['93abb9', 1.6, 0.6, 0.2], [13, 'ffffff', '3e5266', 3.8, 1], ['aebfc8', 3.2, 0.7, 0.2],
    ['d2a870', 0.25, 0.4, 0], ['f2f6f6', 0.9, 0.5, 0.9], [6, 'ffffff', '607a8e', 1.7, 1], ['ccd8dd', 2.8, 0.6, 0.2], ['e6ecee', 2.0, 0.5, 0.1],
  ],
  // Smoky violet, like amethyst round the eye
  letter: [
    ['1d1420', 1.3, 0.8, 0], ['6a4a58', 1.0, 0.8, 0], [7, 'f4ecf4', '4a3a52', 2.5, 1], ['94889e', 3.0, 0.7, 0.1], ['fdf8ff', 0.2, 0, 1], ['b49ab8', 1.2, 0.8, 0.2], [10, 'ffffff', '5c4c6c', 3.0, 1], ['bdb2c4', 2.8, 0.7, 0.2],
    ['f6f0f4', 0.8, 0.4, 0.9], ['8a68a8', 1.4, 0.8, 0], [5, 'ffffff', '78608e', 1.3, 1], ['cbb6dc', 2.6, 0.6, 0.1], ['dccdea', 2.0, 0.5, 0.05],
  ],
  // Blue-grey and honey, for the visitor’s own line
  drawn: [
    ['3a2212', 1.3, 0.8, 0], ['c9792a', 1.0, 0.9, 0], ['fff2da', 0.16, 0, 1], [7, 'fff6e6', '6a5240', 2.7, 1], ['8c9aa6', 2.8, 0.7, 0.1], ['e0a654', 0.7, 0.9, 0], [11, 'ffffff', '55606c', 3.4, 1], ['b4bec6', 3.4, 0.7, 0.2],
    ['fffaf0', 0.3, 0.1, 1], ['d9b27a', 0.9, 0.8, 0.1], [7, 'ffffff', '7a7268', 1.9, 1], ['d4d6d6', 2.6, 0.6, 0.2], ['ebe6dd', 2.0, 0.5, 0.1],
  ],
};

const WIDE = 4096;
/** Repeatable noise along one line */
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const wave = (x: number) => { const i = Math.floor(x); const f = x - i; const e = f * f * (3 - 2 * f); return hash(i) * (1 - e) + hash(i + 1) * e; };
const linear = (hex: string) => [0, 2, 4].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/**
 * How strongly a stone swallows red, green and blue at each moment, and how milky it is.
 * Left is the eye and right the rim, by the radius of a circle with the area that is left.
 */
export function paintBands(name: Stone): THREE.DataTexture {
  const data = new Uint16Array(WIDE * 4);
  const row = Object.keys(FAMILIES).indexOf(name);
  const bands = FAMILIES[name].flatMap((b, i): Band[] => {
    if (b.length === 4) return [b];
    const [many, line, ground, wide, milk] = b;
    // No two lines of a pack are equally wide or equally far apart
    const sizes = Array.from({ length: 2 * many }, (_, k) => (k % 2 ? 0.4 + 2.2 * hash(i * 31 + k * 7.3 + row) ** 2 : 0.18 + 1.1 * hash(i * 17 + k * 3.7 + row) ** 3));
    const all = sizes.reduce((x, y) => x + y, 0);
    return sizes.map((w, k) => [k % 2 ? ground : line, (w * wide) / all, k % 2 ? 0.35 : 0, k % 2 ? 0 : milk]);
  });
  const whole = bands.reduce((all, b) => all + b[1], 0);
  const logs = bands.map(([hex]) => linear(hex).map((v) => -Math.log(Math.max(v, 0.002))));
  const ends: number[] = [];
  // The line covers much ground in its first moments, so the first bands are short
  let sum = 0;
  bands.forEach((b, i) => { sum += b[1] / whole; ends[i] = sum ** 1.25; });
  let at = 0;
  for (let i = WIDE - 1; i >= 0; i--) {
    const out = 1 - (i + 0.5) / WIDE;
    while (at < bands.length - 1 && out > ends[at]) at++;
    const before = at ? ends[at - 1] : 0;
    const into = (out - before) / (ends[at] - before);
    const next = Math.min(at + 1, bands.length - 1);
    // Soft bands pass gradually into the next, and thin lines stay sharp
    const soft = 0.8 * bands[at][2];
    const blend = soft ? 0.8 * Math.max(0, (into - 1 + soft) / soft) ** 2 : 0;
    // Broad bands are almost empty: a slow change, and a few lines that can hardly be seen
    const faint = bands[at][1] > 0.9 ? 0.22 * Math.max(0, wave(out * 210 + row * 31) - 0.62) + 0.10 * (wave(out * 46 + row * 9) - 0.5) : 0;
    for (let c = 0; c < 3; c++) {
      const a = logs[at][c] + (logs[next][c] - logs[at][c]) * blend;
      data[i * 4 + c] = THREE.DataUtils.toHalfFloat(a * (0.9 + 0.2 * into) + faint);
    }
    data[i * 4 + 3] = THREE.DataUtils.toHalfFloat(bands[at][3] + (bands[next][3] - bands[at][3]) * blend);
  }
  const t = new THREE.DataTexture(data, WIDE, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  // Each half-size copy blurs the bands by as much, for places where they are finer than a pixel
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
