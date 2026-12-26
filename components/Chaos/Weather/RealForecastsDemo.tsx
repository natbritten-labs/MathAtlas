'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FORECAST_DAYS, FORECAST_START, FORECASTS } from '@/lib/chaos/data/forecasts';
import { unpack } from '@/lib/chaos/unpack';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage } from '../shared/kit';

type Model = keyof typeof FORECASTS;
const MODELS: { value: Model; label: string; long: string }[] = [
  { value: 'ecmwf', label: 'IFS, by equations', long: 'The European Centre’s physical model' },
  { value: 'aifs', label: 'AIFS, by learning', long: 'The European Centre’s learned model' },
  { value: 'gfs', label: 'GFS, by equations', long: 'The American physical model' },
];
const LEADS = [1, 2, 3, 4, 5, 6, 7];
const START = Date.parse(`${FORECAST_START}T00:00:00Z`);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dateOf = (i: number) => {
  const d = new Date(START + i * 86400000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const cache = new Map<Model, Float64Array>();
function readings(m: Model): Float64Array {
  let v = cache.get(m);
  if (!v) cache.set(m, (v = unpack(FORECASTS[m]).map((x) => (x === -32768 ? NaN : x / 10))));
  return v;
}
const get = (v: Float64Array, day: number, lead: number) => (day < 0 || day >= FORECAST_DAYS ? NaN : v[8 * day + lead]);
const root = (list: number[]) => Math.sqrt(list.reduce((s, x) => s + x * x, 0) / Math.max(1, list.length));
/** Typical miss of the forecasts made some days ahead. */
const missOf = (v: Float64Array, lead: number) => root(Array.from({ length: FORECAST_DAYS }, (_, d) => get(v, d, lead) - get(v, d, 0)).filter(Number.isFinite));
const WINDOW = 21;
/** A year of real forecasts for London, against what the same model saw on the day. */
export function RealForecastsDemo() {
  const [model, setModel] = useState<Model>('ecmwf');
  const [lead, setLead] = useState(5);
  const [day, setDay] = useState(192);
  const v = readings(model);
  const all = useMemo(() => MODELS.map((m) => ({ ...m, miss: LEADS.map((l) => missOf(readings(m.value), l)) })), []);
  const same = useMemo(() => LEADS.map((l) => root(Array.from({ length: FORECAST_DAYS - l }, (_, d) => get(v, d + l, 0) - get(v, d, 0)).filter(Number.isFinite))), [v]);
  const from = clamp(day - Math.floor(WINDOW / 2), 0, FORECAST_DAYS - WINDOW);
  const days = Array.from({ length: WINDOW }, (_, i) => from + i);
  const low = Math.min(...days.flatMap((d) => [0, 1, 2, 3, 4, 5, 6, 7].map((l) => get(v, d, l))).filter(Number.isFinite));
  const high = Math.max(...days.flatMap((d) => [0, 1, 2, 3, 4, 5, 6, 7].map((l) => get(v, d, l))).filter(Number.isFinite));
  const mine = all.find((m) => m.value === model)!;
  const seen = get(v, day, 0);
  const said = get(v, day, lead);
  const colours: Record<Model, string> = { ecmwf: INK.one, aifs: INK.crowd, gfs: INK.two };
  const tick = (v: number) => `${String(v).replace('-', '−')}°`;
  return (
    <DemoFrame>
      <Stage
        label="Noon temperature in London over three weeks, and the forecasts for each day"
        height={(w) => clamp(w * 0.4, 230, 320)}
        draw={(ctx, w, h) => {
          const lo = Math.floor(low / 5) * 5;
          const hi = Math.ceil(high / 5) * 5;
          const c = chart(ctx, w, h, { x: [from - 0.7, from + WINDOW - 0.3], y: [lo, hi], xTicks: [from, from + 7, from + 14], xText: (d) => dateOf(d).replace(/ \d+$/, ''), yTicks: Array.from({ length: (hi - lo) / 5 + 1 }, (_, i) => lo + 5 * i), yText: tick, yName: 'noon temperature in London, °C', bottom: 26 });
          c.inside(() => {
            ctx.fillStyle = 'rgba(248,250,252,0.08)';
            ctx.fillRect(c.X(day - 0.5), c.top, c.X(day + 0.5) - c.X(day - 0.5), c.bottom - c.top);
          });
          for (const d of days) {
            const [a, b] = [get(v, d, lead), get(v, d, 0)];
            c.curve([[d, a], [d, b]], INK.limit, 2);
          }
          c.curve(days.map((d) => [d, get(v, d, 0)]), INK.real, 2.2);
          for (const d of days) c.dot(d, get(v, d, lead), colours[model], 4);
        }}
        pointer={{
          start: (px, _py, w) => {
            setDay(Math.round(clamp(from - 0.7 + ((px - 40) / (w - 54)) * (WINDOW + 0.4), 0, FORECAST_DAYS - 1)));
            return {};
          },
          move: () => {},
        }}
      />
      <Pair>
        <Panel title="Typical miss over the whole year">
          <Stage
            label="Root mean square error of the three models against days ahead"
            height={(w) => clamp(w * 0.72, 240, 300)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0.6, 7.4], y: [0, 5], xTicks: LEADS, yTicks: [0, 1, 2, 3, 4, 5], yText: (x) => `${x}°`, xName: 'days ahead', yName: 'typical miss, °C', left: 30 });
              c.curve(LEADS.map((l, i) => [l, same[i]]), INK.old, 1.8, [3, 4]);
              c.upright(lead, INK.axis, [3, 4]);
              for (const m of all) {
                c.curve(m.miss.map((x, i) => [i + 1, x]), colours[m.value], m.value === model ? 2.8 : 1.6, m.value === 'gfs' ? [7, 3] : m.value === 'aifs' ? [2, 3] : []);
                c.dot(lead, m.miss[lead - 1], colours[m.value], m.value === model ? 5 : 3.5);
              }
            }}
          />
        </Panel>
        <Panel title={`What was said about ${dateOf(day)}`}>
          <Stage
            label="The forecasts for the chosen day, from seven days ahead to the day itself"
            height={(w) => clamp(w * 0.72, 240, 300)}
            draw={(ctx, w, h) => {
              const list = [7, 6, 5, 4, 3, 2, 1, 0].map((l): [number, number] => [-l, get(v, day, l)]);
              const good = list.map((p) => p[1]).filter(Number.isFinite);
              const [cold, warm] = good.length ? [Math.min(...good), Math.max(...good)] : [10, 10];
              const gap = warm - cold > 8 ? 6 : 3;
              const lo = Math.floor((cold + warm) / 2 - 1.7 * gap);
              const c = chart(ctx, w, h, { x: [-7.4, 0.4], y: [lo, lo + 3.7 * gap], xTicks: [-7, -6, -5, -4, -3, -2, -1, 0], xText: (x) => (x === 0 ? 'day' : String(-x)), yTicks: [0, 1, 2, 3].map((i) => lo + 1 + i * gap), yText: tick, xName: 'days before', yName: 'forecast for noon' });
              if (Number.isFinite(seen)) c.level(seen, INK.real);
              c.curve(list, colours[model], 2);
              list.forEach(([x, y]) => Number.isFinite(y) && c.dot(x, y, x === 0 ? INK.real : colours[model], -x === lead ? 6 : 4));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.real}>what the model saw on the day</Key>
          <Key colour={INK.one}>IFS</Key>
          <Key colour={INK.crowd} dashed>AIFS</Key>
          <Key colour={INK.two} dashed>GFS</Key>
          <Key colour={INK.limit}>the miss</Key>
          <Key colour={INK.old} dashed>“the same as today”</Key>
        </Legend>
        <OptionGroup aria-label="Model" options={MODELS} value={model} onValueChange={setModel} />
        <LabeledSlider label="Forecast made … days ahead" value={lead} min={1} max={7} onValueChange={setLead} />
        <LabeledSlider label="Day" value={day} min={0} max={FORECAST_DAYS - 1} displayValue={dateOf(day)} onValueChange={setDay} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(mine.miss[lead - 1], 1)} °C`} label={`typical miss, ${lead} day${lead === 1 ? '' : 's'} ahead`} />
          <DemoStat value={Number.isFinite(said - seen) ? `${said >= seen ? '+' : ''}${fmt(said - seen, 1)} °C` : 'no record'} label={`miss for ${dateOf(day)}`} />
        </div>
        <Callout>
          {`${mine.long}: ${lead} day${lead === 1 ? '' : 's'} ahead it was typically ${fmt(mine.miss[lead - 1], 1)} °C off at noon. Saying “the same as today” was off by ${fmt(same[lead - 1], 1)} °C. `}
          {mine.miss[lead - 1] < 0.5 * same[lead - 1] ? 'So the forecast still knows far more than a guess.' : 'The gap is closing, but the forecast still knows more than a guess.'}{' '}
          {'The three models lie close together here, whether they solve equations or have learnt from past weather.'}
        </Callout>
        <DemoNote>One place, one hour and one year, so small differences between models mean nothing. The green line is each model’s own picture of the day, not a thermometer, which makes all of them look a little better than they are. Data: Open-Meteo.com (CC BY 4.0), from ECMWF and NOAA, 1 December 2025 to 30 November 2026.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
