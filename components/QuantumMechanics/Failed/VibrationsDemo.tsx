'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { meanEnergy } from '@/lib/quantum-mechanics/classical-atom';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { BOLTZMANN, PLANCK } from '@/lib/quantum-mechanics/units';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** A row of vibrations sharing heat, each able to hold only whole quanta of its own size. */

const COUNT = 16;
/** Frequencies in units of 1,000 THz (petahertz): 40, 80, … 640 THz. */
const F = Array.from({ length: COUNT }, (_, i) => 0.04 * (i + 1));
const Q = F.map((f) => PLANCK * f);

export function VibrationsDemo() {
  const [T, setT] = useState(3000);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const kT = BOLTZMANN * T;
  const sim = useRef<{ T: number; n: Int32Array; sum: Float64Array; count: number; rand: () => number } | null>(null);

  const restart = (kelvin: number) => {
    const s = { T: kelvin, n: new Int32Array(COUNT), sum: new Float64Array(COUNT), count: 0, rand: makeRandom(7) };
    advance(s, 400, false);
    sim.current = s;
    return s;
  };
  function advance(s: NonNullable<typeof sim.current>, sweeps: number, record = true) {
    const heat = BOLTZMANN * s.T;
    for (let k = 0; k < sweeps; k++) {
      for (let i = 0; i < COUNT; i++) {
        // Offer one quantum more or one fewer, and accept as often as heat allows.
        const up = s.rand() < 0.5;
        if (up ? s.rand() < Math.exp(-Q[i] / heat) : s.n[i] > 0) s.n[i] += up ? 1 : -1;
        if (record) s.sum[i] += s.n[i];
      }
      if (record) s.count++;
    }
  }
  if (!sim.current || sim.current.T !== T) {
    const s = restart(T);
    advance(s, 400);
  }
  const s = sim.current!;

  useSimLoop(
    () => {
      if (s.count < 200_000) advance(s, 12);
      redraw();
    },
    running,
    box,
  );

  const quantum = F.reduce((a, _, i) => a + meanEnergy(Q[i] / kT), 0);
  const top = 3.4;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, F[COUNT - 1] + 0.04], [0, top], { left: 46, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, plot, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6], [0, 1, 2, 3], { xLabel: 'frequency (THz)', yLabel: 'energy ÷ kT', fmtX: (v) => String(Math.round(v * 1000)) });
      const w = Math.max(4, plot.width / (COUNT + 1) - 6);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      for (let i = 0; i < COUNT; i++) {
        const u = Q[i] / kT;
        for (let k = 0; k < s.n[i] && k * u < top; k++) {
          const y = plot.y((k + 1) * u);
          ctx.fillStyle = INK.probSoft;
          ctx.fillRect(plot.x(F[i]) - w / 2, y + 0.75, w, Math.max(0.5, plot.y(k * u) - y - 1.5));
        }
        // The size of one quantum, whether or not it is there.
        if (u < top) line(ctx, plot.x(F[i]) - w / 2, plot.y(u), plot.x(F[i]) + w / 2, plot.y(u), INK.dim, 1.2, [3, 2]);
      }
      ctx.restore();
      line(ctx, plot.left, plot.y(1), plot.left + plot.width, plot.y(1), INK.classical, 2);
      drawCurve(ctx, plot, Array.from({ length: 160 }, (_, k) => [(k / 159) * 0.68, meanEnergy((PLANCK * (k / 159) * 0.68) / kT)]), INK.exact, 1.5, [5, 4]);
      for (let i = 0; i < COUNT; i++) disc(ctx, plot.x(F[i]), plot.y(Math.min(top, ((s.sum[i] / Math.max(1, s.count)) * Q[i]) / kT)), 4, INK.prob);
    },
    [tick, T],
  );

  const frozen = F.filter((_, i) => meanEnergy(Q[i] / kT) < 0.05).length;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`Average energy of ${COUNT} vibrations at ${T} kelvin; the fastest ${frozen} hold almost none`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { restart(T); redraw(); }} resetLabel="Start the averages again" />
        <LabeledSlider label="Temperature" value={T} displayValue={`${T.toLocaleString('en-US')} K`} min={300} max={20000} step={100} onValueChange={setT} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${COUNT} kT`} label="heat classical physics gives these vibrations" tone="orange" />
          <DemoStat value={`${fmt(quantum, 1)} kT`} label="heat they take up in whole quanta" />
          <DemoStat value={frozen} label={`of ${COUNT} almost never excited`} />
        </div>
        <DemoCallout>
          {frozen === 0 ? (
            <>At {T.toLocaleString('en-US')} K a quantum is small change even for the fastest of these, so the green dots crowd up towards the classical line. Faster vibrations, off the end of the chart, are still frozen.</>
          ) : frozen > COUNT - 3 ? (
            <>At {T.toLocaleString('en-US')} K almost every one of these is stuck at zero: one quantum costs far more than heat can offer. This is why a warm stove glows in the infrared, not the blue.</>
          ) : (
            <>A slow vibration holds many small quanta and averages about kT, as classical physics says. A fast one must take a large quantum or nothing, and at this temperature it is nearly always nothing.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.probSoft}>quanta held at this moment</Key>
          <Key colour={INK.prob} dot>running average</Key>
          <Key colour={INK.exact} dashed>Planck’s average, hf/(e<sup>hf/kT</sup> − 1)</Key>
          <Key colour={INK.classical}>classical physics: kT each</Key>
        </Legend>
        <DemoNote>
          A chance simulation: each vibration is offered one quantum more or one fewer, accepted as often as the heat of its surroundings allows. A short dashed line marks the size of one quantum. Energies
          are measured from the lowest level.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
