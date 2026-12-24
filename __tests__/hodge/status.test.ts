import { describe, expect, it } from 'vitest';
import { jInvariant } from '@/lib/beautiful-varieties/weierstrass';
import { cmDiscriminant, exactHomRank, neronSeveriRank, quadraticToComplex } from '@/lib/hodge/lattice';
import {
  AS_OF,
  CASE_STATUSES,
  CLASS_NUMBER_ONE,
  EVENT_KINDS,
  EVENT_STATUSES,
  EVENTS,
  KNOWN_CASES,
  MAP_EDGES,
  MAP_NODES,
  START,
  caseStatusAt,
  casesAt,
  cellFamilyStatusAt,
  dateStops,
  eventsUntil,
  formatDate,
  isKnownForAll,
  isKnownForAllAt,
  knownForAllSince,
  relativeError,
  yearFraction,
} from '@/lib/hodge/status';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (d: string) => ISO.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const byId = (id: string) => KNOWN_CASES.find((c) => c.id === id)!;

describe('data integrity', () => {
  it('every case has valid statuses, ISO dates in order, and https sources', () => {
    expect(new Set(KNOWN_CASES.map((c) => c.id)).size).toBe(KNOWN_CASES.length);
    for (const c of KNOWN_CASES) {
      expect(c.history.length).toBeGreaterThan(0);
      for (let i = 0; i < c.history.length; i++) {
        const h = c.history[i];
        expect(CASE_STATUSES).toContain(h.status);
        expect(validDate(h.date)).toBe(true);
        expect(h.date <= AS_OF).toBe(true);
        if (i > 0) expect(h.date >= c.history[i - 1].date).toBe(true);
      }
      expect(c.sources.length).toBeGreaterThan(0);
      for (const s of c.sources) expect(s.url.startsWith('https://')).toBe(true);
    }
  });

  it('every event has a valid kind and status, an ISO date, an https source, and they are sorted', () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (let i = 0; i < EVENTS.length; i++) {
      const e = EVENTS[i];
      expect(EVENT_STATUSES).toContain(e.status);
      expect(EVENT_KINDS).toContain(e.kind);
      expect(validDate(e.date)).toBe(true);
      expect(e.date >= START && e.date <= AS_OF).toBe(true);
      expect(e.source.url.startsWith('https://')).toBe(true);
      if (i > 0) expect(e.date >= EVENTS[i - 1].date).toBe(true);
    }
  });

  it('no date anywhere is after 24 December 2026', () => {
    expect(AS_OF).toBe('2026-12-24');
    const all = [...EVENTS.map((e) => e.date), ...KNOWN_CASES.flatMap((c) => c.history.map((h) => h.date))];
    expect(all.every((d) => d <= AS_OF)).toBe(true);
  });

  it('the map’s edges join existing nodes, and every node is joined', () => {
    const ids = new Set(MAP_NODES.map((n) => n.id));
    expect(ids.size).toBe(MAP_NODES.length);
    for (const e of MAP_EDGES) {
      expect(ids.has(e.from)).toBe(true);
      expect(ids.has(e.to)).toBe(true);
      expect(e.from).not.toBe(e.to);
    }
    for (const n of MAP_NODES) expect(MAP_EDGES.some((e) => e.from === n.id || e.to === n.id)).toBe(true);
    expect(MAP_NODES.find((n) => n.id === 'hodge')!.status).toBe('open');
    expect(MAP_NODES.find((n) => n.id === 'cm')!.status).toBe('claimed');
  });
});

describe('isKnownForAll', () => {
  it('is true for every codimension when n ≤ 3', () => {
    for (let n = 0; n <= 3; n++) for (let p = 0; p <= n; p++) expect(isKnownForAll(n, p)).toBe(true);
  });

  it('is true for p = 0, 1, n − 1, n in every dimension, and false in the middle', () => {
    for (let n = 4; n <= 12; n++) {
      for (const p of [0, 1, n - 1, n]) expect(isKnownForAll(n, p)).toBe(true);
      for (let p = 2; p <= n - 2; p++) expect(isKnownForAll(n, p)).toBe(false);
    }
    expect(isKnownForAll(4, 2)).toBe(false);
  });

  it('rejects codimensions out of range and non-integers', () => {
    expect(isKnownForAll(3, 4)).toBe(false);
    expect(isKnownForAll(3, -1)).toBe(false);
    expect(isKnownForAll(-1, 0)).toBe(false);
    expect(isKnownForAll(2.5, 1)).toBe(false);
  });

  it('dates the cells: divisors from 1924, curves from 1941, the middle never', () => {
    expect(knownForAllSince(4, 1)).toBe(START);
    expect(knownForAllSince(4, 3)).toBe('1941-01-01');
    expect(knownForAllSince(2, 1)).toBe(START);
    expect(knownForAllSince(4, 2)).toBeNull();
    expect(isKnownForAllAt(5, 4, '1930-01-01')).toBe(false);
    expect(isKnownForAllAt(5, 4, '1941-01-01')).toBe(true);
    expect(isKnownForAllAt(6, 3, AS_OF)).toBe(false);
  });
});

describe('the state of knowledge on a date', () => {
  it('shows the K3-products claim on 5 October 2026 and withdrawn on 7 October', () => {
    const k3 = byId('k3-products');
    expect(caseStatusAt(k3, '2026-10-03')).toBeNull();
    expect(casesAt('2026-10-05').find((x) => x.case.id === 'k3-products')?.status).toBe('claimed-unverified');
    expect(casesAt('2026-10-07').find((x) => x.case.id === 'k3-products')?.status).toBe('withdrawn');
    expect(casesAt('2026-10-07', ['proved', 'preprint', 'claimed-unverified']).some((x) => x.case.id === 'k3-products')).toBe(false);
  });

  it('shows the CM claim from its public release on 6 October 2026, with the first version dated 30 September', () => {
    expect(casesAt('2026-10-05').some((x) => x.case.id === 'cm-abelian')).toBe(false);
    expect(casesAt('2026-10-06').find((x) => x.case.id === 'cm-abelian')?.status).toBe('claimed-unverified');
    const cm = byId('cm-abelian');
    expect(cm.history[0].date).toBe('2026-10-06');
    expect(cm.history[0].note).toContain('30 September 2026');
  });

  it('keeps the conjecture’s headline cases in their stated statuses today', () => {
    const today = Object.fromEntries(casesAt(AS_OF).map((x) => [x.case.id, x.status]));
    expect(today['abelian-fourfolds']).toBe('proved');
    expect(today['weil-discriminant-one']).toBe('proved');
    expect(today['generalised-kummer']).toBe('preprint');
    expect(today['generalised-kummer-rest']).toBe('preprint');
    expect(today['cm-abelian']).toBe('claimed-unverified');
    expect(today['openai-abelian-powers']).toBe('claimed-unverified');
    expect(cellFamilyStatusAt(5, 2, AS_OF)).toBe('claimed-unverified');
    expect(today['k3-products']).toBe('withdrawn');
    expect(casesAt('1960-01-01')).toHaveLength(0);
  });

  it('marks the (4, 2) cell by the strongest live family, and ignores withdrawn claims', () => {
    expect(cellFamilyStatusAt(4, 2, '1976-01-01')).toBeNull();
    expect(cellFamilyStatusAt(4, 2, '1977-06-01')).toBe('proved');
    expect(cellFamilyStatusAt(6, 3, '2026-10-05')).toBe('claimed-unverified'); // K3 products (and not yet CM)
    expect(cellFamilyStatusAt(6, 3, '2026-10-06')).toBe('claimed-unverified'); // CM; K3 now withdrawn
    expect(cellFamilyStatusAt(6, 3, '2026-10-06', ['withdrawn'])).toBeNull();
    expect(cellFamilyStatusAt(5, 2, '2026-10-05')).toBeNull();
    expect(cellFamilyStatusAt(4, 1, AS_OF)).toBeNull(); // known for all
  });

  it('filters events by date, status and kind', () => {
    expect(eventsUntil('1923-12-31')).toHaveLength(0);
    expect(eventsUntil(AS_OF)).toHaveLength(EVENTS.length);
    expect(eventsUntil('1950-12-31').map((e) => e.id)).toEqual(['lefschetz', 'hodge-book', 'icm-1950']);
    expect(eventsUntil(AS_OF, ['withdrawn']).map((e) => e.id)).toEqual(['k3-claim', 'k3-withdrawn']);
    expect(eventsUntil(AS_OF, EVENT_STATUSES, ['prize']).map((e) => e.date)).toEqual(['2000-05-24']);
    expect(eventsUntil('2026-10-05').some((e) => e.id === 'cm-claim')).toBe(false);
  });
});

describe('dates', () => {
  it('formats at each precision without locale lookups', () => {
    expect(formatDate('2025-02-05')).toBe('5 February 2025');
    expect(formatDate('2025-04-01', 'month')).toBe('April 2025');
    expect(formatDate('1924-01-01', 'year')).toBe('1924');
    expect(formatDate('nonsense')).toBe('—');
    expect(formatDate('2026-13-01')).toBe('—');
  });

  it('steps from 1924 to the day the facts were checked through every date in the data', () => {
    const stops = dateStops();
    expect(stops[0]).toBe(START);
    expect(stops[stops.length - 1]).toBe(AS_OF);
    for (let i = 1; i < stops.length; i++) expect(stops[i] > stops[i - 1]).toBe(true);
    for (const e of EVENTS) expect(stops).toContain(e.date);
    for (const c of KNOWN_CASES) for (const h of c.history) expect(stops).toContain(h.date);
    expect(stops.every(validDate)).toBe(true);
  });

  it('places dates as fractional years', () => {
    expect(yearFraction('1977-01-01')).toBe(1977);
    expect(yearFraction('2026-07-01')).toBeCloseTo(2026.5, 6);
  });
});

describe('class-number-one CM points: a Hodge locus at rational points', () => {
  it('each τ has the stated discriminant and an extra curve class on E × E', () => {
    for (const pt of CLASS_NUMBER_ONE) {
      expect(cmDiscriminant(pt.tau)).toBe(pt.D);
      expect(neronSeveriRank(exactHomRank(pt.tau, pt.tau))).toBe(4);
    }
  });

  it('the j-invariant computed from the q-series matches the exact integer', () => {
    for (const pt of CLASS_NUMBER_ONE) {
      const j = jInvariant(quadraticToComplex(pt.tau));
      expect(relativeError(j.re, pt.j)!).toBeLessThan(1e-8); // ten q-series terms: about ten digits
      expect(Math.abs(j.im) / Math.max(1, Math.abs(pt.j))).toBeLessThan(1e-9);
      expect(Number(pt.jText.replace('−', '-'))).toBe(pt.j);
    }
  });

  it('j values are cubes: the classical identities', () => {
    const cubes: Record<number, number> = { [-3]: 0, [-4]: 12, [-7]: -15, [-8]: 20, [-11]: -32, [-19]: -96, [-43]: -960, [-67]: -5280 };
    for (const pt of CLASS_NUMBER_ONE) if (pt.D in cubes) expect(pt.j).toBe(pt.D === -4 ? 1728 : cubes[pt.D] ** 3);
  });

  it('relativeError returns null rather than NaN', () => {
    expect(relativeError(NaN, 1)).toBeNull();
    expect(relativeError(1, Infinity)).toBeNull();
    expect(relativeError(0, 0)).toBe(0);
  });
});
