'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import {
  filterQuery,
  isShown,
  NO_FILTERS,
  parseFilters,
  sortProblems,
  type FilterableProblem,
  type Filters,
  type SortOrder,
} from '@/lib/great-problems/filters';
import type { ProblemField } from '@/lib/great-problems/data';
import { FIELD_LABELS, FIELD_ORDER, STATUS_INFO, STATUS_ORDER } from '@/lib/great-problems/labels';
import { StatusIcon } from './StatusMark';

const SORT_LABELS: Record<SortOrder, string> = {
  listed: 'Millennium Prize Problems first',
  latest: 'Latest change first',
  oldest: 'Oldest question first',
};

const SELECT =
  'mt-1 block h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm';

/**
 * Filters and orders the cards, which are rendered on the server. Every card
 * stays in the page, so the whole list is in the HTML without JavaScript, and
 * a link to a card that a filter hides brings the full list back.
 */
export function ProblemList({ problems }: { problems: readonly (FilterableProblem & { card: ReactNode })[] }) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const current = useRef(filters);
  const jumpTo = useRef<string | null>(null);

  function apply(next: Filters) {
    current.current = next;
    setFilters(next);
    const { pathname, search, hash } = window.location;
    window.history.replaceState(window.history.state, '', `${pathname}${filterQuery(next, search)}${hash}`);
  }

  // The browser jumped to a linked card before the address's filters moved it.
  useEffect(() => {
    if (!jumpTo.current) return;
    document.getElementById(jumpTo.current)?.scrollIntoView();
    jumpTo.current = null;
  }, [filters]);

  useEffect(() => {
    const hiddenBy = (id: string, active: Filters) => {
      const problem = problems.find((p) => p.id === id);
      return problem !== undefined && !isShown(problem, active);
    };

    const fromUrl = parseFilters(window.location.search);
    const target = window.location.hash.slice(1);
    const initial = hiddenBy(target, fromUrl) ? { ...fromUrl, status: null, field: null } : fromUrl;
    if (filterQuery(fromUrl)) {
      if (problems.some((p) => p.id === target)) jumpTo.current = target;
      apply(initial);
    }

    // Runs before the browser follows the link, so the card is there to jump to.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      const id = link?.getAttribute('href')?.slice(1);
      if (id && hiddenBy(id, current.current)) {
        flushSync(() => apply({ ...current.current, status: null, field: null }));
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [problems]);

  const inField = problems.filter((p) => isShown(p, { ...filters, status: null }));
  const shown = problems.filter((p) => isShown(p, filters)).length;
  const used = STATUS_ORDER.filter((status) => filters.status === status || problems.some((p) => p.status === status));
  const filtered = filters.status !== null || filters.field !== null;

  return (
    <>
      <div className="mt-6 space-y-4">
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {used.map((status) => {
            const pressed = filters.status === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={pressed}
                onClick={() => apply({ ...filters, status: pressed ? null : status })}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  pressed ? 'border-foreground bg-muted font-medium' : 'border-border hover:bg-muted'
                }`}
              >
                <StatusIcon status={status} />
                {STATUS_INFO[status].label}
                <span className="tabular-nums text-muted-foreground">
                  {inField.filter((p) => p.status === status).length}
                </span>
              </button>
            );
          })}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
          <label className="text-sm text-muted-foreground">
            Field
            <select
              value={filters.field ?? ''}
              onChange={(e) => apply({ ...filters, field: (e.target.value || null) as ProblemField | null })}
              className={SELECT}
            >
              <option value="">All fields</option>
              {FIELD_ORDER.map((field) => (
                <option key={field} value={field}>
                  {FIELD_LABELS[field]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-muted-foreground">
            Order
            <select
              value={filters.sort}
              onChange={(e) => apply({ ...filters, sort: e.target.value as SortOrder })}
              className={SELECT}
            >
              {(Object.keys(SORT_LABELS) as SortOrder[]).map((sort) => (
                <option key={sort} value={sort}>
                  {SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex min-h-11 flex-wrap items-center gap-x-4 text-sm text-muted-foreground">
          <p role="status">
            {!filtered && `All ${problems.length} problems`}
            {filtered && shown > 0 && `${shown} of ${problems.length} problems`}
            {filtered && shown === 0 && 'No problem here has that status in that field.'}
          </p>
          {filtered && (
            <Button variant="outline" className="h-11" onClick={() => apply({ ...filters, status: null, field: null })}>
              Show all
            </Button>
          )}
        </div>
      </div>
      <ul className="mt-4 space-y-5">
        {sortProblems(problems, filters.sort).map((problem) => (
          <li key={problem.id} hidden={!isShown(problem, filters)} className="min-w-0">
            {problem.card}
          </li>
        ))}
      </ul>
    </>
  );
}
