'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { fftMultiply, fromDigits, karatsuba, randomDigits, schoolbook, toDigits } from '@/lib/algorithms/core/multiply';
import { seededRng } from '@/lib/algorithms/core/random';
import { CountChart } from '../shared/CountChart';
import { INK, seriesColour } from '../shared/palette';
import { TextField } from '../shared/TextField';

const nf = new Intl.NumberFormat('en-GB');
const MAX_TYPED = 400;

/** Complex multiplications in an FFT product: one per butterfly, plus the pointwise products. */
const fftWork = (r: ReturnType<typeof fftMultiply>) => r.butterflies + r.size;

function parseNumber(s: string): { value: string } | { error: string } {
  const t = s.replace(/[\s,_]/g, '');
  if (!t) return { error: 'enter a whole number' };
  if (!/^\d+$/.test(t)) return { error: 'use the digits 0–9 only' };
  return { value: t };
}

function abbreviate(s: string): string {
  return s.length <= 44 ? s : `${s.slice(0, 20)}…${s.slice(-20)}`;
}

/**
 * Multiplying big whole numbers three ways: long multiplication (n² digit products), Karatsuba's
 * three half-size products (n^1.585), and the FFT (about n log n). The counts are measured from
 * the real computations, and all three products are checked against JavaScript's BigInt.
 */
export function MultiplyRaceDemo() {
  const [source, setSource] = useState<'random' | 'typed'>('random');
  const [power, setPower] = useState(8);
  const [seed, setSeed] = useState(1);
  const [x, setX] = useState('31415926535897932384');
  const [y, setY] = useState('27182818284590452353');
  const digits = 2 ** power;
  const px = parseNumber(x);
  const py = parseNumber(y);
  const pair = useMemo((): [string, string] | null => {
    if (source === 'random') {
      const rng = seededRng(seed * 1000 + power);
      return [randomDigits(digits, rng), randomDigits(digits, rng)];
    }
    const a = parseNumber(x);
    const b = parseNumber(y);
    return 'value' in a && 'value' in b ? [a.value, b.value] : null;
  }, [source, seed, power, digits, x, y]);
  const result = useMemo(() => {
    if (!pair) return null;
    const a = toDigits(pair[0]);
    const b = toDigits(pair[1]);
    const s = schoolbook(a, b);
    const k = karatsuba(a, b);
    const f = fftMultiply(a, b);
    const exact = (BigInt(pair[0]) * BigInt(pair[1])).toString();
    const product = fromDigits(s.digits);
    return { s, k, f, product, agree: product === exact && fromDigits(k.digits) === exact && fromDigits(f.digits) === exact, n: Math.max(a.length, b.length) };
  }, [pair]);
  const chart = useMemo(() => {
    const rng = seededRng(99);
    const rows: { d: number; s: number; k: number; f: number }[] = [];
    for (let p = 1; p <= 10; p++) {
      const d = 2 ** p;
      const a = toDigits(randomDigits(d, rng));
      const b = toDigits(randomDigits(d, rng));
      rows.push({ d, s: schoolbook(a, b).multiplications, k: karatsuba(a, b).multiplications, f: fftWork(fftMultiply(a, b)) });
    }
    return rows;
  }, []);

  const here = result ? result.n : digits;
  const series = [
    { label: 'long multiplication', colour: seriesColour(0), points: chart.map((r) => [r.d, r.s] as [number, number]) },
    { label: 'Karatsuba', colour: seriesColour(1), points: chart.map((r) => [r.d, r.k] as [number, number]) },
    { label: 'FFT (complex multiplications)', colour: seriesColour(2), points: chart.map((r) => [r.d, r.f] as [number, number]) },
    ...(result
      ? [
          {
            label: 'your numbers',
            colour: INK.current,
            dotsOnly: true,
            points: [
              [here, result.s.multiplications],
              [here, result.k.multiplications],
              [here, fftWork(result.f)],
            ] as [number, number][],
          },
        ]
      : []),
  ];

  let callout: string;
  if (!result) callout = 'Type two whole numbers.';
  else if (result.n < 8) callout = 'For numbers this short, long multiplication is as quick as anything. Make them longer.';
  else {
    const ratio = result.s.multiplications / result.k.multiplications;
    callout = `${nf.format(result.n)}-digit numbers: long multiplication needs ${nf.format(result.s.multiplications)} digit products, Karatsuba ${nf.format(result.k.multiplications)} (${ratio.toFixed(1)} times fewer), and the FFT about ${nf.format(fftWork(result.f))} complex multiplications. Doubling the length multiplies these by 4, by 3, and by a little over 2. ${result.agree ? 'All three products agree with BigInt.' : 'The products disagree!'}`;
  }

  return (
    <DemoFrame>
      <div className="space-y-2 p-2" style={{ background: INK.background }}>
        <CountChart series={series} xLabel="digits in each number" yLabel="multiplications" height={250} label="Multiplications needed against number length, for three methods" />
        {result && (
          <div className="break-all font-mono text-[11px]" style={{ color: INK.dim }}>
            product ({nf.format(result.product.length)} digits): <span style={{ color: INK.text }}>{abbreviate(result.product)}</span>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Numbers"
          options={[
            { value: 'random', label: 'Random numbers' },
            { value: 'typed', label: 'Your own numbers' },
          ]}
          value={source}
          onValueChange={setSource}
        />
        {source === 'random' ? (
          <>
            <LabeledSlider label="Digits in each number" value={power} min={2} max={12} displayValue={nf.format(digits)} onValueChange={setPower} />
            <ActionButton onClick={() => setSeed((s) => s + 1)}>New numbers</ActionButton>
          </>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="First number" value={x} onChange={setX} numeric maxLength={MAX_TYPED} error={'error' in px ? px.error : null} />
            <TextField label="Second number" value={y} onChange={setY} numeric maxLength={MAX_TYPED} error={'error' in py ? py.error : null} />
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={result ? nf.format(result.s.multiplications) : '–'} label="long multiplication" className={WRAP_STAT} />
          <DemoStat value={result ? nf.format(result.k.multiplications) : '–'} label="Karatsuba" className={WRAP_STAT} />
          <DemoStat value={result ? nf.format(fftWork(result.f)) : '–'} label="FFT" className={WRAP_STAT} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Both axes are logarithmic, so each method is a straight line whose slope is its exponent: 2 for long multiplication, log₂ 3 ≈ 1.585 for Karatsuba, and just over 1 for the
          FFT. The FFT works in floating point; its largest rounding error here was {result ? result.f.roundingError.toExponential(1) : '–'}, far below the ½ that would spoil a digit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
