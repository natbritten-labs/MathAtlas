'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { evenBernoulli, vonStaudtDenominator } from '@/lib/fermat/bernoulli';
import { primesUpTo } from '@/lib/langlands/arith';
import { Axes, Board, Ink, Key, PixelSvg, linear, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const K = 60;
const PRIMES = primesUpTo(1000).filter((p) => p > 2);

/** Bernoulli numbers as exact fractions, with the primes in their numerators. */
export function BernoulliTable() {
  const [k, setK] = useState(16);
  const table = useMemo(() => evenBernoulli(K), []);
  const logs = useMemo(() => table.map(({ num, den }) => (num.toString().replace('-', '').length + Math.log10(Number(`0.${num.toString().replace('-', '').slice(0, 15)}`))) - Math.log10(Number(den))), [table]);
  const { num, den } = table[k];
  const abs = num < BigInt(0) ? -num : num;
  const hits = useMemo(() => PRIMES.filter((p) => abs % BigInt(p) === BigInt(0)), [abs]);
  // p | numerator matters for p when 2k ≤ p − 3.
  const irregular = hits.filter((p) => 2 * k <= p - 3);
  const trivial = hits.filter((p) => 2 * k > p - 3);
  const parts: number[] = [];
  for (const p of primesUpTo(2 * k + 1)) if ((2 * k) % (p - 1) === 0) parts.push(p);

  return (
    <DemoFrame>
      <Board>
        <div className="text-center">
          <p className="font-serif text-lg" style={{ color: INK.dim }}>B<sub>{2 * k}</sub> =</p>
          <div className="mx-auto inline-block max-w-full font-mono text-sm sm:text-base">
            <p className="border-b border-slate-500 px-3 pb-1 [overflow-wrap:anywhere]">
              {num < BigInt(0) ? '−' : ''}
              <Ink c={irregular.length ? INK.fails : INK.z}>{abs.toString()}</Ink>
            </p>
            <p className="pt-1" style={{ color: INK.data }}>{den.toString()}</p>
          </div>
        </div>
        <PixelSvg height={190} label="Size of the Bernoulli numbers on a logarithmic scale.">
          {(w, h) => {
            const box = { left: 44, right: w - 12, top: 12, bottom: h - 34 };
            const lo = Math.min(...logs.slice(1));
            const hi = Math.max(...logs);
            const x = linear(0, 2 * K, box.left, box.right);
            const y = linear(Math.floor(lo), Math.ceil(hi / 20) * 20, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 20, 40, 60, 80, 100, 120]} yTicks={[0, 20, 40, 60, 80, 100].filter((t) => t <= Math.ceil(hi / 20) * 20)} formatY={(v) => (v === 0 ? '1' : `10${superscript(v)}`)} xLabel="index 2k" yLabel="size of B" />
                {logs.map((v, i) => i > 0 && <circle key={i} cx={x(2 * i)} cy={y(v)} r={i === k ? 6 : 3} fill={i % 2 ? INK.x : INK.y} stroke={i === k ? INK.picked : 'none'} strokeWidth={2} />)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.x, 'positive'], [INK.y, 'negative'], [INK.picked, 'your choice']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Index 2k" value={2 * k} min={2} max={2 * K} step={2} onValueChange={(v) => setK(v / 2)} />
        <div className="flex flex-wrap gap-2">
          {[2, 12, 32, 44, 58, 68].map((v) => (
            <ActionButton key={v} onClick={() => setK(v / 2)}>
              B{String(v).split('').map((d) => '₀₁₂₃₄₅₆₇₈₉'[+d]).join('')}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={irregular.length ? irregular.join(', ') : 'none'} label="primes below 1000 made irregular by this number" tone={irregular.length ? 'rose' : 'emerald'} />
          <DemoStat className="[&>div:first-child]:whitespace-normal" value={parts.join(' · ')} label={`the denominator, ${vonStaudtDenominator(2 * k).toString()}`} tone="amber" />
        </div>
        <DemoCallout tone={irregular.length ? 'rose' : 'emerald'}>
          {irregular.length
            ? `${irregular.join(' and ')} ${irregular.length > 1 ? 'divide' : 'divides'} the numerator of B with index ${2 * k}, so ${irregular.length > 1 ? 'these primes are' : `${irregular[0]} is`} irregular, and Kummer’s first proof does not cover ${irregular.length > 1 ? 'them' : 'it'}.`
            : `No prime from ${2 * k + 3} to 1000 divides this numerator, so this Bernoulli number spoils none of them.`}
          {trivial.length > 0 && ` The prime${trivial.length > 1 ? 's' : ''} ${trivial.join(', ')} also divide${trivial.length > 1 ? '' : 's'} it, but the test for a prime p only uses indices up to p − 3.`}
        </DemoCallout>
        <DemoNote>The denominator is the product of the primes p for which p − 1 divides 2k, a rule found by Karl von Staudt and Thomas Clausen in 1840. The numerators follow no such simple rule.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
