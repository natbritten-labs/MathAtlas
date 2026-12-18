'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { WaveString, junction } from '@/lib/waves/string';
import { CanvasBox, INK, Key, Legend, PlayButtons, fmt, label, line, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Two strings tied together, with the same tension but different masses per length, so waves run
 * at different speeds on each. A pulse arriving at the knot is partly reflected and partly passed
 * on. The simulated amplitudes are measured and compared with the impedance formulas.
 */

const POINTS = 1201;
const SPEED = 0.22;

export function JunctionDemo() {
  const [ratio, setRatio] = useState(4); // mass per length of the right string ÷ the left
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const str = useRef<WaveString | null>(null);
  const best = useRef({ r: 0, t: 0, e0: 1 });
  const carry = useRef(0);

  const build = (q: number) => {
    const c2 = 1 / Math.sqrt(q);
    const w = new WaveString({ points: POINTS, speed: (x) => (x < 0.5 ? 1 : c2), left: 'open', right: 'open', courant: 0.95 });
    w.setTravelling((x) => Math.exp(-(((x - 0.2) / 0.035) ** 2)), 1);
    str.current = w;
    best.current = { r: 0, t: 0, e0: w.energy() };
  };
  if (!str.current) build(ratio);
  const reset = (q = ratio) => {
    build(q);
    redraw();
  };

  useSimLoop(
    (dt) => {
      const w = str.current!;
      carry.current += dt * SPEED;
      while (carry.current >= w.dt) {
        carry.current -= w.dt;
        w.step();
      }
      if (w.t > 0.42) {
        const half = Math.floor(w.n / 2);
        const r = w.peak(0, half - 10).value;
        const t = w.peak(half + 10, w.n).value;
        best.current.r = r;
        best.current.t = t;
      }
      if (w.t > 1) reset();
      redraw();
    },
    running,
    box,
  );

  const w = str.current!;
  const c2 = 1 / Math.sqrt(ratio);
  const predicted = junction(1, c2);
  const done = w.t > 0.42;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 16;
      const right = width - 16;
      const mid = height / 2;
      const amp = height * 0.33;
      const X = (x: number) => left + x * (right - left);
      line(ctx, left, mid, right, mid, INK.grid, 1, [3, 4]);
      const pts: [number, number][] = [];
      for (let i = 0; i < w.n; i++) pts.push([X(w.x(i)), mid - w.u[i] * amp]);
      const half = Math.floor(w.n / 2);
      polyline(ctx, pts.slice(0, half + 1), INK.wave, 2);
      polyline(ctx, pts.slice(half), INK.other, 2 + Math.min(4, Math.log2(Math.max(1, ratio))));
      line(ctx, X(0.5), mid - 50, X(0.5), mid + 50, INK.measured, 1, [2, 3]);
      label(ctx, 'knot', X(0.5), mid + 60, INK.measured, 'center');
      label(ctx, 'string 1', X(0.08), 14, INK.wave, 'left');
      label(ctx, ratio > 1 ? 'string 2: heavier, slower' : ratio < 1 ? 'string 2: lighter, faster' : 'string 2: the same', X(0.98), 14, INK.other, 'right');
      if (done) {
        line(ctx, left, mid - predicted.reflected * amp, X(0.5), mid - predicted.reflected * amp, INK.exact, 1, [5, 4]);
        line(ctx, X(0.5), mid - predicted.transmitted * amp, right, mid - predicted.transmitted * amp, INK.exact, 1, [5, 4]);
      }
    },
    [tick, ratio],
  );

  const z2 = Math.sqrt(ratio); // impedance ratio Z2/Z1 = √(μ2/μ1) at equal tension
  const energyBalance = best.current.r ** 2 + z2 * best.current.t ** 2;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[200px] w-full" role="img" aria-label={`A pulse meeting the knot between a string and one ${fmt(ratio, 2)} times as heavy`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => reset()} resetLabel="Send again">
          <ActionButton onClick={() => { setRatio(100); reset(100); }}>Tied to a wall (very heavy)</ActionButton>
          <ActionButton onClick={() => { setRatio(0.01); reset(0.01); }}>Tied to a thread (very light)</ActionButton>
        </PlayButtons>
        <LabeledSlider
          label="Mass per length of string 2 ÷ string 1"
          value={Math.log10(ratio)}
          displayValue={fmt(ratio, 2)}
          min={-2}
          max={2}
          step={0.05}
          onValueChange={(v) => {
            const q = 10 ** v;
            setRatio(q);
            reset(q);
          }}
          aria-label="Mass per length of string 2 divided by string 1"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={done ? fmt(best.current.r, 3) : '…'} label="reflected height, measured" tone="amber" />
          <DemoStat value={fmt(predicted.reflected, 3)} label="(Z_1 − Z_2)/(Z_1 + Z_2)" tone="teal" />
          <DemoStat value={done ? fmt(best.current.t, 3) : '…'} label="transmitted height, measured" tone="amber" />
          <DemoStat value={fmt(predicted.transmitted, 3)} label="2Z_1/(Z_1 + Z_2)" tone="teal" />
        </div>
        <DemoCallout>
          {!done ? (
            <>The pulse is on its way to the knot. Its speed on the second string is {fmt(c2, 2)} times its speed on the first.</>
          ) : ratio > 1.05 ? (
            <>
              Meeting a heavier string, part of the pulse bounces back upside down ({fmt(best.current.r, 2)}), as from a fixed end, and a smaller, slower pulse goes on. Energy
              balances: R² + (Z<sub>2</sub>/Z<sub>1</sub>)T² = {fmt(energyBalance, 3)}.
            </>
          ) : ratio < 0.95 ? (
            <>
              Meeting a lighter string, part of the pulse bounces back the right way up, as from a free end, and a taller, faster pulse goes on. Taller does not mean more
              energy: R² + (Z<sub>2</sub>/Z<sub>1</sub>)T² = {fmt(energyBalance, 3)}.
            </>
          ) : (
            <>The two strings match, so nothing reflects: the knot is invisible to the wave.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>string 1</Key>
          <Key colour={INK.other}>string 2</Key>
          <Key colour={INK.exact} dashed>
            predicted heights
          </Key>
        </Legend>
        <DemoNote>
          Equal tension on both strings, so the impedance Z = √(Tμ) is proportional to √μ and the wave speed to 1/√μ. Solved by finite differences on {POINTS} points with
          absorbing ends; heights are measured as the largest displacement on each side once the pulse has split.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
