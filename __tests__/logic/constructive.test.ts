import { describe, expect, it } from 'vitest';
import { BOT, atom, imp, same, show, type Formula } from '@/lib/logic/formula';
import { proves, type Context } from '@/lib/logic/kernel';
import { decide } from '@/lib/logic/kripke';
import { prove } from '@/lib/logic/prover';
import { mulberry32 } from '@/lib/logic/random';

const pick = <T,>(xs: readonly T[], rand: () => number): T => xs[Math.floor(rand() * xs.length)];

describe('constructive logic', () => {
  /** Dyckhoff’s and Hudelmaier’s calculus, in which every search ends. A third opinion, written for this test alone. */
  const follows = (hyps: readonly Formula[], g: Formula): boolean => {
    const plain = (f: Formula): Formula => (f.k === 'not' ? imp(plain(f.a), BOT) : f.k === 'iff' ? { k: 'and', a: imp(plain(f.a), plain(f.b)), b: imp(plain(f.b), plain(f.a)) } : 'b' in f ? { ...f, a: plain(f.a), b: plain(f.b) } : f);
    const go = (G: readonly Formula[], c: Formula): boolean => {
      for (let i = 0; i < G.length; i++) {
        const f = G[i];
        const rest = [...G.slice(0, i), ...G.slice(i + 1)];
        if (f.k === 'bot') return true;
        if (f.k === 'top') return go(rest, c);
        if (f.k === 'and') return go([...rest, f.a, f.b], c);
        if (f.k === 'or') return go([...rest, f.a], c) && go([...rest, f.b], c);
        if (f.k === 'imp') {
          const { a, b } = f;
          if (a.k === 'bot') return go(rest, c);
          if (a.k === 'top') return go([...rest, b], c);
          if (a.k === 'and') return go([...rest, imp(a.a, imp(a.b, b))], c);
          if (a.k === 'or') return go([...rest, imp(a.a, b), imp(a.b, b)], c);
          if (a.k === 'atom' && rest.some((h) => same(h, a))) return go([...rest, b], c);
        }
      }
      if (c.k === 'top') return true;
      if (c.k === 'and') return go(G, c.a) && go(G, c.b);
      if (c.k === 'imp') return go([...G, c.a], c.b);
      if (c.k === 'atom' && G.some((h) => same(h, c))) return true;
      if (c.k === 'or' && (go(G, c.a) || go(G, c.b))) return true;
      return G.some((f, i) => {
        if (f.k !== 'imp' || f.a.k !== 'imp') return false;
        const rest = [...G.slice(0, i), ...G.slice(i + 1)];
        return go([...rest, imp(f.a.b, f.b), f.a.a], f.a.b) && go([...rest, f.b], c);
      });
    };
    return go(hyps.map(plain), plain(g));
  };
  const random = (rand: () => number, d: number): Formula => {
    if (d === 0 || rand() < 0.15) return rand() < 0.06 ? BOT : atom(pick(['p', 'q', 'r'], rand));
    const k = pick(['not', 'and', 'or', 'imp', 'imp', 'iff'] as const, rand);
    return k === 'not' ? { k, a: random(rand, d - 1) } : { k, a: random(rand, d - 1), b: random(rand, d - 1) };
  };
  it('the prover, the stages of knowledge and a third method agree, and “every way was tried” is true', () => {
    const rand = mulberry32(5);
    const count = { proved: 0, unprovable: 0, 'gave-up': 0 };
    for (let i = 0; i < 1500; i++) {
      const hyps: Context = Array.from({ length: Math.floor(rand() * 3) }, (_, k) => [`h${k + 1}`, random(rand, 2)] as const);
      const g = random(rand, 2 + (i % 2));
      const truth = follows(hyps.map(([, f]) => f), g);
      const r = prove(hyps, g, { classical: false, budget: 60_000 });
      count[r.status]++;
      if (r.status !== 'gave-up') expect(r.status === 'proved', `${hyps.map(([, f]) => show(f)).join(', ')} ⊢ ${show(g)}`).toBe(truth);
      if (r.status === 'proved') expect(proves(r.proof, hyps, g, false)).toEqual({ ok: true });
      const whole = hyps.reduceRight((f, [, h]) => imp(h, f), g);
      const d = decide(whole);
      if (d.status !== 'too-large') expect(d.status === 'provable', show(whole)).toBe(truth);
    }
    expect(count.proved).toBeGreaterThan(150);
    expect(count.unprovable).toBeGreaterThan(500);
    expect(count['gave-up']).toBeLessThan(40);
  }, 120_000);
});
