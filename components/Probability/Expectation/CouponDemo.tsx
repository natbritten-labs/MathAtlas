'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { collectCoupons, couponDistribution, couponExpected, couponVariance } from '@/lib/probability/expectation';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * The coupon collector. Each packet holds one of n equally likely coupons: how many packets until
 * you have the full set? Split the wait into stages: with k collected, a new one comes with
 * chance (n − k)/n, so that stage takes n/(n − k) packets on average. Adding the stages gives
 * n(1 + 1/2 + … + 1/n). The last few coupons take most of the time.
 */

const BINS = 30;

export function CouponDemo() {
  const [n, setN] = useState(20);
  const rng = useRef(mulberry32(5));
  const [last, setLast] = useState<number[]>(() => collectCoupons(mulberry32(9), 20));
  const [times, setTimes] = useState<number[]>([]);
  const mean = couponExpected(n);
  const sd = Math.sqrt(couponVariance(n));
  const maxT = Math.ceil(mean + 4.5 * sd);
  const width = Math.max(1, Math.ceil((maxT - n + 1) / BINS));
  const exact = useMemo(() => {
    const d = couponDistribution(n, maxT + width);
    return Array.from({ length: BINS }, (_, b) => d.slice(n + b * width, n + (b + 1) * width).reduce((a, x) => a + x, 0));
  }, [n, maxT, width]);
  const observed = useMemo(() => {
    if (!times.length) return undefined;
    const c = new Array(BINS).fill(0);
    for (const t of times) c[Math.min(BINS - 1, Math.floor((t - n) / width))]++;
    return c.map((x) => x / times.length);
  }, [times, n, width]);

  const collect = (k: number) => {
    const ts = times.slice();
    let f = last;
    for (let i = 0; i < k; i++) {
      f = collectCoupons(rng.current, n);
      ts.push(f[f.length - 1]);
    }
    setLast(f);
    setTimes(ts);
  };
  const setSize = (v: number) => {
    setN(v);
    setTimes([]);
    setLast(collectCoupons(rng.current, v));
  };

  const total = last[last.length - 1] ?? 0;
  const half = last[Math.ceil(n / 2) - 1] ?? 0;
  const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : NaN;
  let callout = `This collection took ${total} packets. The first half of the set came in ${half} packets; the second half took ${total - half}. `;
  callout += `On average it takes n·H(n) = ${n} × ${fix(mean / n, 3)} = ${fix(mean, 1)} packets, roughly n ln n: the last coupon alone takes ${n} packets on average.`;
  if (times.length >= 50) callout += ` Over ${int(times.length)} collections the average was ${fix(avg, 1)}.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <div className="mb-2 flex flex-wrap gap-1" aria-label="When each coupon first arrived">
          {last.map((t, i) => (
            <span key={i} className="rounded px-1 font-mono text-[11px]" style={{ background: i >= n - 3 ? 'rgba(251,113,133,0.3)' : 'rgba(251,191,36,0.2)', color: INK.text }}>
              {t}
            </span>
          ))}
        </div>
        <BarChart
          labels={exact.map((_, b) => String(n + b * width))}
          observed={observed}
          exact={exact}
          xLabel="packets needed for the full set"
          yLabel="probability"
          label="Distribution of the number of packets needed: exact and simulated."
        />
        <Legend
          items={[
            { colour: INK.sim, label: 'simulated collections' },
            { colour: INK.exact, label: 'exact', outline: true },
            { colour: INK.fail, label: 'packet that brought each of the last three coupons' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <LabeledSlider label="Coupons in the set" value={n} min={2} max={100} onValueChange={(v) => setSize(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => collect(1)}>Collect a set</ActionButton>
          <ActionButton onClick={() => collect(2000)}>Collect 2,000 sets</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(mean, 1)} label="expected packets, n·H(n)" tone="cyan" />
          <DemoStat value={total} label="this collection" />
          <DemoStat value={times.length ? fix(avg, 1) : '—'} label={`average of ${int(times.length)}`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The chips list the packet number at which each new coupon first appeared. The exact distribution tracks how many distinct coupons are held after each packet.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
