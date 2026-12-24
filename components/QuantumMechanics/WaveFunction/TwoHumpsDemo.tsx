'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { normalise, zeroWave } from '@/lib/quantum-mechanics/line';
import { freePacket } from '@/lib/quantum-mechanics/pairs';
import { CanvasBox, INK, Key, Legend, PhaseKey, PlayButtons, curve, drawAxes, drawCurve, drawPhaseArea, fmt, label, makePlot, percent, tick, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** One electron whose wave has two humps, with a phase between them that a look now cannot show. */

const N = 900;
const HALF = 12;
const SIGMA = 0.7;
const A = 3;
const T_END = 60;
const x = Float64Array.from({ length: N }, (_, i) => -HALF + ((i + 0.5) * 2 * HALF) / N);
const h = (2 * HALF) / N;

function stateAt(t: number, phase: number) {
  const w = zeroWave(N);
  const c = Math.cos(phase);
  const s = Math.sin(phase);
  for (let i = 0; i < N; i++) {
    const [a, b] = freePacket(x[i], t, -A, SIGMA, 0);
    const [p, q] = freePacket(x[i], t, A, SIGMA, 0);
    w.re[i] = a + c * p - s * q;
    w.im[i] = b + s * p + c * q;
  }
  return normalise(w, h);
}

export function TwoHumpsDemo() {
  const palette = usePalette();
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(false);
  const t = useRef(36);
  const [tickNow, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);

  useSimLoop(
    (dt) => {
      t.current = Math.min(T_END, t.current + dt * 10);
      if (t.current >= T_END) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const start = useMemo(() => stateAt(0, phase), [phase]);
  const now = useMemo(() => stateAt(t.current, phase), [phase, tickNow]); // eslint-disable-line react-hooks/exhaustive-deps
  const middle = Array.from(x, (v, i) => (Math.abs(v) < 0.5 ? now.re[i] ** 2 + now.im[i] ** 2 : 0)).reduce((s, v) => s + v, 0) * h;
  // With no phase relation at all the chances would add.
  const plain = Array.from(x, (v) => {
    const [a, b] = freePacket(v, t.current, -A, SIGMA, 0);
    const [p, q] = freePacket(v, t.current, A, SIGMA, 0);
    return 0.5 * (a * a + b * b + p * p + q * q);
  });
  const plainMiddle = plain.reduce((s, v, i) => s + (Math.abs(x[i]) < 0.5 ? v : 0), 0) * h;

  const ref = useCanvas(
    (ctx, width, height) => {
      const H = height / 2;
      const p1 = makePlot(width, H, [-HALF, HALF], [0, 0.34], { left: 20, right: 14, top: 26, bottom: 14 });
      drawAxes(ctx, p1, [-10, -5, 0, 5, 10], [], { fmtX: () => '' });
      drawPhaseArea(ctx, p1, x, start, palette);
      label(ctx, 'at the start', p1.left + 4, 14, INK.text);
      ctx.save();
      ctx.translate(0, H - 10);
      const p2 = makePlot(width, H + 10, [-HALF, HALF], [0, Math.max(0.05, 0.34 / Math.sqrt(1 + (t.current / 17) ** 2)) * 1.15], { left: 20, right: 14, top: 24, bottom: 40 });
      drawAxes(ctx, p2, [-10, -5, 0, 5, 10], [], { xLabel: 'position (nm)', fmtX: tick });
      drawPhaseArea(ctx, p2, x, now, palette);
      drawCurve(ctx, p2, curve(x, (i) => plain[i], 3), INK.classical, 1.6, [5, 4]);
      label(ctx, `after ${fmt(t.current, 0)} fs`, p2.left + 4, 12, INK.text);
      ctx.restore();
    },
    [tickNow, phase, palette],
  );

  const met = t.current > 18;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[400px] w-full" role="img" aria-label={`Two humps with a phase difference of ${fmt((phase * 180) / Math.PI, 0)} degrees; after ${fmt(t.current, 0)} femtoseconds the chance of the middle nanometre is ${percent(middle)}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => { if (t.current >= T_END) t.current = 0; setRunning(!running); }} onReset={() => { t.current = 0; setRunning(false); redraw(); }} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Phase of the second hump" value={Math.round((phase * 180) / Math.PI)} displayValue={`${Math.round((phase * 180) / Math.PI)}°`} min={0} max={360} step={5} onValueChange={(v) => setPhase((v * Math.PI) / 180)} />
          <LabeledSlider label="Time" value={t.current} displayValue={`${fmt(t.current, 0)} fs`} min={0} max={T_END} step={0.5} onValueChange={(v) => { t.current = v; setRunning(false); redraw(); }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(middle)} label="chance of finding it in the middle nanometre now" />
          <DemoStat value={percent(plainMiddle)} label="the same if the two humps’ chances simply added" tone="orange" />
        </div>
        <DemoCallout>
          {!met ? (
            <>Whatever the phase, the heights are the same: a look now cannot reveal it. Only the colours differ. Let the humps spread until they meet.</>
          ) : middle > 1.3 * plainMiddle ? (
            <>The two parts arrive in the middle in step, and the electron turns up there {fmt(middle / plainMiddle, 1)} times as often as the plain sum of the chances. Turn the phase by 180° to change that.</>
          ) : middle < 0.7 * plainMiddle ? (
            <>The two parts arrive in the middle out of step and cancel. Two ways of getting there make it less likely that the electron is there at all.</>
          ) : (
            <>The fringes slide sideways as the phase turns. The start looks the same for every setting; the outcome does not.</>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey />
          <Key colour={INK.classical} dashed>chances added with no interference</Key>
        </Legend>
        <DemoNote>The height is |ψ|² and the colour is the phase of ψ. Each hump spreads by the exact solution for a free electron. The vertical scale of the second picture follows the wave as it flattens.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
