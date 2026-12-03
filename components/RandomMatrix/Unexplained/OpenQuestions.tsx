'use client';

import React, { useState } from 'react';

/**
 * What is still open. The module ends on the size of the gap rather than the
 * size of the achievement, because that is the honest proportion.
 */

interface Question {
  id: string;
  question: string;
  status: string;
  detail: string;
}

const QUESTIONS: Question[] = [
  {
    id: 'why',
    question: 'Why do the zeros follow the unitary law at all?',
    status: 'No mechanism known',
    detail:
      'Montgomery derived the pair correlation of the zeros under an assumption about prime pairs, and it came out matching the random matrix answer. But a derivation of the pair correlation is not a reason. There is no argument saying "the zeros must behave this way because the primes do that", and finding one would be a far deeper result than the numerical agreement.',
  },
  {
    id: 'operator',
    question: 'Is there a Hilbert–Pólya operator?',
    status: 'Open since the 1910s',
    detail:
      'Several candidates have been proposed and none has worked. Some approaches produce operators with roughly the right spectral density but not the right spectrum; others get the symmetry class right and the arithmetic wrong. The random matrix statistics constrain what such an operator would have to look like — unitary symmetry, no time-reversal invariance — without indicating where to find it.',
  },
  {
    id: 'correlations',
    question: 'Do the higher correlations match too?',
    status: 'Conjectured, partly proved',
    detail:
      'Pair correlation is only the first of an infinite family. The conjecture is that every n-level correlation of the zeros matches the corresponding random matrix answer, and results in this direction exist under restrictions on the test functions used. Numerically the agreement is extremely good across the board.',
  },
  {
    id: 'other-l',
    question: 'What about the other L-functions?',
    status: 'A whole classification',
    detail:
      'Zeta is one member of a large family, and different families appear to follow different symmetry types — unitary, orthogonal or symplectic — depending on their structure. That this classification exists at all, and lines up with Dyson threefold way, is one of the strongest hints that something structural is going on rather than a numerical accident.',
  },
  {
    id: 'universality-proof',
    question: 'How far does universality itself extend?',
    status: 'Actively moving',
    detail:
      'Universality for Wigner matrices was a conjecture for decades and is now a theorem for wide classes of entry distributions. The boundary keeps being pushed — sparse matrices, structured matrices, heavy tails — and each extension is a real result. This is the part of the subject where progress is steady rather than stuck.',
  },
];

export function OpenQuestions() {
  const [open, setOpen] = useState<string | null>(QUESTIONS[0].id);

  return (
    <div className="space-y-2">
      {QUESTIONS.map((q) => {
        const isOpen = open === q.id;
        return (
          <div
            key={q.id}
            className="rounded-xl border border-border bg-card overflow-hidden"
          >
            <button
              onClick={() => setOpen(isOpen ? null : q.id)}
              className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-muted/50 transition-colors"
            >
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  {q.question}
                </span>
                <span className="block text-xs text-module mt-0.5">
                  {q.status}
                </span>
              </span>
              <span
                className={`text-cyan-500 transition-transform shrink-0 ${isOpen ? 'rotate-45' : ''}`}
                aria-hidden
              >
                +
              </span>
            </button>
            {isOpen && (
              <p className="px-4 pb-4 text-sm text-foreground/80">{q.detail}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
