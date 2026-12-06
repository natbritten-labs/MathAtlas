'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { replicate } from '@/lib/economic-growth/ideas';
import { ECON, PART, TINY_FONT, dot, drawScreenText, frame, line } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * The replication argument. Build a second, identical factory: twice the
 * machines and workers give twice the output. But the blueprint need not be
 * built twice. Counting ideas as an input, output rises more than in
 * proportion to everything that is used: increasing returns.
 */

const HEIGHT = 300;

export function Replication() {
  const [m, setM] = useState(2);
  const [sigma, setSigma] = useState(0.5);
  const [ideas, setIdeas] = useState(true);
  const out = replicate(m, sigma, ideas);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 1,
        xMax: 4,
        yMin: 0,
        yMax: Math.max(8, replicate(4, sigma, true) * 1.05),
        xFormat: (v) => `${v}×`,
        yFormat: (v) => `${v}×`,
        xLabel: 'scale of the economy (copies of every input)',
        yLabel: 'output',
        pad: [30, 14, 34, 44],
      });
      const xs = Array.from({ length: 61 }, (_, i) => 1 + (3 * i) / 60);
      line(ctx, f, xs.map((x) => [x, x]), PART.capital, { width: 2 });
      line(ctx, f, xs.map((x) => [x, replicate(x, sigma, true)]), PART.tfp, { width: 2.4 });
      // Both curves rise to the right, so keep each label clear of its curve
      // along the label's whole width: the orange one below its line, anchored
      // at the right edge, the green one above its curve, anchored at the left.
      ctx.font = TINY_FONT;
      const copied = 'machines and workers copied';
      const copiedLeft = f.invX(f.right - 4 - ctx.measureText(copied).width);
      drawScreenText(ctx, copied, f.right - 4, f.Y(copiedLeft) + 8, { color: PART.capital, align: 'right', font: TINY_FONT });
      const grows = 'ideas grow with the economy too';
      const growsRight = f.invX(f.left + 6 + ctx.measureText(grows).width);
      drawScreenText(ctx, grows, f.left + 6, f.Y(replicate(growsRight, sigma, true)) - 8, { color: PART.tfp, baseline: 'bottom', font: TINY_FONT });
      dot(ctx, f.X(m), f.Y(out), 6, ideas ? PART.tfp : PART.capital, ECON.background);
    },
    [m, sigma, ideas],
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Scaling inputs by ${m.toFixed(1)} multiplies output by ${out.toFixed(2)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${m.toFixed(1)}×`} label="machines and workers" tone="orange" />
          <DemoStat value={`${ideas ? Math.pow(m, sigma).toFixed(2) : '1.00'}×`} label="stock of ideas, A^σ" tone="emerald" />
          <DemoStat value={`${out.toFixed(2)}×`} label="output" />
        </div>
        <DemoCallout>
          {!ideas ? (
            <>
              With the stock of ideas held fixed, copying every factory, machine and worker {m.toFixed(1)} times multiplies output by exactly{' '}
              {m.toFixed(1)}: constant returns to the rival inputs. This is the replication argument, and it is why the Solow model assumes constant
              returns.
            </>
          ) : (
            <>
              The blueprint does not need to be copied: everyone can use it at once. If the stock of ideas also grows with the economy, scaling all
              inputs by {m.toFixed(1)} multiplies output by {out.toFixed(2)}, more than in proportion. That is increasing returns, and as Paul Romer
              saw, it means a perfectly competitive market cannot pay every input its marginal product: something has to pay for the ideas.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Scale of the economy" value={m} displayValue={`${m.toFixed(1)}×`} min={1} max={4} step={0.1} onValueChange={setM} />
          <LabeledSlider label="Strength of ideas σ in <MathText>{'Y = A^σ K^α L^(1−α)'}</MathText>" value={sigma} displayValue={sigma.toFixed(2)} min={0} max={1} step={0.05} onValueChange={setSigma} />
        </div>
        <ToggleButton pressed={ideas} onPressedChange={setIdeas}>
          Ideas grow with the economy
        </ToggleButton>
        <DemoNote>Output <MathText>{'Y = A^σ K^α L^(1−α)'}</MathText>. Copying K and L multiplies Y by m; letting A scale too multiplies it by <MathText>{'m^(1+σ)'}</MathText>.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
