/**
 * Covering spaces with finitely many sheets, as permutations. Letter i carries the point over the base point on
 * sheet s to sheet perms[i][s]. Words are run from first letter to last.
 */
export type Perm = readonly number[];
export type Word = readonly number[];
export interface Cover {
  sheets: number;
  perms: number[][];
}
export const inversePerm = (p: Perm): number[] => {
  const q = new Array<number>(p.length);
  p.forEach((v, i) => (q[v] = i));
  return q;
};
/** Where a word takes a sheet. */
export function follow(c: Cover, word: Word, sheet: number): number {
  let s = sheet;
  for (const x of word) s = x > 0 ? c.perms[x - 1][s] : c.perms[-x - 1].indexOf(s);
  return s;
}
export const permOf = (c: Cover, word: Word): number[] => Array.from({ length: c.sheets }, (_, s) => follow(c, word, s));
/** Sheets 1, 2, 3, … in cycles: (1 2)(3). */
export function cyclesOf(p: Perm): number[][] {
  const seen = new Set<number>();
  return p.flatMap((_, i) => {
    if (seen.has(i)) return [];
    const c: number[] = [];
    for (let s = i; !seen.has(s); s = p[s]) {
      seen.add(s);
      c.push(s);
    }
    return [c];
  });
}
export const formatPerm = (p: Perm): string => cyclesOf(p).map((c) => `(${c.map((s) => s + 1).join(' ')})`).join('');

/** Which piece of the cover each sheet lies in. */
export function pieces(c: Cover): number[] {
  const of = new Array<number>(c.sheets).fill(-1);
  let n = 0;
  for (let i = 0; i < c.sheets; i++) {
    if (of[i] >= 0) continue;
    const queue = [i];
    of[i] = n;
    while (queue.length) {
      const s = queue.pop()!;
      for (const p of c.perms) for (const t of [p[s], p.indexOf(s)]) if (of[t] < 0) {
        of[t] = n;
        queue.push(t);
      }
    }
    n++;
  }
  return of;
}
export const isConnected = (c: Cover): boolean => pieces(c).every((p) => p === 0);
/** Whether the wiring respects the discs glued along the relators, so that they lift. */
export const respects = (c: Cover, relators: readonly Word[]): boolean => relators.every((r) => permOf(c, r).every((s, i) => s === i));

/** The moves of a connected cover over itself: permutations of the sheets that commute with every letter. */
export function deckMoves(c: Cover): number[][] {
  const out: number[][] = [];
  for (let image = 0; image < c.sheets; image++) {
    const f = new Array<number>(c.sheets).fill(-1);
    f[0] = image;
    const queue = [0];
    let ok = true;
    while (queue.length && ok) {
      const s = queue.pop()!;
      for (const p of c.perms) {
        const [t, u] = [p[s], p[f[s]]];
        if (f[t] < 0) {
          f[t] = u;
          queue.push(t);
        } else if (f[t] !== u) ok = false;
      }
      for (const p of c.perms) {
        const [t, u] = [p.indexOf(s), p.indexOf(f[s])];
        if (f[t] < 0) {
          f[t] = u;
          queue.push(t);
        } else if (f[t] !== u) ok = false;
      }
    }
    if (ok && f.every((v) => v >= 0)) out.push(f);
  }
  return out;
}
/** A cover is regular when some move takes any sheet over the base point to any other. */
export const isRegular = (c: Cover): boolean => isConnected(c) && deckMoves(c).length === c.sheets;

/** Loops at the base point that lift to loops on the first sheet: generators from a spanning tree (Schreier). */
export function loopsUpstairs(c: Cover): number[][] {
  const way: (number[] | null)[] = new Array(c.sheets).fill(null);
  way[0] = [];
  const queue = [0];
  const tree = new Set<string>();
  for (let q = 0; q < queue.length; q++) {
    const s = queue[q];
    c.perms.forEach((p, i) => {
      for (const [t, x, name] of [[p[s], i + 1, `${i},${s}`], [p.indexOf(s), -(i + 1), `${i},${p.indexOf(s)}`]] as const) if (!way[t]) {
        way[t] = [...way[s]!, x];
        tree.add(name);
        queue.push(t);
      }
    });
  }
  const out: number[][] = [];
  c.perms.forEach((p, i) => p.forEach((t, s) => {
    if (tree.has(`${i},${s}`) || !way[s] || !way[t]) return;
    out.push(reduceWord([...way[s]!, i + 1, ...way[t]!.slice().reverse().map((x) => -x)]));
  }));
  return out;
}
export function reduceWord(w: Word): number[] {
  const out: number[] = [];
  for (const x of w) if (out.length && out[out.length - 1] === -x) out.pop();
  else out.push(x);
  return out;
}

const all = (n: number): number[][] => (n === 0 ? [[]] : all(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
/** One name for each cover that does not depend on how the sheets are numbered. */
function canonical(c: Cover): string {
  let best = '';
  for (let start = 0; start < c.sheets; start++) {
    const name = new Array<number>(c.sheets).fill(-1);
    const order = [start];
    name[start] = 0;
    for (let q = 0; q < order.length; q++) for (const p of c.perms) for (const t of [p[order[q]], p.indexOf(order[q])]) if (name[t] < 0) {
      name[t] = order.length;
      order.push(t);
    }
    const s = c.perms.map((p) => order.map((o) => name[p[o]]).join('')).join('|');
    if (!best || s < best) best = s;
  }
  return best;
}
/** All connected covers with n sheets of a space given by letters and discs, each once whatever the numbering. */
export function allCovers(letters: number, relators: readonly Word[], n: number): Cover[] {
  const perms = all(n);
  const found = new Map<string, Cover>();
  const pick = (chosen: number[][]): void => {
    if (chosen.length === letters) {
      const c = { sheets: n, perms: chosen };
      if (!respects(c, relators) || !isConnected(c)) return;
      const key = canonical(c);
      if (!found.has(key)) {
        // Renumber so that sheet 1 is where the canonical name starts.
        found.set(key, { sheets: n, perms: key.split('|').map((p) => [...p].map(Number)) });
      }
      return;
    }
    for (const p of perms) pick([...chosen, p]);
  };
  pick([]);
  return [...found.values()];
}
/** How many subgroups of the fundamental group stand behind these covers: a cover counts once for each sheet its moves cannot tell apart. */
export const subgroupCount = (covers: readonly Cover[]): number => covers.reduce((s, c) => s + c.sheets / deckMoves(c).length, 0);
/** Swaps where two wires of one letter end. */
export const swapWires = (c: Cover, letter: number, a: number, b: number): Cover => ({ ...c, perms: c.perms.map((p, i) => (i === letter ? p.map((v, s) => (s === a ? p[b] : s === b ? p[a] : v)) : p.slice())) });
