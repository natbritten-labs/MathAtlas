'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { condensed, powerSum, termsToReach } from '@/lib/real-analysis/series-tests';
import { DemoCallout, INK, Key, Legend, MARGIN, SMALL, Stage, Stat, axes, box, caption, clamp, count, line, makeFrame, plain, sci, ticks, type Frame } from '../shared/kit';

const RUNS = 16;
const TOP = 1.6;
const FAR = 100;
/** Terms a fast computer adds in a second, and seconds since the Big Bang. */
const [SPEED, AGE] = [1e9, 4.35e17];
const snap = (p: number) => (Math.abs(p - 1) < 0.012 ? 1 : clamp(Math.round(p * 100) / 100, 0.5, 2.5));

function wait(n: number): string {
  const s = n / SPEED;
  if (s < 60) return 'under a minute';
  if (s < 86400) return `${count(Math.ceil(s / 60))} minutes`;
  if (s < 3.156e10) return `${plain(Number((s / 3.156e7).toPrecision(2)))} years`;
  return s < AGE ? `${sci(s / 3.156e7)} years` : `${sci(s / AGE)} times the age of the universe`;
}

/** The terms 1/nᵖ in runs of 1, 2, 4, 8, … that pile up like a geometric series, and the height they reach. */
export function HarmonicVsPSeries() {
  const [p, setP] = useState(1);
  const [goal, setGoal] = useState(20);
  const runs = useMemo(() => condensed(p, RUNS), [p]);
  const ratio = 2 ** (1 - p);
  const ceiling = p > 1 ? 1 / (1 - ratio) : Infinity;
  // more than 10^300 terms cannot be counted in ordinary numbers; by then the sum has all but stopped
  const whole = p > 1 ? powerSum(p, 1e300) + (1e300 ** (1 - p)) / (p - 1) : Infinity;
  const long = p > 1 ? Math.min(FAR, ceiling) * 1.06 : FAR;
  // a total asked for beforehand can lie past the end of the strip, and the marker then waits at its edge
  const held = Math.min(goal, long);
  const need = useMemo(() => termsToReach(p, goal), [p, goal]);
  // the pile as it stands after each run
  const pile = useMemo(() => {
    const out = [0];
    for (let k = 1; k < 990 && out[out.length - 1] < long; k++) {
      const s = powerSum(p, 2 ** k - 1);
      if (s - out[out.length - 1] < long / 3000) break;
      out.push(s);
    }
    return out;
  }, [p, long]);
  const strip = (f: Frame) => makeFrame(f.w, f.h, [0, long], [0, 1], { left: f.left, right: f.w - f.left - f.width, top: f.h - 84, bottom: 28 });
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.62, 400, 500)}
        label={`Runs of the series 1 over n to the power ${plain(p)}, and the terms needed to reach ${plain(Number(goal.toPrecision(3)))}`}
        frame={(w, h) => makeFrame(w, h, [0, RUNS], [0, TOP], { ...MARGIN, top: 26, bottom: 156 })}
        deps={[runs, pile, goal, long]}
        handles={[{ id: 'p', label: 'second cap: sets p', axis: 'y', x: 1.5, y: ratio, colour: INK.other, step: 0.02, text: `p = ${plain(p)}`, set: (_, y) => setP(snap(1 - Math.log2(clamp(y, 0.05, 2)))) }]}
        scrub={(x, y, _, f) => {
          if (!Number.isFinite(x) || f.y(y) < f.top + f.height + 30) return;
          setGoal(clamp(strip(f).xInv(f.x(x)), 0.002 * long, long));
        }}
        onKey={(e) => {
          const by = e.key === 'ArrowRight' ? 0.01 : e.key === 'ArrowLeft' ? -0.01 : 0;
          if (!by) return;
          setGoal(clamp(held + by * long, 0.002 * long, long));
          e.preventDefault();
          e.stopPropagation();
        }}
        draw={(ctx, f) => {
          axes(ctx, f, [], ticks(0, TOP, 4));
          const wide = f.width / RUNS;
          runs.forEach((r, k) => {
            const x = f.x(k) + 2;
            const base = f.y(0);
            // the cap: as many terms, all as large as the first of the run
            const cap = Math.max(f.top, f.y(r.cap));
            box(ctx, x, cap, wide - 4, base - cap, 'rgba(56, 189, 248, 0.12)');
            line(ctx, x, cap, x + wide - 4, cap, INK.other, 2, [4, 3]);
            // the run itself, one slice per term while they can be told apart
            let y = 0;
            const terms = r.to - r.from + 1;
            if (terms <= 64) {
              for (let n = r.from; n <= r.to; n++) {
                const h = n ** -p;
                const [a, b] = [Math.max(f.top, f.y(y + h)), Math.max(f.top, f.y(y))];
                box(ctx, x, a, wide - 4, Math.max(0.5, b - a - (b - a > 3 ? 1 : 0)), n % 2 ? '#34d399' : '#10b981');
                y += h;
              }
            } else {
              const a = Math.max(f.top, f.y(r.sum));
              box(ctx, x, a, wide - 4, base - a, '#10b981');
            }
            ctx.font = SMALL;
            ctx.fillStyle = INK.dim;
            ctx.textAlign = 'center';
            if (wide > 34 || k % 3 === 0) ctx.fillText(r.from < 1000 ? String(r.from) : `${Math.round(r.from / 1000)}k`, x + wide / 2 - 2, f.top + f.height + 16);
          });
          // the smallest a run can be while p is at most 1
          if (p <= 1) line(ctx, f.left, f.y(0.5), f.left + f.width, f.y(0.5), INK.point, 1.6, [6, 4]);
          caption(ctx, 'total of each run; under it, its first term', 8, 11);

          // all the runs laid end to end
          const g = strip(f);
          caption(ctx, 'the runs laid end to end: drag the marker', 8, g.top - 24);
          axes(ctx, g, ticks(0, long, f.w < 500 ? 4 : 8), []);
          pile.forEach((s, k) => {
            if (!k) return;
            const [a, b] = [g.x(pile[k - 1]), Math.min(g.left + g.width, g.x(s))];
            box(ctx, a, g.top, b - a, g.height, k % 2 ? '#10b981' : '#065f46');
          });
          const end = Math.min(g.left + g.width, g.x(whole));
          const at = g.x(pile[pile.length - 1]);
          if (end > at) box(ctx, at, g.top, end - at, g.height, '#0b6b50');
          if (p > 1 && ceiling <= long) line(ctx, g.x(ceiling), g.top - 6, g.x(ceiling), g.top + g.height + 4, INK.other, 2, [4, 3]);
          const x = g.x(held);
          line(ctx, x, g.top - 8, x, g.top + g.height + 4, INK.point, 3);
          box(ctx, x - 6, g.top - 12, 12, 8, INK.point);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour="#10b981">run of terms, stacked up</Key>
          <Key colour={INK.other}>caps: as many terms, each as large as the first. Drag the second</Key>
          {p <= 1 && <Key colour={INK.point}>one half</Key>}
        </Legend>
        <LabeledSlider label={<>p, in 1/n<sup>p</sup></>} displayValue={p.toFixed(2)} value={p} min={0.5} max={2.5} step={0.01} onValueChange={(v) => setP(snap(v))} />
        <div className="flex flex-wrap gap-2">
          {[0.5, 1, 1.1, 2].map((v) => <ActionButton key={v} primary={p === v} onClick={() => setP(v)}>p = {v}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat value={plain(Number(goal.toPrecision(3)))} label="the total you ask for" tone="amber" />
          <Stat value={goal >= whole ? 'never' : need === null ? 'over 10^300' : need < 1e6 ? count(need) : sci(need)} label="terms needed to reach it" alarming={goal >= whole} />
          <Stat value={plain(Number(ratio.toPrecision(3)))} label="each cap is this many times the one before" tone="blue" />
        </div>
        <DemoCallout>
          {p > 1
            ? `The caps shrink like a geometric series, so together they are only ${plain(Number(ceiling.toPrecision(4)))} high. The runs fit under them, and the series converges.${goal >= whole ? ' Your marker is beyond the total, and no number of terms gets there.' : ''}`
            : `Every run adds at least a half, so the pile passes every mark in the end. ${need !== null && need > SPEED ? `But it takes patience: at a billion terms a second, reaching your marker takes ${wait(need)}.` : 'Drag the marker further and see what that costs.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
