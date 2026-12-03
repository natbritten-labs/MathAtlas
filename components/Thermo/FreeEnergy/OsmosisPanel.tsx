'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, plusMinus } from '@/components/QFT/Vacuum/plot';
import { OSMOSIS, createOsmosis, osmosisCounts, restartOsmosis, soluteDensity, stepOsmosis, vantHoff } from '@/lib/thermo/free-energy';
import { errorDot, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';

/** Water and dissolved discs, a membrane only water passes, and a piston: osmotic pressure measured, and overcome. */

const WATER = INK.cold;
const SOLUTE = INK.energy;
const W_MIN = 1.4;
const W_MAX = 2.2;
const SPEED = 0.25;
const SETTLE = 3;

function make(solutes: number, T: number, seed: number) {
  return { seed, o: createOsmosis(solutes, T, seed), wait: SETTLE, blocks: [] as { push: number; time: number }[], last: { push: 0, time: 0 } };
}

export function OsmosisPanel() {
  const [solutes, setSolutes] = useState(60);
  const [T, setT] = useState(1);
  const [target, setTarget] = useState(OSMOSIS.width);
  const [running, setRunning] = useState(true);
  const [fast, setFast] = useState(false);
  const [visible, watch] = useVisible();
  const [kept, setKept] = useState<{ n: number; p: number; error: number; T: number }[]>([]);
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(60, 1, 2);
  const s = sim.current;
  const { o } = s;
  const { gas } = o;

  const restart = () => {
    restartOsmosis(o);
    s.wait = SETTLE;
    s.blocks = [];
    s.last = { push: 0, time: 0 };
  };
  const step = (h: number) => {
    const gap = target - gas.width;
    if (Math.abs(gap) > 1e-9) {
      gas.piston.v = clamp(gap / h, -SPEED, SPEED);
      restart();
    } else gas.piston.v = 0;
    stepOsmosis(o, h);
    if (gas.piston.v !== 0 && Math.abs(target - gas.width) < 1e-6) {
      gas.width = target;
      gas.piston.v = 0;
    }
    if (s.wait > 0) {
      s.wait -= h;
      if (s.wait <= 0) restartOsmosis(o);
      return;
    }
    if (o.since - s.last.time > 2) {
      s.blocks.push({ push: o.push - s.last.push, time: o.since - s.last.time });
      s.last = { push: o.push, time: o.since };
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, fast ? 20 : 2, 1 / 240);

  const measuring = s.wait <= 0 && o.since > 1;
  const pressure = measuring ? o.push / o.since / OSMOSIS.height : NaN;
  let error = NaN;
  if (s.blocks.length >= 6) {
    const values = s.blocks.map((b) => b.push / b.time);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    error = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length - 1) / values.length);
  }
  const density = soluteDensity(o.solutes, target);
  const { ideal, corrected } = vantHoff(density, T);
  const walls = measuring ? { left: gas.impulse.left / o.since, right: gas.impulse.right / o.since } : { left: NaN, right: NaN };
  const counts = osmosisCounts(o);
  const evenWater = (OSMOSIS.water * OSMOSIS.membrane) / target;

  const keep = () => {
    if (s.blocks.length >= 6) setKept((list) => [...list.slice(-11), { n: density, p: pressure, error, T }]);
  };
  const rebuild = (n: number, kT: number) => {
    keep();
    if (kT !== T) setKept([]);
    sim.current = make(n, kT, s.seed + 1);
    setSolutes(n);
    setT(kT);
    setTarget(OSMOSIS.width);
    redraw();
  };
  const push = (width: number) => {
    if (width === target) return;
    keep();
    setTarget(width);
    restart();
  };

  const layout = (w: number, h: number) => {
    const scale = Math.min((w - 40) / W_MAX, h - 56);
    return { scale, x0: (w - scale * W_MAX) / 2, base: h / 2 + scale / 2 };
  };
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const { scale, x0, base } = layout(w, h);
      const X = (x: number) => x0 + x * scale;
      const top = base - scale;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.fillRect(X(0), top, gas.width * scale, scale);
      const r = Math.max(2.2, OSMOSIS.radius * scale);
      for (let i = 0; i < gas.n; i++) {
        const solute = gas.kind[i] === 1;
        disc(ctx, X(gas.x[i]), base - gas.y[i] * scale, solute ? r + 1 : r, solute ? SOLUTE : WATER);
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(gas.width), top);
      ctx.lineTo(X(0), top);
      ctx.lineTo(X(0), base);
      ctx.lineTo(X(gas.width), base);
      ctx.stroke();
      ctx.strokeStyle = INK.entropy;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(X(OSMOSIS.membrane), top);
      ctx.lineTo(X(OSMOSIS.membrane), base);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = INK.work;
      ctx.fillRect(X(gas.width), top, 8, scale);
      label(ctx, 'drag', X(gas.width) + 4, top - 10, INK.work, 'center');
      label(ctx, 'fresh water', X(0.5), base + 14, WATER, 'center');
      label(ctx, 'solution', X((OSMOSIS.membrane + gas.width) / 2), base + 14, SOLUTE, 'center');
      label(ctx, 'membrane', X(OSMOSIS.membrane), top - 10, INK.entropy, 'center');
      // Dissolved discs push the membrane towards the fresh side.
      if (Number.isFinite(pressure)) arrow(ctx, X(OSMOSIS.membrane), top + scale / 2, -clamp(pressure * 0.6, 0, scale * 0.8), 0, INK.pressure, 4);
    },
    [tick, target],
  );
  const drag = useDrag((px) => {
    const el = pictureRef.current;
    if (!el) return;
    const { scale, x0 } = layout(el.clientWidth, el.clientHeight);
    push(Math.round(clamp((px - x0) / scale, W_MIN, W_MAX) * 20) / 20);
  });

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const most = 200;
      const top = most * T * 1.15;
      const plot = makePlot(w, h, [0, most], [0, top], { left: 52, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 50, 100, 150, 200], niceTicks(0, top, 5), { xLabel: 'dissolved discs per unit area', yLabel: 'pressure on the membrane' });
      drawCurve(ctx, plot, [[0, 0], [most, most * T]], INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, Array.from({ length: 41 }, (_, i) => [(most * i) / 40, vantHoff((most * i) / 40, T).corrected]), INK.exact, 1.25, [2, 3]);
      for (const k of kept) if (k.T === T) errorDot(ctx, plot, k.n, k.p, k.error, INK.measured, 3.5);
      if (Number.isFinite(pressure)) errorDot(ctx, plot, density, pressure, error, INK.accent, 5.5);
    },
    [tick, kept, T, target],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[260px] w-full cursor-ew-resize touch-pan-y md:h-[310px]" role="img" aria-label="Water discs on both sides of a membrane and dissolved discs on one side. Drag the piston." {...drag} />
        <canvas ref={chartRef} className="h-[260px] w-full md:h-[310px]" role="img" aria-label="Pressure on the membrane against the crowding of dissolved discs, with van ’t Hoff’s law." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.03)} onReset={() => rebuild(solutes, T)}>
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast
          </ToggleButton>
          <ActionButton onClick={() => push(W_MIN)}>Push the piston in</ActionButton>
          <ActionButton onClick={() => push(OSMOSIS.width)}>Let it back</ActionButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Dissolved discs" value={solutes} min={0} max={70} step={10} onValueChange={(n) => rebuild(n, T)} tone="orange" />
          <LabeledSlider label="Temperature" value={T} displayValue={`kT = ${fixed(T, 1)}`} min={0.5} max={2} step={0.1} onValueChange={(v) => rebuild(solutes, v)} tone="rose" />
          <LabeledSlider label="Place of the piston" value={target} displayValue={fixed(target, 2)} min={W_MIN} max={W_MAX} step={0.05} onValueChange={push} tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(pressure) ? plusMinus(pressure, error, 1) : 'settling'} label={`pressure of the dissolved discs on the membrane, over time ${fixed(measuring ? o.since : 0, 0)}`} tone="fuchsia" />
          <DemoStat value={`${fixed(ideal, 1)} (${fixed(corrected, 1)})`} label="van ’t Hoff: number per area × kT (and corrected for the size of the discs)" tone="teal" />
          <DemoStat value={Number.isFinite(walls.right) ? fixed(walls.right - walls.left, 0) : '—'} label="pressure on the piston, less that on the far wall (noisier)" />
          <DemoStat value={`${counts.waterLeft} | ${counts.waterRight}`} label={`water on the two sides; ${fixed(evenWater, 0)} | ${fixed(OSMOSIS.water - evenWater, 0)} if spread evenly by area`} tone="cyan" />
        </div>
        <DemoCallout>
          {o.solutes === 0
            ? 'Nothing dissolved: water alone, at the same pressure on both sides of a membrane it does not notice.'
            : target < 1.7
              ? 'Squeezed, the solution has given up water to the fresh side, and the dissolved discs, more crowded, press harder on the membrane. This is how sea water is made drinkable: push harder than the osmotic pressure.'
              : 'Water comes and goes through the membrane as if it were not there, so it cannot hold the two sides at equal pressure. The dissolved discs cannot pass, and their pressure is that of a gas of the same number: the water between them adds nothing.'}
        </DemoCallout>
        <Legend>
          <Key colour={WATER}>water</Key>
          <Key colour={SOLUTE}>dissolved (drawn a little large)</Key>
          <Key colour={INK.entropy}>membrane</Key>
          <Key colour={INK.pressure}>push on the membrane</Key>
          <Key colour={INK.exact} dashed>
            n kT, and with the first correction
          </Key>
          <Key colour={INK.measured}>earlier settings</Key>
        </Legend>
        <DemoNote>
          k = 1. Hard discs colliding elastically, with a thermal floor and ceiling. “Water” here is a gas of {OSMOSIS.water} discs, far thinner than a liquid, and dissolved discs have the same size and mass. The error is from the scatter of stretches of time 2.
          In the plane the pressure is a force per length. See also the sliding membrane in Random Motion and sea water in Temperature and the Second Law.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
