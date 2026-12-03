'use client';

import React, { useState } from 'react';
import { DEMO_SHELL } from '../TracyWidom/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * A gallery, kept deliberately cautious.
 *
 * Tracy-Widom turns up in a long list of places, and the list is easy to
 * oversell. Two of the entries below are demonstrated elsewhere on this page
 * with measured numbers; the others are reported as results from the
 * literature, and each carries an explicit note about how firmly it is
 * established and what exactly is claimed. Nothing here is asserted as
 * something this module has checked unless it has.
 */

type Confidence = 'measured-here' | 'theorem' | 'strong-evidence';

interface Sighting {
  id: string;
  title: string;
  what: string;
  connection: string;
  confidence: Confidence;
  note: string;
}

const SIGHTINGS: Sighting[] = [
  {
    id: 'eigenvalues',
    title: 'The largest eigenvalue',
    what: 'The top of the spectrum of a large random Hermitian matrix, centred at the edge and scaled by n^(2/3).',
    connection:
      'This is where the distribution was found, and where the three symmetry classes give the three variants.',
    confidence: 'measured-here',
    note: 'Sampled directly in the lesson on the edge, and matched against published moments to within a few percent at n = 400.',
  },
  {
    id: 'lis',
    title: 'Longest increasing subsequences',
    what: 'The length of the longest increasing run in a random shuffle of n cards, centred at 2√n and scaled by n^(1/6).',
    connection:
      'No matrix appears anywhere in the problem. The same limiting law appears anyway.',
    confidence: 'measured-here',
    note: 'Measured on this page. At n = 160,000 over 900 shuffles the rescaled sample gave mean −1.766 and variance 0.815, against −1.7711 and 0.8132.',
  },
  {
    id: 'growth',
    title: 'Random growth interfaces',
    what: 'The roughness of a front spreading into a corner, or a pile of particles accreting on a surface.',
    connection:
      'Growth models of this kind form the KPZ universality class, in which Tracy–Widom is the limiting fluctuation law.',
    confidence: 'measured-here',
    note: 'The corner growth model above is measured on this page. The broader claim — that many superficially different growth rules land in the same class — is established for some models and expected for many more.',
  },
  {
    id: 'polymers',
    title: 'Directed polymers in a random medium',
    what: 'The energy of the best path through a landscape of random weights, when the path may only move forward.',
    connection:
      'Closely related to corner growth: the passage time in the growth model is exactly the weight of a best path.',
    confidence: 'theorem',
    note: 'Proved for particular choices of the random weights, where exact formulas exist. For general weights it is expected rather than known.',
  },
  {
    id: 'tiling',
    title: 'The edge of a random tiling',
    what: 'The boundary between the frozen corners of a large random tiling and its disordered interior.',
    connection:
      'The frozen boundary is a limit shape, and its fluctuations are governed by the same edge scaling.',
    confidence: 'theorem',
    note: 'Established for several specific tiling models with exact solutions. The word "arctic" is often attached to the boundary curve.',
  },
  {
    id: 'data',
    title: 'The largest principal component',
    what: 'The top eigenvalue of a sample covariance matrix built from pure noise.',
    connection:
      'The Marchenko–Pastur edge fluctuates according to Tracy–Widom, which is what makes it usable as a significance threshold.',
    confidence: 'strong-evidence',
    note: 'A theorem for Gaussian data and a wide class beyond it. Real data rarely satisfies the hypotheses exactly, so in practice it is a guide rather than a guarantee.',
  },
];

const CONFIDENCE_LABEL: Record<Confidence, { text: string; className: string }> = {
  'measured-here': {
    text: 'measured in this module',
    className: 'bg-cyan-100 dark:bg-cyan-900/40 text-module',
  },
  theorem: {
    text: 'proved for specific models',
    className: 'bg-muted text-foreground/80',
  },
  'strong-evidence': {
    text: 'proved under hypotheses',
    className: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300',
  },
};

export function TracyWidomSightings() {
  const [open, setOpen] = useState<string | null>(SIGHTINGS[0].id);

  return (
    <div className={DEMO_SHELL}>
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {SIGHTINGS.map((sighting) => {
          const expanded = open === sighting.id;
          const badge = CONFIDENCE_LABEL[sighting.confidence];
          return (
            <div key={sighting.id}>
              <button
                onClick={() => setOpen(expanded ? null : sighting.id)}
                className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-muted/50 transition-colors"
                aria-expanded={expanded}
              >
                <span
                  className={`text-module transition-transform ${
                    expanded ? 'rotate-90' : ''
                  }`}
                  aria-hidden="true"
                >
                  ▸
                </span>
                <span className="flex-1 text-sm font-medium text-foreground">
                  <MathText>{sighting.title}</MathText>
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${badge.className}`}>
                  <MathText>{badge.text}</MathText>
                </span>
              </button>
              {expanded && (
                <div className="px-4 pb-4 pl-11 space-y-2">
                  <p className="text-sm text-foreground/80"><MathText>{sighting.what}</MathText></p>
                  <p className="text-sm text-foreground/80">
                    <span className="text-module font-medium">
                      Why it is the same law:
                    </span>{' '}
                    <MathText>{sighting.connection}</MathText>
                  </p>
                  <p className="text-xs text-muted-foreground"><MathText>{sighting.note}</MathText></p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="px-4 py-3 border-t border-border">
        <p className="text-xs text-muted-foreground">
          The labels matter. Two of these are measured on this page and one in an
          earlier lesson; the rest are reported results, proved for particular
          models where exact formulas happen to exist and expected more widely on
          the strength of that. A list like this is easy to read as a claim that
          everything is Tracy–Widom, which is not the claim — the claim is that a
          specific and recognisable family of problems shares a limit, and that
          the family is much larger than anyone expected it to be.
        </p>
      </div>
    </div>
  );
}
