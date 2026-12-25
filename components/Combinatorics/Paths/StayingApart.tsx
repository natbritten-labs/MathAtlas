'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { show } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { apartFamilies, randomApart, randomWalks, walks } from '@/lib/combinatorics/walkers';
import { DemoCallout, INK, Key, Legend, Stepper, count, drawAxes, label, line, makePlot, polyline, tint, useCanvas, useSimLoop } from '../shared/kit';
import { spread } from './ends';

type Rule = 'apart' | 'free';
const BINS = 13;

/** Walkers who must never meet, against walkers who ignore each other: what the rule does to the gaps between them. */
export function StayingApart() {
  const [k, setK] = useState(5);
  const [steps, setSteps] = useState(30);
  const [rule, setRule] = useState<Rule>('apart');
  const [running, setRunning] = useState(false);
  const rng = useRef(makeRng(31));
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const home = useMemo(() => spread(k), [k]);
  const draw = (r: Rule, s = home, t = steps) => (r === 'apart' ? randomApart : randomWalks)(s, s, t, rng.current)!;
  const [paths, setPaths] = useState<number[][]>(() => randomApart(spread(5), spread(5), 30, makeRng(2))!);
  const [old, setOld] = useState<number[][][]>([]);
  // gaps[rule][g]: how often neighbours stood 2g apart half way.
  const [gaps, setGaps] = useState<Record<Rule, number[]>>({ apart: new Array(BINS).fill(0), free: new Array(BINS).fill(0) });
  const [seen, setSeen] = useState<Record<Rule, number>>({ apart: 0, free: 0 });

  const add = () => {
    const next = draw(rule);
    const middle = next.map((p) => p[steps / 2]).sort((a, b) => b - a);
    const row = [...gaps[rule]];
    for (let i = 1; i < k; i++) row[Math.min(BINS - 1, (middle[i - 1] - middle[i]) / 2)]++;
    setGaps({ ...gaps, [rule]: row });
    setSeen({ ...seen, [rule]: seen[rule] + 1 });
    setOld([paths, ...old].slice(0, 14));
    setPaths(next);
  };
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.07) return;
    clock.current = 0;
    add();
    if (seen[rule] >= 2000) setRunning(false);
  }, running, box);
  const restart = (nk = k, t = steps, r = rule) => {
    setK(nk);
    setSteps(t);
    setRule(r);
    setOld([]);
    setPaths(draw(r, spread(nk), t));
    if (nk !== k || t !== steps) {
      setGaps({ apart: new Array(BINS).fill(0), free: new Array(BINS).fill(0) });
      setSeen({ apart: 0, free: 0 });
    }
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
    if (!seen.apart && !seen.free) label(ctx, 'no families measured yet', (plot.left + w) / 2, plot.y(0.3), INK.dim, 'center');
  }, [paths, old, gaps, seen, k, steps]);
  const both = seen.apart >= 30 && seen.free >= 30;
  const zero = (r: Rule) => gaps[r][0] / Math.max(1, gaps[r].reduce((a, b) => a + b, 0));
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas ref={ref} className="block h-[32rem] w-full sm:h-[25rem]" role="img" aria-label={`${k} walkers over ${steps} steps, ${rule === 'apart' ? 'never meeting' : 'ignoring each other'}`} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.main}>never meet: {count(seen.apart)} families</Key>
          <Key colour={INK.other}>ignore each other: {count(seen.free)} families</Key>
        </Legend>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={(r) => restart(k, steps, r)} options={[{ value: 'apart', label: 'They must never meet' }, { value: 'free', label: 'They ignore each other' }]} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Send family after family'}</ActionButton>
          <ActionButton onClick={add} disabled={running}>Send one</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Stepper label="Walkers" value={k} min={2} max={6} onChange={(v) => restart(v)} />
          <LabeledSlider label="Steps" min={8} max={48} step={4} value={steps} onValueChange={(v) => restart(k, v)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={show(good, 9)} label="families that never meet" />
          <DemoStat value={`1 in ${show(all / good, 6)}`} label="chance that careless walkers manage it" tone="cyan" />
        </div>
        <DemoCallout>
          {both
            ? `Careless neighbours share a place half way in ${(100 * zero('free')).toFixed(0)}% of the cases seen here. Under the rule it never happens, and gaps of one are rarer than you might expect: a pair that is too close now has few ways to go on. The walkers seem to push each other away.`
            : `Waiting for careless walkers to stay apart by luck would take about ${show(all / good, 9)} tries. The determinant knows how many ways are left from every position, so each step can be chosen with exactly the right chances. ${seen[rule] < 30 ? 'Send some families under both rules and compare the gaps.' : 'Now try the other rule.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
