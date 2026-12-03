/**
 * Paint mixing for the colour analogy of Diffie–Hellman. A pot of paint is a list of equal
 * ingredients, and its colour is the weighted geometric mean of their linear reflectances, a rough
 * model of subtractive mixing (yellow and blue make green, mixing darkens). Mixing pots joins their
 * ingredient lists, so it is commutative and associative: base + a + b is the same pot whichever
 * order the ingredients go in, which is the whole point of the analogy.
 */

const FLOOR = 0.03;

function toLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function toSrgb(l: number): number {
  const s = l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(1, s)) * 255);
}

function parseHex(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** The colour of a pot holding equal amounts of each ingredient (hex colours, #rrggbb). */
export function mixPaint(ingredients: readonly string[]): string {
  if (ingredients.length === 0) return '#000000';
  const logs = [0, 0, 0];
  for (const hex of ingredients) {
    const rgb = parseHex(hex);
    for (let k = 0; k < 3; k++) logs[k] += Math.log(Math.max(FLOOR, toLinear(rgb[k])));
  }
  const out = logs.map((v) => toSrgb(Math.exp(v / ingredients.length)));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export interface PaintSwatch {
  name: string;
  hex: string;
}

export const PAINT_BASE: PaintSwatch = { name: 'yellow', hex: '#f5d33b' };

export const PAINT_SWATCHES: PaintSwatch[] = [
  { name: 'crimson', hex: '#d7263d' },
  { name: 'blue', hex: '#1f6feb' },
  { name: 'teal', hex: '#12a4a0' },
  { name: 'violet', hex: '#7b3fe4' },
  { name: 'orange', hex: '#f28c28' },
  { name: 'white', hex: '#f4f1ea' },
];
