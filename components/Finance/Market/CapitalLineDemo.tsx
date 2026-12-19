'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fundMoments, longOnlyFrontier, tangency } from '@/lib/finance/portfolio';
import { Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { fmt, pct, pctTick } from '../shared/format';
import { FIN } from '../shared/palette';

const KEYS = ['stocks', 'small', 'international', 'bonds'] as const;
const NAMES = ['large US', 'smaller US', 'international', 'US bonds'];
const COLORS = [FIN.stock, FIN.option, FIN.pink, FIN.bond];
const { means, cov } = fundMoments(KEYS);
const FRONTIER = longOnlyFrontier(means, cov, 300);

/** Add a risk-free asset and the curved frontier becomes a straight line touching it at one portfolio. */
export function CapitalLineDemo() {
  const [rf, setRf] = useState(0.02);
  const [risky, setRisky] = useState(0.6);
  const t = tangency(FRONTIER, rf);
  const slope = (t.mean - rf) / t.sd;
  const mine = { sd: risky * t.sd, mean: rf + risky * (t.mean - rf) };
  // Room for the point at 200%, whichever portfolio the line touches.
  const xMax = Math.max(0.2, 2 * t.sd * 1.08);
  const yMax = Math.max(0.14, (rf + 2 * (t.mean - rf)) * 1.08);
  // The frontier portfolio with the same risk, for comparison.
  const upper = FRONTIER.filter((p) => p.mean >= FRONTIER.reduce((a, b) => (b.sd < a.sd ? b : a)).mean);
  const same = upper.reduce((a, b) => (Math.abs(b.sd - mine.sd) < Math.abs(a.sd - mine.sd) ? b : a));
  const gain = Math.abs(same.sd - mine.sd) < 0.003 ? mine.mean - same.mean : null;

  return (
    <DemoFrame>
      <Plot
        label={`Safe rate ${pct(rf, 1)}. The line touches the frontier at a portfolio with return ${pct(t.mean, 1)} and risk ${pct(t.sd, 1)}. With ${pct(risky, 0)} in it, you expect ${pct(mine.mean, 1)} at a risk of ${pct(mine.sd, 1)}.`}
        x={[0, xMax]}
        y={[0, yMax]}
        height={330}
        xLabel="Risk (standard deviation of a year’s return)"
        yLabel="Expected return a year"
        fx={pctTick}
        fy={pctTick}
        readout={false}
        onPick={(v) => setRisky(Math.max(0, Math.min(2, Math.round((v / t.sd) * 20) / 20)))}
        lines={[
          { pts: FRONTIER.map((p) => [p.sd, p.mean] as [number, number]), color: FIN.model, label: 'funds only', width: 2.2 },
          { pts: [[0, rf], [xMax, rf + slope * xMax]], color: FIN.cash, label: 'with a safe asset', width: 2.8 },
        ]}
        points={[
          { x: 0, y: rf, color: FIN.cash, label: 'safe rate' },
          { x: t.sd, y: t.mean, color: FIN.model, hollow: true, r: 6, label: 'tangency' },
          { x: mine.sd, y: mine.mean, color: FIN.stock, r: 7, label: 'you', below: true },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={pct(mine.mean, 1)} label="expected return" tone="emerald" />
          <DemoStat value={pct(mine.sd, 1)} label="risk" />
          <DemoStat value={fmt(slope, 2)} label="extra return per unit of risk (Sharpe ratio)" tone="emerald" />
          <DemoStat value={risky <= 1 ? pct(1 - risky, 0) : `−${pct(risky - 1, 0)}`} label={risky <= 1 ? 'in the safe asset' : 'in the safe asset: you are borrowing'} tone={risky > 1 ? 'rose' : 'amber'} />
        </StatRow>
        <div className="text-xs">
          <div className="mb-1 text-muted-foreground">The tangency portfolio holds</div>
          <div className="flex h-6 overflow-hidden rounded" role="img" aria-label={`Tangency portfolio: ${NAMES.map((n, i) => `${n} ${pct(t.weights[i], 0)}`).join(', ')}`}>
            {t.weights.map((w, i) =>
              w > 0.002 ? (
                <span key={NAMES[i]} style={{ width: `${w * 100}%`, background: COLORS[i] }} className="flex items-center justify-center overflow-hidden whitespace-nowrap font-mono text-[11px] text-slate-950">
                  {w > 0.22 ? `${NAMES[i]} ${pct(w, 0)}` : w > 0.1 ? pct(w, 0) : ''}
                </span>
              ) : null
            )}
          </div>
        </div>
        <DemoCallout>
          {risky > 1 ? (
            <>You borrow {pct(risky - 1, 0)} of your wealth at the safe rate and put it all in the tangency portfolio. That reaches returns above the portfolio’s own, with risk to match. In reality borrowing costs more than the safe rate, so the line bends down here.</>
          ) : risky === 0 ? (
            <>Everything is in the safe asset. Move along the green line by putting some of it into the tangency portfolio.</>
          ) : (
            <>
              {pct(risky, 0)} in the tangency portfolio and {pct(1 - risky, 0)} safe.{' '}
              {gain !== null && gain > 0.0005 ? `At the same risk, the best mix of funds alone would be expected to return ${pct(gain, 1)} less. ` : ''}
              In this model the cautious and the bold hold the same risky portfolio. Only the amount changes.
            </>
          )}
        </DemoCallout>
        <ControlGrid columns={2}>
          <RateSlider label="Safe rate a year" value={rf} onValue={setRf} max={0.05} step={0.001} digits={1} tone="emerald" />
          <LabeledSlider label="Your money in the tangency portfolio" value={risky} displayValue={pct(risky, 0)} min={0} max={2} step={0.05} onValueChange={(v) => setRisky(+v.toFixed(2))} />
        </ControlGrid>
        <DemoNote>The funds’ average returns, risks and correlations are those recorded from June 2003 to March 2023, with no short sales. The recorded averages would not have been known in advance.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
