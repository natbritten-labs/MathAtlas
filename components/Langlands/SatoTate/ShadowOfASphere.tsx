'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { semicircleDensity } from '@/lib/langlands/satotate';
import {
  SATO_TATE_LAW,
  binCounts,
  chordLength,
  chordPoint,
  haarSamples,
  ksDistance,
  lawBinMass,
  seededRandom,
  semicircleCdf,
  traceMomentOf,
} from '@/lib/langlands/sato-tate-sampling';
import { INK, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { CURVE_OPTIONS, count, fixed, hasCM, percent, startAccumulator } from './shared';

/**
 * Where the semicircle comes from. A random matrix in SU(2) is a random point
 * a + bi + cj + dk of the unit 3-sphere; plotting (a, b) fills a disc
 * uniformly, and squashing the disc onto the a-axis leaves a pile whose height
 * is the length of the chord: a semicircle. Then the primes of a curve are
 * laid over the random matrices.
 */

type Mode = 'random' | 'primes' | 'both';

const HEIGHT = 540;
const N_MAX = 6000;
const PRIME_LIMIT = 60000;
const START = 1500;
const BINS = 25;
const BIN_WIDTH = 2 / BINS;
const HIST_MAX = 0.95;
const PER_FRAME = 12;

function layout(width: number, height: number) {
  const radius = Math.min((width - 36) / 2, 165);
  const cx = width / 2;
  const cy = 16 + radius;
  const histTop = cy + radius + 30;
  const histBottom = height - 34;
  return {
    radius,
    cx,
    cy,
    histTop,
    histBottom,
    x: (a: number) => cx + a * radius,
    y: (b: number) => cy - b * radius,
    h: (density: number) => histBottom - (Math.min(density, HIST_MAX) / HIST_MAX) * (histBottom - histTop),
  };
}

export function ShadowOfASphere() {
  const [curveLabel, setCurveLabel] = useState('11a');
  const [mode, setMode] = useState<Mode>('random');
  const [seed, setSeed] = useState(1963);
  const [n, setN] = useState(START);
  const [playing, setPlaying] = useState(false);
  const [chord, setChord] = useState(0.5);

  // random matrices: unit quaternions, of which the demo plots (a, b)
  const quats = useMemo(() => haarSamples(N_MAX, seed), [seed]);
  const randomA = useMemo(() => {
    const a = new Float64Array(N_MAX);
    for (let i = 0; i < N_MAX; i++) a[i] = quats[4 * i];
    return a;
  }, [quats]);
  // the artificial second coordinate for the primes
  const heights = useMemo(() => {
    const rng = seededRandom(seed + 1);
    return Float64Array.from({ length: N_MAX }, () => rng());
  }, [seed]);

  const acc = useMemo(() => startAccumulator(curveLabel, PRIME_LIMIT, START), [curveLabel]);
  const shown = Math.min(n, acc.count);
  const waiting = acc.count < n && !acc.done;

  const [tick, setTick] = useState(0);

  useChunkedLoop(
    (budgetMs) => {
      if (acc.count < n && !acc.done) {
        // a newly chosen curve catches up with the number of matrices on show
        acc.advanceFor(budgetMs, n - acc.count);
        setTick((t) => t + 1);
        return true;
      }
      if (!playing) return false;
      const cap = acc.done ? Math.min(N_MAX, acc.count) : N_MAX;
      const target = Math.min(cap, n + PER_FRAME);
      acc.advanceFor(budgetMs, Math.max(0, target - acc.count));
      const next = Math.max(n, Math.min(target, acc.count));
      setN(next);
      setTick((t) => t + 1);
      return next < cap;
    },
    playing || waiting,
    { budgetMs: 10, onDone: () => setPlaying(false) },
  );

  const primeX = useMemo(
    () => Float64Array.from({ length: shown }, (_, i) => acc.angles[i].x),
    // tick stands in for the accumulator's contents
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [acc, shown, tick],
  );

  const showRandom = mode !== 'primes';
  const showPrimes = mode !== 'random';

  const bin = Math.min(BINS - 1, Math.max(0, Math.floor((chord + 1) / BIN_WIDTH)));
  const binLo = -1 + bin * BIN_WIDTH;
  const binHi = bin === BINS - 1 ? 1 : binLo + BIN_WIDTH;
  const binMid = (binLo + binHi) / 2;

  const summary = useMemo(() => {
    const randomCounts = binCounts(randomA, n, -1, 1, BINS);
    const primeCounts = binCounts(primeX, shown, -1, 1, BINS);
    return {
      randomCounts,
      primeCounts,
      random: {
        n,
        moments: [2, 4, 6].map((k) => traceMomentOf(randomA, n, k)),
        ks: ksDistance(randomA, n, semicircleCdf),
      },
      primes: {
        n: shown,
        moments: [2, 4, 6].map((k) => traceMomentOf(primeX, shown, k)),
        ks: ksDistance(primeX, shown, semicircleCdf),
      },
    };
  }, [randomA, primeX, n, shown]);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const g = layout(width, height);

      // the strip above the chosen bin, in the disc
      ctx.save();
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, g.radius, 0, 2 * Math.PI);
      ctx.clip();
      ctx.fillStyle = 'rgba(30, 27, 75, 0.45)';
      ctx.fillRect(g.cx - g.radius, g.cy - g.radius, 2 * g.radius, 2 * g.radius);
      ctx.fillStyle = INK.accentSoft;
      ctx.fillRect(g.x(binLo), g.cy - g.radius, g.x(binHi) - g.x(binLo), 2 * g.radius);
      ctx.restore();

      // axes of the disc
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.cx - g.radius, g.cy);
      ctx.lineTo(g.cx + g.radius, g.cy);
      ctx.moveTo(g.cx, g.cy - g.radius);
      ctx.lineTo(g.cx, g.cy + g.radius);
      ctx.stroke();

      // the points
      const size = width < 480 ? 1.6 : 2;
      if (showRandom) {
        ctx.fillStyle = INK.automorphic;
        ctx.globalAlpha = showPrimes ? 0.6 : 0.8;
        for (let i = 0; i < n; i++) {
          ctx.fillRect(g.x(quats[4 * i]) - size / 2, g.y(quats[4 * i + 1]) - size / 2, size, size);
        }
      }
      if (showPrimes) {
        ctx.fillStyle = INK.galois;
        ctx.globalAlpha = showRandom ? 0.7 : 0.85;
        for (let i = 0; i < shown; i++) {
          const x = primeX[i];
          ctx.fillRect(g.x(x) - size / 2, g.y(chordPoint(x, heights[i])) - size / 2, size, size);
        }
      }
      ctx.globalAlpha = 1;

      // the circle and the chord
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, g.radius, 0, 2 * Math.PI);
      ctx.stroke();
      const half = chordLength(binMid) / 2;
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(g.x(binMid), g.y(half));
      ctx.lineTo(g.x(binMid), g.y(-half));
      ctx.stroke();
      const right = binMid > 0.35;
      label(
        ctx,
        `chord 2√(1 − a²) = ${fixed(2 * half, 2)}`,
        g.x(binMid) + (right ? -8 : 8),
        g.cy - g.radius + 12,
        INK.accent,
        right ? 'right' : 'left',
      );
      label(ctx, 'a = −1', g.cx - g.radius, g.cy + g.radius + 12, INK.dim, 'left');
      label(ctx, 'a = 1', g.cx + g.radius, g.cy + g.radius + 12, INK.dim, 'right');
      label(
        ctx,
        showPrimes && !showRandom ? '↓ squash the disc flat (heights are artificial)' : '↓ squash the disc flat',
        g.cx,
        g.cy + g.radius + 12,
        INK.dim,
        'center',
      );

      // the histogram below, on the same horizontal scale
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.cx - g.radius, g.histBottom);
      ctx.lineTo(g.cx + g.radius, g.histBottom);
      ctx.stroke();
      ctx.fillStyle = INK.accentSoft;
      ctx.fillRect(g.x(binLo), g.histTop, g.x(binHi) - g.x(binLo), g.histBottom - g.histTop);

      const steps = (counts: number[], total: number, colour: string, fill: string | null) => {
        if (total === 0) return;
        ctx.beginPath();
        ctx.moveTo(g.x(-1), g.histBottom);
        counts.forEach((c, b) => {
          const top = g.h(c / (total * BIN_WIDTH));
          ctx.lineTo(g.x(-1 + b * BIN_WIDTH), top);
          ctx.lineTo(g.x(-1 + (b + 1) * BIN_WIDTH), top);
        });
        ctx.lineTo(g.x(1), g.histBottom);
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.strokeStyle = colour;
        ctx.lineWidth = fill ? 1.2 : 2;
        ctx.stroke();
      };
      if (showRandom) steps(summary.randomCounts, n, INK.automorphic, INK.automorphicSoft);
      if (showPrimes) steps(summary.primeCounts, shown, INK.galois, showRandom ? null : INK.galoisSoft);

      // the semicircle: chord length, rescaled to area 1
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const a = -1 + (2 * i) / 160;
        const py = g.h(semicircleDensity(a));
        if (i === 0) ctx.moveTo(g.x(a), py);
        else ctx.lineTo(g.x(a), py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      for (const t of [-1, -0.5, 0, 0.5, 1]) {
        label(ctx, t < 0 ? `−${Math.abs(t)}` : String(t), g.x(t), g.histBottom + 12, INK.dim, 'center');
      }
      label(
        ctx,
        showPrimes && !showRandom ? 'x_p = a_p / 2√p' : showPrimes ? 'a = ½ trace,  and  x_p = a_p / 2√p' : 'a = ½ trace of the matrix',
        g.cx,
        g.histBottom + 27,
        INK.text,
        'center',
      );
    },
    [quats, heights, primeX, n, shown, mode, bin, summary],
  );

  const moveChord = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const g = layout(e.currentTarget.clientWidth, HEIGHT);
    setChord(Math.max(-0.999, Math.min(0.999, (px - g.cx) / g.radius)));
  };

  const predicted = lawBinMass(SATO_TATE_LAW, 'x', binLo, binHi);
  const randomShare = n ? summary.randomCounts[bin] / n : 0;
  const primeShare = shown ? summary.primeCounts[bin] / shown : 0;
  const cm = hasCM(curveLabel);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize touch-none"
        style={{ height: HEIGHT }}
        aria-label="Above, a disc filled with points: the first two coordinates of random matrices in SU(2), or the primes of an elliptic curve. Below, a histogram of their horizontal positions, which follows a semicircle"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          moveChord(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'mouse') moveChord(e);
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Show</span>
          <OptionGroup<Mode>
            aria-label="What to plot"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: 'random', label: 'Random matrices', tone: 'cyan' },
              { value: 'primes', label: 'Primes of the curve', tone: 'amber' },
              { value: 'both', label: 'Both', tone: 'emerald' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Curve</span>
          <OptionGroup
            aria-label="Elliptic curve"
            value={curveLabel}
            onValueChange={(v) => {
              setCurveLabel(v);
              if (mode === 'random') setMode('both');
            }}
            options={CURVE_OPTIONS.map((o) => ({ ...o, tone: 'amber' as const }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && n >= N_MAX) setN(100);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : n >= N_MAX ? 'Play again' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setN(100);
            }}
          >
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => setSeed((s) => s + 2)}
            title="Draw a fresh set of random matrices (and fresh artificial heights for the primes)"
          >
            New random matrices
          </ActionButton>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
            <thead className="font-sans text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-1.5 text-left font-medium">Sample</th>
                <th className="px-3 py-1.5 font-medium">size</th>
                <th className="px-3 py-1.5 font-medium">in the strip</th>
                <th className="px-3 py-1.5 font-medium">
                  average of trace<sup>2</sup>
                </th>
                <th className="px-3 py-1.5 font-medium">
                  trace<sup>4</sup>
                </th>
                <th className="px-3 py-1.5 font-medium">
                  trace<sup>6</sup>
                </th>
                <th className="px-3 py-1.5 font-medium">distance to semicircle</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="px-3 py-1 text-left font-sans font-bold text-sky-400">Random matrices in SU(2)</td>
                <td className="px-3 py-1">{count(summary.random.n)}</td>
                <td className="px-3 py-1">{percent(randomShare, 2)}</td>
                {summary.random.moments.map((m, i) => (
                  <td key={i} className="px-3 py-1">
                    {fixed(m, 3)}
                  </td>
                ))}
                <td className="px-3 py-1">{fixed(summary.random.ks, 4)}</td>
              </tr>
              <tr className="border-b">
                <td className="px-3 py-1 text-left font-sans font-bold text-amber-400">
                  Primes of {curveLabel}
                  {acc.count > 0 && shown > 0 && (
                    <span className="font-normal text-muted-foreground"> to p = {count(acc.angles[shown - 1].p)}</span>
                  )}
                </td>
                <td className="px-3 py-1">{count(summary.primes.n)}</td>
                <td className="px-3 py-1">{percent(primeShare, 2)}</td>
                {summary.primes.moments.map((m, i) => (
                  <td key={i} className="px-3 py-1">
                    {fixed(m, 3)}
                  </td>
                ))}
                <td className="px-3 py-1">{fixed(summary.primes.ks, 4)}</td>
              </tr>
              <tr className="text-slate-300">
                <td className="px-3 py-1 text-left font-sans">Exact, for SU(2)</td>
                <td className="px-3 py-1">∞</td>
                <td className="px-3 py-1">{percent(predicted, 2)}</td>
                {[2, 4, 6].map((k) => (
                  <td key={k} className="px-3 py-1">
                    {SATO_TATE_LAW.moment(k)}
                  </td>
                ))}
                <td className="px-3 py-1">0</td>
              </tr>
            </tbody>
          </table>
        </div>

        <DemoCallout tone={cm && showPrimes ? 'amber' : showPrimes ? 'emerald' : 'cyan'}>
          {!showPrimes ? (
            <>
              The points are spread evenly over the disc, so the number above each stretch of the axis is proportional
              to the length of the chord there. At a = {fixed(binMid, 2)} the chord has length{' '}
              <span className="font-mono">{fixed(chordLength(binMid), 3)}</span>, and the violet strip holds{' '}
              <span className="font-mono">{percent(randomShare, 2)}</span> of the matrices against an exact{' '}
              <span className="font-mono">{percent(predicted, 2)}</span>. Chord length against position is a semicircle.
            </>
          ) : cm ? (
            <>
              {curveLabel} has complex multiplication, and its primes do not look like random matrices of SU(2): half of
              them sit on the line a = 0 and the rest crowd the rim. Its matrices live in a smaller group. Pick a curve
              without CM to see the agreement.
            </>
          ) : (
            <>
              {count(shown)} primes of {curveLabel} against {count(n)} random matrices: the violet strip holds{' '}
              <span className="font-mono">{percent(primeShare, 2)}</span> of the primes and{' '}
              <span className="font-mono">{percent(randomShare, 2)}</span> of the matrices, and the moments in the table
              agree to within the scatter you would expect from samples this size. Each prime behaves like a matrix
              drawn at random.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Sky: random matrices [[a + bi, c + di], [−c + di, a − bi]] with a² + b² + c² + d² = 1, drawn uniformly from the
          3-sphere by a seeded generator; each is plotted at (a, b), and its trace is 2a. Amber: the primes of the
          curve, with x<sub>p</sub> = a<sub>p</sub>/2√p counted from the curve. A prime has only that one coordinate,
          so its height in the disc is artificial, chosen at random along the chord; only the histogram below is data.
          Dashed white: the semicircle (2/π)√(1 − a²). Drag across the picture to move the violet strip.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
