/** The import graph of Mathlib, unpacked. Loaded only by the lesson that draws it, because it is a few hundred kilobytes. */
import type * as Raw from './mathlib-data';

export interface Library {
  names: string[];
  /** Files that each file imports, without those another import already brings in. */
  imports: Int32Array[];
  usedBy: Int32Array[];
  lines: Int32Array;
  /** Files with no imports have depth 0. Any other file is one deeper than the deepest file it imports. */
  depth: Int32Array;
  /** Every file after everything it imports. */
  order: Int32Array;
  areas: { name: string; files: number }[];
  area: Int32Array;
  importLines: number;
  totalLines: number;
  hundred: typeof Raw.HUNDRED;
  commit: string;
  readOn: string;
}
export function unpack(raw: typeof Raw): Library {
  let last: string[] = [];
  const names = raw.NAMES.split(' ').map((s) => {
    last = [...last.slice(0, Number(s[0])), ...s.slice(1).split('.')];
    return last.join('.');
  });
  const imports = raw.EDGES.split(' ').map((s) => Int32Array.from(s === '-' ? [] : s.split(',').map((x) => parseInt(x, 36))));
  const lines = Int32Array.from(raw.LINES.split(' '), (x) => parseInt(x, 36));
  const n = names.length;
  const users: number[][] = names.map(() => []);
  imports.forEach((xs, i) => xs.forEach((x) => users[x].push(i)));
  const left = imports.map((xs) => xs.length);
  const order: number[] = [];
  const depth = new Int32Array(n);
  left.forEach((k, i) => k || order.push(i));
  for (let q = 0; q < order.length; q++)
    for (const u of users[order[q]]) {
      depth[u] = Math.max(depth[u], depth[order[q]] + 1);
      if (--left[u] === 0) order.push(u);
    }
  const count = new Map<string, number>();
  const top = names.map((x) => x.split('.')[0]);
  top.forEach((a) => count.set(a, (count.get(a) ?? 0) + 1));
  const areas = [...count].map(([name, files]) => ({ name, files })).sort((a, b) => b.files - a.files || (a.name < b.name ? -1 : 1));
  const at = new Map(areas.map((a, i) => [a.name, i]));
  return {
    names, imports, lines, depth, areas, order: Int32Array.from(order), usedBy: users.map((u) => Int32Array.from(u)),
    area: Int32Array.from(top, (a) => at.get(a)!), importLines: raw.IMPORT_LINES, totalLines: lines.reduce((a, b) => a + b, 0), hundred: raw.HUNDRED, commit: raw.COMMIT, readOn: raw.READ_ON,
  };
}
let loading: Promise<Library> | null = null;
let ready: Library | null = null;
/** The library, if some demo has already fetched it. */
export const libraryAtHand = (): Library | null => ready;
export const loadLibrary = (): Promise<Library> => (loading ??= import('./mathlib-data').then((raw) => (ready = unpack(raw))).catch((e) => {
  loading = null;
  throw e;
}));

/** Everything a file rests on, or everything that rests on it. The file itself is not counted. */
export function reach(next: readonly Int32Array[], from: number): Uint8Array {
  const seen = new Uint8Array(next.length);
  const stack = [from];
  while (stack.length)
    for (const x of next[stack.pop()!])
      if (!seen[x]) {
        seen[x] = 1;
        stack.push(x);
      }
  return seen;
}
export const total = (set: Uint8Array): number => set.reduce((a, b) => a + b, 0);
/** One longest chain of imports below a file, from the file down. */
export function longestChain(lib: Library, from: number): number[] {
  const out = [from];
  for (let i = from; lib.depth[i] > 0; out.push(i)) i = lib.imports[i].find((x) => lib.depth[x] === lib.depth[i] - 1)!;
  return out;
}

export interface Schedule {
  /** Lines of code read by one worker in the time the whole job takes. */
  span: number;
  /** The heaviest chain, which no number of workers can shorten. */
  chain: number;
  work: number;
  /** Workers busy at a hundred moments. */
  busy: number[];
}
/**
 * Check every file once, each after its imports, with a number of workers. The time for a file is taken to be its length,
 * which is only a rough guide. A free worker takes the ready file with the heaviest chain of work still above it. With `only`, the other files are taken to be done already.
 */
export function schedule(lib: Library, workers: number, only?: Uint8Array): Schedule {
  const wanted = (i: number) => !only || only[i] === 1;
  const n = lib.names.length;
  const above = new Float64Array(n);
  for (let q = n - 1; q >= 0; q--) {
    const i = lib.order[q];
    if (!wanted(i)) continue;
    let most = 0;
    for (const u of lib.usedBy[i]) most = Math.max(most, above[u]);
    above[i] = most + lib.lines[i];
  }
  const left = lib.imports.map((x) => x.filter(wanted).length);
  const ready = heap<number>((a, b) => above[b] - above[a]);
  left.forEach((k, i) => k || !wanted(i) || ready.push(i));
  const running = heap<{ i: number; end: number }>((a, b) => a.end - b.end);
  const events: [time: number, change: number][] = [];
  let now = 0;
  while (ready.size() || running.size()) {
    while (ready.size() && running.size() < workers) {
      const i = ready.pop()!;
      running.push({ i, end: now + lib.lines[i] });
      events.push([now, 1], [now + lib.lines[i], -1]);
    }
    const done = running.pop()!;
    now = done.end;
    for (const u of lib.usedBy[done.i]) if (--left[u] === 0) ready.push(u);
  }
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const busy: number[] = [];
  let e = 0;
  let level = 0;
  for (let s = 0; s < 100; s++) {
    const t = ((s + 0.5) / 100) * now;
    while (e < events.length && events[e][0] <= t) level += events[e++][1];
    busy.push(level);
  }
  return { span: now, chain: above.reduce((a, b) => Math.max(a, b), 0), work: lib.lines.reduce((a, b, i) => a + (wanted(i) ? b : 0), 0), busy };
}
function heap<T>(order: (a: T, b: T) => number) {
  const xs: T[] = [];
  return {
    size: () => xs.length,
    push(x: T) {
      let i = xs.push(x) - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (order(xs[p], x) <= 0) break;
        xs[i] = xs[p];
        i = p;
      }
      xs[i] = x;
    },
    pop(): T | undefined {
      const top = xs[0];
      const x = xs.pop();
      if (xs.length && x !== undefined) {
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= xs.length) break;
          if (c + 1 < xs.length && order(xs[c + 1], xs[c]) < 0) c++;
          if (order(x, xs[c]) <= 0) break;
          xs[i] = xs[c];
          i = c;
        }
        xs[i] = x;
      }
      return top;
    },
  };
}
