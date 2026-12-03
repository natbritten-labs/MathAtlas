'use client';

import React, { useState } from 'react';
import {
  analyzePolygon,
  totientFactorizationString,
  type PolygonAnalysis,
} from '@/lib/galois/construction';
import { MathText } from '@/components/shared/MathText';

const POLYGON_RANGE = Array.from({ length: 18 }, (_, i) => i + 3); // 3..20

function PolygonSVG({
  n,
  constructible,
  isGauss,
  size = 80,
}: {
  n: number;
  constructible: boolean;
  isGauss: boolean;
  size?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 6;

  const points: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    points.push({
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    });
  }

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Border glow for Gauss */}
      {isGauss && (
        <circle
          cx={cx}
          cy={cy}
          r={r + 3}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="text-purple-400 dark:text-purple-500"
          strokeDasharray="4 2"
        />
      )}
      {/* Polygon */}
      <path
        d={pathD}
        fill="none"
        stroke="currentColor"
        strokeWidth={constructible ? 2 : 1.5}
        strokeDasharray={constructible ? 'none' : '4 3'}
        className={constructible ? 'text-module' : 'text-muted-foreground'}
      />
      {/* Vertices */}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={2}
          fill="currentColor"
          className={constructible ? 'text-module' : 'text-muted-foreground'}
        />
      ))}
    </svg>
  );
}

export function ConstructiblePolygonDemo() {
  const [selected, setSelected] = useState<number>(17);

  const analyses: PolygonAnalysis[] = POLYGON_RANGE.map((n) => analyzePolygon(n));
  const selectedAnalysis = analyzePolygon(selected);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-module mb-1">
          Constructible Polygon Gallery
        </h3>
        <p className="text-xs text-muted-foreground">
          Regular n-gons for n = 3 to 20. Solid purple = constructible, dashed gray = not constructible.
        </p>
      </div>

      {/* Grid of polygons */}
      <div className="p-4">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {analyses.map((a) => {
            const isGauss = a.n === 17;
            return (
              <button
                key={a.n}
                onClick={() => setSelected(a.n)}
                className={`relative flex flex-col items-center p-2 rounded-xl border-2 transition-all ${
                  selected === a.n
                    ? 'border-purple-500 dark:border-purple-400 bg-primary/10'
                    : a.constructible
                      ? 'border-green-200 dark:border-green-800 hover:border-purple-300 dark:hover:border-purple-600 bg-green-50/50 dark:bg-green-900/10'
                      : 'border-red-200 dark:border-red-800 hover:border-purple-300 dark:hover:border-purple-600 bg-red-50/50 dark:bg-red-900/10'
                }`}
              >
                {isGauss && (
                  <div className="absolute -top-2 -right-2 px-1.5 py-0.5 text-[9px] font-bold rounded bg-primary text-primary-foreground">
                    Gauss
                  </div>
                )}
                <PolygonSVG
                  n={a.n}
                  constructible={a.constructible}
                  isGauss={isGauss}
                  size={64}
                />
                <div className="mt-1 text-xs font-semibold text-foreground/80">
                  n = {a.n}
                </div>
                <div
                  className={`text-[10px] font-medium ${
                    a.constructible
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-red-500 dark:text-red-400'
                  }`}
                >
                  {a.constructible ? 'Yes' : 'No'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Detail panel for selected polygon */}
      <div className="p-4 border-t border-border">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <PolygonSVG
              n={selected}
              constructible={selectedAnalysis.constructible}
              isGauss={selected === 17}
              size={100}
            />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-foreground">
                Regular {selected}-gon
              </span>
              <span
                className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                  selectedAnalysis.constructible
                    ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300'
                    : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                }`}
              >
                {selectedAnalysis.constructible ? 'Constructible' : 'Not Constructible'}
              </span>
            </div>

            {selected === 17 && (
              <div className="px-3 py-2 rounded-lg bg-primary/10 border border-primary/30 text-xs text-module">
                Gauss proved in 1796 (at age 19) that the regular 17-gon is constructible.
                This was the first new constructible polygon discovered in over 2000 years.
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="px-3 py-2 rounded-lg bg-muted/50">
                <div className="text-muted-foreground mb-0.5">Euler totient</div>
                <div className="font-mono font-semibold text-foreground">
                  φ({selected}) = {selectedAnalysis.totient}
                </div>
              </div>
              <div className="px-3 py-2 rounded-lg bg-muted/50">
                <div className="text-muted-foreground mb-0.5">Factorization</div>
                <div className="font-mono font-semibold text-foreground">
                  <MathText>{totientFactorizationString(selected)}</MathText>
                </div>
              </div>
              <div className="px-3 py-2 rounded-lg bg-muted/50">
                <div className="text-muted-foreground mb-0.5">φ(n) is power of 2?</div>
                <div
                  className={`font-semibold ${
                    selectedAnalysis.totientIsPowerOf2
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-red-500 dark:text-red-400'
                  }`}
                >
                  {selectedAnalysis.totientIsPowerOf2 ? 'Yes' : 'No'}
                </div>
              </div>
              <div className="px-3 py-2 rounded-lg bg-muted/50">
                <div className="text-muted-foreground mb-0.5">Decomposition of n</div>
                <div className="font-mono font-semibold text-foreground">
                  <MathText>{selectedAnalysis.powerOf2Part > 1 ? `2^${Math.log2(selectedAnalysis.powerOf2Part)}` : '1'}</MathText>
                  {selectedAnalysis.fermatPrimesUsed.length > 0
                    ? ` · ${selectedAnalysis.fermatPrimesUsed.join(' · ')}`
                    : ''}
                  {!selectedAnalysis.constructible && selectedAnalysis.fermatPrimesUsed.length === 0 && selectedAnalysis.powerOf2Part === 1
                    ? String(selected)
                    : ''}
                </div>
              </div>
            </div>

            {selectedAnalysis.fermatPrimesUsed.length > 0 && (
              <div className="text-xs text-muted-foreground">
                Fermat primes used:{' '}
                <MathText>{selectedAnalysis.fermatPrimesUsed.map((p) => `${p} = 2^{2${'⁰¹²³⁴'[Math.round(Math.log2(Math.log2(p - 1)))]}} + 1`).join(', ')}</MathText>
              </div>
            )}

            {!selectedAnalysis.constructible && (
              <div className="text-xs text-muted-foreground">
                φ({selected}) = {selectedAnalysis.totient} is not a power of 2, so the regular {selected}-gon
                cannot be constructed with ruler and compass alone.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
