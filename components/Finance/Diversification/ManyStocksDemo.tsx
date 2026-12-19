'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { equalWeightRisk } from '@/lib/finance/portfolio';
import { Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { fmt, pct, pctTick, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const MAX = 100;

/** Risk of an equal mix of n similar shares: one part fades as 1/n, the shared part stays. */
export function ManyStocksDemo() {
  const [sd, setSd] = useState(0.35);
  const [rho, setRho] = useState(0.25);
  const [n, setN] = useState(10);
  const risk = equalWeightRisk(sd, rho, n);
  const floor = sd * Math.sqrt(rho);
  const shared = rho * sd * sd;
  const own = ((1 - rho) * sd * sd) / n;
  const variance = (k: number) => Array.from({ length: MAX }, (_, i) => i + 1).map((m) => [m, k === 0 ? shared : shared + ((1 - rho) * sd * sd) / m] as [number, number]);
  const near = rho > 0 ? Math.ceil((1 - rho) / rho / (1.05 ** 2 - 1)) : null;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plot
          label={`Risk of an equal mix of ${n} shares is ${pct(risk, 1)}. It can never fall below ${pct(floor, 1)}.`}
          x={[1, MAX]}
          y={[0, sd * 1.1]}
          xLabel="Number of shares held"
          yLabel="Risk (standard deviation)"
          xTicks={[1, 20, 40, 60, 80, 100]}
          fy={pctTick}
          readX={(v) => `${Math.round(v)} shares`}
          readY={(v) => pct(v, 1)}
          onPick={(v) => setN(Math.max(1, Math.round(v)))}
          lines={[{ pts: Array.from({ length: MAX }, (_, i) => [i + 1, equalWeightRisk(sd, rho, i + 1)] as [number, number]), color: FIN.stock, label: 'risk of the mix', width: 2.8 }]}
          hRules={[{ at: floor, color: FIN.loss, label: 'can’t be spread away' }]}
          points={[{ x: n, y: risk, color: FIN.stock, label: pct(risk, 1) }]}
        />
        <Plot
          label={`Variance splits into a shared part that stays and a part of each company’s own that shrinks. With ${n} shares the own part is ${pct(own / (own + shared || 1), 0)} of the total.`}
          x={[1, MAX]}
          y={[0, sd * sd * 1.1]}
          xLabel="Number of shares held"
          yLabel="Variance, split in two"
          xTicks={[1, 20, 40, 60, 80, 100]}
          fy={(v) => fmt(v, 3)}
          readout={false}
          onPick={(v) => setN(Math.max(1, Math.round(v)))}
          areas={[
            { pts: variance(0), color: 'rgba(251, 113, 133, 0.5)' },
            { pts: variance(1), base: variance(0), color: 'rgba(52, 211, 153, 0.5)' },
          ]}
          lines={[
            { pts: variance(1), color: FIN.cash, label: 'each company’s own' },
            { pts: variance(0), color: FIN.loss, label: 'shared' },
          ]}
          vRules={[{ at: n, color: FIN.dim }]}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={pct(risk, 1)} label={`risk of ${plural(n, 'share')}`} />
          <DemoStat value={pct(sd, 0)} label="risk of one share" tone="amber" />
          <DemoStat value={pct(floor, 1)} label="risk with any number of shares" tone="rose" />
          <DemoStat value={pct(sd > floor ? (sd - risk) / (sd - floor) : 1, 0)} label="of the avoidable risk is gone" tone="emerald" />
        </StatRow>
        <DemoCallout>
          {rho === 0 ? (
            <>With no correlation the risk falls like 1/√n and would reach zero. Real shares don’t behave like this, because recessions and interest rates touch nearly all companies at once.</>
          ) : rho === 1 ? (
            <>Shares that move in perfect step give no diversification at all. A hundred of them are as risky as one.</>
          ) : n === 1 ? (
            <>One share carries its company’s own luck and the market’s. Add a second, then a tenth.</>
          ) : (
            <>
              Going from 1 share to {n} cut the risk from {pct(sd, 0)} to {pct(risk, 1)}. {near !== null && near <= 1000 ? `By ${near} shares it is within a twentieth of the floor.` : ''} What remains is shared by every company, and no amount of spreading
              among them removes it.
            </>
          )}
        </DemoCallout>
        <ControlGrid>
          <LabeledSlider label="Number of shares" value={n} min={1} max={MAX} onValueChange={setN} />
          <RateSlider label="Risk of each share" value={sd} onValue={setSd} min={0.05} max={0.8} step={0.01} digits={0} tone="amber" />
          <LabeledSlider label="Correlation between any two" value={rho} displayValue={fmt(rho, 2)} min={0} max={1} step={0.05} onValueChange={(v) => setRho(+v.toFixed(2))} tone="rose" />
        </ControlGrid>
      </DemoControls>
    </DemoFrame>
  );
}
