'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  edgeCount,
  edgeEndpoints,
  largestMonochromaticClique,
  makeSeededRandom,
  randomColouring,
  type Colouring,
} from '@/lib/ramsey/colouring';
import {
  firstMomentThreshold,
  formatFromLog2,
  log2Expected,
  RAMSEY_COLOURS,
} from './expectation';
import { ActionButton, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Erdős's argument, run as an experiment.
 *
 * Flip a coin for every edge of K_n and look for a monochromatic k-clique.
 * Repeat. The fraction of colourings that come out clean is not a slow decay —
 * it holds near one, then falls off a cliff, and the cliff sits within a factor
 * of two of the n where the expected number of bad cliques passes 1. That
 * coincidence is the whole proof: below the crossing the average is under one,
 * so at least one colouring must have none.
 */

const MIN_N = 4;
const MAX_N = 44;
const TRIALS_PER_BATCH = 200;
const SWEEP_TRIALS = 200;

interface SweepPoint {
  n: number;
  fraction: number;
}

export function RandomColouringLab() {
  const [n, setN] = useState(11);
  const [k, setK] = useState(5);
  const [seed, setSeed] = useState(20250601);
  const [tally, setTally] = useState({ runs: 0, clean: 0 });
  const [sweep, setSweep] = useState<SweepPoint[] | null>(null);
  const [sweeping, setSweeping] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cancelSweep = useRef(false);

  const threshold = useMemo(() => firstMomentThreshold(k), [k]);
  const expectedLog2 = log2Expected(n, k);

  const colouring = useMemo<Colouring>(
    () => randomColouring(n, 2, makeSeededRandom(seed)),
    [n, seed],
  );

  /** The biggest single-colour clique in the sample on screen. */
  const witness = useMemo(() => {
    const rose = largestMonochromaticClique(n, colouring, 0);
    const sky = largestMonochromaticClique(n, colouring, 1);
    const best = rose.length >= sky.length ? rose : sky;
    return { vertices: best, colour: rose.length >= sky.length ? 0 : 1 };
  }, [n, colouring]);

  const sampleIsClean = witness.vertices.length < k;

  /** Reset the tally whenever the experiment itself changes. */
  useEffect(() => {
    setTally({ runs: 0, clean: 0 });
  }, [n, k]);

  useEffect(() => {
    setSweep(null);
  }, [k]);

  /* --------------------------------------------------------------- */
  /* Drawing                                                          */
  /* --------------------------------------------------------------- */

  const positions = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
        return { x: Math.cos(angle), y: Math.sin(angle) };
      }),
    [n],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#12070c';
      ctx.fillRect(0, 0, width, height);

      const radius = Math.min(width, height) * 0.4;
      const cx = width / 2;
      const cy = height / 2;
      const at = (i: number) => ({
        x: cx + positions[i].x * radius,
        y: cy + positions[i].y * radius,
      });

      const highlighted = !sampleIsClean ? new Set(witness.vertices) : new Set<number>();
      const inWitness = (a: number, b: number) => highlighted.has(a) && highlighted.has(b);

      // Background edges first, witness edges on top.
      for (let pass = 0; pass < 2; pass++) {
        for (let e = 0; e < edgeCount(n); e++) {
          const [a, b] = edgeEndpoints(n, e);
          const isWitness = inWitness(a, b) && colouring[e] === witness.colour;
          if (isWitness !== (pass === 1)) continue;
          const pa = at(a);
          const pb = at(b);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.strokeStyle = RAMSEY_COLOURS[colouring[e]].stroke;
          ctx.lineWidth = isWitness ? 3 : n > 28 ? 0.9 : 1.4;
          ctx.globalAlpha = isWitness ? 1 : n > 28 ? 0.22 : 0.38;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      const dotRadius = n > 30 ? 4 : n > 18 ? 5.5 : 8;
      for (let i = 0; i < n; i++) {
        const p = at(i);
        ctx.beginPath();
        ctx.arc(p.x, p.y, highlighted.has(i) ? dotRadius + 2.5 : dotRadius, 0, Math.PI * 2);
        ctx.fillStyle = highlighted.has(i) ? '#fef2f2' : '#94a3b8';
        ctx.fill();
        if (highlighted.has(i)) {
          ctx.strokeStyle = RAMSEY_COLOURS[witness.colour].stroke;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [n, colouring, positions, witness, sampleIsClean]);

  /* --------------------------------------------------------------- */
  /* Trials                                                           */
  /* --------------------------------------------------------------- */

  const countClean = useCallback(
    (size: number, cliqueSize: number, trials: number, startSeed: number) => {
      const random = makeSeededRandom(startSeed);
      let clean = 0;
      for (let t = 0; t < trials; t++) {
        const sample = randomColouring(size, 2, random);
        if (
          largestMonochromaticClique(size, sample, 0).length < cliqueSize &&
          largestMonochromaticClique(size, sample, 1).length < cliqueSize
        ) {
          clean++;
        }
      }
      return clean;
    },
    [],
  );

  const runBatch = () => {
    const clean = countClean(n, k, TRIALS_PER_BATCH, seed * 31 + tally.runs + 1);
    setTally((prev) => ({
      runs: prev.runs + TRIALS_PER_BATCH,
      clean: prev.clean + clean,
    }));
  };

  /** Walk n across the whole range one value per tick, so the tab stays alive. */
  const runSweep = () => {
    cancelSweep.current = false;
    setSweeping(true);
    setSweep([]);
    let current = k;
    const step = () => {
      if (cancelSweep.current) return;
      if (current > MAX_N) {
        setSweeping(false);
        return;
      }
      const clean = countClean(current, k, SWEEP_TRIALS, 777 + current * 1013 + k);
      const point = { n: current, fraction: clean / SWEEP_TRIALS };
      setSweep((prev) => [...(prev ?? []), point]);
      current++;
      window.setTimeout(step, 0);
    };
    window.setTimeout(step, 0);
  };

  useEffect(
    () => () => {
      cancelSweep.current = true;
    },
    [],
  );

  const observedFraction = tally.runs > 0 ? tally.clean / tally.runs : null;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <canvas ref={canvasRef} className="w-full block" style={{ height: 380 }} />

      <div className="p-4 border-t border-border space-y-4">
        {/* Sliders */}
        <div className="grid sm:grid-cols-2 gap-4">
          <LabeledSlider
            label="Vertices n"
            value={n}
            min={MIN_N}
            max={MAX_N}
            onValueChange={(v) => setN(Math.max(k, v))}
          />
          <LabeledSlider
            label="Clique size k"
            value={k}
            min={3}
            max={7}
            onValueChange={(v) => {
                const next = v;
                setK(next);
                setN((prev) => Math.max(prev, next));
              }}
          />
        </div>

        {/* Verdict on the sample on screen */}
        <div
          className={`rounded-lg p-3 ${
            sampleIsClean
              ? 'bg-emerald-50 dark:bg-emerald-900/25'
              : 'bg-primary/10'
          }`}
        >
          <p
            className={`text-sm font-medium ${
              sampleIsClean
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-module'
            }`}
          >
            <MathText>{sampleIsClean
              ? `Clean. The largest single-colour clique in this sample has ${witness.vertices.length} vertices, short of ${k}.`
              : `A monochromatic clique on ${witness.vertices.length} vertices, in ${
                  RAMSEY_COLOURS[witness.colour].name
                } — vertices ${witness.vertices.map((v) => v + 1).join(', ')}.`}</MathText>
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Coin flips are seeded, so this sample is reproducible: seed{' '}
            <span className="font-mono">{seed}</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>
            New sample
          </ActionButton>
          <ActionButton onClick={runBatch}>
            Run {TRIALS_PER_BATCH} trials
          </ActionButton>
          <ActionButton onClick={() => setTally({ runs: 0, clean: 0 })}>
            Reset tally
          </ActionButton>
          <ActionButton onClick={runSweep} disabled={sweeping}>
            {sweeping ? 'Sweeping…' : 'Sweep n'}
          </ActionButton>
        </div>

        {/* Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={observedFraction === null ? '—' : `${(observedFraction * 100).toFixed(1)}%`}
            label={`clean over ${tally.runs.toLocaleString()} trials`}
          />
          <Stat value={formatFromLog2(expectedLog2)} label="expected bad cliques" />
          <Stat value={String(threshold)} label={`largest n with expectation < 1, for k = ${k}`} />
          <Stat
            value={expectedLog2 < 0 ? 'proved' : 'silent'}
            label={
              expectedLog2 < 0
                ? `a clean colouring of K${n} must exist`
                : 'the first moment says nothing here'
            }
          />
        </div>

        {sweep && sweep.length > 0 && (
          <SweepChart points={sweep} threshold={threshold} k={k} current={n} />
        )}

        <p className="text-xs text-muted-foreground">
          Every edge is coloured by an independent coin flip — nothing is being
          designed. Push n up and the clean fraction does not taper off, it
          falls off a shelf. The shelf begins near n = {threshold}, the last size
          at which the expected number of monochromatic {k}-cliques is still
          below 1, and by roughly twice that value not one sample in{' '}
          {SWEEP_TRIALS} survives.
        </p>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-lg font-bold font-mono text-module truncate">
        <MathText>{value}</MathText>
      </div>
      <div className="text-[10px] text-muted-foreground leading-tight"><MathText>{label}</MathText></div>
    </div>
  );
}

function SweepChart({
  points,
  threshold,
  k,
  current,
}: {
  points: SweepPoint[];
  threshold: number;
  k: number;
  current: number;
}) {
  const width = 640;
  const height = 150;
  const padLeft = 34;
  const padBottom = 22;
  const padTop = 8;
  const minN = k;
  const maxN = MAX_N;
  const x = (n: number) =>
    padLeft + ((n - minN) / (maxN - minN)) * (width - padLeft - 8);
  const barWidth = Math.max(2, (width - padLeft - 8) / (maxN - minN + 1) - 2);
  const y = (fraction: number) => padTop + (1 - fraction) * (height - padTop - padBottom);

  return (
    <div className="rounded-lg bg-muted/50 p-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img"
        aria-label="Fraction of random colourings with no monochromatic clique, as n grows">
        {[0, 0.5, 1].map((tick) => (
          <g key={tick}>
            <line
              x1={padLeft}
              x2={width - 8}
              y1={y(tick)}
              y2={y(tick)}
              className="stroke-gray-300 dark:stroke-gray-700"
              strokeWidth={1}
            />
            <text
              x={padLeft - 6}
              y={y(tick) + 3}
              textAnchor="end"
              className="fill-gray-500 dark:fill-gray-400"
              fontSize={9}
            >
              {tick * 100}%
            </text>
          </g>
        ))}

        {points.map((p) => (
          <rect
            key={p.n}
            x={x(p.n) - barWidth / 2}
            y={y(p.fraction)}
            width={barWidth}
            height={Math.max(0, y(0) - y(p.fraction))}
            className={p.n === current ? 'fill-rose-500' : 'fill-sky-400 dark:fill-sky-500'}
            opacity={p.n === current ? 1 : 0.8}
          />
        ))}

        <line
          x1={x(threshold) + barWidth / 2 + 1}
          x2={x(threshold) + barWidth / 2 + 1}
          y1={padTop}
          y2={y(0)}
          className="stroke-rose-500"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
        <text
          x={Math.min(x(threshold) + barWidth / 2 + 5, width - 120)}
          y={padTop + 10}
          className="fill-rose-600 dark:fill-rose-400"
          fontSize={9}
        >
          expectation reaches 1
        </text>

        {[minN, Math.round((minN + maxN) / 2), maxN].map((tick) => (
          <text
            key={tick}
            x={x(tick)}
            y={height - 6}
            textAnchor="middle"
            className="fill-gray-500 dark:fill-gray-400"
            fontSize={9}
          >
            {tick}
          </text>
        ))}
        <text
          x={width - 8}
          y={height - 6}
          textAnchor="end"
          className="fill-gray-400 dark:fill-gray-500"
          fontSize={9}
        >
          n
        </text>
      </svg>
      <p className="text-[11px] text-muted-foreground mt-1">
        Each bar is {SWEEP_TRIALS} fresh random colourings of K<sub>n</sub>, and its
        height is the fraction with no monochromatic {k}-clique in either colour.
        The dashed line is the last n at which the expected number of such cliques
        is below 1.
      </p>
    </div>
  );
}
