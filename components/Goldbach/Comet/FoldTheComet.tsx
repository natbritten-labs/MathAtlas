'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { TWIN_PRIME_CONSTANT, pairIntegralTable } from '@/lib/goldbach/series';
import { COMET_MAX, cometBoost, cometWays, fairStride } from '../shared/counts';
import { Board, Key, Plot, dot, whole } from '../shared/Plot';
import { CLASSES, INK } from '../shared/palette';

const PRIMES = [3, 5, 7, 11] as const;

/** Divide each count by the factor that small primes give it, and the bands of the comet close up. */
export function FoldTheComet() {
  const [on, setOn] = useState<readonly number[]>([]);
  const [all, setAll] = useState(false);
  const [end, setEnd] = useState(100);
  const to = end * 1000;
  const base = useMemo(() => {
    const integral = pairIntegralTable(COMET_MAX);
    return Float64Array.from({ length: COMET_MAX + 1 }, (_, n) => (n >= 200 && n % 2 === 0 ? TWIN_PRIME_CONSTANT * integral(n) : 0));
  }, []);
  const { points, spread, lo, hi } = useMemo(() => {
    const ways = cometWays();
    const boost = cometBoost();
    const points: [number, number][] = [];
    let s = 0;
    let s2 = 0;
    let count = 0;
    let lo = Infinity;
    let hi = 0;
    const stride = 2 * fairStride(to / 2, 8000);
    for (let n = 200; n <= to; n += 2) {
      let v = ways[n] / base[n];
      if (all) v /= boost[n];
      else for (const p of on) if (n % p === 0) v /= (p - 1) / (p - 2);
      if (n >= to / 2) {
        s += v;
        s2 += v * v;
        count++;
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      if ((n - 200) % stride === 0) points.push([n, v]);
    }
    const mean = s / count;
    return { points, spread: Math.sqrt(Math.max(0, s2 / count - mean * mean)) / mean, lo, hi };
  }, [on, all, to, base]);
  const flip = (p: number) => { setAll(false); setOn(on.includes(p) ? on.filter((q) => q !== p) : [...on, p]); };

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={340}
          x={[0, to]}
          y={[0, 3.5]}
          yTicks={[0, 1, 2, 3]}
          xLabel="even number n"
          yLabel="ways, divided by what a plain number expects"
          paint={(ctx, { x, y }) => {
            for (const [n, v] of points) {
              ctx.fillStyle = n % 3 === 0 ? CLASSES[1] : CLASSES[0];
              dot(ctx, x(n), y(v), 1);
            }
          }}
          label={`The comet with its growth divided out. In the upper half of the range the values run from ${lo.toFixed(2)} to ${hi.toFixed(2)}.`}
        >
          {({ y, box }) => <line x1={box.left} x2={box.right} y1={y(1)} y2={y(1)} stroke={INK.model} strokeDasharray="5 4" strokeWidth={1.5} />}
        </Plot>
        <Key items={[[CLASSES[1], 'multiples of 3'], [CLASSES[0], 'other even numbers'], [INK.model, 'exactly as expected']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRIMES.map((p) => <ToggleButton key={p} pressed={!all && on.includes(p)} onPressedChange={() => flip(p)} aria-label={`Divide multiples of ${p} by their factor`}>{`Multiples of ${p}: ÷ ${p - 1}/${p - 2}`}</ToggleButton>)}
          <ToggleButton pressed={all} onPressedChange={setAll} aria-label="Divide by every prime's factor">Every prime</ToggleButton>
          <ActionButton onClick={() => { setOn([]); setAll(false); }}>Undo all</ActionButton>
        </div>
        <LabeledSlider label="Show numbers up to" value={end} displayValue={whole(to)} min={10} max={200} step={10} onValueChange={setEnd} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${(100 * spread).toFixed(1)}%`} label="typical spread about the average" />
          <DemoStat value={`${lo.toFixed(2)} to ${hi.toFixed(2)}`} label="full range, upper half of the view" />
        </div>
        <DemoCallout>
          {all
            ? 'With every prime accounted for, the bands are gone. What is left is a thin line with a little noise, and it thins further as you go up.'
            : on.length === 0
              ? 'With its growth divided out, the comet is a stack of bands. Multiples of 3 sit twice as high as they would otherwise. Press the first button to bring them down.'
              : `${on.includes(3) ? 'Halving the multiples of 3 merges the two biggest bands.' : 'The biggest split, between multiples of 3 and the rest, is still there.'} You have dealt with ${[...on].sort((a, b) => a - b).join(', ')}. ${on.length === PRIMES.length ? 'The gaps that remain belong to larger primes and are smaller still.' : on.includes(3) ? 'Each larger prime closes a smaller gap.' : 'Press the button for 3 to see the largest change.'}`}
        </DemoCallout>
        <DemoNote>“What a plain number expects” is the Hardy–Littlewood prediction for a number with no odd prime factor, such as a power of 2.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
