import { describe, it, expect } from 'vitest';
import { FAMILIES, LIE_FAMILIES } from '@/lib/simple-groups/periodic-table';
import { SPORADIC_GROUPS } from '@/lib/simple-groups/sporadic';

const smallest = (id: string) => FAMILIES.find((f) => f.id === id)!.members.map((m) => [m.symbol, m.order.toString()]);

describe('periodic table of finite simple groups', () => {
  it('has 16 Lie families, plus cyclic and alternating, and 26 sporadics', () => {
    expect(LIE_FAMILIES).toHaveLength(16);
    expect(FAMILIES).toHaveLength(18);
    expect(SPORADIC_GROUPS).toHaveLength(26);
  });

  it('lists the smallest members with ATLAS orders', () => {
    expect(smallest('Alt').map((x) => x[1])).toEqual(['60', '360', '2520', '20160']);
    expect(smallest('A').slice(0, 4)).toEqual([
      ['A₁(4)', '60'],
      ['A₁(5)', '60'],
      ['A₁(7)', '168'],
      ['A₂(2)', '168'],
    ]);
    expect(smallest('2A')[0]).toEqual(['²A₂(3)', '6048']);
    expect(smallest('B')[0]).toEqual(['B₂(3)', '25920']);
    expect(smallest('C')[0]).toEqual(['C₃(2)', '1451520']);
    expect(smallest('D')[0]).toEqual(['D₄(2)', '174182400']);
    expect(smallest('2D')[0]).toEqual(['²D₄(2)', '197406720']);
    expect(smallest('G2')[0]).toEqual(['G₂(3)', '4245696']);
    expect(smallest('2B2').slice(0, 2)).toEqual([
      ['²B₂(8)', '29120'],
      ['²B₂(32)', '32537600'],
    ]);
    expect(smallest('2G2')[0]).toEqual(['²G₂(27)', '10073444472']);
    expect(smallest('2F4')[0]).toEqual(['²F₄(2)′', '17971200']);
    expect(smallest('3D4')[0]).toEqual(['³D₄(2)', '211341312']);
    expect(smallest('F4')[0]).toEqual(['F₄(2)', '3311126603366400']);
    expect(smallest('E6')[0]).toEqual(['E₆(2)', '214841575522005575270400']);
    expect(smallest('2E6')[0]).toEqual(['²E₆(2)', '76532479683774853939200']);
    expect(smallest('E7')[0]).toEqual(['E₇(2)', '7997476042075799759100487262680802918400']);
    expect(smallest('E8')[0][1]).toHaveLength(75);
  });

  it('never lists a non-simple group', () => {
    const bad = ['A₁(2)', 'A₁(3)', '²A₂(2)', 'B₂(2)', 'G₂(2)', '²B₂(2)', '²G₂(3)', '²F₄(2)'];
    for (const f of FAMILIES) for (const m of f.members) expect(bad).not.toContain(m.symbol);
  });
});
