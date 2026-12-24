'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { tiltedResults } from '@/lib/quantum-mechanics/angular';
import { CanvasBox, DemoCallout, INK, Key, Legend, clamp, disc, drawAxes, fmt, label, line, makePlot, percent, tick, useCanvas } from '../shared/kit';

/** One component is known. Measure along another axis and see how the answers spread. */

const half = (v: number) => (Number.isInteger(v) ? fmt(v, 0) : `${v < 0 ? '−' : ''}${Math.abs(2 * v)}/2`);

export function TiltDemo() {
  const [twice, setTwice] = useState(4);
  const [step, setStep] = useState(0);
  const [degrees, setDegrees] = useState(60);
  const j = twice / 2;
  const s = clamp(step, 0, twice);
  const m = j - s;
  const beta = (degrees * Math.PI) / 180;
  const chances = useMemo(() => tiltedResults(j, m, beta), [j, m, beta]);
  const mean = chances.reduce((a, p, i) => a + p * (j - i), 0);
  const spread = Math.sqrt(Math.max(0, chances.reduce((a, p, i) => a + p * (j - i - mean) ** 2, 0)));
  const length = Math.sqrt(j * (j + 1));

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(w * 0.44, h - 20);
      const R = side * 0.4;
      const k = R / Math.max(length, 0.5);
      const [cx, cy] = [side / 2 + 6, h / 2];
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();
      const axis = (t: number, colour: string, name: string) => {
        const [dx, dy] = [Math.sin(t) * R * 1.16, -Math.cos(t) * R * 1.16];
        line(ctx, cx - dx, cy - dy, cx + dx, cy + dy, colour, 1.4, [4, 3]);
        label(ctx, name, cx + dx * 1.1, cy + dy * 1.1, colour, 'center');
      };
      if (degrees > 9) axis(0, INK.dim, 'known');
      axis(beta, INK.potential, 'asked');
      // Rungs of the asked axis, each as bright as it is likely.
      chances.forEach((p, i) => {
        const v = (j - i) * k;
        const [ux, uy] = [Math.sin(beta), -Math.cos(beta)];
        const across = Math.sqrt(Math.max(0, R * R - v * v));
        const [x, y] = [cx + ux * v, cy + uy * v];
        ctx.globalAlpha = 0.15 + 0.85 * Math.sqrt(p);
        line(ctx, x - uy * across, y + ux * across, x + uy * across, y - ux * across, INK.prob, 1 + 3 * Math.sqrt(p));
        ctx.globalAlpha = 1;
      });
      line(ctx, cx, cy, cx, cy - m * k, INK.energy, 3);
      disc(ctx, cx, cy - m * k, 4.5, INK.energy);
      ctx.save();
      ctx.translate(side + 12, 0);
      const p = makePlot(w - side - 12, h, [-j - 0.6, j + 0.6], [0, 1.05], { left: 34, right: 10, top: 14, bottom: 42 });
      drawAxes(ctx, p, twice <= 4 ? chances.map((_, i) => j - i) : [-j, 0, j].filter((v) => Number.isInteger(v - j)), [0, 0.5, 1], { xLabel: 'answer (ħ)', fmtX: (v) => (Number.isInteger(v) ? tick(v) : half(v)) });
      chances.forEach((c, i) => {
        const v = j - i;
        ctx.fillStyle = INK.prob;
        ctx.fillRect(p.x(v - 0.3), p.y(c), p.x(v + 0.3) - p.x(v - 0.3), p.y(0) - p.y(c));
      });
      line(ctx, p.x(mean), p.top, p.x(mean), p.top + p.height, INK.exact, 1.4, [5, 4]);
      ctx.restore();
    },
    [chances, beta, j, m, mean, degrees, length, twice],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[290px] w-full" role="img" aria-label={`A state known to have ${half(m)} along one axis, asked about an axis ${degrees} degrees away: answers average ${fmt(mean, 2)} with a spread of ${fmt(spread, 2)}`} />
      </CanvasBox>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Size j" value={twice} displayValue={half(j)} min={1} max={10} onValueChange={(v) => { setTwice(v); setStep(clamp(step, 0, v)); }} />
          <LabeledSlider label="Known part along the axis" value={twice - s} displayValue={`${half(m)} ħ`} min={0} max={twice} onValueChange={(v) => setStep(twice - v)} />
          <LabeledSlider label="Tilt of the axis asked about" value={degrees} displayValue={`${degrees}°`} min={0} max={180} step={5} onValueChange={setDegrees} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(length, 2)} ħ`} label="length, √(j(j+1)) ħ" />
          <DemoStat value={`${fmt(mean, 2)} ħ`} label="average of the answers" />
          <DemoStat value={`${fmt(spread, 2)} ħ`} label="spread of the answers" />
        </div>
        <DemoCallout>
          {degrees === 0 || degrees === 180 ? (
            <>Asked along the axis that is known, the answer is certain. {s === 0 ? `Even at its largest, ${half(j)} ħ, that part is shorter than the whole length of ${fmt(length, 2)} ħ: the rest lies across the axis, in directions that cannot be known as well.` : ''}</>
          ) : degrees === 90 ? (
            <>Straight across, the answers average zero and spread by {fmt(spread, 2)} ħ. {m === 0 && Number.isInteger(j) && j > 0 && j % 2 === 1 ? 'The middle answer never comes up here, though it was certain along the first axis.' : 'Knowing one part leaves the parts across it undecided.'}</>
          ) : (
            <>The average, {fmt(mean, 2)} ħ, is what an arrow would give: {half(m)} × cos {degrees}°. No single answer need be near it. The likeliest here is {half(j - chances.indexOf(Math.max(...chances)))} ħ, with chance {percent(Math.max(...chances), 0)}.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>the known part</Key>
          <Key colour={INK.potential}>the axis asked about</Key>
          <Key colour={INK.prob}>possible answers, brighter if likelier</Key>
          <Key colour={INK.exact} dashed>average</Key>
        </Legend>
        <DemoNote>The circle’s radius is the length of the angular momentum. Chances are the squares of Wigner’s d functions. Halves occur for spin, and for spin and motion together.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
