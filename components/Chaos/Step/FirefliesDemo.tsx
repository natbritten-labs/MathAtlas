'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { agreement, newSwarm, stepSwarm, type Swarm } from '@/lib/chaos/together';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const [W, H] = [24, 14];
const SPAN = 24;
const DT = 1 / 60;
interface Field { swarm: Swarm; flashes: number[]; agree: number[]; bin: number; steps: number }
const fresh = (spread: number, seed: number): Field => ({ swarm: newSwarm(W, H, spread, makeRng(seed)), flashes: [], agree: [], bin: 0, steps: 0 });
function advance(f: Field, pull: number, sight: number) {
  f.bin += stepSwarm(f.swarm, DT, pull, sight);
  if (++f.steps % 6) return;
  f.flashes.push(f.bin / (W * H));
  f.agree.push(agreement(f.swarm.phase));
  f.bin = 0;
  if (f.flashes.length > SPAN * 10) {
    f.flashes.shift();
    f.agree.shift();
  }
}
/** Fireflies that hurry a little whenever they see a flash. Nobody leads, and yet they agree. */
export function FirefliesDemo() {
  const [pull, setPull] = useState(0.12);
  const [sight, setSight] = useState(3);
  const [spread, setSpread] = useState(0.02);
  const [seed, setSeed] = useState(2);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<Field | null>(null);
  if (!field.current) {
    field.current = fresh(spread, seed);
    for (let i = 0; i < 300; i++) advance(field.current, pull, sight);
  }
  const spots = useMemo(() => {
    const { uniform } = makeRng(8);
    return Array.from({ length: W * H }, (_, i) => [((i % W) + 0.5 + 0.7 * (uniform() - 0.5)) / W, (Math.floor(i / W) + 0.5 + 0.7 * (uniform() - 0.5)) / H] as const);
  }, []);
  const owed = useRef(0);
  useSimLoop((dt) => {
    owed.current += dt / DT;
    const n = Math.min(6, Math.floor(owed.current));
    owed.current = Math.min(2, owed.current - n);
    for (let i = 0; i < n; i++) advance(field.current!, pull, sight);
    if (n) tick((v) => v + 1);
  }, running, box);
  const f = field.current;
  const startle = (x: number, y: number) => {
    const { phase } = f.swarm;
    const rng = makeRng(f.steps + 1);
    spots.forEach(([a, b], i) => {
      if (Math.hypot((a - x) * W, (b - y) * H) < 4) phase[i] = rng.uniform();
    });
    tick((v) => v + 1);
  };
  const reset = (s = spread, k = seed + 1) => {
    setSeed(k);
    field.current = fresh(s, k);
    for (let i = 0; i < 60; i++) advance(field.current, pull, sight);
    tick((v) => v + 1);
  };
  const now = f.agree.length ? f.agree.slice(-12).reduce((s, v) => s + v, 0) / Math.min(12, f.agree.length) : 0;
  const mean = f.swarm.pace.reduce((s, v) => s + v, 0) / (W * H);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A meadow of fireflies. Tap to startle those near your finger."
          height={(w) => clamp(w * 0.5, 230, 420)}
          pointer={{ start: (x, y, w, h) => { startle(x / w, y / h); return {}; }, move: () => undefined }}
          draw={(ctx, w, h) => {
            const s = Math.min(w / W, h / H);
            spots.forEach(([x, y], i) => {
              const lit = Math.exp(-f.swarm.since[i] / 0.16);
              ctx.fillStyle = `rgba(148,163,184,${0.35 * (1 - lit)})`;
              ctx.fillRect(x * w - 1, y * h - 1, 2, 2);
              if (lit < 0.02) return;
              ctx.fillStyle = `rgba(253,224,71,${0.22 * lit})`;
              ctx.beginPath();
              ctx.arc(x * w, y * h, s * 0.55, 0, 2 * Math.PI);
              ctx.fill();
              ctx.fillStyle = `rgba(254,249,195,${lit})`;
              ctx.beginPath();
              ctx.arc(x * w, y * h, Math.max(2, s * 0.16), 0, 2 * Math.PI);
              ctx.fill();
            });
          }}
        />
        <Panel title="The past 24 seconds">
          <Stage
            label="Share of fireflies flashing, and agreement, over time"
            height={(w) => clamp(w * 0.26, 160, 210)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-SPAN, 0], y: [0, 1.05], xTicks: [-20, -10, 0], xText: (v) => String(v).replace('-', '−'), yTicks: [0, 0.5, 1], xName: 'seconds', left: 30, top: 10 });
              const at = (i: number) => (i - f.flashes.length) / 10;
              f.flashes.forEach((v, i) => c.bar(at(i), at(i + 1), v, INK.two));
              c.curve(f.agree.map((v, i) => [at(i + 1), v]), INK.calm, 2.2);
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.two}>share that flashes, each tenth of a second</Key>
          <Key colour={INK.calm}>agreement: 1 is perfect</Key>
        </Legend>
        <LabeledSlider label="How much a flash hurries the others" value={pull} min={0} max={0.4} step={0.02} displayValue={pull ? fmt(pull) : 'not at all'} onValueChange={setPull} />
        <LabeledSlider label="How far they see" value={sight} min={1} max={10} step={0.5} displayValue={`${fmt(sight, 1)} steps`} onValueChange={setSight} />
        <LabeledSlider label="How much their own paces differ" value={spread} min={0} max={0.2} step={0.01} displayValue={`${fmt(100 * spread, 0)}%`} onValueChange={(v) => { setSpread(v); reset(v, seed); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => reset()}>Scatter them</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(now)} label="agreement, last second or so" />
          <DemoStat value={`${fmt(mean, 2)} a second`} label="flashes of one left alone" />
        </div>
        <Callout>
          {pull === 0
            ? 'They do not care about each other, and there is no common beat.'
            : now > 0.95
              ? 'The whole meadow flashes as one. Nobody gave the beat, and no firefly knows about more than those it can see. Tap the meadow to startle some of them, and see it heal.'
              : now > 0.5
                ? spread > 0.06
                  ? 'Many flash together, but their own paces differ so much that some keep falling out.'
                  : 'Groups have formed, and the larger ones are taking over the others.'
                : `Still scattered. Wait a little, let them see farther${spread > 0.06 ? ', make their paces more alike' : ''} or let each flash count for more.`}
        </Callout>
        <DemoNote>After a model of Renato Mirollo and Steven Strogatz (1990), who proved that identical fireflies which all see each other fall into step from almost every start. Here they see only their neighbours and differ a little.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
