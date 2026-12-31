import * as THREE from 'three';
import { centreOfArea, type PlateSize } from '@/lib/information-theory/mobile';

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const POINTS = 96;            // round the edge of a plate
const CELL = 160;
const [COLUMNS, ROWS] = [8, 8];
/** Room round a letter in its cell, as a share of the cell */
const EM = 0.6;
/** Letters painted on pale metal have no bridges. They follow the 26 that are cut through. */
export const SOLID = 26;
/** The digit 0. The digit 1 comes after it. */
export const DIGIT = 52;

const PAINT: Record<string, [number, number, number]> = {
  vermilion: [0.84, 0.052, 0.012], black: [0.010, 0.011, 0.014], blue: [0.022, 0.060, 0.44],
  lemon: [0.95, 0.66, 0.035], white: [0.90, 0.89, 0.86],
};
/** Colour and cut of each letter's plate. A minus sign turns the cut over. */
const DESIGN: Record<string, [keyof typeof PAINT, number]> = {
  E: ['vermilion', 1], N: ['black', 2], I: ['lemon', 3], A: ['blue', 4], T: ['black', -1], O: ['white', 5], S: ['vermilion', -3], R: ['black', 4], H: ['blue', -2],
  D: ['lemon', 1], L: ['vermilion', 6], W: ['lemon', -4], G: ['vermilion', 5], U: ['white', 3], Y: ['blue', 6], C: ['black', -5], B: ['vermilion', -1], F: ['white', 2],
  M: ['lemon', 3], P: ['black', -6], K: ['blue', 1], X: ['vermilion', 2], Q: ['black', 5], V: ['black', 6], Z: ['vermilion', -4], J: ['blue', 3],
};
/** Cuts, as points that a smooth edge runs through, counter-clockwise */
const CUTS: [number, number][][] = [
  // A broad leaf, a sail, a pebble, a fin, a shield, a drop
  [[0.10, 1.12], [-0.42, 0.72], [-0.74, 0.12], [-0.60, -0.50], [-0.10, -0.92], [0.42, -0.74], [0.72, -0.18], [0.62, 0.52]],
  [[-0.08, 1.16], [-0.36, 0.60], [-0.62, -0.16], [-0.80, -0.78], [-0.30, -0.92], [0.40, -0.80], [0.84, -0.56], [0.56, 0.10], [0.24, 0.74]],
  [[0.0, 0.92], [-0.56, 0.74], [-0.84, 0.18], [-0.70, -0.44], [-0.16, -0.76], [0.46, -0.72], [0.86, -0.28], [0.80, 0.34], [0.46, 0.76]],
  [[0.18, 1.10], [-0.34, 0.80], [-0.72, 0.24], [-0.84, -0.40], [-0.62, -0.88], [-0.06, -0.70], [0.44, -0.40], [0.74, 0.10], [0.62, 0.74]],
  [[0.02, 0.88], [-0.46, 0.86], [-0.78, 0.52], [-0.70, -0.12], [-0.36, -0.70], [0.04, -1.04], [0.44, -0.62], [0.74, -0.04], [0.80, 0.54], [0.48, 0.86]],
  [[0.0, 1.24], [-0.22, 0.72], [-0.58, 0.14], [-0.68, -0.44], [-0.36, -0.88], [0.10, -0.96], [0.54, -0.74], [0.70, -0.24], [0.52, 0.28], [0.20, 0.74]],
];

/** One letter's plate, with an area of metal of exactly 1, and its middle (its centre of area) at 0 */
export interface Plate {
  edge: [number, number][];
  paint: [number, number, number];
  cut: boolean;                      // cut through, or painted
  letter: number;                    // height of its cell in the drawing of letters
  shift: [number, number];           // from the middle of the plate to the middle of the cell
  high: number;                      // from the middle up to the highest point
  hole: number;                      // and up to the hole it hangs by, straight above the middle
  size: PlateSize;
}

function smoothEdge(points: [number, number][]): [number, number][] {
  const n = points.length;
  return Array.from({ length: POINTS }, (_, k) => {
    const at = (k * n) / POINTS;
    const i = Math.floor(at);
    const t = at - i;
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => points[(i + o + n) % n]);
    return [0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t)) as [number, number];
  });
}

/** Squared distance along a line to the nearest marked place (Felzenszwalb and Huttenlocher) */
function nearest(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = 0;
    do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r)); } while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}

/** `start` gives each place its squared distance to the edge if the edge crosses it, else 0 or something huge */
function distances(start: (i: number) => number): Float64Array {
  const grid = Float64Array.from({ length: CELL * CELL }, (_, i) => start(i));
  const [f, d, v, z] = [new Float64Array(CELL), new Float64Array(CELL), new Int32Array(CELL), new Float64Array(CELL + 1)];
  for (const [step, next] of [[CELL, 1], [1, CELL]]) for (let c = 0; c < CELL; c++) {
    for (let i = 0; i < CELL; i++) f[i] = grid[c * next + i * step];
    nearest(f, CELL, d, v, z);
    for (let i = 0; i < CELL; i++) grid[c * next + i * step] = d[i];
  }
  return grid;
}

/**
 * The letters as distances to their edge, so that they stay sharp at any size, and the plates.
 * A cut letter takes metal away, so its plate is made larger by just as much.
 */
export function makePlates() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = CELL;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  const picture = new Uint8Array(CELL * COLUMNS * CELL * ROWS);
  const holes: { area: number; x: number; y: number }[] = [];
  const draw = (character: string, cell: number, bridge: boolean) => {
    pen.globalCompositeOperation = 'source-over';
    pen.clearRect(0, 0, CELL, CELL);
    pen.font = `600 ${Math.round(CELL * EM / 0.72)}px "Avenir Next", Futura, "Century Gothic", Montserrat, "Segoe UI", Roboto, sans-serif`;
    pen.textAlign = 'center';
    pen.fillText(character, CELL / 2, CELL / 2 + CELL * EM / 2);
    // The middles of these letters would fall out of a plate without a bridge
    if (bridge && 'ABDOPQR'.includes(character)) {
      pen.globalCompositeOperation = 'destination-out';
      pen.fillRect(CELL * 0.515, 0, CELL * 0.05, CELL);
    }
    const ink = pen.getImageData(0, 0, CELL, CELL).data;
    // Half-covered pixels say where in the pixel the edge runs, which keeps slanted strokes straight
    const cover = (i: number) => ink[i * 4 + 3] / 255;
    const [out, within] = [(a: number) => a, (a: number) => 1 - a].map((side) => distances((i) => { const a = side(cover(i)); return a === 1 ? 0 : a === 0 ? 1e10 : Math.max(0, 0.5 - a) ** 2; }));
    let [area, x, y] = [0, 0, 0];
    const [left, top] = [(cell % COLUMNS) * CELL, Math.floor(cell / COLUMNS) * CELL];
    for (let i = 0; i < CELL * CELL; i++) {
      const [px, py] = [i % CELL, Math.floor(i / CELL)];
      const away = Math.sqrt(within[i]) - Math.sqrt(out[i]);
      picture[(top + py) * CELL * COLUMNS + left + px] = Math.max(0, Math.min(255, 128 + away * 8));
      const share = cover(i) / (CELL * CELL);
      area += share;
      x += share * ((px + 0.5) / CELL - 0.5);
      y += share * (0.5 - (py + 0.5) / CELL);
    }
    holes[cell] = { area, x: x / area, y: y / area };
  };
  [...LETTERS].forEach((c, i) => { draw(c, i, true); draw(c, i + SOLID, false); });
  [...'01'].forEach((c, i) => draw(c, DIGIT + i, false));
  const letters = new THREE.DataTexture(picture, CELL * COLUMNS, CELL * ROWS, THREE.RedFormat);
  letters.minFilter = THREE.LinearMipmapLinearFilter;
  letters.magFilter = THREE.LinearFilter;
  letters.generateMipmaps = true;
  letters.anisotropy = 4;
  letters.needsUpdate = true;

  const plates = [...LETTERS].map((c, i): Plate => {
    const [paint, cutting] = DESIGN[c];
    const flip = Math.sign(cutting);
    const raw = smoothEdge(CUTS[Math.abs(cutting) - 1]);
    const points = flip < 0 ? raw.map(([x, y]) => [-x, y] as [number, number]).reverse() : raw;
    const whole = centreOfArea(points);
    const middle = points.map(([x, y]) => [x - whole.x, y - whole.y] as [number, number]);
    const room = Math.min(...middle.map(([x, y]) => Math.hypot(x, y)));
    const cut = paint !== 'lemon' && paint !== 'white';
    const cell = (room * 1.22) / EM;
    const hole = holes[cut ? i : i + SOLID];
    // The hole's own middle lies on the plate's, so the plate still hangs straight
    const scale = 1 / Math.sqrt(whole.area - (cut ? hole.area * cell * cell : 0));
    const edge = middle.map(([x, y]) => [x * scale, y * scale] as [number, number]);
    const high = Math.max(...edge.map((p) => p[1]));
    const above = Math.min(...edge.map((p, k) => { const q = edge[(k + 1) % POINTS]; return p[1] > 0 && p[0] * q[0] <= 0 ? p[1] + ((q[1] - p[1]) * p[0]) / (p[0] - q[0] || 1) : Infinity; }));
    return {
      edge, cut, high, paint: PAINT[paint], letter: cell * scale, hole: above - 0.075,
      shift: [-hole.x * cell * scale, -hole.y * cell * scale],
      size: { half: Math.max(...edge.map((p) => Math.abs(p[0]))) * 1.04, tall: high - Math.min(...edge.map((p) => p[1])) },
    };
  });
  const edges = new THREE.DataTexture(new Float32Array(plates.flatMap((p) => p.edge.flatMap(([x, y]) => [x, y, 0, 1]))), POINTS, LETTERS.length, THREE.RGBAFormat, THREE.FloatType);
  edges.needsUpdate = true;
  return { letters, edges, plates };
}

/** A round sheet with a front, a back and a rim: the vertex shader gives it its letter's cut */
export function sheet(): THREE.InstancedBufferGeometry {
  const RINGS = [0, 0.25, 0.5, 0.7, 0.85, 0.95, 1];
  const [position, index]: [number[], number[]] = [[], []];
  // x: which point of the edge, y: how far out to it, z: front 1, back −1, and rim ±2
  const strip = (rows: [number, number][], flip: boolean) => {
    const start = position.length / 3;
    for (const [out, face] of rows) for (let k = 0; k <= POINTS; k++) position.push(k % POINTS, out, face);
    for (let r = 0; r + 1 < rows.length; r++) for (let k = 0; k < POINTS; k++) {
      const a = start + r * (POINTS + 1) + k;
      const b = a + POINTS + 1;
      index.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1]));
    }
  };
  strip(RINGS.map((r) => [r, 1]), false);
  strip(RINGS.map((r) => [r, -1]), true);
  strip([[1, 2], [1, -2]], false);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}
