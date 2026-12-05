'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { HYPERINFLATIONS } from '@/lib/macroeconomics/data/history';
import { caganPath, dailyRate, doublingDays, revenueMaximisingGrowth, steadySeigniorage } from '@/lib/macroeconomics/inflation';
import { fmt } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Phillip Cagan's model of hyperinflation (1956). A government prints money
 * to pay its bills; people expect inflation and hold less money, which pushes
 * prices up faster still. When people cut their money holdings sharply
 * (high α) and update their expectations quickly (high β), the feedback
 * loop runs away. On the right, the inflation tax: print faster than 1/α
 * and real revenue falls.
 */

const MONTHS = 36;
const logPct = (p: number) => Math.log10(Math.max(1, p));
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => String(n).split('').map((d) => SUP[+d] ?? d).join('');
const pctTick = (v: number) => (v < 0.5 ? '≤1%' : v < 3.5 ? `${fmt(Math.pow(10, v), 0)}%` : `10${sup(Math.round(v))}%`);
const sci = (x: number) => {
  const e = Math.floor(Math.log10(x));
  return `${fmt(x / Math.pow(10, e), 2)}×10${sup(e)}%`;
};

export function Hyperinflation() {
  const [mu, setMu] = useState(20);
  const [alpha, setAlpha] = useState(4);
  const [beta, setBeta] = useState(0.2);
  const [stop, setStop] = useState(false);

  const path = useMemo(() => caganPath({ moneyGrowth: mu, alpha, beta, onset: 3, stopAt: stop ? 18 : undefined }, MONTHS), [mu, alpha, beta, stop]);
  const peak = Math.max(...path.inflation);
  const final = path.inflation.at(-1) ?? 0;
  const ab = alpha * beta;
  const best = revenueMaximisingGrowth(alpha);
  const lines = [
    { pts: path.month.map((m, k) => [m, logPct(path.inflation[k])] as [number, number]), color: ECON.inflation, label: 'inflation this month', width: 2.4 },
    { pts: path.month.map((m, k) => [m, logPct(path.expected[k])] as [number, number]), color: ECON.counterfactual, label: 'expected inflation', dash: [5, 4] },
    { pts: path.month.map((m, k) => [m, logPct(mu) * (m >= 3 && (!stop || m < 18) ? 1 : 0)] as [number, number]), color: ECON.money, label: 'money growth', width: 1.2 },
  ];
  const laffer = useMemo(() => {
    const pts: [number, number][] = [];
    for (let g = 0; g <= 300; g += 3) pts.push([g, 100 * steadySeigniorage(Math.log(1 + g / 100), alpha)]);
    return [{ pts, color: ECON.money, label: 'real revenue from printing', width: 2.2 }];
  }, [alpha]);
  const revenueNow = 100 * steadySeigniorage(Math.log(1 + mu / 100), alpha);

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr]">
        <TimeChart
          lines={lines}
          xRange={[0, MONTHS]}
          yRange={[0, Math.max(3, Math.min(6, Math.ceil(logPct(peak))))]}
          yStep={1}
          xLabel="Month"
          yLabel="Monthly inflation (log scale)"
          yFormat={pctTick}
          xFormat={(v) => fmt(v, 0)}
          recessions={false}
          hLines={[{ y: logPct(50), color: 'rgba(251,113,133,0.4)', label: 'Cagan’s line: 50% a month' }]}
          hoverLabel={(x) => `month ${Math.round(x)}`}
          digits={2}
          height={300}
          margins={{ left: 52 }}
          ariaLabel={`Simulated monthly inflation peaking at ${fmt(peak, 0)} percent.`}
        />
        <div className="border-t md:border-l md:border-t-0">
          <TimeChart
            lines={laffer}
            xRange={[0, 300]}
            xLabel="Money growth (% a month)"
            yLabel="Revenue (% of real money)"
            xFormat={(v) => `${fmt(v, 0)}%`}
            recessions={false}
            includeZero
            vLines={[
              { x: Math.min(300, best), color: ECON.counterfactual, label: 'peak' },
              { x: Math.min(300, mu), color: ECON.inflation, label: Math.abs(mu - best) > 45 ? 'you' : '' },
            ]}
            hoverLabel={(x) => `${fmt(x, 0)}% a month`}
            legend={false}
            height={300}
            ariaLabel={`The inflation-tax Laffer curve, peaking at ${fmt(best, 0)} percent money growth a month.`}
          />
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={path.explosive ? '> 10⁶%' : `${fmt(peak, peak < 100 ? 1 : 0)}%`} label="peak monthly inflation" alarming={peak >= 50} tone="rose" />
          <DemoStat value={Number.isFinite(doublingDays(Math.min(peak, 1e6))) ? `${fmt(doublingDays(Math.min(peak, 1e6)), 1)} days` : '–'} label="prices double every" tone="rose" />
          <DemoStat value={fmt(ab, 2)} label="α × β (runs away above 1)" alarming={ab > 1} tone="amber" />
          <DemoStat value={`${fmt(revenueNow, 1)}%`} label={`revenue a month (max at ${fmt(best, 0)}% growth)`} tone="emerald" />
        </div>
        <DemoCallout>
          {path.explosive || (ab > 1 && !stop)
            ? `α × β = ${fmt(ab, 2)} is above 1, Cagan’s condition for instability: each rise in inflation makes people dump money faster, and their expectations chase the result. Inflation feeds on itself, whatever the printing press does. Real hyperinflations ended only with a credible stop: a new currency, a balanced budget, an independent central bank.`
            : stop
              ? `The printing stops in month 18. Expectations take time to fall, so for a while people rebuild their money holdings and prices actually fall: ${final < 0 ? 'inflation is negative at the end' : `inflation is down to ${fmt(final, 1)}% a month`}. Germany’s rentenmark in November 1923 ended a hyperinflation almost overnight because people believed it.`
              : mu > best
                ? `Printing ${fmt(mu, 0)}% a month raises less real revenue than printing ${fmt(best, 0)}%: people hold so little money that the inflation tax has almost nothing to tax. Governments in hyperinflation print faster anyway, chasing yesterday’s revenue.`
                : `With money growing ${fmt(mu, 0)}% a month, inflation settles at the same rate once expectations catch up. ${mu >= 50 ? 'That is a hyperinflation by Cagan’s definition: 50% a month or more.' : 'Push α or β up until their product passes 1.'}`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Money growth" value={mu} displayValue={`${fmt(mu, 0)}% a month`} min={1} max={300} step={1} onValueChange={setMu} tone="emerald" />
          <LabeledSlider label="α: how strongly people shun money" value={alpha} displayValue={fmt(alpha, 1)} min={0.5} max={8} step={0.1} onValueChange={setAlpha} tone="amber" />
          <LabeledSlider label="β: how fast expectations adapt" value={beta} displayValue={fmt(beta, 2)} min={0.05} max={1} step={0.01} onValueChange={setBeta} tone="amber" />
        </div>
        <ToggleButton pressed={stop} onPressedChange={setStop}>
          Stop printing in month 18
        </ToggleButton>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-normal">Country</th>
                <th className="py-1 pr-2 font-normal">Peak month</th>
                <th className="py-1 pr-2 text-right font-normal">Monthly rate</th>
                <th className="py-1 pr-2 text-right font-normal">Daily (computed)</th>
                <th className="py-1 text-right font-normal">Prices double</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {HYPERINFLATIONS.map((h) => {
                const days = doublingDays(h.peakMonthlyPercent);
                return (
                  <tr key={h.country} className="border-t border-white/5">
                    <td className="py-1 pr-2 font-sans">
                      {h.country} ({h.currency})
                    </td>
                    <td className="py-1 pr-2 font-sans">{h.peak}</td>
                    <td className="py-1 pr-2 text-right">{h.peakMonthlyPercent >= 1e5 ? sci(h.peakMonthlyPercent) : `${fmt(h.peakMonthlyPercent, 0)}%`}</td>
                    <td className="py-1 pr-2 text-right">{fmt(dailyRate(h.peakMonthlyPercent), 1)}%</td>
                    <td className="py-1 text-right">{days < 2 ? `${fmt(days * 24, 1)} hours` : `${fmt(days, 1)} days`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DemoNote>
          Table: peak months from Steve H. Hanke and Nicholas Krus, “World Hyperinflations” (Cato Working Paper No. 8, 2012),
          Table 1; daily rates and doubling times recomputed here from the monthly rate. The simulation is Cagan’s model with
          adaptive expectations; money growth starts in month 3.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
