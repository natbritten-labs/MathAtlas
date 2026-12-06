'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { DEFAULT_REPLACEMENT, blockingRange, blocks, eliteValueRange, eliteValues, type ReplacementParams } from '@/lib/economic-growth/institutions';
import { ECON, TINY_FONT, dot, drawScreenText, frame, legend, line, num, withAlpha } from '../shared/chart';

/**
 * A simplified political replacement effect: the elite's value of blocking
 * an innovation and of allowing it, against how contestable its power is.
 */

const HEIGHT = 320;
const BLOCK = '#f43f5e';
const INNOVATE = '#34d399';

export function PoliticalReplacement() {
  const [p, setP] = useState<ReplacementParams>(DEFAULT_REPLACEMENT);
  const [mu, setMu] = useState(0.35);
  const range = blockingRange(p);
  const v = eliteValues(p, mu);
  const blocking = blocks(p, mu);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const grid = Array.from({ length: 201 }, (_, i) => i / 200);
      const vals = grid.map((m) => eliteValues(p, m));
      const [bottom, top] = eliteValueRange(p);
      const f = frame(ctx, width, height, {
        xMin: 0, xMax: 1, yMin: Math.min(0.8, bottom / 1.15), yMax: Math.max(2, top * 1.15), yLog: true,
        xLabel: 'μ: chance a year that the elite loses power', yLabel: 'value to the elite (log scale)',
        xFormat: (x) => String(+x.toFixed(2)), yFormat: (y) => (y >= 10 ? y.toFixed(0) : y.toFixed(1)),
        pad: [40, 14, 34, 44],
      });
      if (range) {
        ctx.fillStyle = withAlpha(BLOCK, 0.12);
        ctx.fillRect(f.X(range[0]), f.top, f.X(range[1]) - f.X(range[0]), f.bottom - f.top);
        drawScreenText(ctx, 'blocks innovation', (f.X(range[0]) + f.X(range[1])) / 2, f.top + 4, { color: BLOCK, align: 'center', font: TINY_FONT });
      }
      line(ctx, f, grid.map((m, i) => [m, vals[i].block]), BLOCK, { width: 2.2 });
      line(ctx, f, grid.map((m, i) => [m, vals[i].innovate]), INNOVATE, { width: 2.2 });
      dot(ctx, f.X(mu), f.Y(v.block), 5, BLOCK, ECON.background);
      dot(ctx, f.X(mu), f.Y(v.innovate), 5, INNOVATE, ECON.background);
      legend(ctx, [{ label: 'value if it blocks', color: BLOCK }, { label: 'value if it allows the innovation', color: INNOVATE }], f.left + 8, 4, width - 10);
    },
    [p, mu]
  );

  let message: React.ReactNode;
  if (mu < (range?.[0] ?? 0)) {
    message = <>This elite is so entrenched that an innovation cannot unseat it, so it happily takes the extra output. Secure rulers can afford progress.</>;
  } else if (blocking) {
    message = (
      <>
        At μ = {num(mu)} the elite blocks: the innovation would raise its income but also its chance of being replaced to {num(Math.min(1, mu * (1 + p.destabilise)))} a
        year, and the rents it would lose outweigh the gain. Think of Austria-Hungary and Russia resisting railways in the nineteenth century, as Acemoglu
        and Robinson argued.
      </>
    );
  } else if (mu > (range?.[1] ?? 1)) {
    message = <>Power here is so contested that the elite expects to lose it anyway, so it may as well enjoy the higher output while it lasts.</>;
  } else {
    message = <>With these parameters the gain from innovating is big enough that the elite never blocks, at any level of political competition.</>;
  }

  const set = (k: keyof ReplacementParams) => (x: number) => setP((q) => ({ ...q, [k]: x }));

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Elite's value of blocking versus allowing innovation; blocking range ${range ? `${num(range[0])} to ${num(range[1])}` : 'none'}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={blocking ? 'blocks' : 'innovates'} label={`elite’s choice at μ = ${num(mu)}`} alarming={blocking} tone="emerald" />
          <DemoStat value={range ? `${num(range[0])}–${num(range[1])}` : 'never'} label="range of μ where it blocks" />
          <DemoStat value={`${num(v.block, 1)} vs ${num(v.innovate, 1)}`} label="block vs allow" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Political competition μ" value={mu} min={0} max={1} step={0.01} displayValue={num(mu)} onValueChange={setMu} />
          <LabeledSlider label="Output gain from the innovation" value={p.gain} min={0} max={3} step={0.05} displayValue={`${Math.round(p.gain * 100)}%`} onValueChange={set('gain')} />
          <LabeledSlider label="How much it destabilises the elite" value={p.destabilise} min={0} max={3} step={0.05} displayValue={`+${Math.round(p.destabilise * 100)}%`} onValueChange={set('destabilise')} />
          <LabeledSlider label="Rents from holding power" value={p.rent} min={0} max={4} step={0.1} displayValue={num(p.rent, 1)} onValueChange={set('rent')} />
        </div>
        <DemoNote>
          A simplified version of the “political replacement effect” of Acemoglu and Robinson (American Political Science Review 2000; American
          Economic Review 2006). The elite earns rents plus {Math.round(p.share * 100)}% of output and discounts the future at {p.discount}; innovation multiplies its
          chance of losing power by (1 + destabilisation). Values are a perpetuity: flow ÷ (1 − discount × chance of staying).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
