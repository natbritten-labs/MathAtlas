'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { DAYLIGHT_2026 } from '@/lib/functions/data/daylight';
import { fixed, show } from '@/lib/functions/format';
import { fitWaves, rms, wave, type Wave } from '@/lib/functions/waves';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const YEAR = 365.25;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STARTS = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
const clock = (minutes: number) => {
  const whole = Math.round(minutes);
  return `${Math.floor(whole / 60)} h ${String(whole % 60).padStart(2, '0')} min`;
};
const dateOf = (day: number) => {
  const d = ((Math.round(day) - 1 + 365) % 365) + 1;
  const m = STARTS.filter((s) => s <= d).length - 1;
  return `${d - STARTS[m] + 1} ${MONTHS[m]}`;
};

/** Fit a sine wave to a year of day lengths. */
export function DaylightFit() {
  const [id, setId] = useState(DAYLIGHT_2026[0].id);
  const [w, setW] = useState<Wave>({ middle: 700, amplitude: 60, period: YEAR, shift: 40 });
  const city = DAYLIGHT_2026.find((c) => c.id === id) ?? DAYLIGHT_2026[0];
  const best = useMemo(() => {
    const got = fitWaves(city.minutes, [YEAR]);
    return { ...got.waves[0], middle: got.middle };
  }, [city]);
  const f = useMemo(() => wave(w), [w]);
  const miss = rms(f, city.minutes);
  const least = useMemo(() => rms(wave(best), city.minutes), [best, city]);
  const longest = city.minutes.reduce((p, q) => (q[1] > p[1] ? q : p));
  const shortest = city.minutes.reduce((p, q) => (q[1] < p[1] ? q : p));
  const good = miss < least * 1.05 + 0.5;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0, 366]} y={[240, 1200]} xTicks={STARTS.filter((_, i) => i % 2 === 0)} formatX={(v) => MONTHS[STARTS.indexOf(v)] ?? ''} yTicks={[360, 480, 600, 720, 840, 960, 1080]} formatY={(v) => `${v / 60} h`} label={`Length of the day through the year in ${city.name}`}>
          {(s) => (
            <>
              <Rule s={s} y={w.middle} colour={INK.output} />
              <Curve f={f} s={s} colour={INK.fit} width={2.6} />
              {city.minutes.map(([d, m]) => (
                <line key={d} x1={s.x(d)} x2={s.x(d)} y1={s.y(m)} y2={s.y(f(d))} stroke={INK.bad} strokeWidth={1.2} opacity={0.7} clipPath={s.clip} />
              ))}
              <Dots points={city.minutes} s={s} r={4} />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.data, label: 'sunrise to sunset, 2026', dot: true },
            { colour: INK.fit, label: 'your wave' },
            { colour: INK.bad, label: 'misses' },
          ]}
        />
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="City" options={DAYLIGHT_2026.map((c) => ({ value: c.id, label: c.name.split(',')[0] }))} value={id} onValueChange={setId} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
          <LabeledSlider label="Middle" value={w.middle} min={600} max={840} displayValue={clock(w.middle)} onValueChange={(middle) => setW({ ...w, middle })} tone="emerald" />
          <LabeledSlider label="Amplitude" value={w.amplitude} min={0} max={450} displayValue={`${Math.round(w.amplitude)} min`} onValueChange={(amplitude) => setW({ ...w, amplitude })} tone="amber" />
          <LabeledSlider label="Shift" value={w.shift} min={0} max={365} displayValue={dateOf(w.shift)} onValueChange={(shift) => setW({ ...w, shift })} />
        </div>
        <ActionButton onClick={() => setW(best)}>Best wave for {city.name.split(',')[0]}</ActionButton>
        <DemoCallout tone={good ? 'emerald' : undefined}>
          Your wave typically misses by {fixed(miss, miss < 10 ? 1 : 0)} minutes; the best possible wave with a period of one year misses by {fixed(least, 1)}.{' '}
          {good
            ? city.id === 'anchorage'
              ? 'So far north the year of daylight is close to a sine wave but not quite one, and no choice of these numbers will do better.'
              : city.id === 'quito'
                ? 'Almost on the equator, every day is a little over twelve hours long and there is hardly a wave to find.'
                : city.id === 'punta-arenas'
                  ? 'South of the equator the wave is turned over: the long days come in December.'
                  : 'Four numbers, one of them the length of the year, describe the whole year of daylight to within a few minutes.'
            : `In ${city.name.split(',')[0]} the shortest day here is ${clock(shortest[1])} and the longest is ${clock(longest[1])}.`}
        </DemoCallout>
        <DemoNote>
          Data: US Naval Observatory, for the 1st and 15th of each month and the solstices of 2026. {city.name} is at latitude {show(Math.abs(city.latitude), 3)}° {city.latitude >= 0 ? 'north' : 'south'}. Days average a little more than twelve hours
          because the air bends sunlight over the horizon and sunrise is timed from the Sun’s upper edge.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
