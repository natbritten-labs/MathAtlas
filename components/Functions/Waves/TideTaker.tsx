'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { BOSTON_TIDE_CM } from '@/lib/functions/data/tides';
import type { Point } from '@/lib/functions/formula';
import { fixed, show } from '@/lib/functions/format';
import { fitWaves, scanPeriods } from '@/lib/functions/waves';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot, Polyline, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const TIDE: Point[] = BOSTON_TIDE_CM.map((cm, hour) => [hour, cm]);
/** Periods of the main tides in hours, from their speeds in NOAA's tables (28.984104° an hour and so on). */
const PARTS = [
  { id: 'M2', period: 360 / 28.984104, name: 'Moon, twice a day', why: 'The Moon comes round again after 24 hours 50 minutes, and raises two high waters in that time.' },
  { id: 'N2', period: 360 / 28.43973, name: 'Moon near and far', why: 'The Moon’s distance changes through the month, and this wave drifts in and out of step with the first to allow for it.' },
  { id: 'S2', period: 12, name: 'Sun, twice a day', why: 'The Sun raises tides too, a smaller pair every 24 hours.' },
  { id: 'K1', period: 360 / 15.041069, name: 'Daily, 23.93 hours', why: 'The Moon and Sun are usually north or south of the equator, which makes one of the day’s two high waters higher.' },
  { id: 'O1', period: 360 / 13.943035, name: 'Daily, 25.82 hours', why: 'A second daily wave, due to the Moon, which strengthens and cancels the other through the month.' },
];

/** A month of real tides at Boston, taken apart into waves of known period. */
export function TideTaker() {
  const [on, setOn] = useState<string[]>(['M2']);
  const [day, setDay] = useState(0);
  const [guess, setGuess] = useState(10);
  const used = useMemo(() => PARTS.filter((p) => on.includes(p.id)), [on]);
  const fit = useMemo(() => fitWaves(TIDE, used.map((p) => p.period)), [used]);
  const scan = useMemo(() => scanPeriods(TIDE, 4, 28, 240), []);
  const lone = useMemo(() => fitWaves(TIDE, [guess]).rms, [guess]);
  const from = day * 24;
  /** The wave switched on most recently. */
  const last = used.find((p) => p.id === on[on.length - 1]);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[from, from + 168]} y={[-40, 400]} xTicks={Array.from({ length: 8 }, (_, i) => from + 24 * i)} formatX={(v) => String(v / 24 + 1)} xLabel="day of June 2025" yLabel="water level, cm" label="Hourly water level at Boston and the sum of the waves chosen">
          {(s) => (
            <>
              <Curve f={fit.f} s={s} colour={INK.fit} width={2.4} />
              <Dots points={TIDE.filter(([h]) => h >= from && h <= from + 168)} s={s} r={2.2} />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.data, label: 'measured every hour', dot: true },
            { colour: INK.fit, label: used.length === 0 ? 'the average level' : used.length === 1 ? 'one wave' : `${used.length} waves added up` },
          ]}
        />
        <Plot x={[4, 28]} y={[0, 128]} height={170} xLabel="period tried, hours" yLabel="typical miss, cm" label="How badly a single wave of each period misses the tide">
          {(s) => (
            <>
              <Polyline points={scan} s={s} colour={INK.g} width={2} />
              <Rule s={s} x={guess} colour={INK.input} />
              <Dots points={[[guess, lone]]} s={s} colour={INK.output} r={5} />
              <Handle s={s} x={guess} y={0} lock="x" step={0.02} r={7} onMove={(v) => setGuess(v)} label="Period to try" />
            </>
          )}
        </Plot>
      </Stage>
      <DemoControls>
        <LabeledSlider label="Try a single wave of period" value={guess} min={4} max={28} step={0.02} displayValue={`${fixed(guess, 2)} hours`} onValueChange={setGuess} tone="amber" />
        <div className="flex flex-wrap gap-2">
          {PARTS.map((p) => (
            <ToggleButton key={p.id} pressed={on.includes(p.id)} onPressedChange={(yes) => setOn(yes ? [...on, p.id] : on.filter((q) => q !== p.id))}>
              {p.name}
            </ToggleButton>
          ))}
        </div>
        <LabeledSlider label="Show the week from" value={day} min={0} max={23} displayValue={`${day + 1} June`} onValueChange={setDay} />
        <DemoCallout>
          A single wave of period {fixed(guess, 2)} hours misses by {show(lone, 3)} cm. {used.length === 0 ? 'With no waves switched on, the best guess is the average level' : `The ${used.length === 1 ? 'wave' : `${used.length} waves`} switched on`}
          {used.length === 0 ? ', which misses' : used.length === 1 ? ' misses' : ' together miss'} by {show(fit.rms, 3)} cm.{' '}
          {last ? `${last.name}: ${show(fit.waves[used.indexOf(last)].amplitude, 3)} cm each way. ${last.why}` : ''}
        </DemoCallout>
        <DemoNote>
          Data: NOAA station 8443970, Boston, in centimetres above the average lower low water. The heights and timings of the waves are fitted to the whole month. What is left over is partly weather: wind and air pressure move water
          too. A month is too short to separate every wave cleanly, and official predictions use many more of them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
