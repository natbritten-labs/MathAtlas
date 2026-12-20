'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { HORIZON, etaAtProperTime, etaAtRadius, infallAt, properFallTime } from '@/lib/black-holes/schwarzschild';
import { M_SUN, formatDuration, timeUnit } from '@/lib/black-holes/units';
import { KNOWN_BLACK_HOLES } from '@/lib/black-holes/data/catalogue';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, drawHole, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A probe falls from rest at r = R. Its own clock (proper time τ) and a clock far away
 * (Schwarzschild time t) are computed from the exact cycloid solution. τ reaches the horizon, and
 * then r = 0, in finite time; t runs off to infinity at r = 2M.
 */

const MASSES = [
  { value: 'stellar', label: '10 M☉', mass: 10 },
  { value: 'sgr', label: 'Sagittarius A*', mass: KNOWN_BLACK_HOLES.find((b) => b.id === 'sgr-a')!.mass },
  { value: 'm87', label: 'M87*', mass: KNOWN_BLACK_HOLES.find((b) => b.id === 'm87')!.mass },
] as const;

/** Seconds of animation for the whole fall. */
const PLAY_SECONDS = 7;

export function TwoClocksDemo() {
  const [R, setR] = useState(10);
  const [massId, setMassId] = useState<(typeof MASSES)[number]['value']>('sgr');
  const [running, setRunning] = useState(false);
  const tau = useRef(0);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const total = properFallTime(R);
  const unit = timeUnit(MASSES.find((m) => m.value === massId)!.mass * M_SUN);

  useSimLoop(
    (dt) => {
      tau.current = Math.min(total, tau.current + (dt * total) / PLAY_SECONDS);
      if (tau.current >= total) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const eta = etaAtProperTime(R, tau.current);
  const now = infallAt(R, eta);
  const tauHorizon = infallAt(R, etaAtRadius(R, HORIZON)).tau;
  const inside = now.r <= HORIZON;

  const ref = useCanvas(
    (ctx, width, height) => {
      const narrow = width < 520;
      const picW = narrow ? 0 : Math.min(220, width * 0.3);
      // Left: the fall, drawn to scale along a line.
      if (picW > 0) {
        const cx = picW / 2;
        const scale = (height - 40) / (R + 1);
        const cy = height - 20 - scale * 1;
        drawHole(ctx, cx, cy, HORIZON * scale);
        line(ctx, cx, cy - R * scale, cx, cy, INK.grid, 1, [2, 4]);
        disc(ctx, cx, cy - now.r * scale, 6, inside ? INK.data : INK.gr);
        label(ctx, `r = ${fmt(now.r, 2)} M`, cx + 10, cy - now.r * scale, INK.text);
        if (now.r < R - 1) label(ctx, 'start', cx + 10, cy - R * scale, INK.dim);
      }
      // Right: r against each clock.
      const tMax = 3.2 * total;
      const plot = makePlot(width, height, [0, tMax], [0, R], { left: picW + 52, right: 16, top: 14, bottom: 40 });
      const step = tMax > 400 ? 200 : tMax > 150 ? 50 : tMax > 60 ? 20 : 10;
      const xt: number[] = [];
      for (let v = 0; v <= tMax; v += step) xt.push(v);
      const yt = R > 20 ? [0, 2, 10, 20, 30, 40] : [0, 2, 4, 6, 8, 10, 15, 20];
      drawAxes(ctx, plot, xt, yt.filter((y) => y <= R), { xLabel: 'time, in units of M', yLabel: picW > 0 ? undefined : 'r (M)' });
      if (picW > 0) label(ctx, 'r (M)', plot.left - 8, plot.top + plot.height + 20, INK.dim, 'right');
      drawCurve(ctx, plot, [[0, HORIZON], [tMax, HORIZON]], INK.horizonEdge, 1.2, [4, 4]);
      label(ctx, 'horizon', plot.left + 6, plot.y(HORIZON) - 9, INK.dim);
      const own: [number, number][] = [];
      const far: [number, number][] = [];
      for (let i = 0; i <= 400; i++) {
        const e = (Math.PI * i) / 400;
        const p = infallAt(R, e);
        own.push([p.tau, p.r]);
        if (p.r > HORIZON * (1 + 1e-9) && Number.isFinite(p.t)) far.push([p.t, p.r]);
      }
      drawCurve(ctx, plot, own, INK.gr, 2.2);
      drawCurve(ctx, plot, far, INK.newton, 2.2);
      disc(ctx, plot.x(now.tau), plot.y(now.r), 5, INK.gr);
      if (!inside && now.t <= tMax) disc(ctx, plot.x(now.t), plot.y(now.r), 5, INK.newton);
      label(ctx, 'probe’s own clock τ', plot.x(total * 0.55), plot.y(R * 0.82), INK.gr);
      label(ctx, 'clock far away t', plot.x(tMax * 0.62), plot.y(HORIZON) - 22, INK.newton);
    },
    [R, tick, massId],
  );

  const reset = () => {
    tau.current = 0;
    setRunning(false);
    redraw();
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`A probe falling from ${fmt(R, 0)} M is at r = ${fmt(now.r, 2)} M after ${fmt(now.tau, 1)} M of its own time`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => (tau.current >= total ? (reset(), setRunning(true)) : setRunning(!running))} onReset={reset} />
        <LabeledSlider label="Proper time τ" value={tau.current} displayValue={`${fmt(tau.current, 1)} M`} min={0} max={total} step={total / 500} onValueChange={(v) => { tau.current = v; setRunning(false); redraw(); }} />
        <LabeledSlider label="Dropped from rest at R" value={R} displayValue={`${fmt(R, 0)} M`} min={4} max={40} step={1} onValueChange={(v) => { setR(v); tau.current = 0; setRunning(false); }} />
        <OptionGroup aria-label="Mass of the hole" options={MASSES.map((m) => ({ value: m.value, label: m.label }))} value={massId} onValueChange={setMassId} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(now.r, 2)} M`} label="radius r" />
          <DemoStat value={formatDuration(now.tau * unit)} label="probe’s clock τ" tone="teal" />
          <DemoStat value={inside ? 'never' : formatDuration(now.t * unit)} label="clock far away t" tone="cyan" />
          <DemoStat value={formatDuration(tauHorizon * unit)} label="τ at the horizon" />
        </div>
        <DemoCallout>
          {inside ? (
            <>
              The probe crossed the horizon after {formatDuration(tauHorizon * unit)} of its own time and noticed nothing special there. It reaches r = 0 at τ = {fmt(total, 1)} M ={' '}
              {formatDuration(total * unit)}. On the far clock the crossing never happens: no value of t labels it.
            </>
          ) : now.r < 2.2 ? (
            <>
              The far clock reads {fmt(now.t, 0)} M and is racing away, while the probe’s clock ticks on steadily. Each extra metre of approach costs the far clock more and more time,
              without limit.
            </>
          ) : (
            <>
              Far from the hole the two clocks roughly agree. Watch the blue curve: it bends over and runs along the horizon line, while the teal curve goes straight through it.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>r against the probe’s proper time τ</Key>
          <Key colour={INK.newton}>r against Schwarzschild time t, the time of a clock far away</Key>
        </Legend>
        <DemoNote>
          Exact fall from rest: r = (R/2)(1 + cos η), τ = √(R³/8)(η + sin η), with t from the same parameter η. Times in seconds use GM/c³ for the chosen mass; the whole picture is the same for any
          mass once times are measured in M.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
