'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { continuedFractionOfInterval, convergents, log2Of3, log2Of3Digits } from '@/lib/collatz/log2of3';
import { logBig } from '@/lib/collatz/core';
import { groupDigits } from '@/lib/collatz/input';
import { LOG2_3_CF_OEIS } from '@/lib/collatz/data/log2of3';
import { Axes, FONT, PixelSvg, linear, niceTicks, superscript } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * log₂ 3 computed to the reader's precision with exact BigInt arithmetic, its continued fraction
 * read off only where it is certain, checked against OEIS A028507, and the convergents p/q: the
 * fractions that make 2ᵖ and 3^q closest. The chart shows how close, against the 1/q that every
 * irrational number achieves (Dirichlet), with the big partial quotients 23 and 55 as jumps.
 */

const ROWS = 14;

export function ContinuedFraction() {
  const [bits, setBits] = useState(400);
  const data = useMemo(() => {
    const L = log2Of3(bits);
    const scale = BigInt(1) << BigInt(L.bits);
    const cf = continuedFractionOfInterval({ p: L.lo, q: scale }, { p: L.hi, q: scale });
    const conv = convergents(cf);
    // |q·log₂3 − p| for each convergent, from the interval midpoint (exact to far more digits than shown).
    const mid = (L.lo + L.hi) >> BigInt(1);
    const gaps = conv.map((c) => {
      const diff = c.q * mid - (c.p << BigInt(L.bits));
      const a = diff < BigInt(0) ? -diff : diff;
      return { ...c, log10Q: logBig(c.q) / Math.LN10, log10Gap: a === BigInt(0) ? -Infinity : (logBig(a) - L.bits * Math.LN2) / Math.LN10, above: diff < BigInt(0) };
    });
    return { cf, gaps, digits: log2Of3Digits(Math.floor(bits * 0.3)) };
  }, [bits]);

  const matched = (() => {
    let k = 0;
    while (k < data.cf.length && k < LOG2_3_CF_OEIS.length && Number(data.cf[k]) === LOG2_3_CF_OEIS[k]) k++;
    return k;
  })();
  const compared = Math.min(data.cf.length, LOG2_3_CF_OEIS.length);
  const pts = data.gaps.filter((g) => Number.isFinite(g.log10Gap) && g.k >= 1);
  const big = data.gaps.filter((g) => g.k >= 1 && g.a >= BigInt(20)).map((g) => Number(g.a));

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="font-mono text-xs leading-relaxed [overflow-wrap:anywhere]">
          <span style={{ color: INK.dim }}>log₂ 3 = </span>
          {data.digits.length > 140 ? `${data.digits.slice(0, 140)}…` : data.digits}
        </p>
        <p className="font-mono text-xs leading-relaxed [overflow-wrap:anywhere]">
          <span style={{ color: INK.dim }}>= [</span>
          {data.cf.slice(0, 40).map((a, i) => (
            <span key={i} style={{ color: a >= BigInt(20) ? INK.highlight : INK.orbit }}>
              {i === 0 ? `${a}; ` : `${a}${i < Math.min(39, data.cf.length - 1) ? ', ' : ''}`}
            </span>
          ))}
          <span style={{ color: INK.dim }}>{data.cf.length > 40 ? ', …]' : ']'}</span>
        </p>
        <PixelSvg height={(w) => Math.min(240, Math.max(180, w * 0.4))} label="How close each convergent p/q comes: |q·log₂3 − p| against q, on log scales.">
          {(w, h) => {
            const box = { left: 44, right: w - 10, top: 12, bottom: h - 34 };
            const maxQ = Math.max(2, ...pts.map((g) => g.log10Q));
            const minGap = Math.min(-1, ...pts.map((g) => g.log10Gap));
            const x = linear(0, maxQ, box.left, box.right);
            const y = linear(0.5, minGap * 1.06 - 0.5, box.top, box.bottom);
            return (
              <>
                <Axes
                  box={box}
                  x={x}
                  y={y}
                  xTicks={niceTicks(0, maxQ, 5).filter((t) => Number.isInteger(t))}
                  yTicks={niceTicks(minGap, 0, 4).filter((t) => Number.isInteger(t))}
                  formatX={(v) => `10${superscript(v)}`}
                  formatY={(v) => `10${superscript(v)}`}
                  xLabel="denominator q"
                />
                <line x1={x(0)} y1={y(0)} x2={x(maxQ)} y2={y(-maxQ)} stroke={INK.model} strokeDasharray="4 3" />
                {pts.map((g) => (
                  <circle key={g.k} cx={x(g.log10Q)} cy={y(g.log10Gap)} r={3} fill={g.above ? INK.odd : INK.even} />
                ))}
                <text x={x(maxQ * 0.45) + 8} y={y(-maxQ * 0.45) - 12} fontSize={FONT.tick} fill={INK.model} stroke={INK.background} strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
                  1/q
                </text>
              </>
            );
          }}
        </PixelSvg>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <thead style={{ color: INK.dim }}>
              <tr>
                <th className="pr-2 text-left font-normal">k</th>
                <th className="pr-2 text-right font-normal">aₖ</th>
                <th className="pr-2 text-right font-normal">p (halvings)</th>
                <th className="pr-2 text-right font-normal">q (odd steps)</th>
                <th className="text-right font-normal">2ᵖ vs 3<sup>q</sup></th>
              </tr>
            </thead>
            <tbody>
              {data.gaps.slice(1, ROWS + 1).map((g) => (
                <tr key={g.k}>
                  <td className="pr-2">{g.k}</td>
                  <td className="pr-2 text-right" style={{ color: g.a >= BigInt(20) ? INK.highlight : undefined }}>
                    {String(g.a)}
                  </td>
                  <td className="pr-2 text-right">{groupDigits(g.p)}</td>
                  <td className="pr-2 text-right">{groupDigits(g.q)}</td>
                  <td className="text-right" style={{ color: g.above ? INK.odd : INK.even }}>
                    {g.above ? <>2ᵖ &gt; 3<sup>q</sup></> : <>2ᵖ &lt; 3<sup>q</sup></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Precision" value={bits} min={64} max={4000} step={16} displayValue={`${bits} bits`} onValueChange={(v) => setBits(Math.round(v))} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={data.digits.length - 2} label="Decimal places certain" />
          <DemoStat value={data.cf.length} label="Continued-fraction terms certain" />
          <DemoStat value={`${matched}/${compared}`} label="Agree with OEIS A028507" tone={matched === compared ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={matched === compared ? undefined : 'rose'}>
          {`At ${bits} bits the interval that must contain log₂ 3 pins down ${data.digits.length - 2} decimal places and ${data.cf.length} partial quotients, and the first ${compared} agree with the published table. Orange convergents overshoot (2ᵖ > 3^q, the side a positive cycle needs), cyan ones undershoot. ${
            big.length ? `The large partial quotients ${big.slice(0, 4).join(', ')} (yellow) make the convergent before them unusually good: ` : ''
          }${
            big.includes(55) ? '301994/190537 is so close that 2³⁰¹⁹⁹⁴ and 3¹⁹⁰⁵³⁷ differ by a factor of only 1 + 6.5 × 10⁻⁸, and every one of these near misses is a place a cycle could hide.' : 'push the precision up to see the 55.'
          }`}
        </DemoCallout>
        <DemoNote>
          ln 2 and ln 3 are summed from the series for atanh(1/3) and atanh(1/5) in exact integer arithmetic with a bound on the error, so log₂ 3 is known to lie in an
          interval; only digits and terms that agree at both ends are shown. Published terms: OEIS A028507 (CC BY-SA 4.0), first 200.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
