import React from 'react';
import { DemoCallout } from '@/components/shared/DemoControls';

/**
 * What a proof of P = NP would and would not deliver. Every entry is a
 * statement about a hypothetical, sorted by how much it depends on the
 * algorithm being fast in practice and not merely polynomial.
 */

type Status = 'follows' | 'practical' | 'not';

const STATUS: Record<Status, { label: string; tone: 'emerald' | 'amber' | 'rose' }> = {
  follows: { label: 'Would follow', tone: 'emerald' },
  practical: { label: 'Only with a practical algorithm', tone: 'amber' },
  not: { label: 'Would not follow', tone: 'rose' },
};

const ENTRIES: Array<{ claim: string; status: Status; why: string }> = [
  {
    claim: 'The polynomial hierarchy collapses to P',
    status: 'follows',
    why: 'A theorem: if P = NP then every level of the tower built on NP, co-NP included, equals P.',
  },
  {
    claim: 'Public-key cryptography becomes impossible',
    status: 'practical',
    why: 'In theory one-way functions would not exist, so every such scheme could be broken in polynomial time. Keys in use are at risk only if that polynomial is small.',
  },
  {
    claim: 'Optimal schedules, routes and designs',
    status: 'practical',
    why: 'Each reduces to questions in NP, so a polynomial algorithm would exist. Whether it beats today’s solvers on real instances depends on its exponent and constant.',
  },
  {
    claim: 'Shortest proofs found mechanically',
    status: 'practical',
    why: 'Only proofs short enough to write down, and only if the search is cheaper than the mathematicians.',
  },
  {
    claim: 'The smallest circuit or simplest model for any data',
    status: 'practical',
    why: 'The question above this board would be in P. At n to the hundredth power it would stay out of reach.',
  },
  {
    claim: 'The halting problem becomes solvable',
    status: 'not',
    why: 'Undecidable problems have no algorithm at all, fast or slow. P = NP says nothing about them.',
  },
  {
    claim: 'Problems complete for exponential time become easy',
    status: 'not',
    why: 'The time hierarchy theorem proves that exponential time is strictly larger than P, whatever happens to NP.',
  },
];

export function ConsequencesBoard() {
  return (
    <div>
      <div className="mb-2 text-xs font-medium text-muted-foreground">If P = NP were proved: a consequences board</div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {ENTRIES.map((entry) => (
          <li key={entry.claim}>
            <DemoCallout tone={STATUS[entry.status].tone} className="h-full">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-module">{STATUS[entry.status].label}</div>
              <div className="font-medium">{entry.claim}</div>
              <div className="mt-1 text-xs text-muted-foreground">{entry.why}</div>
            </DemoCallout>
          </li>
        ))}
      </ul>
    </div>
  );
}
