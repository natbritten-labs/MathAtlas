'use client';

import { useMemo, useState } from 'react';
import { CENSUS, fitLogistic, logistic, misfit, YEAST } from '@/lib/diff-equations/one';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Row, Stage, Stats, ToggleButton, trace, type Axes } from '../shared/kit';

const SETS = {
  yeast: { data: YEAST, start: [10, 0.5, 600] as [number, number, number], r: [0.1, 1] as const, K: [200, 1200] as const, y0: [2, 40] as const, unit: '', digits: 0 },
  usa: { data: CENSUS, start: [4, 0.03, 200] as [number, number, number], r: [0.01, 0.045] as const, K: [100, 700] as const, y0: [2, 14] as const, unit: ' million', digits: 0 },
};
/** One curve for a jar of yeast and for a nation: which of the two forecasts holds? */
export function FitGrowthDemo() {
  const [which, setWhich] = useState<'yeast' | 'usa'>('yeast');
  const [until, setUntil] = useState(1910);
  const [hours, setHours] = useState(18);
  const [mine, setMine] = useState<Record<'yeast' | 'usa', { y0: number; r: number; K: number }>>({ yeast: { y0: 15, r: 0.45, K: 520 }, usa: { y0: 5, r: 0.028, K: 260 } });
  const [log, setLog] = useState(false);
  const [free, setFree] = useState(false);
  const s = SETS[which];
  const m = mine[which];
  const edge = which === 'yeast' ? hours : until;
  const t0 = s.data[0][0];
  const seen = useMemo(() => s.data.filter((d) => d[0] <= edge), [s, edge]);
  const best = useMemo(() => fitLogistic(seen, s.start), [seen, s]);
  const f = (p: typeof m) => (t: number) => logistic(p.y0, p.r, p.K, t - t0);
  const off = misfit(seen, f(m));
  const offBest = misfit(seen, f(best));
  const later = s.data.filter((d) => d[0] > edge);
  const last = s.data.at(-1)!;
  const said = f(best)(last[0]);
  const set = (p: Partial<typeof m>) => setMine({ ...mine, [which]: { ...m, ...p } });
  const [xMax, yMax] = which === 'yeast' ? [20, 800] : [2040, 400];
  const axes: Axes = {
    x: [t0, xMax], y: log ? [which === 'yeast' ? 5 : 2, which === 'yeast' ? 1000 : 1000] : [0, yMax], logY: log,
    xTicks: which === 'yeast' ? [0, 5, 10, 15, 20] : [1800, 1860, 1920, 1980, 2040],
    yTicks: log ? (which === 'yeast' ? [10, 100, 1000] : [10, 100, 1000]) : [0, yMax / 4, yMax / 2, (3 * yMax) / 4, yMax],
    xName: which === 'yeast' ? 'hours' : 'year', yName: which === 'yeast' ? 'amount of yeast' : 'people in the United States, in millions', left: 42, bottom: 38,
  };
  return (
    <DemoFrame>
      <Stage
        label={which === 'yeast' ? 'Amount of yeast hour by hour with your curve' : 'Population of the United States by census with your curve'}
        height={(w) => clamp(w * 0.58, 300, 430)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, axes);
          if (later.length) {
            c.inside(() => {
              ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
              ctx.fillRect(c.X(edge), c.top, c.right - c.X(edge), c.bottom - c.top);
            });
          }
          c.level(m.K, 'rgba(34, 211, 238, 0.45)', [5, 5]);
          if (free) c.curve(trace((t) => m.y0 * Math.exp(m.r * (t - t0)), t0, xMax, 300), INK.other, 1.8, [5, 5]);
          c.curve(trace(f(m), t0, xMax, 300), INK.path, 2.8);
          for (const [t, v] of s.data) c.dot(t, v, t <= edge ? INK.start : INK.warn, 4.2);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>data used for the fit</Key>
          {later.length > 0 && <Key colour={INK.warn} dot>what came later</Key>}
          <Key colour={INK.path}>your curve</Key>
          {free && <Key colour={INK.other} dashed>the same without a limit</Key>}
        </Legend>
        <OptionGroup aria-label="Data" options={[{ value: 'yeast', label: 'Yeast in a jar, 1913' }, { value: 'usa', label: 'United States, 1790–2020' }]} value={which} onValueChange={setWhich} />
        <LabeledSlider label="Growth rate r at the beginning" value={m.r} min={s.r[0]} max={s.r[1]} step={which === 'yeast' ? 0.005 : 0.0005} displayValue={`${fmt(100 * m.r, which === 'yeast' ? 1 : 2)}% per ${which === 'yeast' ? 'hour' : 'year'}`} onValueChange={(r) => set({ r })} />
        <LabeledSlider label="Limit K" value={m.K} min={s.K[0]} max={s.K[1]} step={1} displayValue={`${fmt(m.K, 0)}${s.unit}`} onValueChange={(K) => set({ K })} />
        <LabeledSlider label="Amount at the beginning" value={m.y0} min={s.y0[0]} max={s.y0[1]} step={0.1} displayValue={`${fmt(m.y0, 1)}${s.unit}`} onValueChange={(y0) => set({ y0 })} />
        {which === 'yeast' ? (
          <LabeledSlider label="Use the data up to hour" value={hours} min={6} max={18} step={1} onValueChange={setHours} />
        ) : (
          <LabeledSlider label="Use the census up to" value={until} min={1850} max={2020} step={10} onValueChange={setUntil} />
        )}
        <Row>
          <ActionButton primary onClick={() => setMine({ ...mine, [which]: { y0: clamp(best.y0, s.y0[0], s.y0[1]), r: clamp(best.r, s.r[0], s.r[1]), K: clamp(best.K, s.K[0], s.K[1]) } })}>Best fit</ActionButton>
          <ToggleButton pressed={log} onPressedChange={setLog}>Logarithmic scale</ToggleButton>
          <ToggleButton pressed={free} onPressedChange={setFree}>Without a limit</ToggleButton>
        </Row>
        <Stats>
          <DemoStat value={`${fmt(100 * off, 1)}%`} label="typical miss of your curve on the data used" />
          <DemoStat value={`${fmt(100 * offBest, 1)}%`} label="typical miss of the best fit" />
          <DemoStat value={`${fmt(best.K, 0)}${s.unit}`} label="limit according to the best fit" />
          <DemoStat value={`${fmt(said, 0)} / ${fmt(last[1], 0)}`} label={which === 'yeast' ? 'hour 18: best fit / measured' : '2020: best fit / counted'} />
        </Stats>
        <Callout>
          {which === 'yeast'
            ? later.length === 0
              ? `Three numbers describe all nineteen measurements to within a few per cent. Now use fewer hours and see from when on the limit can be known.`
              : `From the first ${hours} hours the best fit expects a limit of ${fmt(best.K, 0)}. The jar went to about 662. ${Math.abs(best.K / 662 - 1) < 0.05 ? 'That is close.' : 'While growth is still speeding up, the data hardly say where it will end.'}`
            : until === 1910
              ? `This is what Raymond Pearl and Lowell Reed did in 1920. The curve fits 120 years of counts very well and gives a limit near ${fmt(best.K, 0)} million. The country passed it in the 1960s. A good fit is not yet a law.`
              : `With the census up to ${until} the limit comes out as ${fmt(best.K, 0)} million, and 2020 as ${fmt(said, 0)} million instead of 331. Move the last year and watch how the promised limit changes. Yeast in a jar has one, but people keep changing the jar.`}
        </Callout>
        <DemoNote>Yeast: T. Carlson, 1913, in the units of the original. Population: US Census Bureau. The best fit has the smallest sum of squared differences. The typical miss is measured relative to the size.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
