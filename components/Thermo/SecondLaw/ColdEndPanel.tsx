'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Body, bulkCapacity, bulkEnergy, bulkEntropy, countedCapacity, entropyOf, slopeOf, temperatureAt } from '@/lib/thermo/entropy';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { useDrag } from './shared';

/** Energy, entropy and heat capacity against temperature, all read off one count of arrangements. */

const T_MAX = 2.5;
/** Quantum of vibration of diamond, over k: the temperature Einstein fitted in 1907. */
const DIAMOND = 1320;
const KINDS: { value: Body['kind']; label: string }[] = [
  { value: 'solid', label: 'Solid of oscillators' },
  { value: 'spins', label: 'Spins in a field' },
];
const SIZES = [
  { value: 10, label: '10' },
  { value: 100, label: '100' },
  { value: 1000, label: '1000' },
];
const MARGIN = { left: 52, right: 16, top: 14, bottom: 38 };

interface Point {
  u: number;
  T: number;
  S: number;
  C: number;
}

/** Counted values for one body, thinned to a readable number of dots. */
function countBody(body: Body): Point[] {
  const all: Point[] = [];
  const top = body.kind === 'spins' ? Math.floor(body.n / 2) - 1 : 4 * body.n;
  for (let q = 1; q <= top; q++) {
    const T = temperatureAt(body, q);
    if (!(T > 0) || T > T_MAX) break;
    all.push({ u: q / body.n, T, S: entropyOf(body, q) / body.n, C: q > 1 ? countedCapacity(body, q) : NaN });
  }
  const out: Point[] = [];
  let last = -1;
  for (const p of all) {
    if (p.T - last < 0.05) continue;
    out.push(p);
    last = p.T;
  }
  return out;
}

export function ColdEndPanel() {
  const [kind, setKind] = useState<Body['kind']>('solid');
  const [n, setN] = useState(100);
  const [T, setT] = useState(0.6);
  const body: Body = useMemo(() => ({ kind, n }), [kind, n]);
  const points = useMemo(() => countBody(body), [body]);
  const solid = kind === 'solid';
  const units = solid ? 'oscillator' : 'spin';

  const charts = [
    { name: 'energy', yLabel: `energy per ${units}, quanta`, max: solid ? 2.2 : 0.5, bulk: (t: number) => bulkEnergy(kind, t), dot: (p: Point) => p.u, colour: INK.energy },
    { name: 'heat capacity', yLabel: `heat capacity per ${units}, k`, max: solid ? 1.2 : 0.55, bulk: (t: number) => bulkCapacity(kind, t), dot: (p: Point) => p.C, colour: INK.other },
    { name: 'entropy', yLabel: `entropy per ${units}, k`, max: solid ? 2.2 : 0.75, bulk: (t: number) => bulkEntropy(kind, bulkEnergy(kind, t)), dot: (p: Point) => p.S, colour: INK.entropy },
  ];
  const plotFor = (w: number, h: number, max: number) => makePlot(w, h, [0, T_MAX], [0, max], MARGIN);
  const draw = (which: number) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const c = charts[which];
    const plot = plotFor(w, h, c.max);
    drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2, 2.5], niceTicks(0, c.max, 4), { xLabel: 'temperature, quanta per k', yLabel: c.yLabel, fmtX: (v) => fixed(v, 1), fmtY: (v) => fixed(v, 1) });
    line(ctx, plot.x(T), plot.top, plot.x(T), plot.top + plot.height, INK.accentSoft, 2);
    const curve = Array.from({ length: 251 }, (_, i): [number, number] => [Math.max(0.004, (i / 250) * T_MAX), c.bulk(Math.max(0.004, (i / 250) * T_MAX))]);
    drawCurve(ctx, plot, curve, INK.exact, 1.75, [6, 4]);
    for (const p of points) {
      const y = c.dot(p);
      if (Number.isFinite(y) && y <= c.max) disc(ctx, plot.x(p.T), plot.y(y), 3, c.colour);
    }
    disc(ctx, plot.x(T), plot.y(Math.min(c.max, c.bulk(T))), 5.5, INK.accent);
  };
  const deps = [kind, n, T];
  const eRef = useCanvas(draw(0), deps);
  const cRef = useCanvas(draw(1), deps);
  const sRef = useCanvas(draw(2), deps);
  const onDrag = (x: number) => {
    const el = eRef.current;
    if (el) setT(clamp(Math.round(plotFor(el.clientWidth, el.clientHeight, 1).xInv(x) * 100) / 100, 0.05, T_MAX));
  };
  const drag = useDrag(onDrag);

  const uMax = solid ? 1 : 0.5;
  const slopeRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, uMax], [0, 8], MARGIN);
      drawAxes(ctx, plot, niceTicks(0, uMax, 5), [0, 2, 4, 6, 8], { xLabel: `energy per ${units}, quanta`, yLabel: 'slope, 1/T', fmtX: (v) => fixed(v, 1) });
      const curve = Array.from({ length: 300 }, (_, i): [number, number] => {
        const u = uMax * ((i + 0.05) / 300) ** 2;
        return [u, Math.log(solid ? (1 + u) / u : (1 - u) / u)];
      });
      drawCurve(ctx, plot, curve, INK.exact, 1.75, [6, 4]);
      for (let i = 0; i < 40; i++) {
        const q = Math.round((i / 39) ** 2 * uMax * n);
        disc(ctx, plot.x(q / n), plot.y(slopeOf(body, q)), 3, INK.entropy);
      }
      const first = Math.log(n);
      disc(ctx, plot.x(0), plot.y(first), 5, INK.accent);
      label(ctx, `the first quantum: ln ${n} = ${fixed(first, 2)}`, plot.x(0) + 12, plot.y(first), INK.accent, 'left');
    },
    [kind, n],
  );

  const u = bulkEnergy(kind, T);
  return (
    <div>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={eRef} className="h-[220px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`Energy per ${units} against temperature: flat near zero, then rising.`} {...drag} />
        <canvas ref={cRef} className="h-[220px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`Heat capacity per ${units} against temperature: it vanishes towards zero.`} {...drag} />
        <canvas ref={sRef} className="h-[220px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`Entropy per ${units} against temperature: it falls to zero at zero.`} {...drag} />
        <canvas ref={slopeRef} className="h-[220px] w-full" role="img" aria-label="Slope of entropy against energy, climbing without limit as the energy goes to zero." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <OptionGroup options={KINDS} value={kind} onValueChange={setKind} aria-label="What is being cooled" />
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            counted for
            <OptionGroup options={SIZES} value={n} onValueChange={setN} aria-label="Number of units counted" />
            {solid ? 'oscillators' : 'spins'}
          </span>
        </div>
        <LabeledSlider label="Temperature" value={T} displayValue={`${fixed(T, 2)} quanta per k`} min={0.05} max={T_MAX} step={0.01} onValueChange={setT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(u, 3)} quanta`} label={`energy per ${units}`} tone="orange" />
          <DemoStat value={`${sig(bulkCapacity(kind, T), 3)} k`} label={`heat capacity per ${units}`} />
          <DemoStat value={`${sig(bulkEntropy(kind, u), 3)} k`} label={`entropy per ${units}`} tone="violet" />
          <DemoStat value={`${fixed(T * DIAMOND, 0)} K`} label="the same temperature in diamond, whose quantum is about 1320 K times k" />
        </div>
        <DemoCallout>
          {T < 0.22 ? (
            <>
              Hardly any {units} holds a quantum. There is one arrangement with no energy at all, so the entropy is ln 1 = 0. Here the slope is enormous: the last
              few quanta are worth so much entropy to the body that nothing gives them up willingly, and absolute zero can be approached but not reached.
            </>
          ) : solid ? (
            <>
              No formula for heat capacity was put in. Count the arrangements, take the slope, and turn 1/T into T: the capacity comes out, levelling at k per
              oscillator when hot and freezing out when kT falls below the size of a quantum.
            </>
          ) : (
            <>
              Spins can hold only so much, so their heat capacity makes a bump and falls away again when hot: half of them are up already, and there is hardly any more to take in.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>energy, counted</Key>
          <Key colour={INK.other}>heat capacity, counted</Key>
          <Key colour={INK.entropy}>entropy and its slope, counted</Key>
          <Key colour={INK.exact} dashed>
            formula for a large body
          </Key>
        </Legend>
        <DemoNote>
          Drag across the first three charts to set the temperature. Dots come from exact counts for a body of the size chosen: T is 1/slope, and the heat capacity is the
          energy step divided by the step in T. Ten units hardly have a temperature, and their dots miss the curve; a thousand sit on it. For a body of N units the
          first quantum is worth k ln N, so the slope at zero has no limit as the body grows. Figures beneath the charts are the large-body formulas. “Spins” means spins of
          positive temperature.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
