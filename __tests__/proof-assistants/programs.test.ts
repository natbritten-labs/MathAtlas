import { describe, expect, it } from 'vitest';
import { assume, detach, discharge, text, Theorem, valid } from '@/lib/proof-assistants/door';
import { attack } from '@/lib/proof-assistants/fuzz';
import { members, programs, simple } from '@/lib/proof-assistants/inhabit';
import { loadLibrary, longestChain, reach, schedule, total } from '@/lib/proof-assistants/mathlib';
import { parseExpr } from '@/lib/proof-assistants/parser';
import { print } from '@/lib/proof-assistants/print';
import { STARTS, STEPS, nameOf, recipe, sourceOf } from '@/lib/proof-assistants/recipes';
import { run } from '@/lib/proof-assistants/reduce';
import { encode } from '@/lib/proof-assistants/rename';
import { arithmeticKernel, checkFile, readTerm } from '@/lib/proof-assistants/session';
import { ANSWERS } from '@/lib/proof-assistants/compare';
import { FAMILY_COUNT_CHECK } from './facts-check';

const k = arithmeticKernel();

describe('running terms', () => {
  it('shows arithmetic step by step and agrees with the kernel', () => {
    for (const [src, want] of [['2 + 2', '4'], ['3 * 2', '6'], ['pred 5', '4']] as const) {
      const t = readTerm(src, k).term;
      const r = run(t, k);
      expect(r.finished).toBe(true);
      expect(print(r.result)).toBe(want);
      const fresh = k.fork();
      fresh.begin();
      expect(fresh.equal(t, r.result)).toBe(true);
      expect(r.frames.at(-1)).toMatchObject({ before: want, part: '' });
      for (const f of r.frames) expect(f.before + f.part + f.after).not.toContain('□');
    }
  });
  it('works under binders and stops at its limit', () => {
    expect(print(run(readTerm('fun (n : Nat) => n + 2', k).term, k).result)).toBe('fun (n : Nat) => Nat.succ (Nat.succ n)');
    expect(run(readTerm('6 * 6', k).term, k, 5)).toMatchObject({ steps: 5, finished: false });
  });
  it('turns a proof about and into a swapped pair', () => {
    const src = '(fun (p q : Prop) (h : p ∧ q) => And.intro (And.right h) (And.left h)) True (2 = 2) (And.intro True.intro Eq.refl)';
    expect(print(run(readTerm(src, k).term, k).result)).toBe('And.intro Eq.refl True.intro');
  });
});

describe('counting members', () => {
  const size = (s: string, A: number, B = 0) => members(parseExpr(s), { A, B });
  it('counts functions, pairs and choices', () => {
    expect([size('A → B', 2, 3), size('A ∧ B', 2, 3), size('A ∨ B', 2, 3), size('A → B', 0, 0), size('A → B', 1, 0), size('¬A', 0), size('¬A', 2)]).toEqual([9, 6, 5, 1, 0, 1, 0]);
  });
  it('lists the programs of a type', () => {
    const all = (s: string, n: number) => programs(simple(parseExpr(s)), n);
    expect(all('A → A', 6)).toEqual(['fun x => x']);
    expect(all('A → A → A', 6)).toEqual(['fun x y => x', 'fun x y => y']);
    expect(all('(A → A) → A → A', 5)).toHaveLength(5);
    expect(all('A → B', 8)).toEqual([]);
    expect(all('((A → B) → A) → A', 8)).toEqual([]);
    expect(all('(A → B) → (B → C) → A → C', 8)).toEqual(['fun x y z => y (x z)']);
    for (const s of ['(A → A) → A → A', '(A → B → C) → (A → B) → A → C', 'A → A → A'])
      for (const p of all(s, 5)) expect(checkFile(`def f (A B C : Type) : ${s} := ${p}`, k).lines[0].ok, p).toBe(true);
  });
});

describe('recipes', () => {
  it('gives the same numbers here and in the kernel, for every pair of parts', () => {
    for (const a of STARTS) for (const b of STEPS) {
      const kernel = checkFile(sourceOf(a, b), k).kernel;
      for (const [m, n] of [[2, 3], [0, 2], [3, 0]]) expect(print(run(readTerm(`mine ${m} ${n}`, kernel).term, kernel, 3000).result), `${a.text} ${b.text}`).toBe(String(recipe(a, b, m, n)));
    }
  });
  it('knows the famous ones', () => {
    const name = (i: number, j: number) => nameOf(STARTS[i], STEPS[j]);
    expect([name(2, 0), name(0, 1), name(1, 2), name(1, 5), name(0, 6)]).toEqual(['addition, m + n', 'multiplication, m · n', 'powers, mⁿ', 'factorials, n!', 'the number before n, with 0 before 0']);
    expect(STARTS.flatMap((a) => STEPS.filter((b) => nameOf(a, b).startsWith('a function')).map((b) => `${a.text}|${b.text}`))).toEqual([]);
  });
});

describe('the door', () => {
  const p = { k: 'atom', name: 'p' } as const;
  const q = { k: 'atom', name: 'q' } as const;
  it('makes only true theorems', () => {
    const pq = { k: 'imp', a: p, b: q } as const;
    const t = discharge(pq, discharge(p, detach(assume(pq), assume(p))));
    expect(text(t.says)).toBe('(p → q) → p → q');
    expect(t.given).toEqual([]);
    expect(valid(t)).toBe(true);
    expect(() => detach(assume(p), assume(q))).toThrow('not an “if');
    expect(() => new Theorem(Symbol('x'), [], q)).toThrow();
    expect(valid({ given: [], says: q })).toBe(false);
  });
});

describe('fuzzing', () => {
  const run = (rules: object, n: number) => {
    const g = attack(rules, 5, n);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  };
  it('finds the skipped argument and no fault in the sound kernel', () => {
    expect(run({}, 600).found).toEqual([]);
    const bad = run({ arguments: false }, 1200);
    expect(bad.found.length).toBeGreaterThan(0);
    expect(bad.found.every((f) => f.first === 'accepted' && f.second === 'refused')).toBe(true);
    // A kernel that skips checks meets badly built terms, and must refuse them rather than crash.
    expect([1, 2, 3, 4].every((seed) => [...attack({ arguments: false }, seed, 2000)].length > 0)).toBe(true);
    expect(run({ universes: false }, 600).found).toEqual([]);
  });
});

it('renames everything and changes nothing', () => {
  const src = ANSWERS[0].source;
  const { text: coded, codes } = encode(src, new Set([...k.env.keys()]), 3);
  expect(codes.size).toBeGreaterThan(3);
  expect(coded).not.toMatch(/helper|double/);
  const [a, b] = [checkFile(src, k), checkFile(coded, k)];
  expect(b.lines.map((l) => l.ok)).toEqual(a.lines.map((l) => l.ok));
  expect(b.lines.every((l) => l.ok)).toBe(true);
});

describe('Mathlib', () => {
  it('unpacks to a graph without cycles', async () => {
    const lib = await loadLibrary();
    expect(lib.names.length).toBe(8791);
    expect(lib.totalLines).toBe(2_398_685);
    expect(new Set(lib.names).size).toBe(8791);
    expect(lib.order.length).toBe(8791);
    expect(Math.max(...lib.depth)).toBe(181);
    const at = lib.names.indexOf('NumberTheory.Real.Irrational');
    expect(total(reach(lib.imports, at))).toBe(1632);
    expect(longestChain(lib, at)).toHaveLength(lib.depth[at] + 1);
    for (const [, title, , f] of lib.hundred) expect(lib.names[f], title).toBeTruthy();
    expect(lib.areas.reduce((s, a) => s + a.files, 0)).toBe(8791);
  });
  it('schedules every file after its imports', async () => {
    const lib = await loadLibrary();
    const [one, eight, many] = [1, 8, 4096].map((w) => schedule(lib, w));
    expect(one.span).toBe(lib.totalLines);
    expect(eight.span).toBeGreaterThanOrEqual(Math.max(eight.chain, lib.totalLines / 8));
    expect(many.span).toBe(many.chain);
    expect(many.span).toBeLessThan(eight.span);
    expect(Math.max(...eight.busy)).toBeLessThanOrEqual(8);
  });
});

it('keeps the figures in the facts file consistent', FAMILY_COUNT_CHECK);
