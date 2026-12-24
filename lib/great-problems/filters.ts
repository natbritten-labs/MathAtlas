import type { ProblemField, ProblemStatus } from './data';
import { byDateDescending, FIELD_ORDER, STATUS_ORDER } from './labels';

/** The list's filter and order, and how they are written in the page's address. */

export type SortOrder = 'listed' | 'latest' | 'oldest';

export interface Filters {
  status: ProblemStatus | null;
  field: ProblemField | null;
  sort: SortOrder;
}

export interface FilterableProblem {
  id: string;
  status: ProblemStatus;
  field: ProblemField;
  changed: string;
  posed: number;
}

export const NO_FILTERS: Filters = { status: null, field: null, sort: 'listed' };

/** Unknown values are ignored, so an old or mistyped link still shows the whole list. */
export function parseFilters(search: string): Filters {
  const params = new URLSearchParams(search);
  const sort = params.get('sort');
  return {
    status: STATUS_ORDER.find((s) => s === params.get('status')) ?? null,
    field: FIELD_ORDER.find((f) => f === params.get('field')) ?? null,
    sort: sort === 'latest' || sort === 'oldest' ? sort : 'listed',
  };
}

/** The query string for these filters, leaving any other parameters in `search` alone. */
export function filterQuery(filters: Filters, search = ''): string {
  const params = new URLSearchParams(search);
  const set = (key: string, value: string | null) => (value ? params.set(key, value) : params.delete(key));
  set('status', filters.status);
  set('field', filters.field);
  set('sort', filters.sort === 'listed' ? null : filters.sort);
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function isShown(problem: FilterableProblem, { status, field }: Filters): boolean {
  return (!status || problem.status === status) && (!field || problem.field === field);
}

export function sortProblems<T extends FilterableProblem>(problems: readonly T[], sort: SortOrder): T[] {
  const list = [...problems];
  if (sort === 'latest') list.sort((a, b) => byDateDescending(a.changed, b.changed));
  if (sort === 'oldest') list.sort((a, b) => a.posed - b.posed);
  return list;
}
