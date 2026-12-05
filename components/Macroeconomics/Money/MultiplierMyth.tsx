'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { MONETARY_BASE_M, M2_M } from '@/lib/macroeconomics/data/money';
import { multiplierRounds, observedMultiplier } from '@/lib/macroeconomics/banking';
import { endYear, formatDate, valueAt } from '@/lib/macroeconomics/series';
import { fmt } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * The textbook money multiplier against what actually happened. On the
 * left, a deposit is lent, redeposited and lent again, keeping a reserve
 * fraction each time, and the total approaches 1/(reserve ratio). On the
 * right, the actual ratio of M2 to the monetary base: steady-ish until 2008,
 * then it collapsed as the Fed created trillions of reserves that banks
 * simply held.
 */

const OBSERVED = observedMultiplier();
const END = endYear(OBSERVED);

export function MultiplierMyth() {
  const [rr, setRr] = useState(0.1);
  const [cash, setCash] = useState(0.05);
  const [t, setT] = useState(2007 + 7 / 12);

  const rounds = useMemo(() => multiplierRounds(100, rr, cash, 40), [rr, cash]);
  const roundLines = useMemo(
    () => [{ pts: rounds.cumulative.map((v, k) => [k + 1, v] as [number, number]), color: ECON.money, label: 'deposits created so far' }],
    [rounds]
  );
  const obsLines = useMemo(() => [{ pts: seriesPts(OBSERVED), color: ECON.money, label: 'M2 ÷ monetary base' }], []);
  const actual = valueAt(OBSERVED, t);
  const base = valueAt(MONETARY_BASE_M, t);
  const m2 = valueAt(M2_M, t);
  const limit = rounds.limit;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <TimeChart
          lines={roundLines}
          xRange={[1, 40]}
          xLabel="Round of lending"
          yRange={[0, Math.min(2200, Math.max(200, limit * 1.1))]}
          recessions={false}
          hLines={[{ y: limit, color: ECON.counterfactual, label: `limit ${fmt(limit, 0)}` }]}
          hoverLabel={(x) => `round ${Math.round(x)}`}
          digits={0}
          legend={false}
          height={260}
          ariaLabel={`Textbook multiplier rounds converging to ${fmt(limit, 0)} from a deposit of 100.`}
        />
        <div className="border-t md:border-l md:border-t-0">
          <TimeChart
            lines={obsLines}
            xRange={[1959, END]}
            yRange={[0, 14]}
            yLabel="Ratio"
            vLines={[
              { x: 2008 + 10 / 12, color: ECON.rate, label: 'QE begins' },
              { x: 2020 + 2 / 12, color: ECON.inflation, label: 'reserve req. → 0' },
            ]}
            onPick={(x) => setT(Math.floor(x * 12) / 12)}
            hoverLabel={(x) => formatDate(Math.floor(x * 12) / 12, 12)}
            digits={2}
            legend={false}
            height={260}
            ariaLabel="The ratio of M2 to the monetary base since 1959."
          />
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`×${fmt(limit / 100, 1)}`} label="textbook multiplier" tone="emerald" />
          <DemoStat value={actual === null ? '–' : `×${fmt(actual, 2)}`} label={`actual M2 ÷ base, ${formatDate(t, 12)}`} tone="amber" />
          <DemoStat value={base === null ? '–' : `$${fmt(base / 1000, 2)}tn`} label="monetary base" tone="violet" />
          <DemoStat value={m2 === null ? '–' : `$${fmt(m2 / 1000, 1)}tn`} label="M2" tone="emerald" />
        </div>
        <DemoCallout>
          With a {fmt(rr * 100, 0)}% reserve ratio and {fmt(cash * 100, 0)}% of each loan kept as cash, the textbook says every
          dollar of base money supports {fmt(limit / 100, 1)} dollars of deposits.{' '}
          {t < 2008.6
            ? `In ${formatDate(t, 12)} the actual ratio was ${actual === null ? '–' : fmt(actual, 1)}, not far off. But it was never a fixed number, and it moved with interest rates and the public’s taste for cash.`
            : `But in ${formatDate(t, 12)} the actual ratio was ${actual === null ? '–' : fmt(actual, 1)}. The Fed multiplied the base after 2008, and broad money did not follow: banks held the new reserves. Since March 2020 the reserve requirement has been zero, so the textbook multiplier would be infinite.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Reserve ratio" value={rr} displayValue={`${fmt(rr * 100, 0)}%`} min={0.02} max={0.5} step={0.01} onValueChange={setRr} tone="emerald" />
          <LabeledSlider label="Share of each loan kept as cash" value={cash} displayValue={`${fmt(cash * 100, 0)}%`} min={0} max={0.5} step={0.01} onValueChange={setCash} />
        </div>
        <DemoNote>
          Source: Federal Reserve Board, H.6 (M2SL) and H.3 (BOGMBASE), via FRED. Click the right-hand chart to read any month.
          The left chart starts from a deposit of 100.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
