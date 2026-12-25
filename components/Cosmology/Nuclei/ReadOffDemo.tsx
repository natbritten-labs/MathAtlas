'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { MEASURED } from '@/lib/cosmology/nuclei';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, layout, Legend, Stage, useTask, type Axes } from '../shared/kit';

const ETAS = Array.from({ length: 27 }, (_, i) => 10 ** (0 + (1.3 * i) / 26));
const X = { x: [1, 10 ** 1.3] as [number, number], logX: true, xTicks: [1, 2, 3, 5, 10, 20], left: 46 };
const sup = (n: number) => String(n).replace(/./g, (c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]));
const ROWS = [
  { key: 'helium', name: 'helium, share of the mass', colour: '#fde047', y: [0.21, 0.27], log: false, ticks: [0.21, 0.23, 0.25, 0.27], text: (v: number) => `${Math.round(100 * v)}%`, height: 130 },
  { key: 'deuterium', name: 'deuterium per hydrogen nucleus', colour: '#22d3ee', y: [2e-6, 1e-3], log: true, ticks: [1e-5, 1e-4, 1e-3], text: (v: number) => `10${sup(Math.round(Math.log10(v)))}`, height: 170 },
  { key: 'lithium', name: 'lithium per hydrogen nucleus', colour: '#a78bfa', y: [5e-11, 5e-9], log: true, ticks: [1e-10, 1e-9], text: (v: number) => `10${sup(Math.round(Math.log10(v)))}`, height: 150 },
] as const;
const axesOf = (i: number): Axes => {
  const r = ROWS[i];
  return { ...X, y: [r.y[0], r.y[1]], logY: r.log, yTicks: [...r.ticks], yText: r.text, yName: r.name, xText: i === 2 ? (v) => String(v) : () => '', xName: i === 2 ? 'protons and neutrons for every 10 billion photons' : '' };
};
/** Weigh the ordinary matter of the universe with three light elements. */
export function ReadOffDemo() {
  const [log, setLog] = useState(0.4);
  const [families, setFamilies] = useState(3);
  const { result, busy } = useTask('nuclei', { etas: ETAS, families }, String(families));
  const eta = 10 ** log;
  const curves = useMemo(() => ROWS.map((r) => (result ?? []).map((f, i) => [ETAS[i], f[r.key]] as [number, number])), [result]);
  const read = (i: number, l: number) => {
    const c = curves[i];
    if (!c.length) return NaN;
    const f = clamp((l / 1.3) * 26, 0, 25.999);
    const q = Math.floor(f);
    return c[q][1] ** (1 - (f - q)) * c[q + 1][1] ** (f - q);
  };
  const match = () => {
    let [lo, hi] = [0, 1.3];
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (read(1, m) > MEASURED.deuterium.value) lo = m;
      else hi = m;
    }
    setLog((lo + hi) / 2);
  };
  const [he, d, li] = [read(0, log), read(1, log), read(2, log)];
  const drag = (x: number, w: number, h: number) => setLog(clamp(Math.log10(layout(w, h, axesOf(0)).atX(x)), 0, 1.3));
  // Allow for errors of the reaction rates as well as of the measurement: 2.5% for deuterium.
  const dOk = Math.abs(d / MEASURED.deuterium.value - 1) < 0.05;
  const hOk = Math.abs(he - MEASURED.helium.value) < 0.004;
  return (
    <DemoFrame>
      <div className="px-2 pt-2">
        {ROWS.map((r, i) => (
          <Stage<true>
            key={r.key}
            label={`${r.name} against the amount of ordinary matter`}
            height={() => r.height + (i === 2 ? 26 : 0)}
            pointer={{ start: (x, _y, w, h) => (drag(x, w, h), true), move: (x, _y, _s, w, h) => drag(x, w, h) }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, axesOf(i));
              const m = MEASURED[r.key];
              const [y0, y1] = [c.Y(m.value - 2 * m.error), c.Y(m.value + 2 * m.error)];
              ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
              ctx.fillRect(c.left, Math.min(y0, y1) - 0.75, c.right - c.left, Math.abs(y0 - y1) + 1.5);
              ctx.fillStyle = 'rgba(52, 211, 153, 0.4)';
              ctx.fillRect(c.X(6.04), c.top, c.X(6.2) - c.X(6.04), c.bottom - c.top);
              if (curves[i].length) c.curve(curves[i], r.colour, 2.8);
              c.upright(eta, INK.here, [], 1.4);
              if (curves[i].length) c.dot(eta, read(i, log), r.colour, 5);
            }}
          />
        ))}
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data}>measured in old gas and old stars</Key>
          <Key colour={INK.standard}>from the microwave background</Key>
          <Key colour={INK.here}>your choice</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Protons and neutrons for every 10 billion photons" value={log} min={0} max={1.3} step={0.002} displayValue={fmt(eta, 2)} onValueChange={setLog} />
          <LabeledSlider label="Kinds of neutrino" value={families} min={1} max={6} step={1} onValueChange={setFamilies} />
        </div>
        <ActionButton disabled={!result || busy} onClick={match}>Read it off the deuterium</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={result ? `${fmt(100 * he, 1)}%` : '…'} label="helium; measured 24.6%" alarming={!!result && !hOk} />
          <DemoStat value={result ? `${fmt(d * 1e5, 2)}` : '…'} label="deuterium per 100,000; measured 2.53" alarming={!!result && !dOk} />
          <DemoStat value={result ? `${fmt(li * 1e10, 1)}` : '…'} label="lithium per 10 billion; measured 1.6" alarming={!!result && li > 2.6e-10} />
          <DemoStat value={`${fmt((100 * eta) / 273.6 / 0.6736 ** 2, 1)}%`} label="of the critical density is then ordinary matter" />
        </div>
        <Callout>
          {!result ? 'Cooking 27 universes…' : dOk && hOk ? <>Two elements agree, and so does the green line, which comes from sound waves in the microwave background 380,000 years later. Ordinary matter makes up only about 5% of the critical density. Lithium does not fit: there should be {fmt(li / MEASURED.lithium.value, 1)} times more than old stars show. Nobody is sure why.</> : dOk ? <>The deuterium is right, but with {families} kinds of neutrino there is too {he > MEASURED.helium.value ? 'much' : 'little'} helium. The first second votes for three.</> : d > MEASURED.deuterium.value ? <>Too much deuterium is left over. In thin matter its nuclei cannot find each other to finish the job. Go denser.</> : <>Too little deuterium: in matter this dense nearly all of it burned to helium. Go thinner.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Helium: the LBT survey of metal-poor galaxies, 2026. Deuterium: R. Cooke and colleagues, 2018, in gas in front of quasars. Lithium: old stars in the halo of our galaxy. Bands show two standard errors. How fast the nuclei fuse is known to a few percent: with the newest rates there would be 1 to 3% less deuterium than here, and the match would be a little worse.</p>
      </DemoControls>
    </DemoFrame>
  );
}
