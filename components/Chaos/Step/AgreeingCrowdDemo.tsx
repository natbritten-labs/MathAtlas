'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { agreementFor, CRITICAL, newOscillators, stepOscillators, type Crowd } from '@/lib/chaos/together';
import { makeRng } from '@/lib/mechanics/numerics';
import { arrow, Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const N = 400;
const STEP = 0.03;
interface World { crowd: Crowd; past: number[] }
/** Kuramoto's crowd: below a certain pull nothing happens, above it agreement appears. */
export function AgreeingCrowdDemo() {
  const [pull, setPull] = useState(1.6);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const run = (w: World, k: number, n: number) => {
    for (let i = 0; i < n; i++) {
      w.past.push(stepOscillators(w.crowd, k, STEP));
      if (w.past.length > 400) w.past.shift();
    }
  };
  if (!world.current) {
    world.current = { crowd: newOscillators(N, makeRng(1)), past: [] };
    run(world.current, pull, 1500);
  }
  useSimLoop((dt) => {
    run(world.current!, pull, Math.max(1, Math.min(4, Math.round((dt * 3) / STEP))));
    tick((v) => v + 1);
  }, running, box);
  const { crowd, past } = world.current;
  const seen = past.reduce((s, v) => s + v, 0) / Math.max(1, past.length);
  let [x, y] = [0, 0];
  for (const a of crowd.angle) {
    x += Math.cos(a) / N;
    y += Math.sin(a) / N;
  }
  const theory = useMemo(() => Array.from({ length: 121 }, (_, i): [number, number] => [i / 40, agreementFor(i / 40)]), []);
  const joined = crowd.own.filter((v) => Math.abs(v) <= pull * agreementFor(pull)).length;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Four hundred runners on a round track">
            <Stage
              label="Oscillators on a circle with an arrow for their average"
              height={(w) => clamp(w * 0.8, 260, 340)}
              draw={(ctx, w, h) => {
                const r = Math.min(w, h) / 2 - 26;
                ctx.strokeStyle = INK.axis;
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, r, 0, 2 * Math.PI);
                ctx.stroke();
                for (let i = 0; i < N; i++) {
                  // Lanes only keep the dots apart; the slowest and fastest run outside.
                  const lane = r + 16 * (((i * 0.618034) % 1) - 0.5);
                  const own = crowd.own[i];
                  const held = Math.abs(own) <= pull * agreementFor(pull);
                  disc(ctx, w / 2 + lane * Math.cos(crowd.angle[i]), h / 2 - lane * Math.sin(crowd.angle[i]), 2.6, held ? INK.calm : own > 0 ? INK.one : INK.crowd);
                }
                arrow(ctx, w / 2, h / 2, w / 2 + (r - 14) * x, h / 2 - (r - 14) * y, INK.two, 3);
              }}
            />
          </Panel>
          <Panel title="How much they agree, for each pull">
            <Stage
              label="Agreement against the strength of the pull"
              height={(w) => clamp(w * 0.8, 260, 340)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 3], y: [0, 1], xTicks: [0, 1, 2, 3], yTicks: [0, 0.5, 1], xName: 'pull towards the average', yName: 'agreement (length of the arrow)', left: 32 });
                c.curve(theory, INK.theory, 1.8, [6, 4]);
                c.upright(CRITICAL, INK.limit, [3, 4]);
                c.dot(pull, seen, INK.two, 7);
              }}
            />
          </Panel>
        </Pair>
        <Panel title="The pace each one wants, and the pace it keeps">
          <Stage
            label="Own speed against actual average speed"
            height={(w) => clamp(w * 0.3, 190, 240)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-3, 3], y: [-3, 3], xTicks: [-2, 0, 2], yTicks: [-2, 0, 2], xName: 'own pace, compared with the average', yName: 'pace kept' });
              c.curve([[-3, -3], [3, 3]], INK.axis, 1, [4, 4]);
              for (let i = 0; i < N; i++) if (Math.abs(crowd.own[i]) < 3) c.dot(crowd.own[i], crowd.seen[i], Math.abs(crowd.seen[i]) < 0.04 ? INK.calm : INK.one, 2.4);
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.calm} dot>held by the crowd</Key>
          <Key colour={INK.one} dot>too fast</Key>
          <Key colour={INK.crowd} dot>too slow</Key>
          <Key colour={INK.two}>average of all</Key>
          <Key colour={INK.theory} dashed>Kuramoto’s formula</Key>
        </Legend>
        <LabeledSlider label="Pull towards the average" value={pull} min={0} max={3} step={0.05} displayValue={fmt(pull)} onValueChange={(v) => { setPull(v); world.current!.past = []; }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { run(world.current!, pull, 1500); tick((v) => v + 1); }}>Skip ahead</ActionButton>
          <ActionButton onClick={() => { world.current = { crowd: newOscillators(N, makeRng(Math.floor(Math.random() * 1e6))), past: [] }; run(world.current, pull, 1); tick((v) => v + 1); }}>Scatter them</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(seen)} label="agreement, averaged over the past seconds" />
          <DemoStat value={`${fmt((100 * joined) / N, 0)}%`} label="can be held, by the formula" />
        </div>
        <Callout>
          {pull <= CRITICAL
            ? `Below a pull of ${CRITICAL} no crowd forms${pull > 0.7 ? ', although the arrow already stirs now and then' : ''}. The little agreement that you see is chance: ${N} runners never spread quite evenly.`
            : `Above a pull of ${CRITICAL} a crowd forms around those with ordinary paces. The larger it is, the harder it pulls, and so it grows until only the extreme ones are left out. In the lower picture, the flat stretch is the crowd.`}
        </Callout>
        <DemoNote>Yoshiki Kuramoto’s model of 1975, with paces spread by Lorentz’s bell curve. The formula, √(1 − {CRITICAL}/pull), is for a crowd without end. With {N}, there is some scatter.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
