'use client';

import React, { useState } from 'react';
import { type Vec, DEG, dist, length, orientedAngle, polar, vec } from '@/lib/geometry/core';
import { spiralChain } from '@/lib/geometry/isometries';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { clampTo, fmt, inset } from './shared';

/**
 * Turn by θ and scale by k about the same centre, again and again: the
 * triangles O P₀ P₁, O P₁ P₂, … are all similar and wind into a spiral.
 */

const VIEW: View = { xMin: -5, xMax: 5, yMin: -3.6, yMax: 3.6 };
const SAFE = inset(VIEW);
const O = vec(0, 0);
/** Images bigger than this many units are not drawn (they are far off the picture). */
const TOO_BIG = 60;

/** A positive number to three significant figures, in scientific notation when it is very large or small. */
function fmtSize(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  if (x >= 0.01 && x < 10000) return x < 10 ? x.toFixed(3) : x < 100 ? x.toFixed(2) : x.toFixed(1);
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  return `${m.toFixed(2)} × 10^(${String(e).replace('-', '−')})`;
}

export function SpiralPanel() {
  const [theta, setTheta] = useState(30);
  const [k, setK] = useState(0.9);
  const [count, setCount] = useState(16);
  const [curve, setCurve] = useState(true);

  const { ref, points, bind } = useBoard<'P'>({
    view: VIEW,
    initial: { P: vec(3.4, 0.4) },
    constrain: (_id, p, all) => {
      const c = clampTo(p, SAFE);
      // Keep the seed away from the centre, where the chain would vanish.
      return length(c) < 0.6 ? all.P : c;
    },
    draw: (b, pts) => {
      b.grid(1);
      const chain = spiralChain([pts.P], O, theta * DEG, k, count).map((img) => img[0]);
      // The logarithmic spiral through the corners: r = r₀ · k^(φ/θ).
      if (curve && Math.abs(theta) > 0.5 && Math.abs(k - 1) > 1e-9) {
        const r0 = length(pts.P);
        const a0 = Math.atan2(pts.P.y, pts.P.x);
        const th = theta * DEG;
        const path: Vec[] = [];
        const steps = 400;
        for (let i = 0; i <= steps; i++) {
          const phi = ((i / steps) * (count + 0.5) - 0.25) * th;
          const r = r0 * k ** (phi / th);
          if (r > TOO_BIG) break;
          path.push(polar(r, a0 + phi));
        }
        b.path(path, { colour: INK.exact, width: 1.25, dash: [5, 4] });
      } else if (curve && Math.abs(k - 1) <= 1e-9) {
        b.circle(O, length(pts.P), { colour: INK.exact, width: 1.25, dash: [5, 4] });
      }
      for (let i = 0; i < chain.length - 1; i++) {
        const p = chain[i];
        const q = chain[i + 1];
        if (length(p) > TOO_BIG || length(q) > TOO_BIG) break;
        const colour = SERIES[i % 2 === 0 ? 0 : 1];
        b.polygon([O, p, q], { colour, width: 1.5, fill: i % 2 === 0 ? INK.accentSoft : INK.resultSoft });
      }
      const last = chain[chain.length - 1];
      if (length(last) <= TOO_BIG) {
        b.point(last, INK.other, 5);
        b.text(last, `P_${count}`, { colour: INK.other, dx: 8, dy: -8 });
      }
      b.point(O, INK.result, 5);
      b.text(O, 'O', { colour: INK.result, dx: -14, dy: 14 });
      b.handle(pts.P, 'P_0');
    },
    deps: [theta, k, count, curve],
  });

  const chain = spiralChain([points.P], O, theta * DEG, k, count).map((img) => img[0]);
  const last = chain[chain.length - 1];
  const r0 = length(points.P);
  const sizeMeasured = dist(O, last) / r0;
  const sizePredicted = k ** count;
  // The total turn, measured by adding up the angle each step turns through.
  let turnMeasured = 0;
  for (let i = 0; i < chain.length - 1; i++) turnMeasured += orientedAngle(chain[i], chain[i + 1]) / DEG;
  const turnPredicted = count * theta;
  const lost = length(last) > TOO_BIG;

  let story: string;
  if (Math.abs(k - 1) < 1e-9) story = 'With k = 1 nothing grows or shrinks: the points go round a circle, the corners of a regular polygon if θ divides 360°.';
  else if (Math.abs(theta) < 1e-9) story = 'With θ = 0 there is no turn: the points march straight towards or away from O, and the triangles flatten into a line.';
  else if (k < 1) story = 'With k < 1 each triangle is a shrunken, turned copy of the one before, and the chain spirals in towards O without ever reaching it.';
  else story = 'With k > 1 each triangle is an enlarged, turned copy of the one before, and the chain spirals outwards.';

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label={`A chain of ${count} similar triangles made by turning ${theta} degrees and scaling by ${fmt(k)} about a centre O, again and again. Drag the starting point P0, or focus the picture and use the arrow keys.`}
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Turn each time, θ" value={theta} displayValue={`${theta}°`} min={-90} max={90} step={1} onValueChange={setTheta} />
          <LabeledSlider label="Scale each time, k" value={k} displayValue={fmt(k)} min={0.5} max={1.5} step={0.01} onValueChange={setK} />
          <LabeledSlider label="Number of steps, n" value={count} displayValue={count} min={1} max={30} step={1} onValueChange={setCount} />
        </div>
        <ToggleButton size="sm" pressed={curve} onPressedChange={setCurve}>
          Show the spiral through the corners
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmtSize(sizeMeasured)} label={`OP_${count} ÷ OP_0 (measured)`} />
          <DemoStat value={fmtSize(sizePredicted)} label={`k^n = ${fmt(k)}^${count} (predicted)`} tone="teal" />
          <DemoStat value={`${fmt(turnMeasured)}°`} label="total turn (measured, step by step)" />
          <DemoStat value={`${fmt(turnPredicted)}°`} label={`nθ = ${count} × ${theta}° (predicted)`} tone="teal" />
        </div>
        <DemoCallout>
          {story}
          {lost && ' The last points have grown far beyond the picture; their sizes are still computed.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>starting point P<sub>0</sub>, drag it</Key>
          <Key colour={SERIES[0]}>similar triangles, alternately coloured</Key>
          <Key colour={INK.exact} dashed>
            logarithmic spiral
          </Key>
        </Legend>
        <DemoNote>
          Each step turns about O by θ (anticlockwise when positive) and scales the distance from O by k, so after n steps a point has turned nθ and its distance has been multiplied by k<sup>n</sup>. The measured values are read off the drawn points; the total turn is the sum of the turns from each point to the next. The teal curve is r = r<sub>0</sub> · k<sup>φ/θ</sup>, on which every corner lies.
        </DemoNote>
      </DemoControls>
    </>
  );
}
