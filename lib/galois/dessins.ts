/**
 * Grothendieck’s dessins d’enfants for trees. Every plane tree with black and white corners has a true shape: the
 * set where a polynomial P with P = 0 at the black corners and P = 1 at the white ones takes values from 0 to 1,
 * and P has no other places where its slope vanishes than corners with two or more edges.
 */
import { abs, add, cx, div, mul, polar, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { compose, cycles, seeded, type Perm } from '@/lib/group-theory/perm';

/** Edges 0 … n − 1, and the turn to the next edge anticlockwise about each black and each white corner. */
export interface Tree { n: number; black: Perm; white: Perm }
/** Every tree can be written so that black, then white, is one n-cycle: the walk round the outside. */
export const isTree = (t: Tree) => cycles(compose(t.black, t.white), true).length === 1 && cycles(t.black, true).length + cycles(t.white, true).length === t.n + 1;
/** The same for trees that differ only in the names of the edges. */
export function treeKey(t: Tree): string {
  let best = '';
  for (let s = 0; s < t.n; s++) {
    const name = new Map([[s, 0]]);
    const queue = [s];
    for (let i = 0; i < queue.length; i++) for (const p of [t.black, t.white]) { const x = p[queue[i]]; if (!name.has(x)) { name.set(x, name.size); queue.push(x); } }
    const at = [...name.keys()];
    const key = at.map((e) => name.get(t.black[e])).join('.') + '|' + at.map((e) => name.get(t.white[e])).join('.');
    if (!best || key < best) best = key;
  }
  return best;
}
export interface Shape { /** P, constant term first. */ P: Complex[]; black: { at: Complex; edges: number[] }[]; white: { at: Complex; edges: number[] }[]; /** The drawn edges, from black to white. */ paths: Complex[][] }
const polyTimes = (a: readonly Complex[], b: readonly Complex[]) => { const out = new Array<Complex>(a.length + b.length - 1).fill(cx(0)); a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = add(out[i + j], mul(x, y))))); return out; };
const power = (r: Complex, k: number): Complex[] => { let out: Complex[] = [cx(1)]; for (let i = 0; i < k; i++) out = polyTimes(out, [scale(r, -1), cx(1)]); return out; };
const evaluate = (P: readonly Complex[], z: Complex) => { let [v, d] = [cx(0), cx(0)]; for (let i = P.length - 1; i >= 0; i--) { d = add(mul(d, z), v); v = add(mul(v, z), P[i]); } return { v, d }; };

/** A first guess at the picture: edges fan out evenly from every corner. */
function sketch(t: Tree, random: () => number, wild: number): { black: Map<number, Complex>; white: Map<number, Complex> } {
  const [bs, ws] = [cycles(t.black, true), cycles(t.white, true)];
  const ofB = (e: number) => bs.findIndex((c) => c.includes(e));
  const ofW = (e: number) => ws.findIndex((c) => c.includes(e));
  const black = new Map<number, Complex>();
  const white = new Map<number, Complex>();
  const weight = (b: boolean, k: number, from: number): number => (b ? bs : ws)[k].reduce((s, e) => (e === from ? s : s + 1 + weight(!b, b ? ofW(e) : ofB(e), e)), 0);
  const place = (isB: boolean, k: number, at: Complex, back: number, from: number, len: number) => {
    (isB ? black : white).set(k, at);
    const list = (isB ? bs : ws)[k];
    const start = from < 0 ? 0 : list.indexOf(from);
    const turn = list.map((_, i) => list[(start + i) % list.length]);
    turn.forEach((e, i) => {
      if (e === from) return;
      const angle = back + (2 * Math.PI * i) / list.length + wild * (random() - 0.5);
      const next = isB ? ofW(e) : ofB(e);
      const l = len * (0.8 + 0.2 * Math.sqrt(1 + weight(!isB, next, e))) * (1 + 0.6 * wild * (random() - 0.5));
      place(!isB, next, add(at, polar(l, angle)), angle + Math.PI, e, len * 0.85);
    });
  };
  const first = bs.reduce((b, c, i) => (c.length > bs[b].length ? i : b), 0);
  place(true, first, cx(0), 0, -1, 1);
  return { black, white };
}
function solveLinear(m: Complex[][], v: Complex[]): Complex[] | null {
  const n = v.length;
  const a = m.map((r, i) => [...r, v[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (abs(a[i][c]) > abs(a[p][c])) p = i;
    if (abs(a[p][c]) < 1e-13) return null;
    [a[c], a[p]] = [a[p], a[c]];
    for (let i = c + 1; i < n; i++) { const f = div(a[i][c], a[c][c]); if (abs(f)) for (let j = c; j <= n; j++) a[i][j] = sub(a[i][j], mul(f, a[c][j])); }
  }
  const x = new Array<Complex>(n);
  for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let j = i + 1; j < n; j++) s = sub(s, mul(a[i][j], x[j])); x[i] = div(s, a[i][i]); }
  return x;
}
/** Newton’s method for c·Π(z − bᵢ)^βᵢ − c·Π(z − wⱼ)^ωⱼ = 1 with one edge held at 0 and 1. */
function refine(t: Tree, guess: ReturnType<typeof sketch>): Shape | null {
  const [bs, ws] = [cycles(t.black, true), cycles(t.white, true)];
  const n = t.n;
  let B = bs.map((_, i) => guess.black.get(i)!);
  let W = ws.map((_, i) => guess.white.get(i)!);
  const w0 = ws.findIndex((c) => c.includes(bs[0][0]));
  const [o, s] = [B[0], sub(W[w0], B[0])];
  [B, W] = [B, W].map((l) => l.map((z) => div(sub(z, o), s)));
  let c = cx(1);
  { // Start with the scale that fits best at the white corners.
    let sum = cx(0);
    for (const w of W) sum = add(sum, B.reduce((q, b, i) => mul(q, powInt(sub(w, b), bs[i].length)), cx(1)));
    c = abs(sum) > 1e-9 ? div(cx(W.length), sum) : cx(1);
  }
  const vars: ['b' | 'w', number][] = [...B.map((_, i): ['b', number] => ['b', i]), ...W.map((_, i): ['w', number] => ['w', i])].filter(([k, i]) => !(k === 'b' && i === 0) && !(k === 'w' && i === w0)) as ['b' | 'w', number][];
  const product = (l: Complex[], sizes: number[], drop = -1) => l.reduce((q, z, i) => polyTimes(q, power(z, sizes[i] - (i === drop ? 1 : 0))), [cx(1)] as Complex[]);
  const [bz, wz] = [bs.map((x) => x.length), ws.map((x) => x.length)];
  const gap = () => { const [p, q] = [product(B, bz), product(W, wz)]; return { p, q, r: p.slice(0, n).map((v, i) => sub(mul(c, sub(v, q[i])), cx(i ? 0 : 1))) }; };
  let now = gap();
  const norm = (r: readonly Complex[]) => Math.hypot(...r.map(abs));
  for (let k = 0; k < 80; k++) {
    const size = norm(now.r);
    if (!Number.isFinite(size) || size > 1e8) return null;
    if (size < 1e-12) break;
    const cols = vars.map(([kind, i]) => { const l = kind === 'b' ? B : W; const z = kind === 'b' ? bz : wz; return product(l, z, i).map((v) => mul(scale(c, (kind === 'b' ? -1 : 1) * z[i]), v)); });
    const m = Array.from({ length: n }, (_, r) => [...cols.map((q) => q[r] ?? cx(0)), sub(now.p[r], now.q[r])]);
    const d = solveLinear(m, now.r);
    if (!d) return null;
    const keep = { B, W, c };
    let h = 1;
    for (; h > 1e-4; h /= 2) {
      B = keep.B.slice(); W = keep.W.slice();
      vars.forEach(([kind, i], j) => { const l = kind === 'b' ? B : W; l[i] = sub(l[i], scale(d[j], h)); });
      c = sub(keep.c, scale(d[n - 1], h));
      now = gap();
      if (norm(now.r) < size * (1 - 0.1 * h)) break;
    }
    if (h <= 1e-4) return null;
  }
  if (norm(now.r) > 1e-9 || abs(c) < 1e-9) return null;
  const all = [...B, ...W];
  for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) if (abs(sub(all[i], all[j])) < 1e-4) return null;
  return trace(now.p.map((v) => mul(c, v)), B, bz, W, wz);
}
/** Draws the edges by following P(z) = s from s = 0 to s = 1, and notes how they are arranged. */
export function trace(P: Complex[], B: Complex[], bz: number[], W: Complex[], wz: number[]): Shape | null {
  const reach = Math.max(...[...B, ...W].map((z) => abs(sub(z, B[0]))));
  const paths: Complex[][] = [];
  const black = B.map((at) => ({ at, edges: [] as number[] }));
  const ends: { w: number; angle: number }[] = [];
  for (let i = 0; i < B.length; i++) {
    // Near the corner P ≈ k (z − b)^m, so the m edges leave at angles that differ by 2π/m.
    let k = cx(P[P.length - 1].re, P[P.length - 1].im);
    B.forEach((b, j) => { if (j !== i) k = mul(k, powInt(sub(B[i], b), bz[j])); });
    const near = Math.min(...[...B, ...W].filter((z) => z !== B[i]).map((z) => abs(sub(z, B[i]))));
    const m = bz[i];
    const r0 = Math.min(0.04 * near, (1e-3 / abs(k)) ** (1 / m));
    for (let j = 0; j < m; j++) {
      let z = add(B[i], polar(r0, (2 * Math.PI * j - Math.atan2(k.im, k.re)) / m));
      const path = [B[i], z];
      let end = -1;
      for (let step = 0; step < 4000; step++) {
        const { v, d } = evaluate(P, z);
        end = W.findIndex((w, q) => abs(sub(z, w)) < 0.02 * near + 1e-9 && wz[q] > 0 && abs(sub(v, cx(1))) < 0.2);
        if (end >= 0 || v.re > 1.05) break;
        // Along the edge P grows: dz has the direction of 1/P′. Then step back to the line of real values.
        const dir = div(cx(1), d);
        const clear = Math.min(...[...B, ...W].map((q) => abs(sub(z, q))));
        const h = Math.max(0.004 * near, Math.min(0.02 * reach, 0.12 * clear));
        z = add(z, scale(dir, h / abs(dir)));
        const e = evaluate(P, z);
        z = sub(z, div(cx(0, e.v.im), e.d));
        path.push(z);
      }
      if (end < 0) { // Close to a white corner with several edges the last steps can overshoot; take the nearest.
        const d = W.map((w) => abs(sub(z, w)));
        end = d.indexOf(Math.min(...d));
        if (d[end] > 0.2 * near) return null;
      }
      const last = path[path.length - 1];
      const before = path.slice().reverse().find((q) => abs(sub(q, W[end])) > 0.03 * near) ?? last;
      path.push(W[end]);
      black[i].edges.push(paths.length);
      ends.push({ w: end, angle: Math.atan2(before.im - W[end].im, before.re - W[end].re) });
      paths.push(path);
    }
  }
  const white = W.map((at, w) => ({ at, edges: ends.map((e, i) => ({ ...e, i })).filter((e) => e.w === w).sort((a, b) => a.angle - b.angle).map((e) => e.i) }));
  return white.every((w, i) => w.edges.length === wz[i]) ? { P, black, white, paths } : null;
}
export function treeOf(s: Shape): Tree {
  const n = s.paths.length;
  const turn = (l: { edges: number[] }[]) => { const p = new Array<number>(n); l.forEach(({ edges }) => edges.forEach((e, i) => (p[e] = edges[(i + 1) % edges.length]))); return p; };
  return { n, black: turn(s.black), white: turn(s.white) };
}
/** Edge names of a that turn it into b, if the two are the same tree. */
function matching(a: Tree, b: Tree): number[] | null {
  for (let s = 0; s < b.n; s++) {
    const to = new Array<number>(a.n).fill(-1);
    to[0] = s;
    const queue = [0];
    let ok = true;
    for (let i = 0; i < queue.length && ok; i++) for (const [p, q] of [[a.black, b.black], [a.white, b.white]] as const) {
      const [x, y] = [p[queue[i]], q[to[queue[i]]]];
      if (to[x] < 0) { to[x] = y; queue.push(x); } else if (to[x] !== y) ok = false;
    }
    if (ok) return to;
  }
  return null;
}
/** Guesses made from the true shape of the tree without one of its leaves, with that leaf put back in the right gap. */
function* regrown(t: Tree, random: () => number): Generator<ReturnType<typeof sketch>> {
  for (let leaf = 0; leaf < t.n; leaf++) {
    const parent = prune(t, leaf);
    const s = parent && trueShape(parent);
    const to = parent && s ? matching(parent, treeOf(s)) : null;
    if (!parent || !s || !to) continue;
    const old = (e: number) => to[e > leaf ? e - 1 : e];
    const [bs, ws] = [cycles(t.black, true), cycles(t.white, true)];
    const spot = (l: Shape['black'], c: number[]) => { const e = c.find((x) => x !== leaf); return e === undefined ? null : l.find((v) => v.edges.includes(old(e)))!; };
    const black = bs.map((c) => spot(s.black, c));
    const white = ws.map((c) => spot(s.white, c));
    const dangling = black.includes(null) ? 'b' : 'w';
    const root = dangling === 'b' ? ws.findIndex((c) => c.includes(leaf)) : bs.findIndex((c) => c.includes(leaf));
    const at = (dangling === 'b' ? white : black)[root]!;
    const p = dangling === 'b' ? t.white : t.black;
    const way = (e: number) => { const path = s.paths[old(e)]; const from = dangling === 'b' ? path[path.length - 4] ?? path[0] : path[3] ?? path[path.length - 1]; const d = sub(from, at.at); return Math.atan2(d.im, d.re); };
    const [after, before] = [way(p[leaf]), way(p.indexOf(leaf))];
    let gap = after - before;
    while (gap <= 1e-9) gap += 2 * Math.PI;
    const near = Math.min(...[...s.black, ...s.white].filter((v) => v !== at).map((v) => abs(sub(v.at, at.at))));
    for (const len of [0.9, 0.6, 0.35]) for (const wild of [0, 0.25]) {
      const tip = add(at.at, polar(near * len, before + gap * (0.5 + wild * (random() - 0.5))));
      const fill = (l: (Shape['black'][number] | null)[]) => new Map(l.map((v, i) => [i, v ? v.at : tip]));
      yield { black: fill(black), white: fill(white) };
    }
  }
}
const shapes = new Map<string, Shape | null>();
/** The true shape of a tree, or null if the search gives up. Every shape returned has been drawn and compared with the tree. */
export function trueShape(t: Tree, tries = 60): Shape | null {
  const key = treeKey(t);
  if (shapes.has(key)) return shapes.get(key)!;
  const random = seeded(7);
  let out: Shape | null = null;
  const attempt = (g: ReturnType<typeof sketch>) => { const s = refine(t, g); if (s && treeKey(treeOf(s)) === key) out = s; };
  attempt(sketch(t, random, 0));
  if (!out) for (const g of regrown(t, random)) { attempt(g); if (out) break; }
  for (let k = 1; k < tries && !out; k++) {
    attempt(sketch(t, random, Math.min(1.2, 0.05 * k)));
  }
  shapes.set(key, out);
  return out;
}
/** Adds a leaf to the corner at the end of an edge, just after that edge. */
export function grow(t: Tree, edge: number, atBlack: boolean): Tree {
  const e = t.n;
  const [black, white] = [[...t.black, e], [...t.white, e]];
  const p = atBlack ? black : white;
  p[e] = p[edge];
  p[edge] = e;
  return { n: e + 1, black, white };
}
/** Takes away a leaf edge. */
export function prune(t: Tree, edge: number): Tree | null {
  if (t.n < 2 || (t.black[edge] !== edge && t.white[edge] !== edge)) return null;
  const cut = (p: Perm) => { const q = p.slice(); const before = q.indexOf(edge); q[before] = q[edge]; q.splice(edge, 1); return q.map((v) => (v > edge ? v - 1 : v)); };
  return { n: t.n - 1, black: cut(t.black), white: cut(t.white) };
}
export const SEED: Tree = { n: 1, black: [0], white: [0] };
/** All plane trees with n edges and coloured corners. */
export function allTrees(n: number): Tree[] {
  let level = new Map([[treeKey(SEED), SEED]]);
  for (let k = 1; k < n; k++) {
    const next = new Map<string, Tree>();
    for (const t of level.values()) for (let e = 0; e < k; e++) for (const b of [true, false]) { const g = grow(t, e, b); next.set(treeKey(g), g); }
    level = next;
  }
  return [...level.values()];
}
/** Degrees at the black and the white corners, largest first. */
export const passport = (t: Tree): string => [t.black, t.white].map((p) => cycles(p, true).map((c) => c.length).sort((a, b) => b - a).join(' ')).join(' | ');
