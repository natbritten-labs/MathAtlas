import * as THREE from 'three';
import { ALPHABET } from '@/lib/language-models/tokenizer';

/** Letters are drawn once, large, and kept as distances to their edge, from which the shader cuts the metal. Lengths are in ems. */
const CHARACTERS = [...ALPHABET.replace(/[\n ]/g, ''), '%', '<', '>', '¶'];
const CELL = 160;
const EM = 100; // pixels
export const CELL_EMS = CELL / EM;
const COLUMNS = 12;
const ROWS = Math.ceil(CHARACTERS.length / COLUMNS);
const FONT = `${EM}px Georgia, "Noto Serif", "Times New Roman", serif`;
/** From the middle of a body down to the line the letters stand on */
const BASELINE = 0.27;
/** How far around a letter distances are known */
const REACH = 0.3;
const SPACE = 0.3;

/** Squared distance to the nearest zero along one line of n samples (Felzenszwalb and Huttenlocher, 2012) */
function sweep(f: Float64Array, at: number, step: number, n: number, line: Float64Array, v: Int32Array, z: Float64Array) {
  for (let i = 0; i < n; i++) line[i] = f[at + i * step];
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (line[q] - line[r] + q * q - r * r) / (2 * (q - r));
    } while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  for (let q = 0, j = 0; q < n; q++) {
    while (z[j + 1] < q) j++;
    f[at + q * step] = line[v[j]] + (q - v[j]) ** 2;
  }
}

export interface Typeface {
  texture: THREE.DataTexture;
  /** How wide a character is */
  advance(c: string): number;
  /** Its square in the texture: left, top, width and height */
  square(c: string): [number, number, number, number] | null;
}

export function castType(): Typeface | null {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = CELL;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return null;
  pen.font = FONT;
  pen.textAlign = 'center';
  pen.fillStyle = '#fff';
  const [W, H] = [COLUMNS * CELL, ROWS * CELL];
  const data = new Uint16Array(W * H);
  const advances = new Map([[' ', SPACE], ['\n', 0]]);
  const places = new Map<string, [number, number, number, number]>();
  const n = CELL * CELL;
  const [outer, inner, line] = [new Float64Array(n), new Float64Array(n), new Float64Array(CELL)];
  const [v, z] = [new Int32Array(CELL), new Float64Array(CELL + 1)];
  CHARACTERS.forEach((c, k) => {
    pen.clearRect(0, 0, CELL, CELL);
    pen.fillText(c, CELL / 2, CELL / 2 + BASELINE * EM);
    advances.set(c, pen.measureText(c).width / EM + 0.03);
    const { data: ink } = pen.getImageData(0, 0, CELL, CELL);
    for (let i = 0; i < n; i++) {
      // Partly covered pixels say how near the edge is
      const a = ink[4 * i + 3] / 255;
      outer[i] = a >= 1 ? 0 : a <= 0 ? 1e20 : Math.max(0, 0.5 - a) ** 2;
      inner[i] = a <= 0 ? 0 : a >= 1 ? 1e20 : Math.max(0, a - 0.5) ** 2;
    }
    for (const f of [outer, inner]) {
      for (let i = 0; i < CELL; i++) sweep(f, i, CELL, CELL, line, v, z);
      for (let i = 0; i < CELL; i++) sweep(f, i * CELL, 1, CELL, line, v, z);
    }
    const [col, row] = [k % COLUMNS, Math.floor(k / COLUMNS)];
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
      const i = y * CELL + x;
      const d = (Math.sqrt(inner[i]) - Math.sqrt(outer[i])) / EM;
      data[(row * CELL + y) * W + col * CELL + x] = THREE.DataUtils.toHalfFloat(Math.max(-REACH, Math.min(REACH, d)));
    }
    places.set(c, [col / COLUMNS, row / ROWS, 1 / COLUMNS, 1 / ROWS]);
  });
  const texture = new THREE.DataTexture(data, W, H, THREE.RedFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { texture, advance: (c) => advances.get(c) ?? 0.5, square: (c) => places.get(c) ?? null };
}

export const widthOf = (face: Typeface, text: string) => [...text].reduce((w, c) => w + face.advance(c), 0);

/** Where one piece stands: its line, its left side, its width, and the space it lost at the start of a line */
export interface Spot { row: number; x: number; width: number; trim: number }

/** Set pieces into lines `measure` wide. A word is never cut, however many pieces it is made of. */
export function setLines(face: Typeface, texts: readonly string[], measure: number): Spot[] {
  const spots: Spot[] = [];
  let [row, x] = [0, 0];
  let word = 0; // the piece that began this word
  texts.forEach((text, i) => {
    if (text.includes('\n')) {
      spots.push({ row, x, width: 0, trim: 0 });
      row++;
      x = 1;
      word = i + 1;
      return;
    }
    const trim = x === 0 && text[0] === ' ' ? face.advance(' ') : 0;
    const width = widthOf(face, text) - trim;
    if (text[0] === ' ') word = i;
    spots.push({ row, x, width, trim });
    x += width;
    if (x > measure && spots[word].x > 1.01) {
      // Take the whole word to the next line
      row++;
      x = 0;
      for (let k = word; k <= i; k++) {
        const lost = k === word && texts[k][0] === ' ' ? face.advance(' ') : 0;
        spots[k] = { row, x, width: widthOf(face, texts[k]) - lost, trim: lost };
        x += spots[k].width;
      }
    }
  });
  return spots;
}
