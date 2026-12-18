'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { coverIntervals, unionLength } from '@/lib/probability/foundations';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * Pick a number uniformly from [0, 1]. What is the chance it is a fraction? The fractions are
 * everywhere, yet list them and cover the k-th by an interval of length ε/2ᵏ: the cover has total
 * length below ε, however small ε is. So the chance is 0, an argument that needs additivity over
 * infinitely many events, Kolmogorov's countable additivity.
 */

const DARTS = 20_000;

export function RationalsDemo() {
  const [count, setCount] = useState(40);
  const [epsExp, setEpsExp] = useState(1);
  const [seed, setSeed] = useState(1);
  const eps = Math.pow(10, -epsExp);
  const cover = useMemo(() => coverIntervals(count, eps), [count, eps]);
  const covered = unionLength(cover);
  const hits = useMemo(() => {
    const rng = mulberry32(seed * 1933 + count);
    // Merge the cover into disjoint intervals, then find each number by binary search.
    const merged: [number, number][] = [];
    for (const [lo, hi] of cover.map((c) => [c.lo, c.hi] as [number, number]).sort((x, y) => x[0] - y[0])) {
      const last = merged[merged.length - 1];
      if (last && lo <= last[1]) last[1] = Math.max(last[1], hi);
      else merged.push([lo, hi]);
    }
    let h = 0;
    for (let i = 0; i < DARTS; i++) {
      const u = rng();
      let lo = 0;
      let hi = merged.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (merged[mid][1] < u) lo = mid + 1;
        else if (merged[mid][0] > u) hi = mid - 1;
        else {
          h++;
          break;
        }
      }
    }
    return h / DARTS;
  }, [cover, seed, count]);

  const callout = `The first ${int(count)} fractions between 0 and 1, listed by denominator, each sit inside an interval; the k-th has length ε/2ᵏ with ε = ${eps < 0.01 ? eps.toExponential(0) : fix(eps, 2)}. Their total length is ${covered < 1e-4 ? covered.toExponential(2) : fix(covered, 5)}, below ε however many fractions are listed. Of ${int(DARTS)} uniform random numbers, ${pct(hits, 2)} landed in the cover. Since ε can be as small as you like, the chance of picking a fraction is 0, even though every interval, however short, contains fractions.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={120} label="The interval from 0 to 1 with the first few fractions marked and each covered by a shrinking interval.">
          {(w) => {
            const X = (v: number) => 10 + (w - 20) * v;
            return (
              <>
                <line x1={X(0)} x2={X(1)} y1={60} y2={60} stroke={INK.axis} />
                {cover.map((c, i) => {
                  const hgt = Math.max(4, 40 - i * 0.8);
                  return (
                    <g key={i}>
                      <rect x={X(Math.max(0, c.lo))} width={Math.max(1, X(Math.min(1, c.hi)) - X(Math.max(0, c.lo)))} y={60 - hgt / 2} height={hgt} fill={INK.sim} fillOpacity={0.35} />
                      <line x1={X(c.value)} x2={X(c.value)} y1={56} y2={64} stroke={INK.exact} strokeWidth={1} />
                    </g>
                  );
                })}
                {/* Label 0, 1, halves, thirds and quarters only: 1/5 would crowd 1/4 on a phone. */}
                {cover.slice(0, 7).map((c) => (
                  <text key={`${c.p}/${c.q}`} x={X(c.value)} y={100} fontSize={11} fill={INK.dim} textAnchor="middle">
                    {c.q === 1 ? String(c.p) : `${c.p}/${c.q}`}
                  </text>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: INK.exact, label: 'a fraction' },
            { colour: INK.sim, label: 'its covering interval' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Fractions covered" value={count} min={1} max={2000} step={1} displayValue={int(count)} onValueChange={(v) => setCount(Math.round(v))} />
          <LabeledSlider
            label="Total length allowed ε"
            value={epsExp}
            min={0}
            max={6}
            step={1}
            displayValue={epsExp === 0 ? '1' : `10^−${epsExp}`}
            onValueChange={(v) => setEpsExp(Math.round(v))}
          />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New random numbers</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={int(count)} label="fractions covered" />
          <DemoStat value={covered < 1e-4 ? covered.toExponential(1) : fix(covered, 4)} label="total length of cover" tone="cyan" />
          <DemoStat value={pct(hits, 2)} label="random numbers caught" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Overlapping intervals are counted once. The cover stays below ε because ε/2 + ε/4 + ε/8 + … = ε. Extending it to all the fractions at once is where countable
          additivity is needed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
