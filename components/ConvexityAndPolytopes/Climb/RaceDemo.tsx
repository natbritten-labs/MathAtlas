'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { climb, randomProgram, RULES } from '@/lib/polytopes/climb';
import { dot, random } from '@/lib/polytopes/vec';
import { Callout, chart, fmt, HUES, INK, Key, LabeledSlider, Legend, line, label, Pair, Panel, PlayButtons, plural, SMALL, Stage, useSimLoop } from '../shared/kit';

const run = (d: number, m: number, seed: number) => {
  const rnd = random(seed * 7919 + d * 101 + m);
  const p = randomProgram(d, m, rnd);
  return RULES.map((r) => {
    const c = climb(p, Array.from({ length: d }, (_, i) => i), r.id, rnd, 2000);
    const top = dot(p.goal, c.path[c.path.length - 1]);
    return c.path.map((x, i): [number, number] => [i, (100 * dot(p.goal, x)) / top]);
  });
};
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
    for (let s = 1; s <= 20; s++) steps = run(d, m, s).map((p, i) => steps[i] + p.length - 1);
    return { key, races: 20, steps };
  }, [d, m, key]);
  const t = tally?.key === key ? tally : first;
  const more = (n: number) => {
    let { races, steps } = t;
    for (let i = 0; i < n; i++) {
      races++;
      steps = run(d, m, races).map((p, j) => steps[j] + p.length - 1);
    }
    setSeed(races);
    setTally({ key, races, steps });
  };
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.5) return;
    clock.current = 0;
    more(1);
    if (t.races >= 1000) setRunning(false);
  }, running, box);
  const mean = t.steps.map((s) => s / t.races);
  const longest = Math.max(...now.map((p) => p.length - 1), 6);
  const best = mean.indexOf(Math.min(...mean));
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
                now.forEach((p, i) => {
                  c.curve(p, HUES[i], 2.2);
                  p.forEach(([a, b]) => c.dot(a, b, HUES[i], 2.6));
                });
                now.forEach((p, i) => c.dot(p.length - 1, 100, HUES[i], 5.5));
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
        <LabeledSlider label="Dimensions (unknown numbers)" value={d} min={2} max={14} onValueChange={setD} />
        <LabeledSlider label="Extra walls" value={m} min={4} max={100} step={4} onValueChange={setM} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => more(1)}>One race</ActionButton>
          <ActionButton onClick={() => more(100)}>100 races</ActionButton>
        </PlayButtons>
        <Legend>{RULES.map((r, i) => <Key key={r.id} colour={HUES[i]}>{r.name}</Key>)}</Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={d + m} label={`walls round a solid in ${plural(d, 'dimension')}`} />
          <DemoStat value={fmt(mean[0], 1)} label="steps by Dantzig’s rule, on average" />
        </div>
        <Callout>
          {`“${RULES[best].name}” needs the fewest steps so far, ${fmt(mean[best], 1)} on average. Fewer steps need not mean less time: trying every edge to its end costs more work at each corner. On random solids like these all five are quick, and nobody meets a bent cube by accident.`}
        </Callout>
        <DemoNote>Each solid is the part of space where all coordinates are at least 0, cut off by walls at random slants. The walk starts at the origin. The averages start with 20 races.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
