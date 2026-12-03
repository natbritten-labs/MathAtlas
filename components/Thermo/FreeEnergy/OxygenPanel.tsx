'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { SITES, groupFilled, groupHill, helpForHill, hill, langmuir, stepGroups } from '@/lib/thermo/free-energy';
import { RunningMean } from '@/lib/thermo/kinetic';
import { withError } from '../Boltzmann/shared';
import { errorDot, line, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';

/** Oxygen caught by sites on their own, and by four sites that help one another. */

const HALF_ONE = 0.37; // kPa, myoglobin
const HALF_FOUR = 3.5; // kPa, haemoglobin
const LUNGS = 13.3;
const TISSUE = 5.3;
const MUSCLE = 2.7;
const GROUPS = 60;
const HELP = helpForHill(2.8);
const MAX = 15;
const ONE = INK.hot;
const FOUR = INK.pressure;

function make(seed: number) {
  return { seed, rng: makeRng(seed), ones: new Uint8Array(GROUPS * SITES), fours: new Uint8Array(GROUPS * SITES), one: new RunningMean(), four: new RunningMean(), wait: 60 };
}
const filled = (a: Uint8Array) => a.reduce((sum, v) => sum + v, 0) / a.length;

export function OxygenPanel() {
  const [p, setP] = useState(TISSUE);
  const [help, setHelp] = useState(HELP);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(3);
  const s = sim.current;

  const step = () => {
    stepGroups(s.ones, p, HALF_ONE, 0, 60, s.rng);
    stepGroups(s.fours, p, HALF_FOUR, help, 60, s.rng);
    if (s.wait > 0) s.wait--;
    else {
      s.one.add(filled(s.ones));
      s.four.add(filled(s.fours));
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1, 1 / 60);
  const afresh = () => {
    s.one = new RunningMean();
    s.four = new RunningMean();
    s.wait = 60;
    redraw();
  };
  const setPressure = (v: number) => {
    setP(v);
    afresh();
  };

  const exactOne = langmuir(p, HALF_ONE);
  const exactFour = groupFilled(p, HALF_FOUR, help);
  const inLungs = useMemo(() => [langmuir(LUNGS, HALF_ONE), groupFilled(LUNGS, HALF_FOUR, help)], [help]);

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const columns = 20;
      const pitch = Math.min(30, (w - 20) / columns);
      const x0 = (w - pitch * columns) / 2;
      const r = pitch * 0.2;
      const site = (x: number, y: number, taken: number, colour: string) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.stroke();
        if (taken) disc(ctx, x, y, r, colour);
      };
      label(ctx, 'one site each (as myoglobin)', 10, 14, ONE);
      const rows = 4;
      for (let i = 0; i < Math.min(80, s.ones.length); i++) {
        site(x0 + ((i % columns) + 0.5) * pitch, 34 + Math.floor(i / columns) * pitch * 0.72, s.ones[i], ONE);
      }
      const top = 34 + rows * pitch * 0.72 + 12;
      label(ctx, 'four sites that help one another (as haemoglobin)', 10, top, FOUR);
      const room = h - top - 22;
      const across = columns / 2;
      const down = Math.min(GROUPS / across, Math.max(1, Math.floor(room / (pitch * 1.45))));
      for (let g = 0; g < across * down; g++) {
        const gx = x0 + ((g % across) + 0.5) * pitch * 2;
        const gy = top + 18 + (Math.floor(g / across) + 0.45) * pitch * 1.45;
        ctx.fillStyle = INK.panel;
        ctx.fillRect(gx - pitch * 0.62, gy - pitch * 0.55, pitch * 1.24, pitch * 1.1);
        for (let k = 0; k < SITES; k++) site(gx + ((k % 2) - 0.5) * pitch * 0.55, gy + (Math.floor(k / 2) - 0.5) * pitch * 0.5, s.fours[g * SITES + k], FOUR);
      }
    },
    [tick],
  );

  const chartPlot = (w: number, h: number) => makePlot(w, h, [0, MAX], [0, 1], { left: 56, right: 14, top: 14, bottom: 38 });
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = chartPlot(w, h);
      drawAxes(ctx, plot, [0, 3, 6, 9, 12, 15], [0, 0.25, 0.5, 0.75, 1], { xLabel: 'oxygen pressure, kPa (drag)', yLabel: 'share of sites taken', fmtY: (v) => fixed(v, 2) });
      const along = Array.from({ length: 151 }, (_, i) => (MAX * i) / 150);
      drawCurve(ctx, plot, along.map((x) => [x, langmuir(x, HALF_ONE)]), ONE, 2, [6, 4]);
      drawCurve(ctx, plot, along.map((x) => [x, hill(x, HALF_FOUR, 2.8)]), INK.muted, 3, [2, 3]);
      drawCurve(ctx, plot, along.map((x) => [x, groupFilled(x, HALF_FOUR, help)]), FOUR, 2, [6, 4]);
      for (const [x, name] of [
        [LUNGS, 'lungs'],
        [TISSUE, 'body at rest'],
      ] as const) {
        line(ctx, plot.x(x), plot.top, plot.x(x), plot.top + plot.height, INK.grid, 2);
        label(ctx, name, plot.x(x) - 4, plot.top + plot.height - 12, INK.dim, 'right');
      }
      line(ctx, plot.x(p), plot.top, plot.x(p), plot.top + plot.height, INK.accent, 2);
      errorDot(ctx, plot, p, s.one.mean, s.one.error, ONE, 5);
      errorDot(ctx, plot, p, s.four.mean, s.four.error, FOUR, 5);
    },
    [tick, p, help],
  );
  const drag = useDrag((px) => {
    const el = chartRef.current;
    if (el) setPressure(Math.round(clamp(chartPlot(el.clientWidth, el.clientHeight).xInv(px), 0.1, MAX) * 10) / 10);
  });

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[300px] w-full md:h-[340px]" role="img" aria-label="Binding sites, empty or taken: single ones, and groups of four." />
        <canvas ref={chartRef} className="h-[280px] w-full cursor-ew-resize touch-pan-y md:h-[340px]" role="img" aria-label="Share of sites taken against oxygen pressure. Drag to set the pressure." {...drag} />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 30)} onReset={() => ((sim.current = make(s.seed + 1)), redraw())}>
          <ActionButton onClick={() => setPressure(LUNGS)}>Lungs</ActionButton>
          <ActionButton onClick={() => setPressure(TISSUE)}>Body at rest</ActionButton>
          <ActionButton onClick={() => setPressure(MUSCLE)}>Hard work</ActionButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Oxygen pressure" value={p} displayValue={`${fixed(p, 1)} kPa`} min={0.1} max={MAX} step={0.1} onValueChange={setPressure} />
          <LabeledSlider
            label="How much each taken pair helps"
            value={help}
            displayValue={`${fixed(help, 2)} kT (Hill ${fixed(groupHill(help), 1)})`}
            min={0}
            max={3}
            step={0.05}
            onValueChange={(v) => {
              setHelp(v);
              afresh();
            }}
            tone="fuchsia"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withError(s.one.mean, s.one.error, (v) => `${fixed(100 * v, 1)}%`)} label={`single sites taken; Langmuir ${fixed(100 * exactOne, 1)}%`} tone="rose" />
          <DemoStat value={withError(s.four.mean, s.four.error, (v) => `${fixed(100 * v, 1)}%`)} label={`of the fours taken; exact ${fixed(100 * exactFour, 1)}%`} tone="fuchsia" />
          <DemoStat value={`${fixed(100 * Math.max(0, inLungs[0] - exactOne), 0)}%`} label="of a load from the lungs let go here, by single sites" tone="rose" />
          <DemoStat value={`${fixed(100 * Math.max(0, inLungs[1] - exactFour), 0)}%`} label="let go here by the fours" tone="fuchsia" />
        </div>
        <DemoCallout>
          {help < 0.2
            ? 'Without help, four sites together are only four single sites. To carry oxygen you want full in the lungs and empty in the muscle, and one curve of this shape cannot be both.'
            : `Each oxygen already held makes the next cheaper, so the fours fill nearly all at once. Going from the lungs to here, they let go ${fixed(100 * Math.max(0, inLungs[1] - exactFour), 0)}% of a full load. The single site grips far too well to be a carrier, and makes a good store.`}
        </DemoCallout>
        <Legend>
          <Key colour={ONE}>single site: p/(p + p½)</Key>
          <Key colour={FOUR}>four that help</Key>
          <Key colour={INK.muted} dashed>
            Hill’s curve, n = 2.8, as measured for haemoglobin
          </Key>
        </Legend>
        <DemoNote>
          Half-filling pressures of {fixed(HALF_ONE, 2)} kPa and {fixed(HALF_FOUR, 1)} kPa, about those of myoglobin and of haemoglobin in blood. A site’s chance of being taken is set by the oxygen’s chemical potential, kT ln p plus a constant, against its binding energy. The four-site model is a toy, with every
          taken pair lower in energy by the same amount; in the protein the help comes from a change of shape. At the default, {fixed(HELP, 2)} kT, its steepness at half filling is Hill’s 2.8.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
