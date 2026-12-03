'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { temperatureOf } from '@/lib/thermo/gas';
import { type ContactRig, createContactRig, sharedTemperature, stepContact } from '@/lib/thermo/kinetic';
import { discEntropyGain } from '@/lib/thermo/entropy';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { drawBox, drawDiscs, fitFrame, line, useGasLoop, useVisible } from '../Gas/shared';
import { signedSig } from './shared';

/** A hot gas and a cold gas with a conducting wall of atoms between: the entropy account, kept collision by collision. */

const SIZES = [
  { value: 6, label: '6' },
  { value: 40, label: '40' },
  { value: 120, label: '120' },
];
const SAMPLE = 0.08;
const WALL_ATOMS = 16;

interface Row {
  t: number;
  a: number;
  b: number;
  wall: number;
}
interface Sim {
  rig: ContactRig;
  wallStart: number;
  next: number;
  rows: Row[];
  high: number;
  dip: number;
}

const totalOf = (r: Row) => r.a + r.b + r.wall;

function makeSim(n: number, tA: number, tB: number, seed: number): Sim {
  const radius = n > 60 ? 0.011 : 0.014;
  const rig = createContactRig(
    { n, mass: 1, radius, temperature: tA, width: 0.8 },
    { n, mass: 1, radius, temperature: tB, width: 0.8 },
    'conducting',
    seed,
  );
  const wallStart = temperatureOf(rig.gas, (i) => rig.gas.kind[i] === 2);
  return { rig, wallStart, next: 0, rows: [{ t: 0, a: 0, b: 0, wall: 0 }], high: 0, dip: 0 };
}

export function TwoGasesPanel() {
  const [n, setN] = useState(40);
  const [tA, setTA] = useState(3);
  const [tB, setTB] = useState(0.5);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const seed = useRef(3);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(n, tA, tB, seed.current);
  const s = ref.current;

  const step = (h: number) => {
    stepContact(s.rig, h);
    const { gas } = s.rig;
    if (gas.t < s.next) return;
    s.next = gas.t + SAMPLE * (1 - 1e-9);
    const row = {
      t: gas.t,
      a: discEntropyGain(n, temperatureOf(gas, (i) => gas.kind[i] === 0), tA),
      b: discEntropyGain(n, temperatureOf(gas, (i) => gas.kind[i] === 1), tB),
      wall: discEntropyGain(WALL_ATOMS, temperatureOf(gas, (i) => gas.kind[i] === 2), s.wallStart),
    };
    s.rows.push(row);
    if (s.rows.length > 900) s.rows.splice(0, 100);
    s.high = Math.max(s.high, totalOf(row));
    s.dip = Math.max(s.dip, s.high - totalOf(row));
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1);
  const rebuild = (count: number, hot: number, cold: number) => {
    seed.current += 2;
    ref.current = makeSim(count, hot, cold, seed.current);
    setRunning(true);
    redraw();
  };

  const { gas } = s.rig;
  const last = s.rows[s.rows.length - 1];
  const final = sharedTemperature(n, tA, n, tB);
  const predicted = discEntropyGain(n, final, tA) + discEntropyGain(n, final, tB);

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = fitFrame(gas.width, 1, 10, 24, w - 20, h - 32);
      drawBox(ctx, frame, 0, s.rig.from, 1);
      drawBox(ctx, frame, s.rig.to, gas.width, 1);
      drawDiscs(ctx, gas, frame, Math.sqrt(2 * Math.max(tA, tB)) * 0.8);
      label(ctx, `gas A, T = ${fixed(temperatureOf(gas, (i) => gas.kind[i] === 0), 2)}`, frame.x, 12, INK.text, 'left');
      label(ctx, `gas B, T = ${fixed(temperatureOf(gas, (i) => gas.kind[i] === 1), 2)}`, frame.x + gas.width * frame.scale, 12, INK.text, 'right');
    },
    [tick, n, tA, tB],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(16, gas.t);
      const t0 = Math.max(0, t1 - 50);
      const gains = [discEntropyGain(n, final, tA), discEntropyGain(n, final, tB), predicted];
      const pad = 4 + 0.12 * Math.max(...gains.map(Math.abs));
      const lo = Math.min(0, ...gains) - pad;
      const hi = Math.max(0, ...gains) + pad;
      const plot = makePlot(w, h, [t0, t1], [lo, hi], { left: 58, right: 16, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), niceTicks(lo, hi, 5), { xLabel: 'time', yLabel: 'entropy gained, k', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      line(ctx, plot.left, plot.y(predicted), plot.left + plot.width, plot.y(predicted), INK.exact, 1.5, [6, 4]);
      const rows = s.rows.filter((r) => r.t >= t0);
      drawCurve(ctx, plot, rows.map((r) => [r.t, r.wall]), INK.muted, 1.25);
      drawCurve(ctx, plot, rows.map((r) => [r.t, r.a]), INK.hot, 1.75);
      drawCurve(ctx, plot, rows.map((r) => [r.t, r.b]), INK.cold, 1.75);
      drawCurve(ctx, plot, rows.map((r) => [r.t, totalOf(r)]), INK.entropy, 2.5);
    },
    [tick, n, tA, tB],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={boxRef} className="h-[210px] w-full sm:h-[290px]" role="img" aria-label="Two gases of discs with a wall of jiggling atoms between them" />
        <canvas ref={chartRef} className="h-[250px] w-full" role="img" aria-label={`Entropy gained by each gas against time. Total so far ${fixed(totalOf(last), 1)} k, predicted ${fixed(predicted, 1)} k.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={() => rebuild(n, tA, tB)} resetLabel="Start again" />
          <OptionGroup
            options={SIZES}
            value={n}
            onValueChange={(v) => {
              setN(v);
              rebuild(v, tA, tB);
            }}
            aria-label="Discs in each gas"
          />
          <span className="text-xs text-muted-foreground">discs in each gas</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Gas A: starting temperature" value={tA} displayValue={fixed(tA, 1)} min={0.3} max={4} step={0.1} tone="rose" onValueChange={(v) => { setTA(v); rebuild(n, v, tB); }} />
          <LabeledSlider label="Gas B: starting temperature" value={tB} displayValue={fixed(tB, 1)} min={0.3} max={4} step={0.1} tone="blue" onValueChange={(v) => { setTB(v); rebuild(n, tA, v); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${signedSig(last.a, 3)} k`} label="gained by gas A" tone="rose" />
          <DemoStat value={`${signedSig(last.b, 3)} k`} label="gained by gas B" tone="blue" />
          <DemoStat value={`${signedSig(totalOf(last), 3)} k`} label={`total, with the wall’s ${signedSig(last.wall, 2)} k; ${fixed(predicted, 1)} predicted, about 1 k below it on average`} tone="violet" />
          <DemoStat value={`${fixed(s.dip, 1)} k`} label="furthest the total has slipped back below its highest so far" />
        </div>
        <DemoCallout>
          {n <= 6
            ? 'With a handful of discs there are only about 4 k to gain, and the total slips back by several k now and then. Nothing is broken: a slip of 4 k has odds of about e⁻⁴, one look in fifty. A law about overwhelming odds says little when the odds are not overwhelming.'
            : 'The total climbs, then stays about k below its top on average, whatever the number of discs; a slip of 4 k turns up in one look out of fifty (e⁻⁴). Here the climb is tens of k. For a thimbleful of air it would be of the order of 10¹⁹ k, and the ripple would still be about one.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.hot}>gas A</Key>
          <Key colour={INK.cold}>gas B</Key>
          <Key colour={INK.muted}>the wall’s atoms</Key>
          <Key colour={INK.entropy}>total</Key>
          <Key colour={INK.exact} dashed>
            predicted total at one shared temperature
          </Key>
        </Legend>
        <DemoNote>
          Flat gas, k = 1: a disc carries kT of energy, so N discs at a fixed area gain N ln(T/T at the start); in three dimensions it would be 3/2 of that. T is read
          from the energy of each gas at each instant, as if each were always in equilibrium with itself. The wall is 16 atoms of mass 2 in cages, with a temperature
          and an entropy of their own, starting at the average. Elastic collisions, nothing rescaled.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
