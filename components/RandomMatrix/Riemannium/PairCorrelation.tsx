'use client';

import React, { useMemo, useState } from 'react';
import { guePairCorrelation } from '@/lib/random-matrix/statistics';
import { findZetaZeros } from '@/lib/random-matrix/zeta-zeros';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * The exact function Montgomery brought to tea.
 *
 * Pair correlation asks: given a zero, how likely is another zero a distance u
 * away, compared with what you would expect from points scattered at random?
 * For independent points the answer is 1 at every distance. For the zeros — and
 * for random Hermitian eigenvalues — it is 1 minus the square of sinc, which
 * dips to zero at the origin and oscillates in toward 1.
 *
 * The dip is repulsion, stated as a formula.
 */

const MAX_U = 3;
const BINS = 60;

export function PairCorrelation() {
  const [showData, setShowData] = useState(true);

  // Measured pair correlation of the unfolded zeros.
  const measured = useMemo(() => {
    const zeros = findZetaZeros(9000, 11000);
    // Unfold to mean spacing 1 via the Riemann-von Mangoldt main term
    // N(T) ≈ (T/2π)log(T/2π) − T/2π.
    const unfolded = zeros.map((t) => {
      const x = t / (2 * Math.PI);
      return x * Math.log(x) - x;
    });

    const counts = new Array<number>(BINS).fill(0);
    const binWidth = MAX_U / BINS;
    // Every ordered pair within MAX_U of each other.
    for (let i = 0; i < unfolded.length; i++) {
      for (let j = i + 1; j < unfolded.length; j++) {
        const gap = unfolded[j] - unfolded[i];
        if (gap >= MAX_U) break;
        counts[Math.floor(gap / binWidth)]++;
      }
    }
    // Normalise: with mean spacing 1, a window of width binWidth around each of
    // N points should contain binWidth points if they were independent.
    const n = unfolded.length;
    return counts.map((c) => c / (n * binWidth));
  }, []);

  const width = 520;
  const height = 220;
  const padding = { left: 40, right: 12, top: 14, bottom: 28 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxY = 1.6;
  const toX = (u: number) => padding.left + (u / MAX_U) * plotWidth;
  const toY = (y: number) => padding.top + plotHeight - (y / maxY) * plotHeight;

  const curve = Array.from({ length: 301 }, (_, i) => {
    const u = (i / 300) * MAX_U;
    return `${i === 0 ? 'M' : 'L'} ${toX(u).toFixed(2)} ${toY(guePairCorrelation(u)).toFixed(2)}`;
  }).join(' ');

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full bg-[#061016] rounded-lg">
        {/* The independent-points baseline at 1 */}
        <line
          x1={padding.left}
          x2={width - padding.right}
          y1={toY(1)}
          y2={toY(1)}
          stroke="rgba(148,163,184,0.6)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        {/* Axes */}
        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={padding.top + plotHeight}
          stroke="rgba(148,163,184,0.4)"
        />
        <line
          x1={padding.left}
          y1={padding.top + plotHeight}
          x2={width - padding.right}
          y2={padding.top + plotHeight}
          stroke="rgba(148,163,184,0.4)"
        />

        {/* Measured zeros */}
        {showData &&
          measured.map((value, i) => {
            const u = (i + 0.5) * (MAX_U / BINS);
            return (
              <circle
                key={i}
                cx={toX(u)}
                cy={toY(Math.min(value, maxY))}
                r="2.2"
                fill="#fbbf24"
                opacity="0.9"
              />
            );
          })}

        {/* The GUE / Montgomery curve */}
        <path d={curve} fill="none" stroke="#22d3ee" strokeWidth="2.2" />

        {[0, 1, 2, 3].map((u) => (
          <text key={u} x={toX(u)} y={height - 10} fontSize="10" fill="rgba(148,163,184,0.85)" textAnchor="middle">
            {u}
          </text>
        ))}
        {[0, 0.5, 1, 1.5].map((y) => (
          <text key={y} x={padding.left - 6} y={toY(y) + 3} fontSize="10" fill="rgba(148,163,184,0.85)" textAnchor="end">
            {y}
          </text>
        ))}
      </svg>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <ToggleButton pressed={showData} onPressedChange={() => setShowData((s) => !s)}>
          {showData ? 'Hide' : 'Show'} measured zeros
        </ToggleButton>
        <span className="flex items-center gap-1.5 text-foreground/80">
          <span className="w-4 border-t-2 border-cyan-400" /> 1 − (sin πu / πu)²
        </span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <span className="w-4 border-t border-dashed border-slate-400" /> independent points
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        The dashed line at 1 is what you would see if the zeros were scattered
        independently: no distance is preferred over any other. The curve is what
        Montgomery computed, and the amber points are the zeros between heights
        9,000 and 11,000, measured here. Both go to zero at the origin — two
        zeros essentially never sit on top of each other — and both overshoot and
        settle back toward 1. That oscillation is the fingerprint Dyson
        recognised.
      </p>
    </div>
  );
}
