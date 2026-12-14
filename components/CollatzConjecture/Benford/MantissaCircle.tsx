'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { parseStart } from '@/lib/collatz/input';
import { discrepancy, lsBound, mantissaSequence, type MantissaSequence } from '@/lib/collatz/benford';
import { mulberry32 } from '@/lib/rl/random';
import { NumberField } from '../shared/NumberField';
import { FONT, PixelSvg } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Why Benford: the mantissa circle. Each value x is placed at angle 2π·(log₁₀ x mod 1), so the arc
 * from log₁₀ d to log₁₀(d + 1) holds the values with leading digit d. Benford's law holds exactly
 * when the points spread evenly around the circle. The reader compares a real orbit with powers of
 * 2 and 3 (evenly spread, since log₁₀ 2 and log₁₀ 3 are irrational), the whole numbers 1..N (not
 * evenly spread), and the coin-flip model of the orbit.
 */

const SEQUENCES: { value: MantissaSequence; label: string }[] = [
  { value: 'orbit', label: 'An orbit under T' },
  { value: 'model', label: 'Coin-flip model' },
  { value: 'powers-2', label: 'Powers of 2' },
  { value: 'powers-3', label: 'Powers of 3' },
  { value: 'integers', label: '1, 2, 3, …, N' },
];

export function MantissaCircle() {
  const [kind, setKind] = useState<MantissaSequence>('orbit');
  const [countExp, setCountExp] = useState(30);
  const [text, setText] = useState('3^500');
  const parsed = useMemo(() => parseStart(text), [text]);
  const count = Math.round(10 ** (countExp / 10));
  const needsStart = kind === 'orbit' || kind === 'model';

  const values = useMemo(() => {
    if (needsStart && !parsed.ok) return [];
    return mantissaSequence(kind, count, parsed.ok ? parsed.value : BigInt(1), mulberry32(17));
  }, [kind, count, parsed, needsStart]);
  const d = useMemo(() => discrepancy(values), [values]);
  const N = values.length;

  let callout: string;
  if (needsStart && !parsed.ok) callout = 'Type a positive whole number to start the orbit, such as 3^500, up to 300 digits.';
  else if (kind === 'integers')
    callout = `The whole numbers 1 to ${N} bunch up: every block from 10ᵏ to 10ᵏ⁺¹ fills the circle from the top round, and it stops wherever N falls. The discrepancy, ${d.toFixed(3)}, does not shrink as N grows. The integers are not Benford.`;
  else if (kind === 'orbit' && N < count)
    callout = `This orbit reaches 1 after ${N - 1} steps, so only ${N} points: the spread is ${d.toFixed(3)}. Bigger starts give longer orbits and a more even circle.`;
  else
    callout = `${N} points, discrepancy ${d.toFixed(3)}. ${
      kind === 'orbit'
        ? 'Each step of the orbit turns the point by log₁₀(3/2) or by log₁₀(1/2), both irrational, so it never settles into a repeating pattern and spreads evenly, like the coin-flip model. '
        : kind === 'model'
          ? 'Random turns by log₁₀(3/2) or log₁₀(1/2) spread evenly with probability 1; Lagarias and Soundararajan compare real orbits with exactly this model. '
          : `Each power turns the point by log₁₀ ${kind === 'powers-2' ? '2' : '3'}, an irrational fraction of the circle, so by Weyl’s theorem the points spread evenly. `
    }The bound in the theorem of Lagarias and Soundararajan, 2N^(−1/36), is ${lsBound(N).toFixed(2)} here: true, but it only says something once N passes 2³⁶ ≈ 6.9 × 10¹⁰.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(340, Math.max(260, w * 0.6))} label={`${N} values placed around a circle by log base 10 mod 1, with the arcs for leading digits 1 to 9 marked.`}>
          {(w, h) => {
            const cx = w / 2;
            const cy = h / 2;
            const R = Math.min(w, h) / 2 - 30;
            const at = (t: number, r: number) => [cx + r * Math.sin(2 * Math.PI * t), cy - r * Math.cos(2 * Math.PI * t)] as const;
            const shown = values.length > 2500 ? values.filter((_, i) => i % Math.ceil(values.length / 2500) === 0) : values;
            // A thin histogram ring: 90 bins, bar length ∝ share / expected share.
            const bins = new Array(90).fill(0);
            for (const v of values) bins[Math.min(89, Math.floor(v * 90))]++;
            return (
              <>
                <circle cx={cx} cy={cy} r={R} fill="none" stroke={INK.grid} />
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((dg) => {
                  const t = Math.log10(dg);
                  const [x1, y1] = at(t, R - 8);
                  const [x2, y2] = at(t, R + 8);
                  const mid = (Math.log10(dg) + Math.log10(dg + 1)) / 2;
                  const [lx, ly] = at(mid, R + 18);
                  return (
                    <g key={dg}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.axis} />
                      <text x={lx} y={ly + 4} textAnchor="middle" fontSize={FONT.label} fill={INK.text}>
                        {dg}
                      </text>
                    </g>
                  );
                })}
                {bins.map((c, i) => {
                  const share = N ? c / N : 0;
                  const len = Math.min(R * 0.45, share * 90 * R * 0.2);
                  const t = (i + 0.5) / 90;
                  const [x1, y1] = at(t, R * 0.5);
                  const [x2, y2] = at(t, R * 0.5 + len);
                  return <line key={`h${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.orbit} strokeWidth={2} strokeOpacity={0.55} />;
                })}
                <circle cx={cx} cy={cy} r={R * 0.7} fill="none" stroke={INK.model} strokeDasharray="4 4" strokeOpacity={0.8} />
                {shown.map((v, i) => {
                  const [x, y] = at(v, R);
                  return <circle key={i} cx={x} cy={y} r={2} fill={INK.orbit} fillOpacity={0.6} />;
                })}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Sequence" options={SEQUENCES} value={kind} onValueChange={setKind} />
        {needsStart && <NumberField label="Start" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />}
        <LabeledSlider label="How many terms" value={countExp} min={10} max={40} displayValue={count.toLocaleString('en-US')} onValueChange={(v) => setCountExp(Math.round(v))} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={N} label="Points" />
          <DemoStat value={d.toFixed(3)} label="Discrepancy" tone={d < 0.05 ? 'emerald' : 'amber'} />
          <DemoStat value={lsBound(N).toFixed(2)} label="2N^(−1/36)" />
        </div>
        <DemoCallout tone={kind === 'integers' ? 'amber' : d < 0.05 ? 'emerald' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          Dots: the values on the circle at angle log₁₀ x mod 1; the tick marks split it into the arcs for leading digits 1 to 9, so the arc for 1 is 30% of the circle. Blue
          spokes: a histogram of 90 bins, which reach the dashed pink ring when a bin holds exactly its share. Orbit values are exact BigInts; powers and the model are
          computed in logarithms.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
