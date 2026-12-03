'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { R_GAS, ZERO_C } from '@/lib/thermo/constants';
import { RunningMean } from '@/lib/thermo/kinetic';
import { closedFraction, meltingPoint, stepZipper, zipperEnergy, zipperEntropy, zipperFree, zipperShares, type Zipper } from '@/lib/thermo/free-energy';
import { withError } from '../Boltzmann/shared';
import { drawBars, errorDot, line, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { signedBar } from './shared';

/** A hairpin zipping and unzipping: energy pulls one way, entropy the other, and temperature is the exchange rate. */

const PAIRS = 10;
const LOOP = 30; // J/(mol K)
const T_MIN = 30;
const T_MAX = 90;
const TRACE = 400;
const VIEWS = [
  { value: 'free', label: 'F alone' },
  { value: 'parts', label: 'U and −TS too' },
] as const;
type View = (typeof VIEWS)[number]['value'];

function make(seed: number) {
  return { seed, rng: makeRng(seed), k: PAIRS, trace: [] as number[], tally: new Float64Array(PAIRS + 1), closed: new RunningMean(), dots: [] as { c: number; mean: number; error: number }[] };
}

export function FoldPanel() {
  const [celsius, setCelsius] = useState(60);
  const [energy, setEnergy] = useState(33); // kJ/mol
  const [entropy, setEntropy] = useState(96); // J/(mol K)
  const [view, setView] = useState<View>('free');
  const [running, setRunning] = useState(true);
  const [fast, setFast] = useState(false);
  const [visible, watch] = useVisible();
  const z: Zipper = useMemo(() => ({ n: PAIRS, energy: energy * 1000, entropy, loop: LOOP }), [energy, entropy]);
  const T = ZERO_C + celsius;
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(3);
  const s = sim.current;

  const step = () => {
    for (let i = 0; i < (fast ? 60 : 4); i++) {
      s.k = stepZipper(z, T, s.k, 25, s.rng, s.tally);
      s.closed.add(s.k / PAIRS);
    }
    s.trace.push(s.k);
    if (s.trace.length > TRACE) s.trace.shift();
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1, 1 / 60);

  const keep = () => {
    if (s.closed.count > 1200 && s.closed.error < 0.06) s.dots = [...s.dots.slice(-11), { c: celsius, mean: s.closed.mean, error: s.closed.error }];
    s.tally.fill(0);
    s.closed = new RunningMean();
    redraw();
  };
  const setHeat = (c: number) => {
    if (c === celsius) return;
    keep();
    setCelsius(c);
  };
  const changeMolecule = (change: () => void) => {
    s.dots = [];
    s.tally.fill(0);
    s.closed = new RunningMean();
    change();
  };

  const free = useMemo(() => Array.from({ length: PAIRS + 1 }, (_, k) => zipperFree(z, k, T) / 1000), [z, T]);
  const exactShares = useMemo(() => zipperShares(z, T), [z, T]);
  const exactClosed = closedFraction(z, T);
  const melt = meltingPoint(z) - ZERO_C;
  const total = s.tally.reduce((a, b) => a + b, 0);

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const k = s.k;
      const hairpinH = h - 92;
      const midY = 14 + hairpinH / 2;
      // The loop end is at the far side; the zipped part starts there.
      const unit = Math.min(26, (w - 130) / (PAIRS + 2));
      const loopR = 22;
      const loopX = w - 46;
      const zipEnd = loopX - loopR - k * unit;
      const gap = 11;
      const zipped = (i: number) => loopX - loopR + 3 - (i + 0.5) * unit;
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK.entropy;
      ctx.beginPath();
      ctx.arc(loopX, midY, loopR, Math.PI + 0.5, Math.PI - 0.5 + 2 * Math.PI, false);
      ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.strokeStyle = INK.energy;
        ctx.beginPath();
        ctx.moveTo(loopX - loopR + 3, midY + side * gap);
        ctx.lineTo(zipEnd, midY + side * gap);
        ctx.stroke();
        // The free arm wriggles.
        ctx.strokeStyle = INK.entropy;
        ctx.beginPath();
        ctx.moveTo(zipEnd, midY + side * gap);
        let px = zipEnd;
        let py = midY + side * gap;
        for (let i = 0; i < (PAIRS - k) * 2; i++) {
          // Heading outwards and away, with a wobble that travels along the arm.
          const a = Math.PI + side * 0.45 + 0.8 * Math.sin(tick * 0.09 + i * 1.3 + 2 * side);
          px += (unit / 2) * Math.cos(a);
          py += (unit / 2) * -Math.sin(a);
          ctx.lineTo(clamp(px, 6, w - 6), clamp(py, 24, hairpinH + 10));
        }
        ctx.stroke();
      }
      for (let i = 0; i < k; i++) line(ctx, zipped(i), midY - gap, zipped(i), midY + gap, INK.energy, 4);
      label(ctx, `${k} of ${PAIRS} pairs closed`, 12, 16, INK.text);
      // The record of the last few seconds.
      const plot = makePlot(w, h, [0, TRACE], [0, PAIRS], { left: 34, right: 10, top: h - 72, bottom: 14 });
      drawAxes(ctx, plot, [], [0, PAIRS]);
      drawCurve(ctx, plot, s.trace.map((v, i) => [i, v]), INK.measured, 1.25);
    },
    [tick],
  );

  const freeRef = useCanvas(
    (ctx, w, h) => {
      const parts = view === 'parts';
      const all = parts ? [...free, ...Array.from({ length: PAIRS + 1 }, (_, k) => zipperEnergy(z, k) / 1000), ...Array.from({ length: PAIRS + 1 }, (_, k) => (-T * zipperEntropy(z, k)) / 1000)] : free;
      const lo = Math.min(-12, ...all);
      const hi = Math.max(16, ...all);
      const pad = 0.08 * (hi - lo);
      const plot = makePlot(w, h, [-0.5, PAIRS + 0.5], [lo - pad, hi + pad], { left: 54, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], niceTicks(lo, hi, 5), { xLabel: 'pairs closed', yLabel: 'kJ/mol', fmtY: (v) => fixed(v, 0) });
      if (parts) {
        drawCurve(ctx, plot, free.map((_, k) => [k, zipperEnergy(z, k) / 1000]), INK.energy, 2);
        drawCurve(ctx, plot, free.map((_, k) => [k, (-T * zipperEntropy(z, k)) / 1000]), INK.entropy, 2);
        label(ctx, 'U', plot.x(8.6), plot.y(zipperEnergy(z, 8) / 1000), INK.energy);
        label(ctx, '−TS', plot.x(7.4), plot.y((-T * zipperEntropy(z, 8)) / 1000), INK.entropy, 'right');
      } else if (total > 0) {
        drawBars(ctx, makePlot(w, h, [-0.5, PAIRS + 0.5], [0, 1.4], { left: 54, right: 14, top: 14, bottom: 38 }), Array.from(s.tally, (v) => v / total), -0.5, PAIRS + 0.5, INK.measured, 0.4);
        const small = makePlot(w, h, [-0.5, PAIRS + 0.5], [0, 1.4], { left: 54, right: 14, top: 14, bottom: 38 });
        exactShares.forEach((p, k) => line(ctx, small.x(k - 0.4), small.y(p), small.x(k + 0.4), small.y(p), INK.exact, 2, [4, 3]));
      }
      drawCurve(ctx, plot, free.map((f, k) => [k, f]), INK.free, 2.5);
      free.forEach((f, k) => disc(ctx, plot.x(k), plot.y(f), 2.5, INK.free));
      disc(ctx, plot.x(s.k), plot.y(free[s.k]) - 8, 7, INK.accent);
    },
    [tick, view, z, T],
  );

  const meltPlot = (w: number, h: number) => makePlot(w, h, [T_MIN, T_MAX], [0, 1], { left: 46, right: 14, top: 14, bottom: 38 });
  const meltRef = useCanvas(
    (ctx, w, h) => {
      const plot = meltPlot(w, h);
      drawAxes(ctx, plot, [30, 45, 60, 75, 90], [0, 0.5, 1], { xLabel: 'temperature, °C (drag)', yLabel: 'share closed' });
      drawCurve(ctx, plot, Array.from({ length: 121 }, (_, i) => {
        const c = T_MIN + ((T_MAX - T_MIN) * i) / 120;
        return [c, closedFraction(z, ZERO_C + c)];
      }), INK.exact, 2, [6, 4]);
      if (melt > T_MIN && melt < T_MAX) {
        line(ctx, plot.x(melt), plot.top, plot.x(melt), plot.top + plot.height, INK.muted, 1.25, [2, 4]);
        label(ctx, 'melts', plot.x(melt) + 5, plot.top + 10, INK.dim);
      }
      for (const d of s.dots) errorDot(ctx, plot, d.c, d.mean, d.error, INK.measured, 3.5);
      errorDot(ctx, plot, celsius, s.closed.mean, s.closed.error, INK.accent, 5.5);
    },
    [tick, z, celsius],
  );
  const meltDrag = useDrag((px) => {
    const el = meltRef.current;
    if (el) setHeat(Math.round(clamp(meltPlot(el.clientWidth, el.clientHeight).xInv(px), T_MIN, T_MAX)));
  });
  const barsRef = useCanvas(
    (ctx, w, h) => {
      // What closing the whole hairpin changes.
      const U = zipperEnergy(z, PAIRS) / 1000;
      const TS = (-T * zipperEntropy(z, PAIRS)) / 1000;
      const F = U + TS;
      const scale = (h / 2 - 34) / Math.max(1, Math.abs(U), Math.abs(TS));
      const base = h / 2;
      line(ctx, 10, base, w - 10, base, INK.axis, 1.5);
      signedBar(ctx, w * 0.2, base, U * scale, Math.min(54, w / 6), INK.energy, 'ΔU', fixed(U, 0));
      signedBar(ctx, w * 0.5, base, TS * scale, Math.min(54, w / 6), INK.entropy, '−TΔS', `+${fixed(TS, 0)}`);
      signedBar(ctx, w * 0.8, base, F * scale, Math.min(54, w / 6), INK.free, 'ΔF', `${F > 0 ? '+' : ''}${fixed(F, 1)}`);
      label(ctx, 'closing all ten pairs, kJ/mol', w / 2, 12, INK.dim, 'center');
    },
    [z, T],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[300px] w-full" role="img" aria-label="A hairpin of ten pairs zipping and unzipping, with a record of how many are closed." />
        <canvas ref={freeRef} className="h-[300px] w-full" role="img" aria-label="Free energy against the number of pairs closed, with the share of time spent at each." />
        <canvas ref={meltRef} className="h-[230px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Share of pairs closed against temperature. Drag to set the temperature." {...meltDrag} />
        <canvas ref={barsRef} className="h-[230px] w-full" role="img" aria-label="Energy, entropy and free energy changes on closing the hairpin." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 60)} onReset={() => ((sim.current = make(s.seed + 1)), redraw())}>
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast
          </ToggleButton>
          <ActionButton onClick={() => setHeat(Math.round(clamp(melt, T_MIN, T_MAX)))}>To the melting point</ActionButton>
          <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="Which curves to show" />
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Temperature" value={celsius} displayValue={`${celsius} °C`} min={T_MIN} max={T_MAX} onValueChange={setHeat} tone="rose" />
          <LabeledSlider label="Energy freed by closing a pair" value={energy} displayValue={`${fixed(energy, 1)} kJ/mol`} min={31} max={35} step={0.5} onValueChange={(v) => changeMolecule(() => setEnergy(v))} tone="orange" />
          <LabeledSlider label="Entropy given up by closing a pair" value={entropy} displayValue={`${entropy} J/(mol K)`} min={88} max={102} step={1} onValueChange={(v) => changeMolecule(() => setEntropy(v))} tone="violet" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withError(s.closed.mean, s.closed.error, (v) => `${fixed(100 * v, 1)}%`)} label={`of the pairs closed, measured; Boltzmann ${fixed(100 * exactClosed, 1)}%`} />
          <DemoStat value={`${fixed(melt, 1)} °C`} label="where ΔF = 0: total energy over total entropy" tone="teal" />
          <DemoStat value={`${fixed(free[PAIRS], 1)} kJ/mol`} label="F of the closed hairpin, less the open" tone="emerald" />
          <DemoStat value={`${fixed((free[PAIRS] * 1000) / (R_GAS * T), 1)}`} label="the same in units of kT per molecule" tone="emerald" />
        </div>
        <DemoCallout>
          {Math.abs(celsius - melt) < 1.5
            ? 'At the melting point the two valleys are equally deep. The hairpin does not sit half closed: it is mostly shut or mostly open, and hops.'
            : celsius < melt
              ? 'Cold: energy counts for more. Each pair closed gives heat to the surroundings, and the entropy that brings them, U/T, is worth more than the shapes the hairpin gives up.'
              : 'Warm: the same heat brings the surroundings less entropy, and the hairpin’s own shapes win. Nothing about the molecule has changed, only the exchange rate T.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.free}>free energy F = U − TS</Key>
          <Key colour={INK.energy}>energy U</Key>
          <Key colour={INK.entropy}>−TS</Key>
          <Key colour={INK.measured}>share of time, measured</Key>
          <Key colour={INK.exact} dashed>
            Boltzmann
          </Key>
        </Legend>
        <DemoNote>
          A toy DNA hairpin that zips from its loop, one pair at a time by Metropolis steps. The energy and entropy of a pair are typical of DNA; closing the loop costs a further {LOOP} J/(mol K), which is the hill. Each is taken not to depend on temperature. The picture’s
          wriggling is for show. Grey dots on the melting curve are averages left behind from temperatures you have been to.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
