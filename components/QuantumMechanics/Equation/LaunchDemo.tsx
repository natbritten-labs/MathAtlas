'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { averages, freeSpread, makeLine, makeStepper, packet } from '@/lib/quantum-mechanics/line';
import { speedOf, waveNumber } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, PhaseKey, PlayButtons, curve, drawAxes, drawCurve, drawPhaseArea, fmt, label, line, makePlot, tick, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** One electron on an empty line: how fast the packet goes and how fast it spreads. */

const A = -14;
const B = 46;
const LINE = makeLine(A, B, 1800, () => 0);
const DT = 0.1;
const STEP = makeStepper(LINE, DT);

export function LaunchDemo() {
  const palette = usePalette();
  const [energy, setEnergy] = useState(0.2);
  const [sigma, setSigma] = useState(1);
  const [ripples, setRipples] = useState(false);
  const [running, setRunning] = useState(true);
  const [tickNow, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const k = waveNumber(energy);
  const run = useRef<{ key: string; w: ReturnType<typeof packet>; t: number } | null>(null);
  const key = `${energy} ${sigma}`;
  if (run.current?.key !== key) run.current = { key, w: packet(LINE, 0, sigma, k), t: 0 };
  const s = run.current;
  const v = speedOf(k);
  // Stop before the packet meets the wall at the end of the line.
  const end = useMemo(() => {
    let t = 0;
    while (t < 400 && v * t + 3 * freeSpread(sigma, t) < B - 1 && 3 * freeSpread(sigma, t) - v * t < -A - 1) t += 0.5;
    return t;
  }, [v, sigma]);

  useSimLoop(
    (dt) => {
      const n = Math.max(1, Math.round((dt * 16) / DT));
      for (let i = 0; i < n && s.t < end; i++) {
        STEP(s.w);
        s.t += DT;
      }
      if (s.t >= end) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const a = averages(LINE, s.w);
  const peak = 1 / (Math.sqrt(2 * Math.PI) * sigma);

  const ref = useCanvas(
    (ctx, width, height) => {
      const p = makePlot(width, height, [A, B], [ripples ? -1.15 * Math.sqrt(peak) : 0, (ripples ? Math.sqrt(peak) : peak) * 1.15], { left: 16, right: 14, top: 26, bottom: 42 });
      drawAxes(ctx, p, [-10, 0, 10, 20, 30, 40], ripples ? [0] : [], { xLabel: 'position (nm)', fmtX: tick, fmtY: () => '' });
      if (ripples) {
        drawCurve(ctx, p, curve(LINE.x, (i) => s.w.im[i]), INK.im, 1.2);
        drawCurve(ctx, p, curve(LINE.x, (i) => s.w.re[i]), INK.re, 1.5);
        const env = curve(LINE.x, (i) => Math.hypot(s.w.re[i], s.w.im[i]), 3);
        drawCurve(ctx, p, env, INK.prob, 2);
      } else drawPhaseArea(ctx, p, LINE.x, s.w, palette);
      const mid = p.x(v * s.t);
      line(ctx, mid, p.top, mid, p.top + p.height, INK.exact, 1.4, [5, 4]);
      const sp = freeSpread(sigma, s.t);
      const y = p.top + 10;
      line(ctx, p.x(v * s.t - sp), y, p.x(v * s.t + sp), y, INK.exact, 1.4);
      label(ctx, `${fmt(s.t, 0)} fs`, p.left + 4, 13, INK.text);
    },
    [tickNow, key, ripples, palette],
  );

  const grown = a.dx / sigma;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`A packet at ${fmt(a.x, 1)} nanometres with a spread of ${fmt(a.dx, 2)} nanometres after ${fmt(s.t, 0)} femtoseconds`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons
          running={running}
          onToggle={() => {
            if (s.t >= end) run.current = null;
            setRunning(!running);
          }}
          onReset={() => {
            run.current = null;
            setRunning(false);
            redraw();
          }}
        >
          <ToggleButton pressed={ripples} onPressedChange={setRipples} aria-label="Show the real and imaginary parts">
            Real and imaginary parts
          </ToggleButton>
        </PlayButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Energy of motion" value={energy} displayValue={`${fmt(energy, 2)} eV`} min={0} max={0.6} step={0.01} onValueChange={(x) => { setEnergy(x); setRunning(true); }} />
          <LabeledSlider label="Starting width σ" value={sigma} displayValue={`${fmt(sigma, 1)} nm`} min={0.4} max={3} step={0.1} onValueChange={(x) => { setSigma(x); setRunning(true); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(a.x, 2)} nm`} label="average position, from the solver" />
          <DemoStat value={`${fmt(v * s.t, 2)} nm`} label="ħk/m × time, the dashed line" />
          <DemoStat value={`${fmt(a.dx, 2)} nm`} label="spread, from the solver" />
          <DemoStat value={`${fmt(freeSpread(sigma, s.t), 2)} nm`} label="spread, from the formula" />
        </div>
        <DemoCallout>
          {energy === 0 ? (
            <>With no push the packet stays put and still spreads. Its middle is at rest; the many waves it is made of are not.</>
          ) : sigma <= 0.6 ? (
            <>Squeezed this tightly at the start, the packet has already grown {fmt(grown, 1)} times wider. A narrow packet needs a wide range of momenta, and they run at different speeds.</>
          ) : sigma >= 2 ? (
            <>A wide packet holds together much longer. It is {fmt(grown, 2)} times its starting width after {fmt(s.t, 0)} fs.</>
          ) : (
            <>The middle keeps the steady speed Newton would give it, {fmt(v, 2)} nm per femtosecond, about {fmt((v / 299.79) * 100, 2)}% of the speed of light. The width grows as well, and Newton has nothing to say about that.</>
          )}
        </DemoCallout>
        <Legend>
          {ripples ? (
            <>
              <Key colour={INK.re}>real part of ψ</Key>
              <Key colour={INK.im}>imaginary part</Key>
              <Key colour={INK.prob}>size |ψ|</Key>
            </>
          ) : (
            <PhaseKey>phase of ψ; the height is |ψ|²</PhaseKey>
          )}
          <Key colour={INK.exact} dashed>predicted middle, with the predicted spread as a bar</Key>
        </Legend>
        <DemoNote>Crank–Nicolson steps of {DT} fs on 1,800 points, which keep the total chance at 1 to rounding error. The run stops before the packet reaches the ends. The bar spans one σ each way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
