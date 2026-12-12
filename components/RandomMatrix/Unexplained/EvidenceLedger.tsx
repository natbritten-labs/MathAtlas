'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * What this module actually established, sorted by how strongly.
 *
 * Everything here has appeared somewhere in the ten lessons, and the point of
 * collecting it is that the categories are genuinely different. A measured
 * agreement, a proved theorem and a conjecture supported by numerics are three
 * different kinds of knowledge, and the interesting part of this subject is
 * how much of it sits in the third category.
 */

type Standing = 'proved' | 'measured' | 'conjectured' | 'unknown';

interface Claim {
  text: string;
  standing: Standing;
  note: string;
}

const CLAIMS: Claim[] = [
  {
    text: 'Eigenvalues of a large random symmetric matrix follow the semicircle law',
    standing: 'proved',
    note: 'Wigner’s original theorem, and among the most robust results in the subject.',
  },
  {
    text: 'Local spacing statistics do not depend on the entry distribution',
    standing: 'proved',
    note: 'The Wigner–Dyson–Gaudin–Mehta universality conjecture, open for decades and established for wide classes of matrices through work of the Erdős–Yau school and of Tao and Vu.',
  },
  {
    text: 'The largest eigenvalue fluctuates according to the Tracy–Widom law',
    standing: 'proved',
    note: 'Established for the Gaussian ensembles and extended to broad classes since.',
  },
  {
    text: 'The longest increasing subsequence of a random permutation is Tracy–Widom',
    standing: 'proved',
    note: 'A theorem, and a genuinely surprising one — the statement contains no matrix at all.',
  },
  {
    text: 'The zeros of zeta have the pair correlation of the unitary ensemble',
    standing: 'conjectured',
    note: 'Montgomery derived it under an assumption about prime pairs and proved it for a restricted class of test functions. The full statement is open.',
  },
  {
    text: 'The zero spacings match the unitary ensemble in every correlation, not just pairs',
    standing: 'measured',
    note: 'Checked numerically to remarkable precision, including in this module at modest heights and by Odlyzko far higher. Not proved.',
  },
  {
    text: 'Chaotic quantum systems show random matrix statistics; regular ones show Poisson',
    standing: 'conjectured',
    note: 'Enormous numerical and experimental support across physics. Still a conjecture.',
  },
  {
    text: 'There is an operator whose eigenvalues are the zeta zeros',
    standing: 'unknown',
    note: 'The Hilbert–Pólya idea. No candidate has worked. It would have given the Riemann hypothesis at once; that was proved without it in November 2026.',
  },
  {
    text: 'There is a reason the primes and random matrices agree',
    standing: 'unknown',
    note: 'No mechanism, no derivation, no partial explanation. Fifty years on this is exactly where it started.',
  },
];

const STANDING: Record<Standing, { label: string; className: string; order: number }> = {
  proved: {
    label: 'proved',
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    order: 0,
  },
  measured: {
    label: 'measured, not proved',
    className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
    order: 1,
  },
  conjectured: {
    label: 'conjectured',
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    order: 2,
  },
  unknown: {
    label: 'unknown',
    className: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
    order: 3,
  },
};

export function EvidenceLedger() {
  const [filter, setFilter] = useState<Standing | 'all'>('all');
  const [expanded, setExpanded] = useState<number | null>(null);

  const visible = CLAIMS.map((c, i) => ({ ...c, index: i }))
    .filter((c) => filter === 'all' || c.standing === filter)
    .sort((a, b) => STANDING[a.standing].order - STANDING[b.standing].order);

  const counts = (Object.keys(STANDING) as Standing[]).map((s) => ({
    standing: s,
    count: CLAIMS.filter((c) => c.standing === s).length,
  }));

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap gap-2">
        <ToggleButton pressed={filter === 'all'} onPressedChange={() => setFilter('all')}>
          All {CLAIMS.length}
        </ToggleButton>
        {counts.map(({ standing, count }) => (
          <ToggleButton
            pressed={filter === standing}
            onPressedChange={() => setFilter(standing)}
            key={standing}
          >
            {STANDING[standing].label} · {count}
          </ToggleButton>
        ))}
      </div>

      <div className="space-y-1.5">
        {visible.map((claim) => (
          <button
            key={claim.index}
            onClick={() => setExpanded(expanded === claim.index ? null : claim.index)}
            className="w-full text-left rounded-lg border border-border p-3 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-foreground">{claim.text}</span>
              <span
                className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                  STANDING[claim.standing].className
                }`}
              >
                {STANDING[claim.standing].label}
              </span>
            </div>
            {expanded === claim.index && (
              <p className="text-xs text-muted-foreground mt-2">{claim.note}</p>
            )}
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Four of these are theorems. The two that matter most for the story of
        this module are in the bottom category, and one of them is not even a
        precise conjecture — it is a request for an explanation that nobody has
        been able to phrase, let alone answer.
      </p>
    </div>
  );
}
