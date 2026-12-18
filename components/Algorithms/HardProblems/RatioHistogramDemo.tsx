'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { randomPoints } from '@/lib/algorithms/core/mst';
import { doubleTreeTour, heldKarp, nearestNeighbourTour, tourLength, twoOpt } from '@/lib/algorithms/core/tsp';
import { INK, seriesColour } from '../shared/palette';

const CITIES = 10;
const TARGET = 300;
const PER_FRAME = 6;
const BINS = 12;
const BIN_WIDTH = 0.05;
const METHODS = [
  { key: 'nn', label: 'Nearest neighbour' },
  { key: 'twoOpt', label: '2-opt' },
  { key: 'tree', label: 'Double tree' },
] as const;
type Key = (typeof METHODS)[number]['key'];
const COLOURS = [seriesColour(1), seriesColour(4), seriesColour(5)];

/** Solve one random instance exactly and with each heuristic; return each heuristic's ratio to the optimum. */
function trial(seed: number): Record<Key, number> {
  const pts = randomPoints(CITIES, seed, 0.05);
  const best = heldKarp(pts).length;
  const nn = nearestNeighbourTour(pts);
  return {
    nn: tourLength(pts, nn) / best,
    twoOpt: tourLength(pts, twoOpt(pts, nn).tour) / best,
    tree: tourLength(pts, doubleTreeTour(pts).tour) / best,
  };
}

/**
 * Approximation ratios measured: hundreds of random 10-city maps, each solved exactly by Held–Karp
 * and by three heuristics, a few per frame. The histogram shows how far above the optimum each
 * heuristic lands; the guarantee (2 for the double tree) is far worse than typical behaviour.
 */
export function RatioHistogramDemo() {
  const [ratios, setRatios] = useState<Record<Key, number[]>>({ nn: [], twoOpt: [], tree: [] });
  const [running, setRunning] = useState(false);
  const [base, setBase] = useState(1000);
  const ref = useRef<HTMLDivElement>(null);
  const count = ratios.nn.length;
  useLoop(ref, running, () => {
    const batch = Array.from({ length: Math.min(PER_FRAME, TARGET - count) }, (_, i) => trial(base + count + i));
    setRatios((r) => ({ nn: [...r.nn, ...batch.map((b) => b.nn)], twoOpt: [...r.twoOpt, ...batch.map((b) => b.twoOpt)], tree: [...r.tree, ...batch.map((b) => b.tree)] }));
    if (count + batch.length >= TARGET) setRunning(false);
  });

  const stats = METHODS.map(({ key }) => {
    const v = ratios[key];
    const mean = v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN;
    const worst = v.length ? Math.max(...v) : NaN;
    const optimal = v.filter((x) => x < 1 + 1e-9).length;
    const bins = new Array<number>(BINS).fill(0);
    for (const x of v) bins[Math.min(BINS - 1, Math.floor((x - 1 + 1e-12) / BIN_WIDTH))]++;
    return { key, mean, worst, optimal, bins };
  });
  const maxBin = Math.max(1, ...stats.flatMap((s) => s.bins));
  const pct = (x: number) => `${((x - 1) * 100).toFixed(1)}%`;

  let callout: string;
  if (!count) callout = `Each trial draws ${CITIES} random cities, finds the true shortest tour by Held–Karp, and measures how much longer each heuristic’s tour is. Press Run.`;
  else {
    const [nn, two, tree] = stats;
    callout = `${count} maps so far. On average nearest neighbour is ${pct(nn.mean)} too long, 2-opt ${pct(two.mean)} and the double tree ${pct(tree.mean)}; 2-opt found the exact optimum ${two.optimal} times. The worst double-tree tour was ${pct(tree.worst)} too long, well inside its proven limit of 100%.`;
  }

  return (
    <DemoFrame>
      <div ref={ref} className="p-2" style={{ background: INK.background }}>
        <PixelSvg height={240} label={`Histogram of tour length divided by optimum over ${count} random maps`}>
          {(w, h) => {
            const left = 30;
            const bottom = 30;
            const top = 8;
            const groupW = (w - left - 8) / BINS;
            const barW = groupW / (METHODS.length + 0.6);
            const Y = (c: number) => h - bottom - (c / maxBin) * (h - bottom - top);
            return (
              <g>
                <line x1={left} x2={w - 4} y1={h - bottom} y2={h - bottom} stroke={INK.axis} />
                {stats.map((s, m) =>
                  s.bins.map((c, b) =>
                    c ? <rect key={`${m}-${b}`} x={left + b * groupW + 0.3 * barW + m * barW} y={Y(c)} width={barW - 1} height={h - bottom - Y(c)} fill={COLOURS[m]} /> : null,
                  ),
                )}
                {Array.from({ length: BINS / 2 + 1 }, (_, i) => (
                  <text key={i} x={left + 2 * i * groupW} y={h - bottom + 14} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                    {i === BINS / 2 ? `${(1 + 2 * i * BIN_WIDTH).toFixed(1)}+` : (1 + 2 * i * BIN_WIDTH).toFixed(1)}
                  </text>
                ))}
                <text x={(left + w) / 2} y={h - 3} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                  tour length ÷ shortest possible
                </text>
                <text x={4} y={top + 10} fontSize={FONT.tick} fill={INK.dim}>
                  maps
                </text>
              </g>
            );
          }}
        </PixelSvg>
        <div className="flex flex-wrap gap-3 px-1 text-xs" style={{ color: INK.dim }}>
          {METHODS.map((m, i) => (
            <span key={m.key} className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: COLOURS[i] }} />
              {m.label}
            </span>
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={count >= TARGET}>
            {running ? 'Pause' : count ? 'Resume' : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setRatios({ nn: [], twoOpt: [], tree: [] });
              setBase((b) => b + TARGET);
            }}
          >
            New maps
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {stats.map((s, i) => (
            <DemoStat key={s.key} value={count ? pct(s.mean) : '–'} label={`${METHODS[i].label}: average excess`} />
          ))}
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          {count} of {TARGET} maps of {CITIES} cities. Bars count how many maps gave each ratio, in steps of {BIN_WIDTH}; the last bar collects everything from {(1 + (BINS - 1) * BIN_WIDTH).toFixed(2)} up.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
