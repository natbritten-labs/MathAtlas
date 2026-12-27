/** Galois extensions of ℚ with every automorphism, every subgroup and every subfield worked out exactly. */
import { cx, polar, sqrt, type Complex } from '@/lib/complex/arithmetic';
import { fromPerms, normaliser, type FiniteGroup } from '@/lib/group-theory/finite';
import { lattice, type Lattice } from '@/lib/group-theory/lattice';
import { compose } from '@/lib/group-theory/perm';
import { absB, addR, deg, discriminant, divP, divR, gcdB, isZero, mulR, negR, poly, R0, R1, rat, same, showP, sqrtR, squareOut, Z0, Z1, type Poly, type Rat } from './exact';
import { fixedSpace, rank, Tower, type Elt } from './tower';

export interface GaloisField {
  id: string;
  /** For a button. */
  label: string;
  /** The field, written as ℚ(…). */
  name: string;
  /** The polynomial it splits. */
  poly: Poly;
  tower: Tower;
  /** The roots of the polynomial, whose permutations stand for the automorphisms. */
  roots: Elt[];
  rootNames: string[];
  group: FiniteGroup;
  /** Where each automorphism sends each generator. */
  images: Elt[][];
}
/** The n-th cyclotomic polynomial, whose roots are the primitive n-th roots of unity. */
export function cyclotomic(n: number): Rat[] {
  let p: Rat[] = [negR(R1), ...new Array<Rat>(n - 1).fill(R0), R1];
  for (let d = 1; d < n; d++) if (n % d === 0) p = divP(p, cyclotomic(d)).q;
  return p;
}
const powersOf = (p: Poly) => p.slice(0, -1).map((c) => [negR(c)]);
/** All automorphisms: every choice of images that respects the relations. */
function finish(f: Pick<GaloisField, 'id' | 'label' | 'name' | 'poly' | 'tower' | 'roots' | 'rootNames'>, choices: Elt[][]): GaloisField {
  const { tower: t, roots } = f;
  const found: { images: Elt[]; perm: number[] }[] = [];
  const go = (k: number, images: Elt[]) => {
    if (k < choices.length) { for (const c of choices[k]) go(k + 1, [...images, c]); return; }
    if (t.respects(images)) found.push({ images, perm: roots.map((r) => { const s = t.send(r, images); return roots.findIndex((q) => t.eq(q, s)); }) });
  };
  go(0, []);
  const group = fromPerms(found.map((x) => x.perm))!;
  const by = new Map(found.map((x) => [x.perm.join(), x.images]));
  return { ...f, group: tidyGens(group), images: group.perms!.map((p) => by.get(p.join())!) };
}
/** fromPerms was handed every element; keep only a few that generate. */
function tidyGens(G: FiniteGroup): FiniteGroup {
  const gens: number[] = [];
  let have = new Set([0]);
  for (let a = 1; a < G.n && have.size < G.n; a++) {
    if (have.has(a)) continue;
    gens.push(a);
    const all = [0];
    have = new Set(all);
    for (let i = 0; i < all.length; i++) for (const g of gens) { const b = G.mul[all[i] * G.n + g]; if (!have.has(b)) { have.add(b); all.push(b); } }
  }
  return { ...G, gens };
}
const root2 = (n: number): Complex => sqrt(cx(n));
function twoRoots(a: number, b: number): GaloisField {
  const t = new Tower([{ name: `√${a}`, degree: 2, relation: [[rat(a)], [R0]], value: root2(a) }, { name: `√${b}`, degree: 2, relation: [[rat(b)], [R0]], value: root2(b) }]);
  const [x, y] = [t.gen(0), t.gen(1)];
  return finish({ id: `v${a}.${b}`, label: `√${a} and √${b}`, name: `ℚ(√${a}, √${b})`, poly: [rat(a * b), R0, rat(-a - b), R0, R1], tower: t, roots: [x, t.neg(x), y, t.neg(y)], rootNames: [`√${a}`, `−√${a}`, `√${b}`, `−√${b}`] }, [[x, t.neg(x)], [y, t.neg(y)]]);
}
function cyclotomicField(n: number): GaloisField {
  const p = cyclotomic(n);
  const t = new Tower([{ name: 'ζ', degree: deg(p), relation: powersOf(p), value: polar(1, (2 * Math.PI) / n) }]);
  const units = Array.from({ length: n }, (_, k) => k).filter((k) => Number(gcdB(BigInt(k), BigInt(n))) === 1);
  const roots = units.map((k) => t.pow(t.gen(0), k));
  return finish({ id: `z${n}`, label: `ζ, ${n}-gon`, name: `ℚ(ζ), ζ^{${n}} = 1`, poly: p, tower: t, roots, rootNames: units.map((k) => (k === 1 ? 'ζ' : `ζ^{${k}}`)) }, [roots]);
}
/** x³ + px + q without rational roots. */
export function cubicField(p: number, q: number): GaloisField {
  const f = poly(q, p, 0, 1);
  const D = discriminant(f);
  const s = sqrtR(D);
  const real = realRoot(p, q);
  const base = { name: 'α', degree: 3, relation: [[rat(-q)], [rat(-p)], [R0]], value: cx(real) };
  const { k, m } = squareOut(D);
  const t = new Tower(s ? [base] : [base, { name: m === -Z1 ? 'i' : `√${m < Z0 ? '−' : ''}${absB(m)}`, degree: 2, relation: [[rat(m)], [R0]], value: sqrt(cx(Number(m))) }]);
  const a = t.gen(0);
  const rootD = s ? t.of(s) : t.scale(t.gen(1), k);
  // The other two roots have sum −α and difference √D / f′(α).
  const gap = t.mul(rootD, t.inv(t.add(t.scale(t.mul(a, a), rat(3)), t.of(p)))!);
  const half = (e: Elt) => t.scale(e, rat(1, 2));
  const roots = [a, half(t.add(t.neg(a), gap)), half(t.sub(t.neg(a), gap))];
  return finish({ id: `c${p}.${q}`, label: showP(f), name: s ? 'ℚ(α)' : `ℚ(α, ${t.steps[1].name})`, poly: f, tower: t, roots, rootNames: ['α', 'β', 'γ'] }, s ? [roots] : [roots, [t.gen(1), t.neg(t.gen(1))]]);
}
function realRoot(p: number, q: number): number {
  let [lo, hi] = [-2 - Math.abs(p) - Math.abs(q), 2 + Math.abs(p) + Math.abs(q)];
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (m ** 3 + p * m + q > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
function pureRoot(n: number, d: number, radical: string): GaloisField {
  const c = cyclotomic(n);
  const unit = n === 4 ? 'i' : n === 3 ? 'ω' : 'ζ';
  const t = new Tower([{ name: unit, degree: deg(c), relation: powersOf(c), value: polar(1, (2 * Math.PI) / n) }, { name: radical, degree: n, relation: [[rat(d)], ...Array.from({ length: n - 1 }, () => [R0])], value: cx(d ** (1 / n)) }]);
  const z = t.gen(0);
  const roots = Array.from({ length: n }, (_, k) => t.mul(t.pow(z, k), t.gen(1)));
  const units = Array.from({ length: n }, (_, k) => k).filter((k) => Number(gcdB(BigInt(k), BigInt(n))) === 1).map((k) => t.pow(z, k));
  return finish({ id: `p${n}.${d}`, label: `x^{${n}} − ${d}`, name: `ℚ(${unit}, ${radical})`, poly: [rat(-d), ...new Array<Rat>(n - 1).fill(R0), R1], tower: t, roots, rootNames: n === 4 ? ['', 'i', '−', '−i'].map((u) => u + radical) : roots.map((_, k) => (k === 0 ? '' : k === 1 ? unit : `${unit}^{${k}}`) + radical) }, [units, roots]);
}
/** Dedekind’s example of 1886 with the quaternion group. */
function quaternionField(): GaloisField {
  const t = new Tower([
    { name: '√2', degree: 2, relation: [[rat(2)], [R0]], value: root2(2) },
    { name: '√3', degree: 2, relation: [[rat(3)], [R0]], value: root2(3) },
    { name: 'θ', degree: 2, relation: [[rat(6), rat(3), rat(2), rat(2)], [R0]], value: cx(Math.sqrt((2 + Math.SQRT2) * (3 + Math.sqrt(6)))) },
  ]);
  const [a, b, h] = [t.gen(0), t.gen(1), t.gen(2)];
  const back = t.inv(h)!;
  const ab = t.mul(a, b);
  const list = [h, t.mul(ab, back), t.mul(t.mul(t.add(t.of(2), a), b), back), t.mul(t.mul(a, t.add(t.of(3), ab)), back)].flatMap((e) => [e, t.neg(e)]);
  return finish({ id: 'q8', label: 'θ = √((2+√2)(3+√6))', name: 'ℚ(θ)', poly: t.minimal(h), tower: t, roots: list, rootNames: ['θ', '−θ', 'θ_{2}', '−θ_{2}', 'θ_{3}', '−θ_{3}', 'θ_{4}', '−θ_{4}'] }, [[a, t.neg(a)], [b, t.neg(b)], list]);
}
const RECIPES: Record<string, () => GaloisField> = {
  v: () => twoRoots(2, 3),
  s3: () => pureRoot(3, 2, '∛2'),
  c3: () => cubicField(-3, 1),
  d4: () => pureRoot(4, 2, '∜2'),
  z5: () => cyclotomicField(5),
  z7: () => cyclotomicField(7),
  z8: () => cyclotomicField(8),
  z12: () => cyclotomicField(12),
  z15: () => cyclotomicField(15),
  z17: () => cyclotomicField(17),
  z24: () => cyclotomicField(24),
  q8: quaternionField,
  f20: () => pureRoot(5, 2, '⁵√2'),
};
export type FieldId = 'v' | 's3' | 'c3' | 'd4' | 'z5' | 'z7' | 'z8' | 'z12' | 'z15' | 'z17' | 'z24' | 'q8' | 'f20';
const built = new Map<string, GaloisField>();
export function galoisField(id: FieldId): GaloisField {
  if (!built.has(id)) built.set(id, { ...RECIPES[id](), id });
  return built.get(id)!;
}
export const act = (F: GaloisField, g: number, e: Elt): Rat[] => F.tower.send(e, F.images[g]);

export interface Subfield {
  /** Written as ℚ(…). */
  name: string;
  degree: number;
  /** A single number that generates the subfield, and its lowest polynomial. */
  generator: Elt;
  minimal: Rat[];
  basis: Rat[][];
}
export interface Correspondence extends Lattice { fields: Subfield[] }
const matched = new Map<string, Correspondence>();
/** Every subgroup with the field it leaves alone. */
export function correspondence(F: GaloisField): Correspondence {
  const old = matched.get(F.id);
  if (old) return old;
  const L = lattice(F.group);
  const t = F.tower;
  const moves = new Map<number, (e: Elt) => Rat[]>();
  const matrixOf = (g: number) => {
    if (!moves.has(g)) {
      const cols = Array.from({ length: t.dim }, (_, i) => { const e = t.zero(); e[i] = R1; return act(F, g, e); });
      moves.set(g, (e) => { const out = t.zero(); e.forEach((c, i) => { if (!isZero(c)) cols[i].forEach((v, j) => { if (!isZero(v)) out[j] = addR(out[j], mulR(c, v)); }); }); return out; });
    }
    return moves.get(g)!;
  };
  const bases = L.subgroups.map((H) => fixedSpace(t, H.filter((g) => g).map(matrixOf)));
  const squares = L.subgroups.map((_, i) => (bases[i].length === 2 ? rootIn(t, bases[i]) : null));
  const plainest = squares.map((_, j) => j).filter((j) => squares[j]).sort((a, b) => Math.abs(squares[a]!.m) - Math.abs(squares[b]!.m) || squares[b]!.m - squares[a]!.m);
  const inside = (i: number, j: number) => L.subgroups[j].every((g) => L.subgroups[i].includes(g));
  const fields = L.subgroups.map((H, i): Subfield => {
    const degree = bases[i].length;
    if (degree === 1) return { name: 'ℚ', degree, generator: t.one(), minimal: poly(-1, 1), basis: bases[i] };
    if (squares[i]) return { name: `ℚ(${squares[i]!.name})`, degree, generator: squares[i]!.root, minimal: t.minimal(squares[i]!.root), basis: bases[i] };
    const members = new Set(H);
    const stable = (e: Elt) => F.group.perms!.every((_, g) => members.has(g) === t.eq(matrixOf(g)(e), e));
    const own = F.roots.findIndex((r) => stable(r));
    const wheel = t.steps.length === 1 && t.steps[0].name === 'ζ';
    // Averages of simple numbers over H lie in the field; the shortest one that no other automorphism keeps will do.
    const seeds: Rat[][] = [];
    for (let k = 1; k < t.dim; k++) { const e = t.zero(); e[k] = R1; seeds.push(e); }
    F.roots.forEach((r) => seeds.push([...r]));
    for (let k = 1; k < seeds.length && k < 12; k++) seeds.push(t.add(seeds[0], seeds[k]), t.sub(seeds[0], seeds[k]));
    let best: Rat[] | null = null;
    let cost = Infinity;
    let called = '';
    if (own >= 0) [best, called] = [[...F.roots[own]], F.rootNames[own]];
    else if (wheel) {
      // Sums of powers of ζ over the subgroup, which Gauss called periods.
      const n = Number(F.id.slice(1));
      const units = F.rootNames.map((r) => Number(/\d+/.exec(r)?.[0] ?? 1));
      for (let k = 1; k < n && !best; k++) {
        const powers = [...new Set(H.map((g) => (k * units[F.group.perms![g][0]]) % n))].sort((a, b) => a - b);
        const e = powers.reduce<Rat[]>((sum, j) => t.add(sum, t.pow(t.gen(0), j)), t.zero());
        if (stable(e)) [best, called] = [e, powers.map((j) => (j === 1 ? 'ζ' : `ζ^{${j}}`)).join(' + ')];
      }
    }
    if (!best) for (const s of seeds) {
      const e = neat(H.reduce<Rat[]>((sum, g) => t.add(sum, matrixOf(g)(s)), t.zero()));
      const length = t.show(e).replace(/[{}^]/g, '').length + (e.some((c) => c.n < Z0) ? 0.5 : 0);
      if (length < cost && !t.isZero(e) && stable(e)) [best, cost] = [e, length];
    }
    const generator = best ?? combine(t, bases[i], stable);
    // A field put together from square roots reads best as such.
    const roots: Rat[][] = [];
    const names: string[] = [];
    let span: Rat[][] = [t.one()];
    for (const j of plainest) {
      if (span.length === degree) break;
      const q = squares[j];
      if (!q || !inside(j, i)) continue;
      const wider = [...span, ...span.map((e) => t.mul(e, q.root))];
      if (rank(wider) === 2 * span.length) { span = wider; roots.push(q.root); names.push(q.name); }
    }
    const whole = H.length === 1 && t.steps.length > 1 && F.id !== 'q8';
    const name = span.length === degree ? `ℚ(${names.join(', ')})` : whole ? F.name : `ℚ(${H.length === 1 && t.steps.length === 1 ? t.steps[0].name : H.length === 1 && F.id === 'q8' ? 'θ' : called || t.show(generator)})`;
    return { name, degree, generator, minimal: t.minimal(generator), basis: bases[i] };
  });
  const out = { ...L, fields };
  matched.set(F.id, out);
  return out;
}
/** √m in a field of degree 2, written as an element. */
function rootIn(t: Tower, basis: Rat[][]): { name: string; root: Rat[]; m: number } {
  const e = basis.find((v) => v.slice(1).some((c) => !isZero(c)))!;
  const [c, b] = t.minimal(e);
  const { k, m } = squareOut(addR(mulR(b, b), mulR(rat(-4), c)));
  let root = t.scale(t.add(t.scale(e, rat(2)), t.of(b)), divR(R1, k));
  const v = t.value(root);
  if (v.re < -1e-9 || v.im < -1e-9) root = t.neg(root);
  return { name: m === -Z1 ? 'i' : `√${m < Z0 ? '−' : ''}${absB(m)}`, root, m: Number(m) };
}
/** Scaled to whole coefficients without a common factor, the first of them positive. */
function neat(e: Rat[]): Rat[] {
  const d = e.reduce((s, c) => (s * c.d) / gcdB(s, c.d), Z1);
  const g = e.reduce((s, c) => gcdB(s, (c.n * d) / c.d), Z0);
  if (g === Z0) return e;
  const lead = e.find((c, i) => i && !isZero(c));
  return e.map((c) => mulR(c, rat(lead && lead.n < Z0 ? -d : d, g)));
}
function combine(t: Tower, basis: Rat[][], ok: (e: Elt) => boolean): Rat[] {
  for (let k = 1; ; k++) {
    const e = basis.reduce<Rat[]>((s, b, i) => t.add(s, t.scale(b, rat(k ** i))), t.zero());
    if (ok(e)) return neat(e);
  }
}
/** Whether two elements of the group do the same to a field that a normal subgroup keeps fixed. */
export const conjugateBy = (F: GaloisField, H: readonly number[], g: number): number[] => {
  const p = F.group.perms!;
  const key = new Map(p.map((q, i) => [q.join(), i]));
  // The field g(E) is fixed by g⁻¹Hg, with products read from left to right.
  return H.map((h) => key.get(compose(compose(p[F.group.inv[g]], p[h]), p[g]).join())!).sort((a, b) => a - b);
};
export const isNormalIn = (F: GaloisField, H: readonly number[]) => normaliser(F.group, H).length === F.group.n;
/** The average over a subgroup: a number that the subgroup leaves alone. */
export const average = (F: GaloisField, H: readonly number[], e: Elt): Rat[] => F.tower.scale(H.reduce<Rat[]>((s, g) => F.tower.add(s, act(F, g, e)), F.tower.zero()), rat(1, H.length));
export const sameElt = (a: Elt, b: Elt) => a.every((v, i) => same(v, b[i]));
