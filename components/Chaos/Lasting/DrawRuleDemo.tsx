'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawn, drawnExponent, ulam, visits } from '@/lib/chaos/measure';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, Grip, INK, Keep, Key, layout, Legend, Pair, Panel, polyline, Stage } from '../shared/kit';

const CELLS = 100;
const PRESETS: { name: string; heights: number[] }[] = [
  { name: 'Zigzag', heights: [0.1, 0.95, 0.25, 0.8, 0.02, 0.7] },
  { name: 'Tent', heights: [0, 0.4, 0.8, 0.8, 0.4, 0] },
  { name: 'Full swings', heights: [0, 1, 0, 1, 0, 1] },
  { name: 'Calm', heights: [0.3, 0.45, 0.55, 0.6, 0.62, 0.5] },
];
const AXES = { x: [0, 1] as const, y: [0, 1] as const, xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1], yTicks: [0, 0.5, 1], xName: 'now', yName: 'next', left: 32 };
/** Bend a rule with your fingers, and foretell where its orbit will spend its time. */
export function DrawRuleDemo() {
  const [heights, setHeights] = useState(PRESETS[0].heights);
  const [start, setStart] = useState(0.314);
  const density = useMemo(() => ulam(heights, CELLS), [heights]);
  const seen = useMemo(() => visits(heights, 40000, CELLS, makeRng(5).uniform, start), [heights, start]);
  const rate = drawnExponent(heights, density);
  const orbit = useMemo(() => {
    const out = [start];
    for (let i = 0; i < 60; i++) out.push(drawn(heights, out[i]));
    return out;
  }, [heights, start]);
  const top = Math.min(9, Math.max(2, 1.15 * Math.max(...density)));
  let off = 0;
  for (let i = 0; i < CELLS; i++) off += Math.abs(density[i] - seen[i]) / CELLS / 2;
  const at = density.indexOf(Math.max(...density));
  const set = (i: number, v: number) => setHeights((hs) => hs.map((x, k) => (k === i ? Number(clamp(v, 0, 1).toFixed(3)) : x)));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Your rule: drag the corners">
          <Stage
            label="A rule made of straight pieces, with the path of one start"
            height={(w) => clamp(w * 0.9, 270, 400)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, AXES);
              c.curve([[0, 0], [1, 1]], INK.theory, 1.2, [4, 4]);
              const web: [number, number][] = [[c.X(orbit[0]), c.Y(0)]];
              for (let i = 0; i + 1 < orbit.length; i++) web.push([c.X(orbit[i]), c.Y(orbit[i + 1])], [c.X(orbit[i + 1]), c.Y(orbit[i + 1])]);
              polyline(ctx, web, 'rgba(56,189,248,0.4)', 1);
              c.curve(heights.map((v, i) => [i / (heights.length - 1), v]), INK.one, 2.8);
            }}
            overlay={(w, h) => {
              const p = layout(w, h, AXES);
              return heights.map((v, i) => (
                <Grip key={i} x={p.X(i / (heights.length - 1))} y={p.Y(v)} colour={INK.one} name={`Corner ${i + 1}`} value={fmt(v)} onMove={(_x, y) => set(i, p.atY(y))} onNudge={(_dx, dy) => set(i, v + 0.02 * dy)} />
              ));
            }}
          />
        </Panel>
        <Panel title="Where the orbit spends its time">
          <Stage
            label="Predicted share of visits, with the share counted along an orbit"
            height={(w) => clamp(w * 0.9, 270, 400)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [0, top], xTicks: AXES.xTicks, yTicks: Array.from({ length: Math.floor(top) + 1 }, (_, i) => i).filter((v) => top < 5 || v % 2 === 0), xName: 'value', yName: 'visits (1 = evenly spread)', left: 32 });
              seen.forEach((v, i) => v > 0 && c.bar(i / CELLS, (i + 1) / CELLS, Math.min(top, v), 'rgba(56,189,248,0.55)'));
              const steps: [number, number][] = [];
              density.forEach((v, i) => steps.push([i / CELLS, Math.min(top, v)], [(i + 1) / CELLS, Math.min(top, v)]));
              c.curve(steps, INK.theory, 1.8);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>your rule</Key>
          <Key colour={INK.crowd}>40,000 steps of one orbit</Key>
          <Key colour={INK.theory}>foretold from the rule, without any orbit</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => <ActionButton key={p.name} onClick={() => setHeights(p.heights)}>{p.name}</ActionButton>)}
          <ActionButton onClick={() => setStart(Number(((start * 7.31 + 0.137) % 1).toFixed(3)))}>Another start</ActionButton>
        </div>
        {heights.map((v, i) => <Keep key={i} name={`corner ${i + 1}`} value={v} min={0} max={1} onRestore={(x) => set(i, x)} />)}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={rate < -8 ? 'below −8' : fmt(rate)} label="exponent, foretold as well" />
          <DemoStat value={`${fmt(100 * off, 0)}%`} label="mismatch between bars and line" />
        </div>
        <Callout>
          {rate < 0
            ? `This rule draws almost every start into a cycle, so the time is spent at a few values, most of it near ${fmt((at + 0.5) / CELLS)}. Make the pieces steeper.`
            : off > 0.25
              ? 'The line and the bars disagree here. The long run depends on the start: the rule has more than one region that an orbit cannot leave, or it is on the edge of a cycle.'
              : `The orbit jumps about without a pattern, but the share of its time near each value is fixed by the rule. Another start gives the same bars. An error grows by a factor of about ${fmt(Math.exp(rate), 2)} a step, and yet you know the long run.`}
        </Callout>
        <DemoNote>Stanisław Ulam’s method of 1960: cut the line into {CELLS} cells, note what share of each cell goes where, and look for shares that no longer change. The orbit gets a disturbance of a billionth at each step, so that rounding cannot trap it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
