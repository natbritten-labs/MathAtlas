'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { createEscape, diffusionTime, meanWithError, stepEscape } from '@/lib/thermo/brownian';
import { line, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { durationText, lengthText, powerTicks } from './shared';

/** How long diffusion takes to cross a distance, beside being carried by a flow. */

const SPECIES = [
  { value: 2e-9, label: 'oxygen in water' },
  { value: 7e-11, label: 'haemoglobin in water' },
  { value: 2e-5, label: 'oxygen in air' },
];
const PLACES: [number, string][] = [
  [2e-8, 'gap between nerve cells'],
  [1e-6, 'bacterium'],
  [1e-5, 'cell'],
  [1e-3, 'flea'],
  [1, 'child'],
];
const WALKERS = 300;
const RANGE: [number, number] = [-8.5, 1];

export function HowLongPanel() {
  const [logL, setLogL] = useState(-5);
  const [D, setD] = useState(2e-9);
  const [logV, setLogV] = useState(-3);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const sim = useRef<{ escape: ReturnType<typeof createEscape>; times: number[]; seed: number; pause: number } | null>(null);
  sim.current ??= { escape: createEscape(WALKERS, 1), times: [], seed: 1, pause: 0 };
  const s = sim.current;

  const L = 10 ** logL;
  const v = 10 ** logV;
  const t = diffusionTime(L, D);
  const carried = L / v;
  const crossing = (2 * D) / v;

  useAnimationLoop((dt) => {
    if (s.escape.inside === 0) {
      s.pause += dt;
      if (s.pause > 0.8) {
        s.times.push(...s.escape.times);
        if (s.times.length > 30_000) s.times.splice(0, s.times.length - 30_000);
        s.seed++;
        s.escape = createEscape(WALKERS, s.seed);
        s.pause = 0;
      }
    } else {
      // The last stragglers are hurried along.
      const pace = s.escape.inside < 6 ? 3 : 0.6;
      const h = (dt * pace) / 6;
      for (let k = 0; k < 6; k++) if (h > 0) stepEscape(s.escape, h);
    }
    redraw();
  }, visible);

  const plotFor = (w: number, h: number) => makePlot(w, h, RANGE, [-9, 11], { left: 64, right: 24, top: 14, bottom: 38 });
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      const xTicks = w < 520 ? [-8, -5, -2, 1] : powerTicks(-8, 1, 12);
      drawAxes(ctx, plot, xTicks, [-9, -6, -3, 0, 3, 6, 9], {
        xLabel: 'distance',
        yLabel: 'time',
        fmtX: (e) => lengthText(10 ** e),
        fmtY: (e) => (e === 3 ? '17 min' : e === 6 ? '12 days' : e === 9 ? '32 years' : durationText(10 ** e)),
      });
      drawCurve(ctx, plot, [[RANGE[0], Math.log10(diffusionTime(10 ** RANGE[0], D))], [RANGE[1], Math.log10(diffusionTime(10 ** RANGE[1], D))]], INK.exact, 2.5, [6, 4]);
      drawCurve(ctx, plot, [[RANGE[0], RANGE[0] - logV], [RANGE[1], RANGE[1] - logV]], INK.cold, 2);
      PLACES.forEach(([at, name], i) => {
        const x = plot.x(Math.log10(at));
        line(ctx, x, plot.top, x, plot.top + plot.height, INK.grid, 1, [2, 4]);
        label(ctx, name, x + 4, plot.top + plot.height - 12 - 15 * (i % 3), INK.dim, i === PLACES.length - 1 ? 'right' : 'left', SMALL);
      });
      const x = plot.x(logL);
      line(ctx, x, plot.top, x, plot.top + plot.height, INK.accent, 1.5);
      const inside = (value: number) => clamp(plot.y(Math.log10(value)), plot.top, plot.top + plot.height);
      disc(ctx, x, inside(t), 6, INK.exact);
      disc(ctx, x, inside(carried), 5, INK.cold);
      const right = x < plot.left + plot.width * 0.6;
      label(ctx, durationText(t), x + (right ? 10 : -10), inside(t) - 8, INK.exact, right ? 'left' : 'right');
    },
    [logL, D, logV],
  );
  const drag = useDrag((x) => {
    if (chartRef.current) setLogL(clamp(Math.round(plotFor(chartRef.current.clientWidth, chartRef.current.clientHeight).xInv(x) * 20) / 20, -8, 1));
  });

  const stripRef = useCanvas(
    (ctx, w, h) => {
      const left = 20;
      const right = w - 20;
      const mid = (left + right) / 2;
      const half = (right - left) / 2;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(left, 10, right - left, h - 44);
      line(ctx, left, 10, left, h - 34, INK.accent, 2);
      line(ctx, right, 10, right, h - 34, INK.accent, 2);
      for (let i = 0; i < WALKERS; i++) {
        ctx.fillStyle = s.escape.out[i] ? INK.accentSoft : INK.other;
        ctx.fillRect(mid + s.escape.x[i] * half - 1.5, 14 + ((i * 7919) % WALKERS) * ((h - 54) / WALKERS), 3, 3);
      }
      line(ctx, mid, h - 26, right, h - 26, INK.text, 1);
      label(ctx, `L = ${lengthText(L)}`, (mid + right) / 2, h - 14, INK.text, 'center');
      label(ctx, 'released here', mid - 8, h - 14, INK.dim, 'right');
      label(ctx, `clock: ${durationText(s.escape.t * t)}`, left + 8, 22, INK.text);
    },
    [tick, L, D],
  );

  const [mean, error] = meanWithError(s.times);
  const faster = t < carried;

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={chartRef} className="h-[320px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`Time to diffuse a distance, on logarithmic scales. ${lengthText(L)} takes ${durationText(t)}.`} {...drag} />
        <canvas ref={stripRef} className="h-[170px] w-full" role="img" aria-label="Walkers released in the middle of a strip until each reaches an edge." />
      </div>
      <DemoControls>
        <OptionGroup options={SPECIES} value={D} onValueChange={setD} aria-label="What is diffusing" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Distance L" value={logL} displayValue={lengthText(L)} min={-8} max={1} step={0.05} onValueChange={setLogL} tone="rose" />
          <LabeledSlider label="Speed of a flow, for comparison" value={logV} displayValue={`${lengthText(v)} per second`} min={-6} max={1} step={0.1} onValueChange={setLogV} tone="cyan" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={durationText(t)} label={`to diffuse ${lengthText(L)}: L²/2D`} tone="teal" />
          <DemoStat value={durationText(carried)} label="to be carried as far by the flow: L/v" tone="cyan" />
          <DemoStat value={s.times.length ? `${fixed(mean, 2)} ± ${fixed(error, 2)}` : '—'} label={`mean time to first reach an edge, in units of L²/2D (${s.times.length.toLocaleString('en-US')} walkers); theory 1`} />
          <DemoStat value={lengthText(crossing)} label="below this distance diffusion is the quicker: 2D/v" />
        </div>
        <DemoCallout>
          {D > 1e-6
            ? `Across ${lengthText(L)} of still air, ${durationText(t)}: ten thousand times quicker than in water, and still a hundred times as long for ten times as far. Insects get by on air-filled tubes a few millimetres long; a smell that crosses a room has been carried by draughts.`
            : logL <= -4.8
            ? `Across ${lengthText(L)} molecules get about by themselves in ${durationText(t)}. Inside a cell nobody need carry anything.`
            : logL <= -2.5
              ? `Ten times as far takes a hundred times as long. Across ${lengthText(L)} it is already ${durationText(t)}; tissue that uses oxygen must have a capillary within about a tenth of a millimetre.`
              : `Across ${lengthText(L)}, ${durationText(t)}. No animal of this size could live on diffusion alone, which is why there are lungs, hearts and blood.`}{' '}
          {faster ? 'Here it beats the flow you chose.' : 'The flow you chose is quicker.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            diffusion, L²/2D
          </Key>
          <Key colour={INK.cold}>carried by a flow, L/v</Key>
          <Key colour={INK.other}>walkers still inside</Key>
        </Legend>
        <DemoNote>
          SI units; D is {D === 2e-9 ? '2 × 10⁻⁹' : D === 7e-11 ? '7 × 10⁻¹¹' : '2 × 10⁻⁵'} m²/s, a round value near room temperature. L²/2D is the time in which the spread along one direction grows to L, and it happens to be
          exactly the mean time a walker released midway between two edges, each a distance L off, takes to reach one. The strip below shows that, with its clock scaled to the distance you chose; the odds that a
          walker touched an edge between two looks are included.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
