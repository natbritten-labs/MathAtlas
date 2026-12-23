'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { coverage } from '@/lib/fermat/exponents';
import { primesUpTo } from '@/lib/abc/factor';
import { num, percent } from '@/lib/fermat/text';
import { Axes, Board, Key, PixelSvg, linear, pathThrough, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const CHOICES = [4, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37];

/** How many exponents a set of settled ones takes care of, against the product formula. */
export function Coverage() {
  const [on, setOn] = useState<readonly number[]>([4, 3]);
  const [digits, setDigits] = useState(4);
  const N = 10 ** digits;
  const c = useMemo(() => coverage(on, N), [on, N]);
  // The density when 4 and every odd prime up to P are settled, for the curve.
  const curve = useMemo(() => {
    let left = 3 / 4;
    const out: [number, number][] = [[2, 1 - left]];
    for (const p of primesUpTo(100_000)) {
      if (p === 2) continue;
      left *= 1 - 1 / p;
      out.push([p, 1 - left]);
    }
    return out;
  }, []);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={220} label="Share of all exponents settled when 4 and every odd prime up to P are settled.">
          {(w, h) => {
            const box = { left: 40, right: w - 12, top: 12, bottom: h - 34 };
            const x = linear(0, 5, box.left, box.right);
            const y = linear(0, 1, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 1, 2, 3, 4, 5]} yTicks={[0, 0.25, 0.5, 0.75, 1]} formatX={(v) => (v < 4 ? num(10 ** v) : `10${superscript(v)}`)} formatY={(v) => percent(v, 0)} xLabel="every prime settled up to P" />
                <path d={pathThrough(curve.map(([p, v]) => [x(Math.log10(p)), y(v)]))} fill="none" stroke={INK.data} strokeWidth={2} />
                <line x1={box.left} x2={box.right} y1={y(c.covered / c.total)} y2={y(c.covered / c.total)} stroke={INK.z} strokeWidth={2} strokeDasharray="5 4" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.z, 'your choice, counted'], [INK.data, '4 and every odd prime up to P']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {CHOICES.map((d) => (
            <ToggleButton key={d} aria-label={`Exponent ${d} settled`} pressed={on.includes(d)} onPressedChange={(v) => setOn((s) => (v ? [...s, d] : s.filter((q) => q !== d)))}>
              {d}
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setOn(CHOICES)}>All</ActionButton>
          <ActionButton onClick={() => setOn([])}>None</ActionButton>
        </div>
        <LabeledSlider label="Count exponents up to" value={digits} min={2} max={5} displayValue={num(N)} onValueChange={setDigits} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(c.covered / c.total, 2)} label={`${num(c.covered)} of ${num(c.total)} exponents counted`} />
          <DemoStat value={percent(c.density, 2)} label="1 − ∏ (1 − 1/d), the long-run share" tone="amber" />
        </div>
        <DemoCallout tone={on.length ? 'emerald' : 'rose'}>
          {on.length === 0
            ? 'With nothing settled, every exponent is open.'
            : on.includes(4) && on.includes(3)
              ? on.length === 2
                ? 'Fermat’s 4 and Euler’s 3 already take care of half of all exponents.'
                : `Your ${on.length} exponents take care of ${percent(c.density)} of all of them. The share can be pushed as near to 100% as you like, but it creeps: with every prime below 100,000 done it is still ${percent(curve[curve.length - 1][1])}. And a share is not a proof. A single open prime leaves the theorem open.`
              : 'Leaving out 3 or 4 costs the most, because so many numbers are divisible by them.'}
        </DemoCallout>
        <DemoNote>An exponent is covered when some settled number divides it. The amber formula treats the divisibilities as independent, which is exact in the long run because 4 and the odd primes share no factors.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
