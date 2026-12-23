import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '@/lib/bsd/catalogue';
import { bsdTerms } from '@/lib/bsd/formula';
import { tunnellCounts, isSquarefree } from '@/lib/bsd/congruent';
import {
  AS_OF,
  CELLS,
  EVENT_KINDS,
  EVENT_STATUSES,
  EVENTS,
  FULL_FORMULA_CONDUCTOR_BOUND,
  LEVELS,
  PROVED_COUNTS,
  RANK_COLUMNS,
  SOURCES,
  START,
  STATEMENTS,
  congruentVerdict,
  dateFromYearFraction,
  curveKnowledge,
  eventsUntil,
  formatDate,
  getCell,
  hypotheticalCurve,
  getEvent,
  isMonotone,
  levelAt,
  levelTally,
  provedCountAt,
  tallyVerdicts,
  yearFraction,
  yearStart,
} from '@/lib/bsd/status';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (d: string) => ISO.test(d) && new Date(d).toISOString().slice(0, 10) === d;
const scholarly = (url: string) => url.startsWith('https://doi.org/') || url.startsWith('https://arxiv.org/abs/');

describe('the status records are well formed', () => {
  it('every event has an id, a valid date no later than 23 December 2026, a kind, a status and an https source', () => {
    expect(AS_OF).toBe('2026-12-23');
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const e of EVENTS) {
      expect(validDate(e.date)).toBe(true);
      expect(e.date >= START && e.date <= AS_OF).toBe(true);
      expect(EVENT_KINDS).toContain(e.kind);
      expect(EVENT_STATUSES).toContain(e.status);
      expect(e.title.length).toBeGreaterThan(0);
      expect(e.what.length).toBeGreaterThan(20);
      expect(e.sources.length).toBeGreaterThan(0);
      for (const s of e.sources) expect(s.url.startsWith('https://')).toBe(true);
    }
  });

  it('events are in date order', () => {
    for (let i = 1; i < EVENTS.length; i++) expect(EVENTS[i].date >= EVENTS[i - 1].date).toBe(true);
  });

  it('every proved item cites a journal (DOI) or arXiv source', () => {
    for (const e of EVENTS.filter((x) => x.status === 'proved')) {
      expect(e.sources.some((s) => scholarly(s.url) && (s.kind === 'journal' || s.kind === 'arxiv'))).toBe(true);
    }
  });

  it('preprints cite arXiv, and claims are never marked proved', () => {
    for (const e of EVENTS.filter((x) => x.status === 'preprint')) expect(e.sources.some((s) => s.kind === 'arxiv')).toBe(true);
    for (const e of EVENTS.filter((x) => x.kind === 'claim')) expect(e.status === 'proved').toBe(false);
  });

  it('the Lean proof is marked checked, not published, and cites an independent check', () => {
    const checked = EVENTS.filter((e) => e.status === 'checked');
    expect(checked.map((e) => e.id)).toEqual(['openai-lean']);
    expect(checked[0].sources).toContain(SOURCES.sutherlandCheck);
    expect(checked[0].what).toContain('does not prove the formula');
  });

  it('no claim is marked proved, and the retracted one stays retracted', () => {
    const claim = getEvent('open-engage');
    expect(claim.status).toBe('retracted');
    expect(EVENTS.filter((e) => e.kind === 'claim').every((e) => e.status !== 'proved')).toBe(true);
    expect(SOURCES.clay.url).toContain('claymath.org');
  });

  it('DOIs and arXiv identifiers have the right shape', () => {
    for (const s of Object.values(SOURCES)) {
      if (s.kind === 'journal') expect(s.url).toMatch(/^https:\/\/doi\.org\/10\.\d{4,5}\//);
      if (s.kind === 'arxiv') expect(s.url).toMatch(/^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}$/);
    }
  });

  it('eventsUntil filters by date and kind', () => {
    expect(eventsUntil('1962-12-31')).toEqual([]);
    expect(eventsUntil(AS_OF).length).toBe(EVENTS.length);
    const theorems = eventsUntil(AS_OF, ['theorem']);
    expect(theorems.every((e) => e.kind === 'theorem')).toBe(true);
    expect(eventsUntil('2000-12-31').map((e) => e.id)).toContain('clay');
    expect(eventsUntil('2000-05-23').map((e) => e.id)).not.toContain('clay');
    expect(eventsUntil(AS_OF, [])).toEqual([]);
  });

  it('dates format and convert sensibly', () => {
    expect(formatDate('2000-05-24')).toBe('24 May 2000');
    expect(formatDate('2006-10-01', 'month')).toBe('October 2006');
    expect(formatDate('1977-01-01', 'year')).toBe('1977');
    expect(yearFraction('2000-01-01')).toBe(2000);
    expect(yearFraction(AS_OF)).toBeGreaterThan(2026.9);
    expect(yearFraction(AS_OF)).toBeLessThan(2027);
    expect(yearStart(1985)).toBe('1985-01-01');
    for (const e of EVENTS) expect(dateFromYearFraction(yearFraction(e.date))).toBe(e.date);
    expect(dateFromYearFraction(1900)).toBe(START);
    expect(dateFromYearFraction(2100)).toBe(AS_OF);
    expect(dateFromYearFraction(NaN)).toBe(START);
  });
});

describe('the map of what is proved', () => {
  it('has one cell for each analytic rank and statement', () => {
    expect(CELLS.length).toBe(RANK_COLUMNS.length * STATEMENTS.length);
    for (const r of RANK_COLUMNS) for (const s of STATEMENTS) expect(getCell(r, s).now.length).toBeGreaterThan(0);
  });

  it('histories are dated, sourced by events, never after AS_OF, and only rise', () => {
    const ids = new Set(EVENTS.map((e) => e.id));
    for (const c of CELLS) {
      expect(isMonotone(c)).toBe(true);
      for (const h of c.history) {
        expect(validDate(h.date) && h.date <= AS_OF).toBe(true);
        expect(LEVELS).toContain(h.level);
        expect(h.eventIds.length).toBeGreaterThan(0);
        for (const id of h.eventIds) expect(ids.has(id)).toBe(true);
        // A cell cannot change before the events behind it appeared.
        for (const id of h.eventIds) expect(getEvent(id).date <= h.date).toBe(true);
      }
    }
  });

  it('before December 2026: ranks 0 and 1 proved for all curves; Sha open from rank 2; nothing at rank 4 or more', () => {
    const before = '2026-12-18';
    for (const r of [0, 1] as const) {
      expect(levelAt(getCell(r, 'rank'), before)).toBe('all');
      expect(levelAt(getCell(r, 'sha'), before)).toBe('all');
      expect(levelAt(getCell(r, 'full'), before)).not.toBe('all');
    }
    for (const r of [2, 3, 4] as const) {
      expect(levelAt(getCell(r, 'sha'), before)).toBe('open');
      expect(levelAt(getCell(r, 'full'), before)).toBe('open');
    }
    for (const s of STATEMENTS) expect(levelAt(getCell(4, s), before)).toBe('open');
  });

  it('the Lean proof changes the rank and Sha rows from rank 2 up, and nothing else', () => {
    for (const c of CELLS) {
      const reached = c.rank >= 2 && (c.statement === 'rank' || c.statement === 'sha');
      if (reached) expect(levelAt(c, AS_OF)).toBe('lean');
      else expect(levelAt(c, AS_OF)).toBe(levelAt(c, '2026-12-18'));
    }
    // The full formula is not proved for all curves of any rank.
    expect(CELLS.filter((c) => c.statement === 'full').every((c) => levelAt(c, AS_OF) !== 'all')).toBe(true);
  });

  it('before 1977 everything is open, and the tally counts every cell', () => {
    const t = levelTally('1976-12-31');
    expect(t.open).toBe(CELLS.length);
    const now = levelTally(AS_OF);
    expect(now.all + now.lean + now.many + now.some + now.open).toBe(CELLS.length);
    expect(now.all).toBe(4);
    expect(now.lean).toBe(6);
  });

  it('modularity (2001) is what turns ranks 0 and 1 from many curves into all', () => {
    expect(levelAt(getCell(1, 'rank'), '2000-12-31')).toBe('many');
    expect(levelAt(getCell(1, 'rank'), '2001-01-01')).toBe('all');
  });
});

describe('the proved count', () => {
  it('is null before 2010 and rises', () => {
    expect(provedCountAt('2009-12-31')).toBeNull();
    expect(provedCountAt('2010-10-12')!.count).toBe(16714);
    expect(provedCountAt('2012-01-01')!.count).toBe(16725);
    expect(provedCountAt(AS_OF)!.count).toBe('infinite');
    for (const c of PROVED_COUNTS) {
      expect(c.date <= AS_OF).toBe(true);
      expect(getEvent(c.eventId).date).toBe(c.date);
      if (typeof c.count === 'number') expect(c.count).toBeLessThanOrEqual(c.of!);
    }
  });
});

describe('what is known for the catalogue curves', () => {
  it('every catalogue curve is covered', () => {
    for (const e of CATALOGUE) expect(curveKnowledge(e)).not.toBeNull();
    expect(curveKnowledge({ label: 'none', rank: 2, conductor: 1, sha: 1 })).toBeNull();
  });

  it('rank 0 and 1 curves are below 5000, so the formula is proved; rank 2 and more have Sha only by the Lean proof', () => {
    for (const e of CATALOGUE) {
      const k = curveKnowledge(e)!;
      if (e.rank <= 1) {
        expect(e.conductor).toBeLessThan(FULL_FORMULA_CONDUCTOR_BOUND);
        expect(k.proved).toEqual({ rank: true, sha: true, formula: true });
        expect(k.lean).toBeUndefined();
      } else {
        expect(k.proved.sha).toBe(false);
        expect(k.lean).toEqual({ rank: true, sha: true });
        expect(k.proved.formula).toBe(false);
      }
    }
    expect(curveKnowledge({ label: 'x', rank: 1, conductor: 6000, sha: 1 })!.proved.formula).toBe(false);
    expect(curveKnowledge(CATALOGUE.find((e) => e.label === '234446a1')!)!.proved.rank).toBe(false);
    expect(curveKnowledge(CATALOGUE.find((e) => e.label === '5077a1')!)!.proved.rank).toBe(true);
  });

  it('for the curves the demo shows, the computed analytic rank matches the rank and the analytic Sha is the stored square', () => {
    for (const label of ['37a1', '389a1', '571a1', '5077a1']) {
      const e = CATALOGUE.find((x) => x.label === label)!;
      const t = bsdTerms(e);
      expect(t.analyticRank).toBe(e.rank);
      expect(Math.abs(t.shaAnalytic - e.sha)).toBeLessThan(1e-6);
    }
  });
});

describe('Tunnell’s verdicts, today and under the conjecture', () => {
  it('rejects bad input', () => {
    for (const n of [0, -3, 2.5, NaN, Infinity, 100001]) expect(congruentVerdict(n)).toBeNull();
  });

  it('matches the counts and the known small cases', () => {
    expect(congruentVerdict(1)!.today).toBe('not-congruent');
    expect(congruentVerdict(2)!.today).toBe('not-congruent');
    expect(congruentVerdict(3)!.today).toBe('not-congruent');
    for (const n of [5, 6, 7]) {
      const v = congruentVerdict(n)!;
      expect(v.today).toBe('congruent');
      expect(v.triangle).not.toBeNull();
    }
    expect([...congruentVerdict(6)!.triangle!].sort()).toEqual(['3', '4', '5']);
    // 4 has squarefree part 1, so it is not congruent; 24 = 6·2² is.
    expect(congruentVerdict(4)!.today).toBe('not-congruent');
    expect(congruentVerdict(24)!.core).toBe(6);
    expect(congruentVerdict(24)!.today).toBe('congruent');
  });

  it('157 is predicted congruent but its smallest triangle is far beyond the search', () => {
    const v = congruentVerdict(157)!;
    expect(v.A).toBe(2 * v.B);
    expect(v.today).toBe('pending');
    expect(v.ifConjecture).toBe('congruent');
  });

  it('n ≡ 5, 6, 7 mod 8 always has A = 2B (root number −1), and the verdict agrees with the counts for squarefree n ≤ 300', () => {
    const verdicts = [];
    for (let n = 1; n <= 300; n++) {
      if (!isSquarefree(n)) continue;
      const v = congruentVerdict(n, 20)!;
      const c = tunnellCounts(n)!;
      expect(v.A).toBe(c.A);
      expect(v.B).toBe(c.B);
      expect(v.ifConjecture === 'congruent').toBe(c.A === 2 * c.B);
      if ([5, 6, 7].includes(n % 8)) {
        expect(v.rootNumber).toBe(-1);
        expect(v.ifConjecture).toBe('congruent');
      }
      // A found triangle is a proof, so it can only appear when Tunnell allows it.
      if (v.today === 'congruent') expect(v.ifConjecture).toBe('congruent');
      verdicts.push(v);
    }
    const t = tallyVerdicts(verdicts);
    expect(t.notCongruent + t.congruent + t.pending).toBe(verdicts.length);
    expect(t.pending).toBeGreaterThan(0);
    expect(t.upTo).toBe(299);
  });
});

describe('what a disproof would look like', () => {
  it('rejects bad input', () => {
    for (const [a, b] of [[-1, 0], [0, -1], [1.5, 1], [NaN, 0]]) expect(hypotheticalCurve(a, b)).toBeNull();
  });

  it('the diagonal agrees, analytic rank 0 or 1 off the diagonal is excluded, odd gaps need infinite Sha', () => {
    for (let r = 0; r <= 6; r++) {
      for (let a = 0; a <= 6; a++) {
        const v = hypotheticalCurve(r, a)!;
        if (r === a) expect(v.verdict).toBe('agrees');
        else if (a <= 1) expect(v.verdict).toBe('excluded');
        else if ((r - a) % 2 !== 0) expect(v.verdict).toBe('excluded-if-sha-finite');
        else expect(['excluded-if-sha-finite', 'open']).toContain(v.verdict);
        for (const id of v.eventIds) expect(getEvent(id).date <= AS_OF).toBe(true);
        // The Lean proof adds exactly the squares published theorems leave.
        expect(v.leanExcludes).toBe(r !== a && v.verdict !== 'excluded');
      }
    }
    expect(hypotheticalCurve(2, 4)!.verdict).toBe('open');
    expect(hypotheticalCurve(1, 3)!.verdict).toBe('open');
    expect(hypotheticalCurve(0, 2)!.verdict).toBe('open');
  });

  it('every catalogue curve agrees: its analytic rank, computed, equals its rank', () => {
    for (const e of CATALOGUE.filter((x) => x.conductor < 10000)) {
      expect(hypotheticalCurve(e.rank, bsdTerms(e).analyticRank)!.verdict).toBe('agrees');
    }
  });
});
