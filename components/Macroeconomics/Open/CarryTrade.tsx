'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { carryTrade, uipDepreciation } from '@/lib/macroeconomics/open';
import { fmt, intLabel, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Uncovered interest parity says a high-interest currency should be
 * expected to fall by exactly the interest gap, so borrowing cheap yen to
 * buy high-yielding Australian dollars should earn nothing on average. In
 * practice high-yield currencies have, on average, not fallen enough: the
 * forward premium puzzle. The catch is the crash.
 */

const MONTHS = 120;
const RUNS = 30;

export function CarryTrade() {
  const [funding, setFunding] = useState(0.5);
  const [target, setTarget] = useState(6);
  const [parity, setParity] = useState(0.2);
  const [volatility, setVolatility] = useState(6);
  const [crash, setCrash] = useState(1);
  const [seed, setSeed] = useState(1);

  const s = { fundingRate: funding, targetRate: target, volatility, parity, crashChance: crash, crashSize: 15, months: MONTHS };
  const runs = useMemo(() => Array.from({ length: RUNS }, (_, k) => carryTrade({ ...s, seed: seed * 100 + k })), [funding, target, parity, volatility, crash, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const finals = runs.map((r) => r.finalReturn).sort((x, y) => x - y);
  const median = finals[Math.floor(RUNS / 2)];
  const losers = finals.filter((x) => x < 0).length;
  const worstMonth = Math.min(...runs.map((r) => r.worstMonth));
  const uip = uipDepreciation(target, funding);
  const lines = runs.map((r, k) => ({
    pts: r.path.map((w, m) => [m / 12, w] as [number, number]),
    color: k === 0 ? ECON.money : 'rgba(52,211,153,0.16)',
    label: k === 0 ? 'one carry trader' : 'other runs',
    width: k === 0 ? 2.4 : 1,
    quiet: k > 0,
  }));
  const yMax = Math.min(600, Math.max(200, Math.ceil(Math.max(...runs.flatMap((r) => r.path)) / 50) * 50));

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[0, MONTHS / 12]}
        yRange={[0, yMax]}
        xLabel="Years"
        yLabel="Value of $100 staked"
        xFormat={intLabel}
        recessions={false}
        hLines={[{ y: 100, color: 'rgba(226,232,240,0.35)', label: 'stake' }]}
        hoverLabel={(x) => `year ${fmt(x, 1)}`}
        digits={0}
        height={290}
        ariaLabel={`Thirty simulated carry trades over ten years; median result ${fmt(median, 0)}%.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(target - funding, 1)} pts`} label="interest you collect a year" tone="emerald" />
          <DemoStat value={`${fmt(uip, 1)}%`} label="fall a year UIP predicts" tone="violet" />
          <DemoStat value={`${signed(median, 0)}%`} label="median 10-year return" tone={median >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={`${losers} / ${RUNS}`} label={`runs that lost money (worst month ${fmt(worstMonth, 0)}%)`} alarming={losers > RUNS / 3} />
        </div>
        <DemoCallout>
          {target <= funding
            ? `Here you borrow at ${fmt(funding, 1)}% and invest at only ${fmt(target, 1)}%, so the trade pays interest instead of collecting it; parity predicts the currency you buy should rise to compensate. The median run ends ${signed(median, 0)}%. A carry trade runs the other way: borrow where rates are low.`
            : parity > 1.05
            ? `If the target currency falls ${fmt(parity * 100, 0)}% as much as parity predicts, its fall more than cancels the interest gap, and the carry trade loses on average: the median run ends ${signed(median, 0)}%.`
            : parity >= 0.95
            ? `With parity holding fully, the target currency falls ${fmt(uip, 1)}% a year on average, exactly cancelling the interest gap. The carry trade earns nothing on average, just risk. This is uncovered interest parity, and on average it fails in the data.`
            : `If the target currency falls only ${fmt(parity * 100, 0)}% as much as parity predicts, borrowing at ${fmt(funding, 1)}% to invest at ${fmt(target, 1)}% earns a steady premium: the median run ends ${signed(median, 0)}%. ${crash > 0 ? `But crashes, here a ${fmt(crash, 1)}% chance each month of a 15% drop, wipe out years of gains at once. Carry trades “go up by the stairs and down by the elevator”; in 2008 the Australian dollar lost nearly half its value against the yen between July and October.` : 'With no crash risk this looks like free money, which is why the crash risk matters.'}`}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setFunding(0.5), setTarget(6.5), setParity(0.2), setCrash(1))}>Yen to Aussie dollar, 2007</ActionButton>
          <ActionButton onClick={() => setParity(1)}>Parity holds</ActionButton>
          <ActionButton onClick={() => setSeed((x) => x + 1)}>New runs</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Rate where you borrow" value={funding} displayValue={`${fmt(funding, 1)}%`} min={-1} max={10} step={0.1} onValueChange={setFunding} tone="violet" />
          <LabeledSlider label="Rate where you invest" value={target} displayValue={`${fmt(target, 1)}%`} min={-1} max={15} step={0.1} onValueChange={setTarget} tone="emerald" />
          <LabeledSlider label="Share of parity that holds" value={parity} displayValue={fmt(parity, 2)} min={0} max={1.5} step={0.05} onValueChange={setParity} tone="amber" />
          <LabeledSlider label="Currency volatility" value={volatility} displayValue={`${fmt(volatility, 0)}% a year`} min={0} max={30} step={1} onValueChange={setVolatility} />
          <LabeledSlider label="Monthly crash chance" value={crash} displayValue={`${fmt(crash, 1)}%`} min={0} max={5} step={0.1} onValueChange={setCrash} tone="rose" />
        </div>
        <DemoNote>
          An illustration of the theory, not a trading strategy or investment advice. Simulated, unleveraged: each month earns the interest gap plus the currency’s move (an average move, crashes included, of −parity × gap, plus noise and
          occasional 15% crashes). Uncovered interest parity: expected depreciation = (1 + i)/(1 + i*) − 1. Eugene Fama (1984) found
          high-interest currencies tended, if anything, to rise.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
