import { describe, it, expect } from 'vitest';
import {
  SPORADIC_GROUPS,
  INVOLVEMENTS,
  PARIAH_INVOLVEMENTS,
  buildInvolvementGraph,
  formatBigInt,
  formatFactorization,
  groupOrder,
  involvementChain,
  log10BigInt,
} from '@/lib/simple-groups/sporadic';

// Published orders (ATLAS of Finite Groups), typed independently of the
// factorizations in the library.
const PUBLISHED: Record<string, string> = {
  M11: '7920',
  M12: '95040',
  M22: '443520',
  M23: '10200960',
  M24: '244823040',
  J1: '175560',
  J2: '604800',
  J3: '50232960',
  J4: '86775571046077562880',
  HS: '44352000',
  McL: '898128000',
  Suz: '448345497600',
  Co3: '495766656000',
  Co2: '42305421312000',
  Co1: '4157776806543360000',
  He: '4030387200',
  Fi22: '64561751654400',
  Fi23: '4089470473293004800',
  "Fi24'": '1255205709190661721292800',
  HN: '273030912000000',
  Th: '90745943887872000',
  B: '4154781481226426191177580544000000',
  M: '808017424794512875886459904961710757005754368000000000',
  ON: '460815505920',
  Ly: '51765179004000000',
  Ru: '145926144000',
};

const byId = (id: string) => SPORADIC_GROUPS.find((g) => g.id === id)!;

describe('sporadic group data', () => {
  it('has exactly 26 groups with unique ids', () => {
    expect(SPORADIC_GROUPS).toHaveLength(26);
    expect(new Set(SPORADIC_GROUPS.map((g) => g.id)).size).toBe(26);
  });

  it('has 5 + 7 + 8 + 6 groups in the four generations', () => {
    const count = (gen: string) => SPORADIC_GROUPS.filter((g) => g.generation === gen).length;
    expect([count('first'), count('second'), count('third'), count('pariah')]).toEqual([5, 7, 8, 6]);
    expect(
      SPORADIC_GROUPS.filter((g) => g.generation === 'pariah')
        .map((g) => g.id)
        .sort(),
    ).toEqual(['J1', 'J3', 'J4', 'Ly', 'ON', 'Ru']);
  });

  it.each(Object.entries(PUBLISHED))('order of %s matches its factorization', (id, digits) => {
    expect(groupOrder(byId(id)).toString()).toBe(digits);
  });

  it('factorizations use increasing primes', () => {
    for (const g of SPORADIC_GROUPS) {
      const ps = g.factorization.map(([p]) => p);
      expect([...ps].sort((a, b) => a - b)).toEqual(ps);
      for (const p of ps) for (let d = 2; d * d <= p; d++) expect(p % d).not.toBe(0);
    }
  });

  it('formats orders and factorizations', () => {
    expect(formatBigInt(groupOrder(byId('M11')))).toBe('7,920');
    expect(formatFactorization(byId('M11'))).toBe('2⁴ · 3² · 5 · 11');
    expect(log10BigInt(groupOrder(byId('M')))).toBeCloseTo(53.907, 2);
  });
});

describe('involvement graph', () => {
  const graph = buildInvolvementGraph(INVOLVEMENTS);

  it('puts all 19 other happy-family groups below the Monster', () => {
    const below = graph.below.get('M')!;
    const happy = SPORADIC_GROUPS.filter((g) => g.generation !== 'pariah' && g.id !== 'M');
    expect(happy).toHaveLength(19);
    for (const g of happy) expect(below.has(g.id)).toBe(true);
  });

  it('keeps every pariah out of the Monster, including J1', () => {
    const full = buildInvolvementGraph([...INVOLVEMENTS, ...PARIAH_INVOLVEMENTS]);
    for (const id of ['J1', 'J3', 'J4', 'ON', 'Ru', 'Ly']) {
      expect(full.below.get('M')!.has(id)).toBe(false);
    }
  });

  it('only relates smaller groups to larger ones and has no cycles', () => {
    const full = buildInvolvementGraph([...INVOLVEMENTS, ...PARIAH_INVOLVEMENTS]);
    for (const [a, b] of [...INVOLVEMENTS, ...PARIAH_INVOLVEMENTS]) {
      const oa = groupOrder(byId(a));
      const ob = groupOrder(byId(b));
      expect(oa < ob).toBe(true);
      // A subquotient's order divides the order of the group.
      expect(ob % oa).toBe(BigInt(0));
    }
    for (const [id, ups] of full.above) expect(ups.has(id)).toBe(false);
  });

  it('drops edges implied by others', () => {
    const keys = graph.edges.map(([a, b]) => `${a}>${b}`);
    expect(keys).toContain('M11>M12');
    expect(keys).toContain('Co1>M');
    // Th < B < M makes Th > M redundant.
    expect(keys).not.toContain('Th>M');
  });

  it('finds a chain from M11 to the Monster', () => {
    const chain = involvementChain(graph, 'M11', 'M')!;
    expect(chain[0]).toBe('M11');
    expect(chain[chain.length - 1]).toBe('M');
    for (let i = 0; i + 1 < chain.length; i++) {
      expect(graph.edges.some(([a, b]) => a === chain[i] && b === chain[i + 1])).toBe(true);
    }
    expect(involvementChain(graph, 'J1', 'M')).toBeNull();
  });
});
