'use client';

import React, { useState } from 'react';

/**
 * The conjecture that would explain everything, if anyone could find the
 * operator it asks for.
 *
 * Nothing here is a result. This lesson is about the shape of an open problem,
 * and the demo's job is to make clear what would count as solving it.
 */

interface Step {
  id: string;
  claim: string;
  status: 'established' | 'conjecture' | 'open';
  detail: string;
}

const CHAIN: Step[] = [
  {
    id: 'zeros',
    claim: 'The zeros of zeta all lie on the critical line',
    status: 'established',
    detail:
      'This is the Riemann hypothesis. Every zero ever computed — and that is now trillions of them — has real part exactly one half. It was proved in November 2026, by a machine-checked proof that produced no operator of the kind below; that operator is still unknown.',
  },
  {
    id: 'selfadjoint',
    claim: 'A self-adjoint operator has real eigenvalues',
    status: 'established',
    detail:
      'This is a theorem, and an easy one. If a matrix or operator equals its own conjugate transpose, its eigenvalues cannot be complex. It is the reason quantum mechanics uses Hermitian operators for observables: measured energies are real numbers.',
  },
  {
    id: 'polya',
    claim: 'So: is there an operator whose eigenvalues are the zeros?',
    status: 'open',
    detail:
      'If some natural self-adjoint operator had the imaginary parts of the zeta zeros as its spectrum, the Riemann hypothesis would have followed immediately — those imaginary parts would be real, pinning every zero to the critical line, because eigenvalues of such an operator have to be real. This is the Hilbert–Pólya idea. Nobody has produced the operator.',
  },
  {
    id: 'statistics',
    claim: 'And the statistics already look like an operator spectrum',
    status: 'established',
    detail:
      'This part is measured, not hoped for. The spacings between zeros follow the same distribution as the eigenvalues of a random Hermitian matrix, and specifically the unitary class rather than the orthogonal one. That is the evidence which makes the Hilbert–Pólya idea look less like wishful thinking.',
  },
  {
    id: 'why',
    claim: 'Nobody knows why',
    status: 'open',
    detail:
      'There is no derivation connecting the arithmetic of prime numbers to the spectral theory of random matrices. The agreement was noticed, then checked numerically to extraordinary precision, and it has stayed a coincidence with overwhelming evidence and no mechanism for over fifty years.',
  },
];

const STATUS_STYLE: Record<Step['status'], { label: string; className: string }> = {
  established: {
    label: 'established',
    className:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  conjecture: {
    label: 'conjecture',
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  open: {
    label: 'open',
    className: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  },
};

export function HilbertPolya() {
  const [open, setOpen] = useState<string | null>(CHAIN[2].id);

  return (
    <div className="space-y-2">
      {CHAIN.map((step, index) => {
        const isOpen = open === step.id;
        const style = STATUS_STYLE[step.status];
        return (
          <div
            key={step.id}
            className="rounded-xl border border-border bg-card overflow-hidden"
          >
            <button
              onClick={() => setOpen(isOpen ? null : step.id)}
              className="w-full flex items-start justify-between gap-3 p-4 text-left hover:bg-muted/50 transition-colors"
            >
              <span className="flex items-start gap-3">
                <span className="text-xs font-mono text-muted-foreground mt-0.5">
                  {index + 1}
                </span>
                <span className="text-sm font-medium text-foreground">
                  {step.claim}
                </span>
              </span>
              <span
                className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${style.className}`}
              >
                {style.label}
              </span>
            </button>
            {isOpen && (
              <p className="px-4 pb-4 pl-11 text-sm text-foreground/80">
                {step.detail}
              </p>
            )}
          </div>
        );
      })}

      <p className="text-xs text-muted-foreground pt-1">
        Two of these are theorems: the first only since November 2026, proved
        without any operator. The link between them is a missing object nobody
        has been able to construct. The statistics in this module are the fourth line: the
        strongest evidence that the object exists, and no help at all in finding
        it.
      </p>
    </div>
  );
}
