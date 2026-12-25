/**
 * Adding without multiplying (Presburger, 1929) can be decided. Following Büchi (1960), numbers are fed to a finite machine in
 * binary, ones place first, one track for each variable; and, or, not and “there is” become operations on machines.
 */
import { type Formula, type Term, freeVars, isBinary, isQuantified, showTerm } from './formula';

export interface Machine {
  /** Tracks, in alphabetical order. Letter bit j belongs to track j. */
  tracks: readonly string[];
  /** next[state · 2^tracks + letter]. State 0 is the start. */
  next: Int32Array;
  accept: Uint8Array;
}
export class NotLinear extends Error {}
export class TooManyStates extends Error {}
const MAX_STATES = 4000;

interface Linear {
  c: number;
  x: Map<string, number>;
}
function linear(t: Term): Linear {
  if (t.t === 'var') return { c: 0, x: new Map([[t.name, 1]]) };
  if (!t.args.length && /^\d+$/.test(t.name)) return { c: Number(t.name), x: new Map() };
  if (t.name === '+' && t.args.length === 2) {
    const [a, b] = t.args.map(linear);
    const x = new Map(a.x);
    b.x.forEach((n, k) => x.set(k, (x.get(k) ?? 0) + n));
    return { c: a.c + b.c, x };
  }
  if (t.name === '·' && t.args.length === 2) {
    const [a, b] = t.args.map(linear);
    if (a.x.size && b.x.size) throw new NotLinear('two unknowns may not be multiplied here: that is where deciding stops being possible');
    const [k, y] = a.x.size ? [b.c, a] : [a.c, b];
    return { c: k * y.c, x: new Map([...y.x].map(([n, m]) => [n, m * k])) };
  }
  throw new NotLinear(`${showTerm(t)} is not a number, a letter from r to z, or a sum`);
}

function explore(tracks: readonly string[], start: string, step: (state: string, letter: number) => string, accepts: (state: string) => boolean): Machine {
  const id = new Map([[start, 0]]);
  const list = [start];
  const next: number[] = [];
  for (let i = 0; i < list.length; i++)
    for (let a = 0; a < 1 << tracks.length; a++) {
      const s = step(list[i], a);
      let j = id.get(s);
      if (j === undefined) {
        j = list.push(s) - 1;
        if (list.length > MAX_STATES) throw new TooManyStates();
        id.set(s, j);
      }
      next.push(j);
    }
  return minimize({ tracks, next: Int32Array.from(next), accept: Uint8Array.from(list, (s) => (accepts(s) ? 1 : 0)) });
}

/** Moore's method: split states until those left together can never be told apart. */
export function minimize(m: Machine): Machine {
  const n = m.accept.length;
  const w = 1 << m.tracks.length;
  let group = Int32Array.from(m.accept);
  let count = new Set(group).size;
  for (;;) {
    const ids = new Map<string, number>();
    const now = new Int32Array(n);
    for (let s = 0; s < n; s++) {
      let k = `${group[s]}`;
      for (let a = 0; a < w; a++) k += `,${group[m.next[s * w + a]]}`;
      let g = ids.get(k);
      if (g === undefined) ids.set(k, (g = ids.size));
      now[s] = g;
    }
    group = now;
    if (ids.size === count) break;
    count = ids.size;
  }
  // The first state met has group 0, so the start stays first.
  const next = new Int32Array(count * w);
  const accept = new Uint8Array(count);
  for (let s = 0; s < n; s++) {
    accept[group[s]] = m.accept[s];
    for (let a = 0; a < w; a++) next[group[s] * w + a] = group[m.next[s * w + a]];
  }
  return { tracks: m.tracks, next, accept };
}

function compare(l: Linear, op: string): Machine {
  // l compared with 0, as Σ aᵢxᵢ (op) −c.
  const tracks = [...l.x].filter(([, a]) => a !== 0).map(([x]) => x).sort();
  const coef = tracks.map((x) => l.x.get(x)!);
  const sum = (letter: number) => coef.reduce((s, a, j) => s + (letter & (1 << j) ? a : 0), 0);
  const target = op === '<' ? -l.c - 1 : -l.c;
  if (op === '=') return explore(tracks, String(target), (s, a) => {
    if (s === 'dead') return s;
    const r = Number(s) - sum(a);
    return r % 2 === 0 ? String(r / 2) : 'dead';
  }, (s) => s === '0');
  return explore(tracks, String(target), (s, a) => String(Math.floor((Number(s) - sum(a)) / 2)), (s) => Number(s) >= 0);
}

function combine(a: Machine, b: Machine, op: (x: number, y: number) => boolean): Machine {
  const tracks = [...new Set([...a.tracks, ...b.tracks])].sort();
  const pick = (m: Machine) => {
    const place = m.tracks.map((x) => tracks.indexOf(x));
    return (letter: number) => place.reduce((s, p, j) => s | (letter & (1 << p) ? 1 << j : 0), 0);
  };
  const [pa, pb] = [pick(a), pick(b)];
  const [wa, wb] = [1 << a.tracks.length, 1 << b.tracks.length];
  return explore(tracks, '0,0', (s, letter) => {
    const [x, y] = s.split(',').map(Number);
    return `${a.next[x * wa + pa(letter)]},${b.next[y * wb + pb(letter)]}`;
  }, (s) => {
    const [x, y] = s.split(',').map(Number);
    return op(a.accept[x], b.accept[y]);
  });
}
const flip = (m: Machine): Machine => ({ ...m, accept: m.accept.map((x) => 1 - x) });

/** “There is x”: guess the track of x, then follow every guess at once. */
function forget(m: Machine, x: string): Machine {
  const j = m.tracks.indexOf(x);
  if (j < 0) return m;
  const tracks = m.tracks.filter((y) => y !== x);
  const w = 1 << m.tracks.length;
  const low = (1 << j) - 1;
  const widen = (letter: number, bit: number) => (letter & low) | (bit << j) | ((letter & ~low) << 1);
  // x may be longer than the others: a state is good if some more digits of x alone lead to acceptance.
  const good = Uint8Array.from(m.accept);
  for (let changed = true; changed; ) {
    changed = false;
    for (let s = 0; s < good.length; s++)
      if (!good[s] && (good[m.next[s * w]] || good[m.next[s * w + (1 << j)]])) {
        good[s] = 1;
        changed = true;
      }
  }
  return explore(tracks, '0', (set, letter) => {
    const out = new Set<number>();
    for (const s of set.split(',')) for (const bit of [0, 1]) out.add(m.next[Number(s) * w + widen(letter, bit)]);
    return [...out].sort((a, b) => a - b).join();
  }, (set) => set.split(',').some((s) => good[Number(s)]));
}

export interface Stage {
  formula: Formula;
  states: number;
}
export interface Decision {
  machine: Machine;
  /** Machines built on the way, smallest formulas first. */
  stages: Stage[];
}
export function machineFor(f: Formula): Decision {
  const stages: Stage[] = [];
  const constant = (on: boolean): Machine => ({ tracks: [], next: Int32Array.of(0), accept: Uint8Array.of(on ? 1 : 0) });
  const go = (g: Formula): Machine => {
    const make = (): Machine => {
      if (g.k === 'top' || g.k === 'bot') return constant(g.k === 'top');
      if (g.k === 'atom') {
        if (!['=', '<', '≤'].includes(g.p)) throw new NotLinear(`${g.p} is not a comparison of numbers`);
        const [a, b] = g.args.map(linear);
        const x = new Map(a.x);
        b.x.forEach((n, k) => x.set(k, (x.get(k) ?? 0) - n));
        if ([...x.values(), a.c - b.c].some((n) => Math.abs(n) > 200)) throw new NotLinear('the numbers here may not go beyond 200');
        return compare({ c: a.c - b.c, x }, g.p);
      }
      if (g.k === 'not') return flip(go(g.a));
      if (isBinary(g)) {
        const [a, b] = [go(g.a), go(g.b)];
        const k = g.k;
        return combine(a, b, (x, y) => (k === 'and' ? !!(x && y) : k === 'or' ? !!(x || y) : k === 'imp' ? !x || !!y : x === y));
      }
      if (isQuantified(g)) return g.k === 'ex' ? forget(go(g.a), g.v) : flip(forget(flip(go(g.a)), g.v));
      throw new NotLinear('boxes and diamonds do not belong here');
    };
    const m = make();
    stages.push({ formula: g, states: m.accept.length });
    return m;
  };
  return { machine: go(f), stages };
}
/** Feed the machine these numbers. */
export function accepts(m: Machine, values: Readonly<Record<string, number>>): boolean {
  const w = 1 << m.tracks.length;
  const xs = m.tracks.map((t) => values[t] ?? 0);
  let s = 0;
  while (xs.some((x) => x > 0)) {
    let letter = 0;
    xs.forEach((x, j) => {
      if (x % 2) letter |= 1 << j;
      xs[j] = Math.floor(x / 2);
    });
    s = m.next[s * w + letter];
  }
  return m.accept[s] === 1;
}
/** The least solution by length in binary, or null if there is none. */
export function witness(m: Machine): Record<string, number> | null {
  const w = 1 << m.tracks.length;
  const from = new Map<number, { s: number; letter: number } | null>([[0, null]]);
  const queue = [0];
  for (let q = 0; q < queue.length; q++) {
    const s = queue[q];
    if (m.accept[s]) {
      const letters: number[] = [];
      for (let e = from.get(s); e; e = from.get(e.s)) letters.unshift(e.letter);
      return Object.fromEntries(m.tracks.map((t, j) => [t, letters.reduce((n, a, i) => n + (a & (1 << j) ? 2 ** i : 0), 0)]));
    }
    for (let a = 0; a < w; a++) {
      const t = m.next[s * w + a];
      if (!from.has(t)) {
        from.set(t, { s, letter: a });
        queue.push(t);
      }
    }
  }
  return null;
}
export const decide = (f: Formula): boolean => {
  if (freeVars(f).size) throw new NotLinear('the sentence has a free letter');
  return machineFor(f).machine.accept[0] === 1;
};
