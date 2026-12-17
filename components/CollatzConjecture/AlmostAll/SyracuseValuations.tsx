'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { parseStart, shortNumber } from '@/lib/collatz/input';
import { meanVariance, orbitValuations, pairTable, totalVariation, valuationTable, valuationsOfOddRange } from '@/lib/collatz/syracuse';
import { NumberField } from '../shared/NumberField';
import { Axes, FONT, PixelSvg, linear, niceTicks, WRAP_STAT } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * The Syracuse random variables, measured. Each Syracuse step divides 3N + 1 by 2^a with
 * a = ν₂(3N + 1); Tao's valuation heuristic says these a behave like independent Geom(2) variables
 * (P(a = k) = 2^{−k}). The reader picks either the orbit of a number or a run of consecutive odd
 * numbers, and the demo tabulates the real valuations against the geometric law, with a pair table
 * for independence.
 */

type Source = 'orbit' | 'range';

const MAX_A = 8;
const ORBIT_CAP = 40_000;

export function SyracuseValuations() {
  const [source, setSource] = useState<Source>('orbit');
  const [text, setText] = useState('7^300');
  const [rangeExp, setRangeExp] = useState(10);
  const parsed = useMemo(() => parseStart(text), [text]);

  const data = useMemo(() => {
    if (!parsed.ok) return null;
    if (source === 'orbit') {
      const { valuations, reachedOne } = orbitValuations(parsed.value, ORBIT_CAP);
      return { valuations, reachedOne };
    }
    return { valuations: valuationsOfOddRange(parsed.value, 2 ** rangeExp), reachedOne: true };
  }, [parsed, source, rangeExp]);

  const stats = useMemo(() => {
    if (!data || data.valuations.length === 0) return null;
    const table = valuationTable(data.valuations, MAX_A);
    const pairs = pairTable(data.valuations);
    const { mean, variance } = meanVariance(data.valuations);
    const ones = data.valuations.findIndex((a) => a !== 1);
    return {
      table,
      pairs,
      mean,
      variance,
      tv: totalVariation(table.observed, table.expected),
      pairTv: totalVariation(pairs.observed.flat(), pairs.expected.flat()),
      leadingOnes: ones === -1 ? data.valuations.length : ones,
      logFactor: Math.log(3) - mean * Math.log(2),
    };
  }, [data]);

  const n = data?.valuations.length ?? 0;
  let callout: string;
  let tone: 'rose' | 'emerald' | 'amber' | 'blue' = 'blue';
  if (!parsed.ok) {
    callout = 'Type a positive whole number, such as 7^300 or 2^500 + 1, up to 300 digits.';
    tone = 'rose';
  } else if (!stats) {
    callout = 'This start is already 1 (or a power of 2, whose odd part is 1), so its Syracuse orbit has no steps. Try a larger odd number.';
    tone = 'amber';
  } else if (source === 'range') {
    callout = `Over 2^${rangeExp} consecutive odd numbers, a = 1 for exactly half of them, a = 2 for a quarter, and so on, because whether 2^k divides 3N + 1 depends only on N mod 2^k. The match is exact up to a = ${Math.min(rangeExp, MAX_A - 1)}: this is the sense in which a single valuation is a Geom(2) variable.`;
    tone = 'emerald';
  } else if (stats.leadingOnes > 20) {
    callout = `The first ${stats.leadingOnes} valuations are all 1: numbers of the form 2^k − 1 climb for k − 1 Syracuse steps before anything random happens. After that the orbit settles into the geometric pattern; the total variation from Geom(2) here is ${stats.tv.toFixed(3)}.`;
    tone = 'amber';
  } else if (n < 60) {
    callout = `Only ${n} Syracuse steps, too few for the proportions to mean much. Type a bigger start, such as a 100-digit number, for a long orbit.`;
  } else {
    callout = `${n} real valuations, mean ${stats.mean.toFixed(3)} (Geom(2) has mean 2 and variance 2; here ${stats.variance.toFixed(2)}). Total variation from Geom(2): ${stats.tv.toFixed(3)}; consecutive pairs against independence: ${stats.pairTv.toFixed(3)}. Each step multiplies by 3/2^a, so ln N changes by ${stats.logFactor.toFixed(3)} per step on average, against ln(3/4) = −0.288 for the model: the orbit drifts down.`;
    tone = stats.tv < 0.05 ? 'emerald' : 'blue';
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(260, Math.max(200, w * 0.42))} label="Proportions of the 2-adic valuations a = 1 to 8 or more, measured (blue bars) against the geometric law 2 to the minus a (pink dots).">
          {(w, h) => {
            const box = { left: 44, right: w - 10, top: 14, bottom: h - 36 };
            const x = linear(0.4, MAX_A + 0.6, box.left, box.right);
            const top = Math.max(0.6, ...(stats ? stats.table.observed : [0])) * 1.05;
            const y = linear(0, top, box.bottom, box.top);
            const bw = ((box.right - box.left) / MAX_A) * 0.6;
            return (
              <>
                <Axes
                  box={box}
                  x={x}
                  y={y}
                  xTicks={Array.from({ length: MAX_A }, (_, i) => i + 1)}
                  yTicks={niceTicks(0, top, 4)}
                  formatX={(v) => (v === MAX_A ? `${MAX_A}+` : String(v))}
                  xLabel="a = ν₂(3N + 1)"
                  yLabel="proportion"
                />
                {stats &&
                  stats.table.observed.map((p, a) =>
                    a === 0 ? null : <rect key={a} x={x(a) - bw / 2} y={y(p)} width={bw} height={Math.max(0, box.bottom - y(p))} fill={INK.orbit} fillOpacity={0.85} />,
                  )}
                {stats &&
                  stats.table.expected.map((p, a) =>
                    a === 0 ? null : <circle key={`e${a}`} cx={x(a)} cy={y(p)} r={4.5} fill="none" stroke={INK.model} strokeWidth={2} />,
                  )}
                <text x={box.right} y={box.top + 4} textAnchor="end" fontSize={FONT.tick} fill={INK.model}>
                  ○ Geom(2): 2⁻ᵃ
                </text>
              </>
            );
          }}
        </PixelSvg>
        {stats && (
          <div className="overflow-x-auto">
            <table className="mx-auto text-xs tabular-nums" aria-label="Consecutive pairs of valuations, measured against independent Geom(2)">
              <caption className="pb-1 text-left" style={{ color: INK.dim }}>
                Consecutive pairs (aᵢ, aᵢ₊₁): measured / independent
              </caption>
              <thead>
                <tr style={{ color: INK.dim }}>
                  <th className="px-2 text-left font-normal">aᵢ \ aᵢ₊₁</th>
                  {['1', '2', '3+'].map((c) => (
                    <th key={c} className="px-2 font-normal">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.pairs.observed.map((row, i) => (
                  <tr key={i}>
                    <td className="px-2" style={{ color: INK.dim }}>
                      {['1', '2', '3+'][i]}
                    </td>
                    {row.map((p, j) => (
                      <td key={j} className="px-2 text-center">
                        <span style={{ color: INK.orbit }}>{p.toFixed(3)}</span>
                        <span style={{ color: INK.dim }}> / </span>
                        <span style={{ color: INK.model }}>{stats.pairs.expected[i][j].toFixed(3)}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Valuations from"
          options={[
            { value: 'orbit', label: 'Along one orbit' },
            { value: 'range', label: 'Consecutive odd numbers' },
          ]}
          value={source}
          onValueChange={setSource}
        />
        <NumberField label={source === 'orbit' ? 'Start N (its odd part is followed)' : 'First odd number'} value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        {source === 'range' && (
          <LabeledSlider label="How many odd numbers" value={rangeExp} min={4} max={14} displayValue={`2^${rangeExp}`} onValueChange={(v) => setRangeExp(Math.round(v))} />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n} label={source === 'orbit' ? 'Syracuse steps to 1' : 'Odd numbers'} />
          <DemoStat value={stats ? stats.mean.toFixed(3) : '—'} label="Mean a (model: 2)" />
          <DemoStat value={stats ? stats.tv.toFixed(3) : '—'} label="Distance from Geom(2)" tone="fuchsia" />
          <DemoStat value={parsed.ok ? shortNumber(parsed.value, 12) : '—'} label="Start" className={WRAP_STAT} />
        </div>
        {source === 'orbit' && data && !data.reachedOne && <DemoNote>Stopped after {ORBIT_CAP.toLocaleString('en-US')} Syracuse steps.</DemoNote>}
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Blue: measured proportions. Pink circles: the geometric law P(a = k) = 2⁻ᵏ, with the last bar collecting a ≥ 8. The distance is total variation, half the sum of the
          differences. All arithmetic is exact, in BigInt.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
