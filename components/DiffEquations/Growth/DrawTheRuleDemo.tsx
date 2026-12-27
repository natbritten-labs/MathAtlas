'use client';

import { useMemo, useState } from 'react';
import { CurvePad, sample } from '@/components/PartialDifferentialEquations/shared/CurvePad';
import { between, stillPoints } from '@/lib/diff-equations/one';
import { ActionButton, arrow, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, Panel, restMark, Row, Stage, Stats, type Points } from '../shared/kit';

const [TOP, TIME, N] = [10, 12, 161];
const RULES = [
  { name: 'Growth with a limit', f: (y: number) => 0.9 * y * (1 - y / 8) },
  { name: 'Too few to survive', f: (y: number) => 0.11 * y * (y - 3) * (1 - y / 8) * 1.4 },
  { name: 'Three homes', f: (y: number) => 1.5 * Math.sin((Math.PI * y) / 2 - 0.6) },
  { name: 'Coffee cooling', f: (y: number) => -0.5 * (y - 2) },
];
const word = { stable: 'draws in', unstable: 'sends away', 'half-stable': 'draws in from one side only' };
/** The reader draws the rule y′ = f(y) itself; the solutions follow. */
export function DrawTheRuleDemo() {
  const [rule, setRule] = useState(() => sample((x) => RULES[1].f(x * TOP), N));
  const [y0, setY0] = useState(3.6);
  const still = useMemo(() => stillPoints(rule, 0, TOP), [rule]);
  const run = useMemo(() => {
    const f = (y: number) => between(rule, 0, TOP, y);
    return (from: number): Points => {
      const pts: [number, number][] = [[0, from]];
      let y = from;
      const h = 0.02;
      for (let i = 1; i <= TIME / h; i++) {
        const k = f(y);
        const m = f(y + (h / 2) * k);
        y += h * f(y + (h / 2) * m);
        if (i % 3 === 0) pts.push([i * h, y]);
        // The rule is only drawn from 0 to 10.
        if (y < 0 || y > TOP) return [...pts, [i * h, clamp(y, 0, TOP)]];
      }
      return pts;
    };
  }, [rule]);
  const many = useMemo(() => Array.from({ length: 25 }, (_, i) => run((i * TOP) / 24)), [run]);
  const mine = useMemo(() => run(y0), [run, y0]);
  const end = mine.at(-1)!;
  const left = end[0] < TIME - 0.05;
  const speed = between(rule, 0, TOP, y0);
  const goal = speed > 0 ? still.find((s) => s.y > y0) : [...still].reverse().find((s) => s.y < y0);
  const at = still.find((s) => Math.abs(s.y - y0) < 0.02);
  return (
    <DemoFrame>
      <CurvePad
        label="The rule: rate of change for each amount y. Draw it."
        values={rule}
        onChange={setRule}
        axes={{ x: [0, TOP], y: [-2.2, 2.2], xTicks: [0, 2, 4, 6, 8, 10], yTicks: [-2, -1, 0, 1, 2], xName: 'amount y', yName: 'draw the rate of change y′ for each y', bottom: 38, left: 30 }}
        height={(w) => clamp(w * 0.4, 230, 290)}
        extra={(c, ctx) => {
          c.level(0, INK.wall, [], 1.6);
          for (let i = 4; i < N; i += 8) {
            const v = rule[i];
            const y = (i / (N - 1)) * TOP;
            if (Math.abs(v) > 0.03) arrow(ctx, c.X(y), c.Y(0), c.X(y) + Math.sign(v) * (5 + 9 * Math.min(1, Math.abs(v))), c.Y(0), v > 0 ? INK.good : INK.warn, 2, 6);
          }
          for (const s of still) restMark(ctx, c.X(s.y), c.Y(0), s.kind === 'stable' ? 'sink' : s.kind === 'unstable' ? 'source' : 'degenerate', 6);
          c.upright(y0, INK.path);
        }}
      />
        <Panel title="What the rule does through time">
          <Stage
            label="Solutions from many starts under your rule"
            height={(w) => clamp(w * 0.45, 250, 330)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, TIME], y: [0, TOP], xTicks: [0, 3, 6, 9, 12], yTicks: [0, 2, 4, 6, 8, 10], xName: 'time', yName: 'amount y', left: 30, bottom: 36 });
              for (const s of still) c.level(s.y, s.kind === 'stable' ? INK.good : s.kind === 'unstable' ? INK.warn : INK.exact, [5, 5]);
              for (const p of many) c.curve(p, 'rgba(192, 132, 252, 0.5)', 1.3);
              c.curve(mine, INK.path, 3);
              c.dot(0, y0, INK.start, 5.5);
            }}
          />
        </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>your rule</Key>
          <Key colour={INK.path}>your solution</Key>
          <Key colour={INK.other}>other starts</Key>
          <Key colour={INK.good} dot>draws neighbours in</Key>
          <Key colour={INK.warn} dot>sends them away</Key>
        </Legend>
        <Row>{RULES.map((r) => <ActionButton key={r.name} onClick={() => setRule(sample((x) => clamp(r.f(x * TOP), -2.2, 2.2), N))}>{r.name}</ActionButton>)}</Row>
        <LabeledSlider label="Start your solution at" value={y0} min={0} max={TOP} step={0.05} displayValue={fmt(y0, 2)} onValueChange={setY0} />
        <Stats>
          {still.length <= 4 && still.map((s) => <DemoStat key={s.y} value={`y = ${fmt(s.y, 2)}`} label={word[s.kind]} />)}
          {(still.length > 4 || still.length === 0) && <DemoStat value={String(still.length)} label="points of rest" />}
        </Stats>
        <Callout>
          {at
            ? `At y = ${fmt(at.y, 2)} your rule is zero, so a solution that starts there never moves. This one ${word[at.kind]}.`
            : left
              ? `The solution from ${fmt(y0, 2)} ${end[1] > TOP / 2 ? 'climbs past 10' : 'falls below 0'}, where you have drawn no rule. ${end[1] > TOP / 2 ? 'To hold it, let your curve cross zero downwards above it.' : 'To hold it, let your curve cross zero downwards below it.'}`
              : goal
                ? `At ${fmt(y0, 2)} the rule is ${speed > 0 ? 'positive, so y rises' : 'negative, so y falls'}. It can never jump over a zero of the rule, so it is caught on the way to ${fmt(goal.y, 2)}. ${still.length > 1 ? 'Every solution is trapped between two neighbouring zeros.' : ''}`
                : `At ${fmt(y0, 2)} the rule is ${speed > 0 ? 'positive, and' : speed < 0 ? 'negative, and' : 'zero.'} ${speed ? `no zero lies ahead. The solution goes on ${speed > 0 ? 'rising' : 'falling'} as long as the rule says so.` : ''}`}
        </Callout>
        <DemoNote>Between the points of your drawing the rule is a straight line. With one unknown and a rule that does not depend on time, a solution can only rise, fall or rest. It can never swing back and forth.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
