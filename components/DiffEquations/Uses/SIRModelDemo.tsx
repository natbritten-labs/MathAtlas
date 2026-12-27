'use client';

import { useMemo, useState } from 'react';
import { epidemic, finalSize, herd } from '@/lib/diff-equations/flows';
import { CurvePad, sample } from '@/components/PartialDifferentialEquations/shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Row, Stage, Stats, ToggleButton, type Points } from '../shared/kit';

const DAYS = 360;
const N = 181;
const PLANS: { name: string; f: (day: number) => number }[] = [
  { name: 'Nothing', f: () => 1 },
  { name: 'Hard, but short', f: (d) => (d > 30 && d < 90 ? 0.2 : 1) },
  { name: 'Hold it just at the limit', f: (d) => (d > 38 ? 0.55 : 1) },
  { name: 'Brake late', f: (d) => (d > 62 && d < 130 ? 0.3 : 1) },
];
const DISEASES = [
  { name: 'Mild spreader', R0: 1.5, sick: 5 },
  { name: 'Middling', R0: 2.5, sick: 8 },
  { name: 'Like measles', R0: 15, sick: 8 },
];
/** An epidemic held back by a curve the reader draws, and the share that is spared in the end. */
export function SIRModelDemo() {
  const [R0, setR0] = useState(2.5);
  const [sick, setSick] = useState(8);
  const [immune, setImmune] = useState(0);
  const [bed, setBed] = useState(10);
  const [plan, setPlan] = useState(() => sample((x) => PLANS[1].f(x * DAYS), N));
  const [compare, setCompare] = useState(true);
  const level = useMemo(() => (d: number) => {
    const s = clamp(d / DAYS, 0, 1) * (N - 1);
    const i = Math.min(N - 2, Math.floor(s));
    return plan[i] + (s - i) * (plan[i + 1] - plan[i]);
  }, [plan]);
  const run = useMemo(() => epidemic(R0, sick, level, DAYS, { seed: 2e-4, immune: immune / 100 }), [R0, sick, level, immune]);
  const free = useMemo(() => epidemic(R0, sick, () => 1, DAYS, { seed: 2e-4, immune: immune / 100 }), [R0, sick, immune]);
  // If all measures end with the drawing, whoever can still catch it meets the last infectious ones.
  const after = useMemo(() => epidemic(R0, sick, (d) => (d < DAYS ? level(d) : 1), 6000, { seed: 2e-4, immune: immune / 100 }), [R0, sick, level, immune]);
  const had = (o: typeof run) => 1 - o.s[o.s.length - 1] - immune / 100;
  const peak = Math.max(...run.i);
  const over = Array.from(run.i).filter((v) => 100 * v > bed).length;
  const points = (v: Float64Array): Points => Array.from(v, (y, d) => [d, 100 * y] as const);
  const ends = had(after);
  const all = finalSize(R0, 1 - immune / 100);
  const least = Math.max(0, 1 - immune / 100 - 1 / R0);
  const top = Math.max(20, Math.ceil(Math.max(peak, compare ? Math.max(...free.i) : 0) * 5 + 0.15) * 20);
  const idle = plan.every((v) => v > 0.97);
  const back = run.i[DAYS] > 1e-6 && ends > had(run) + 0.03;
  return (
    <DemoFrame>
      <CurvePad
        label="Contacts through the year, as a share of normal"
        values={plan}
        onChange={setPlan}
        axes={{ x: [0, DAYS], y: [0, 1.15], xTicks: [0, 90, 180, 270, 360], yTicks: [0, 0.5, 1], yText: (v) => `${100 * v}%`, yName: 'draw how much contact people have', bottom: 24, left: 42 }}
        height={() => 170}
        extra={(c) => {
          c.level(Math.min(1.1, 1 / (R0 * Math.max(0.01, 1 - immune / 100))), INK.good, [5, 5]);
        }}
      />
      <Pair>
        <Panel title="Infectious at the same time">
          <Stage
            label="Share of people who are infectious on each day"
            height={(w) => clamp(w * 0.62, 230, 290)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, DAYS], y: [0, top], xTicks: [0, 90, 180, 270, 360], yTicks: [0, top / 4, top / 2, (3 * top) / 4, top], yText: (v) => `${fmt(v, 0)}%`, xName: 'day', yName: 'of everyone', left: 42, bottom: 36 });
              c.level(bed, INK.warn, [6, 5], 1.6);
              if (compare) c.curve(points(free.i), INK.other, 1.6, [5, 4]);
              c.curve(points(run.i), INK.path, 2.8);
            }}
          />
        </Panel>
        <Panel title="Have had it by then">
          <Stage
            label="Share of people who have been infected so far"
            height={(w) => clamp(w * 0.62, 230, 290)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, DAYS], y: [0, 100], xTicks: [0, 90, 180, 270, 360], yTicks: [0, 25, 50, 75, 100], yText: (v) => `${v}%`, xName: 'day', yName: 'of everyone', left: 42, bottom: 36 });
              const sum = (o: typeof run) => points(o.s.map((v) => 1 - v - immune / 100));
              c.level(100 * least, INK.good, [5, 5]);
              if (compare) c.curve(sum(free), INK.other, 1.6, [5, 4]);
              c.curve(sum(run), INK.path, 2.8);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>with your measures</Key>
          {compare && <Key colour={INK.other} dashed>without any</Key>}
          <Key colour={INK.warn} dashed>what hospitals can bear</Key>
          <Key colour={INK.good} dashed>limits of contact, and of infections</Key>
        </Legend>
        <Row>
          {PLANS.map((p) => <ActionButton key={p.name} onClick={() => setPlan(sample((x) => p.f(x * DAYS), N))}>{p.name}</ActionButton>)}
          <ToggleButton pressed={compare} onPressedChange={setCompare} aria-label="Compare with no measures">Compare with no measures</ToggleButton>
        </Row>
        <LabeledSlider label="People infected by one case when nobody is immune" aria-label="Basic reproduction number" value={R0} min={1.1} max={18} step={0.1} displayValue={fmt(R0, 1)} onValueChange={setR0} />
        <LabeledSlider label="Days for which a case is infectious" value={sick} min={2} max={15} step={1} onValueChange={setSick} />
        <LabeledSlider label="Immune beforehand, by vaccination" value={immune} min={0} max={98} step={1} displayValue={`${immune}%`} onValueChange={setImmune} />
        <LabeledSlider label="What hospitals can bear at the same time" value={bed} min={1} max={30} step={1} displayValue={`${bed}%`} onValueChange={setBed} />
        <Row>{DISEASES.map((d) => <ActionButton key={d.name} onClick={() => { setR0(d.R0); setSick(d.sick); }}>{d.name}</ActionButton>)}</Row>
        <Stats>
          <DemoStat value={`${fmt(100 * peak, 1)}%`} label="infectious at the worst moment" alarming={100 * peak > bed} />
          <DemoStat value={`${over} ${over === 1 ? 'day' : 'days'}`} label="above the line" alarming={over > 0} />
          <DemoStat value={`${fmt(100 * ends, 0)}%`} label="infected in the very end, if contact then returns to normal" />
          <DemoStat value={`${fmt(100 * herd(R0), 0)}%`} label="immune share that stops it from growing" />
        </Stats>
        <Callout>
          {immune / 100 >= herd(R0)
            ? `With ${immune} per cent immune, one case infects fewer than one other, and the epidemic dies out without any other measure. For this disease the threshold is ${fmt(100 * herd(R0), 0)} per cent.`
            : idle
              ? `No measures: ${fmt(100 * peak, peak < 0.1 ? 1 : 0)} per cent of everyone are infectious at the worst moment, and ${fmt(100 * ends, 0)} per cent have had it in the end. That is more than the ${fmt(100 * herd(R0), 0)} per cent at which it stops growing, because an epidemic at its peak does not stop at once. Draw a brake.`
            : ends < 0.02
              ? 'So far you have held it down to almost nothing. But nearly everyone can still catch it: in this model only a vaccine, or keeping this up until the last case is gone, makes the calm last.'
              : back
                ? `Held down for now, but it comes back when contact returns to normal: ${fmt(100 * ends, 0)} per cent have had it in the end. Too few people had become immune for the rest to be protected.`
                : ends > all - 0.03
                  ? `In the end ${fmt(100 * ends, 0)} per cent have had it, about as many as without any measures. ${100 * peak > bed ? 'Move the brake: it matters when you use it.' : 'Your measures lowered the peak and spread the cases out in time, which can be worth a great deal.'}`
                  : `In the end ${fmt(100 * ends, 0)} per cent have had it, instead of ${fmt(100 * all, 0)} without measures. With measures that end one day, no plan can do better than ${fmt(100 * least, 0)} per cent. The best ones let the epidemic arrive just at that limit and not overshoot it.`}
        </Callout>
        <DemoNote>A model, not advice. Kermack and McKendrick’s equations of 1927 treat everyone alike, know no ages, households or places, assume lasting immunity and no new variants. R<sub>0</sub> of measles is usually given as 12 to 18, though studies find a wider range.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
