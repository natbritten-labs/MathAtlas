'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { climb, randomProgram, RULES } from '@/lib/polytopes/climb';
import { dot, random } from '@/lib/polytopes/vec';
import { Callout, chart, fmt, HUES, INK, Key, LabeledSlider, Legend, line, label, Pair, Panel, PlayButtons, plural, SMALL, Stage, useGlide, useSimLoop, useSlices } from '../shared/kit';

const run = (d: number, m: number, seed: number) => {
  const rnd = random(seed * 7919 + d * 101 + m);
  const p = randomProgram(d, m, rnd);
  return RULES.map((r) => {
    const c = climb(p, Array.from({ length: d }, (_, i) => i), r.id, rnd, 2000);
    const top = dot(p.goal, c.path[c.path.length - 1]);
    return c.path.map((x, i): [number, number] => [i, (100 * dot(p.goal, x)) / top]);
  });
};
/** Races run before the reader starts any. */
const HEATS = 10;
/** Five rules climb the same random solid in many dimensions, again and again. */
export function RaceDemo() {
  const [d, setD] = useState(8);
  const [m, setM] = useState(40);
  const [seed, setSeed] = useState(1);
  const [tally, setTally] = useState<{ key: string; races: number; steps: number[] } | null>(null);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const key = `${d}/${m}`;
  const now = useMemo(() => run(d, m, seed), [d, m, seed]);
  const first = useMemo(() => {
    let steps = RULES.map(() => 0);
    for (let s = 1; s <= HEATS; s++) steps = run(d, m, s).map((p, i) => steps[i] + p.length - 1);
    return { key, races: HEATS, steps };
  }, [d, m, key]);
  const t = tally?.key === key ? tally : first;
  const slices = useSlices();
  const more = (n: number) => {
    let { races, steps } = t;
    const last = races + n;
    slices(() => {
      races++;
      steps = run(d, m, races).map((p, j) => steps[j] + p.length - 1);
      return races >= last;
    }, (ready) => {
      setTally({ key, races, steps });
      if (ready) setSeed(races);
    });
  };
  // Races still to be run belong to the old solids.
  const change = (set: (v: number) => void) => (v: number) => {
    slices(() => true, () => undefined);
    set(v);
  };
  const race = useGlide(1, 0.9);
  const once = () => {
    more(1);
    race.set(0);
    race.go(1);
  };
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 1.1) return;
    clock.current = 0;
    once();
    if (t.races >= 1000) setRunning(false);
  }, running, box);
  const mean = t.steps.map((s) => s / t.races);
  const longest = Math.max(...now.map((p) => p.length - 1), 6);
  const least = Math.min(...mean);
  const best = RULES.filter((_, i) => fmt(mean[i], 1) === fmt(least, 1)).map((r) => `“${r.name}”`);
  const wide = Math.max(8, Math.ceil(Math.max(...mean) / 4) * 4 + 2);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="This race: height gained, step by step" tone={INK.answer}>
            <Stage
              label="How much of the way to the top each rule has climbed after each step"
              height={(w) => Math.min(400, Math.max(270, w * 0.78))}
              draw={(ctx, w, h) => {
                const every = Math.max(1, Math.ceil(longest / 8));
                const c = chart(ctx, w, h, { x: [0, longest + 0.3], y: [0, 105], xTicks: Array.from({ length: Math.floor(longest / every) + 1 }, (_, i) => i * every), yTicks: [0, 25, 50, 75, 100], yText: (v) => `${v}%`, yName: 'height, as a share of the top', xName: 'steps' });
                // All five step at the same pace, so the first to reach the top has won.
                const at = race.now * (longest + 0.01);
                now.forEach((p, i) => {
                  const k = Math.min(p.length - 1, Math.floor(at));
                  const next = p[Math.min(p.length - 1, k + 1)];
                  const head: [number, number] = [p[k][0] + (next[0] - p[k][0]) * (at - k), p[k][1] + (next[1] - p[k][1]) * (at - k)];
                  const sofar = [...p.slice(0, k + 1), ...(k < p.length - 1 ? [head] : [])];
                  c.curve(sofar, HUES[i], 2.2);
                  p.slice(0, k + 1).forEach(([a, b]) => c.dot(a, b, HUES[i], 2.6));
                  c.dot(...sofar[sofar.length - 1], HUES[i], 5.5);
                });
              }}
            />
          </Panel>
          <Panel title={`Average over ${plural(t.races, 'race')}`} tone={INK.law}>
            <Stage
              label="Average number of steps of each rule"
              height={(w) => Math.min(400, Math.max(230, w * 0.62))}
              draw={(ctx, w, h) => {
                const [left, right] = [12, w - 40];
                const row = (h - 40) / RULES.length;
                RULES.forEach((r, i) => {
                  const y = 34 + i * row;
                  label(ctx, r.name, left, y + 4, HUES[i], 'left', SMALL);
                  line(ctx, left, y + 20, left + ((right - left) * mean[i]) / wide, y + 20, HUES[i], 11);
                  label(ctx, fmt(mean[i], 1), left + ((right - left) * mean[i]) / wide + 8, y + 20, INK.text, 'left', SMALL);
                });
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <LabeledSlider label="Dimensions (unknown numbers)" value={d} min={2} max={14} onValueChange={change(setD)} />
        <LabeledSlider label="Extra walls" value={m} min={4} max={100} step={4} onValueChange={change(setM)} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={once}>One race</ActionButton>
          <ActionButton onClick={() => more(100)}>100 races</ActionButton>
        </PlayButtons>
        <Legend>{RULES.map((r, i) => <Key key={r.id} colour={HUES[i]}>{r.name}</Key>)}</Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={d + m} label={`walls round a solid in ${plural(d, 'dimension')}`} />
          <DemoStat value={fmt(mean[0], 1)} label="steps by Dantzig’s rule, on average" />
        </div>
        <Callout>
          {`${best.length > 1 ? `${best.slice(0, -1).join(', ')} and ${best[best.length - 1]} need` : `${best[0]} needs`} the fewest steps so far, ${fmt(least, 1)} on average. Fewer steps need not mean less time: trying every edge to its end costs more work at each corner. On random solids like these all five are quick, and nobody meets a bent cube by accident.`}
        </Callout>
        <DemoNote>Each solid is the part of space where all coordinates are at least 0, cut off by walls at random slants. The walk starts at the origin. The averages start with {HEATS} races.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
