'use client';

import React, { useMemo, useState } from 'react';
import { typewriter } from '@/lib/measure-theory/modes';
import { Board, axes, box, curve, inside, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, clamp, count, fmt, label } from '../shared/kit';

interface Family {
  name: string;
  value(n: number, x: number): number;
  /** The greatest value at x from the nth function on, for ever. */
  ahead(n: number, x: number): number;
  settles: boolean;
}
const ridge = (n: number, x: number) => (n * x) / (1 + n * n * x * x);
const FAMILIES: Record<string, Family> = {
  powers: { name: 'Powers of x', value: (n, x) => x ** n, ahead: (n, x) => x ** n, settles: true },
  ridge: {
    name: 'Moving ridge',
    value: ridge,
    // It grows until n reaches 1/x and then falls.
    ahead: (n, x) => (x <= 0 ? 0 : 1 / x <= n ? ridge(n, x) : Math.max(ridge(Math.max(n, Math.floor(1 / x)), x), ridge(Math.ceil(1 / x), x))),
    settles: true,
  },
  peaks: { name: 'Three needles', value: (n, x) => Math.abs(Math.sin(3 * Math.PI * x)) ** n, ahead: (n, x) => Math.abs(Math.sin(3 * Math.PI * x)) ** n, settles: true },
  typewriter: { name: 'Typewriter', value: (n, x) => { const t = typewriter(n); return x >= t.from && x < t.from + t.width ? 1 : 0; }, ahead: () => 1, settles: false },
};
const CELLS = 4000;
/** Length of the set that is still above e at some moment from n on. */
const late = (f: Family, n: number, e: number) => {
  let k = 0;
  for (let i = 0; i < CELLS; i++) if (f.ahead(n, (i + 0.5) / CELLS) > e) k++;
  return k / CELLS;
};
const LAST = 100000;

export function BuyUniformity() {
  const [id, setId] = useState('powers');
  const [n, setN] = useState(4);
  const [e, setE] = useState(0.2);
  const [budget, setBudget] = useState(0.1);
  const f = FAMILIES[id];
  const cost = useMemo(() => late(f, n, e), [f, n, e]);
  const first = useMemo(() => {
    if (late(f, LAST, e) > budget) return null;
    let [lo, hi] = [0, LAST];
    while (hi - lo > 1) {
      const m = Math.floor((lo + hi) / 2);
      if (late(f, m, e) <= budget) hi = m;
      else lo = m;
    }
    return hi;
  }, [f, e, budget]);
  const draw = (pen: Pen) => {
    axes(pen, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { yName: 'value' });
    const xs = Array.from({ length: 601 }, (_, i) => i / 600);
    inside(pen, () => {
      for (const k of [8, 4, 2, 1]) curve(pen, xs.map((x) => [x, f.value(n + k, x)] as [number, number]), INK.setSoft, { width: 1.2 });
      curve(pen, xs.map((x) => [x, f.value(n, x)] as [number, number]), INK.set, { width: 2.5 });
      curve(pen, xs.map((x) => [x, f.ahead(n, x)] as [number, number]), INK.inner, { width: 1.8, dash: [6, 4] });
      curve(pen, [[0, e], [1, e]], INK.outer, { width: 1.5 });
    });
    for (let i = 0; i < 600; i++) if (f.ahead(n, (i + 0.5) / 600) > e) box(pen, i / 600, -0.1, (i + 1.05) / 600, -0.04, INK.outer);
    label(pen.ctx, 'still too high at n or later', pen.x(0), pen.y(-0.16), INK.outer);
  };
  const place = (v: number) => (setN(Math.max(1, Math.min(200, v))));
  return (
    <DemoFrame>
      <Board view={[0, 1, -0.2, 1.1]} height={350} margin={{ left: 34, right: 24, top: 28, bottom: 24 }} draw={draw} label="A sequence of functions, its later maximum, and a tolerance" handles={[{ id: 'tolerance', label: 'tolerance', x: 1, y: e, axis: 'y', colour: INK.outer, step: 0.01, says: fmt(e, 2), onMove: (_, y) => setE(clamp(Math.round(100 * y) / 100, 0.02, 0.95)) }]} />
      <DemoControls>
        <OptionGroup aria-label="Sequence" value={id} onValueChange={setId} options={Object.entries(FAMILIES).map(([value, o]) => ({ value, label: o.name }))} />
        <LabeledSlider label="n" value={n} min={1} max={200} onValueChange={setN} />
        <LabeledSlider label="Length you may throw away" displayValue={fmt(budget, 2)} value={budget} min={0.01} max={0.5} step={0.01} onValueChange={setBudget} />
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={first === null || first > 200} onClick={() => first !== null && place(first)}>Go to the first n that will do</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(cost, 3)} label="length where some later value is above the tolerance" />
          <DemoStat value={first === null ? 'none' : count(first)} label="first n that brings it within the budget" />
        </div>
        <DemoCallout>
          {!f.settles
            ? 'The typewriter never settles at any point: each one is struck again on every line. No n helps and no small set can be thrown away. Egorov’s theorem asks for convergence at almost every point, and this is why.'
            : cost <= budget
              ? `Throw away the blue stretch, of length ${fmt(cost, 3)}. On everything else all the functions from number ${n} on stay within ${fmt(e, 2)} of 0, together. That is uniform convergence to this tolerance, bought within the budget.`
              : `From number ${n} on, some value above ${fmt(e, 2)} still turns up over a length of ${fmt(cost, 3)}, more than the ${fmt(budget, 2)} you may throw away. ${first === null ? 'It will take a very large n.' : `Wait until n = ${count(first)}.`}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
