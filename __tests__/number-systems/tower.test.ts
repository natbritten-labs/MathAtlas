import { describe, expect, it } from 'vitest';
import * as T from '@/lib/number-systems/tower';
import * as P from '@/lib/number-systems/pairs';
import { CLAIMS, climb, inspect } from '@/lib/number-systems/peano';

describe('the tower', () => {
  const table: Record<string, string> = {
    // debt share root2 rootminus divide order commute associate endless tiny
    N: '0000011110', Z: '1000011110', Q: '1100111110', R: '1110111110', C: '1111101110', H: '1111100110', O: '1111100010', S: '1111000010',
    F5: '1001101100', Z6: '1100001100', Q5: '1101101110', dual: '1110001110', split: '1110001110', No: '1110111111',
  };
  it('grants the wishes it should', () => {
    for (const s of T.SYSTEMS) for (const seed of [1, 2, 3, 9]) expect(`${s.id} ${T.WISHES.map((w) => (T.verdict(s.id, w.id, seed).ok ? 1 : 0)).join('')}`).toBe(`${s.id} ${table[s.id]}`);
  });
  it('never shows a law failing where it says that it holds', () => {
    for (const s of T.SYSTEMS) for (const w of T.WISHES) for (let seed = 0; seed < 12; seed++) { const v = T.verdict(s.id, w.id, seed); expect(v.say).not.toMatch(/\(!\)|undefined|NaN|null/); }
  });
  it('writes a 5-adic root of −1', () => {
    const d = T.rootInFive(30);
    const x = d.reduceRight((v, c) => v * BigInt(5) + BigInt(c), BigInt(0));
    expect((x * x + BigInt(1)) % BigInt(5) ** BigInt(30)).toBe(BigInt(0));
  });
  it('sorts equations by where their roots live', () => {
    const at = (a: number, b: number, c: number) => { const s = T.solveQuadratic(a, b, c); return `${s.home}: ${s.roots.join(' or ')}`; };
    expect(at(1, -3, 2)).toBe('N: 1 or 2');
    expect(at(1, 3, 2)).toBe('Z: −2 or −1');
    expect(at(2, 1, -1)).toBe('Q: −1 or 1/2'.replace('Q', 'Z'));
    expect(at(6, -5, 1)).toBe('Q: 1/3 or 1/2');
    expect(at(1, 0, -2)).toBe('R: ±√2');
    expect(at(1, -2, 5)).toBe('C: 1 ± 2i');
    expect(at(1, 1, 1)).toBe('C: (−1 ± √3i)/2');
    expect(at(1, 0, 1)).toBe('C: ±i');
    expect(at(0, 0, 3)).toBe('none: ');
    for (let a = -3; a <= 3; a++) for (let b = -9; b <= 9; b++) for (let c = -9; c <= 9; c++) if (a) {
      const s = T.solveQuadratic(a, b, c);
      expect(s.home === 'C').toBe(b * b - 4 * a * c < 0);
    }
  });
});
describe('pairs', () => {
  it.each([['difference', 'add'], ['difference', 'mul'], ['quotient', 'add'], ['quotient', 'mul']] as const)('%s %s is well defined', (k, op) => expect(P.catchRule(k, P.ruleFor(k, op), 4).caught).toBeNull());
  it('catches rules that are not', () => {
    const bad = (k: P.PairKind, a: string, b: string) => { const r = P.readRule(a, b); if ('problem' in r) throw new Error(r.problem); return P.catchRule(k, r, 4).caught; };
    const c = bad('quotient', 'a+c', 'b+d')!;
    expect(P.alike('quotient', ...c.first) && P.alike('quotient', ...c.second)).toBe(true);
    expect(P.alike('quotient', ...c.results)).toBe(false);
    expect(bad('difference', 'a*c', 'b*d')).not.toBeNull();
    expect(bad('quotient', 'a*d-b*c', 'b*d')).toBeNull();
    expect(bad('quotient', 'a*d', 'b*c')?.nothing).toBe(true);
  });
  it.each([['a/b', 'c'], ['x', 'b'], ['a^b', '1'], ['', 'b'], ['1.5a', 'b']])('refuses %s, %s', (a, b) => expect(P.readRule(a, b)).toHaveProperty('problem'));
  it('needs (−1)(−1) = 1', () => {
    expect(P.distributiveFailures(1).fails).toBe(0);
    for (const s of [-2, -1, 0, 2]) expect(P.distributiveFailures(s).fails).toBeGreaterThan(0);
  });
  it('shares loaves', () => {
    for (let d = 2; d < 40; d++) for (let n = 1; n < d; n++) {
      const g = P.greedyUnits(BigInt(n), BigInt(d));
      expect(g.done).toBe(true);
      const s = P.shortestUnits(n, d);
      if (s) { expect(s.length).toBeLessThanOrEqual(g.parts.length); expect(s.reduce((t, u) => t + 1 / u, 0)).toBeCloseTo(n / d, 12); expect(new Set(s).size).toBe(s.length); }
    }
    expect(P.shortestUnits(3, 5)).toEqual([2, 10]);
    expect(P.greedyUnits(BigInt(5), BigInt(121)).parts.map(String)).toEqual(['25', '757', '763309', '873960180913', '1527612795642093418846225']);
    expect(P.shortestUnits(5, 121)).toEqual([33, 121, 363]);
  });
});
describe('counting', () => {
  it('spots each way to go wrong', () => {
    expect(inspect({ next: [1, 2, 0], zero: 0 })).toMatchObject({ total: true, fresh: false, separate: true, unreached: [] });
    expect(inspect({ next: [1, 2, 1], zero: 0 })).toMatchObject({ total: true, fresh: true, separate: false, meet: [0, 2] });
    expect(inspect({ next: [1, 2, null], zero: 0 })).toMatchObject({ total: false, missing: [2] });
    expect(inspect({ next: [1, null, 3, 2], zero: 0 }).unreached).toEqual([2, 3]);
  });
  it('is never satisfied by finitely many dots', () => {
    for (let n = 1; n <= 4; n++) for (let code = 0; code < (n + 1) ** n; code++) {
      const next = Array.from({ length: n }, (_, i) => { const v = Math.floor(code / (n + 1) ** i) % (n + 1); return v === n ? null : v; });
      const r = inspect({ next, zero: 0 });
      expect(r.total && r.fresh && r.separate).toBe(false);
    }
  });
  it('climbs from adding to towers', () => {
    expect(climb(1, 3, 4).value).toBe(BigInt(7));
    expect(climb(2, 3, 4).value).toBe(BigInt(12));
    expect(climb(3, 3, 4).value).toBe(BigInt(81));
    expect(climb(4, 2, 4).value).toBe(BigInt(65536));
    expect(climb(4, 3, 3).value).toBe(BigInt(3) ** BigInt(27));
    expect(climb(4, 2, 5).digits ?? String(climb(4, 2, 5).value).length).toBe(19729);
    expect(climb(4, 3, 4)).toMatchObject({ value: null, digits: 3638334640025 });
    expect(climb(4, 5, 5)).toMatchObject({ value: null, digits: null });
    expect(climb(4, 1, 6).value).toBe(BigInt(1));
  });
  it('tells claims with a step from claims without', () => {
    const by = (id: string) => CLAIMS.find((c) => c.id === id)!;
    for (let n = 0; n < 60; n++) expect(by('odd').holds(n) && by('odd').step(n)).toBe(true);
    for (let n = 0; n < 40; n++) expect(by('euler').holds(n)).toBe(true);
    expect(by('euler').holds(40)).toBe(false);
    for (let n = 1; n <= 5; n++) expect(by('regions').holds(n)).toBe(true);
    expect(by('regions').holds(6)).toBe(false);
    expect(by('regions').step(5)).toBe(false);
    expect(by('shift').holds(3)).toBe(false);
  });
});
