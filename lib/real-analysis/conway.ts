/**
 * Conway's base-13 function. Write x in base 13 with the digits 0–9, +, −, and a point. If the
 * digits of x end, from some place on, in something like "+ 3 . 1 4 1 5 …" (a sign, some decimal
 * digits, one point, then decimal digits for ever), f(x) is the number they spell. Otherwise f(x) = 0.
 */
import { absBig, addQ, decimalQ, exact, floorDiv, mulQ, powBig, q, type Q } from './rational';

/** 0–9, then ⊕ (10), ⊖ (11) and ⊙ (12). */
export const SYMBOLS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '⊕', '⊖', '⊙'] as const;
const PLUS = 10;
const MINUS = 11;
const POINT = 12;
const THIRTEEN = BigInt(13);

/** Digits after the point in base 13, split where they start to repeat. Null if the cycle is too long to find. */
export function base13(x: Q, limit = 5000): { start: number[]; cycle: number[] } | null {
  let r = x.n - floorDiv(x.n, x.d) * x.d;
  const seen = new Map<bigint, number>();
  const digits: number[] = [];
  while (!seen.has(r)) {
    if (digits.length > limit) return null;
    seen.set(r, digits.length);
    r *= THIRTEEN;
    digits.push(Number(r / x.d));
    r %= x.d;
  }
  const at = seen.get(r)!;
  return { start: digits.slice(0, at), cycle: digits.slice(at) };
}

/** The exact value at a fraction, or null if its digits take too long to repeat. */
export function conway(x: Q): Q | null {
  const d = base13(x);
  if (!d) return null;
  if (d.cycle.some((v) => v > 9)) return q(0);
  const point = d.start.lastIndexOf(POINT);
  const sign = Math.max(d.start.lastIndexOf(PLUS), d.start.lastIndexOf(MINUS));
  // the last three special symbols must read: sign, then point, with nothing special in between
  if (point < 0 || sign < 0 || sign > point) return q(0);
  if (d.start.slice(sign + 1, point).some((v) => v > 9)) return q(0);
  const whole = BigInt(d.start.slice(sign + 1, point).join('') || '0');
  const tail = d.start.slice(point + 1);
  const scale = powBig(10, tail.length);
  let v = addQ(q(whole), q(BigInt(tail.join('') || '0'), scale));
  v = addQ(v, q(BigInt(d.cycle.join('') || '0'), scale * (powBig(10, d.cycle.length) - BigInt(1))));
  return d.start[sign] === MINUS ? mulQ(v, q(-1)) : v;
}

/** A point strictly inside (centre − half, centre + half) where the function takes the value `target`. */
export function solveConway(centre: Q, half: Q, target: Q, places = 30): { x: Q; digits: number[]; kept: number } {
  // keep the digits of the centre until one unit of the next place fits in the window
  let kept = 1;
  while (powBig(13, kept) * half.n <= half.d * BigInt(2)) kept++;
  const whole = floorDiv(centre.n, centre.d);
  const f = { n: centre.n - whole * centre.d, d: centre.d };
  let head = floorDiv(f.n * powBig(13, kept), f.d);
  const digits: number[] = [];
  for (let k = 0; k < kept; k++) {
    digits.unshift(Number(head % THIRTEEN));
    head /= THIRTEEN;
  }
  const text = decimalQ({ n: absBig(target.n), d: target.d }, places).replace(/0+$/, '');
  const [int, dec = ''] = text.split('.');
  const spell = [target.n < BigInt(0) ? MINUS : PLUS, ...[...int].map(Number), POINT, ...[...dec].map(Number)];
  const all = [...digits, ...spell];
  let n = BigInt(0);
  for (const v of all) n = n * THIRTEEN + BigInt(v);
  return { x: addQ(q(whole), q(n, powBig(13, all.length))), digits: all, kept };
}

/** Points of the graph in a window: fractions with a random tail of `depth` digits, and their exact values. */
export function scatter(centre: Q, half: Q, count: number, random: () => number, depth = 9): { t: number; y: number }[] {
  const out: { t: number; y: number }[] = [];
  let kept = 1;
  while (powBig(13, kept) * half.n <= half.d * BigInt(8)) kept++;
  const scale = powBig(13, kept);
  const lo = { n: centre.n * half.d - half.n * centre.d, d: centre.d * half.d };
  const cells = Number(floorDiv(BigInt(2) * half.n * scale, half.d));
  const first = floorDiv(lo.n * scale, lo.d) + BigInt(1);
  for (let k = 0; k < count; k++) {
    // tails with a sign and a point, or nearly every value would be 0
    const cell = Math.floor(random() * Math.max(1, cells - 1));
    const tail = Array.from({ length: depth }, () => Math.floor(random() * 13));
    const at = Math.floor(random() * 3);
    tail[at] = random() < 0.5 ? PLUS : MINUS;
    const dot = at + 1 + Math.floor(random() * 3);
    for (let i = at + 1; i < depth; i++) tail[i] = i === dot ? POINT : tail[i] % 10;
    let n = first + BigInt(cell);
    for (const d of tail) n = n * THIRTEEN + BigInt(d);
    const y = conway({ n, d: scale * powBig(13, depth) });
    if (!y) continue;
    let within = 0;
    for (let i = depth - 1; i >= 0; i--) within = (within + tail[i]) / 13;
    const offset = Number(first * lo.d - lo.n * scale) / Number(lo.d);
    out.push({ t: -1 + (2 * (offset + cell + within)) / Math.max(1, cells), y: Number(y.n) / Number(y.d) });
  }
  return out;
}

/** A fraction typed as "3/7" or "0.25". */
export function readFraction(source: string): Q | null {
  const s = source.trim().replace('−', '-');
  try {
    const m = /^([^/]+)\/([^/]+)$/.exec(s);
    if (m) {
      const [a, b] = [exact(m[1]), exact(m[2])];
      return b.n === BigInt(0) ? null : q(a.n * b.d, a.d * b.n);
    }
    return exact(s);
  } catch {
    return null;
  }
}
