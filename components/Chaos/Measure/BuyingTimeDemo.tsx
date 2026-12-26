'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { DAYS_PER_UNIT, rmse, someWeather, STEP, stepWeather } from '@/lib/chaos/weather';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, trace, useTask } from '../shared/kit';

const DAYS = 80;
const STEPS = DAYS / (DAYS_PER_UNIT * STEP);
/** Wrong by this much, on a scale where the weather itself swings by about 3.6. */
const LIMIT = 3;
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** Exponent per day of the model, measured over 1,500 days (see lib/chaos/weather). */
const RATE = 0.34;
/** Longest useful forecast if small whirls double their errors faster than large ones, in days. */
const CEILING = 15;
/** Each digit buys a third of what the last one bought: about ten days with one, as today, and up to five more after that (Zhang et al. 2019). */
const bent = (d: number) => CEILING * (1 - 3 ** -d);
/** Ten times better instruments buy the same few days, again and again. */
export function BuyingTimeDemo() {
  const [digits, setDigits] = useState(3);
  const [seed, setSeed] = useState(4);
  const [real, setReal] = useState(false);
  const { result, busy } = useTask('horizons', { errors: DIGITS.map((d) => 10 ** -d), limit: LIMIT }, 'horizons');
  const run = useMemo(() => {
    const truth = someWeather(seed);
    const { gaussian } = makeRng(seed + 50);
    const guess = truth.map((v) => v + 10 ** -digits * gaussian());
    const a: [number, number][] = [];
    const b: [number, number][] = [];
    let end: number | null = null;
    for (let i = 0; i <= STEPS; i++) {
      const t = i * STEP * DAYS_PER_UNIT;
      a.push([t, truth[0]]);
      b.push([t, guess[0]]);
      if (end === null && rmse(truth, guess) > LIMIT) end = t;
      stepWeather(truth);
      stepWeather(guess);
    }
    return { a, b, end };
  }, [digits, seed]);
  const rows = result ?? [];
  const mean = rows[digits - 1]?.[1];
  const line = (d: number) => (d * Math.LN10 + Math.log(LIMIT)) / RATE;
  return (
    <DemoFrame>
      <Panel title="One place in the model: what happened, and what was forecast">
        <Stage
          label="Weather at one place and its forecast, over eighty days"
          height={(w) => clamp(w * 0.34, 190, 270)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, DAYS], y: [-10, 15], xTicks: [0, 20, 40, 60, 80], yTicks: [-5, 0, 5, 10], xName: 'days', yName: 'weather', left: 30 });
            if (run.end !== null)
              c.inside(() => {
                ctx.fillStyle = INK.limitSoft;
                ctx.fillRect(c.X(run.end!), c.top, c.right - c.X(run.end!), c.bottom - c.top);
              });
            c.curve(run.a, INK.two, 2);
            c.curve(run.b, INK.one, 2, [6, 3]);
            if (run.end !== null) c.upright(run.end, INK.limit, []);
          }}
        />
      </Panel>
      <Pair>
        <Panel title="How long a forecast lasts">
          <Stage
            label="Length of a useful forecast against the number of correct digits at the start"
            height={(w) => clamp(w * 0.75, 240, 320)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 10.6], y: [0, 80], xTicks: [0, 2, 4, 6, 8, 10], yTicks: [0, 20, 40, 60, 80], xName: 'correct digits after the point at the start', yName: 'days until the forecast is wrong' });
              c.curve([[0, line(0)], [10.6, line(10.6)]], INK.theory, 1.5, [5, 4]);
              if (real) c.curve(trace(bent, 0, 10.6), INK.limit, 2.2, [2, 4]);
              rows.forEach(([, t], i) => c.dot(i + 1, t, INK.one, i + 1 === digits ? 6.5 : 4));
            }}
          />
        </Panel>
        <Panel title="How the error grows in this run">
          <Stage
            label="Typical error over time on a logarithmic scale, as a straight line until it saturates"
            height={(w) => clamp(w * 0.75, 240, 320)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, DAYS], y: [1e-11, 30], logY: true, xTicks: [0, 20, 40, 60, 80], yTicks: [1e-10, 1e-8, 1e-6, 1e-4, 1e-2, 1], yText: (v) => (v === 1 ? '1' : v === 0.01 ? '0.01' : ({ '-4': '10⁻⁴', '-6': '10⁻⁶', '-8': '10⁻⁸', '-10': '10⁻¹⁰' } as Record<string, string>)[String(Math.round(Math.log10(v)))]), xName: 'days', yName: 'typical error' });
              const e0 = 10 ** -digits;
              c.curve(trace((t) => e0 * Math.exp(RATE * t), 0, DAYS), INK.theory, 1.5, [5, 4]);
              c.curve(run.a.map(([t, v], i) => [t, Math.max(1e-12, Math.abs(v - run.b[i][1]))]), INK.one, 1.8);
              c.level(LIMIT, INK.limit);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.two}>what happened</Key>
          <Key colour={INK.one} dashed>the forecast</Key>
          <Key colour={INK.theory} dashed>growth at the model’s exponent, {fmt(RATE)} a day</Key>
          <Key colour={INK.limit}>the forecast is no use</Key>
        </Legend>
        <LabeledSlider label="Correct digits after the point" value={digits} min={1} max={10} onValueChange={setDigits} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => (s % 60) + 1)}>Other weather</ActionButton>
          <ToggleButton pressed={real} onPressedChange={setReal}>If small whirls run faster</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={run.end === null ? `over ${DAYS} days` : `${fmt(run.end, 0)} days`} label="this forecast lasted" />
          <DemoStat value={mean === undefined ? (busy ? 'working…' : '—') : `${fmt(mean, 0)} days`} label="average over 8 forecasts" />
        </div>
        <Callout>
          {real
            ? `The real air holds whirls of every size, and small ones overturn faster. Then each further digit concerns smaller whirls and buys less time than the last. The dotted curve sketches this: ${digits} digits would give ${fmt(bent(digits), 1)} days, and no number of digits would give more than ${CEILING}.`
            : `Each extra digit makes the start ten times better, and each buys about ${fmt(Math.LN10 / RATE, 0)} more days, no matter how many you have already. Twice the forecast needs twice the digits, not twice the accuracy.`}
        </Callout>
        <DemoNote>A forecast counts as wrong when its typical error over all 40 places passes {LIMIT}; the weather itself swings by about 3.6. The dotted curve is a sketch, not a calculation. It is drawn to fit a study of 2019 that found about ten useful days today and up to five more from starts ten times better.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
