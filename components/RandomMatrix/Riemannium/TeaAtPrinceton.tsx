'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Two lines of work that had no reason to meet.
 *
 * The point of laying them side by side is that neither field was looking for
 * the other. The physics came from nuclei nobody could solve; the number theory
 * came from the distribution of primes. They collided in a common room.
 */

interface Beat {
  id: string;
  when: string;
  physics?: string;
  numberTheory?: string;
  together?: string;
}

const BEATS: Beat[] = [
  {
    id: 'origins',
    when: 'The 1950s',
    physics:
      'Wigner cannot solve the Hamiltonian of a heavy nucleus, so he replaces it with a random matrix of the right symmetry and asks what is true of typical such systems. The spacing distribution he proposes matches measured neutron resonances closely.',
    numberTheory:
      'The zeros of the zeta function are known to control the distribution of the primes, and are being computed by hand and by early machines. Their vertical spacing is not something anyone is studying statistically.',
  },
  {
    id: 'dyson',
    when: 'The early 1960s',
    physics:
      'Dyson classifies the possible ensembles by symmetry and finds exactly three, indexed by beta = 1, 2 and 4, in a paper he calls The Threefold Way. The eigenvalue correlations of each are computed exactly.',
  },
  {
    id: 'montgomery',
    when: 'Around 1972',
    numberTheory:
      'Montgomery, working on the spacing of zeta zeros, derives their pair correlation. It comes out as one minus the square of sinc — a formula he has no particular reason to recognise.',
  },
  {
    id: 'tea',
    when: 'Afternoon tea, Fuld Hall',
    together:
      'Chowla introduces Montgomery to Dyson at the Institute for Advanced Study. Montgomery mentions his pair correlation. Dyson identifies it immediately: it is the pair correlation of eigenvalues of random Hermitian matrices — the statistics of nuclear energy levels. Neither had been working on the other subject.',
  },
  {
    id: 'odlyzko',
    when: 'The 1980s onward',
    together:
      'Odlyzko computes zeros in enormous quantity, far higher up the critical line than anyone had gone, and the agreement with the random matrix prediction turns out to be extraordinary — not merely the pair correlation but the full spacing distribution.',
  },
  {
    id: 'now',
    when: 'Today',
    together:
      'The agreement has been checked to spectacular precision and extended to whole families of related functions, each matching one of Dyson symmetry classes. There is still no proof, and no mechanism explaining why arithmetic should know anything about eigenvalues.',
  },
];

export function TeaAtPrinceton() {
  const [selected, setSelected] = useState(3);
  const beat = BEATS[selected];

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex overflow-x-auto border-b border-border">
        {BEATS.map((b, i) => (
          <ToggleButton pressed={i === selected} onPressedChange={() => setSelected(i)} key={b.id}>
            {b.when}
          </ToggleButton>
        ))}
      </div>

      <div className="p-4 space-y-3">
        {beat.together ? (
          <div className="rounded-lg bg-gradient-to-r from-cyan-50 to-amber-50 dark:from-cyan-900/25 dark:to-amber-900/25 p-4">
            <div className="text-[10px] font-medium text-foreground/80 uppercase tracking-wide mb-1">
              Both at once
            </div>
            <p className="text-sm text-foreground">{beat.together}</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            <div
              className={`rounded-lg p-3 ${
                beat.physics
                  ? 'bg-primary/10'
                  : 'bg-muted/50 opacity-50'
              }`}
            >
              <div className="text-[10px] font-medium text-module uppercase tracking-wide mb-1">
                Physics
              </div>
              <p className="text-sm text-foreground">
                {beat.physics ?? '—'}
              </p>
            </div>
            <div
              className={`rounded-lg p-3 ${
                beat.numberTheory
                  ? 'bg-amber-50 dark:bg-amber-900/25'
                  : 'bg-muted/50 opacity-50'
              }`}
            >
              <div className="text-[10px] font-medium text-amber-700 dark:text-amber-300 uppercase tracking-wide mb-1">
                Number theory
              </div>
              <p className="text-sm text-foreground">
                {beat.numberTheory ?? '—'}
              </p>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Step along the tabs and watch two columns run in parallel for twenty
          years before merging. Nothing forced them together — the meeting was
          social, and the recognition took about a minute.
        </p>
      </div>
    </div>
  );
}
