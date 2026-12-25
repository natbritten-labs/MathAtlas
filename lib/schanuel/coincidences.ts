/**
 * Every value that can be written with a few copies of e, π and small whole numbers, sorted by how close it comes
 * to a whole number, beside what luck alone would give.
 */
export interface Coincidence {
  source: string;
  value: number;
  /** Distance to the nearest whole number. */
  gap: number;
}
export interface Trawl {
  /** Different values looked at, not counting those where the letters cancel. */
  count: number;
  /** Values that are whole because the letters cancel, as in e ÷ e. */
  trivial: number;
  closest: Coincidence[];
}

type Entry = { v: number; s: string; bind: number };
/** Beyond this doubles could not place the value against a whole number to nine decimals. */
const BIGGEST = 1e5;
const SAME = 1e-10;

export function trawl(leaves: number, keep = 40): Trawl {
  const start: Entry[] = [
    { v: Math.E, s: 'e', bind: 9 },
    { v: Math.PI, s: 'pi', bind: 9 },
    { v: 2, s: '2', bind: 9 },
    { v: 3, s: '3', bind: 9 },
  ];
  const levels: Entry[][] = [[], start];
  const seen = new Set<string>(start.map((e) => e.v.toPrecision(11)));
  const wrap = (e: Entry, need: number) => (e.bind < need ? `(${e.s})` : e.s);
  const push = (to: Entry[], v: number, s: () => string, bind: number) => {
    if (!(Math.abs(v) < BIGGEST) || !(Math.abs(v) > 1e-6)) return;
    const key = v.toPrecision(11);
    if (seen.has(key)) return;
    seen.add(key);
    to.push({ v, s: s(), bind });
  };
  for (let n = 2; n <= leaves; n++) {
    const next: Entry[] = [];
    for (let k = 1; k < n; k++) {
      for (const a of levels[k]) {
        for (const b of levels[n - k]) {
          if (k <= n - k) {
            push(next, a.v + b.v, () => `${a.s}+${wrap(b, 2)}`, 1);
            push(next, a.v * b.v, () => `${wrap(a, 3)}*${wrap(b, 4)}`, 3);
          }
          push(next, a.v - b.v, () => `${a.s}-${wrap(b, 2)}`, 1);
          push(next, a.v / b.v, () => `${wrap(a, 3)}/${wrap(b, 4)}`, 3);
          if (a.v > 0) push(next, a.v ** b.v, () => `${wrap(a, 9)}^${wrap(b, 9)}`, 5);
        }
      }
    }
    levels.push(next);
  }
  const all: Coincidence[] = [];
  let trivial = 0;
  for (const level of levels) {
    for (const e of level) {
      if (!/e|pi/.test(e.s) || e.v < 0) continue;
      const gap = Math.abs(e.v - Math.round(e.v));
      if (gap < SAME * Math.max(1, e.v)) trivial++;
      else if (Math.round(e.v) !== 0) all.push({ source: e.s, value: e.v, gap });
    }
  }
  all.sort((a, b) => a.gap - b.gap);
  // π³ − 2 comes exactly as close as π³ does: list such a family once.
  const closest: Coincidence[] = [];
  for (const c of all) {
    if (closest.length === keep) break;
    if (!closest.some((d) => Math.abs(d.gap - c.gap) < 1e-9)) closest.push(c);
  }
  return { count: all.length, trivial, closest };
}
