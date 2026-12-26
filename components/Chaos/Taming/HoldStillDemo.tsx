'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { henonCloud } from '@/lib/chaos/stretch';
import { DIAL, HOLDABLE, holdStep, nudgeFor, planHold } from '@/lib/chaos/taming';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const SHOWN = 240;
type Word = (typeof HOLDABLE)[number]['word'];
interface Run { x: number; y: number; xs: number[]; nudges: number[]; on: boolean[]; steps: number; since: number }
const fresh = (): Run => ({ x: 0.1, y: 0.1, xs: [], nudges: [], on: [], steps: 0, since: 0 });
/** Ott, Grebogi and Yorke: wait until the orbit comes by, then keep it there with nudges of the dial. */
export function HoldStillDemo() {
  const [word, setWord] = useState<Word>('01');
  const [limit, setLimit] = useState(0.1);
  const [on, setOn] = useState(true);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const plan = useMemo(() => planHold(word)!, [word]);
  const cloud = useMemo(() => henonCloud(DIAL, 5000), []);
  const box = useRef<HTMLDivElement>(null);
  const run = useRef<Run | null>(null);
  const advance = (r: Run, held: boolean) => {
    const nudge = held ? nudgeFor(plan, r.x, r.y, limit) : 0;
    [r.x, r.y] = holdStep(r.x, r.y, nudge);
    if (!(Math.abs(r.x) < 3)) [r.x, r.y] = [0.1, 0.1];
    r.xs.push(r.x);
    r.nudges.push(nudge);
    r.on.push(held);
    r.steps++;
    r.since++;
    if (r.xs.length > SHOWN) for (const l of [r.xs, r.nudges, r.on]) l.shift();
  };
  if (!run.current) {
    run.current = fresh();
    // Some free running to compare with, then control.
    for (let i = 0; i < 90; i++) advance(run.current, false);
    run.current.since = 0;
    for (let i = 0; i < 60; i++) advance(run.current, true);
  }
  const owed = useRef(0);
  useSimLoop((dt) => {
    owed.current += dt * 22;
    const n = Math.min(3, Math.floor(owed.current));
    if (!n) return;
    owed.current = Math.min(1, owed.current - n);
    for (let i = 0; i < n; i++) advance(run.current!, on);
    tick((v) => v + 1);
  }, running, box);
  const r = run.current;
  const near = (x: number) => plan.points.some((p) => Math.abs(p[0] - x) < 0.02);
  const caught = on && r.xs.length >= 24 && r.xs.slice(-24).every(near);
  const recent = r.nudges.slice(-24).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const chosen = HOLDABLE.find((h) => h.word === word)!;
  const push = () => {
    r.x += 0.15 * (r.x > 0 ? -1 : 1);
    setRunning(true);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Values of Hénon's map over time, free and then held"
          height={(w) => clamp(w * 0.32, 180, 250)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, SHOWN], y: [-1.5, 1.5], yTicks: [-1, 0, 1], xName: 'time →', yName: 'x', left: 28, bottom: 24 });
            const off = SHOWN - r.xs.length;
            for (const p of plan.points) c.level(p[0], 'rgba(45,212,191,0.35)', [], 1);
            r.xs.forEach((x, i) => c.dot(i + off, x, r.on[i] && near(x) ? INK.calm : INK.one, 2.2));
          }}
        />
        <Pair>
          <Panel title="The map, and the orbit to hold">
            <Stage
              label="Attractor with the target orbit and the present point"
              height={(w) => clamp(w * 0.62, 210, 280)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-1.5, 1.5], y: [-0.45, 0.45], xTicks: [-1, 0, 1], yTicks: [-0.4, 0, 0.4], xName: 'x', yName: 'y' });
                if (cloud) c.dust(cloud, 'rgba(56,189,248,0.4)', 1.1);
                for (const p of plan.points) c.dot(...p, INK.calm, 6);
                c.dot(r.x, r.y, INK.one, 4.5);
              }}
            />
          </Panel>
          <Panel title="Turns of the dial">
            <Stage
              label="Nudges given to the dial over time"
              height={(w) => clamp(w * 0.62, 210, 280)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, SHOWN], y: [-0.22, 0.22], yTicks: [-0.2, -0.1, 0, 0.1, 0.2], yText: (v) => fmt(v, 1), xName: 'time →', yName: 'nudge (the dial stands at 1.4)', left: 36, bottom: 24 });
                c.level(limit, INK.limit);
                c.level(-limit, INK.limit);
                const off = SHOWN - r.nudges.length;
                c.curve(r.nudges.map((v, i) => [i + off, v]), INK.two, 1.4);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one} dot>free</Key>
          <Key colour={INK.calm} dot>on the chosen orbit</Key>
          <Key colour={INK.two}>nudges</Key>
          <Key colour={INK.limit} dashed>largest nudge allowed</Key>
        </Legend>
        <OptionGroup aria-label="Orbit to hold" options={HOLDABLE.map((h) => ({ value: h.word, label: h.name }))} value={word} onValueChange={(v) => { setWord(v); r.since = 0; }} />
        <LabeledSlider label="Largest nudge" value={limit} min={0.04} max={0.2} step={0.01} displayValue={fmt(limit)} onValueChange={setLimit} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ToggleButton pressed={on} onPressedChange={(v) => { setOn(v); r.since = 0; }}>Control</ToggleButton>
          <ActionButton onClick={push}>Knock it off</ActionButton>
          <ActionButton onClick={() => { for (let i = 0; i < 1000; i++) advance(r, on); tick((v) => v + 1); }}>Skip 1,000 steps</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={caught ? 'held' : on ? 'waiting' : 'free'} label={chosen.name.toLowerCase()} />
          <DemoStat value={recent < 5e-4 ? 'below 0.0005' : fmt(recent, 4)} label="largest nudge in the last 24 steps" />
        </div>
        <Callout>
          {!on
            ? 'Without control the orbit goes everywhere. It passes the teal points now and then, and leaves them at once, because they are unstable.'
            : caught
              ? 'The orbit is held, and it takes next to nothing. The more exactly it sits on the teal points, the smaller the nudges become. You are balancing a pencil on its point, not pushing a stone uphill.'
              : 'Nothing is done until the orbit comes close enough for a small nudge to be sufficient. Chaos sees to that by itself, since it visits every part of its shape. A smaller limit usually means a longer wait.'}
        </Callout>
        <DemoNote>Edward Ott, Celso Grebogi and James Yorke, 1990. Nudges turn the dial a of x → 1 − a x² + y, y → 0.3 x.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
