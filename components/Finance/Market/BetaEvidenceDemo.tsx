'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { BETA_PORTFOLIOS, impliedMarketPremium } from '@/lib/finance/portfolio';
import { average, covariance } from '@/lib/finance/returns';
import { Plot } from '../shared/Plot';
import { StatRow } from '../shared/controls';
import { fmt } from '../shared/format';
import { FIN } from '../shared/palette';

const PREMIUM = impliedMarketPremium();
const betas = BETA_PORTFOLIOS.map((p) => p.beta);
const excess = BETA_PORTFOLIOS.map((p) => p.excess);
const SLOPE = covariance(betas, excess) / covariance(betas, betas);
const CUT = average(excess) - SLOPE * average(betas);
const sharpe = (p: (typeof BETA_PORTFOLIOS)[number]) => (p.excess * 12) / p.vol;

/** Ten portfolios of US stocks sorted by beta, against the line the CAPM predicts. */
export function BetaEvidenceDemo() {
  const [view, setView] = useState<'return' | 'ratio'>('return');
  const [picked, setPicked] = useState(0);
  const p = BETA_PORTFOLIOS[picked];
  const predicted = PREMIUM * p.beta;
  const ret = view === 'return';

  return (
    <DemoFrame>
      <Plot
        label={
          ret
            ? `Average monthly return above bills of ten portfolios sorted by beta, 1926 to 2012. The returns are nearly level; the CAPM predicts a line of slope ${fmt(PREMIUM, 2)}.`
            : 'Return per unit of risk of the ten portfolios: it falls steadily as beta rises.'
        }
        x={[0, 2.1]}
        y={ret ? [0, 1.35] : [0, 0.8]}
        height={330}
        xLabel="Beta of the portfolio"
        yLabel={ret ? 'Average return above bills, % a month' : 'Return above bills per unit of risk, a year'}
        fy={(v) => fmt(v, 2)}
        readout={false}
        onPick={(v) => setPicked(betas.reduce((best, b, i) => (Math.abs(b - v) < Math.abs(betas[best] - v) ? i : best), 0))}
        lines={
          ret
            ? [
                { pts: [[0, 0], [2.1, 2.1 * PREMIUM]], color: FIN.model, dash: true, label: 'what the CAPM predicts' },
                { pts: [[0.6, CUT + SLOPE * 0.6], [1.95, CUT + SLOPE * 1.95]], color: FIN.stock, label: 'line through the portfolios' },
              ]
            : [{ pts: BETA_PORTFOLIOS.map((q) => [q.beta, sharpe(q)] as [number, number]), color: FIN.stock, label: 'ten portfolios' }]
        }
        points={BETA_PORTFOLIOS.map((q, i) => ({ x: q.beta, y: ret ? q.excess : sharpe(q), color: i === picked ? FIN.option : FIN.stock, r: i === picked ? 7 : 5 }))}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={fmt(p.beta, 2)} label={`beta of portfolio ${picked + 1} of 10`} tone="orange" />
          <DemoStat value={`${fmt(p.excess, 2)}%`} label="average return above bills, a month" tone="orange" />
          <DemoStat value={`${fmt(predicted, 2)}%`} label="what the CAPM predicts" tone="amber" />
          <DemoStat value={fmt(sharpe(p), 2)} label="yearly return per unit of risk" />
        </StatRow>
        <DemoCallout>
          {ret ? (
            p.excess > predicted + 0.1 ? (
              <>
                Portfolio {picked + 1} earned {fmt(p.excess - predicted, 2)} points a month more than its beta called for. Across all ten, one more unit of beta brought about {fmt(SLOPE, 2)} points a month, where the theory says {fmt(PREMIUM, 2)}.
              </>
            ) : (
              <>
                Portfolio {picked + 1} earned {p.excess < predicted - 0.05 ? 'less than' : 'about what'} its beta called for. The riskiest shares were not paid much more than the safest: the purple line is nearly flat.
              </>
            )
          ) : (
            <>For the risk they carried, low-beta shares paid best: {fmt(sharpe(BETA_PORTFOLIOS[0]), 2)} a year per unit of risk for the first portfolio, {fmt(sharpe(BETA_PORTFOLIOS[9]), 2)} for the last. A world that obeyed the CAPM would not look like this.</>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Show"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'return', label: 'Average return' },
            { value: 'ratio', label: 'Return per unit of risk' },
          ]}
        />
        <LabeledSlider label="Portfolio" value={picked + 1} displayValue={`${picked + 1} of 10`} min={1} max={10} onValueChange={(v) => setPicked(v - 1)} tone="orange" />
        <DemoNote>
          US stocks sorted into ten groups by their estimated beta, January 1926 to March 2012, from Table 3 of Andrea Frazzini and Lasse Heje Pedersen, “Betting against beta”, Journal of Financial Economics 111 (2014). The dashed line’s slope is
          the market’s return implied by the paper’s own figures.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
