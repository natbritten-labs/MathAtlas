'use client';

import React, { useState } from 'react';
import { MathText } from '@/components/shared/MathText';

/**
 * Two machine proofs, ten years apart, doing opposite things.
 *
 * The 2016 Pythagorean triples result is search: a SAT solver eliminates every
 * possibility and emits a certificate so large no person can read it. The 2026
 * Ramsey result is argument: a model produces a proof a person could in
 * principle read, and Lean checks it. Both are "computer proofs" and they are
 * nothing like each other.
 */

interface Panel {
  id: string;
  year: number;
  title: string;
  who: string;
  claim: string;
  howItWorks: string;
  artefact: string;
  artefactSize: string;
  readable: string;
  limitation: string;
  accent: string;
}

const PANELS: Panel[] = [
  {
    id: 'sat',
    year: 2016,
    title: 'Boolean Pythagorean triples',
    who: 'Heule, Kullmann and Marek',
    claim:
      'The numbers 1 to 7824 can be split into two colours with no monochromatic solution to a² + b² = c². At 7825 it becomes impossible.',
    howItWorks:
      'A SAT solver was given the colouring problem as a giant logical formula and asked whether it could be satisfied. Symmetry-breaking cut the search from 2^7825 down to something a cluster could finish in two days.',
    artefact: 'A DRAT proof certificate — a log of every deduction the solver made.',
    artefactSize: '200 terabytes',
    readable:
      'No human will ever read it. Its correctness rests on a separately verified checker, not on understanding.',
    limitation:
      'It settles one number. It gives no insight into why 7825 is the threshold, and the method does not transfer to 7826-sized questions in general.',
    accent: 'sky',
  },
  {
    id: 'lean',
    year: 2026,
    title: 'Erdős Problem 183',
    who: 'OpenAI’s Astra model',
    claim:
      'The k-colour triangle Ramsey number grows like k^Θ(k), so R_k(3)^(1/k) diverges and Erdős’s limit does not exist.',
    howItWorks:
      'The model produced a mathematical argument — a recursive construction assembling triangle-free colourings from combinatorial designs — and that argument was written in Lean, where a proof checker verified it line by line from the axioms.',
    artefact: 'A Lean source file in a public repository.',
    artefactSize: 'about 3,000 lines',
    readable:
      'A mathematician can read it, and the statement at the end is a normal theorem. Machine checking removes doubt about the steps, not about whether the theorem is the right one.',
    limitation:
      'Machine-checked is not the same as peer-reviewed. At announcement these results had not been through refereeing, which asks a different question: is this theorem the one that matters, and is the formal statement faithful to the informal claim?',
    accent: 'rose',
  },
];

export function TwoKindsOfMachineProof() {
  const [open, setOpen] = useState<string>(PANELS[1].id);

  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        {PANELS.map((panel) => {
          const isOpen = open === panel.id;
          const isRose = panel.accent === 'rose';
          return (
            <button
              key={panel.id}
              onClick={() => setOpen(panel.id)}
              className={`text-left rounded-xl border p-4 transition-colors ${
                isOpen
                  ? isRose
                    ? 'border-rose-400 bg-primary/10 dark:border-rose-500'
                    : 'border-sky-400 bg-sky-50 dark:bg-sky-900/25 dark:border-sky-500'
                  : 'border-border bg-card hover:bg-muted/50'
              }`}
            >
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-xs font-mono ${
                    isRose
                      ? 'text-module'
                      : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  {panel.year}
                </span>
                <span className="text-sm font-semibold text-foreground">
                  <MathText>{panel.title}</MathText>
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5"><MathText>{panel.who}</MathText></p>
              <p className="text-xs text-foreground/80 mt-2"><MathText>{panel.claim}</MathText></p>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={`text-lg font-bold font-mono ${
                    isRose
                      ? 'text-module'
                      : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  <MathText>{panel.artefactSize}</MathText>
                </span>
                <span className="text-[10px] text-muted-foreground">
                  of proof
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {PANELS.filter((p) => p.id === open).map((panel) => (
        <div
          key={panel.id}
          className="rounded-xl border border-border bg-card p-4 space-y-3"
        >
          {[
            { label: 'How it works', text: panel.howItWorks },
            { label: 'What it produced', text: panel.artefact },
            { label: 'Can a person read it?', text: panel.readable },
            { label: 'What it does not settle', text: panel.limitation },
          ].map((row) => (
            <div key={row.label}>
              <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                <MathText>{row.label}</MathText>
              </div>
              <p className="text-sm text-foreground/80 mt-0.5"><MathText>{row.text}</MathText></p>
            </div>
          ))}
        </div>
      ))}

      <p className="text-xs text-muted-foreground">
        Both of these get called computer proofs, and they sit at opposite ends
        of what that phrase can mean. One replaces understanding with exhaustive
        search and produces an artefact nobody can read. The other produces an
        argument in the ordinary sense and uses the machine only to check it.
      </p>
    </div>
  );
}
