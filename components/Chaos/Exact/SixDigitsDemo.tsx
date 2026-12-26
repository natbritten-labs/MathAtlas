'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { DAYS_PER_UNIT, roundTo, someWeather, STEP, stepWeather } from '@/lib/chaos/weather';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Stage, tags, ticks } from '../shared/kit';

const SITES = 12;
const DAYS = 90;
const EVERY = STEP * DAYS_PER_UNIT;
const APART = 3;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
/** Weather at the first place, and the largest gap anywhere, from a printout kept to so many digits. */
function rerun(seed: number, digits: number) {
  const x = someWeather(seed, SITES);
  const start = x.slice();
  const y = x.map((v) => roundTo(v, digits));
  const rows: { t: number; x: number; y: number; gap: number }[] = [];
  for (let i = 0; i * EVERY <= DAYS; i++) {
    let gap = 0;
    for (let k = 0; k < SITES; k++) gap = Math.max(gap, Math.abs(x[k] - y[k]));
    rows.push({ t: i * EVERY, x: x[0], y: y[0], gap });
    stepWeather(x);
    stepWeather(y);
  }
  return { start, rows, parts: rows.find((r) => r.gap > APART)?.t ?? null };
}
/** Edward Lorenz's accident of 1961: start again from the printout, with fewer digits. */
export function SixDigitsDemo() {
  const [seed, setSeed] = useState(4);
  const [digits, setDigits] = useState(3);
  const run = useMemo(() => rerun(seed, digits), [seed, digits]);
  const all = useMemo(() => DIGITS.map((d) => rerun(seed, d).parts), [seed]);
  const known = all.filter((v): v is number => v !== null);
  const gain = known.length > 2 ? (known[known.length - 1] - known[1]) / (all.lastIndexOf(known[known.length - 1]) - 1) : 0;
  return (
    <DemoFrame>
      <Stage
        label="Wind at one place, first run and rerun, over ninety days"
        height={(w) => clamp(w * 0.5, 280, 380)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, DAYS], y: [-9, 15], xTicks: ticks(0, DAYS, w < 500 ? 5 : 9), yTicks: [-5, 0, 5, 10], xName: 'days after the restart', yName: 'wind at the first place', left: 34 });
          if (run.parts !== null) {
            c.inside(() => {
              ctx.fillStyle = INK.limitSoft;
              ctx.fillRect(c.X(run.parts!), c.top, c.right, c.bottom - c.top);
            });
          }
          c.curve(run.rows.map((r) => [r.t, r.x]), INK.one, 2.4);
          c.curve(run.rows.map((r) => [r.t, r.y]), INK.two, 2, [5, 4]);
          if (run.parts !== null) tags(ctx, w)('the two runs have parted', c.X(run.parts) + 6, c.top + 10, INK.limit);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>first run, all digits</Key>
          <Key colour={INK.two} dashed>rerun from the printout</Key>
        </Legend>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">The printout. Bright digits are typed back in, dim ones are lost.</p>
          <div className="grid grid-cols-3 gap-x-3 gap-y-1 font-mono text-xs tabular-nums sm:grid-cols-6">
            {Array.from(run.start, (v, i) => {
              const s = v.toFixed(8).replace('-', '−');
              const cut = s.indexOf('.') + (digits ? digits + 1 : 0);
              return (
                <span key={i} className="whitespace-nowrap">
                  {s.slice(0, cut)}
                  <span className="opacity-30">{s.slice(cut)}</span>
                </span>
              );
            })}
          </div>
        </div>
        <LabeledSlider label="Digits kept after the point" value={digits} min={0} max={8} step={1} onValueChange={setDigits} />
        <OptionGroup aria-label="Weather" value={String(seed)} onValueChange={(v) => setSeed(Number(v))} options={[4, 7, 9, 12].map((s, i) => ({ value: String(s), label: `Weather ${i + 1}` }))} />
        <Stage
          label="Days until the runs part, for each number of digits kept"
          height={() => 190}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [-0.6, 8.6], y: [0, DAYS], xTicks: DIGITS, yTicks: [0, 30, 60, 90], xName: 'digits kept after the point', yName: 'days until the runs part', left: 34 });
            all.forEach((v, d) => c.bar(d - 0.36, d + 0.36, v ?? DAYS, d === digits ? INK.one : 'rgba(232, 121, 249, 0.35)'));
          }}
        />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={run.parts === null ? `over ${DAYS}` : fmt(run.parts, 1)} label="days until a gap of 3 opens somewhere" />
          <DemoStat value={gain > 0 ? fmt(gain, 1) : '—'} label="days won by each further digit, on average" />
        </div>
        <Callout>
          {run.parts === null
            ? `With ${digits} digits the rerun stays with the first run for all ${DAYS} days. It would still part from it later.`
            : `With ${digits} ${digits === 1 ? 'digit' : 'digits'} the rerun is good for about ${fmt(run.parts, 0)} days. A digit makes the start ten times as exact, but it never makes the forecast ten times as long: it adds a few days.`}
        </Callout>
        <DemoNote>Twelve places round a circle, by the equations that Lorenz proposed in 1996, not the twelve equations of 1961, which were longer. A day is his: one fifth of the unit of time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
