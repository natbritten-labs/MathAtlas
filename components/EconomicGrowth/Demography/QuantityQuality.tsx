'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { DEFAULT_QQ, quantityQuality, type QQParams } from '@/lib/economic-growth/demography';
import { ECON, PART, SMALL_FONT, dot, drawScreenText, frame, line, num } from '../shared/chart';

/**
 * A household chooses how many children to have and how much to educate
 * each. Left: children against the wage, for the current return to
 * education. Right: children and education against the return to education.
 */

const CHILD = PART.births;
const SCHOOL = PART.human;

export function QuantityQuality() {
  const [p, setP] = useState<QQParams>(DEFAULT_QQ);
  const r = quantityQuality(p);
  const threshold = p.subsistence / (1 - p.gamma);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const two = width >= 600;
      const w = two ? width / 2 : width;
      const h = two ? height : height / 2;
      const nMax = 6;
      const a = frame(ctx, width, height, {
        xMin: 0, xMax: 10, yMin: 0, yMax: nMax, xLabel: 'wage', yLabel: 'children per family',
        pad: [26, 14, 30, 36], size: [w, h], yTicks: [0, 2, 4, 6],
      });
      const wages = Array.from({ length: 101 }, (_, i) => (i / 100) * 10);
      line(ctx, a, wages.map((wg) => [wg, quantityQuality({ ...p, wage: wg }).children]), CHILD, { width: 2.2 });
      dot(ctx, a.X(p.wage), a.Y(Math.min(nMax, r.children)), 5, CHILD, ECON.background);
      drawScreenText(ctx, '← subsistence binds', a.X(threshold) + 4, a.bottom - 16, { color: ECON.muted, font: SMALL_FONT });
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(a.X(threshold), a.top);
      ctx.lineTo(a.X(threshold), a.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      const b = frame(ctx, width, height, {
        xMin: 0, xMax: 0.9, yMin: 0, yMax: nMax, xLabel: 'return to education η', yLabel: 'children (pink), schooling ×20 (violet)',
        pad: [26, 14, 30, 36], size: [w, h], origin: two ? [w, 0] : [0, h], noClear: true, yTicks: [0, 2, 4, 6], xFormat: (v) => String(+v.toFixed(2)),
      });
      const etas = Array.from({ length: 91 }, (_, i) => i / 100);
      line(ctx, b, etas.map((e) => [e, quantityQuality({ ...p, eta: e }).children]), CHILD, { width: 2.2 });
      // schooling soars as η nears 1: clip the line to the plot rather than let it run off the canvas
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.left, b.top, b.right - b.left, b.bottom - b.top);
      ctx.clip();
      line(ctx, b, etas.map((e) => [e, 20 * quantityQuality({ ...p, eta: e }).education]), SCHOOL, { width: 2.2 });
      ctx.restore();
      dot(ctx, b.X(p.eta), b.Y(Math.min(nMax, r.children)), 5, CHILD, ECON.background);
      dot(ctx, b.X(p.eta), b.Y(Math.min(nMax, 20 * r.education)), 5, SCHOOL, ECON.background);
    },
    [p]
  );

  let message: React.ReactNode;
  if (r.timeShare === 0) {
    message = (
      <>
        At a wage of {num(p.wage, 1)} the family needs all of its time just to eat, so it can afford no children at all. Raise the wage above{' '}
        {num(p.subsistence, 1)} and fertility starts to rise with income: the Malthusian regime.
      </>
    );
  } else if (p.wage < threshold) {
    message = (
      <>
        Below a wage of {num(threshold, 2)} the family needs most of its time just to eat, so a higher wage frees time for children: fertility rises
        with income. This is the Malthusian regime, where the extra resources of good times went into more surviving children.
      </>
    );
  } else if (r.education === 0) {
    message = (
      <>
        Above subsistence, a higher wage no longer changes the number of children ({num(r.children, 1)}): time costs rise with the wage as fast as
        income does. With a return to education of only {num(p.eta, 2)}, schooling is not worth paying for, so families choose quantity.
      </>
    );
  } else {
    message = (
      <>
        Now education pays: each child gets {num(r.education, 3)} units of schooling, and because each child costs more, the family has{' '}
        {num(r.children, 1)} instead of {num(quantityQuality({ ...p, eta: 0 }).children, 1)}. Rising returns to skill, from faster technical change,
        is how Oded Galor and David Weil explain why fertility fell as economies took off.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block h-[520px] w-full md:h-[320px]" role="img" aria-label={`Quantity–quality model: ${num(r.children, 1)} children, schooling ${num(r.education, 3)}.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={num(r.children, 2)} label="children per family" tone="fuchsia" />
          <DemoStat value={num(r.education, 3)} label="schooling per child (share of time)" tone="violet" />
          <DemoStat value={`${Math.round(r.timeShare * 100)}%`} label="of time spent on children" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Wage" value={p.wage} min={0.5} max={10} step={0.1} displayValue={num(p.wage, 1)} onValueChange={(v) => setP((q) => ({ ...q, wage: v }))} />
          <LabeledSlider label="Return to education η" value={p.eta} min={0} max={0.9} step={0.01} displayValue={num(p.eta, 2)} onValueChange={(v) => setP((q) => ({ ...q, eta: v }))} />
        </div>
        <DemoNote>
          Parents maximise ln n + η ln(e + θ) given n(τ + e) = γ, with τ = {p.tau} of their time per child, θ = {p.theta}, γ = {p.gamma}, and a subsistence
          need of {p.subsistence} that caps the time they can spare when wages are low. The optimum is e* = max(0, (ητ − θ)/(1 − η)) and n* = γ/(τ + e*).
          After Becker and Lewis (1973) and Galor and Weil (2000).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
