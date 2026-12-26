'use client';

import { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { DAYS_PER_UNIT, newEnsemble, someWeather, STEP, stepEnsemble, stepWeather } from '@/lib/chaos/weather';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage } from '../shared/kit';

const DAYS = 14;
const PER_DAY = 1 / (DAYS_PER_UNIT * STEP);
const MEMBERS = 50;
const CASES = 400;
const BINS = 10;
/** One forecast: fifty runs from starts that all agree with the measurements, and what then happened. */
function forecast(seed: number, error: number, days: number) {
  const truth = someWeather(1000 + seed, undefined, undefined, 200);
  const { gaussian } = makeRng(seed);
  const measured = truth.map((v) => v + error * gaussian());
  const e = newEnsemble(measured, MEMBERS, error, seed + 5000);
  const real = [truth[0]];
  const runs = e.members.map((m) => [m[0]]);
  for (let i = 0; i < days * PER_DAY; i++) {
    stepWeather(truth);
    stepEnsemble(e);
    real.push(truth[0]);
    e.members.forEach((m, k) => runs[k].push(m[0]));
  }
  return { real, runs };
}
/** Fifty forecasts at once turn “I don't know” into a number. */
export function FiftyTomorrowsDemo() {
  const [seed, setSeed] = useState(7);
  const [error, setError] = useState(0.3);
  const [day, setDay] = useState(8);
  const [over, setOver] = useState(4);
  const [told, setTold] = useState(false);
  const f = useMemo(() => forecast(seed, error, DAYS), [seed, error]);
  const at = day * PER_DAY;
  const chance = f.runs.filter((r) => r[at] > over).length / MEMBERS;
  const came = f.real[at] > over;
  // The record of many forecasts, a few at a time.
  const key = `${error} ${day} ${over}`;
  const [score, setScore] = useState<{ key: string; said: number[]; came: number[]; n: number }>({ key: '', said: [], came: [], n: 0 });
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const said = new Array<number>(BINS).fill(0);
    const hit = new Array<number>(BINS).fill(0);
    let k = 0;
    const slice = () => {
      if (!live) return;
      const until = Date.now() + 16;
      while (k < CASES && Date.now() < until) {
        const g = forecast(300 + k++, error, day);
        const p = g.runs.filter((r) => r[at] > over).length / MEMBERS;
        const b = Math.min(BINS - 1, Math.floor(p * BINS));
        said[b]++;
        if (g.real[at] > over) hit[b]++;
      }
      setScore({ key, said: said.slice(), came: hit.slice(), n: k });
      if (k < CASES) timer = setTimeout(slice, 0);
    };
    timer = setTimeout(slice, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, error, day, over, at]);
  const spread = (() => {
    const v = f.runs.map((r) => r[at]);
    const m = v.reduce((a, b) => a + b, 0) / MEMBERS;
    return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (MEMBERS - 1));
  })();
  return (
    <DemoFrame>
      <Stage
        label="Fifty forecasts of the weather at one place over fourteen days"
        height={(w) => clamp(w * 0.42, 230, 340)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, DAYS], y: [-9, 14], xTicks: [0, 2, 4, 6, 8, 10, 12, 14], yTicks: [-5, 0, 5, 10], xName: 'days ahead', yName: 'weather at one place', left: 30 });
          c.inside(() => {
            ctx.globalAlpha = 0.42;
            for (const r of f.runs) {
              ctx.beginPath();
              r.forEach((v, i) => ctx.lineTo(c.X(i / PER_DAY), c.Y(v)));
              ctx.strokeStyle = INK.crowd;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          });
          c.level(over, INK.limit);
          c.upright(day, INK.theory, [3, 4]);
          for (const r of f.runs) c.dot(day, r[at], r[at] > over ? INK.limit : INK.crowd, 2.6);
          if (told) {
            c.curve(f.real.map((v, i) => [i / PER_DAY, v]), INK.two, 2.6);
            c.dot(day, f.real[at], INK.two, 5.5);
          }
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>fifty forecasts</Key>
          <Key colour={INK.limit} dashed>your line; dots above it</Key>
          <Key colour={INK.two}>what happened</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={told} onPressedChange={setTold}>Show what happened</ToggleButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); setTold(false); }} primary>Another date</ActionButton>
        </div>
        <LabeledSlider label="Days ahead" value={day} min={1} max={DAYS} onValueChange={setDay} />
        <LabeledSlider label="Will it be above …" value={over} min={-4} max={10} onValueChange={setOver} />
        <LabeledSlider label="Error of the measurements" value={error} min={0.05} max={1} step={0.05} displayValue={fmt(error)} onValueChange={setError} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(100 * chance, 0)}%`} label={`chance of more than ${fmt(over, 0)} on day ${day}`} />
          <DemoStat value={fmt(spread, 1)} label="typical spread that day" />
        </div>
        <Callout>
          {spread < 1
            ? 'The fifty runs still agree, so this day can be forecast with confidence.'
            : spread < 2.6
              ? 'The runs are coming apart. One run would hide that. Fifty show it, and they say how much to trust the forecast.'
              : 'The runs have spread over almost everything that this weather can do. For this day the forecast is little better than the climate.'}{' '}
          {told ? `It ${came ? 'did' : 'did not'} come out above your line. One day can neither prove nor refute “${fmt(100 * chance, 0)}%”. Many days can, and the chart below tries it.` : 'Try other dates: some stay narrow for a week, others burst after three days.'}
        </Callout>
      </DemoControls>
      <Pair>
        <Panel title={`${score.key === key ? score.n : 0} forecasts for day ${day}, checked`}>
          <Stage
            label="How often the event happened, against the chance that was forecast"
            height={(w) => clamp(w * 0.7, 230, 300)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [0, 1], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0, 0.5, 1], xText: (v) => `${100 * v}%`, yText: (v) => `${100 * v}%`, xName: 'chance that was forecast', yName: 'how often it came true' });
              c.curve([[0, 0], [1, 1]], INK.theory, 1.4, [5, 4]);
              if (score.key !== key) return;
              score.said.forEach((n, b) => n > 4 && c.dot((b + 0.5) / BINS, score.came[b] / n, INK.two, clamp(2 + Math.sqrt(n) * 0.6, 3, 11)));
            }}
          />
        </Panel>
        <Panel title="How often each chance was forecast">
          <Stage
            label="Number of forecasts that gave each chance"
            height={(w) => clamp(w * 0.7, 230, 300)}
            draw={(ctx, w, h) => {
              const mine = score.key === key ? score.said : [];
              const top = Math.max(10, ...mine);
              const c = chart(ctx, w, h, { x: [0, 1], y: [0, 1.1 * top], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0, 1, 2, 3, 4, 5].map((k) => k * (top > 200 ? 100 : top > 100 ? 50 : top > 40 ? 20 : 10)).filter((v) => v <= 1.1 * top), xText: (v) => `${100 * v}%`, xName: 'chance that was forecast', yName: 'forecasts; purple: it came true' });
              mine.forEach((n, b) => {
                c.bar(b / BINS + 0.006, (b + 1) / BINS - 0.006, n, INK.crowdSoft);
                c.bar(b / BINS + 0.006, (b + 1) / BINS - 0.006, score.came[b], INK.one);
              });
              c.upright(chance, INK.theory, [3, 4]);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <DemoNote>In the lower charts each dot gathers forecasts that gave about the same chance; larger dots stand for more of them. On the dashed line, “30%” came true 30 times in 100. Groups of fewer than five are left out, and small ones scatter by luck. The upright line marks today’s forecast. Edward Lorenz’s model of 1996: 40 places round a circle of latitude, 50 runs. The starts differ from the measurements by as much as the measurements may differ from the truth.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
