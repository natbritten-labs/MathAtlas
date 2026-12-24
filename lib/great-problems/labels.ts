import type { GreatProblem, ProblemField, ProblemStatus } from './data';

export const STATUS_ORDER: readonly ProblemStatus[] = ['proved', 'disproved', 'lean', 'claimed', 'open'];

/** The wording is the same as on the site's own status lessons. */
export const STATUS_INFO: Record<ProblemStatus, { label: string; meaning: string }> = {
  proved: {
    label: 'Proved',
    meaning: 'Refereed, or otherwise accepted by mathematicians as a proof.',
  },
  disproved: {
    label: 'Disproved',
    meaning: 'A counterexample has been found and confirmed.',
  },
  lean: {
    label: 'Lean proof, not yet refereed',
    meaning: 'People other than its authors have re-run the computer check. It hasn’t been refereed, and mathematicians may still be working out how it goes.',
  },
  claimed: {
    label: 'Claimed',
    meaning: 'The authors have released a proof. We haven’t found an outside check of the whole of it.',
  },
  open: {
    label: 'Open',
    meaning: 'Nobody has settled the question, though parts of it may be known.',
  },
};

export const FIELD_ORDER: readonly ProblemField[] = ['numbers', 'geometry', 'algebra', 'analysis', 'computing'];

export const FIELD_LABELS: Record<ProblemField, string> = {
  numbers: 'Numbers',
  geometry: 'Geometry and topology',
  algebra: 'Algebra',
  analysis: 'Analysis and physics',
  computing: 'Computing and combinatorics',
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
];

/** "2026-12-19" as "19 December 2026", "2026-03" as "March 2026" and "1998" as it is. No Date, so no time zones. */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return [day && Number(day), month && MONTHS[Number(month) - 1], year].filter(Boolean).join(' ');
}

/** Newest first. A bare year or month sorts as its start, and ties keep their order. */
export function byDateDescending(a: string, b: string): number {
  return a === b ? 0 : a < b ? 1 : -1;
}

export function latestCheck(problems: readonly GreatProblem[]): string {
  return problems.map((p) => p.lastChecked).sort(byDateDescending)[0];
}
