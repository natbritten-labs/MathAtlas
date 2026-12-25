import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOT, TOP, atom, fn, imp, not, read, same, show, subst, v, type Formula, type Term } from '@/lib/logic/formula';
import { conclude, lines, proves, type Line, type LineRule, type Proof } from '@/lib/logic/kernel';
import { checkLines } from '@/lib/logic/line-checker';
import { mulberry32 } from '@/lib/logic/random';

/** A judge that knows nothing of proofs: evaluate a formula in a small world. Written for this test alone. */
interface World {
  n: number;
  a: number;
  f: number[];
  P: boolean[];
  Q: boolean[];
  R: boolean[][];
  p: boolean;
  q: boolean;
}
type Env = Record<string, number>;
const worldFrom = (rand: () => number): World => {
  const n = 1 + Math.floor(rand() * 3);
  const coin = () => rand() < 0.5;
  const list = <T,>(g: () => T) => Array.from({ length: n }, g);
  return { n, a: Math.floor(rand() * n), f: list(() => Math.floor(rand() * n)), P: list(coin), Q: list(coin), R: list(() => list(coin)), p: coin(), q: coin() };
};
const thing = (t: Term, w: World, e: Env): number => (t.t === 'var' ? e[t.name] : t.name === 'f' ? w.f[thing(t.args[0], w, e)] : w.a);
function holds(g: Formula, w: World, e: Env): boolean {
  switch (g.k) {
    case 'top': return true;
    case 'bot': return false;
    case 'atom': {
      const xs = g.args.map((t) => thing(t, w, e));
      return g.p === 'P' ? w.P[xs[0]] : g.p === 'Q' ? w.Q[xs[0]] : g.p === 'R' ? w.R[xs[0]][xs[1]] : g.p === 'p' ? w.p : w.q;
    }
    case 'not': return !holds(g.a, w, e);
    case 'and': return holds(g.a, w, e) && holds(g.b, w, e);
    case 'or': return holds(g.a, w, e) || holds(g.b, w, e);
    case 'imp': return !holds(g.a, w, e) || holds(g.b, w, e);
    case 'iff': return holds(g.a, w, e) === holds(g.b, w, e);
    case 'all': return w.P.every((_, i) => holds(g.a, w, { ...e, [g.v]: i }));
    case 'ex': return w.P.some((_, i) => holds(g.a, w, { ...e, [g.v]: i }));
    default: throw new Error('no boxes here');
  }
}
const VARS = ['x', 'y', 'z'];
/** A world in which everything assumed is true and the conclusion is false, if a random search meets one. */
function refuted(assumed: readonly Formula[], g: Formula, rand: () => number, tries = 150): boolean {
  for (let i = 0; i < tries; i++) {
    const w = worldFrom(rand);
    const e: Env = Object.fromEntries(['a', ...VARS].map((x) => [x, Math.floor(rand() * w.n)]));
    if (assumed.every((h) => holds(h, w, e)) && !holds(g, w, e)) return true;
  }
  return false;
}

const pick = <T,>(xs: readonly T[], rand: () => number): T => xs[Math.floor(rand() * xs.length)];
/** The variable a and the constant a both occur, on purpose. */
const term = (rand: () => number): Term => pick<Term>([v('x'), v('y'), v('x'), v('z'), v('a'), fn('a'), fn('f', v('x')), fn('f', v('y'))], rand);
const formula = (rand: () => number, d: number): Formula => {
  if (d === 0 || rand() < 0.2) return pick<() => Formula>([() => atom('P', term(rand)), () => atom('Q', term(rand)), () => atom('R', term(rand), term(rand)), () => atom('p'), () => BOT], rand)();
  const k = pick(['not', 'and', 'or', 'imp', 'iff', 'all', 'ex', 'all', 'ex'] as const, rand);
  if (k === 'all' || k === 'ex') return { k, v: pick([...VARS, 'a'], rand), a: formula(rand, d - 1) };
  return k === 'not' ? { k, a: formula(rand, d - 1) } : { k, a: formula(rand, d - 1), b: formula(rand, d - 1) };
};

describe('the kernel lets nothing false through', () => {
  it('accepts no refutable conclusion among tens of thousands of random steps', () => {
    const rand = mulberry32(2026);
    let accepted = 0;
    let withNames = 0;
    let disagreements = 0;
    /** Grow a tree upwards from trees that are already good, with rules, names and terms picked at random. */
    for (let round = 0; round < 2500; round++) {
      const ctx: [string, Formula][] = Array.from({ length: 1 + Math.floor(rand() * 3) }, (_, i) => [`h${i + 1}`, formula(rand, 2)]);
      const pool: { p: Proof; f: Formula }[] = ctx.map(([h, f]) => ({ p: { r: 'hyp', h }, f }));
      for (let step = 0; step < 30; step++) {
        const s = pick(pool, rand);
        const t = pick(pool, rand);
        const h = pick(['h1', 'h2', 'h9'], rand);
        const x = pick([...VARS, 'a'], rand);
        const g = rand() < 0.5 ? s.f : formula(rand, 1);
        // Turn a formula into a body with one of its terms opened up, as a careless person would.
        const bind = (f: Formula): Formula => (rand() < 0.6 ? f : subst(f, pick(VARS, rand), v(x)));
        const tries: Proof[] = [
          { r: 'andI', p: s.p, q: t.p }, { r: 'andE1', p: s.p }, { r: 'andE2', p: s.p }, { r: 'orI1', p: s.p, f: g }, { r: 'orI2', p: s.p, f: g },
          { r: 'impI', h, f: ctx.find(([n]) => n === h)?.[1] ?? g, p: s.p }, { r: 'impE', p: s.p, q: t.p }, { r: 'notE', p: s.p, q: t.p }, { r: 'iffE1', p: s.p }, { r: 'iffE2', p: s.p },
          { r: 'botE', p: s.p, f: g }, { r: 'notI', h, f: g, p: s.p }, { r: 'raa', h, f: g, p: s.p },
          { r: 'allI', x: pick([...VARS, 'a'], rand), v: x, f: bind(s.f), p: s.p }, { r: 'allE', p: s.p, t: term(rand) },
          { r: 'exI', f: { k: 'ex', v: x, a: bind(s.f) }, t: term(rand), p: s.p },
          { r: 'exE', p: s.p, x: pick([...VARS, 'a'], rand), h, q: t.p },
          { r: 'exE', p: s.p, x, h: 'h9', q: { r: 'exI', f: s.f.k === 'ex' ? s.f : { k: 'ex', v: x, a: g }, t: v(x), p: { r: 'hyp', h: 'h9' } } },
          { r: 'orE', p: s.p, h: 'h8', q: t.p, k: 'h9', s: t.p }, { r: 'have', h, f: s.f, p: s.p, q: t.p },
        ];
        const p = pick(tries, rand);
        let f: Formula;
        try {
          f = conclude(p, ctx, true);
        } catch {
          continue;
        }
        if (JSON.stringify(p).length > 6000) continue;
        accepted++;
        if (['allI', 'exE', 'exI', 'allE'].includes(p.r)) withNames++;
        expect(refuted(ctx.map(([, a]) => a), f, rand, 25), `${ctx.map(([, a]) => show(a)).join(', ')} ⊢ ${show(f)} by ${p.r}`).toBe(false);
        // The second checker must come to the same verdict on the written-out proof.
        if (checkLines(lines(p, ctx, true), { facts: ctx.map(([, a]) => a), goal: f, classical: true })) disagreements++;
        pool.push({ p, f });
      }
    }
    expect(accepted).toBeGreaterThan(5000);
    expect(withNames).toBeGreaterThan(700);
    expect(disagreements).toBe(0);
  }, 120_000);
});

describe('the second checker', () => {
  it('imports nothing but types', () => {
    const src = readFileSync(join(process.cwd(), 'lib/logic/line-checker.ts'), 'utf8');
    expect(src.match(/^import .*/gm)).toEqual(["import type { Formula, Term } from './formula';", "import type { Line } from './kernel';"]);
  });

  it('accepts no refutable line in random, badly cited proofs', () => {
    const rand = mulberry32(77);
    const RULES: LineRule[] = ['suppose', 'suppose', 'copy', '⊥', '∧ in', '∧ out', '∨ in', '∨ cases', '→ in', '→ in', '→ out', '¬ in', '¬ out', '↔ in', '↔ out', 'contradiction', '∀ in', '∀ in', '∀ in', '∀ out', '∀ out', '∃ in', '∃ in', '∃ out', '∃ out'];
    const taken: Partial<Record<LineRule, number>> = {};
    for (let round = 0; round < 1200; round++) {
      const facts = Array.from({ length: 1 + Math.floor(rand() * 2) }, () => formula(rand, 2));
      const ls: Line[] = facts.map((f) => ({ f, rule: 'given', from: [], depth: 0 }));
      for (let step = 0; step < 120 && ls.length < 14; step++) {
        const rule = pick(RULES, rand);
        const depth = Math.max(0, ls[ls.length - 1].depth + pick([0, 0, 1, -1], rand));
        const j = () => Math.floor(rand() * ls.length);
        const starts = ls.flatMap((l, i) => (l.rule === 'suppose' ? [i] : []));
        const block = (): [number, number] => [starts.length ? pick(starts, rand) : 0, ls.length - 1 - Math.floor(rand() * 2)];
        const name = pick([...VARS, 'a'], rand);
        const cited = ls[j()];
        // Blocks that end in a contradiction are rare, so look for one when the rule needs it.
        const clash = ls.findLastIndex((l) => l.f.k === 'bot');
        const b: [number, number] = (rule === '¬ in' || rule === 'contradiction') && clash > 0 ? [pick(starts.filter((i) => i <= clash), rand) ?? 0, clash] : block();
        const s = ls[b[0]];
        const e = ls[Math.max(0, b[1])];
        const t = term(rand);
        const x = pick([...VARS, 'a'], rand);
        /** A line of the wanted kind, or any line at all, open or closed. */
        const like = (k: Formula['k']) => { const xs = ls.flatMap((l, i) => (l.f.k === k ? [i] : [])); return xs.length && rand() < 0.8 ? pick(xs, rand) : j(); };
        const equal = (f: Formula) => { const xs = ls.flatMap((l, i) => (same(l.f, f) ? [i] : [])); return xs.length ? pick(xs, rand) : j(); };
        const wanted = ls.flatMap((l) => (l.f.k === 'imp' || l.f.k === 'not' || l.f.k === 'iff' ? [l.f.a] : []));
        const body = subst(e.f, s.fresh ?? 'x', v(x));
        const made: Partial<Record<LineRule, () => Partial<Line>>> = {
          suppose: () => ({ f: rand() < 0.35 ? TOP : cited.f.k === 'ex' ? subst(cited.f.a, cited.f.v, v(name)) : rand() < 0.3 ? not(cited.f) : wanted.length && rand() < 0.5 ? pick(wanted, rand) : formula(rand, 1), depth: Math.max(1, depth), fresh: rand() < 0.7 ? name : undefined }),
          copy: () => { const i = j(); return { f: ls[i].f, from: [i] }; },
          '⊥': () => ({ f: formula(rand, 1), from: [like('bot')] }),
          '∧ in': () => { const [i, k] = [j(), j()]; return { f: { k: 'and', a: ls[i].f, b: ls[k].f }, from: [i, k] }; },
          '∧ out': () => { const i = like('and'); const f = ls[i].f; return { f: f.k === 'and' ? pick([f.a, f.b], rand) : f, from: [i] }; },
          '∨ in': () => { const i = j(); return { f: { k: 'or', a: ls[i].f, b: formula(rand, 1) }, from: [i] }; },
          '→ in': () => ({ f: imp(s.f, e.f), from: [b] }),
          '→ out': () => { const i = like('imp'); const f = ls[i].f; return { f: f.k === 'imp' ? f.b : f, from: [i, f.k === 'imp' ? equal(f.a) : j()] }; },
          '¬ in': () => ({ f: not(s.f), from: [b] }),
          '¬ out': () => { const i = like('not'); const f = ls[i].f; return { f: BOT, from: [i, f.k === 'not' ? equal(f.a) : j()] }; },
          '↔ in': () => { const i = like('imp'); const f = ls[i].f; return f.k === 'imp' ? { f: { k: 'iff', a: f.a, b: f.b }, from: [i, equal(imp(f.b, f.a))] } : { f, from: [i, j()] }; },
          '↔ out': () => { const i = like('iff'); const f = ls[i].f; return { f: f.k === 'iff' ? imp(f.b, f.a) : f, from: [i] }; },
          contradiction: () => ({ f: s.f.k === 'not' ? s.f.a : s.f, from: [b] }),
          '∀ in': () => ({ f: { k: 'all', v: x, a: rand() < 0.5 ? body : e.f }, from: [b] }),
          '∀ out': () => { const i = like('all'); const f = ls[i].f; return { f: f.k === 'all' ? subst(f.a, f.v, t) : f, from: [i], term: t }; },
          '∃ in': () => { const i = j(); const f = ls[i].f; return t.t === 'var' ? { f: { k: 'ex', v: x, a: subst(f, t.name, v(x)) }, from: [i], term: t } : { f: { k: 'ex', v: x, a: f }, from: [i], term: t }; },
          '∃ out': () => ({ f: e.f, from: [like('ex'), b] }),
        };
        if (rule === '∨ cases') {
          // Two whole blocks at once, some of them with the wrong supposition or the wrong ending.
          const i = ls.findIndex((l) => l.f.k === 'or');
          const f = ls[i]?.f;
          if (f?.k !== 'or') continue;
          const n = ls.length;
          const [p, q] = rand() < 0.7 ? [f.a, f.b] : [f.a, formula(rand, 1)];
          const both: Formula = { k: 'or', a: p, b: q };
          const d = ls[n - 1].depth;
          const more: Line[] = [{ f: p, rule: 'suppose', from: [], depth: d + 1 }, { f: both, rule: '∨ in', from: [n], depth: d + 1 }, { f: q, rule: 'suppose', from: [], depth: d + 1 }, { f: rand() < 0.8 ? both : q, rule: '∨ in', from: [n + 2], depth: d + 1 }, { f: both, rule, from: [i, [n, n + 1], [n + 2, n + 3]], depth: d }];
          if (!checkLines([...ls, ...more], { facts, classical: true })) {
            ls.push(...more);
            taken[rule] = (taken[rule] ?? 0) + 1;
          }
          continue;
        }
        const line = { rule, depth: (rule === '¬ in' || rule === 'contradiction') ? Math.max(0, s.depth - 1) : depth, from: [], ...made[rule]!() } as Line;
        const next = [...ls, line];
        if (line.f && show(line.f).length < 60 && !checkLines(next, { facts, classical: true })) {
          ls.push(line);
          taken[rule] = (taken[rule] ?? 0) + 1;
        }
      }
      // What stands under open suppositions must follow from the facts and those suppositions.
      const open: number[] = [];
      ls.forEach((l, i) => {
        open.length = Math.min(open.length, l.rule === 'suppose' ? l.depth - 1 : l.depth);
        if (l.rule === 'suppose') open.push(i);
        const assumed = [...facts, ...open.map((k) => ls[k].f)];
        expect(refuted(assumed, l.f, rand, 20), `${assumed.map(show).join(', ')} ⊢ ${show(l.f)} by ${l.rule}\n${ls.map((q) => `${'|'.repeat(q.depth)} ${show(q.f)}  ${q.rule} ${JSON.stringify(q.from)} ${q.fresh ?? ''}`).join('\n')}`).toBe(false);
      });
    }
    for (const r of new Set(RULES)) expect(taken[r] ?? 0, `${r}: ${JSON.stringify(taken)}`).toBeGreaterThan(4);
  }, 120_000);

  const x = v('x');
  const line = (f: string, rule: LineRule, depth = 0, from: Line['from'] = [], extra: Partial<Line> = {}): Line => ({ f: read(f), rule, depth, from, ...extra });
  const judge = (ls: Line[], facts: string[] = [], classical = true) => checkLines(ls, { facts: facts.map((f) => read(f)), classical });
  it('refuses the well-known ways to cheat', () => {
    // Everything is P, because some supposed thing is.
    expect(judge([line('P(x)', 'suppose', 1, [], { fresh: 'x' }), line('P(x)', 'copy', 1, [0]), line('∀x P(x)', '∀ in', 0, [[0, 1]])])).not.toBeNull();
    // The arbitrary thing is mentioned in an open supposition.
    expect(judge([line('P(x)', 'suppose', 1), line('⊤', 'suppose', 2, [], { fresh: 'x' }), line('P(x)', 'copy', 2, [0]), line('∀x P(x)', '∀ in', 1, [[1, 2]])])).toMatchObject({ line: 1 });
    // The new name escapes from its block.
    expect(judge([line('∃x P(x)', 'given'), line('P(y)', 'suppose', 1, [], { fresh: 'y' }), line('P(y)', '∃ out', 0, [0, [1, 1]])], ['∃x P(x)'])).toMatchObject({ line: 2 });
    // A supposition used after it was closed.
    expect(judge([line('p', 'suppose', 1), line('p → p', '→ in', 0, [[0, 0]]), line('p', 'copy', 0, [0])])).toMatchObject({ line: 2 });
    // The same block closed on the wrong supposition.
    expect(judge([line('p', 'suppose', 1), line('q', 'suppose', 2), line('p → q', '→ in', 0, [[0, 1]])])).toMatchObject({ line: 2 });
    // A “fact” that nobody gave.
    expect(judge([line('p', 'given')])).toMatchObject({ line: 0 });
    // Capture: ∀x∃y R(x, y) does not give ∃y R(y, y).
    expect(judge([line('∀x∃y R(x, y)', 'given'), line('∃y R(y, y)', '∀ out', 0, [0], { term: v('y') })], ['∀x∃y R(x, y)'])).toMatchObject({ line: 1 });
    expect(judge([line('∀x∃y R(x, y)', 'given'), line('∃z R(y, z)', '∀ out', 0, [0], { term: v('y') })], ['∀x∃y R(x, y)'])).toBeNull();
    // Contradiction in constructive mode.
    const dn = [line('¬¬p', 'given'), line('¬p', 'suppose', 1), line('⊥', '¬ out', 1, [0, 1]), line('p', 'contradiction', 0, [[1, 2]])];
    expect(judge(dn, ['¬¬p'])).toBeNull();
    expect(judge(dn, ['¬¬p'], false)).toMatchObject({ line: 3, why: 'proof by contradiction is switched off' });
  });

  it('agrees with the kernel when a name was used elsewhere without being assumed', () => {
    const P = atom('P', x);
    const id: Proof = { r: 'impI', h: 'h', f: P, p: { r: 'hyp', h: 'h' } };
    const p: Proof = { r: 'andI', p: id, q: { r: 'allI', x: 'x', v: 'x', f: imp(P, P), p: id } };
    const goal = read('(P(x) → P(x)) ∧ ∀x (P(x) → P(x))');
    expect(proves(p, [], goal, false)).toEqual({ ok: true });
    expect(checkLines(lines(p, [], false), { facts: [], goal, classical: false })).toBeNull();
  });
});
