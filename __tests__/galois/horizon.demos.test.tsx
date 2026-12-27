import { describe as suite, expect, it } from 'vitest';
import { entry, IDS } from '@/components/GaloisTheory/Horizon/catalogue';
import { DessinBuilder } from '@/components/GaloisTheory/Horizon/DessinBuilder';
import { InverseCatalogue } from '@/components/GaloisTheory/Horizon/InverseCatalogue';
import { digitsValue, orderMod, TwistTheTower } from '@/components/GaloisTheory/Horizon/TwistTheTower';
import { primesUpTo, splitting } from '@/lib/galois/finder';
import { testDemos } from '../quantum-mechanics/demoHarness';

suite('the catalogue', () => {
  it.each([...IDS])('%s: shares add up to one, and primes only show types of the group', (id) => {
    const e = entry(id);
    expect(e.shares.reduce((s, [, v]) => s + v, 0)).toBeCloseTo(1, 9);
    const types = new Set(e.shares.map(([t]) => t));
    e.shares.forEach(([t]) => expect(t.split('+').reduce((s, v) => s + Number(v), 0)).toBe(e.degree));
    const rows = splitting(e.c, primesUpTo(600)).filter((r) => r.type);
    expect(rows.length).toBeGreaterThan(95);
    rows.forEach((r) => expect(types.has(r.type!), `${id} at ${r.p}: ${r.type}`).toBe(true));
  });
  it('twists agree from floor to floor', () => {
    const d = [2, 1, 0];
    expect(digitsValue(3, d, 3) % 9).toBe(digitsValue(3, d, 2));
    expect(orderMod(2, 9)).toBe(6);
  });
});
testDemos('the frontier', { InverseCatalogue, DessinBuilder, TwistTheTower });
