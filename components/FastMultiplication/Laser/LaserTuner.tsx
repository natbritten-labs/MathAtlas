'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestLaser, easyLaser, laserAt } from '@/lib/fast-multiplication/exponent';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

const LOW = 0.2;
const TOP = 1 / 3;
const STEPS = 400;

/**
 * The laser method on the complete Coppersmith–Winograd tensor, at its first level. Each word in a large power
 * is kept or dropped by the mix of pieces it uses: share α for each of the three q-sized kinds, β = 1/3 − α for
 * each of the three corner kinds. Each choice of α gives a bound; the demo finds the best.
 */
export function LaserTuner() {
  const [q, setQ] = useState(6);
  const [step, setStep] = useState(STEPS);
  const alpha = LOW + ((TOP - LOW) * step) / STEPS;
  const omega = laserAt(q, alpha);
  const best = bestLaser(q);
  const curve = Array.from({ length: 121 }, (_, i) => LOW + ((TOP - LOW) * i) / 120);
  const values = curve.map((a) => laserAt(q, a));
  const yTop = Math.min(2.8, Math.max(...values) + 0.01);
  const yLow = Math.floor((best.omega - 0.02) * 50) / 50;
  return (
    <DemoFrame>
      <Board>
        <Caption>
          The bound on ω for each share α. At α = 1/3 the corner pieces are left out and this is the easy construction; giving them a little share does better.
        </Caption>
        <PixelSvg height={240} label={`Bound on omega against the share alpha, for q = ${q}`}>
          {(w, h) => {
            const b = { left: 48, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(LOW, TOP, b.left, b.right);
            const y = linear(yLow, yTop, b.bottom, b.top);
            const gap = yTop - yLow > 0.25 ? 0.1 : 0.05;
            const ticks = Array.from({ length: 20 }, (_, i) => Math.ceil(yLow / gap - 1e-9) * gap + i * gap).filter((t) => t <= yTop + 1e-9);
            const inside = curve.map((a, i) => [a, values[i]] as const).filter(([, v]) => v <= yTop);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[0.2, 0.25, 0.3, TOP]} yTicks={ticks} formatX={(t) => (t === TOP ? '1/3' : t.toFixed(2))} formatY={(t) => t.toFixed(2)} xLabel="α, the share of each q-sized kind" yLabel="bound on ω" />
                <path d={pathThrough(inside.map(([a, v]) => [x(a), y(v)] as const))} fill="none" stroke={INK.product} strokeWidth={2.5} />
                <circle cx={x(best.alpha)} cy={y(best.omega)} r={5} fill="none" stroke={INK.c} strokeWidth={2} />
                {omega <= yTop && <circle cx={x(alpha)} cy={y(omega)} r={6} fill={INK.picked} />}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.product, 'bound for each α'], [INK.picked, 'your α'], [INK.c, 'the best α']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="q" value={q} min={2} max={12} onValueChange={setQ} />
          <LabeledSlider label="α" value={step} min={0} max={STEPS} onValueChange={setStep} displayValue={step === STEPS ? '1/3' : alpha.toFixed(4)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={omega > 3 ? 'over 3' : omega.toFixed(4)} label="your bound" tone="violet" />
          <DemoStat value={best.alpha.toFixed(4)} label="best α" />
          <DemoStat value={best.omega.toFixed(4)} label="best bound" />
        </div>
        <DemoCallout>
          {step === STEPS
            ? `With α = 1/3 this is the easy construction, ${easyLaser(q).toFixed(4)}. Move α down a little to give the corner pieces a share.`
            : omega - best.omega < 5e-4
              ? `ω ≤ ${omega.toFixed(4)}: the best share for q = ${q}.${q === 6 ? ' Coppersmith and Winograd’s first-level bound, 2.388, came from this choice.' : ''}`
              : `ω ≤ ${omega.toFixed(4)}. The best share for q = ${q} is α = ${best.alpha.toFixed(4)}, giving ${best.omega.toFixed(4)}.`}
        </DemoCallout>
        <DemoNote>
          The complete tensor adds three corner terms, x<sub>0</sub>y<sub>0</sub>z<sub>q+1</sub>, x<sub>0</sub>y<sub>q+1</sub>z<sub>0</sub> and x<sub>q+1</sub>y<sub>0</sub>z<sub>0</sub>, still with q + 2 products. In the N-th power, the method keeps the words
          that use each q-sized kind a share α of the time and each corner kind a share β = 1/3 − α. About e<sup>NH</sup> of them become independent products, where H is the entropy of the mix, and the τ-theorem does the rest. Squaring the tensor first
          took Coppersmith and Winograd to 2.3755; later records came from higher powers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
