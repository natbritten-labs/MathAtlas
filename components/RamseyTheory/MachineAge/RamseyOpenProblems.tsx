'use client';

import React, { useState } from 'react';
import { RAMSEY_VALUES, MULTICOLOUR_TRIANGLE } from '@/lib/ramsey/constants';
import { MathText } from '@/components/shared/MathText';

/**
 * What is still open after 2023 and 2026 — which is nearly everything.
 */

interface Problem {
  id: string;
  question: string;
  status: string;
  detail: string;
  table?: 'diagonal' | 'multicolour';
}

const PROBLEMS: Problem[] = [
  {
    id: 'r55',
    question: 'What is R(5,5)?',
    status: 'Somewhere between 43 and 46',
    detail:
      'The lower bound has stood since 1989 and the upper bound has crept down by ones. Settling it means ruling out every two-colouring of a graph on 43 or more vertices, and there are more of those than any conceivable computation could enumerate. Erdős’s remark was that if aliens demanded R(5,5) we should put every mathematician and computer on Earth onto it, and if they demanded R(6,6) we should fight them instead.',
    table: 'diagonal',
  },
  {
    id: 'gap',
    question: 'Where between √2ᵏ and 3.8ᵏ does the truth lie?',
    status: 'The central open problem',
    detail:
      'Erdős’s 1947 random colouring gives a lower bound with base √2 ≈ 1.414. The 2023 breakthrough brought the upper base down to 3.993 and later work to 3.8. Those are still exponentially far apart, and nobody knows whether the truth sits at one end, the other, or somewhere in between. Erdős reportedly believed the limit of R(k,k)^(1/k) exists; even that is unproved.',
  },
  {
    id: 'constructive',
    question: 'Can anyone build what randomness proves exists?',
    status: 'Not remotely',
    detail:
      'A random colouring almost certainly avoids a monochromatic clique of size 2 log₂ n, which is what gives the √2ᵏ bound. But writing down an explicit colouring that good has defeated everyone for nearly eighty years. The best explicit constructions are dramatically weaker. This gap between what exists and what we can exhibit runs through all of combinatorics.',
  },
  {
    id: 'multicolour',
    question: 'What is R(3,3,3,3)?',
    status: 'Between 51 and 62',
    detail:
      'Exactly one non-trivial multicolour value has ever been determined — R(3,3,3) = 17, in 1955. The four-colour case has been narrowed to a range of twelve integers and has not moved meaningfully in decades. The 2026 result settles the growth rate for large k while leaving every individual small value untouched.',
    table: 'multicolour',
  },
  {
    id: 'astra',
    question: 'Does the 2026 result generalise?',
    status: 'Unknown',
    detail:
      'It resolves the growth rate for triangles in many colours. Whether the same recursive machinery says anything about larger cliques, or about the diagonal two-colour problem where the real prize sits, is not yet clear. Results of this kind sometimes open a door and sometimes turn out to be specific to their setting.',
  },
];

export function RamseyOpenProblems() {
  const [open, setOpen] = useState<string | null>(PROBLEMS[0].id);

  return (
    <div className="space-y-2">
      {PROBLEMS.map((problem) => {
        const isOpen = open === problem.id;
        return (
          <div
            key={problem.id}
            className="rounded-xl border border-border bg-card overflow-hidden"
          >
            <button
              onClick={() => setOpen(isOpen ? null : problem.id)}
              className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-muted/50 transition-colors"
            >
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  <MathText>{problem.question}</MathText>
                </span>
                <span className="block text-xs text-module mt-0.5">
                  <MathText>{problem.status}</MathText>
                </span>
              </span>
              <span
                className={`text-rose-500 transition-transform shrink-0 ${isOpen ? 'rotate-45' : ''}`}
                aria-hidden
              >
                +
              </span>
            </button>

            {isOpen && (
              <div className="px-4 pb-4 space-y-3">
                <p className="text-sm text-foreground/80"><MathText>{problem.detail}</MathText></p>

                {problem.table === 'diagonal' && (
                  <div className="overflow-x-auto">
                    <table className="text-xs w-full">
                      <thead>
                        <tr className="text-muted-foreground">
                          <th className="text-left py-1 pr-4 font-medium">k</th>
                          <th className="text-left py-1 pr-4 font-medium">R(k,k)</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        {RAMSEY_VALUES.filter((r) => r.s === r.t && r.s >= 3 && r.s <= 7).map(
                          (r) => (
                            <tr key={r.s} className="border-t border-gray-100 dark:border-gray-700">
                              <td className="py-1 pr-4">{r.s}</td>
                              <td
                                className={`py-1 pr-4 ${
                                  r.known
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-foreground/80'
                                }`}
                              >
                                {r.known ? r.lower : `${r.lower} – ${r.upper}`}
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {problem.table === 'multicolour' && (
                  <div className="overflow-x-auto">
                    <table className="text-xs w-full">
                      <thead>
                        <tr className="text-muted-foreground">
                          <th className="text-left py-1 pr-4 font-medium">colours</th>
                          <th className="text-left py-1 pr-4 font-medium">R<sub>k</sub>(3)</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        {MULTICOLOUR_TRIANGLE.filter((m) => m.colours >= 2).map((m) => (
                          <tr
                            key={m.colours}
                            className="border-t border-gray-100 dark:border-gray-700"
                          >
                            <td className="py-1 pr-4">{m.colours}</td>
                            <td
                              className={`py-1 pr-4 ${
                                m.known
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-foreground/80'
                              }`}
                            >
                              {m.known ? m.lower : `${m.lower} – ${m.upper}`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      <p className="text-xs text-muted-foreground pt-1">
        Nine decades after Ramsey,{' '}
        {RAMSEY_VALUES.filter((r) => r.s === r.t && r.known).length} diagonal
        values are known —{' '}
        <MathText>{RAMSEY_VALUES.filter((r) => r.s === r.t && r.known)
          .map((r) => `R(${r.s},${r.s}) = ${r.lower}`)
          .join(' and ')}</MathText>{' '}
        — along with a handful of off-diagonal ones and exactly{' '}
        {MULTICOLOUR_TRIANGLE.filter((m) => m.known && m.colours >= 2).length}{' '}
        multicolour values. Everything else is a range.
      </p>
    </div>
  );
}
