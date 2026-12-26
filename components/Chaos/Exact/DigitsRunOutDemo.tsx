'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { binaryDigits, doublingOrbit, exactCycle, parseStart, type Exact } from '@/lib/chaos/exact';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Stage, TextField } from '../shared/kit';

const STEPS = 80;
const EXAMPLES = ['0.1', '1/3', '0.3141592653589793', '5/64', '1/97'];
const FIRST = parseStart('0.1') as Exact;
/** x → 2x and drop the whole part: exact fractions beside the numbers a computer keeps. */
export function DigitsRunOutDemo() {
  const [text, setText] = useState('0.1');
  const [step, setStep] = useState(54);
  const parsed = useMemo(() => parseStart(text), [text]);
  const problem = typeof parsed === 'string' ? parsed : null;
  const x = typeof parsed === 'string' ? FIRST : parsed;
  const rows = useMemo(() => doublingOrbit(x, STEPS), [x]);
  const bits = useMemo(() => binaryDigits(x, STEPS + 24), [x]);
  const cycle = useMemo(() => exactCycle(x), [x]);
  const gone = rows.findIndex((r) => Math.min(Math.abs(r.exact - r.float), 1 - Math.abs(r.exact - r.float)) > 0.01);
  const dead = rows.findIndex((r) => r.float === 0);
  const row = rows[step];
  return (
    <DemoFrame>
      <Stage
        label="The exact path and the computer's path, step by step"
        height={(w) => clamp(w * 0.45, 260, 340)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, STEPS], y: [0, 1], xTicks: [0, 20, 40, 60, 80], yTicks: [0, 0.5, 1], xName: 'step', yName: 'the number', left: 34 });
          c.upright(step, INK.axis);
          c.curve(rows.map((r, i) => [i, r.exact]), INK.one, 1.6);
          c.curve(rows.map((r, i) => [i, r.float]), INK.two, 1.6, [4, 3]);
          rows.forEach((r, i) => {
            c.dot(i, r.exact, INK.one, 3);
            c.dot(i, r.float, INK.two, 1.8);
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>exact, with whole-number fractions</Key>
          <Key colour={INK.two} dashed>what the computer gets</Key>
        </Legend>
        <TextField label="Start: a decimal or a fraction between 0 and 1" value={text} onChange={setText} problem={problem} max={26} />
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <ActionButton key={e} onClick={() => setText(e)}>{e}</ActionButton>
          ))}
        </div>
        <LabeledSlider label="Step" value={step} min={0} max={STEPS} step={1} onValueChange={setStep} />
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">The start in binary. Each step moves the point one place to the right.</p>
          <p className="break-all font-mono text-xs leading-relaxed">
            {bits.map((b, i) => (
              <span key={i} className={i < step ? 'opacity-25' : i < step + 8 ? 'font-bold text-module' : ''}>{i === step ? '.' : ''}{b}</span>
            ))}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(row.exact, 6)} label={`exact, step ${step}`} />
          <DemoStat value={fmt(row.float, 6)} label={`computer, step ${step}`} alarming={gone >= 0 && step >= gone} />
        </div>
        <Callout>
          {problem
            ? 'Type a start that can be read. Until then the picture shows 0.1.'
            : dead >= 0 && rows[dead].exact > 0
              ? `The computer’s number is 0 from step ${dead} on. It holds about 53 binary digits, each step uses one up, and then there is nothing left. The true path goes on${cycle ? `, and repeats every ${cycle.period} ${cycle.period === 1 ? 'step' : 'steps'}` : ' for ever'}.`
              : dead >= 0
                ? 'This start is a sum of halves, quarters, eighths and so on, so its digits end. The exact path arrives at 0 too, and the computer makes no mistake.'
                : 'The computer has not run out of digits yet.'}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
