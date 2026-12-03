'use client';

import React, { useState } from 'react';

/**
 * What makes 8 and 24 different from every other dimension.
 *
 * Not a proof — a collection of coincidences that all point the same way, each
 * of which fails in every other dimension. The lesson is that these two
 * dimensions are genuinely exceptional, not merely well studied.
 */

interface Reason {
  id: string;
  title: string;
  short: string;
  detail: string;
  eight: string;
  twentyFour: string;
  elsewhere: string;
}

const REASONS: Reason[] = [
  {
    id: 'unimodular',
    title: 'Even unimodular lattices barely exist',
    short: 'They occur only in dimensions divisible by 8',
    detail:
      'A lattice is unimodular when its fundamental cell has volume 1, and even when every vector has even squared length. Both conditions at once is an extraordinarily rigid demand: such lattices exist only when the dimension is a multiple of 8. In dimension 8 there is exactly one, and it is E₈. In dimension 24 there are exactly 24 of them, and the Leech lattice is the only one with no vectors of squared length 2 — no "short" vectors at all — which is precisely what lets its spheres be so large.',
    eight: 'Exactly one: E₈',
    twentyFour: 'Exactly 24, of which Leech is the only one without short vectors',
    elsewhere: 'None at all unless the dimension is a multiple of 8',
  },
  {
    id: 'sharp',
    title: 'The linear programming bound is sharp',
    short: 'A certificate function exists that matches the packing exactly',
    detail:
      'The Cohn–Elkies method bounds every packing in a dimension using one cleverly chosen function. Usually the bound it gives is close but not exact. In dimensions 8 and 24 there exist functions that make the bound land exactly on the density of E₈ and Leech — meaning the proof and the construction meet with nothing in between. Cohn and Elkies noticed numerically in 2003 that such functions had to exist; finding them took another thirteen years.',
    eight: 'Viazovska, 2016',
    twentyFour: 'Cohn, Kumar, Miller, Radchenko and Viazovska, days later',
    elsewhere:
      'Not known in any other dimension, and in dimensions 6, 12, 16, 20, 28 and 32 the method provably cannot be sharp',
  },
  {
    id: 'modular',
    title: 'Modular forms of the right weight exist',
    short: 'The certificate functions are built from them',
    detail:
      'Viazovska built her function out of modular forms — objects from number theory with extreme symmetry — engineered so that the function and its Fourier transform both vanish to second order at every distance occurring in E₈. The construction needs modular forms of weight exactly n/2, and the arithmetic works out only for n = 8 and n = 24. This is why the proof reads as number theory rather than geometry, and why nobody has been able to port it sideways into dimension 9 or 12.',
    eight: 'Weight 4 forms',
    twentyFour: 'Weight 12 forms, the home of the famous discriminant function',
    elsewhere: 'The weights do not line up',
  },
  {
    id: 'symmetry',
    title: 'The symmetry groups are enormous',
    short: 'Both lattices have exceptional automorphism groups',
    detail:
      'E₈’s symmetry group has 696,729,600 elements — the Weyl group of the exceptional Lie algebra of the same name. The Leech lattice’s symmetry group, modulo its centre, is the Conway group Co₁: a sporadic simple group of order roughly 4 × 10¹⁸, whose discovery in 1968 also produced two more sporadic groups and which is involved in twelve of the twenty-six sporadic groups altogether. Lattices this symmetric leave a packing algorithm nowhere to improve.',
    eight: '696,729,600 symmetries',
    twentyFour: 'The Conway group, order about 8 × 10¹⁸ before quotienting',
    elsewhere: 'Nothing remotely comparable',
  },
];

export function WhyEightAndTwentyFour() {
  const [open, setOpen] = useState<string | null>(REASONS[0].id);

  return (
    <div className="space-y-2">
      {REASONS.map((reason) => {
        const isOpen = open === reason.id;
        return (
          <div
            key={reason.id}
            className="rounded-xl border border-border bg-card overflow-hidden"
          >
            <button
              onClick={() => setOpen(isOpen ? null : reason.id)}
              className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-muted/50 transition-colors"
            >
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  {reason.title}
                </span>
                <span className="block text-xs text-muted-foreground mt-0.5">
                  {reason.short}
                </span>
              </span>
              <span
                className={`text-violet-500 transition-transform shrink-0 ${
                  isOpen ? 'rotate-45' : ''
                }`}
                aria-hidden
              >
                +
              </span>
            </button>

            {isOpen && (
              <div className="px-4 pb-4 space-y-3">
                <p className="text-sm text-foreground/80">{reason.detail}</p>
                <div className="grid sm:grid-cols-3 gap-2">
                  <div className="rounded-lg bg-primary/10 p-2.5">
                    <div className="text-[10px] font-medium text-module mb-0.5">
                      Dimension 8
                    </div>
                    <div className="text-xs text-foreground/80">
                      {reason.eight}
                    </div>
                  </div>
                  <div className="rounded-lg bg-cyan-50 dark:bg-cyan-900/20 p-2.5">
                    <div className="text-[10px] font-medium text-cyan-700 dark:text-cyan-300 mb-0.5">
                      Dimension 24
                    </div>
                    <div className="text-xs text-foreground/80">
                      {reason.twentyFour}
                    </div>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-2.5">
                    <div className="text-[10px] font-medium text-muted-foreground mb-0.5">
                      Everywhere else
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {reason.elsewhere}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
