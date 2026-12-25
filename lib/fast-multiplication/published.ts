import { PACKED, type Packed } from './data/schemes';
import type { Scheme } from './scheme';

export interface Published {
  id: string;
  scheme: Scheme;
  products: number;
  /** Which numbers it works for. */
  over: string;
  /** Who first reached this number of products. */
  note: string;
}

const SIGNS: Record<string, number> = { '+': 1, '-': -1, '.': 0 };

function unpack([m, n, p, , field, u, v, w]: Packed): Scheme {
  const words = (t: string) => t.split(' ');
  if (field !== 'C') {
    const read = (t: string) => words(t).map((r) => Array.from(r, (ch) => SIGNS[ch]));
    return { m, n, p, u: read(u), v: read(v), w: read(w), mod2: field === 'GF2' || undefined };
  }
  const code = (ch: string) => ch.charCodeAt(0) - 97;
  const re = (t: string) => words(t).map((r) => Array.from(r, (ch) => Math.floor(code(ch) / 5) - 2));
  const im = (t: string) => words(t).map((r) => Array.from(r, (ch) => (code(ch) % 5) - 2));
  return { m, n, p, u: re(u), v: re(v), w: re(w), im: { u: im(u), v: im(v), w: im(w) }, scale: 2 };
}

/** Who first reached each count, by "m×n×p:products". Credits follow the catalogue at fmm.univ-lille.fr, December 2026. */
const NOTES: Record<string, string> = {
  '2×2×3:11': 'Strassen’s seven products and four more',
  '2×2×5:18': 'John Hopcroft and Leslie Kerr, 1971',
  '2×3×3:15': 'John Hopcroft and Leslie Kerr, 1971',
  '2×3×4:20': 'John Hopcroft and Leslie Kerr, 1971',
  '2×4×4:26': 'John Hopcroft and Leslie Kerr, 1971',
  '2×5×5:40': 'John Hopcroft and Leslie Kerr, 1971',
  '3×3×3:23': 'Julian Laderman reached 23 in 1976',
  '3×3×5:36': 'Alexey Smirnov, 2013',
  '3×4×5:47': 'AlphaTensor, 2022',
  '3×5×5:58': 'Alexandre Sedoglavic and Alexey Smirnov, 2021',
  '4×4×4:49': 'Strassen’s scheme inside itself, 1969',
  '4×4×5:61': 'AlphaEvolve, 2025',
  '4×4×6:73': 'Alexey Smirnov, 2023',
  '4×5×5:76': 'AlphaTensor, 2022',
  '5×5×5:93': 'Jakob Moosbauer and Michael Poole, 2025',
  '4×4×4:47': 'AlphaTensor, 2022',
  '4×4×4:48': 'AlphaEvolve, 2025',
};

/** Every bundled scheme, smallest first. The list is built once, on first use. */
let cache: Published[] | null = null;
export function publishedSchemes(): Published[] {
  cache ??= PACKED.map((t) => {
    const [m, n, p, products, field] = t;
    const id = `${m}×${n}×${p}:${products}`;
    return {
      id, products, scheme: unpack(t),
      over: field === 'Z' ? 'any numbers' : field === 'GF2' ? 'modulo 2 only' : 'complex numbers',
      note: NOTES[id] ?? '',
    };
  }).sort((a, b) => a.scheme.m * a.scheme.n * a.scheme.p - b.scheme.m * b.scheme.n * b.scheme.p || b.products - a.products);
  return cache;
}
