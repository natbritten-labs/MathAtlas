'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { show } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { apartFamilies, randomApart, randomWalks, walks } from '@/lib/combinatorics/walkers';
import { DemoCallout, INK, Key, Legend, Stepper, WRAP_STAT, count, drawAxes, label, line, makePlot, percent, polyline, tint, useCanvas, useSimLoop, useStill } from '../shared/kit';
import { spread } from './ends';

type Rule = 'apart' | 'free';
const BINS = 13;
/** Families of each kind measured before the demo comes to rest by itself. */
const ENOUGH = 400;
type Tally = Record<Rule, number[]>;
const nothing = (): Tally => ({ apart: new Array(BINS).fill(0), free: new Array(BINS).fill(0) });
/** Adds the gaps between neighbours half way along to a tally. */
function measure(row: readonly number[], family: readonly (readonly number[])[]): number[] {
  const out = [...row];
  const middle = family.map((p) => p[(p.length - 1) / 2]).sort((a, b) => b - a);
  for (let i = 1; i < middle.length; i++) out[Math.min(BINS - 1, (middle[i - 1] - middle[i]) / 2)]++;
  return out;
}

/** Walkers who must never meet, against walkers who ignore each other: what the rule does to the gaps between them. */
export function StayingApart() {
  const [k, setK] = useState(5);
  const [steps, setSteps] = useState(30);
  const [rule, setRule] = useState<Rule>('apart');
  const still = useStill();
  const [running, setRunning] = useState(() => !still);
  const rng = useRef(makeRng(31));
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const home = useMemo(() => spread(k), [k]);
  const draw = (r: Rule, s: readonly number[], t: number) => (r === 'apart' ? randomApart : randomWalks)(s, s, t, rng.current)!;
  const [paths, setPaths] = useState<number[][]>(() => randomApart(spread(5), spread(5), 30, makeRng(2))!);
  const [old, setOld] = useState<number[][][]>([]);
  // gaps[rule][g]: how often neighbours stood 2g apart half way. Both kinds are always measured side by side.
  const [gaps, setGaps] = useState<Tally>(nothing);
  const [seen, setSeen] = useState(0);

  const add = (times = 1) => {
    let next = gaps;
    let shown = paths;
    for (let i = 0; i < times; i++) {
      const pair = { apart: draw('apart', home, steps), free: draw('free', home, steps) };
      next = { apart: measure(next.apart, pair.apart), free: measure(next.free, pair.free) };
      shown = pair[rule];
    }
    setGaps(next);
    setSeen(seen + times);
    setOld([paths, ...old].slice(0, 14));
    setPaths(shown);
  };
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.07) return;
    clock.current = 0;
    add();
    if ((seen + 1) % ENOUGH === 0) setRunning(false);
  }, running, box);
  const restart = (nk = k, t = steps) => {
    setK(nk);
    setSteps(t);
    setOld([]);
    setPaths(draw(rule, spread(nk), t));
    setGaps(nothing());
    setSeen(0);
  };
  const look = (r: Rule) => {
    setRule(r);
    setOld([]);
    setPaths(draw(r, home, steps));
  };
  const good = useMemo(() => apartFamilies(home, home, steps), [home, steps]);
  const all = useMemo(() => walks(0, 0, steps) ** BigInt(k), [steps, k]);

  const ref = useCanvas((ctx, w, h) => {
    const wide = w > 640;
    const split = wide ? w * 0.62 : w;
    const field = wide ? h : h * 0.6;
    const reach = Math.max(k + 3, ...[paths, ...old].flat(2).map(Math.abs)) + 1;
    const X = (t: number) => 14 + ((split - 28) * t) / steps;
    const Y = (v: number) => field / 2 + 6 - (v * (field / 2 - 16)) / reach;
    line(ctx, X(steps / 2), 22, X(steps / 2), field - 4, INK.axis, 1, [4, 4]);
    old.forEach((family, a) => {
      ctx.globalAlpha = 0.2 * (1 - a / 15);
      family.forEach((p, i) => polyline(ctx, p.map((v, t): [number, number] => [X(t), Y(v)]), tint(i), 1.2));
    });
    ctx.globalAlpha = 1;
    paths.forEach((p, i) => polyline(ctx, p.map((v, t): [number, number] => [X(t), Y(v)]), tint(i), 2.6));
    label(ctx, 'time runs across; the gaps are measured on the dashed line', 12, 12, INK.dim);
    // How often each gap was seen half way, for both rules.
    const plot = makePlot(w, h, [-0.5, BINS - 0.5], [0, 0.62], wide ? { left: split + 40, right: 14, top: 40, bottom: 40 } : { left: 40, right: 12, top: field + 34, bottom: 36 });
    drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10, 12], [0, 0.2, 0.4, 0.6], { xLabel: 'gap, in double steps' });
    label(ctx, 'share of gaps between neighbours', plot.left - 24, plot.top - 16, INK.dim);
    (['free', 'apart'] as const).forEach((r, side) => {
      const sum = gaps[r].reduce((a, b) => a + b, 0);
      if (!sum) return;
      const half = (plot.x(1) - plot.x(0)) * 0.42;
      gaps[r].forEach((v, g) => {
        const y = plot.y(Math.min(0.62, v / sum));
        ctx.fillStyle = r === 'free' ? INK.other : INK.main;
        ctx.fillRect(plot.x(g) + (side ? 0 : -half), y, half - 1, plot.y(0) - y);
      });
    });
    if (!seen) label(ctx, 'no families measured yet', (plot.left + w) / 2, plot.y(0.3), INK.dim, 'center');
  }, [paths, old, gaps, seen, k, steps]);
  const share = (r: Rule, g: number) => gaps[r][g] / Math.max(1, gaps[r].reduce((a, b) => a + b, 0));
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas ref={ref} className="block h-[32rem] w-full sm:h-[25rem]" role="img" aria-label={`${k} walkers over ${steps} steps, ${rule === 'apart' ? 'never meeting' : 'ignoring each other'}. ${count(seen)} families of each kind have been measured.`} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.main}>never meet</Key>
          <Key colour={INK.other}>ignore each other</Key>
        </Legend>
        <OptionGroup aria-label="Families to draw" value={rule} onValueChange={look} options={[{ value: 'apart', label: 'Draw those that never meet' }, { value: 'free', label: 'Draw those that ignore each other' }]} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Send family after family'}</ActionButton>
          <ActionButton onClick={() => add()} disabled={running}>Send one of each</ActionButton>
          <ActionButton onClick={() => add(20)} disabled={running}>Send 20</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Stepper label="Walkers" value={k} min={2} max={6} onChange={(v) => restart(v)} />
          <LabeledSlider label="Steps" min={8} max={48} step={4} value={steps} onValueChange={(v) => restart(k, v)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(seen)} label="families of each kind measured" tone="amber" />
          <DemoStat className={WRAP_STAT} value={show(good, 9)} label="families that never meet" />
          <DemoStat className={WRAP_STAT} value={`1 in ${show(all / good, 9)}`} label="chance that careless walkers manage it" tone="cyan" />
        </div>
        <DemoCallout>
          {seen >= 30
            ? `Half way along, careless neighbours stood on the same spot in ${percent(share('free', 0), 0)} of the cases seen here. Under the rule that never happens, and the smallest gap that is left came up in only ${percent(share('apart', 1), 0)}: a pair that is too close has few ways to go on. The walkers seem to push each other away.`
            : `Waiting for careless walkers to stay apart by luck would take about ${show(all / good, 9)} tries on average. The determinant knows how many ways are left from every position, so each step can be chosen with exactly the right chances.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
