'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { atpFree, molarThermal, raisedShare, stepUphill, storedFree, type Uphill } from '@/lib/thermo/free-energy';
import { line, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, arrow, disc, drawCurve, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';

/** An uphill change, driven by splitting ATP: only if the two happen as one step. */

const KELVIN = 310;
const N = 160;
const SPAN = 480;
const LINKED = [
  { value: 'apart', label: 'Two separate reactions' },
  { value: 'linked', label: 'One linked reaction' },
] as const;
type Linked = (typeof LINKED)[number]['value'];

const TASKS = [
  { name: 'Put a phosphate on glucose', rise: 13.8 },
  { name: 'Make glutamine', rise: 14.2 },
] as const;

function make(rise: number, seed: number) {
  const raised = Math.round(N * raisedShare(rise, 0, false, KELVIN));
  const u: Uphill = { n: N, raised, spent: 0, rng: makeRng(seed) };
  return { seed, u, history: [] as number[], place: Array.from({ length: N }, (_, i) => (i < raised ? 1 : 0)) };
}

/** A concentration in mmol/l from a slider in powers of ten. */
const milli = (log: number) => 10 ** log;

export function FuelPanel() {
  const [linked, setLinked] = useState<Linked>('linked');
  const [rise, setRise] = useState(13.8);
  const [logAtp, setLogAtp] = useState(0.7);
  const [logAdp, setLogAdp] = useState(-0.3);
  const [logP, setLogP] = useState(0.7);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(13.8, 1);
  const s = sim.current;
  const { u } = s;

  const fuel = atpFree(milli(logAtp) / 1000, milli(logAdp) / 1000, milli(logP) / 1000, KELVIN);
  const coupled = linked === 'linked';
  const net = rise + (coupled ? fuel : 0);
  const step = (h: number) => {
    stepUphill(u, rise, fuel, coupled, KELVIN, h, 0.9);
    s.history.push(u.raised / N);
    if (s.history.length > SPAN) s.history.shift();
    // Ease each dot of the picture towards its level.
    for (let i = 0; i < N; i++) s.place[i] += ((i < u.raised ? 1 : 0) - s.place[i]) * 0.2;
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1, 1 / 60);
  const restart = (r = rise) => {
    sim.current = make(r, s.seed + 1);
    redraw();
  };

  const RT = molarThermal(KELVIN);
  const stored = storedFree(N, u.raised, rise, KELVIN);
  const paid = (Math.max(0, u.spent) / N) * -fuel;
  const want = raisedShare(rise, fuel, coupled, KELVIN);

  const TOP = 76;
  const geometry = (h: number) => ({ zero: h - 34, unit: (h - 70) / TOP });
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const { zero, unit } = geometry(h);
      const y = (kJ: number) => zero - kJ * unit;
      const x0 = 50;
      const width = Math.max(60, w * 0.5 - 60);
      for (const v of [0, 20, 40, 60]) {
        line(ctx, 40, y(v), w - 8, y(v), INK.grid);
        label(ctx, String(v), 34, y(v), INK.dim, 'right');
      }
      label(ctx, 'kJ/mol', 8, 12, INK.dim);
      line(ctx, x0, y(0), x0 + width, y(0), INK.energy, 3);
      line(ctx, x0, y(rise), x0 + width, y(rise), INK.energy, 3);
      label(ctx, 'raised', x0 + width, y(rise) - 34, INK.energy, 'right');
      label(ctx, 'lowered', x0 + width, y(0) + 14, INK.energy, 'right');
      for (let i = 0; i < N; i++) {
        const px = x0 + 5 + ((i * 37) % N) * ((width - 10) / N);
        const level = y(rise * s.place[i]);
        disc(ctx, px, level - 6 - ((i * 13) % 5) * 5, 2.6, INK.work);
      }
      // What an ATP is worth, as a fall of its own, drawn to the same scale.
      const fx = w * 0.72;
      const drop = -fuel;
      const start = Math.max(0, drop);
      line(ctx, fx - 34, y(start), fx + 34, y(start), INK.free, 3);
      line(ctx, fx - 34, y(start - drop), fx + 34, y(start - drop), INK.free, 3);
      label(ctx, 'ATP + water', fx, y(start) - 12, INK.free, 'center');
      label(ctx, 'ADP + phosphate', fx, y(start - drop) + 14, INK.free, 'center');
      arrow(ctx, fx, y(start) + 4, 0, drop * unit - 8, INK.free, 4);
      if (coupled) {
        arrow(ctx, fx + 26, y(0) - 4, 0, -rise * unit + 8, INK.energy, 4);
        line(ctx, x0 + width + 6, y(rise), fx + 26, y(rise), INK.energy, 1.25, [4, 4]);
      } else {
        label(ctx, 'heat', fx + 14, y(drop / 2), INK.hot);
      }
    },
    [tick, linked, rise, fuel],
  );
  const drag = useDrag((_, py) => {
    const el = pictureRef.current;
    if (!el) return;
    const { zero, unit } = geometry(el.clientHeight);
    setRise(Math.round(clamp((zero - py) / unit, 0, 60) * 5) / 5);
  });

  const historyRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, SPAN / 60], [0, 1], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8], [0, 0.5, 1], { xLabel: 'seconds shown', yLabel: 'share raised' });
      line(ctx, plot.left, plot.y(want), plot.left + plot.width, plot.y(want), INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, s.history.map((v, i) => [i / 60, v]), INK.measured, 2);
    },
    [tick, want],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[320px] w-full cursor-ns-resize touch-none" role="img" aria-label="Molecules at a low and a high level, beside the drop of one ATP. Drag up or down to move the high level." {...drag} />
        <canvas ref={historyRef} className="h-[230px] w-full md:h-[320px]" role="img" aria-label="Share of the molecules raised, over the last few seconds, with the prediction." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={() => restart()}>
          <OptionGroup options={LINKED} value={linked} onValueChange={(v) => (setLinked(v), restart())} aria-label="Whether the reactions are linked" />
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Height of the hill</span>
          <OptionGroup options={TASKS.map((t) => ({ value: t.rise, label: `${t.name}, +${t.rise}` }))} value={rise} onValueChange={(r) => (setRise(r), restart(r))} aria-label="Which uphill change" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Free energy to raise one (standard)" value={rise} displayValue={`+${fixed(rise, 1)} kJ/mol`} min={0} max={60} step={0.2} onValueChange={setRise} tone="orange" />
          <LabeledSlider label="ATP" value={logAtp} displayValue={`${sig(milli(logAtp), 2)} mmol/l`} min={-2} max={1} step={0.05} onValueChange={setLogAtp} tone="emerald" />
          <LabeledSlider label="ADP" value={logAdp} displayValue={`${sig(milli(logAdp), 2)} mmol/l`} min={-2} max={1} step={0.05} onValueChange={setLogAdp} tone="emerald" />
          <LabeledSlider label="Phosphate" value={logP} displayValue={`${sig(milli(logP), 2)} mmol/l`} min={-1} max={1.3} step={0.05} onValueChange={setLogP} tone="emerald" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(fuel, 1)} kJ/mol`} label="splitting ATP at these concentrations; −30.5 under standard conditions" tone="emerald" />
          <DemoStat value={`${net > 0 ? '+' : ''}${fixed(net, 1)} kJ/mol`} label={coupled ? 'the linked reaction, both together' : 'the uphill reaction, on its own'} tone={net > 0 ? 'rose' : 'emerald'} />
          <DemoStat value={`${fixed((100 * u.raised) / N, 1)}%`} label={`raised now; expected ${fixed(100 * want, want < 0.01 ? 2 : 1)}% ± ${fixed(100 * Math.sqrt((want * (1 - want)) / N), 1)}`} />
          <DemoStat value={`${fixed(stored, 1)} of ${fixed(paid, 1)}`} label={`kJ stored, of what ATP has paid (${Math.max(0, u.spent)} split), per mole of molecules`} tone="amber" />
        </div>
        <DemoCallout>
          {!coupled
            ? 'The ATP is split and its free energy goes as heat, right beside the molecules that need it, and they stay at the bottom. Heat at one temperature cannot be turned into a lift. Link the two.'
            : net < -2 * RT
              ? 'Linked, the two are one reaction, and its total is downhill. No law is broken: the part that goes up is paid for by the part that comes down, and what is left over is the price of its going at all.'
              : net > 2 * RT
                ? 'The hill is now higher than one ATP is worth here. Linked or not, it will not go; a cell in this state would have to spend two.'
                : 'Nearly balanced: the linked reaction runs both ways, and where molecules come down they make ATP. Cells make theirs like this, with protons coming down instead.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.work}>molecules ({N})</Key>
          <Key colour={INK.energy}>the hill to climb</Key>
          <Key colour={INK.free}>fall in free energy of one ATP</Key>
          <Key colour={INK.exact} dashed>
            expected share
          </Key>
        </Legend>
        <DemoNote>
          At 37 °C, where RT is {fixed(RT, 2)} kJ/mol. The cell is taken to keep the concentrations as set however much is used; those at the start are typical of one. Molecules go up and down one at a time, at rates whose ratio is fixed by the free energy. Unlinked, ATP is split at a
          pace chosen for the film.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
