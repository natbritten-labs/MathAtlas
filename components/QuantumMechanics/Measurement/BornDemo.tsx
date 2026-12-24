'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { boxLevel } from '@/lib/quantum-mechanics/barriers';
import { chiSquare, cumulative, draw, makeRandom } from '@/lib/quantum-mechanics/random';
import { CanvasBox, DemoCallout, INK, Key, Legend, drawAxes, drawCurve, fmt, line, makePlot, ticks, useCanvas } from '../shared/kit';

/** Prepare the same state many times over, measure each copy once, and compare with |ψ|². */

const LEVELS = [1, 2, 3, 4];
const E = LEVELS.map((n) => boxLevel(n, 1));
const BINS = 40;
type Quantity = 'energy' | 'position';

const prepare = (weights: number[]) => {
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  return weights.map((w) => w / total);
};
/** Chance in each bin of the box, all four parts in step at the moment of measurement. */
const placeChances = (shares: number[]) =>
  Array.from({ length: BINS }, (_, b) => {
    let s = 0;
    for (let j = 0; j < 10; j++) {
      const x = (b + (j + 0.5) / 10) / BINS;
      s += LEVELS.reduce<number>((a, n, i) => a + Math.sqrt(2 * shares[i]) * Math.sin(n * Math.PI * x), 0) ** 2 / (10 * BINS);
    }
    return s;
  });

interface Tally {
  counts: number[];
  n: number;
  sum: number;
  last: number | null;
}
const blank = (q: Quantity): Tally => ({ counts: new Array(q === 'energy' ? 4 : BINS).fill(0), n: 0, sum: 0, last: null });

export function BornDemo() {
  const [weights, setWeights] = useState([4, 2, 0, 2]);
  const [quantity, setQuantity] = useState<Quantity>('energy');
  const shares = useMemo(() => prepare(weights), [weights]);
  const chances = useMemo(() => (quantity === 'energy' ? shares : placeChances(shares)), [quantity, shares]);
  const values = useMemo(() => (quantity === 'energy' ? E : Array.from({ length: BINS }, (_, b) => (b + 0.5) / BINS)), [quantity]);
  const [rand] = useState(() => makeRandom(2026));
  const measure = (t: Tally, n: number, p: number[], v: number[], r: () => number): Tally => {
    const c = cumulative(p);
    const counts = t.counts.slice();
    let { sum, last } = t;
    for (let i = 0; i < n; i++) {
      last = draw(c, r);
      counts[last]++;
      sum += v[last];
    }
    return { counts, n: t.n + n, sum, last };
  };
  const [tally, setTally] = useState<Tally>(() => measure(blank('energy'), 60, prepare([4, 2, 0, 2]), E, makeRandom(5)));

  const mean = values.reduce((s, v, i) => s + v * chances[i], 0);
  const spread = Math.sqrt(values.reduce((s, v, i) => s + (v - mean) ** 2 * chances[i], 0));
  const got = tally.n ? tally.sum / tally.n : NaN;
  const { z, dof } = chiSquare(tally.counts, chances);
  const unit = quantity === 'energy' ? 'eV' : 'nm';

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = Math.max(...chances, ...tally.counts.map((c) => c / Math.max(1, tally.n))) * 1.15;
      const range: [number, number] = quantity === 'energy' ? [0, 6.6] : [0, 1];
      const p = makePlot(w, h, range, [0, top], { left: 52, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, p, quantity === 'energy' ? [0, 1, 2, 3, 4, 5, 6] : [0, 0.25, 0.5, 0.75, 1], ticks(0, top, 4), {
        xLabel: quantity === 'energy' ? 'energy found (eV)' : 'place found (nm)',
        yLabel: 'share of the runs',
      });
      const half = quantity === 'energy' ? 0.13 : 0.45 / BINS;
      values.forEach((v, i) => {
        const f = tally.n ? tally.counts[i] / tally.n : 0;
        ctx.fillStyle = i === tally.last ? INK.data : INK.dataSoft;
        ctx.fillRect(p.x(v - half), p.y(f), p.x(v + half) - p.x(v - half), p.y(0) - p.y(f));
        if (quantity === 'energy') line(ctx, p.x(v - 0.24), p.y(chances[i]), p.x(v + 0.24), p.y(chances[i]), INK.prob, 3);
      });
      if (quantity === 'position') drawCurve(ctx, p, values.map((v, i) => [v, chances[i]] as [number, number]), INK.prob, 2.2);
      line(ctx, p.x(mean), p.top, p.x(mean), p.top + p.height, INK.prob, 1.4, [5, 4]);
      if (tally.n) line(ctx, p.x(got), p.top, p.x(got), p.top + p.height, INK.data, 1.4);
    },
    [chances, tally, quantity, values, mean, got],
  );

  const change = (i: number, v: number) => {
    const next = weights.map((w, j) => (j === i ? v : w));
    if (!next.some((w) => w > 0)) next[0] = 1;
    setWeights(next);
    setTally(blank(quantity));
  };
  const between = quantity === 'energy' && spread > 0 && !E.some((e) => Math.abs(e - mean) < 0.02);
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`${tally.n} measurements of ${quantity}; their average is ${tally.n ? fmt(got, 2) : 'not yet known'} and the Born rule expects ${fmt(mean, 2)} ${unit}`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="What to measure"
          options={[
            { value: 'energy', label: 'Measure energy' },
            { value: 'position', label: 'Measure position' },
          ]}
          value={quantity}
          onValueChange={(q) => {
            setQuantity(q);
            setTally(blank(q));
          }}
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {LEVELS.map((n, i) => (
            <LabeledSlider key={n} label={`Level ${n}`} value={weights[i]} displayValue={`${fmt(shares[i] * 100, 0)}%`} min={0} max={8} onValueChange={(v) => change(i, v)} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {[1, 50, 2000].map((n) => (
            <ActionButton key={n} primary={n === 50} onClick={() => setTally(measure(tally, n, chances, values, rand))}>
              {n === 1 ? 'Measure one' : `Measure ${n.toLocaleString('en-GB')}`}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setTally(blank(quantity))}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(mean, 3)} ${unit}`} label="average expected" />
          <DemoStat value={tally.n ? `${fmt(got, 3)} ${unit}` : '—'} label={`average of ${tally.n.toLocaleString('en-GB')} runs`} tone="rose" />
          <DemoStat value={`${fmt(spread, 3)} ${unit}`} label="spread of single results" />
          <DemoStat value={tally.n ? `± ${fmt(spread / Math.sqrt(tally.n), 3)}` : '—'} label={`expected error of the average, ${unit}`} />
        </div>
        <DemoCallout>
          {quantity === 'energy' && spread < 1e-9 ? (
            <>Only one level is present, so every run gives the same energy. A state with no spread in some quantity is called an eigenstate of it.</>
          ) : tally.n === 0 ? (
            <>Each run starts with a fresh electron in the same state. The Born rule gives the green marks: no single result, but the share of each.</>
          ) : tally.n < 200 ? (
            <>{between ? 'Single results are always one of the levels, never a value between, though the average falls between. ' : ''}After {tally.n} {tally.n === 1 ? 'run' : 'runs'} the bars are still rough.</>
          ) : dof > 0 && Math.abs(z) > 3 ? (
            <>The bars are {fmt(Math.abs(z), 1)} standard deviations {z > 0 ? 'further from' : 'closer to'} the rule than is usual. That happens now and then by luck: clear them and run again.</>
          ) : (
            <>After {tally.n.toLocaleString('en-GB')} runs the bars match the rule as closely as chance allows, and the average is {fmt(Math.abs(got - mean) / (spread / Math.sqrt(tally.n) || 1), 1)} expected errors from its target.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>the Born rule; dashed, its average</Key>
          <Key colour={INK.data}>simulated results; upright line, their average</Key>
        </Legend>
        <DemoNote>An electron in a box 1 nm wide. Position is measured at the moment when all the parts are in step. Results are drawn by a random-number generator from the Born rule, so this shows how the rule works and is no test of nature.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
