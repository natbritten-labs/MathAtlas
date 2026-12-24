import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import GreatProblemsPage, { metadata } from '@/app/great-problems/page';
import { ProblemCard } from '@/components/GreatProblems/ProblemCard';
import { GREAT_PROBLEMS, TIMELINE, type GreatProblem } from '@/lib/great-problems/data';
import { filterQuery, isShown, NO_FILTERS, parseFilters, sortProblems, type FilterableProblem } from '@/lib/great-problems/filters';
import { byDateDescending, formatDate, latestCheck, STATUS_ORDER } from '@/lib/great-problems/labels';
import { readLink } from '@/lib/great-problems/read-link';
import { getModule, isModuleId } from '@/lib/modules';
import { GREAT_PROBLEMS_PAGE } from '@/lib/share/metadata';
import { greatProblemsStructuredData } from '@/lib/share/structured-data';

vi.mock('next/navigation', () => ({ usePathname: () => '/great-problems' }));
afterEach(() => vi.unstubAllEnvs());

/**
 * Modules that entries may name before they are registered, so that their link
 * appears by itself. Remove an id once its module is on main.
 */
const PLANNED_MODULES = ['goldbach-conjecture'];

const byId = (id: string): GreatProblem => GREAT_PROBLEMS.find((p) => p.id === id)!;

function isRealDate(date: string): boolean {
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(date)) return false;
  const [year, month = 1, day = 1] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

describe('problems', () => {
  it('have unique ids that work as anchors', () => {
    const ids = GREAT_PROBLEMS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(['problems', 'timeline', 'how-long', 'how-to-read-a-claim']).not.toContain(id);
    }
  });

  it('have real dates, checked no earlier than they last changed', () => {
    for (const p of GREAT_PROBLEMS) {
      expect(isRealDate(p.lastChange.date), `${p.id} lastChange`).toBe(true);
      expect(p.lastChecked, `${p.id} lastChecked`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(isRealDate(p.lastChecked), `${p.id} lastChecked`).toBe(true);
      expect(p.lastChecked >= p.lastChange.date, `${p.id} was checked before its last change`).toBe(true);
    }
  });

  it('have an end year exactly when the question has an answer', () => {
    for (const p of GREAT_PROBLEMS) {
      const answered = p.status === 'proved' || p.status === 'disproved' || p.status === 'lean';
      expect(p.settled !== undefined, p.id).toBe(answered);
      if (p.settled) expect(p.settled, p.id).toBeGreaterThan(p.posed.year);
      expect(p.posed.year, `${p.id} starts before the chart does`).toBeGreaterThanOrEqual(1600);
    }
  });

  it('cite https sources, each once', () => {
    for (const p of GREAT_PROBLEMS) {
      expect(p.sources.length, p.id).toBeGreaterThan(0);
      const urls = p.sources.map((s) => s.url);
      expect(new Set(urls).size, p.id).toBe(urls.length);
      for (const { url } of p.sources) expect(new URL(url).protocol, url).toBe('https:');
    }
  });

  it('link to modules and lessons that exist', () => {
    for (const p of GREAT_PROBLEMS) {
      if (!p.read || PLANNED_MODULES.includes(p.read.moduleId)) continue;
      const { moduleId, slug } = p.read;
      expect(isModuleId(moduleId), `${p.id}: ${moduleId}`).toBe(true);
      if (slug && isModuleId(moduleId)) expect(getModule(moduleId).pages.map((l) => l.slug), p.id).toContain(slug);
      expect(readLink(p), p.id).toBeDefined();
    }
  });

  it('say what the Clay Institute has decided for the seven prize problems only', () => {
    expect(GREAT_PROBLEMS.filter((p) => p.clay).map((p) => p.id).sort()).toEqual([
      'birch-swinnerton-dyer',
      'hodge-conjecture',
      'navier-stokes',
      'p-versus-np',
      'poincare-conjecture',
      'riemann-hypothesis',
      'yang-mills',
    ]);
  });
});

describe('module links', () => {
  it('disappear when the module is switched off or not registered', () => {
    expect(readLink(byId('collatz-conjecture'))?.href).toBe('/collatz-conjecture/where-it-stands');
    vi.stubEnv('NEXT_PUBLIC_COLLATZ_CONJECTURE_ENABLED', 'false');
    expect(readLink(byId('collatz-conjecture'))).toBeUndefined();
    expect(readLink({ ...byId('collatz-conjecture'), read: { moduleId: 'no-such-module' } })).toBeUndefined();
  });
});

describe('timeline', () => {
  it('has real dates, newest first', () => {
    const dates = TIMELINE.map((e) => e.date);
    for (const date of dates) expect(isRealDate(date), date).toBe(true);
    expect(dates).toEqual([...dates].sort(byDateDescending));
    expect(dates[0] <= latestCheck(GREAT_PROBLEMS)).toBe(true);
  });

  it('names listed problems and cites https sources', () => {
    for (const event of TIMELINE) {
      expect(event.problems.length, event.text).toBeGreaterThan(0);
      for (const id of event.problems) expect(byId(id), `${event.date}: ${id}`).toBeDefined();
      expect(new URL(event.source.url).protocol).toBe('https:');
    }
  });

  it('has a line for each problem’s last change', () => {
    for (const p of GREAT_PROBLEMS) {
      expect(TIMELINE.some((e) => e.problems.includes(p.id) && e.date === p.lastChange.date), `${p.id} ${p.lastChange.date}`).toBe(true);
    }
  });

  it('has a line for the change that settled each problem', () => {
    for (const p of GREAT_PROBLEMS.filter((q) => q.settled && q.settled >= 2026)) {
      expect(TIMELINE.some((e) => e.problems.includes(p.id) && e.date.startsWith(String(p.settled))), p.id).toBe(true);
    }
  });
});

describe('dates', () => {
  it('are written out as precisely as they are known', () => {
    expect(formatDate('2026-12-09')).toBe('9 December 2026');
    expect(formatDate('2026-03')).toBe('March 2026');
    expect(formatDate('1998')).toBe('1998');
  });
});

describe('filters', () => {
  const items: FilterableProblem[] = GREAT_PROBLEMS.map((p) => ({
    id: p.id,
    status: p.status,
    field: p.field,
    changed: p.lastChange.date,
    posed: p.posed.year,
  }));

  it('survive a trip through the address, keeping other parameters', () => {
    const filters = { status: 'lean', field: 'numbers', sort: 'latest' } as const;
    expect(parseFilters(filterQuery(filters))).toEqual(filters);
    expect(filterQuery(NO_FILTERS)).toBe('');
    expect(filterQuery(NO_FILTERS, '?ref=x&status=open')).toBe('?ref=x');
  });

  it('ignore values that mean nothing', () => {
    expect(parseFilters('?status=solved&field=toString&sort=random')).toEqual(NO_FILTERS);
  });

  it('put every problem under exactly one status', () => {
    const counts = STATUS_ORDER.map((status) => items.filter((p) => isShown(p, { ...NO_FILTERS, status })).length);
    expect(counts.reduce((a, b) => a + b)).toBe(items.length);
  });

  it('sort by latest change and by age', () => {
    const latest = sortProblems(items, 'latest').map((p) => p.changed);
    expect(latest).toEqual([...latest].sort(byDateDescending));
    expect(sortProblems(items, 'oldest')[0].id).toBe('kepler-conjecture');
    expect(sortProblems(items, 'listed')).toEqual(items);
  });
});

describe('page', () => {
  const html = renderToStaticMarkup(<GreatProblemsPage />);

  it('has every problem, its sources and the whole timeline in the server’s HTML', () => {
    for (const p of GREAT_PROBLEMS) {
      expect(html).toContain(`<article id="${p.id}"`);
      expect(html).toContain(p.verdict);
      for (const { url } of p.sources) expect(html).toContain(`href="${url.replaceAll('&', '&amp;')}"`);
    }
    for (const event of TIMELINE) expect(html).toContain(`dateTime="${event.date}"`);
    expect(html).not.toContain('hidden=""');
  });

  it('dates a card itself only when it was checked on another day than the page', () => {
    const [problem] = GREAT_PROBLEMS;
    const card = (pageChecked: string) => renderToStaticMarkup(<ProblemCard problem={problem} pageChecked={pageChecked} />);
    expect(card(problem.lastChecked)).not.toContain('Last checked');
    expect(card('2099-01-01')).toContain('Last checked');
  });

  it('says “math”, like the rest of the site', () => {
    expect(html.replace(/href="[^"]*"/g, '')).not.toMatch(/\bmaths\b/i);
  });

  it('shows no raw caret or underscore', () => {
    expect(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '')).not.toMatch(/\^|\w_\w/);
  });

  it('has the same description in search results, link previews and structured data', () => {
    expect(metadata.description).toBe(GREAT_PROBLEMS_PAGE.description);
    expect(metadata.alternates?.canonical).toBe('/great-problems');
    const data = JSON.stringify(greatProblemsStructuredData(GREAT_PROBLEMS, latestCheck(GREAT_PROBLEMS)));
    expect(data).toContain(GREAT_PROBLEMS_PAGE.description);
    for (const p of GREAT_PROBLEMS) expect(data).toContain(`/great-problems#${p.id}`);
  });
});
