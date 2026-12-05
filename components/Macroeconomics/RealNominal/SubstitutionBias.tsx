'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { cesQuantities, substitutionPath } from '@/lib/macroeconomics/indices';
import { fmt } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Substitution bias. Beef gets dearer every year while chicken stays put,
 * and shoppers switch toward chicken by as much as their elasticity of
 * substitution says. A fixed-basket (Laspeyres) index keeps pricing the old
 * beef-heavy basket and overstates the cost of living; a current-basket
 * (Paasche) index understates it; a chained Fisher index, updated every
 * year, tracks the true cost of staying as well off.
 */

const YEARS = 15;
const LAS = '#fb7185';
const PAA = '#38bdf8';
const FIS = '#fde68a';
const TRUE = '#e2e8f0';

export function SubstitutionBias() {
  const [beefRise, setBeefRise] = useState(8);
  const [sigma, setSigma] = useState(1.5);
  const [beefShare, setBeefShare] = useState(0.5);

  const r = useMemo(() => {
    const prices = Array.from({ length: YEARS + 1 }, (_, t) => [Math.pow(1 + beefRise / 100, t), 1]);
    return { path: substitutionPath(prices, [beefShare, 1 - beefShare], sigma), prices };
  }, [beefRise, sigma, beefShare]);

  const lines = useMemo(() => {
    const xs = Array.from({ length: YEARS + 1 }, (_, t) => t);
    const mk = (ys: number[]) => xs.map((x, i) => [x, ys[i]] as [number, number]);
    return [
      { pts: mk(r.path.laspeyres), color: LAS, label: 'fixed basket (Laspeyres)' },
      { pts: mk(r.path.paasche), color: PAA, label: 'current basket (Paasche)' },
      { pts: mk(r.path.chainedFisher), color: FIS, label: 'chained Fisher', dash: [6, 4] },
      { pts: mk(r.path.trueCost), color: TRUE, label: 'true cost of living', width: 3 },
    ];
  }, [r]);

  const last = YEARS;
  const rate = (v: number) => (Math.pow(v / 100, 1 / YEARS) - 1) * 100;
  const bias = rate(r.path.laspeyres[last]) - rate(r.path.trueCost[last]);
  const q0 = cesQuantities(r.prices[0], [beefShare, 1 - beefShare], sigma, 1);
  const q1 = cesQuantities(r.prices[last], [beefShare, 1 - beefShare], sigma, 1);
  const beefSpend0 = (q0[0] * r.prices[0][0]) / (q0[0] * r.prices[0][0] + q0[1]);
  const beefSpend1 = (q1[0] * r.prices[last][0]) / (q1[0] * r.prices[last][0] + q1[1]);

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[0, YEARS]}
        xLabel="Years"
        yLabel="Cost of living, year 0 = 100"
        recessions={false}
        hoverLabel={(x) => `year ${Math.round(x)}`}
        height={280}
        ariaLabel="Four price indexes for a beef-and-chicken basket as beef gets dearer."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(rate(r.path.laspeyres[last]), 2)}%`} label="fixed-basket inflation a year" tone="rose" />
          <DemoStat value={`${fmt(rate(r.path.trueCost[last]), 2)}%`} label="true cost-of-living inflation" />
          <DemoStat value={`${fmt(rate(r.path.chainedFisher[last]), 2)}%`} label="chained Fisher" tone="amber" />
          <DemoStat value={`${fmt(bias, 2)} pts`} label="substitution bias a year" alarming={bias > 0.3} />
        </div>
        <DemoCallout>
          {sigma < 0.05 ? (
            <>With no substitution at all, shoppers buy the same basket whatever happens, so every index agrees: there is no bias to correct.</>
          ) : (
            <>
              Beef’s share of spending moves from {fmt(beefSpend0 * 100, 0)}% to {fmt(beefSpend1 * 100, 0)}% as shoppers{' '}
              {sigma > 1 ? 'switch heavily to chicken' : sigma < 1 ? 'cut back on beef a little but spend more on it' : 'keep spending shares fixed'}.
              The fixed basket keeps pricing the old beef-heavy shop and overstates inflation by {fmt(bias, 2)} points a year;
              chaining the index each year removes almost all of the bias.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Beef price rise a year" value={beefRise} displayValue={`${fmt(beefRise, 0)}%`} min={0} max={20} step={1} onValueChange={setBeefRise} tone="rose" />
          <LabeledSlider label="Elasticity of substitution σ" value={sigma} displayValue={fmt(sigma, 2)} min={0} max={4} step={0.05} onValueChange={setSigma} />
          <LabeledSlider label="Beef’s starting share of spending" value={beefShare} displayValue={`${fmt(beefShare * 100, 0)}%`} min={0.1} max={0.9} step={0.05} onValueChange={setBeefShare} />
        </div>
        <DemoNote>
          Shoppers have CES preferences with elasticity σ (0: always the same basket; 1: fixed spending shares; above 1: free
          switching). The true cost of living is the exact price of staying on the same indifference curve.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
