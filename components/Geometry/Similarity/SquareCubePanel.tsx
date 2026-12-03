'use client';

import React, { useState } from 'react';
import { squareCube } from '@/lib/geometry/congruence';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt } from './shared';

/**
 * An animal enlarged by k: weight ×k³, strength of its legs ×k², so the
 * margin of safety falls as 1/k until the legs give way.
 */

/** The made-up animal’s legs carry this many times its weight at k = 1. */
const SAFETY = 10;

/** k from the slider: the slider runs over log₂ k, from ¼ to 16. */
const kOf = (s: number) => Math.pow(2, s);

function drawAnimal(ctx: CanvasRenderingContext2D, width: number, height: number, legThickness: number, broken: boolean) {
  // Drawn the same size whatever k is: only its proportions change.
  const ground = height - 28;
  const s = Math.min(width / 300, (height - 40) / 190);
  const cx = width / 2;
  const bodyW = 170 * s;
  const bodyH = 62 * s;
  const sag = broken ? 34 * s : 0;
  const legLen = 80 * s;
  const bodyBottom = ground - legLen + sag;
  const bodyTop = bodyBottom - bodyH;
  const legW = Math.min(34 * s, 9 * s * legThickness);
  const colour = broken ? INK.sine : INK.measured;
  // Ground.
  ctx.save();
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, ground);
  ctx.lineTo(width - 20, ground);
  ctx.stroke();
  // Legs: straight, or buckled outwards when they cannot carry the weight.
  ctx.fillStyle = broken ? 'rgba(251, 113, 133, 0.35)' : 'rgba(203, 213, 225, 0.3)';
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  const legXs = [-0.4, -0.25, 0.25, 0.4].map((f) => cx + f * bodyW);
  for (const [i, x] of legXs.entries()) {
    const out = (i < 2 ? -1 : 1) * (broken ? 22 * s : 0);
    const knee = { x: x + out, y: (bodyBottom + ground) / 2 + (broken ? 6 * s : 0) };
    ctx.beginPath();
    ctx.moveTo(x - legW / 2, bodyBottom - 4);
    ctx.lineTo(knee.x - legW / 2, knee.y);
    ctx.lineTo(x - legW / 2 + (broken ? out * 0.4 : 0), ground);
    ctx.lineTo(x + legW / 2 + (broken ? out * 0.4 : 0), ground);
    ctx.lineTo(knee.x + legW / 2, knee.y);
    ctx.lineTo(x + legW / 2, bodyBottom - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Body, neck and head.
  ctx.fillStyle = broken ? 'rgba(251, 113, 133, 0.25)' : 'rgba(163, 230, 53, 0.22)';
  ctx.strokeStyle = broken ? INK.sine : INK.other;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, (bodyTop + bodyBottom) / 2, bodyW / 2, bodyH / 2, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + bodyW * 0.38, bodyTop + bodyH * 0.3);
  ctx.lineTo(cx + bodyW * 0.55, bodyTop - 26 * s);
  ctx.lineWidth = 10 * s;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx + bodyW * 0.6, bodyTop - 32 * s, 22 * s, 14 * s, -0.3, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  disc(ctx, cx + bodyW * 0.64, bodyTop - 36 * s, 2.2, INK.text);
  ctx.restore();
  label(ctx, broken ? 'its legs give way' : 'standing', 14, 18, broken ? INK.sine : INK.text);
  label(ctx, 'drawn the same size at every k', width - 14, 18, INK.dim, 'right');
}

export function SquareCubePanel() {
  const [s, setS] = useState(0);
  const [thicken, setThicken] = useState(false);
  const k = kOf(s);
  const model = squareCube(k, SAFETY, thicken);
  const broken = model.breaks;

  const animalRef = useCanvas((ctx, width, height) => drawAnimal(ctx, width, height, model.legThickness, broken), [k, thicken]);

  const chartRef = useCanvas(
    (ctx, width, height) => {
      // Both axes logarithmic, base 2: k from ¼ to 16, margin from ½ to 64.
      const plot = makePlot(width, height, [-2, 4], [-1, 6], { left: 44, right: 14, top: 14, bottom: 40 });
      const pow = (v: number) => {
        const x = Math.pow(2, v);
        return x < 1 ? (x === 0.5 ? '½' : '¼') : String(x);
      };
      drawAxes(ctx, plot, [-2, -1, 0, 1, 2, 3, 4], [-1, 0, 1, 2, 3, 4, 5, 6], {
        xLabel: 'scale factor k',
        fmtX: pow,
        fmtY: pow,
      });
      // Below 1, the legs carry less than the weight: they break.
      ctx.save();
      ctx.fillStyle = 'rgba(251, 113, 133, 0.12)';
      ctx.fillRect(plot.left, plot.y(0), plot.width, plot.y(-1) - plot.y(0));
      ctx.restore();
      label(ctx, 'breaks', plot.left + 6, plot.y(-0.5), INK.sine);
      const xs = Array.from({ length: 61 }, (_, i) => -2 + i / 10);
      drawCurve(ctx, plot, xs.map((x) => [x, Math.log2(squareCube(Math.pow(2, x), SAFETY, false).margin)]), INK.exact, 2, [6, 4]);
      if (thicken) drawCurve(ctx, plot, xs.map((x) => [x, Math.log2(squareCube(Math.pow(2, x), SAFETY, true).margin)]), INK.other, 2);
      const breakAt = Math.log2(SAFETY);
      ctx.save();
      ctx.strokeStyle = INK.sine;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.x(breakAt), plot.top);
      ctx.lineTo(plot.x(breakAt), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      label(ctx, `k = ${SAFETY}`, plot.x(breakAt) - 4, plot.top + 12, INK.sine, 'right');
      const y = Math.max(-1, Math.min(6, Math.log2(model.margin)));
      disc(ctx, plot.x(s), plot.y(y), 6, broken ? INK.sine : INK.handle);
      label(ctx, 'strength ÷ weight', plot.left + plot.width - 4, plot.top + 28, INK.exact, 'right');
    },
    [s, thicken],
  );

  return (
    <>
      <div className="grid gap-px bg-border sm:grid-cols-2">
        <canvas ref={animalRef} className="h-[260px] w-full bg-background" role="img" aria-label={`A four-legged animal enlarged by ${fmt(k)}; ${broken ? 'its legs have given way' : 'it is standing'}.`} />
        <canvas ref={chartRef} className="h-[260px] w-full bg-background" role="img" aria-label={`Strength divided by weight against the scale factor, on logarithmic axes; at k = ${fmt(k)} it is ${fmt(model.margin)}.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-4">
          <LabeledSlider className="min-w-[220px] flex-1" label="Scale factor, k (every length)" value={s} displayValue={`× ${fmt(k)}`} min={-2} max={4} step={0.05} onValueChange={setS} />
          <ToggleButton pressed={thicken} onPressedChange={setThicken}>
            Thicken the legs to keep it standing
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`× ${fmt(model.weight)}`} label="weight (k^3, volume)" tone="amber" />
          <DemoStat value={`× ${fmt(model.strength)}`} label={thicken ? 'leg strength (cross-section, now k^3)' : 'leg strength (k^2, cross-section)'} tone="cyan" />
          <DemoStat value={`${fmt(model.margin)} ×`} label="strength ÷ weight, in body weights" tone={broken ? 'rose' : 'teal'} alarming={broken} />
          <DemoStat value={`× ${fmt(model.legThickness)}`} label="leg width compared with the body" />
        </div>
        <DemoCallout tone={broken ? 'rose' : undefined}>
          {broken
            ? `Enlarged ${fmt(k)} times, it weighs ${fmt(model.weight, 0)} times as much, but its legs are only ${fmt(model.strength, 0)} times as strong. They can no longer hold it up. This is Galileo’s giant: a giant built exactly like a person would break under its own weight.`
            : thicken
              ? `To stay as safe, leg cross-sections must grow as k³, so their width as k^(3/2): ${fmt(model.legThickness)} times as thick for its size. That is the elephant’s shape. An ant can have legs like threads.`
              : k < 1
                ? `Shrunk to ${fmt(k)}, its legs are ${fmt(model.margin)} times stronger than it needs: small animals are over-built for their weight, which is how an ant can carry loads many times its own.`
                : `Weight grows as k³ but strength only as k², so the safety margin falls as 1/k. It is ${fmt(model.margin)} times its weight now; push k past ${SAFETY}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            strength ÷ weight, plain enlargement (10/k)
          </Key>
          {thicken && <Key colour={INK.other}>with thickened legs</Key>}
          <Key colour={INK.sine}>legs give way</Key>
        </Legend>
        <DemoNote>
          A made-up animal whose legs can carry {SAFETY} times its own weight at k = 1. Weight goes with volume, and the strength of a bone or a muscle with the area of its cross-section; both axes of the chart are logarithmic.
        </DemoNote>
      </DemoControls>
    </>
  );
}
