'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cycleFromPattern, isRepetition, patternOf } from '@/lib/collatz/cycles';
import { mulberry32 } from '@/lib/collatz/generalised';
import { shortNumber } from '@/lib/collatz/input';
import { PixelSvg, FONT, linear, pathThrough, WRAP_STAT } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * The cycle equation, live. The reader sets a pattern of odd and even steps; the page solves
 * n·(2ᴺ − 3ᴷ) = S exactly for the one number whose orbit repeats that pattern for ever, then runs
 * the map on it to confirm. Usually n is a fraction with an odd denominator; for a handful of
 * patterns it is an integer: 1 → 2, and the negative cycles through −1, −5 and −17.
 */

const MAX_STEPS = 24;
const B = (n: number) => BigInt(n);

const PRESETS: { label: string; bits: number[] }[] = [
  { label: '1 → 2', bits: [1, 0] },
  { label: '−1', bits: [1] },
  { label: '−5 → −7 → −10', bits: patternOf(B(-5), B(1), 3) },
  { label: 'the −17 cycle', bits: patternOf(B(-17), B(1), 11) },
];

function fraction(num: bigint, den: bigint): string {
  return den === BigInt(1) ? shortNumber(num, 18) : `${shortNumber(num, 14)}/${shortNumber(den, 14)}`;
}

export function CycleEquation() {
  const [bits, setBits] = useState<number[]>([1, 1, 0, 0]);
  const [seed, setSeed] = useState(1);
  const c = useMemo(() => cycleFromPattern(bits), [bits]);
  const N = bits.length;
  const K = c.odd;
  const integer = c.den === BigInt(1);
  const repeated = isRepetition(bits);

  const setLength = (n: number) => {
    const len = Math.max(1, Math.min(MAX_STEPS, Math.round(n)));
    setBits((b) => (len <= b.length ? b.slice(0, len) : [...b, ...Array(len - b.length).fill(0)]));
  };
  const flip = (j: number) => setBits((b) => b.map((v, i) => (i === j ? 1 - v : v)));
  const random = () => {
    const rand = mulberry32(seed * 7919);
    setSeed((s) => s + 1);
    setBits(Array.from({ length: N }, () => (rand() < 0.5 ? 1 : 0)));
  };

  // Values of the orbit, as floats for the picture (two laps).
  const values = useMemo(() => {
    const den = Number(c.den);
    const lap = c.orbit.map((x) => Number(x) / den);
    return [...lap, ...lap, lap[0]];
  }, [c]);

  let callout: string;
  if (K === 0) {
    callout = `With no odd step S = 0, so n = 0: halving 0 gives 0 for ever. Every pattern with at least one odd step has S > 0 and a non-zero n.`;
  } else if (integer && c.num > BigInt(0)) {
    callout = repeated
      ? `This pattern is the trivial cycle repeated, so its cycle is 1 → 2 → 1 again, entered at n = ${fraction(c.num, c.den)}. No other positive whole number is known to cycle.`
      : `n = ${fraction(c.num, c.den)}: this is the trivial cycle 1 → 2 → 1${c.num === BigInt(2) ? ', entered at 2' : ''}, with 2^${N} − 3^${K} = ${shortNumber(c.gap, 16)} and S = ${shortNumber(c.S, 16)}. Try changing a step: n stops being a whole number at once.`;
  } else if (integer && c.num < BigInt(0)) {
    callout = `n = ${fraction(c.num, c.den)}, a negative whole number: here 3^${K} > 2^${N}, so the gap is negative and so is n. This is one of the cycles among the negative integers, which are the 3n − 1 problem in disguise (see Other Rules and Beyond the Integers).`;
  } else if (c.gap > BigInt(0)) {
    callout = `2^${N} − 3^${K} = ${shortNumber(c.gap, 16)} is positive, so n = ${fraction(c.num, c.den)} is positive, but it is a fraction. Its orbit really does repeat the pattern, as the chart shows. A positive whole-number cycle needs the gap to divide S exactly, which forces 2^${N} to sit only slightly above 3^${K}: for a cycle of numbers above 2⁷¹, within a factor 1 + 1/(3·2⁷¹).`;
  } else {
    callout = `3^${K} exceeds 2^${N}, so the gap ${shortNumber(c.gap, 16)} is negative and n = ${fraction(c.num, c.den)} is a negative fraction. Positive cycles need more halvings: at least ${Math.ceil(K * Math.log2(3) + 1e-9)} steps for ${K} odd ones, since 2ᴺ must beat 3ᴷ.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Parity pattern">
          {bits.map((v, j) => (
            <button
              key={j}
              type="button"
              onClick={() => flip(j)}
              aria-label={`Step ${j + 1}: ${v ? 'odd' : 'even'}`}
              className="h-8 w-8 rounded-md border text-xs font-semibold"
              style={{ borderColor: v ? INK.odd : INK.even, color: v ? INK.odd : INK.even, background: 'transparent' }}
            >
              {v ? 'O' : 'E'}
            </button>
          ))}
        </div>
        <PixelSvg height={(w) => Math.min(200, Math.max(150, w * 0.32))} label={`The orbit of n = ${fraction(c.num, c.den)} over two laps of the pattern.`}>
          {(w, h) => {
            const box = { left: 12, right: w - 12, top: 22, bottom: h - 18 };
            const lo = Math.min(...values);
            const hi = Math.max(...values);
            const pad = (hi - lo) * 0.08 || 1;
            const x = linear(0, values.length - 1, box.left, box.right);
            const y = linear(lo - pad, hi + pad, box.bottom, box.top);
            return (
              <>
                {values.slice(0, -1).map((v, j) => {
                  const odd = bits[j % N] === 1;
                  return <path key={j} d={pathThrough([[x(j), y(v)], [x(j + 1), y(values[j + 1])]])} stroke={odd ? INK.odd : INK.even} strokeWidth={2} fill="none" />;
                })}
                {values.map((v, j) => (
                  <circle key={`p${j}`} cx={x(j)} cy={y(v)} r={j % N === 0 ? 4 : 2.5} fill={j % N === 0 ? INK.highlight : INK.orbit} />
                ))}
                <line x1={x(N)} x2={x(N)} y1={box.top} y2={box.bottom} stroke={INK.grid} strokeDasharray="3 3" />
                <text x={box.left} y={14} fontSize={FONT.tick} fill={INK.dim}>
                  {w < 560 ? `orange odd · cyan even · yellow n, again after ${N} steps` : `orange = odd step (3x + 1)/2 · cyan = even step x/2 · yellow = n, back after ${N} steps`}
                </text>
              </>
            );
          }}
        </PixelSvg>
        <p className="font-mono text-xs [overflow-wrap:anywhere]" style={{ color: INK.dim }}>
          n = {fraction(c.num, c.den)} → {c.orbit.slice(1, 6).map((x) => fraction(x, c.den)).join(' → ')}
          {N > 6 ? ' → …' : ''} → n
        </p>
      </div>
      <DemoControls>
        <LabeledSlider label="Steps in the pattern, N" value={N} min={1} max={MAX_STEPS} onValueChange={setLength} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setBits(p.bits)}>
              {p.label}
            </ActionButton>
          ))}
          <ActionButton onClick={random}>Random pattern</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${N} / ${K}`} label="Steps N / odd steps K" />
          <DemoStat value={shortNumber(c.gap, 14)} label="2ᴺ − 3ᴷ" alarming={c.gap < BigInt(0)} className={WRAP_STAT} />
          <DemoStat value={shortNumber(c.S, 14)} label="S" className={WRAP_STAT} />
          <DemoStat value={fraction(c.num, c.den)} label="n = S/(2ᴺ − 3ᴷ)" tone={integer ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={integer && c.num > BigInt(0) ? 'emerald' : integer && c.num < BigInt(0) ? 'rose' : undefined}>{callout}</DemoCallout>
        <DemoNote>
          Tap a step to switch it between odd (O) and even (E). Every pattern has exactly one solution n, computed exactly; the orbit printed above is the map run on n,
          as numerators over the same odd denominator.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
