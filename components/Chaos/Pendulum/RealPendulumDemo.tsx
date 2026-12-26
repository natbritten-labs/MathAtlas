'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { foretell, holdsFor, realEnergy, realRuns, realState } from '@/lib/chaos/pendulums';
import { REAL_PENDULUM_RATE } from '@/lib/chaos/data/real-pendulum';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, polyline, Stage, useRunning, useSimLoop } from '../shared/kit';

const AHEAD = 8 * REAL_PENDULUM_RATE;
const WRONG = 0.35;
/** A real double pendulum, filmed, and what the equations say from any moment on. */
export function RealPendulumDemo() {
  const [which, setWhich] = useState('2');
  const [from, setFrom] = useState(1);
  const [t, setT] = useState(0);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const run = realRuns()[Number(which)];
  const most = Math.floor(run.count / REAL_PENDULUM_RATE) - 8;
  const start = Math.round(from * REAL_PENDULUM_RATE);
  const guess = useMemo(() => foretell(realState(run, start), AHEAD), [run, start]);
  const holds = useMemo(() => holdsFor(run, start, guess, WRONG), [run, start, guess]);
  const energy = realEnergy(realState(run, start));
  useSimLoop((dt) => setT((v) => (v + dt > 8 ? 0 : v + dt)), running, box);
  const i = Math.min(AHEAD - 1, Math.floor(t * REAL_PENDULUM_RATE));
  const real = realState(run, start + i);
  const told = guess.subarray(4 * i, 4 * i + 4);
  const rows = Array.from({ length: AHEAD / 2 }, (_, k) => 2 * k);
  const lows = rows.flatMap((k) => [run.rows[4 * (start + k) + 1], guess[4 * k + 1]]);
  const [lo, hi] = [Math.min(...lows) / (2 * Math.PI) - 0.1, Math.max(...lows) / (2 * Math.PI) + 0.1];
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The recording, and the forecast made at time 0">
            <Stage
              label="The real pendulum and the calculated one"
              height={(w) => clamp(w * 0.8, 260, 380)}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) / 4.6;
                const [cx, cy] = [w / 2, h / 2];
                const arm = (s: ArrayLike<number>, colour: string, dashed: boolean) => {
                  const [x1, y1] = [cx + R * Math.sin(s[0]), cy + R * Math.cos(s[0])];
                  const [x2, y2] = [x1 + R * 1.05 * Math.sin(s[1]), y1 + R * 1.05 * Math.cos(s[1])];
                  polyline(ctx, [[cx, cy], [x1, y1], [x2, y2]], colour, dashed ? 3 : 7, dashed ? [7, 5] : []);
                  disc(ctx, x2, y2, dashed ? 4 : 6, colour);
                };
                arm(real, INK.real, false);
                arm(told, INK.one, true);
                disc(ctx, cx, cy, 4, INK.text);
              }}
            />
          </Panel>
          <Panel title="Lower arm: turns since the camera started">
            <Stage
              label="Angle of the lower arm, recorded and foretold"
              height={(w) => clamp(w * 0.8, 260, 380)}
              draw={(ctx, w, h) => {
                const step = hi - lo > 8 ? 4 : hi - lo > 3 ? 2 : hi - lo > 1.4 ? 1 : 0.5;
                const c = chart(ctx, w, h, { x: [0, 8], y: [lo, hi], xTicks: [0, 2, 4, 6, 8], yTicks: Array.from({ length: 30 }, (_, k) => (Math.ceil(lo / step) + k) * step).filter((v) => v <= hi), xName: 'seconds after the forecast was made', yName: 'turns' });
                if (holds !== null) c.upright(holds / REAL_PENDULUM_RATE, INK.limit);
                c.curve(rows.map((k) => [k / REAL_PENDULUM_RATE, run.rows[4 * (start + k) + 1] / (2 * Math.PI)]), INK.real, 3);
                c.curve(rows.map((k) => [k / REAL_PENDULUM_RATE, guess[4 * k + 1] / (2 * Math.PI)]), INK.one, 2, [5, 4]);
                c.upright(t, INK.axis, []);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.real}>what the camera saw</Key>
          <Key colour={INK.one} dashed>what the equations foretold</Key>
          <Key colour={INK.limit} dashed>wrong by 20° for the first time</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setT(0)} resetLabel="From the start" />
        <OptionGroup aria-label="Recording" value={which} onValueChange={(v) => { setWhich(v); setFrom(1); setT(0); }} options={['0', '1', '2', '3'].map((v) => ({ value: v, label: `Swing ${Number(v) + 1}` }))} />
        <LabeledSlider label="Make the forecast at" value={from} min={0} max={most} step={0.1} displayValue={`${fmt(from, 1)} s into the recording`} onValueChange={(v) => { setFrom(v); setT(0); }} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={holds === null ? 'over 8 s' : `${fmt(holds / REAL_PENDULUM_RATE, 1)} s`} label="until the forecast is 20° out" />
          <DemoStat value={`${fmt(energy, 2)} J`} label="energy at that moment" />
        </div>
        <Callout>
          {holds === null
            ? 'From here the forecast holds for all eight seconds. The pendulum has lost enough energy to friction that its swing is close to a regular one, and errors grow slowly.'
            : `The equations know friction, weights and lengths, and they read the state off the film. The forecast is still 20° wrong after ${fmt(holds / REAL_PENDULUM_RATE, 1)} seconds. ${holds < 100 ? 'Small errors in the reading grew fast from this moment on. A little earlier or later the forecast may last much longer.' : 'It did well for a while, because small errors need time to grow.'}`}
        </Callout>
        <DemoNote>Recordings by Kadierdan Kaheman, Urban Fasel, Jason Bramburger, Benjamin Strom, J. Nathan Kutz and Steven Brunton (2022), filmed at high speed and shown here at {REAL_PENDULUM_RATE} readings a second. Weights, lengths and friction are the values they fitted.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
