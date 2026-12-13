'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { INK, colourOf } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { cis, eulerSeries, eulerTailBound } from '@/lib/fourier/complex';

/**
 * Euler's formula built from the exponential series: the terms (iθ)ᵏ/k! drawn head to tail, each a
 * quarter-turn from the last, spiral in to the point cos θ + i sin θ on the unit circle.
 */

const SIZE = 420;
const MAX_TERMS = 30;
const LABEL_TOP = 26;
const LABEL_BOTTOM = 24;

/** A square view centred on the box holding every point, at least [−1.3, 1.3]². */
function viewFor(points: { re: number; im: number }[]) {
  let x0 = -1.3;
  let x1 = 1.3;
  let y0 = -1.3;
  let y1 = 1.3;
  for (const p of points) {
    x0 = Math.min(x0, p.re);
    x1 = Math.max(x1, p.re);
    y0 = Math.min(y0, p.im);
    y1 = Math.max(y1, p.im);
  }
  const half = (Math.max(x1 - x0, y1 - y0) / 2) * 1.08;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  // Bands at the top and bottom hold the series and the legend, clear of the path.
  const box = SIZE - LABEL_TOP - LABEL_BOTTOM;
  const scale = box / (2 * half);
  return {
    scale,
    x: (v: number) => (v - cx) * scale + SIZE / 2,
    y: (v: number) => LABEL_TOP + box / 2 - (v - cy) * scale,
  };
}

export function EulerSeries() {
  const [theta, setTheta] = useState(2);
  const [terms, setTerms] = useState(4);

  const { terms: parts, sums } = eulerSeries(theta, terms);
  const target = cis(theta);
  const last = sums[sums.length - 1] ?? { re: 0, im: 0 };
  const err = Math.hypot(last.re - target.re, last.im - target.im);
  const bound = eulerTailBound(theta, terms);
  const view = viewFor([{ re: 0, im: 0 }, ...sums, target]);
  const nextSize = Math.abs(theta) ** terms / factorial(terms);

  let message: string;
  if (terms === 1) message = 'One term so far, the 1: a single step to the right. Add terms and each new one turns a quarter-turn anticlockwise from the last.';
  else if (terms === 2) message = `So far 1 + iθ: a step right then a step straight up, of length θ = ${fmt(theta, 2)}. Each new term turns a quarter-turn anticlockwise from the last.`;
  else if (terms < Math.abs(theta))
    message = `The terms are still growing: the next is θ/k times the last, and θ = ${fmt(Math.abs(theta), 2)} is bigger than k = ${terms}. The path swings wide before it can settle.`;
  else if (err > 1e-3) message = `Now each term is smaller than the last, so the spiral tightens on the green point. The gap is ${fmt(err, 4)}, inside the bound ${fmt(bound, 4)} from the next terms.`;
  else
    message = `With ${terms} terms the sum lands on cos θ + i sin θ to within ${err.toExponential(1)}. The real parts of the steps add to the series for cos θ and the vertical ones to the series for sin θ: that is Euler’s formula, e^(iθ) = cos θ + i sin θ.${
      Math.abs(Math.abs(theta) - Math.PI) < 0.011 ? ' At θ = π the spiral ends at −1: e^(iπ) + 1 = 0.' : ''
    }`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The terms of the exponential series drawn head to tail, spiralling to a point on the unit circle">
          <line x1={0} x2={SIZE} y1={view.y(0)} y2={view.y(0)} stroke={INK.axis} />
          <line x1={view.x(0)} x2={view.x(0)} y1={0} y2={SIZE} stroke={INK.axis} />
          <circle cx={view.x(0)} cy={view.y(0)} r={view.scale} fill="none" stroke={INK.muted} strokeDasharray="3 4" />
          {parts.map((t, k) => {
            const from = k === 0 ? { re: 0, im: 0 } : sums[k - 1];
            const to = sums[k];
            return (
              <g key={k}>
                <line x1={view.x(from.re)} y1={view.y(from.im)} x2={view.x(to.re)} y2={view.y(to.im)} stroke={colourOf(k)} strokeWidth={2.4} strokeLinecap="round" />
                <circle cx={view.x(to.re)} cy={view.y(to.im)} r={2} fill={colourOf(k)} />
              </g>
            );
          })}
          <circle cx={view.x(target.re)} cy={view.y(target.im)} r={7} fill="none" stroke={INK.exact} strokeWidth={2} />
          <circle cx={view.x(last.re)} cy={view.y(last.im)} r={4.5} fill={INK.approx} />
          <text x={8} y={18} fontSize={12} fill={INK.dim}>
            1 + iθ + (iθ)²/2! + (iθ)³/3! + …
          </text>
          <text x={8} y={SIZE - 10} fontSize={11} fill={INK.exact}>
            green ring: cos θ + i sin θ
          </text>
        </svg>
        <div className="space-y-1 font-mono text-xs">
          <div className="mb-1 font-sans text-muted-foreground">The terms (iθ)ᵏ/k!</div>
          {parts.slice(0, 12).map((t, k) => (
            <div key={k} className="flex justify-between gap-2">
              <span style={{ color: colourOf(k) }}>k = {k}</span>
              <span className="tabular-nums">
                {fmt(t.re, 3)} {t.im < 0 ? '−' : '+'} {fmt(Math.abs(t.im), 3)}i
              </span>
            </div>
          ))}
          {parts.length > 12 && <div className="text-muted-foreground">… and {parts.length - 12} more, each smaller</div>}
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(last.re, 4)} ${last.im < 0 ? '−' : '+'} ${fmt(Math.abs(last.im), 4)}i`} label={`sum of ${terms} terms`} />
          <DemoStat value={`${fmt(target.re, 4)} ${target.im < 0 ? '−' : '+'} ${fmt(Math.abs(target.im), 4)}i`} label="cos θ + i sin θ" />
          <DemoStat value={err < 1e-12 ? '< 10⁻¹²' : err.toExponential(2)} label="distance between them" />
        </div>
        <DemoCallout tone={err < 1e-3 ? 'emerald' : undefined}>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="angle θ" value={theta} min={-6.28} max={6.28} step={0.01} onValueChange={setTheta} displayValue={`${fmt(theta, 2)} rad`} />
          <LabeledSlider label="number of terms" value={terms} min={1} max={MAX_TERMS} onValueChange={setTerms} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setTerms((n) => Math.min(MAX_TERMS, n + 1))} disabled={terms >= MAX_TERMS}>
            Add a term
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTheta(Math.PI);
              setTerms(MAX_TERMS);
            }}
          >
            θ = π
          </ActionButton>
        </div>
        <DemoNote>
          Term k is the previous one multiplied by iθ/k, computed in floating point. The next term to be added has size |θ|ᵏ/k! = {fmt(nextSize, 4)}. Once k
          passes |θ| the terms shrink faster than any geometric series, so the sum always converges, for every θ.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function factorial(n: number): number {
  let f = 1;
  for (let k = 2; k <= n; k++) f *= k;
  return f;
}
