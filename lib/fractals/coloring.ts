/** Colours for escape-time pictures. The graphics card and the processor shade from the same table. */

export interface ColorPalette {
  name: string;
  /** Positions run from 0 to 1. A palette whose ends differ is played forwards, then backwards. */
  stops: readonly (readonly [number, readonly [number, number, number]])[];
}

export const FRACTAL_PALETTES: readonly ColorPalette[] = [
  { name: 'Classic', stops: [[0, [0, 7, 100]], [0.16, [32, 107, 203]], [0.42, [237, 255, 255]], [0.6425, [255, 170, 0]], [0.8575, [40, 12, 0]], [1, [0, 7, 100]]] },
  { name: 'Fire', stops: [[0, [12, 0, 6]], [0.25, [128, 0, 0]], [0.5, [255, 128, 0]], [0.75, [255, 235, 80]], [1, [255, 255, 255]]] },
  { name: 'Ice', stops: [[0, [0, 0, 20]], [0.25, [0, 0, 128]], [0.5, [0, 128, 255]], [0.75, [128, 255, 255]], [1, [255, 255, 255]]] },
  // The end points and middle of cividis (Nuñez, Anderton and Renslow 2018), made to look alike with and without red–green vision.
  { name: 'Blue to gold (colour-blind safe)', stops: [[0, [0, 34, 78]], [0.25, [65, 77, 107]], [0.5, [124, 123, 120]], [0.75, [188, 175, 111]], [1, [254, 232, 56]]] },
  { name: 'Greys', stops: [[0, [12, 12, 16]], [1, [255, 255, 255]]] },
  { name: 'Ocean', stops: [[0, [0, 0, 30]], [0.3, [0, 50, 100]], [0.6, [0, 150, 180]], [0.8, [100, 200, 220]], [1, [200, 255, 255]]] },
  { name: 'Emerald', stops: [[0, [0, 20, 20]], [0.25, [0, 80, 60]], [0.5, [16, 185, 129]], [0.75, [110, 231, 183]], [1, [209, 250, 229]]] },
];

export const TABLE_SIZE = 512;
const tables = new Map<ColorPalette, Uint8Array>();

/** The palette as a loop of 512 colours (red, green, blue, 255). */
export function colourTable(palette: ColorPalette): Uint8Array {
  const known = tables.get(palette);
  if (known) return known;
  const { stops } = palette;
  const first = stops[0][1];
  const last = stops[stops.length - 1][1];
  const loops = first.every((v, i) => v === last[i]);
  const table = new Uint8Array(4 * TABLE_SIZE);
  for (let k = 0; k < TABLE_SIZE; k++) {
    const u = k / TABLE_SIZE;
    const t = loops ? u : 1 - Math.abs(2 * u - 1);
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const [p, a] = stops[i];
    const [q, b] = stops[i + 1];
    const f = (t - p) / (q - p);
    for (let j = 0; j < 3; j++) table[4 * k + j] = Math.round(a[j] + (b[j] - a[j]) * f);
    table[4 * k + 3] = 255;
  }
  tables.set(palette, table);
  return table;
}

/** How a picture is shaded: smoothly, in bands of equal escape time, or by distance to the set. */
export const SHADINGS = ['smooth', 'bands', 'distance'] as const;
export type Shading = (typeof SHADINGS)[number];

/** Colour of points that have not escaped. */
export const INSIDE: readonly [number, number, number] = [6, 6, 14];

/** Colours per doubling of the escape time beyond the quickest in view. */
export const CYCLES = 0.21;

/**
 * Colour of one pixel. `mu` is the escape time (−1 for none), `distance` the estimated distance to
 * the set in pixels, and `base` an escape time a little below the smallest in view, so that deep
 * views use the whole palette.
 */
export function shade(mu: number, distance: number, base: number, table: Uint8Array, shading: Shading, out: Uint8ClampedArray, at: number) {
  out[at + 3] = 255;
  if (mu < 0) {
    out[at] = INSIDE[0];
    out[at + 1] = INSIDE[1];
    out[at + 2] = INSIDE[2];
    return;
  }
  if (shading === 'distance') {
    // White far away, dark on the set, whatever the depth.
    const v = Math.min(1, Math.max(0, Math.pow(Math.max(0, distance) / 24, 0.35)));
    for (let j = 0; j < 3; j++) out[at + j] = INSIDE[j] + (250 - INSIDE[j]) * v;
    return;
  }
  const n = shading === 'bands' ? Math.floor(mu) : mu;
  const t = Math.log2(1 + Math.max(0, n - base) / 4) * CYCLES;
  const k = 4 * (Math.floor((t - Math.floor(t)) * TABLE_SIZE) % TABLE_SIZE);
  // Points within a pixel of the set are darkened, or threads thinner than a pixel would vanish.
  const near = Math.min(1, 0.25 + 0.75 * Math.max(0, distance));
  out[at] = table[k] * near;
  out[at + 1] = table[k + 1] * near;
  out[at + 2] = table[k + 2] * near;
}
