'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { luckyManagers, someoneIsPerfect } from '@/lib/finance/markets';
import { binomialLogs } from '@/lib/finance/kelly';
import { Plot } from '../shared/Plot';
import { ControlGrid, StatRow } from '../shared/controls';
import { fmt, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

/** Managers who toss coins: how many look brilliant after some years. */
export function LuckDemo() {
  const [n, setN] = useState(2000);
  const [years, setYears] = useState(10);
  const [p, setP] = useState(0.5);
  const [seed, setSeed] = useState(3);
  const { wins, perfect } = useMemo(() => luckyManagers(n, years, p, seed), [n, years, p, seed]);
  const counts = useMemo(() => {
    const c = new Array<number>(years + 1).fill(0);
    for (const w of wins) c[w]++;
    return c;
  }, [wins, years]);
  const expected = binomialLogs(years, p).map((l) => Math.exp(l) * n);
  const stars = counts[years];
  const good = counts.slice(Math.ceil(years * 0.8)).reduce((a, b) => a + b, 0);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plot
          label={`${n.toLocaleString('en-US')} managers after ${years} years of coin tosses, by number of winning years. ${stars} won every year.`}
          x={[-0.6, years + 0.6]}
          y={[0, Math.max(...counts, ...expected) * 1.15]}
          xLabel="Years in which the manager beat the market"
          yLabel="Managers"
          xTicks={Array.from({ length: years + 1 }, (_, i) => i).filter((i) => years <= 12 || i % 2 === 0)}
          readout={false}
          bars={counts.map((c, i) => ({ x0: i - 0.42, x1: i + 0.42, y1: c, color: i === years ? FIN.option : 'rgba(192, 132, 252, 0.7)' }))}
          lines={[{ pts: expected.map((e, i) => [i, e] as [number, number]), color: FIN.model, label: 'what chance predicts' }]}
        />
        <Plot
          label={`Managers who have won every year so far: ${perfect.join(', ')}.`}
          x={[0, years]}
          y={[0.5, n * 1.3]}
          logY
          xLabel="Years"
          yLabel="Still unbeaten"
          fy={(v) => v.toLocaleString('en-US')}
          readout={false}
          lines={[
            { pts: perfect.map((_, t) => [t, n * Math.pow(p, t)] as [number, number]), color: FIN.model, label: `${n.toLocaleString('en-US')} × ${fmt(p, 2)} each year`, dash: true },
            { pts: perfect.filter((v, t) => v > 0 || t === 0).map((v, t) => [t, v] as [number, number]), color: FIN.option, label: 'unbeaten managers', width: 2.8 },
          ]}
          points={perfect.flatMap((v, t) => (v > 0 ? [{ x: t, y: v, color: FIN.option, r: 4 }] : []))}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={stars} label={`beat the market all ${years} years`} tone="orange" />
          <DemoStat value={fmt(expected[years], expected[years] < 10 ? 2 : 0)} label="expected by chance" tone="amber" />
          <DemoStat value={pct(someoneIsPerfect(n, years, p), 0)} label="chance that at least one does" tone="amber" />
          <DemoStat value={good.toLocaleString('en-US')} label={`won at least ${Math.ceil(years * 0.8)} years of ${years}`} />
        </StatRow>
        <DemoCallout>
          {stars > 0 ? (
            <>
              {stars === 1 ? 'One manager has' : `${stars.toLocaleString('en-US')} managers have`} beaten the market {years} years running, without any skill. Everyone here tossed a coin. A perfect record means little until you know how many people were playing.
            </>
          ) : (
            <>
              Nobody managed {plural(years, 'perfect year')} this time, though {good.toLocaleString('en-US')} won at least {Math.ceil(years * 0.8)}. Draw again, or add managers, and someone will look like a genius.
            </>
          )}
        </DemoCallout>
        <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Toss all the coins again</ActionButton>
        <ControlGrid>
          <LabeledSlider label="Managers" value={n} displayValue={n.toLocaleString('en-US')} min={50} max={10000} step={50} onValueChange={setN} />
          <LabeledSlider label="Years" value={years} min={3} max={20} onValueChange={setYears} />
          <LabeledSlider label="Chance of beating the market in a year" value={p} displayValue={pct(p, 0)} min={0.3} max={0.7} step={0.01} onValueChange={(v) => setP(+v.toFixed(2))} tone="amber" />
        </ControlGrid>
        <DemoNote>Every manager has the same chance every year, so any difference between them is luck. After costs, a manager with no skill has a chance below one half.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
