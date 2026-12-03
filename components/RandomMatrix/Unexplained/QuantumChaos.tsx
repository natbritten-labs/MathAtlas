'use client';

import React, { useMemo, useState } from 'react';
import {
  wignerSurmise,
  poissonSpacing,
  densityHistogram,
  unfoldSemicircle,
} from '@/lib/random-matrix/statistics';
import { betaEnsembleSpectrum, makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * The third leg of the coincidence.
 *
 * Random matrices describe nuclei. They also describe, conjecturally, any
 * quantum system whose classical counterpart is chaotic — while systems whose
 * classical motion is regular give Poisson statistics instead. So the spacing
 * distribution acts as a detector: it tells you which kind of dynamics sits
 * underneath, without your having to solve anything.
 *
 * That is what makes the zeta result tantalising rather than merely odd. If the
 * zeros have the statistics of a chaotic quantum system, something is behaving
 * like one.
 */

type World = 'regular' | 'chaotic';

const WORLDS: Record<World, {
  title: string;
  classical: string;
  spectrum: string;
  law: string;
  colour: string;
}> = {
  regular: {
    title: 'Regular motion',
    classical:
      'A particle in a rectangular box, or any system with enough conserved quantities. Trajectories are predictable and stay on well-behaved surfaces.',
    spectrum:
      'The energy levels come from independent quantum numbers, so they fall where they like and freely coincide.',
    law: 'Poisson — no repulsion at all',
    colour: '#94a3b8',
  },
  chaotic: {
    title: 'Chaotic motion',
    classical:
      'A particle in a stadium-shaped billiard, where nearby trajectories separate exponentially and no extra conserved quantity survives.',
    spectrum:
      'The levels behave as though drawn from a random matrix of the appropriate symmetry: they repel, and near-coincidences essentially stop happening.',
    law: 'Wigner — repulsion at the exponent set by symmetry',
    colour: '#22d3ee',
  },
};

export function QuantumChaos() {
  const [world, setWorld] = useState<World>('chaotic');

  // Chaotic: real eigenvalue spacings from a beta = 1 ensemble.
  // Regular: independent levels, so gaps are exponential.
  const histogram = useMemo(() => {
    const random = makeSeededRandom(4242);
    if (world === 'chaotic') {
      const spacings: number[] = [];
      for (let i = 0; i < 25; i++) {
        spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(250, 1, random)));
      }
      return densityHistogram(spacings);
    }
    // Independent levels: sort uniform points and take gaps, normalised to
    // mean 1. This is a genuine Poisson process, not a drawn curve.
    const spacings: number[] = [];
    for (let trial = 0; trial < 25; trial++) {
      const points = Array.from({ length: 250 }, () => random() * 250).sort((a, b) => a - b);
      for (let i = 0; i + 1 < points.length; i++) spacings.push(points[i + 1] - points[i]);
    }
    return densityHistogram(spacings);
  }, [world]);

  const width = 520;
  const height = 200;
  const padding = { left: 40, right: 12, top: 12, bottom: 26 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxY = 1.15;
  const toX = (s: number) => padding.left + (s / 3) * plotWidth;
  const toY = (y: number) => padding.top + plotHeight - (Math.min(y, maxY) / maxY) * plotHeight;

  const curve = (f: (s: number) => number) =>
    Array.from({ length: 241 }, (_, i) => {
      const s = (i / 240) * 3;
      return `${i === 0 ? 'M' : 'L'} ${toX(s).toFixed(2)} ${toY(f(s)).toFixed(2)}`;
    }).join(' ');

  const info = WORLDS[world];

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex gap-2">
        {(Object.keys(WORLDS) as World[]).map((w) => (
          <ToggleButton pressed={world === w} onPressedChange={() => setWorld(w)} key={w}>
            {WORLDS[w].title}
          </ToggleButton>
        ))}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full bg-[#061016] rounded-lg">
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

        {/* Measured histogram */}
        {histogram.centres.map((s, i) => {
          if (s > 3) return null;
          const barWidth = (histogram.binWidth / 3) * plotWidth;
          const y = toY(histogram.density[i]);
          return (
            <rect
              key={i}
              x={toX(s) - barWidth / 2}
              y={y}
              width={barWidth * 0.8}
              height={toY(0) - y}
              fill={info.colour}
              opacity="0.45"
            />
          );
        })}

        {/* Both reference curves, so the contrast is always visible */}
        <path d={curve((s) => wignerSurmise(s, 1))} fill="none" stroke="#22d3ee" strokeWidth="2" />
        <path
          d={curve(poissonSpacing)}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {[0, 1, 2, 3].map((s) => (
          <text
            key={s}
            x={toX(s)}
            y={height - 8}
            fontSize="10"
            fill="rgba(148,163,184,0.85)"
            textAnchor="middle"
          >
            {s}
          </text>
        ))}
      </svg>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-lg bg-muted/50 p-3">
          <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
            Classically
          </div>
          <p className="text-xs text-foreground/80 mt-1">{info.classical}</p>
        </div>
        <div className="rounded-lg bg-muted/50 p-3">
          <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
            Quantum mechanically
          </div>
          <p className="text-xs text-foreground/80 mt-1">{info.spectrum}</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        The conjecture that chaotic systems show random matrix statistics and
        regular ones show Poisson is supported by a great deal of numerical and
        experimental evidence and is not a theorem. Its consequence for this
        module is the uncomfortable one: the zeta zeros repel, so whatever they
        are the spectrum of, it does not look integrable.
      </p>
    </div>
  );
}
