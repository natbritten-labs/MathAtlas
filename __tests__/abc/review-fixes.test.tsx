import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { advanceSUnitSearch, createSUnitSearch, LOWER_BOUND_CONSTANTS, logLogBound, MAX_SMOOTH, PROVED_BOUNDS } from '@/lib/abc/bounds';
import { IdentifyTheCopies } from '@/components/AbcConjecture/Iut/IdentifyTheCopies';
import { IutTimeline } from '@/components/AbcConjecture/Iut/IutTimeline';
import { ProofChain } from '@/components/AbcConjecture/Iut/ProofChain';
import { ProvedBoundsPlot } from '@/components/AbcConjecture/Bounds/ProvedBoundsPlot';
import { LowerBoundPlot } from '@/components/AbcConjecture/Bounds/LowerBoundPlot';
import { SUnitSearch } from '@/components/AbcConjecture/Bounds/SUnitSearch';
import { SearchHistory } from '@/components/AbcConjecture/Search/SearchHistory';
import { ConsequenceMap } from '@/components/AbcConjecture/Status/ConsequenceMap';
import { StatusBoard } from '@/components/AbcConjecture/Status/StatusBoard';
import { ReadingTheClaim } from '@/components/AbcConjecture/Status/ReadingTheClaim';
import { ExponentLadder } from '@/components/AbcConjecture/Exceptional/ExponentLadder';
import { PowerfulNeighbours } from '@/components/AbcConjecture/Powers/PowerfulNeighbours';
import { WhyEpsilon } from '@/components/AbcConjecture/Infinite/WhyEpsilon';
import { FermatQuality } from '@/components/AbcConjecture/Fermat/FermatQuality';
import { PolynomialTriples } from '@/components/AbcConjecture/Polynomials/PolynomialTriples';
import { familyMember } from '@/lib/abc/construction';
import { MAX_INPUT_DEGREE, masonStothers, parsePoly, polyGcd } from '@/lib/abc/poly';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

describe('fixes from the review', () => {
  it('uses Bright’s 2024 constant as the best lower-bound line', () => {
    expect(LOWER_BOUND_CONSTANTS.map((c) => c.k)).toEqual([4, 6.563]);
  });

  it('the best proved bound depends on the radical: Stewart–Yu 1991 wins for small radicals with K = 1', () => {
    const best = (logRad: number) => PROVED_BOUNDS.map((b) => ({ id: b.id, v: logLogBound(b.id, logRad) })).reduce((m, p) => (p.v < m.v ? p : m)).id;
    expect(best(10 * Math.LN10)).toBe('SY1991');
    expect(best(40 * Math.LN10)).toBe('SY2001');
  });

  it('S = {2, 3} has exactly three solutions with a < b, and its list of S-numbers is not capped', () => {
    const s = createSUnitSearch([2, 3], 1e9);
    while (!s.done && s.nextC < s.smooth.length) advanceSUnitSearch(s, 1e6);
    expect(s.solutions.map((x) => [x.a, x.b, x.c])).toEqual(expect.arrayContaining([[1, 2, 3], [1, 3, 4], [1, 8, 9]]));
    expect(s.solutions).toHaveLength(3);
    expect(s.smooth.length).toBeLessThan(MAX_SMOOTH);
  });

  it('the S-unit demo does not call the {2, 3} list cut', () => {
    const { container, unmount } = render(<SUnitSearch />);
    fireEvent.click(screen.getByRole('radio', { name: /\{2, 3\}$/ }));
    expect(container.textContent).not.toMatch(/is cut at/);
    unmount();
  });

  it('the timeline’s first event has no negative or zero year count', () => {
    const { container, unmount } = render(<IutTimeline />);
    for (let i = 0; i < 20; i++) fireEvent.click(screen.getByRole('button', { name: 'Earlier' }));
    expect(container.textContent).toMatch(/Four preprints\. The claim starts here/);
    expect(container.textContent).not.toMatch(/-0\.0|about 0\.0 years/);
    unmount();
  });

  it('the copies cartoon never shows a factor of 1.0', () => {
    const { container, unmount } = render(<IdentifyTheCopies />);
    expect(container.textContent).not.toMatch(/factor of 1\.0\b/);
    unmount();
  });

  it('the proof chain does not claim the other links are checked', () => {
    const { container, unmount } = render(<ProofChain />);
    expect(container.textContent).toMatch(/not the disputed link/);
    expect(container.textContent).not.toMatch(/not in dispute/);
    unmount();
  });

  it('the powerful-neighbours sieve runs after the first paint and finds 8 pairs up to a million', async () => {
    const { container, unmount } = render(<PowerfulNeighbours />);
    expect(container.textContent).toMatch(/Sieving to a million/);
    await waitFor(() => expect(container.querySelectorAll('tbody tr')).toHaveLength(8), { timeout: 5000 });
    expect(container.textContent).toMatch(/finds 8 pairs|Solution #/);
    unmount();
  });

  it('the Fermat callout at its default n = 5 says 5/3 is above the record', () => {
    const { container, unmount } = render(<FermatQuality />);
    expect(container.textContent).toMatch(/above every triple ever found/);
    expect(container.textContent).not.toMatch(/below what real triples reach/);
    unmount();
  });

  it('1 + 24 = 25 (base 5, k = 1) is not a hit, so the family is a hit for every k only from k = 2 in base 5', () => {
    expect(familyMember(5, 1).qualityLowerBound).toBeLessThan(1);
    expect(familyMember(5, 2).qualityLowerBound).toBeGreaterThan(1);
    expect(familyMember(3, 1).qualityLowerBound).toBeGreaterThan(1);
    expect(familyMember(7, 1).qualityLowerBound).toBeGreaterThan(1);
  });

  it('dense polynomials at the input cap stay fast, and the gcd is right', () => {
    const a = parsePoly(`(t+1)^${MAX_INPUT_DEGREE}`);
    const b = parsePoly(`t^${MAX_INPUT_DEGREE + 1}+3`);
    if (!a.ok || !b.ok) throw new Error('parse');
    const t0 = performance.now();
    const r = masonStothers(a.poly, b.poly);
    expect(performance.now() - t0).toBeLessThan(2000);
    expect(r.coprime).toBe(true);
    const f = parsePoly('(t+1)^3*(t-2)');
    const g = parsePoly('(t+1)^2*(t+5)');
    if (!f.ok || !g.ok) throw new Error('parse');
    const gcd = parsePoly('(t+1)^2');
    if (!gcd.ok) throw new Error('parse');
    expect(polyGcd(f.poly, g.poly)).toEqual(gcd.poly);
  });

  it('the polynomial demo refuses inputs above the degree cap instead of freezing', () => {
    const { container, unmount } = render(<PolynomialTriples />);
    const input = container.querySelector('input')!;
    fireEvent.change(input, { target: { value: `(t+1)^${MAX_INPUT_DEGREE + 4}` } });
    expect(container.textContent).toMatch(/Keep both degrees at most/);
    unmount();
  });

  const demos = { ProvedBoundsPlot, LowerBoundPlot, SearchHistory, ConsequenceMap, StatusBoard, ReadingTheClaim, ExponentLadder, WhyEpsilon };
  for (const [name, Demo] of Object.entries(demos)) {
    it(`${name} renders without NaN`, () => {
      const { container, unmount } = render(<Demo />);
      expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
      unmount();
    });
  }
});
