'use client';

import React, { useMemo, useState } from 'react';
import { dyadicMass, splitMass, type Splits } from '@/lib/measure-theory/spread';
import { Board, axes, box, curve, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, clamp, fmt, label } from '../shared/kit';

const DEEP = 9;
const EVEN = Array<number>(7).fill(0.5);
const RULES: Record<string, { name: string; s: Splits }> = {
  biased: { name: 'Same bias everywhere', s: { first: Array(7).fill(0.3), rest: 0.3 } },
  even: { name: 'Always even', s: { first: EVEN, rest: 0.5 } },
  mixed: { name: 'Uneven start, then even', s: { first: [0.7, 0.35, 0.8, 0.25, 0.6, 0.5, 0.15], rest: 0.5 } },
  point: { name: 'Everything to one side', s: { first: Array(7).fill(1), rest: 1 } },
};
/** From dark to bright as the mass per unit of length grows. */
const heat = (r: number) => {
  if (r < 1e-9) return '#0b1220';
  const t = clamp(0.5 + Math.log2(r) / 9, 0.04, 1);
  return `hsl(${200 - 28 * t} ${70 + 15 * t}% ${8 + 66 * t}%)`;
};

export function SplitTheMass() {
  const [rule, setRule] = useState('biased');
  const [s, setS] = useState<Splits>(RULES.biased.s);
  const rows = useMemo(() => Array.from({ length: DEEP + 1 }, (_, k) => Array.from({ length: 2 ** k }, (_, i) => dyadicMass(s, k, i))), [s]);
  const F = useMemo(() => Array.from({ length: 401 }, (_, i): [number, number] => [i / 400, splitMass(s, i / 400)]), [s]);
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    for (let k = 1; k <= DEEP; k++) {
      const [top, low] = k <= 3 ? [k - 1, k] : [3 + (k - 4) * 0.42, 3 + (k - 3) * 0.42];
      rows[k].forEach((m, i) => box(pen, i / 2 ** k, -top, (i + 1) / 2 ** k, -low + 0.06, heat(m * 2 ** k)));
      if (k <= 3) rows[k].forEach((m, i) => label(ctx, fmt(m, k === 3 && pen.narrow ? 2 : 3).replace(/^0/, ''), x((i + 0.5) / 2 ** k), y(-top - 0.24), INK.text, 'center', '11px ui-monospace, Menlo, monospace'));
    }
  };
  const bar = Math.max(...rows[DEEP]) * 2 ** DEEP;
  const lone = Math.min(...[...s.first, s.rest].map((p) => Math.min(p, 1 - p))) === 0;
  const sided = s.rest === 0 || s.rest === 1;
  const flat = Math.abs(s.rest - 0.5) < 0.005;
  return (
    <DemoFrame>
      <Board
        view={[0, 1, -5.55, 0]}
        height={350}
        margin={{ left: 34, right: 16, top: 12, bottom: 6 }}
        draw={draw}
        label="One unit of mass, split in halves of the line again and again"
        handles={s.first.map((p, j) => {
          const k = Math.floor(Math.log2(j + 1));
          const i = j + 1 - 2 ** k;
          return { id: `split${j}`, label: `share of the first half, level ${k + 1}, part ${i + 1}`, x: (i + p) / 2 ** k, y: -k - 0.66, axis: 'x' as const, colour: INK.mass, step: 0.02 / 2 ** k, says: `${Math.round(100 * p)}%`, onMove: (x: number) => setS((o) => ({ ...o, first: o.first.map((q, m) => (m === j ? clamp(x * 2 ** k - i, 0, 1) : q)) })) };
        })}
      />
      <Board view={[0, 1, 0, 1]} height={210} margin={{ left: 34, right: 16, top: 28, bottom: 24 }} label="Mass to the left of each point" draw={(pen) => {
        axes(pen, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { yName: 'mass to the left of x' });
        curve(pen, [[0, 0], [1, 1]], INK.exact, { width: 1, dash: [4, 5] });
        curve(pen, F, INK.mass, { width: 2.5, base: 0, fill: 'rgba(45,212,191,0.12)' });
      }} />
      <DemoControls>
        <OptionGroup aria-label="Splitting rule" value={rule} onValueChange={(k) => (setRule(k), setS(RULES[k].s))} options={Object.entries(RULES).map(([value, r]) => ({ value, label: r.name }))} />
        <LabeledSlider label="Share given to the first half, from the fourth level on" displayValue={fmt(s.rest, 2)} value={s.rest} min={0} max={1} step={0.01} onValueChange={(rest) => setS((o) => ({ ...o, rest }))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(rows[DEEP].reduce((t, v) => t + v, 0), 3)} label={`mass of all ${2 ** DEEP} pieces of level ${DEEP}`} />
          <DemoStat value={bar > 999 ? `${(bar / 1000).toFixed(1)} thousand` : fmt(bar, 2)} label="greatest mass per unit of length at that level" />
        </div>
        <DemoCallout>
          {flat
            ? s.first.every((p) => Math.abs(p - 0.5) < 0.005)
              ? 'Even splits all the way down. Every interval weighs its own length: this is Lebesgue measure, built out of nothing but halving.'
              : 'After the third level the splits are even, so the mass has a density: eight plateaus, and a curve made of straight pieces.'
            : sided
              ? 'From the fourth level on everything goes to one side. So the mass of each eighth of the line closes in on a single point, and that point keeps all of it. The curve below climbs only there, in jumps.'
            : lone
              ? 'Some halves get nothing at all, and everything built inside them is empty.'
              : `The splits stay uneven at every level, so the mass keeps crowding into ever thinner places. The greatest mass per unit of length has reached ${bar > 999 ? 'the thousands' : fmt(bar, 1)}, and grows by a factor of ${fmt(2 * Math.max(s.rest, 1 - s.rest), 2)} with each level. No density can keep up with it, yet no single point has any mass.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
