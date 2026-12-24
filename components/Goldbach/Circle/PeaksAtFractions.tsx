'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { farey, peakHeight, primeCircle } from '@/lib/goldbach/circle';
import { Board, Key, Plot, pathThrough, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const FRACTIONS = farey(12).filter((f) => f.a / f.q <= 0.5);

/** The size of the prime sum all the way round the circle, with its peaks at simple fractions. */
export function PeaksAtFractions() {
  const [e, setE] = useState(11);
  const [at, setAt] = useState(1667);
  const N = 2 ** e;
  const c = useMemo(() => primeCircle(N), [N]);
  const alpha = at / 10_000;
  const points = useMemo(() => {
    const out: [number, number][] = [];
    const half = c.M / 2;
    const slice = Math.max(1, Math.floor(half / 900));
    for (let j = 0; j <= half; j += slice) {
      let best = j;
      for (let i = j; i < Math.min(half + 1, j + slice); i++) if (c.size[i] > c.size[best]) best = i;
      out.push([best / c.M, c.size[best] / c.peak]);
    }
    return out;
  }, [c]);
  const here = c.size[Math.round(alpha * c.M) % c.M] / c.peak;
  const near = FRACTIONS.reduce((a, b) => (Math.abs(b.a / b.q - alpha) < Math.abs(a.a / a.q - alpha) ? b : a));
  const off = Math.abs(near.a / near.q - alpha) * N;
  const height = Math.abs(peakHeight(near.q));

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={330}
          x={[0, 0.5]}
          y={[0, 1.08]}
          xTicks={[0, 0.1, 0.2, 0.3, 0.4, 0.5]}
          yTicks={[0, 0.25, 0.5, 0.75, 1]}
          formatX={(v) => String(+v.toFixed(1))}
          formatY={(v) => `${Math.round(100 * v)}%`}
          xLabel="turn α (the other half of the circle mirrors this)"
          yLabel="size of S(α), as a share of S(0)"
          onPoint={(v) => setAt(Math.round(v * 10_000))}
          label={`Size of the prime sum for primes up to ${N}. At ${alpha.toFixed(4)} it is ${(100 * here).toFixed(1)} percent of the maximum.`}
        >
          {({ x, y, box }) => (
            <>
              <line x1={x(alpha)} x2={x(alpha)} y1={box.top} y2={box.bottom} stroke={INK.picked} strokeDasharray="4 3" />
              <path d={`${pathThrough(points.map(([a, s]) => [x(a), y(s)] as const))}`} fill="none" stroke={INK.prime} strokeWidth={1.4} />
              {FRACTIONS.filter((f) => f.q <= 7 && peakHeight(f.q) !== 0).map((f) => {
                const v = Math.abs(peakHeight(f.q));
                const px = x(f.a / f.q);
                return (
                  <g key={`${f.a}/${f.q}`}>
                    <line x1={px - 9} x2={px + 9} y1={y(v)} y2={y(v)} stroke={INK.model} strokeWidth={2} />
                    {f.q <= 6 && <text x={Math.max(box.left + 10, Math.min(box.right - 12, px))} y={y(v) - 7} fontSize={12} textAnchor="middle" fill={INK.text} stroke={INK.background} strokeWidth={5} paintOrder="stroke">{f.a}/{f.q}</text>}
                  </g>
                );
              })}
              <circle cx={x(alpha)} cy={y(here)} r={5} fill={INK.picked} />
            </>
          )}
        </Plot>
        <Key items={[[INK.prime, 'computed from the primes'], [INK.model, 'height each peak should settle at'], [INK.picked, 'your α']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Your α" value={at} displayValue={alpha.toFixed(4)} min={0} max={5000} onValueChange={setAt} />
        <LabeledSlider label="Primes up to" value={e} displayValue={whole(N)} min={7} max={14} onValueChange={setE} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${(100 * here).toFixed(1)}%`} label="of the full height at your α" />
          <DemoStat value={`${near.a}/${near.q}`} label="nearest fraction with denominator up to 12" tone="violet" />
        </div>
        <DemoCallout>
          {off < 0.6
            ? near.q === 1
              ? 'You are on the peak at 0, where every step points the same way. It has the full height.'
              : height
              ? `You are on the peak at ${near.a}/${near.q}. In the long run its height is ${height === 1 ? 'the full height' : `1/${Math.round(1 / height)} of the full height`}, one over the number of remainders coprime to ${near.q}.`
              : `There is no peak at ${near.a}/${near.q}: ${near.q} is divisible by a square, and the primes cancel there.`
            : off < 4
              ? `You are on the slope beside ${near.a}/${near.q}. Peaks are about 1/N wide, so with more primes this spot would fall outside.`
              : 'You are out among the minor arcs, where nothing lines up. Add primes and this part sinks relative to the peaks.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
