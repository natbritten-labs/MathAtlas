'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { lakeFolds, lakeRests, makeLakeNoise, stepLake, wobble, type Lake } from '@/lib/chaos/tipping';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const SPAN = 420;
const MOST = 0.3;
const PACE = 26;
const FOLDS = lakeFolds();
interface Run {
  lake: Lake;
  noise: () => number;
  loads: number[];
  signs: ({ size: number; memory: number } | null)[];
}
/** A lake that has already lived through some quiet years under a rising load. */
function begin(seed: number): Run {
  const run: Run = { lake: { x: 0.05, t: 0, record: [] }, noise: makeLakeNoise(seed), loads: [], signs: [] };
  for (let i = 0; i < 260; i++) grow(run, 0.05 + (0.1 * i) / 260);
  return run;
}
function grow(run: Run, load: number) {
  stepLake(run.lake, load, run.noise);
  run.loads.push(load);
  run.signs.push(wobble(run.lake.record));
}
/** Nutrients run into a clear lake. It copes, until it does not. */
export function LakeDemo() {
  const [load, setLoad] = useState(0.15);
  const [creep, setCreep] = useState(true);
  const [running, setRunning] = useRunning();
  const [seed, setSeed] = useState(2);
  const run = useRef<Run | null>(null);
  run.current ??= begin(seed);
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const owed = useRef(0);
  const now = useRef(load);
  useSimLoop((dt) => {
    owed.current += dt * PACE;
    const n = Math.floor(owed.current);
    if (!n) return;
    owed.current -= n;
    for (let i = 0; i < n; i++) {
      if (creep) now.current = Math.min(MOST, now.current + 0.00022);
      grow(run.current!, now.current);
    }
    if (creep) setLoad(now.current);
    tick((v) => v + 1);
  }, running, box);
  const restart = (s: number) => {
    run.current = begin(s);
    setSeed(s);
    setLoad(0.15);
    now.current = 0.15;
    setCreep(true);
    setRunning(true);
  };
  const { lake, signs } = run.current;
  const from = Math.max(0, lake.record.length - SPAN);
  const seen = lake.record.slice(from);
  const murky = lake.x > 0.9;
  const rests = useMemo(() => lakeRests(load), [load]);
  const sign = signs[signs.length - 1];
  const first = signs.find((s) => s !== null);
  const branch = useMemo(() => Array.from({ length: 121 }, (_, i) => (MOST * i) / 120).flatMap((a) => lakeRests(a).map((x) => [a, x] as [number, number])), []);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Nutrients in the water over time"
          height={(w) => clamp(w * 0.34, 210, 270)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [from, from + SPAN], y: [0, 2.6], yTicks: [0, 1, 2], xName: 'time →', yName: 'nutrients in the water', left: 26, bottom: 24 });
            c.inside(() => {
              ctx.fillStyle = 'rgba(163, 230, 53, 0.07)';
              ctx.fillRect(c.left, c.Y(2.6), c.right - c.left, c.Y(0.9) - c.Y(2.6));
            });
            c.curve(seen.map((v, i) => [from + i, v]), murky ? INK.limit : INK.one, 2);
          }}
        />
        <Pair>
          <Panel title="Where the lake can rest at each load">
            <Stage
              label="Resting states of the lake for each load of nutrients"
              height={() => 220}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, MOST], y: [0, 2.6], xTicks: [0, 0.1, 0.2, 0.3], yTicks: [0, 1, 2], xName: 'nutrients flowing in', yName: 'in the water', left: 26 });
                for (const [a, x] of branch) {
                  const middle = lakeRests(a).length === 3 && Math.abs(x - lakeRests(a)[1]) < 1e-6;
                  c.dot(a, x, middle ? INK.dim : INK.calm, middle ? 1 : 1.9);
                }
                c.upright(load, INK.axis);
                c.dot(load, lake.x, murky ? INK.limit : INK.one, 6);
              }}
            />
          </Panel>
          <Panel title="Two warning signs">
            <Stage
              label="Size of the wobble, and how alike neighbouring moments are"
              height={() => 220}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [from, from + SPAN], y: [0, 1], yTicks: [0, 0.5, 1], xName: 'time →', yName: 'from 0 to 1', left: 32 });
                const pts = signs.slice(from).map((s, i) => [from + i, s] as const).filter((p) => p[1] !== null);
                c.curve(pts.map(([t, s]) => [t, s!.memory]), INK.crowd, 2.2);
                c.curve(pts.map(([t, s]) => [t, Math.min(1, s!.size / 0.12)]), INK.two, 2, [5, 4]);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the lake, clear</Key>
          <Key colour={INK.limit}>the lake, murky</Key>
          <Key colour={INK.calm} dot>resting states</Key>
          <Key colour={INK.crowd}>memory: how alike two neighbouring moments are</Key>
          <Key colour={INK.two} dashed>size of the wobble</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => restart(seed + 1)}>Another lake</ActionButton>
          <ActionButton onClick={() => setCreep(!creep)}>{creep ? 'Hold the load' : 'Let the load creep up'}</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Nutrients flowing in" value={load} min={0} max={MOST} step={0.001} displayValue={fmt(load, 3)} onValueChange={(v) => { setLoad(v); now.current = v; setCreep(false); }} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={sign ? fmt(sign.memory, 2) : '—'} label={`memory now (${first ? fmt(first.memory, 2) : '—'} at the start)`} />
          <DemoStat value={sign ? fmt(sign.size, 3) : '—'} label={`wobble now (${first ? fmt(first.size, 3) : '—'} at the start)`} />
        </div>
        <Callout>
          {murky
            ? load > FOLDS.recover
              ? `The lake has turned murky, and cutting the load a little does not help. It clears again only below ${fmt(FOLDS.recover, 3)}, although it stayed clear up to about ${fmt(FOLDS.tip, 3)} on the way up. Try it.`
              : 'With this little coming in, the murky state no longer exists. The lake will clear, but it takes its time.'
            : rests.length === 3
              ? `Clear, but there is now a murky state as well, and only the wobble keeps showing how close the edge is. The edge itself is at ${fmt(FOLDS.tip, 3)}; random weather can push the lake over a little before.`
              : load < FOLDS.recover
                ? 'Clear, and there is no other state it could be in.'
                : 'There is no clear state at this load any more. The lake is on its way.'}
        </Callout>
        <DemoNote>A model by Stephen Carpenter, Donald Ludwig and William Brock (1999), with some random weather added. The warnings are real but not reliable: they are noisy, they need a long record, and some tipping points come with none. Run a few lakes and judge for yourself.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
