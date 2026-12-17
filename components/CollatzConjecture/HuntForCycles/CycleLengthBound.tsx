'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cycleBoundFromVerification } from '@/lib/collatz/log2of3';
import { groupDigits } from '@/lib/collatz/input';
import { Axes, FONT, PixelSvg, linear, superscript } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * From a verification bound to a minimum cycle length. If every start up to X₀ reaches 1, every
 * number in a non-trivial positive cycle exceeds X₀, so with K odd steps and N steps of T,
 * log₂ 3 < N/K < log₂ 3 + log₂(1 + 1/(3X₀)). The smallest denominator of a fraction in that window,
 * found exactly, bounds K from below. The chart redoes this for every X₀ = 2ᵏ.
 */

const K_MIN = 8;
const K_MAX = 120;

const MARKS: { k: number; label: string }[] = [
  { k: 40, label: 'Eliahou 1993' },
  { k: 71, label: 'Barina 2025' },
];

export function CycleLengthBound() {
  const [k, setK] = useState(40);
  const curve = useMemo(() => {
    const out: { k: number; log10: number }[] = [];
    for (let j = K_MIN; j <= K_MAX; j++) {
      const b = cycleBoundFromVerification(BigInt(1) << BigInt(j), undefined, 800);
      out.push({ k: j, log10: Math.log10(Number(b.collatzSteps)) });
    }
    return out;
  }, []);
  const b = useMemo(() => cycleBoundFromVerification(BigInt(1) << BigInt(k)), [k]);

  let callout = `If every start below 2${superscript(k)} reaches 1, a cycle of other numbers would need N/K inside a window of width about ${b.window.toExponential(1)} above log₂ 3. The simplest fraction there is ${groupDigits(b.tSteps)}/${groupDigits(b.oddSteps)}, so the cycle needs at least ${groupDigits(b.oddSteps)} odd steps and ${groupDigits(b.collatzSteps)} Collatz steps in all.`;
  if (k === 40)
    callout += ' This is Shalom Eliahou’s 1993 bound: with the checks of the time, past 2⁴⁰, any cycle has at least 17,087,915 steps of T (odd and even values, counted once each).';
  if (k === 71)
    callout +=
      ' David Barina finished checking every start below 2⁷¹ in January 2025. This simple window gives 7.2 × 10¹⁰ odd steps; Christian Hercher’s sharper estimate of the window (2023) needs only 3 × 2⁶⁹ to reach the next convergent, 217,976,794,617/137,528,045,312, so a cycle needs more than 1.375 × 10¹¹ odd steps, and at least 355,504,839,929 Collatz steps in all.';
  if (k < 20) callout += ' Small bounds give tiny windows that many fractions fit in; the bound grows in jumps when the window shrinks past a convergent.';

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(240, Math.max(180, w * 0.42))} label={`Minimum length of a non-trivial cycle against the verification bound 2^k, for k from ${K_MIN} to ${K_MAX}.`}>
          {(w, h) => {
            const box = { left: 44, right: w - 10, top: 14, bottom: h - 34 };
            const maxY = Math.ceil(Math.max(...curve.map((c) => c.log10)));
            const x = linear(K_MIN, K_MAX, box.left, box.right);
            const y = linear(0, maxY, box.bottom, box.top);
            let d = '';
            curve.forEach((c, i) => {
              const px = x(c.k).toFixed(1);
              const py = y(c.log10).toFixed(1);
              d += i === 0 ? `M${px},${py}` : `H${px}V${py}`;
            });
            const here = curve.find((c) => c.k === k);
            return (
              <>
                <Axes
                  box={box}
                  x={x}
                  y={y}
                  xTicks={[20, 40, 60, 80, 100, 120]}
                  yTicks={[0, 10, 20, 30, 40].filter((t) => t <= maxY)}
                  formatX={(v) => `2${superscript(v)}`}
                  formatY={(v) => `10${superscript(v)}`}
                  xLabel="every start below this reaches 1"
                />
                <path d={d} stroke={INK.holds} strokeWidth={2} fill="none" />
                {MARKS.map((m) => {
                  const c = curve.find((cc) => cc.k === m.k);
                  if (!c) return null;
                  return (
                    <g key={m.k}>
                      <circle cx={x(m.k)} cy={y(c.log10)} r={4} fill={INK.data} />
                      <text x={x(m.k) + (m.k === 40 ? 6 : -6)} y={y(c.log10) + (m.k === 40 ? 16 : -8)} textAnchor={m.k === 40 ? 'start' : 'end'} fontSize={FONT.tick} fill={INK.data} stroke={INK.background} strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
                        {m.label}
                      </text>
                    </g>
                  );
                })}
                {here && <circle cx={x(k)} cy={y(here.log10)} r={5} fill="none" stroke={INK.highlight} strokeWidth={2} />}
                <text x={box.left + 4} y={box.top + 12} fontSize={FONT.label} fill={INK.text} stroke={INK.background} strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
                  shortest possible cycle (steps of 3n + 1)
                </text>
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Verified up to" value={k} min={K_MIN} max={K_MAX} displayValue={`2^${k}`} onValueChange={(v) => setK(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={groupDigits(b.oddSteps)} label="Fewest odd steps K" />
          <DemoStat value={groupDigits(b.tSteps)} label="Fewest halvings N" />
          <DemoStat value={groupDigits(b.collatzSteps)} label="Fewest steps of 3n + 1" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The window uses x<sub>min</sub> &gt; X₀ and log₂(1 + 1/(3X₀)) ≤ 1/(3X₀ ln 2), with every quantity rounded outward, and the simplest fraction is found exactly with the
          Stern–Brocot tree. The steps to the right of 2⁷¹ are hypothetical: they show what future checks would buy.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
