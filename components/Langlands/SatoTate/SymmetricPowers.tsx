'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { chebyshevU } from '@/lib/langlands/satotate';
import {
  MAX_SYM,
  cmSymmetricLimit,
  symmetricPowerEigenvalues,
  symmetricPowerTrace,
} from '@/lib/langlands/sato-tate-sampling';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { CURVE_OPTIONS, POWER_COLOURS, count, fixed, hasCM, startAccumulator } from './shared';

/**
 * Symmetric powers. Panel 1: the k + 1 eigenvalues of Sym^k on the unit
 * circle, their sum, and the Chebyshev curve it traces out. Panel 2: Weyl's
 * criterion, the running averages of those sums over the primes of a curve.
 * Panel 3: for which k the symmetric power is known to be automorphic.
 */

const DIAL_HEIGHT = 300;
const WEYL_HEIGHT = 320;
const LIMIT = 100000;
const PREFILL = 1000;
const PER_FRAME = 40;
const PRIME_CHOICES = 250;
const WEYL_MARGIN = { left: 46, right: 16, top: 16, bottom: 38 };
const KS = Array.from({ length: MAX_SYM }, (_, i) => i + 1);

function dialLayout(width: number, height: number) {
  const radius = Math.min(width / 2 - 34, 96);
  return { radius, cx: width / 2, cy: 26 + radius, axisY: height - 30, axisLeft: 22, axisRight: width - 22 };
}

function chebyshevPlot(width: number, height: number, k: number) {
  return makePlot(width, height, [-1, 1], [-(k + 1.4), k + 1.4], { left: 40, right: 14, top: 16, bottom: 38 });
}

interface Rung {
  id: string;
  power: React.ReactNode;
  target: React.ReactNode;
  scope: string;
  who: string;
  proved: boolean;
  /** Which k this rung settles. */
  covers: (k: number) => boolean;
  select?: number;
}

const LADDER: Rung[] = [
  {
    id: 'k1',
    power: 'k = 1',
    target: <>GL₂</>,
    scope: 'The form itself. For an elliptic curve, this is the modularity theorem.',
    who: 'Wiles, Taylor; Breuil, Conrad, Diamond, Taylor (2001)',
    proved: true,
    covers: (k) => k === 1,
    select: 1,
  },
  {
    id: 'k2',
    power: 'k = 2',
    target: <>GL₃</>,
    scope: 'Every cusp form on GL₂, Maass forms included.',
    who: 'Gelbart and Jacquet (1978)',
    proved: true,
    covers: (k) => k === 2,
    select: 2,
  },
  {
    id: 'k3',
    power: 'k = 3',
    target: <>GL₄</>,
    scope: 'Every cusp form on GL₂, Maass forms included.',
    who: 'Kim and Shahidi (2002)',
    proved: true,
    covers: (k) => k === 3,
    select: 3,
  },
  {
    id: 'k4',
    power: 'k = 4',
    target: <>GL₅</>,
    scope: 'Every cusp form on GL₂, Maass forms included.',
    who: 'Kim (2003)',
    proved: true,
    covers: (k) => k === 4,
    select: 4,
  },
  {
    id: 'all',
    power: 'every k',
    target: (
      <>
        GL<sub>k+1</sub>
      </>
    ),
    scope: 'Holomorphic modular forms without complex multiplication, which covers every elliptic curve without CM.',
    who: 'Newton and Thorne (2021)',
    proved: true,
    covers: () => true,
  },
  {
    id: 'maass',
    power: 'k ≥ 5',
    target: (
      <>
        GL<sub>k+1</sub>
      </>
    ),
    scope: 'Maass forms.',
    who: 'Open',
    proved: false,
    covers: (k) => k >= 5,
  },
];

export function SymmetricPowers() {
  const [k, setK] = useState(4);
  const [theta, setTheta] = useState(1.1);
  const [primeIndex, setPrimeIndex] = useState<number | null>(null);
  const [curveLabel, setCurveLabel] = useState('11a');
  const [playing, setPlaying] = useState(false);
  const [tick, setTick] = useState(0);
  const [epoch, setEpoch] = useState(0);

  // epoch changes on Reset, which starts the same curve again
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const acc = useMemo(() => startAccumulator(curveLabel, LIMIT, PREFILL, { historyStride: 8 }), [curveLabel, epoch]);

  useChunkedLoop(
    (budgetMs) => {
      acc.advanceFor(budgetMs, PER_FRAME);
      setTick((t) => t + 1);
      return !acc.done;
    },
    playing,
    { budgetMs: 10, onDone: () => setPlaying(false) },
  );

  const colour = POWER_COLOURS[k - 1];
  const x = Math.cos(theta);
  const eigenvalues = useMemo(() => symmetricPowerEigenvalues(theta, k), [theta, k]);
  const traceFromSum = symmetricPowerTrace(theta, k);
  const traceFromChebyshev = chebyshevU(k, x);
  const agree = Math.abs(traceFromSum - traceFromChebyshev) < 1e-9;
  const prime = primeIndex !== null ? acc.angles[Math.min(primeIndex, acc.count - 1)] : null;

  const pickPrime = (index: number) => {
    const a = acc.angles[Math.min(index, acc.count - 1)];
    if (!a) return;
    setPrimeIndex(index);
    setTheta(a.theta);
  };
  const setFreeTheta = (value: number) => {
    setPrimeIndex(null);
    setTheta(Math.max(0, Math.min(Math.PI, value)));
  };

  // ---- Panel 1, left: eigenvalues on the unit circle ----------------------
  const dialRef = useCanvas(
    (ctx, width, height) => {
      const g = dialLayout(width, height);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.cx - g.radius - 12, g.cy);
      ctx.lineTo(g.cx + g.radius + 12, g.cy);
      ctx.moveTo(g.cx, g.cy - g.radius - 12);
      ctx.lineTo(g.cx, g.cy + g.radius + 12);
      ctx.stroke();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, g.radius, 0, 2 * Math.PI);
      ctx.stroke();

      // the angle θ of the original matrix
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      for (const sign of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(g.cx, g.cy);
        ctx.lineTo(g.cx + g.radius * Math.cos(theta), g.cy - sign * g.radius * Math.sin(theta));
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, 20, -theta, 0);
      ctx.stroke();
      label(ctx, 'θ', g.cx + 26 * Math.cos(theta / 2), g.cy - 26 * Math.sin(theta / 2), INK.truth, 'center');

      // the k + 1 eigenvalues of Sym^k
      for (const e of eigenvalues) {
        const px = g.cx + g.radius * e.re;
        const py = g.cy - g.radius * e.im;
        ctx.strokeStyle = colour;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(g.cx, g.cy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.globalAlpha = 1;
        disc(ctx, px, py, 5.5, colour);
        if (k <= 4) {
          const m = e.exponent;
          const text = m === 0 ? '1' : `e^(${m === 1 ? '' : m === -1 ? '−' : m < 0 ? `−${-m}` : m}iθ)`;
          label(ctx, text, g.cx + (g.radius + 16) * e.re, g.cy - (g.radius + 14) * e.im, INK.text, 'center');
        }
      }
      // the handle
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(g.cx + g.radius * Math.cos(theta), g.cy - g.radius * Math.sin(theta), 9, 0, 2 * Math.PI);
      ctx.stroke();

      // the sum of the eigenvalues, on its own axis
      const span = k + 1;
      const ax = (v: number) => g.axisLeft + ((v + span) / (2 * span)) * (g.axisRight - g.axisLeft);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.axisLeft, g.axisY);
      ctx.lineTo(g.axisRight, g.axisY);
      for (let t = -span; t <= span; t++) {
        ctx.moveTo(ax(t), g.axisY - 3);
        ctx.lineTo(ax(t), g.axisY + 3);
      }
      ctx.stroke();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ax(0), g.axisY);
      ctx.lineTo(ax(traceFromSum), g.axisY);
      ctx.stroke();
      disc(ctx, ax(traceFromSum), g.axisY, 5, colour);
      label(ctx, `−${span}`, g.axisLeft, g.axisY + 14, INK.dim, 'left');
      label(ctx, '0', ax(0), g.axisY + 14, INK.dim, 'center');
      label(ctx, String(span), g.axisRight, g.axisY + 14, INK.dim, 'right');
      label(ctx, `sum of the ${k + 1} points = ${fixed(traceFromSum, 3)}`, g.cx, g.axisY - 16, colour, 'center');
    },
    [theta, k, eigenvalues, colour, traceFromSum],
  );

  const dragDial = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const g = dialLayout(e.currentTarget.clientWidth, DIAL_HEIGHT);
    if (py > g.cy + g.radius + 24) return;
    setFreeTheta(Math.abs(Math.atan2(g.cy - py, px - g.cx)));
  };

  // ---- Panel 1, right: the Chebyshev curve U_k ----------------------------
  const curveRef = useCanvas(
    (ctx, width, height) => {
      const plot = chebyshevPlot(width, height, k);
      const yTicks = k <= 3 ? [-(k + 1), 0, k + 1] : [-(k + 1), -Math.round((k + 1) / 2), 0, Math.round((k + 1) / 2), k + 1];
      drawAxes(ctx, plot, [-1, -0.5, 0, 0.5, 1], yTicks, {
        xLabel: 'x = cos θ',
        yLabel: `trace of Sym^${k}`,
        fmtX: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)),
        fmtY: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)),
      });
      drawCurve(ctx, plot, [[-1, 0], [1, 0]], INK.axis, 1);
      const pts: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const v = -1 + (2 * i) / 300;
        pts.push([v, chebyshevU(k, v)]);
      }
      drawCurve(ctx, plot, pts, colour, 2);
      const px = plot.x(x);
      const py = plot.y(traceFromChebyshev);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(px, plot.top);
      ctx.lineTo(px, plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, px, py, 5.5, colour);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, 2 * Math.PI);
      ctx.stroke();
      const right = x > 0.2;
      label(ctx, `U_${k}(${fixed(x, 3)}) = ${fixed(traceFromChebyshev, 3)}`, px + (right ? -14 : 14), plot.top + 12, INK.text, right ? 'right' : 'left');
    },
    [k, x, traceFromChebyshev, colour],
  );

  const dragCurve = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = chebyshevPlot(e.currentTarget.clientWidth, DIAL_HEIGHT, k);
    setFreeTheta(Math.acos(Math.max(-1, Math.min(1, plot.xInv(px)))));
  };

  // ---- Panel 2: Weyl's criterion ------------------------------------------
  const cm = hasCM(curveLabel);
  const weylRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, 5], [-0.6, 1.3], WEYL_MARGIN);
      drawAxes(ctx, plot, [1, 2, 3, 4, 5], [-0.5, 0, 0.5, 1], {
        xLabel: 'primes up to X (logarithmic scale)',
        yLabel: 'average of the trace of Sym^k',
        fmtX: (v) => (v <= 3 ? String(10 ** v) : `10^${v}`),
        fmtY: (v) => (v < 0 ? `−${Math.abs(v)}` : String(v)),
      });
      drawCurve(ctx, plot, [[1, 0], [5, 0]], INK.truth, 1.5, [6, 4]);
      if (cm) drawCurve(ctx, plot, [[1, 1], [5, 1]], INK.truth, 1.5, [6, 4]);
      const history = acc.history;
      const line = (power: number, widthPx: number, alpha: number) => {
        const pts: [number, number][] = [];
        for (const h of history) if (h.p >= 10) pts.push([Math.log10(h.p), h.averages[power]]);
        ctx.globalAlpha = alpha;
        drawCurve(ctx, plot, pts, POWER_COLOURS[power - 1], widthPx);
        ctx.globalAlpha = 1;
      };
      for (const power of KS) if (power !== k) line(power, 1.3, 0.75);
      line(k, 3, 1);
      const last = history[history.length - 1];
      if (last) {
        disc(ctx, plot.x(Math.log10(last.p)), plot.y(last.averages[k]), 4, POWER_COLOURS[k - 1]);
        label(ctx, `${curveLabel}: ${count(last.n)} primes, up to ${count(last.p)}`, plot.left + 8, plot.top + 12, INK.galois);
      }
      label(ctx, 'limit 0', plot.left + plot.width - 6, plot.y(0) + 11, INK.truth, 'right');
      if (cm) label(ctx, 'limit 1 when 4 divides k', plot.left + plot.width - 6, plot.y(1) - 11, INK.truth, 'right');
    },
    [acc, tick, k, cm, curveLabel],
  );

  const averages = KS.map((power) => acc.symAverage(power));
  const worst = Math.max(...KS.map((power) => Math.abs(averages[power - 1] - (cm ? cmSymmetricLimit(power) : 0))));

  return (
    <DemoFrame>
      {/* Panel 1 */}
      <div className="grid sm:grid-cols-2">
        <canvas
          ref={dialRef}
          className="block w-full cursor-grab touch-none"
          style={{ height: DIAL_HEIGHT }}
          aria-label="The unit circle with the eigenvalues of the symmetric power marked on it, and below it their sum on a number line"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragDial(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) dragDial(e);
          }}
        />
        <canvas
          ref={curveRef}
          className="block w-full cursor-ew-resize touch-none border-t sm:border-l sm:border-t-0"
          style={{ height: DIAL_HEIGHT }}
          aria-label="The trace of the symmetric power as a function of the cosine of the angle: a Chebyshev polynomial, with the current angle marked"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragCurve(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) dragCurve(e);
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Symmetric power k</span>
          <OptionGroup<number>
            aria-label="Symmetric power k"
            value={k}
            onValueChange={setK}
            options={KS.map((value) => ({ value, label: String(value) }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Angle θ"
            value={Math.round((theta * 1800) / Math.PI) / 10}
            displayValue={`${((theta * 180) / Math.PI).toFixed(1)}°`}
            min={0}
            max={180}
            step={0.5}
            onValueChange={(deg) => setFreeTheta((deg * Math.PI) / 180)}
          />
          <LabeledSlider
            label={`Or take θ from a prime of ${curveLabel}`}
            value={primeIndex ?? 0}
            displayValue={prime ? `p = ${prime.p}` : 'drag to choose'}
            min={0}
            max={Math.min(PRIME_CHOICES, acc.count) - 1}
            onValueChange={pickPrime}
            tone="amber"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${k + 1} × ${k + 1}`} label={`size of the matrix Sym^${k}`} tone="violet" />
          <DemoStat
            value={fixed(traceFromSum, 6)}
            label={`its trace, by adding up the ${k + 1} eigenvalues on the circle`}
            tone={agree ? 'emerald' : 'amber'}
          />
          <DemoStat
            value={fixed(traceFromChebyshev, 6)}
            label={`U_${k}(cos θ), from the polynomial on the right`}
            tone={agree ? 'emerald' : 'cyan'}
            alarming={!agree}
          />
          <DemoStat
            value={prime ? (prime.ap < 0 ? `−${-prime.ap}` : String(prime.ap)) : '—'}
            label={prime ? `a_p at p = ${prime.p}, which fixes θ by a_p = 2√p cos θ` : 'no prime chosen: θ is free'}
            tone="amber"
          />
        </div>
      </DemoControls>

      {/* Panel 2 */}
      <canvas
        ref={weylRef}
        className="block w-full border-t"
        style={{ height: WEYL_HEIGHT }}
        aria-label="Eight curves: the running average, over the primes up to X, of the trace of each symmetric power from one to eight, plotted against X"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Curve</span>
          <OptionGroup
            aria-label="Elliptic curve"
            value={curveLabel}
            onValueChange={(v) => {
              setPlaying(false);
              setPrimeIndex(null);
              setCurveLabel(v);
            }}
            options={CURVE_OPTIONS.map((o) => ({ ...o, tone: 'amber' as const }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={acc.done} onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : acc.done ? 'All primes used' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setEpoch((e) => e + 1);
            }}
          >
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            {count(acc.count)} primes, up to {count(acc.reached)} of {count(LIMIT)}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {KS.map((power) => (
            <button
              key={power}
              type="button"
              onClick={() => setK(power)}
              aria-pressed={power === k}
              aria-label={`Symmetric power ${power}: average ${fixed(averages[power - 1], 3)}`}
              className={cn(
                'rounded-md border px-2 py-1.5 text-left transition-colors',
                power === k ? 'border-violet-400 bg-violet-500/10' : 'border-border hover:bg-muted/50',
              )}
            >
              <div className="font-mono text-sm font-bold tabular-nums" style={{ color: POWER_COLOURS[power - 1] }}>
                {fixed(averages[power - 1], 3)}
              </div>
              <div className="text-[10px] leading-tight text-muted-foreground">
                k = {power}
                {cm ? `, limit ${cmSymmetricLimit(power)}` : ''}
              </div>
            </button>
          ))}
        </div>
        <DemoCallout tone={cm ? 'amber' : 'emerald'}>
          {cm ? (
            <>
              {curveLabel} has complex multiplication. The averages for k = 4 and k = 8 head for 1, not 0, so Weyl’s
              criterion fails and the semicircle with it. The other six do tend to 0. Furthest from its limit just now:{' '}
              <span className="font-mono">{fixed(worst, 3)}</span>.
            </>
          ) : (
            <>
              For {curveLabel} all eight averages are within <span className="font-mono">{fixed(worst, 3)}</span> of 0
              after {count(acc.count)} primes. The Sato–Tate law is the statement that every one of them, for every k
              ≥ 1, tends to 0. The demo can only show eight of them, and only so far.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      {/* Panel 3 */}
      <div className="space-y-3 border-t p-4">
        <div className="text-sm font-medium">
          Is Sym<sup>k</sup> of a form on GL₂ an automorphic form on GL<sub>k+1</sub>?
        </div>
        <ol className="space-y-2">
          {LADDER.map((rung) => {
            const active = rung.covers(k);
            const body = (
              <>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span className="font-mono text-sm font-bold">
                    {rung.power} → {rung.target}
                  </span>
                  <span className={cn('text-xs font-medium', rung.proved ? 'text-emerald-400' : 'text-slate-400')}>
                    {rung.proved ? `Theorem: ${rung.who}` : rung.who}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">{rung.scope}</div>
              </>
            );
            const className = cn(
              'block w-full rounded-lg border px-3 py-2 text-left transition-colors',
              rung.proved ? 'border-emerald-500/40' : 'border-dashed border-slate-500/70',
              active && (rung.proved ? 'bg-emerald-500/10' : 'bg-slate-500/15'),
              !active && 'opacity-60',
            );
            return (
              <li key={rung.id}>
                {rung.select ? (
                  <button type="button" className={className} onClick={() => setK(rung.select!)}>
                    {body}
                  </button>
                ) : (
                  <div className={className}>{body}</div>
                )}
              </li>
            );
          })}
        </ol>
        <DemoNote>
          Top: a matrix in SU(2) with eigenvalues e<sup>iθ</sup> and e<sup>−iθ</sup> (dashed) and the k + 1 eigenvalues
          of its k-th symmetric power (coloured dots). Their sum is real, and as a function of cos θ it is the
          polynomial on the right. Drag either picture. Middle: the same sum at θ = θ<sub>p</sub>, averaged over the
          primes of the curve, one line for each k; a<sub>p</sub> is counted from the curve for every prime. Bottom:
          the rungs that apply to the chosen k are lit. Emerald is proved; the dashed rung is open.
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
