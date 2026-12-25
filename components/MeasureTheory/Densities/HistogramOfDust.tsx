'use client';

import React, { useMemo, useRef, useState } from 'react';
import { quantile, density, cantorSample, mixtureMass } from '@/lib/measure-theory/spread';
import { seeded } from '@/lib/measure-theory/random';
import { Board, axes, box, curve, inside, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, count, fmt, tick, ticks, useSimLoop } from '../shared/kit';

const MOST = 60000;
const FINEST = 6;
const smooth = (x: number) => mixtureMass({ smooth: 1, cantor: 0, atom: 0, at: 0 }, 0, x).total;

export function HistogramOfDust() {
  const [kind, setKind] = useState<'dust' | 'smooth'>('dust');
  const [level, setLevel] = useState(3);
  const [n, setN] = useState(6000);
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    setN((v) => Math.min(MOST, v + Math.ceil(dt * 9000)));
    if (n >= MOST) setRunning(false);
  }, running, holder);
  /** The finest bin of each sample; coarser ones are found by merging threes. */
  const draws = useMemo(() => {
    const rand = seeded(seed);
    const cells = 3 ** FINEST;
    // Reading a table of the distribution backwards is quick, and right to the width of a cell.
    const table = kind === 'smooth' ? Array.from({ length: 4097 }, (_, i) => quantile(smooth, i / 4096)) : [];
    return Uint16Array.from({ length: MOST }, () => {
      let x: number;
      if (kind === 'dust') x = cantorSample(rand);
      else {
        const u = rand() * 4096;
        const i = Math.floor(u);
        x = table[i] + (u - i) * (table[i + 1] - table[i]);
      }
      return Math.min(cells - 1, Math.floor(x * cells + 1e-9));
    });
  }, [kind, seed]);
  const bins = 3 ** level;
  const heights = useMemo(() => {
    const out = new Float64Array(bins);
    const merge = 3 ** (FINEST - level);
    for (let i = 0; i < n; i++) out[Math.floor(draws[i] / merge)]++;
    return out.map((v) => (n ? (v * bins) / n : 0));
  }, [draws, n, bins, level]);
  const tallest = Math.max(...heights);
  const empty = heights.filter((h) => h === 0).length;
  const top = Math.max(2.3, tallest * 1.1);
  const draw = (pen: Pen) => {
    axes(pen, [0, 1 / 3, 2 / 3, 1], ticks(0, top, 4), { yName: 'share of the points per unit of length', fx: (v) => (v === 0 || v === 1 ? String(v) : v < 0.5 ? '1/3' : '2/3'), fy: tick });
    inside(pen, () => {
      heights.forEach((h, i) => box(pen, i / bins, 0, (i + 1) / bins, h, INK.mass, level < 5 ? 'rgba(10,10,26,0.6)' : undefined));
      if (kind === 'smooth') curve(pen, Array.from({ length: 201 }, (_, i) => [i / 200, density(i / 200)] as [number, number]), INK.exact, { dash: [5, 4], width: 2 });
    });
  };
  return (
    <DemoFrame>
      <div ref={holder}>
        <Board view={[0, 1, 0, top]} height={330} margin={{ left: 36, right: 14, top: 28, bottom: 24 }} draw={draw} label="Histogram of random points" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Source of the points" value={kind} onValueChange={setKind} options={[{ value: 'dust', label: 'Coin tosses in base three' }, { value: 'smooth', label: 'A smooth hill' }]} />
        <LabeledSlider label="Bins" displayValue={count(bins)} value={level} min={0} max={FINEST} onValueChange={setLevel} />
        <LabeledSlider label="Points" displayValue={count(n)} value={n} min={0} max={MOST} step={100} onValueChange={(v) => (setRunning(false), setN(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (n >= MOST && setN(0), setRunning(!running))}>{running ? 'Stop' : 'Add points'}</ActionButton>
          <ActionButton onClick={() => (setSeed(seed + 1), setN(0), setRunning(true))}>Start afresh</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(tallest, 2)} label="tallest bar" />
          <DemoStat value={`${count(empty)} of ${count(bins)}`} label="bins that are empty" />
        </div>
        <DemoCallout>
          {n === 0
            ? 'No points yet. Add some.'
            : kind === 'smooth'
              ? 'Narrower bins follow the dashed curve more closely, as long as there are enough points to fill them. This is what a density is: the height at which histograms settle.'
              : `Each digit in base three is 0 or 2, by the toss of a coin. With ${count(bins)} ${bins === 1 ? 'bin' : 'bins'}, only ${count(2 ** level)} can ever hold a point, and the bars there must average ${fmt(1.5 ** level, 2)} in height. With every threefold cut the bars grow by half again. The histograms settle at no curve.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
