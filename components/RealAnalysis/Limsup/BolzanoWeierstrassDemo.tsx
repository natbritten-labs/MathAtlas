'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { hunt } from '@/lib/real-analysis/sequences';
import { INK, Key, Legend, MARGIN, Stage, TypeBox, DemoCallout, axes, box, caption, clamp, count, disc, dots, line, makeFrame, plain, powerTick, sci, spanOf, ticks } from '../shared/kit';

const EXAMPLES = ['sin(n)', '(-1)^n(1+1/n)', 'sin(n^2)', 'cos(ln(n))', 'sin(n)cos(sqrt(2)n)'];
const LAST = 100000;
const DEEPEST = 13;
type Side = 'low' | 'high';

function termsOf(source: string) {
  const f = formula(source, 'n').f;
  return Float64Array.from({ length: LAST }, (_, k) => f(k + 1));
}
const check = (s: string) => {
  const t = tryFormula(s, 'n');
  if (!t.value) return t.error;
  for (let k = 1; k <= LAST; k = Math.ceil(k * 1.03)) if (!(Math.abs(t.value.f(k)) < 1000)) return 'The terms have to stay between −1000 and 1000';
  return null;
};

/** Halve a box of terms again and again, always keeping a half that is still crowded. */
export function BolzanoWeierstrassDemo() {
  const [source, setSource] = useState('sin(n)');
  const [wishes, setWishes] = useState<Side[]>(['high', 'low', 'high']);
  const [zoom, setZoom] = useState(false);
  const values = useMemo(() => termsOf(source), [source]);
  const [lo, hi] = useMemo(() => spanOf(values, 0.03, 1000), [values]);
  const stages = useMemo(() => hunt(values, lo, hi, wishes.length + 1, (s) => wishes[s] ?? null), [values, lo, hi, wishes]);
  // the last stage computed is the next choice, not yet made
  const made = stages.slice(0, wishes.length);
  const next = stages[wishes.length] as (typeof stages)[number] | undefined;
  const last = made[made.length - 1];
  const now = !last ? { lo, hi } : last.went === 'low' ? { lo: last.lo, hi: (last.lo + last.hi) / 2 } : { lo: (last.lo + last.hi) / 2, hi: last.hi };
  const picks = made.map((s) => s.pick!).filter(Boolean);
  const mid = (now.lo + now.hi) / 2;
  const room = (now.hi - now.lo) * 0.35;
  const range: [number, number] = zoom ? [now.lo - room, now.hi + room] : [lo, hi];
  const over = !next || wishes.length >= DEEPEST;
  const go = (side: Side) => {
    if (over || !(side === 'low' ? next!.low : next!.high)) return;
    setWishes([...wishes, side]);
  };
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.55, 320, 440)}
        label={`Bisection of the terms of ${source}, ${wishes.length} halvings so far`}
        frame={(w, h) => makeFrame(w, h, [0, 5], range, { ...MARGIN, left: 52, top: 26 })}
        deps={[values, stages, wishes, zoom]}
        scrub={(_, y, phase) => {
          if (phase === 'start') go(y < mid ? 'low' : 'high');
        }}
        draw={(ctx, f) => {
          axes(ctx, f, [0, 1, 2, 3, 4, 5], ticks(range[0], range[1], 5), powerTick);
          made.forEach((s, k) => {
            const x = f.x(Math.log10(k ? made[k - 1].pick! : 1));
            const [t, b] = [Math.max(f.top, f.y(s.hi)), Math.min(f.top + f.height, f.y(s.lo))];
            if (b > t) box(ctx, x, t, f.left + f.width - x, b - t, 'rgba(56, 189, 248, 0.06)', 'rgba(56, 189, 248, 0.35)');
          });
          const x = f.x(Math.log10(last?.pick ?? 1));
          const [t, b, m] = [f.y(now.hi), f.y(now.lo), f.y(mid)];
          dots(ctx, f, values, Math.log10, (n, v) => (n > (last?.pick ?? 0) && v >= now.lo && v <= now.hi ? INK.curve : 'rgba(52, 211, 153, 0.28)'));
          box(ctx, x, t, f.left + f.width - x, b - t, 'rgba(56, 189, 248, 0.10)', INK.other);
          if (!over) line(ctx, x, m, f.left + f.width, m, INK.other, 1.5, [5, 4]);
          picks.forEach((n, k) => {
            const p = [f.x(Math.log10(n)), f.y(values[n - 1])] as const;
            if (k) line(ctx, f.x(Math.log10(picks[k - 1])), f.y(values[picks[k - 1] - 1]), p[0], p[1], INK.point, 1.8);
          });
          picks.forEach((n) => disc(ctx, f.x(Math.log10(n)), f.y(values[n - 1]), 5, INK.point));
          caption(ctx, 'value', 8, 11);
          caption(ctx, 'number of the term, n', f.w - 12, 11, INK.dim, 'right');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.other}>the box, its middle dashed</Key>
          <Key colour={INK.curve} dot>terms still in play</Key>
          <Key colour={INK.point}>one term picked from each box, always further on</Key>
        </Legend>
        <TypeBox label={<>a<sub>n</sub> =</>} aria-label="nth term" value={source} check={check} onChange={(s) => (setSource(s), setWishes([]))} presets={EXAMPLES} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={over || !next!.high} onClick={() => go('high')}>{over ? 'Keep upper half' : `Keep upper half (${count(next!.high)} terms)`}</ActionButton>
          <ActionButton primary disabled={over || !next!.low} onClick={() => go('low')}>{over ? 'Keep lower half' : `Keep lower half (${count(next!.low)} terms)`}</ActionButton>
          <ActionButton disabled={!wishes.length} onClick={() => setWishes(wishes.slice(0, -1))}>Undo</ActionButton>
          <ToggleButton pressed={zoom} onPressedChange={setZoom}>Look inside the box</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={picks.length ? picks.map(count).join(', ') : 'none yet'} label="numbers of the terms picked" tone="amber" className="[&>div:first-child]:whitespace-normal" />
          <DemoStat value={sci(now.hi - now.lo)} label="height of the box" tone="blue" />
        </div>
        <DemoCallout>
          {over
            ? `The box is down to a height of ${sci(now.hi - now.lo)}. A picture has only finitely many terms to offer, ${count(LAST)} here. The full sequence has infinitely many, so for it at least one of the halves never runs dry.`
            : wishes.length === 0
              ? 'All the terms are in the box. Cut it in the middle. Infinitely many terms cannot be shared out between two halves without one of them getting infinitely many.'
              : `Any two terms picked from now on differ by less than ${sci(now.hi - now.lo)}. Keep halving and the amber terms have to close in on a single value near ${plain(Number(mid.toPrecision(4)))}. Other choices lead to other values.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
