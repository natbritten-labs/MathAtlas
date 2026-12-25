'use client';

import React, { useMemo, useRef, useState } from 'react';
import { FAMILIES, type Theorem } from '@/lib/measure-theory/limits';
import { Board, axes, box, curve, inside, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, Key, Legend, LabeledSlider, OptionGroup, ToggleButton, fmt, tick, ticks, useSimLoop, useStill } from '../shared/kit';

const NAMES: Record<Theorem, { name: string; rule: string; kept: string; dropped: string }> = {
  monotone: {
    name: 'Monotone convergence',
    rule: 'every function lies above the one before, and none is negative',
    kept: 'The functions climb towards 1/√x, cut off at height n. Their integrals climb to 2, the integral of the limit, although the limit is unbounded.',
    dropped: 'Now the functions go down: 1 from n onwards. At every point they end at 0, but each has an infinite integral. The limit of the integrals is infinite and the integral of the limit is 0.',
  },
  fatou: {
    name: 'Fatou’s lemma',
    rule: 'no function is negative',
    kept: 'The block hops between two halves. The lowest value that keeps coming back is 0 at every point, so the integral of the lower limit is 0, while every integral is 1. Fatou promises only “at most”, and here it is strictly less.',
    dropped: 'Now the functions dig a hole of depth n and width 1/n. The limit has integral 0, but the integrals are all −1. Mass has been gained in the limit, which Fatou forbids to functions that are never negative.',
  },
  dominated: {
    name: 'Dominated convergence',
    rule: 'one function with a finite integral lies above them all',
    kept: 'All the functions 2x^n lie under the ceiling 2, which has a finite integral. So their integrals must follow the limit, and they sink to 0.',
    dropped: 'The spike has height n and width 1/n. The dashed blue line is the least ceiling over all of them. It runs up like 1/x, whose integral is infinite. The integrals stay at 1 and the limit has integral 0.',
  },
};
const LAST = 32;
const THEOREMS = Object.keys(NAMES) as Theorem[];

export function ConvergenceTheoremsDemo() {
  const [which, setWhich] = useState<Theorem>('dominated');
  const [holds, setHolds] = useState(false);
  const [n, setN] = useState(4);
  const still = useStill();
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const holder = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.22) return;
    clock.current = 0;
    if (n + 1 >= LAST) setRunning(false);
    setN(Math.min(LAST, n + 1));
  }, running, holder);
  const f = FAMILIES[which][holds ? 'kept' : 'dropped'];
  const xs = useMemo(() => Array.from({ length: 1201 }, (_, i) => (f.width * (i + 0.5)) / 1201), [f]);
  const [lo, hi] = f.range(n);
  const draw = (pen: Pen) => {
    axes(pen, ticks(0, f.width, 4), ticks(lo, hi, 4), { yName: 'value', fx: tick, fy: tick });
    inside(pen, () => {
      const of = (g: (x: number) => number) => xs.map((x) => [x, g(x)] as [number, number]);
      // The members just before this one, faintly.
      for (let k = Math.max(1, n - 6); k < n; k++) curve(pen, of((x) => f.value(k, x)), INK.setSoft, { width: 1.2 });
      curve(pen, of((x) => f.value(n, x)), INK.set, { width: 2.5, base: 0, fill: INK.setSoft });
      const over = f.ceiling ?? f.leastCeiling;
      if (over) curve(pen, of((x) => Math.min(over(x), 1e4)), INK.outer, { width: 2, dash: [6, 4] });
      curve(pen, of(f.limit), INK.exact, { width: 2, dash: [3, 4] });
    });
  };
  const bars = (pen: Pen) => {
    const { x, y } = pen;
    const top = Number.isFinite(f.integral(1)) ? 2.2 : 1;
    const low = f.integral(1) < 0 ? -1.2 : 0;
    const v = (k: number) => (Math.max(low, Math.min(top, f.integral(k))) - low) / (top - low);
    const zero = -low / (top - low);
    for (let k = 1; k <= 32; k++) box(pen, k - 0.4, zero, k + 0.4, v(k), k === n ? INK.set : INK.setSoft);
    curve(pen, [[0.4, (Math.min(top, f.limitIntegral) - low) / (top - low)], [32.6, (Math.min(top, f.limitIntegral) - low) / (top - low)]], INK.exact, { dash: [4, 4] });
    pen.ctx.fillStyle = INK.dim;
    pen.ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    pen.ctx.fillText('integral of each function, n = 1 to 32', x(0.6), y(1) - 8);
  };
  const now = f.integral(n);
  return (
    <DemoFrame>
      <div ref={holder}><Board view={[0, f.width, lo, hi]} height={300} margin={{ left: 36, right: 14, top: 28, bottom: 24 }} draw={draw} label="The nth function, the limit and the ceiling" />
      <Board view={[0.4, 32.6, 0, 1]} height={110} margin={{ left: 36, right: 14, top: 24, bottom: 8 }} draw={bars} label="The integrals one after another" /></div>
      <DemoControls>
        <Legend>
          <Key colour={INK.set}>the nth function</Key>
          <Key colour={INK.exact}>{which === 'fatou' ? 'the lower limit' : 'the limit'}, and its integral</Key>
          {(f.ceiling || f.leastCeiling) && <Key colour={INK.outer}>{f.ceiling ? 'the ceiling' : 'the least ceiling, of infinite area'}</Key>}
        </Legend>
        <OptionGroup aria-label="Theorem" value={which} onValueChange={setWhich} options={THEOREMS.map((value) => ({ value, label: NAMES[value].name }))} />
        <ToggleButton pressed={holds} onPressedChange={setHolds} aria-label="Keep the condition" className="h-auto whitespace-normal py-2 text-left">
          {holds ? 'Condition kept' : 'Condition broken'}: {NAMES[which].rule}
        </ToggleButton>
        <div className="flex items-end gap-3">
          <ActionButton primary onClick={() => { if (still) return setN(n >= LAST ? 1 : n + 1); if (n >= LAST) setN(1); setRunning(!running); }}>{running ? 'Pause' : still ? 'Next' : 'Run'}</ActionButton>
          <LabeledSlider className="flex-1" label="n" value={n} min={1} max={LAST} onValueChange={(v) => (setRunning(false), setN(v))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(now)} label={`integral of function number ${n}`} />
          <DemoStat value={fmt(f.limitIntegral)} label={which === 'fatou' ? 'integral of the lower limit' : 'integral of the limit'} />
        </div>
        <DemoCallout>{NAMES[which][holds ? 'kept' : 'dropped']}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
