'use client';

import React, { useState } from 'react';
import { DEMO_SHELL } from '../TracyWidom/chart';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * The conceptual payoff, kept short deliberately.
 *
 * Nothing is sampled here. The point is an argument, not a measurement: if the
 * local statistics do not depend on the entries, then you can model a system
 * whose entries you do not know, and still predict something falsifiable about
 * it. That is what turns a curiosity about random matrices into a tool.
 */

interface Case {
  id: string;
  system: string;
  unknown: string;
  known: string;
  prediction: string;
  caveat: string;
}

const CASES: Case[] = [
  {
    id: 'nucleus',
    system: 'A heavy nucleus',
    unknown:
      'The Hamiltonian. Hundreds of nucleons interacting through a force nobody can write down exactly, let alone diagonalise.',
    known:
      'That it is a Hermitian operator, and — if the system is invariant under time reversal — that it can be written with real entries.',
    prediction:
      'The gaps between neighbouring energy levels, once rescaled to unit mean, follow the β = 1 spacing law. Level repulsion, with the probability of a near-collision vanishing linearly in the gap.',
    caveat:
      'It predicts the statistics of the levels, not the levels. No random matrix will tell you where any particular resonance sits.',
  },
  {
    id: 'billiard',
    system: 'A quantum billiard',
    unknown:
      'Everything about the specific shape — which stadium, which boundary, which wall.',
    known:
      'Whether the corresponding classical trajectories are chaotic or integrable, and what symmetries the shape has.',
    prediction:
      'Chaotic shapes give random-matrix spacings in the class fixed by the symmetry; integrable ones give Poisson spacings, with gaps of zero the most likely of all.',
    caveat:
      'The dividing line is about the classical dynamics, and there are shapes that sit awkwardly on it.',
  },
  {
    id: 'unknown',
    system: 'A matrix you were handed',
    unknown: 'The distribution its entries were drawn from.',
    known: 'That the entries are independent, comparably sized, and have finite variance.',
    prediction:
      'The bulk spacing statistics, to the same accuracy as if you had been told the entries were Gaussian.',
    caveat:
      'Independence is doing real work here. Structure — a diagonal, a banded matrix, strong correlations — voids the guarantee.',
  },
];

export function WhatUniversalityBuys() {
  const [active, setActive] = useState(CASES[0].id);
  const current = CASES.find((c) => c.id === active) ?? CASES[0];

  return (
    <div className={DEMO_SHELL}>
      <div className="p-4 space-y-4">
        <div className="grid sm:grid-cols-3 gap-2">
          {CASES.map((option) => (
            <ToggleButton
              pressed={active === option.id}
              onPressedChange={() => setActive(option.id)}
              key={option.id}
            >
              {option.system}
            </ToggleButton>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          <Panel
            heading="What you do not know"
            body={current.unknown}
            className="bg-muted/50"
            headingClass="text-muted-foreground"
          />
          <Panel
            heading="What you do know"
            body={current.known}
            className="bg-muted/50"
            headingClass="text-muted-foreground"
          />
          <Panel
            heading="What you can therefore predict"
            body={current.prediction}
            className="bg-primary/10"
            headingClass="text-module"
          />
          <Panel
            heading="What it does not give you"
            body={current.caveat}
            className="bg-amber-50 dark:bg-amber-900/20"
            headingClass="text-amber-700 dark:text-amber-300"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          The trade is always the same shape. You give up every specific fact
          about the system and you get back a distribution — which is worth
          having only because the distribution is testable, and because there was
          never any prospect of getting the specific facts.
        </p>
      </div>
    </div>
  );
}

function Panel({
  heading,
  body,
  className,
  headingClass,
}: {
  heading: string;
  body: string;
  className: string;
  headingClass: string;
}) {
  return (
    <div className={`rounded-lg p-3 ${className}`}>
      <div className={`text-[11px] font-semibold uppercase tracking-wide mb-1 ${headingClass}`}>
        {heading}
      </div>
      <p className="text-sm text-foreground/80">{body}</p>
    </div>
  );
}
