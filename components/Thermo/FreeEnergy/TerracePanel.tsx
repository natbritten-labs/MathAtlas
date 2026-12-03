'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { addToTerrace, createTerrace, idealPotential, stepTerrace, terraceCount, terraceShare } from '@/lib/thermo/free-energy';
import { RunningMean } from '@/lib/thermo/kinetic';
import { withError } from '../Boltzmann/shared';
import { line, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, arrow, drawAxes, drawCurve, heatColour, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';

/** Two boxes joined, one on a higher floor: particles cross until the chemical potentials are level, not the crowds. */

const CAPACITY = 1400;
const SPAN = 420;
const SECOND = INK.other;
const FIRST = INK.cold;

function make(step: number, T: number, right: number, seed: number) {
  return { seed, gas: createTerrace({ n: 600, left: 1, right, step, T, seed, capacity: CAPACITY }), history: [] as [number, number][], left: new RunningMean(), since: 0 };
}

export function TerracePanel() {
  const [step, setStep] = useState(1);
  const [T, setT] = useState(1);
  const [right, setRight] = useState(1);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(1, 1, 1, 2);
  const s = sim.current;
  const { gas } = s;

  const frame = (h: number) => {
    stepTerrace(gas, h);
    s.since += h;
    const left = terraceCount(gas);
    s.history.push([idealPotential(Math.max(1, left) / gas.left, 0, T), idealPotential(Math.max(1, gas.n - left) / gas.right, step, T)]);
    if (s.history.length > SPAN) s.history.shift();
    if (s.since > 14) s.left.add(left);
  };
  const { tick, advance, redraw } = useGasLoop(frame, running && visible, 1.5, 1 / 60);
  const afresh = () => {
    s.since = 0;
    s.left = new RunningMean();
    redraw();
  };
  const change = (part: { step?: number; T?: number; right?: number }) => {
    if (part.step !== undefined) setStep((gas.step = part.step));
    if (part.T !== undefined) {
      // The bath hands everyone the new temperature through the walls, in its own time.
      setT((gas.T = part.T));
    }
    if (part.right !== undefined) {
      const factor = part.right / gas.right;
      for (let i = 0; i < gas.n; i++) if (gas.x[i] > 0) gas.x[i] *= factor;
      setRight((gas.right = part.right));
    }
    afresh();
  };
  const reset = () => {
    sim.current = make(step, T, right, s.seed + 1);
    redraw();
  };

  const left = terraceCount(gas);
  const here: [number, number] = [left / gas.left, (gas.n - left) / gas.right];
  const mu: [number, number] = [idealPotential(Math.max(1, left) / gas.left, 0, T), idealPotential(Math.max(1, gas.n - left) / gas.right, step, T)];
  const share = terraceShare({ left: 1, right, step, T });

  const layout = (w: number, h: number) => {
    const scale = Math.min((w - 24) / (1 + right), (h - 40) * 0.62);
    const x0 = (w - scale * (1 + right)) / 2;
    const base = h / 2 + scale / 2;
    return { scale, middle: x0 + scale, rise: (e: number) => (e / 2) * ((h - 40 - scale) / 2), base };
  };
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const { scale, middle, rise, base } = layout(w, h);
      const up = rise(step);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.fillRect(middle - scale, base - scale, scale, scale);
      ctx.fillStyle = 'rgba(163, 230, 53, 0.08)';
      ctx.fillRect(middle, base - scale - up, right * scale, scale);
      for (let i = 0; i < gas.n; i++) {
        const second = gas.x[i] >= 0;
        ctx.fillStyle = heatColour(Math.hypot(gas.vx[i], gas.vy[i]) / (2.5 * Math.SQRT2));
        ctx.fillRect(middle + gas.x[i] * scale - 1.2, base - gas.y[i] * scale - (second ? up : 0) - 1.2, 2.4, 2.4);
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = FIRST;
      ctx.strokeRect(middle - scale, base - scale, scale, scale);
      ctx.strokeStyle = SECOND;
      ctx.strokeRect(middle, base - scale - up, right * scale, scale);
      // The floors, as a step the particles must climb.
      line(ctx, middle - scale, base + 5, middle, base + 5, FIRST, 4);
      line(ctx, middle, base + 5 - up, middle + right * scale, base + 5 - up, SECOND, 4);
      line(ctx, middle, base + 5, middle, base + 5 - up, INK.energy, 4);
      label(ctx, `${step >= 0 ? '+' : ''}${fixed(step, 1)}`, middle + (right * scale) / 2, base + 17 - up, INK.energy, 'center');
      arrow(ctx, middle + right * scale * 0.5, base - scale - up - 4, 0, -12, SECOND, 2);
      arrow(ctx, middle + right * scale * 0.5 + 14, base - scale - up - 16, 0, 12, SECOND, 2);
      label(ctx, 'drag', middle + right * scale * 0.5 + 24, base - scale - up - 10, SECOND);
    },
    [tick, step, right, T],
  );
  const grabbed = useRef(0);
  const drag = useDrag(
    (_, y) => {
      const el = pictureRef.current;
      if (!el) return;
      const { rise } = layout(el.clientWidth, el.clientHeight);
      const unit = rise(1);
      if (unit > 0.5) change({ step: Math.round(clamp((grabbed.current - y) / unit, -2, 2) * 10) / 10 });
    },
    (_, y) => {
      const el = pictureRef.current;
      if (el) grabbed.current = y + layout(el.clientWidth, el.clientHeight).rise(step);
    },
  );

  const barsRef = useCanvas(
    (ctx, w, h) => {
      const most = Math.max(100, here[0], here[1]);
      const base = h - 30;
      const tall = h - 70;
      const group = (x: number, heights: [number, number], names: string, values: [string, string], floors: [number, number] | null) => {
        const bw = Math.min(40, w / 9);
        [FIRST, SECOND].forEach((colour, i) => {
          const px = x + (i - 0.5) * (bw + 12);
          const bh = Math.max(0, heights[i]) * tall;
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = colour;
          ctx.fillRect(px - bw / 2, base - bh, bw, bh);
          ctx.globalAlpha = 1;
          if (floors) {
            // The part of μ that is the floor's height, in the colour of energy.
            const part = (floors[i] / muTop) * tall;
            ctx.fillStyle = INK.energy;
            ctx.fillRect(px - bw / 2, base - part, 6, part);
          }
          label(ctx, values[i], px, base - bh - 10, colour, 'center');
        });
        label(ctx, names, x, base + 15, INK.text, 'center');
      };
      const muTop = Math.max(1, mu[0], mu[1]) * 1.1;
      line(ctx, 8, base, w - 8, base, INK.axis, 1.5);
      group(w * 0.27, [here[0] / most, here[1] / most], 'crowding, per area', [fixed(here[0], 0), fixed(here[1], 0)], null);
      group(w * 0.74, [mu[0] / muTop, mu[1] / muTop], 'chemical potential μ', [fixed(mu[0], 2), fixed(mu[1], 2)], [0, Math.max(0, step)]);
    },
    [tick, step, T, right],
  );
  const historyRef = useCanvas(
    (ctx, w, h) => {
      const all = s.history.flat();
      const lo = Math.min(...all, mu[0], mu[1]) - 0.3;
      const hi = Math.max(...all, mu[0], mu[1]) + 0.3;
      const plot = makePlot(w, h, [0, SPAN], [lo, hi], { left: 46, right: 12, top: 12, bottom: 24 });
      drawAxes(ctx, plot, [], Array.from({ length: 12 }, (_, i) => i - 2).filter((v) => v > lo && v < hi), { yLabel: 'μ, lately' });
      drawCurve(ctx, plot, s.history.map((v, i) => [i, v[0]]), FIRST, 1.75);
      drawCurve(ctx, plot, s.history.map((v, i) => [i, v[1]]), SECOND, 1.75);
    },
    [tick, T, step],
  );

  const gap = mu[0] - mu[1];
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[320px] w-full cursor-ns-resize touch-none md:row-span-2 md:h-full" role="img" aria-label="Particles in two joined boxes, one raised above the other. Drag up or down to move the second box." {...drag} />
        <canvas ref={barsRef} className="h-[230px] w-full" role="img" aria-label="Crowding and chemical potential in the two boxes." />
        <canvas ref={historyRef} className="h-[150px] w-full" role="img" aria-label="The two chemical potentials over the last few seconds." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={reset}>
          <ActionButton
            onClick={() => {
              for (let i = 0; i < 200; i++) addToTerrace(gas, 'left');
              afresh();
            }}
            disabled={gas.n + 200 > CAPACITY}
          >
            Add 200 to the first box
          </ActionButton>
          <ActionButton
            onClick={() => {
              for (let i = 0; i < 200; i++) addToTerrace(gas, 'right');
              afresh();
            }}
            disabled={gas.n + 200 > CAPACITY}
          >
            Add 200 to the second
          </ActionButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Height of the second floor, as energy" value={step} displayValue={fixed(step, 1)} min={-2} max={2} step={0.1} onValueChange={(v) => change({ step: v })} tone="orange" />
          <LabeledSlider label="Temperature" value={T} displayValue={`kT = ${fixed(T, 1)}`} min={0.5} max={2} step={0.1} onValueChange={(v) => change({ T: v })} tone="rose" />
          <LabeledSlider label="Width of the second box" value={right} displayValue={fixed(right, 1)} min={0.4} max={2} step={0.1} onValueChange={(v) => change({ right: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${left} | ${gas.n - left}`} label="particles in the two boxes" />
          <DemoStat value={s.left.count ? withError(gas.n - s.left.mean, s.left.error, (v) => fixed(v, 0)) : 'settling'} label={`average in the second, once settled; expected ${fixed(gas.n * share, 0)}`} tone="teal" />
          <DemoStat value={`${fixed(here[1] / Math.max(1e-9, here[0]), 2)}`} label={`crowding in the second over the first; e^{−ΔE/kT} = ${sig(Math.exp(-step / T), 3)}`} />
          <DemoStat value={fixed(gap, 2)} label="difference of chemical potential, first less second" tone="emerald" />
        </div>
        <DemoCallout>
          {Math.abs(gap) > 0.12
            ? `Not level: the ${gap > 0 ? 'first' : 'second'} box has the higher μ, and more particles cross out of it than into it.`
            : Math.abs(step) < 0.05
              ? 'Level floors: equal μ is equal crowding. Raise or lower the second box.'
              : 'Level μ, and unequal crowds. The higher box is the less crowded, by just enough to make up for its height. What evens out is neither energy nor number but the free energy of moving one particle.'}
        </DemoCallout>
        <Legend>
          <Key colour={FIRST}>first box</Key>
          <Key colour={SECOND}>second box</Key>
          <Key colour={INK.energy}>height of the floor</Key>
        </Legend>
        <DemoNote>
          k = 1 and unit masses. A flat ideal gas: the particles pass through one another, every outer wall is a heat bath, and a particle crossing the step pays its height out of its motion towards it, or is turned back. μ is the floor plus kT ln (number per area), leaving out
          a part that depends on temperature alone and is the same in both boxes.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
