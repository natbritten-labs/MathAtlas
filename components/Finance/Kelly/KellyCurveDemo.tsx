'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { breakEvenFraction, edge, growthRate, kellyFraction, utilityFraction } from '@/lib/finance/kelly';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, StatRow } from '../shared/controls';
import { fmt, pct, pctTick } from '../shared/format';
import { FIN } from '../shared/palette';

/** Long-run growth against the fraction of wealth staked: up to Kelly, over the hill, and into ruin. */
export function KellyCurveDemo() {
  const [p, setP] = useState(0.6);
  const [odds, setOdds] = useState(1);
  const [f, setF] = useState(0.1);
  const [a, setA] = useState(1);
  const bet = { p, odds };
  const k = kellyFraction(bet);
  const be = breakEvenFraction(bet);
  const g = growthRate(bet, f);
  const best = growthRate(bet, k);
  const mine = utilityFraction(bet, a);
  const e = edge(bet);
  // The hill fills the chart until the stake goes past it; then show every stake. One switch, so
  // dragging along the chart never chases its own axis.
  const near = Math.min(0.99, Math.max(0.3, be * 1.35));
  const hi = f > near ? 0.99 : near;
  const curve = sample((x) => Math.expm1(growthRate(bet, x)), 0, hi, 240);
  const y1 = Math.max(0.004, Math.expm1(best) * 1.25);
  const rate = Math.expm1(g);
  const bets = g > 1e-9 ? Math.LN2 / g : null;

  return (
    <DemoFrame>
      <Plot
        label={`Growth per bet against the fraction staked. Growth is highest at ${pct(k, 1)} and falls below zero beyond ${pct(be, 1)}. Staking ${pct(f, 0)} grows wealth by ${pct(rate, 2)} a bet.`}
        x={[0, hi]}
        y={[-y1 * 1.6, y1]}
        height={320}
        left={56}
        xLabel="Fraction of your money staked on every bet"
        yLabel="Long-run growth per bet"
        fx={pctTick}
        fy={(v) => pct(v, y1 < 0.01 ? 2 : 1)}
        readout={false}
        legend={false}
        onPick={(v) => setF(Math.round(v * 100) / 100)}
        areas={[
          { pts: curve.map(([x, v]) => [x, Math.max(0, v)] as [number, number]), color: 'rgba(52, 211, 153, 0.18)' },
          { pts: curve.map(([x, v]) => [x, Math.min(0, v)] as [number, number]), color: 'rgba(251, 113, 133, 0.22)' },
        ]}
        lines={[{ pts: curve, color: FIN.stock, width: 2.8 }]}
        vRules={[
          ...(k > 0 ? [{ at: k, color: FIN.cash, label: `Kelly ${pct(k, 1)}` }] : []),
          ...(be > 0 && be < hi ? [{ at: be, color: FIN.loss, label: `zero at ${pct(be, 1)}` }] : []),
          ...(mine > 0 && Math.abs(mine - k) > 0.004 && mine < hi ? [{ at: mine, color: FIN.model, label: 'your taste' }] : []),
        ]}
        points={[{ x: f, y: Math.max(rate, -1), color: FIN.option, r: 7, label: pct(rate, 2), below: true }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={pct(k, 1)} label="stake that grows fastest (Kelly)" tone="emerald" />
          <DemoStat value={pct(rate, 2)} label={`growth per bet, staking ${pct(f, 0)}`} tone={rate >= 0 ? 'orange' : 'rose'} />
          <DemoStat value={pct(f * e, 2)} label="average gain per bet" />
          <DemoStat value={bets === null ? 'never' : fmt(bets, 0)} label="bets to double, typically" tone="amber" />
        </StatRow>
        <DemoCallout>
          {e <= 0 ? (
            <>This bet has no edge: on average you {e < 0 ? `lose ${pct(-e, 1)} of every stake` : 'break even'}. The best stake is nothing, and no system of staking changes that.</>
          ) : f === 0 ? (
            <>You have an edge of {pct(e, 0)} and aren’t using it. Raise the stake.</>
          ) : f > be ? (
            <>
              Every single bet is in your favour, and you are going broke. At {pct(f, 0)} a time your average gain is {pct(f * e, 1)} a bet, but the money shrinks by {pct(-rate, 1)} a bet in the long run. A loss hurts a large stake more than a win of the same size
              repairs.
            </>
          ) : f > k * 1.05 ? (
            <>
              Past the peak. This takes more risk than staking {pct(k, 1)} and grows more slowly in the long run. Only someone who minds risk less than Kelly’s logarithm does would choose it.
            </>
          ) : f >= k * 0.95 ? (
            <>This is the Kelly stake. Nothing grows faster in the long run, and the ride is rough. With small stakes, a Kelly bettor’s chance of seeing their money halve at some point is about one half.</>
          ) : (
            <>
              Staking {fmt(f / k, 2)} of the Kelly amount gets you {pct(g / best, 0)} of its growth. The top of the hill is flat, so a somewhat smaller stake loses little growth and sheds a lot of risk.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setF(Math.round(k * 50) / 100)}>Half Kelly</ActionButton>
          <ActionButton onClick={() => setF(Math.round(k * 100) / 100)}>Kelly</ActionButton>
          <ActionButton onClick={() => setF(Math.round(Math.min(0.99, k * 2) * 100) / 100)}>Twice Kelly</ActionButton>
        </div>
        <ControlGrid columns={2}>
          <LabeledSlider label="Fraction staked" value={f} displayValue={pct(f, 0)} min={0} max={0.99} step={0.01} onValueChange={(v) => setF(+v.toFixed(2))} tone="orange" />
          <LabeledSlider label="Chance of winning" value={p} displayValue={pct(p, 0)} min={0.05} max={0.95} step={0.01} onValueChange={(v) => setP(+v.toFixed(2))} />
          <LabeledSlider label="A win pays, per $1 staked" value={odds} displayValue={`$${odds.toFixed(2)}`} min={0.25} max={10} step={0.25} onValueChange={setOdds} tone="emerald" />
          <LabeledSlider label="How much you dislike risk (1 is Kelly’s)" value={a} displayValue={fmt(a, 2)} min={0.5} max={10} step={0.25} onValueChange={setA} tone="amber" />
        </ControlGrid>
        <DemoNote>“Your taste” marks the stake that someone with constant relative risk aversion of that size would choose. At 1 it is Kelly’s.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
