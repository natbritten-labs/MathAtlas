'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { localAgreement, newRing, stepRing } from '@/lib/chaos/together';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, paste, picture, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const N = 256;
const ROWS = 150;
const TURN = 2 * Math.PI;
interface Ring { a: Float64Array; rows: Float64Array[]; steps: number }
/** Every place obeys the same rule and has the same neighbours. Part of the ring agrees, and part does not. */
export function HalfAndHalfDemo() {
  const [lag, setLag] = useState(0.15);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const ring = useRef<Ring | null>(null);
  const run = (r: Ring, n: number, b: number) => {
    for (let i = 0; i < n; i++) {
      stepRing(r.a, b, 0.1);
      if (++r.steps % 5) continue;
      r.rows.push(localAgreement(r.a));
      if (r.rows.length > ROWS) r.rows.shift();
    }
  };
  const begin = (seed: number, b: number) => {
    const r = { a: newRing(N, makeRng(seed)), rows: [], steps: 0 };
    run(r, 750, b);
    return r;
  };
  ring.current ??= begin(3, lag);
  useSimLoop((dt) => {
    run(ring.current!, Math.max(1, Math.min(4, Math.round(dt * 120))), lag);
    tick((v) => v + 1);
  }, running, box);
  const { a, rows, steps } = ring.current;
  const near = rows[rows.length - 1];
  const inStep = near.filter((v) => v > 0.95).length;
  const least = Math.min(...near);
  const split = inStep > N / 10 && least < 0.6;
  // Angles are measured from that of the best agreed place, so that the crowd does not run round.
  const lead = a[near.indexOf(Math.max(...near))];
  const wrap = (v: number) => { const x = (v - lead) % TURN; return x > Math.PI ? x - TURN : x < -Math.PI ? x + TURN : x; };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="All the clocks on the ring, now">
            <Stage
              label="Angle of each oscillator against its place on the ring"
              height={(w) => clamp(w * 0.72, 230, 310)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 1], y: [-Math.PI, Math.PI], xTicks: [0, 0.5, 1], yTicks: [-Math.PI, 0, Math.PI], yText: (v) => (v ? `${v > 0 ? '' : '−'}½` : '0'), xName: 'place on the ring', yName: 'ahead or behind, in turns', left: 34 });
                for (let i = 0; i < N; i++) c.dot((i + 0.5) / N, wrap(a[i]), near[i] > 0.95 ? INK.calm : INK.one, 2.6);
              }}
            />
          </Panel>
          <Panel title="Agreement with neighbours: the past at the top, now at the bottom">
            <Stage
              label="Local agreement over the ring and over time"
              height={(w) => clamp(w * 0.72, 230, 310)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 1], y: [0, 1], xTicks: [0, 0.5, 1], xName: 'place on the ring', left: 14, top: 8 });
                const image = picture(N, ROWS, (px) => {
                  for (let j = 0; j < ROWS; j++) {
                    const r = rows[j - (ROWS - rows.length)];
                    for (let i = 0; i < N; i++) {
                      const v = r ? r[i] : 0;
                      const [p, q] = v > 0.95 ? [[45, 212, 191], (v - 0.95) * 20] : [[232, 121, 249], 0.75 * (1 - v)];
                      px.set([10 + p[0] * q * 0.95, 10 + p[1] * q * 0.9, 26 + (p[2] - 26) * q, 255], 4 * (j * N + i));
                    }
                  }
                });
                paste(ctx, image, c.left, c.top, c.right - c.left, c.bottom - c.top, true);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.calm} dot>in step with its neighbours</Key>
          <Key colour={INK.one} dot>out of step</Key>
        </Legend>
        <LabeledSlider label="Shortfall in the pull (an angle)" value={lag} min={0.03} max={0.3} step={0.01} displayValue={fmt(lag)} onValueChange={setLag} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { ring.current = begin(Math.floor(Math.random() * 1e6), lag); tick((v) => v + 1); }}>New start</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt((100 * inStep) / N, 0)}%`} label="of the ring is in step" />
          <DemoStat value={fmt(steps / 10 / TURN, 0)} label="time gone by, in units of 2π" />
        </div>
        <Callout>
          {split
            ? 'One part of the ring keeps time and the rest does not. All the clocks are alike, all have the same kind of neighbours, and nothing marks the border.'
            : least > 0.95
              ? `The split is gone, and the whole ring is in step. ${lag > 0.18 ? 'With a shortfall this large it does not last. Choose a smaller one and take a new start.' : 'That state is always possible too. Take a new start to see the split again.'}`
              : 'The ring has not sorted itself out yet.'}
        </Callout>
        <DemoNote>The ring of Daniel Abrams and Steven Strogatz (2004) with {N} clocks. The starts are chosen to favour a split. On a ring of finite size it is known to be only long-lived, and it may collapse one day.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
