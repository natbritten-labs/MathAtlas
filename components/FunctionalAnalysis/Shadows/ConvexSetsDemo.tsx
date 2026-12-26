'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { angle, mix, shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { pingPong, SETS, type SetId } from '@/lib/functional-analysis/shadows';
import { Callout, chart, fmt, INK, Key, LabeledSlider, Legend, pointsOf, Shapes, SketchPad, Stage } from '../shared/kit';

const IDS = Object.keys(SETS) as SetId[];
const MOST = 40;
export function ConvexSetsDemo() {
  const [f, setF] = useState<Curve>(() => shape('mixed'));
  const [a, setA] = useState<SetId>('rising');
  const [b, setB] = useState<SetId>('band');
  const [steps, setSteps] = useState(1);
  const path = useMemo(() => pingPong(f, a, b, MOST), [f, a, b]);
  const now = path[steps];
  const gaps = path.slice(1).map((g, i) => size(mix(1, g, -1, path[i]), 'two'));
  const off = Math.max(size(mix(1, SETS[a].to(now), -1, now), 'two'), size(mix(1, SETS[b].to(now), -1, now), 'two'));
  const turn = angle(mix(1, f, -1, path[1]), mix(1, SETS[a].to(new Float64Array(f.length)), -1, path[1]));
  return (
    <DemoFrame>
      <SketchPad
        f={f}
        onDraw={setF}
        name="Your function and the nearest one that obeys the rule"
        height={(w) => Math.max(210, Math.min(330, w * 0.46))}
        under={(_, c) => {
          path.slice(1, steps).forEach((g, i) => c.curve(pointsOf(g), i % 2 ? INK.twoSoft : INK.outSoft, 1.4));
        }}
        over={(_, c) => c.curve(pointsOf(now), INK.out, 3)}
      />
      <Stage
        label="How far each step still moves"
        height={() => 130}
        draw={(ctx, w, h) => {
          const top = Math.max(0.1, ...gaps) * 1.15;
          const c = chart(ctx, w, h, { x: [0, MOST], y: [0, top], xTicks: [0, 10, 20, 30, 40], yTicks: [Math.ceil(top * 10) / 20], yName: 'length of each step', xName: 'steps' });
          gaps.forEach((g, i) => c.bar(i + 0.1, i + 0.9, g, i < steps ? (i % 2 ? INK.two : INK.out) : INK.oneSoft));
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>yours: draw it</Key>
          <Key colour={INK.out}>after {steps} step{steps === 1 ? '' : 's'}</Key>
        </Legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><p className="text-xs text-muted-foreground">First rule</p><OptionGroup aria-label="First rule" value={a} onValueChange={(v) => { setA(v); setSteps(1); }} options={IDS.map((k) => ({ value: k, label: SETS[k].name, disabled: k === b }))} /></div>
          <div className="space-y-1.5"><p className="text-xs text-muted-foreground">Second rule</p><OptionGroup aria-label="Second rule" value={b} onValueChange={(v) => { setB(v); setSteps(1); }} options={IDS.map((k) => ({ value: k, label: SETS[k].name, disabled: k === a }))} /></div>
        </div>
        <LabeledSlider label="Steps, to one set and then the other" value={steps} min={1} max={MOST} onValueChange={setSteps} />
        <Shapes onPick={(g) => setF(g)} only={['mixed', 'step', 'wave', 'saw']}>
          <ActionButton onClick={() => setF((g) => g.map((v) => -v))}>Turn it upside down</ActionButton>
        </Shapes>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fmt(gaps[0], 3)} label="from yours to the first set" />
          <DemoStat value={off < 5e-5 ? 'under 0.0001' : fmt(off, 4)} label="by how much it still breaks a rule" />
          <DemoStat value={turn === null ? '—' : `${fmt(turn, 0)}°`} label="angle at the nearest point, towards the member nearest 0" />
        </div>
        <Callout tone={off < 5e-5 ? 'teal' : undefined}>
          {gaps[0] < 1e-9 && steps === 1
            ? <>Yours already obeys the first rule, so the nearest function that does is your own.</>
            : steps === 1
            ? <>Of all functions that obey “{SETS[a].name.toLowerCase()}”, the teal one is nearest to yours, and it is the only one that near. Seen from there, your function and any other member of the set stand at 90° or more.</>
            : off < 5e-5
              ? <>Going back and forth has found a function that obeys both rules.</>
              : <>Each step goes to the nearest point of the other set. The steps shorten, and the function comes closer to obeying both rules.</>}
        </Callout>
        <DemoNote>A set is convex if every mix of two members is a member too; all five sets here are. When two closed convex sets meet, going from one to the other always closes in on a common point, though not in general on the nearest one. In infinite dimensions the closing-in may be only weak: the average against each fixed function settles.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
