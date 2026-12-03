'use client';

import React, { useMemo, useState } from 'react';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, SimButtons } from '@/components/LinearAlgebra/shared/ui';
import { DemoStat } from '@/components/shared/DemoControls';
import { fmt, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { iterate, l1, pointMass } from '@/lib/linear-algebra/markov';
import { STATE_INK, STATES, drawDiagram } from './weather';

/** Days shown in the chart; Play stops after the last. */
const DAYS = 40;
/** Seconds per day while playing. */
const BEAT = 0.7;

const ease = (f: number) => f * f * (3 - 2 * f);

function lerp(a: Vec, b: Vec, f: number): Vec {
  return a.map((x, i) => x + (b[i] - x) * f);
}

/**
 * The fluid view: the tanks hold today’s probabilities pₖ, and one step pours pₖ into pₖ₊₁ = Mpₖ
 * along the arrows. The chart traces the three probabilities day by day against the dashed steady state.
 */
export function PourPanel({ m, start, pi, highlight }: { m: Matrix; start: number; pi: Vec | null; highlight: number }) {
  /** Time in days: the integer part is the day, the fraction is how far through the pour. */
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);

  const path = useMemo(() => iterate(m, pointMass(3, start), DAYS), [m, start]);
  const k = Math.min(DAYS, Math.floor(t));
  const f = k >= DAYS ? 0 : t - k;
  const shown = f > 0 ? lerp(path[k], path[k + 1], ease(f)) : path[k];

  useAnimationLoop((dt) => {
    const next = t + dt / BEAT;
    if (next >= DAYS) {
      setRunning(false);
      setT(DAYS);
    } else setT(next);
  }, running);

  const diagramRef = useCanvas(
    (ctx, w, h) => {
      drawDiagram(ctx, w, h, m, shown, f > 0 ? { t: ease(f), from: path[k] } : null, null, highlight);
      label(ctx, `day ${k}${f > 0 ? ' → ' + (k + 1) : ''}`, 10, 14, INK.dim);
    },
    [m, shown, f, k, highlight, path],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, DAYS], [0, 1], { left: 44, right: 14, top: 12, bottom: 34 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'day k',
        fmtY: (v) => fmt(v, 2),
      });
      for (let i = 0; i < 3; i++) {
        if (pi) drawCurve(ctx, plot, [[0, pi[i]], [DAYS, pi[i]]], STATE_INK[i], 1, [5, 5]);
        const pts: [number, number][] = path.slice(0, k + 1).map((p, d) => [d, p[i]]);
        if (f > 0) pts.push([k + f, shown[i]]);
        drawCurve(ctx, plot, pts, STATE_INK[i], 2.25);
        const last = pts[pts.length - 1];
        ctx.fillStyle = STATE_INK[i];
        ctx.beginPath();
        ctx.arc(plot.x(last[0]), plot.y(last[1]), 3.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    },
    [path, k, f, shown, pi],
  );

  const distance = pi ? l1(path[k], pi) : NaN;

  return (
    <>
      <div className="grid gap-0 lg:grid-cols-2">
        <canvas
          ref={diagramRef}
          className="h-[380px] w-full bg-[#0a0a1a]"
          aria-label="State diagram: three tanks, sunny, cloudy and rainy, filled to today's probabilities, with arrows labelled by the probability of each change of weather."
        />
        <canvas
          ref={chartRef}
          className="h-[260px] w-full bg-[#0a0a1a] lg:h-[380px]"
          aria-label="Chart of the probability of each kind of weather against the day, with the steady state dashed."
        />
      </div>
      <div className="space-y-3 border-b border-border/50 p-4">
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && t >= DAYS) setT(0);
            setRunning(!running);
          }}
          onStep={() => setT((old) => (Math.floor(old) >= DAYS ? 0 : Math.floor(old) + 1))}
          onReset={() => {
            setRunning(false);
            setT(0);
          }}
        >
          <span className="mr-1 font-mono text-sm tabular-nums text-slate-300">
            day {k} of {DAYS}
          </span>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATES.map((s, i) => (
            <DemoStat key={s} label={`P(${s.toLowerCase()}) on day ${k}`} value={fmt(path[k][i], 3)} />
          ))}
          <DemoStat label="distance to π, |pₖ − π|₁" value={pi ? fmt(distance, 4) : '—'} />
        </div>
        <Legend>
          {STATES.map((s, i) => (
            <Key key={s} colour={STATE_INK[i]}>
              {s}
            </Key>
          ))}
          <Key colour={INK.muted} dashed>
            steady state π
          </Key>
        </Legend>
      </div>
    </>
  );
}
