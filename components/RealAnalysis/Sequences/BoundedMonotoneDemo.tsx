'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { tryFormula, formula } from '@/lib/real-analysis/formula';
import { iterate, trend } from '@/lib/real-analysis/sequences';
import { INK, Key, Legend, PlayButtons, Stage, TypeBox, Stat, DemoCallout, axes, caption, clamp, disc, graphOf, line, makeFrame, plain, spanOf, ticks, trace, useSimLoop, useStill } from '../shared/kit';

const PRESETS: { value: string; start: number }[] = [
  { value: 'sqrt(2 + x)', start: 0 },
  { value: '(x + 2/x)/2', start: 3 },
  { value: 'x + 1/x', start: 1 },
  { value: 'sqrt(x)', start: 9 },
  { value: '3.2x(1-x)', start: 0.1 },
  { value: '1 + 1/x', start: 1 },
];
const STEPS = 400;

/** A rule repeated: the staircase between the rule and the diagonal, and the values it leaves behind. */
export function BoundedMonotoneDemo() {
  const [rule, setRule] = useState('sqrt(2 + x)');
  const [x0, setX0] = useState(0);
  const [shown, setShown] = useState(3);
  const still = useStill();
  const [play, setPlay] = useState(!still);
  const time = useRef(0);
  const ref = useRef<HTMLDivElement>(null);
  const g = useMemo(() => formula(rule).f, [rule]);
  const run = useMemo(() => iterate(g, x0, STEPS), [g, x0]);
  const steps = Math.min(shown, run.length - 1);
  useSimLoop((dt) => {
    time.current += dt;
    if (time.current < 0.45) return;
    time.current = 0;
    if (shown >= Math.min(24, run.length - 1)) setPlay(false);
    else setShown(shown + 1);
  }, play, ref);
  const way = trend(run);
  const last = run[run.length - 1];
  // small steps are not enough: they also have to be getting smaller, or to have vanished in rounding
  const step = (k: number) => Math.abs(run[k] - run[k - 1]) / Math.max(1, Math.abs(last));
  const settled = run.length > STEPS && (step(STEPS) < 1e-15 || (step(STEPS) < 1e-9 && step(STEPS) < 0.7 * step(STEPS - 20)));
  const [a, b] = spanOf([...run.slice(0, 30), x0], 0.18, 50);
  const names = { up: 'never goes down', down: 'never goes up', still: 'stands still', mixed: 'goes up and down' };
  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage
          height={(w) => clamp(w * 0.6, 310, 440)}
          label={`Repeating x becomes ${rule}, starting from ${plain(x0)}`}
          frame={(w, h) => makeFrame(w, h, [a, b], [a, b], { left: 46, right: 14, top: 26, bottom: 26 })}
          deps={[run, steps, a, b]}
          handles={[{ id: 'x0', label: 'starting value', axis: 'x', x: x0, y: a, colour: INK.point, step: 0.01, set: (x) => (setX0(Math.round(clamp(x, -50, 50) * 100) / 100), setShown(Math.max(shown, 8)), setPlay(false)) }]}
          draw={(ctx, f) => {
            axes(ctx, f, ticks(a, b, 6), ticks(a, b, 5));
            trace(ctx, f, [[a, a], [b, b]], INK.exact, 1.3, [5, 5]);
            trace(ctx, f, graphOf(g, f), INK.curve, 2.6, [], 8);
            const path: [number, number][] = [[run[0], a]];
            for (let k = 0; k < steps; k++) path.push([run[k], run[k + 1]], [run[k + 1], run[k + 1]]);
            trace(ctx, f, path, INK.point, 1.6);
            for (let k = 0; k <= steps; k++) {
              const alpha = k === steps ? INK.point : 'rgba(251, 191, 36, 0.6)';
              if (k) line(ctx, f.left - 4, f.y(run[k]), f.left + 6, f.y(run[k]), alpha, 2);
              if (k && run[k] >= a && run[k] <= b) disc(ctx, f.x(run[k]), f.y(run[k]), k === steps ? 5 : 2.5, alpha);
            }
            caption(ctx, 'next value', 8, 11);
            caption(ctx, 'value', f.w - 12, 11, INK.dim, 'right');
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the rule</Key>
          <Key colour={INK.exact}>next value = value</Key>
          <Key colour={INK.point}>the run, starting where you put it</Key>
        </Legend>
        <TypeBox
          label="x becomes" aria-label="rule that turns one term into the next" value={rule} check={(s) => tryFormula(s).error}
          onChange={(s) => {
            const p = PRESETS.find((q) => q.value === s);
            setRule(s);
            if (p) setX0(p.start);
            setShown(1);
            setPlay(!still);
          }}
          presets={PRESETS.map((p) => p.value)}
        />
        <LabeledSlider label="Steps shown" value={steps} min={0} max={60} onValueChange={(n) => (setPlay(false), setShown(n))} />
        <PlayButtons running={play} onToggle={() => (play ? setPlay(false) : (setShown(shown >= 24 ? 0 : shown), setPlay(true)))} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={plain(Number(run[steps].toPrecision(10)))} label={`value after ${steps} ${steps === 1 ? 'step' : 'steps'}`} tone="amber" />
          <Stat value={names[way]} label={`over the ${run.length - 1} steps computed`} />
          <Stat value={settled ? plain(Number(last.toPrecision(10))) : 'not settled'} label={`where it stands after ${run.length - 1}`} />
        </div>
        <DemoCallout>
          {run.length <= STEPS
            ? 'After a while there is no next value: the rule breaks down there, or the run leaves for infinity.'
            : settled
              ? way === 'still'
                ? 'You started exactly where the rule crosses the dashed line, so the next value is always the same.'
                : way === 'mixed'
                ? `After ${run.length - 1} steps the run has come to rest to nine decimals, though it went up and down on the way. It rests where the rule crosses the dashed line, because there the next value is the same as the last.`
                : `In all ${run.length - 1} steps computed the run moves one way only, and it has come to rest to nine decimals. A run that never turns back and never passes a certain height has nowhere to go but to a limit. This one rests where the rule crosses the dashed line.`
              : way === 'up' || way === 'down'
                ? `In the ${run.length - 1} steps computed the run moves one way only, and it has not settled. A run that never turns back has just two possibilities: it closes in on a limit, however slowly, or it passes every bound. The steps shown cannot decide which.`
                : `The run goes both up and down, and after ${run.length - 1} steps it has not settled. Without a single direction, even a run that stays between two bounds need not converge.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
