'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type LJ, LJ_STEP, type LocalOrder, R_MIN, createLJ, localOrder, pairEnergy, pairForce, scattered, stepLJ } from '@/lib/thermo/lennard-jones';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { drawBox, fitFrame, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { PHASE, drawLJ, heading } from './shared';

/** The force between two particles, and the same gas with and without the attractive half of it. */

const SIDE = 22;
const COUNT = 110;
const START_T = 0.42;
const MARGIN = { left: 46, right: 12, top: 26, bottom: 38 };
const R_LO = 0.8;
const R_HI = 3.6;

interface Pair {
  sims: LJ[];
  orders: LocalOrder[];
  largest: number[];
  wait: number;
}

function make(seed: number, T: number): Pair {
  const positions = scattered(COUNT, SIDE, SIDE, seed, 0);
  const sims = [true, false].map((attraction) => createLJ({ positions, width: SIDE, height: SIDE, temperature: T, friction: 0.5, seed, attraction }));
  return { sims, orders: sims.map(localOrder), largest: [NaN, NaN], wait: 0 };
}

export function StickyPanel() {
  const [r, setR] = useState(1.5);
  const [T, setT] = useState(START_T);
  const [sticky, setSticky] = useState(true);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const seed = useRef(5);
  const state = useRef<Pair | null>(null);
  state.current ??= make(seed.current, START_T);
  const s = state.current;
  for (const sim of s.sims) sim.temperature = T;

  const step = (h: number) => {
    for (const sim of s.sims) stepLJ(sim, 5);
    s.wait -= h;
    if (s.wait > 0) return;
    s.wait = 0.25;
    s.orders = s.sims.map(localOrder);
    s.orders.forEach((o, k) => {
      const now = o.largest / COUNT;
      s.largest[k] = Number.isFinite(s.largest[k]) ? s.largest[k] + 0.05 * (now - s.largest[k]) : now;
    });
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 30, 5 * LJ_STEP);

  const curve = useMemo(
    () => Array.from({ length: 300 }, (_, i): [number, number] => {
      const x = R_LO + ((R_HI - R_LO) * i) / 299;
      return [x, pairEnergy(x, sticky)];
    }),
    [sticky],
  );
  const plotFor = (w: number, h: number) => makePlot(w, h, [R_LO, R_HI], [-2.2, 2], MARGIN);
  const u = pairEnergy(r, sticky);
  const f = pairForce(r, sticky);
  const curveRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [1, 1.5, 2, 2.5, 3, 3.5], [-1, 0, 1, 2], { xLabel: 'distance between centres (σ)', yLabel: 'energy of the pair (ε)' });
      heading(ctx, plot, 'drag the second particle');
      drawCurve(ctx, plot, [[R_LO, 0], [R_HI, 0]], INK.axis, 1);
      drawCurve(ctx, plot, curve, sticky ? INK.energy : INK.other, 2.5);
      drawCurve(ctx, plot, [[R_LO, T], [R_HI, T]], INK.hot, 1, [3, 3]);
      label(ctx, 'kT', plot.left + plot.width - 8, plot.y(T) - 9, INK.hot, 'right');
      const y = plot.y(clamp(u, -2.2, 2));
      disc(ctx, plot.x(r), y, 7, INK.energy);
      // The pair itself, along the zero line of a strip at the foot of the chart.
      const py = plot.top + plot.height - 24;
      const px0 = plot.left + plot.width * 0.12;
      const unit = Math.min(34, (plot.width - 60) / R_HI);
      disc(ctx, px0, py, unit / 2, PHASE.liquid);
      disc(ctx, px0 + r * unit, py, unit / 2, PHASE.liquid);
      const push = clamp(f * 14, -46, 46);
      if (Math.abs(push) > 0.5) arrow(ctx, px0 + r * unit, py, push, 0, INK.accent, 3);
    },
    [r, T, sticky, curve, u, f],
  );
  const drag = useDrag((x) => {
    const el = curveRef.current;
    if (!el) return;
    const plot = plotFor(el.clientWidth, el.clientHeight);
    setR(clamp(Math.round(plot.xInv(x) * 100) / 100, 0.85, R_HI - 0.1));
  });

  const boxesRef = useCanvas(
    (ctx, w, h) => {
      const half = w / 2;
      s.sims.forEach((sim, k) => {
        const frame = fitFrame(SIDE, SIDE, k * half + 6, 24, half - 12, h - 32);
        drawBox(ctx, frame, 0, SIDE, SIDE);
        drawLJ(ctx, sim, frame, 'neighbours', s.orders[k], T);
        label(ctx, k === 0 ? 'sticky' : 'not sticky', k * half + half / 2, 12, k === 0 ? INK.energy : INK.other, 'center');
      });
    },
    [tick, T],
  );
  const percent = (v: number) => (Number.isFinite(v) ? `${fixed(100 * v, 0)}%` : '—');

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={curveRef} className="h-[280px] w-full cursor-ew-resize touch-none sm:h-[320px]" role="img" aria-label={`Energy of two particles against the distance between them; they are ${r} apart.`} {...drag} />
        <canvas ref={boxesRef} className="h-[230px] w-full sm:h-[320px]" role="img" aria-label="The same particles at the same temperature, with attraction and without." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => advance(0.02)}
            onReset={() => {
              seed.current++;
              state.current = make(seed.current, T);
              redraw();
            }}
          />
          <ToggleButton pressed={sticky} onPressedChange={setSticky}>
            Attraction in the curve
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Distance between the pair (or drag on the curve)" value={r} displayValue={`${fixed(r, 2)} σ`} min={0.85} max={R_HI - 0.1} step={0.01} onValueChange={setR} tone="orange" />
          <LabeledSlider label="Temperature of both boxes, kT" value={T} displayValue={`${fixed(T, 2)} ε`} min={0.1} max={1.2} step={0.01} onValueChange={setT} tone="rose" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(u, 2)} label="energy of the pair (ε)" tone="orange" />
          <DemoStat value={fixed(f, 2)} label={f > 0.005 ? 'force (ε/σ): pushing apart' : f < -0.005 ? 'force (ε/σ): pulling together' : 'force (ε/σ): next to nothing'} tone="rose" />
          <DemoStat value={percent(s.largest[0])} label="of the sticky ones are in one cluster" tone="cyan" />
          <DemoStat value={percent(s.largest[1])} label="of the others are in one cluster" />
        </div>
        <DemoCallout>
          {T < 0.45
            ? 'A bond is worth 1 and the heat of the bath only a fraction of that, so a sticky particle that lands among others tends to stay. The same particles without the pull stay a gas, however cold: no attraction, no liquid.'
            : T < 0.6
              ? 'Here the gain from sticking and the freedom of flying about are nearly matched. Clusters form and come apart, and a small change of temperature tips it one way.'
              : 'Now kT is so large that a bond of 1 is soon broken, and both boxes hold a gas. The sticky one still pairs up more often, which is why a real gas pushes a little less than an ideal one.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>pair energy with attraction</Key>
          <Key colour={INK.other}>repulsion only</Key>
          <Key colour={INK.hot} dashed>
            kT, for comparison
          </Key>
          <Key colour={PHASE.solid}>hexagon</Key>
          <Key colour={PHASE.liquid}>three or more neighbours</Key>
          <Key colour={PHASE.gas}>two or fewer</Key>
        </Legend>
        <DemoNote>
          The curve is the Lennard-Jones energy 4(r<sup>−12</sup> − r<sup>−6</sup>), tilted a little to reach zero at the cut-off of 3.5; it is lowest at {fixed(R_MIN, 2)}, where the force is zero. Both boxes
          hold {COUNT} particles that started from the same places, with joined edges, the same bath, and k = ε = σ = 1. Clusters are particles within 1.5 of one another, so even a gas has small ones.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
