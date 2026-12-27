'use client';

import { useState } from 'react';
import { BILLIONS, doomsday, DOOM, escapeTime, powerLaw } from '@/lib/diff-equations/one';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, OptionGroup, SMALL, Stage, Stats, trace } from '../shared/kit';

const END = 6;
/** Squeezes 0 … ∞ into 0 … 1, so that infinity has a place on the paper. */
const squeeze = (y: number) => (y === Infinity ? 1 : y / (y + 3));
const LEVELS = [0, 1, 3, 9, 30];
/** Laws whose solutions reach infinity in a finite time, and one that was fitted to mankind. */
export function BlowUpDemo() {
  const [mode, setMode] = useState<'power' | 'world'>('power');
  const [p, setP] = useState(1.6);
  const [y0, setY0] = useState(1);
  const [year, setYear] = useState(2000);
  const wait = escapeTime(y0, p);
  const others = [0.25, 0.5, 1, 2, 4];
  const real = (t: number) => {
    const i = BILLIONS.findIndex((b) => b[0] >= t);
    if (i <= 0) return i ? BILLIONS.at(-1)![1] : 1;
    const [[a, u], [b, v]] = [BILLIONS[i - 1], BILLIONS[i]];
    return u + ((v - u) * (t - a)) / (b - a);
  };
  return (
    <DemoFrame>
      {mode === 'power' ? (
        <Stage
          label={`Solutions of y′ = y to the power ${fmt(p, 2)}, with infinity drawn as the top edge`}
          height={(w) => clamp(w * 0.58, 290, 430)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, END], y: [0, 1.0], xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: LEVELS.map(squeeze), yText: (v) => String(LEVELS[LEVELS.findIndex((l) => Math.abs(squeeze(l) - v) < 1e-9)] ?? ''), xName: 'time t', yName: 'y, squeezed so that the top edge is infinity', top: 34 });
            c.level(1, INK.warn, [], 3);
            label(ctx, '∞', c.left - 8, c.top, INK.warn, 'right');
            for (const s of others) c.curve(trace((t) => squeeze(powerLaw(s, p, t)), 0, Math.min(END, escapeTime(s, p)), 240), 'rgba(192, 132, 252, 0.5)', 1.4);
            c.curve(trace((t) => squeeze(powerLaw(y0, p, t)), 0, Math.min(END, wait), 400), INK.path, 3);
            c.dot(0, squeeze(y0), INK.start, 6);
            if (wait <= END) {
              c.upright(wait, INK.warn);
              c.dot(wait, 1, INK.warn, 6);
              label(ctx, `t = ${fmt(wait, 2)}`, clamp(c.X(wait) + 6, c.left, c.right - 60), c.bottom - 12, INK.warn, 'left', SMALL);
            }
          }}
        />
      ) : (
        <Stage
          label="World population against the law fitted in 1960"
          height={(w) => clamp(w * 0.58, 290, 430)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [1800, 2040], y: [0, 14], xTicks: w < 500 ? [1800, 1880, 1960, 2040] : [1800, 1840, 1880, 1920, 1960, 2000, 2040], yTicks: [0, 2, 4, 6, 8, 10, 12, 14], xName: 'year', yName: 'people, in billions' });
            c.upright(1960, INK.wall);
            label(ctx, 'fitted here', c.X(1960) - 5, c.top + 10, INK.dim, 'right', SMALL);
            c.curve(trace(doomsday, 1800, DOOM.when - 5, 400), INK.path, 2.8);
            c.upright(DOOM.when, INK.warn);
            c.curve(BILLIONS, INK.other, 2, [4, 4]);
            for (const [t, v] of BILLIONS) c.dot(t, v, INK.other, 4.5);
            c.upright(year, INK.start, []);
          }}
        />
      )}
      <DemoControls>
        <Legend>
          {mode === 'power' ? (
            <>
              <Key colour={INK.path}>your solution</Key>
              <Key colour={INK.other}>from other starts</Key>
              <Key colour={INK.warn}>infinity</Key>
            </>
          ) : (
            <>
              <Key colour={INK.path}>the law of 1960</Key>
              <Key colour={INK.other} dot>billions passed, by the UN’s dates</Key>
              <Key colour={INK.warn} dashed>13 November 2026</Key>
            </>
          )}
        </Legend>
        <OptionGroup aria-label="Law shown" options={[{ value: 'power', label: 'y′ = y to a power' }, { value: 'world', label: 'The doomsday of 2026' }]} value={mode} onValueChange={setMode} />
        {mode === 'power' ? (
          <>
            <LabeledSlider label="Power p in y′ = y^p" value={p} min={0.4} max={3} step={0.05} displayValue={fmt(p, 2)} onValueChange={setP} />
            <LabeledSlider label="Start y(0)" value={y0} min={0.2} max={5} step={0.1} displayValue={fmt(y0, 1)} onValueChange={setY0} />
            <Stats>
              <DemoStat value={Number.isFinite(wait) ? `t = ${fmt(wait, 3)}` : 'never'} label="reaches infinity" />
              <DemoStat value={fmt(powerLaw(y0, p, Math.min(1, wait * 0.999999)), 2)} label={wait <= 1 ? 'just before the end' : 'value at t = 1'} />
            </Stats>
            <Callout>
              {p > 1
                ? `Above power 1 the future ends. Growth feeds on itself so strongly that ${Number.isFinite(wait) ? `y passes every number before t = ${fmt(wait, 2)}` : 'y becomes infinite'}. The law is as smooth as you like. Nothing is wrong with it, and still there is no solution beyond that moment.`
                : p === 1
                  ? 'Exactly at power 1 the growth is exponential: enormous, but finite at every moment. This is the borderline.'
                  : `Below power 1 the solution grows for ever and never reaches infinity. At time 6 it stands at ${fmt(powerLaw(y0, p, 6), 1)}.`}
            </Callout>
          </>
        ) : (
          <>
            <LabeledSlider label="Look at the year" value={year} min={1850} max={2020} step={5} displayValue={String(year)} onValueChange={setYear} />
            <Stats>
              <DemoStat value={`${fmt(doomsday(year), 1)} billion`} label="by the law of 1960" />
              <DemoStat value={`${fmt(real(year), 1)} billion`} label="between the UN’s dates" />
            </Stats>
            <Callout>
              {year <= 1960
                ? 'Up to 1960 the law follows the data. Growth had been speeding up along with the numbers, so the fitted power of y was about 2 and not 1, and a law of that kind runs into infinity on a date you can name.'
                : year <= 1990
                  ? 'For some thirty years after it was published the forecast held up well. The growth rate peaked in the 1960s, and the numbers then began to fall behind the curve.'
                  : `By ${year} the law asks for ${fmt(doomsday(year) / real(year), 1)} times as many people as there were. The date has passed, and there were a little over eight billion of us. A blow-up in an equation about real things says that the equation will stop being true.`}
            </Callout>
          </>
        )}
        <DemoNote>
          {mode === 'power'
            ? 'Exact formula: y(t)^(1−p) = y(0)^(1−p) − (p − 1)t. The vertical scale shows y/(y + 3), and so infinity fits on the page.'
            : 'H. von Foerster, P. Mora and L. Amiot, Science 132 (4 November 1960): N = 1.79·10¹¹ ÷ (2026.87 − t)^0.99, with the date uncertain by 5.5 years either way. The dates of the first two billions are rough.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
