'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The Nearest Neighbour Paradox
// ---------------------------------------------------------------------------
// Scatter N points uniformly in the cube [0,1]^n and look at the histogram of
// all pairwise distances. In one or two dimensions it is broad: some pairs are
// neighbours, some are far apart. Climb the dimensions and it collapses into a
// spike at √(n/6). The typical distance grows like √n while the spread around
// it stays put, so relative to the size of the cube every pair of points ends
// up the same distance apart.
// ---------------------------------------------------------------------------

const POINT_COUNT = 70;
const MAX_DIM = 200;
const BINS = 56;
const BASELINE_DIM = 2;

/** Deterministic PRNG so the picture is stable while the slider moves. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildPoints(seed: number): Float64Array {
  const rand = mulberry32(seed);
  const data = new Float64Array(POINT_COUNT * MAX_DIM);
  for (let i = 0; i < data.length; i++) data[i] = rand();
  return data;
}

interface DistanceStats {
  /** Pairwise distances divided by √n, the diameter of the cube. */
  normalized: number[];
  min: number;
  max: number;
  mean: number;
  /** Raw (un-normalised) mean distance. */
  rawMean: number;
  rawMin: number;
  rawMax: number;
}

function distanceStats(points: Float64Array, n: number): DistanceStats {
  const diameter = Math.sqrt(n);
  const normalized: number[] = [];
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;

  for (let i = 0; i < POINT_COUNT; i++) {
    const oi = i * MAX_DIM;
    for (let j = i + 1; j < POINT_COUNT; j++) {
      const oj = j * MAX_DIM;
      let acc = 0;
      for (let k = 0; k < n; k++) {
        const d = points[oi + k] - points[oj + k];
        acc += d * d;
      }
      const dist = Math.sqrt(acc) / diameter;
      normalized.push(dist);
      if (dist < min) min = dist;
      if (dist > max) max = dist;
      sum += dist;
    }
  }
  const mean = sum / normalized.length;
  return {
    normalized,
    min,
    max,
    mean,
    rawMean: mean * diameter,
    rawMin: min * diameter,
    rawMax: max * diameter,
  };
}

function histogram(values: number[]): number[] {
  const bins = new Array<number>(BINS).fill(0);
  for (const v of values) {
    const idx = Math.min(BINS - 1, Math.max(0, Math.floor(v * BINS)));
    bins[idx] += 1;
  }
  return bins;
}

const W = 560;
const H = 260;
const PAD = { l: 40, r: 16, t: 18, b: 40 };

export function NearestNeighborParadox() {
  const [n, setN] = useState(2);
  const [seed, setSeed] = useState(20261);
  const [playing, setPlaying] = useState(false);

  const points = useMemo(() => buildPoints(seed), [seed]);

  const stats = useMemo(() => distanceStats(points, n), [points, n]);
  const bins = useMemo(() => histogram(stats.normalized), [stats]);
  const baseline = useMemo(
    () => histogram(distanceStats(points, BASELINE_DIM).normalized),
    [points],
  );

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setN((prev) => (prev >= MAX_DIM ? 1 : Math.min(MAX_DIM, prev + 2)));
    }, 70);
    return () => window.clearInterval(id);
  }, [playing]);

  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const x = (v: number) => PAD.l + v * plotW;
  const binW = plotW / BINS;

  const peak = Math.max(...bins, 1);
  const basePeak = Math.max(...baseline, 1);
  const y = (count: number, scalePeak: number) =>
    PAD.t + plotH - (count / scalePeak) * plotH;

  const baselinePath = baseline
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${(x((i + 0.5) / BINS)).toFixed(2)},${y(c, basePeak).toFixed(2)}`)
    .join(' ');

  const spread = stats.mean > 0 ? (stats.max - stats.min) / stats.mean : 0;
  const farVersusNear = stats.min > 0 ? (stats.max / stats.min - 1) * 100 : 0;
  const pairCount = (POINT_COUNT * (POINT_COUNT - 1)) / 2;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          {pairCount.toLocaleString()} pairwise distances among {POINT_COUNT} random points
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-primary text-primary-foreground">
          n = {n}
        </span>
      </div>

      <div className="w-full bg-[#0a0a1a] overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          style={{ minWidth: 320 }}
          role="img"
          aria-label="Histogram of pairwise distances as a fraction of the cube diameter"
        >
          {/* frame */}
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={H - PAD.b}
            y2={H - PAD.b}
            stroke="#334155"
            strokeWidth={1}
          />

          {/* bars */}
          {bins.map((c, i) =>
            c === 0 ? null : (
              <rect
                key={i}
                x={x(i / BINS) + 0.4}
                y={y(c, peak)}
                width={Math.max(0.8, binW - 0.8)}
                height={H - PAD.b - y(c, peak)}
                fill="#8b5cf6"
                fillOpacity={0.85}
              />
            ),
          )}

          {/* the n = 2 shape, kept for comparison */}
          {n !== BASELINE_DIM && (
            <path
              d={baselinePath}
              fill="none"
              stroke="#64748b"
              strokeWidth={1.25}
              strokeDasharray="4 3"
            />
          )}

          {/* range bar: how much of the axis the distances actually occupy */}
          <line
            x1={x(stats.min)}
            x2={x(stats.max)}
            y1={PAD.t - 6}
            y2={PAD.t - 6}
            stroke="#22d3ee"
            strokeWidth={4}
            strokeLinecap="round"
          />
          <line
            x1={x(stats.mean)}
            x2={x(stats.mean)}
            y1={PAD.t - 12}
            y2={H - PAD.b}
            stroke="#f8fafc"
            strokeOpacity={0.4}
            strokeWidth={1}
          />

          {/* the limiting position, 1/√6 */}
          <line
            x1={x(1 / Math.sqrt(6))}
            x2={x(1 / Math.sqrt(6))}
            y1={PAD.t}
            y2={H - PAD.b}
            stroke="#fbbf24"
            strokeWidth={1}
            strokeDasharray="5 4"
            strokeOpacity={0.8}
          />
          <text
            x={x(1 / Math.sqrt(6)) + 5}
            y={PAD.t + 10}
            fontSize="10"
            fill="#fbbf24"
          >
            1/√6 ≈ 0.408
          </text>

          {/* x ticks */}
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
            <text
              key={t}
              x={x(t)}
              y={H - PAD.b + 14}
              textAnchor="middle"
              fontSize="9"
              fill="#64748b"
            >
              {t.toFixed(1)}
            </text>
          ))}
          <text
            x={(PAD.l + W - PAD.r) / 2}
            y={H - 6}
            textAnchor="middle"
            fontSize="9"
            fill="#64748b"
          >
            distance ÷ √n (0 = same point, 1 = opposite corners of the cube)
          </text>

          {/* legend */}
          <text x={PAD.l + 4} y={PAD.t + 10} fontSize="10" fill="#a78bfa">
            distances in dimension {n}
          </text>
          {n !== BASELINE_DIM && (
            <text x={PAD.l + 4} y={PAD.t + 24} fontSize="10" fill="#94a3b8">
              dashed: the same points in dimension 2
            </text>
          )}
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Typical distance</div>
            <div className="font-mono text-lg font-semibold text-module">
              {stats.rawMean.toFixed(3)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Closest / farthest</div>
            <div className="font-mono text-lg text-cyan-600 dark:text-cyan-400">
              {stats.rawMin.toFixed(2)} / {stats.rawMax.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Range ÷ typical</div>
            <div className="font-mono text-lg text-foreground">
              {(spread * 100).toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Farthest vs closest</div>
            <div className="font-mono text-lg text-amber-600 dark:text-amber-400">
              +{farVersusNear.toFixed(1)}%
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Dimension n = {n}
          </label>
          <RangeInput
            min={1}
            max={MAX_DIM}
            step={1}
            value={n}
            onChange={(e) => {
              setPlaying(false);
              setN(Number(e.target.value));
            }}
            className="w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={playing}
            onPressedChange={() => setPlaying((p) => !p)}
            size="default"
          >
            {playing ? 'Pause' : 'Raise the dimension'}
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setSeed((s) => s + 1);
            }}
            size="default"
          >
            Resample points
          </ActionButton>
          {[2, 10, 50, 200].map((d) => (
            <ToggleButton
              pressed={n === d}
              onPressedChange={() => {
                setPlaying(false);
                setN(d);
              }}
              key={d}
              className="font-mono"
            >
              n = {d}
            </ToggleButton>
          ))}
        </div>

        <p className="text-xs text-gray-500">
          Each coordinate contributes an independent bite to the squared distance, so the total
          is an average of n independent numbers — and averages concentrate. The mean distance
          grows like √(n/6) while the standard deviation around it stays near 0.24 no matter how
          high you climb, which is why the histogram slides right and thins to a blade. In the
          plane, the full range of distances is more than twice the typical distance itself, and
          the farthest pair of points is hundreds of times farther apart than the closest. By
          dimension 200 the range has fallen under a third of the typical distance and the
          farthest pair is barely a third farther than the closest: these points have no near
          neighbours and no far ones, only neighbours.
        </p>
      </div>
    </div>
  );
}
