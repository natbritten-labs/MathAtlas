'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { boxLevel } from '@/lib/quantum-mechanics/barriers';
import { zeroWave } from '@/lib/quantum-mechanics/line';
import { HBAR, PLANCK } from '@/lib/quantum-mechanics/units';
import { phaseCss } from '@/lib/complex/portrait';
import { CanvasBox, DemoCallout, INK, Legend, PhaseKey, PlayButtons, disc, drawAxes, drawPhaseArea, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** Two levels of a box, each turning its phase at a rate set by its energy, and their sum. */

const W = 1;
const N = 400;
const x = Float64Array.from({ length: N }, (_, i) => ((i + 0.5) / N) * W);

export function BeatsDemo() {
  const palette = usePalette();
  const [low, setLow] = useState(1);
  const [high, setHigh] = useState(2);
  const [mix, setMix] = useState(0.5);
  const [running, setRunning] = useState(true);
  const t = useRef(0);
  const [tickNow, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const E1 = boxLevel(low, W);
  const E2 = boxLevel(high, W);
  const single = mix === 0 || mix === 1 || low === high;
  const beat = low === high ? Infinity : PLANCK / Math.abs(E2 - E1);
  // About three seconds to a beat, whatever the levels.
  const rate = Number.isFinite(beat) ? beat / 3 : PLANCK / E1 / 3;

  useSimLoop(
    (dt) => {
      t.current += dt * rate;
      redraw();
    },
    running,
    box,
  );

  const wave = useMemo(() => {
    const w = zeroWave(N);
    const a = Math.sqrt(1 - mix);
    const b = Math.sqrt(mix);
    const [c1, s1] = [Math.cos((-E1 * t.current) / HBAR), Math.sin((-E1 * t.current) / HBAR)];
    const [c2, s2] = [Math.cos((-E2 * t.current) / HBAR), Math.sin((-E2 * t.current) / HBAR)];
    const norm = Math.sqrt(2 / W) / (low === high ? a + b : 1);
    for (let i = 0; i < N; i++) {
      const p = a * norm * Math.sin((low * Math.PI * x[i]) / W);
      const q = b * norm * Math.sin((high * Math.PI * x[i]) / W);
      w.re[i] = p * c1 + q * c2;
      w.im[i] = p * s1 + q * s2;
    }
    return w;
    // t lives in a ref; tickNow stands for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickNow, low, high, mix]);
  const mean = x.reduce((s, v, i) => s + v * (wave.re[i] ** 2 + wave.im[i] ** 2), 0) * (W / N);

  const ref = useCanvas(
    (ctx, width, height) => {
      const dial = Math.min(44, width / 9);
      const cy = 20 + dial;
      const clocks: [string, number, number, number][] = [
        [`n = ${low}`, E1, width * 0.25, 1 - mix],
        [`n = ${high}`, E2, width * 0.75, mix],
      ];
      for (const [name, E, cx, share] of clocks) {
        const phase = (-E * t.current) / HBAR;
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, dial, 0, 2 * Math.PI);
        ctx.stroke();
        const r = dial * Math.sqrt(share);
        line(ctx, cx, cy, cx + r * Math.cos(phase), cy - r * Math.sin(phase), phaseCss(phase, palette), 3);
        disc(ctx, cx, cy, 2.5, INK.text);
        label(ctx, `${name}: ${fmt(E, 2)} eV`, cx, cy + dial + 12, INK.energy, 'center');
        label(ctx, `${fmt(PLANCK / E, 2)} fs a turn`, cx, cy + dial + 28, INK.dim, 'center');
      }
      ctx.save();
      const top = cy + dial + 40;
      ctx.translate(0, top);
      const p = makePlot(width, height - top, [0, W], [0, 5.2], { left: 20, right: 20, top: 8, bottom: 40 });
      drawAxes(ctx, p, [0, 0.25, 0.5, 0.75, 1], [], { xLabel: 'position in the box (nm)' });
      drawPhaseArea(ctx, p, x, wave, palette);
      line(ctx, p.x(mean), p.top, p.x(mean), p.top + p.height, INK.exact, 1.4, [5, 4]);
      ctx.restore();
    },
    [tickNow, low, high, mix, palette],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[400px] w-full" role="img" aria-label={`Levels ${low} and ${high} of a box turning at their own rates; the average position is ${fmt(mean, 2)} nanometres`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { t.current = 0; redraw(); }} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="First level" value={low} min={1} max={6} onValueChange={setLow} />
          <LabeledSlider label="Second level" value={high} min={1} max={6} onValueChange={setHigh} />
          <LabeledSlider label="Share of the second" value={mix} displayValue={`${fmt(mix * 100, 0)}%`} min={0} max={1} step={0.05} onValueChange={setMix} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={single ? 'never' : `${fmt(beat, 2)} fs`} label="time for the shape to repeat, h ÷ (difference of energies)" />
          <DemoStat value={low === high ? '0 eV' : `${fmt(Math.abs(E2 - E1), 2)} eV`} label="difference of the two energies" tone="emerald" />
          <DemoStat value={`${fmt(t.current, 2)} fs`} label="time" />
        </div>
        <DemoCallout>
          {single ? (
            <>One level alone: the colour turns, once every {fmt(PLANCK / (mix === 1 ? E2 : E1), 2)} fs, and the shape never moves. A state of definite energy is called stationary for that reason.</>
          ) : (high - low) % 2 === 0 ? (
            <>These two levels are both even or both odd about the middle, so the shape breathes in and out while the average position stays at the centre.</>
          ) : (
            <>The two phases turn at different rates. Where the parts are in step they add, where they are out of step they cancel, and the hump slides from side to side once every {fmt(beat, 2)} fs.</>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey>phase, on the dials and in the wave below</PhaseKey>
        </Legend>
        <DemoNote>The hands show each level’s share (the length is its square root) and phase. They turn clockwise, by the convention e<sup>−iEt/ħ</sup>. The dashed line is the average position. The box is 1 nm wide with hard walls.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
