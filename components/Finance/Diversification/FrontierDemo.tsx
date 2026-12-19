'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fundMoments, longOnlyFrontier, longOnlyWeights, portfolioPoint } from '@/lib/finance/portfolio';
import { Plot } from '../shared/Plot';
import { RateSlider, StatRow } from '../shared/controls';
import { pct, pctTick } from '../shared/format';
import { FIN } from '../shared/palette';

const FUNDS = [
  { key: 'stocks', name: 'large US', color: FIN.stock, tone: undefined },
  { key: 'small', name: 'smaller US', color: FIN.option, tone: 'orange' },
  { key: 'international', name: 'international', color: FIN.pink, tone: 'fuchsia' },
  { key: 'bonds', name: 'US bonds', color: FIN.bond, tone: 'cyan' },
] as const;
const RECORD = fundMoments(FUNDS.map((f) => f.key));
const ROUNDED = RECORD.means.map((m) => Math.round(m * 1000) / 1000);

/** Four real funds: your mix against the efficient frontier, with the expected returns yours to change. */
export function FrontierDemo() {
  const [raw, setRaw] = useState([25, 25, 25, 25]);
  const [means, setMeans] = useState(ROUNDED);
  const total = raw.reduce((a, b) => a + b, 0);
  const weights = total > 0 ? raw.map((x) => x / total) : [0.25, 0.25, 0.25, 0.25];
  const frontier = useMemo(() => longOnlyFrontier(means, RECORD.cov, 60), [means]);
  const mine = portfolioPoint(weights, means, RECORD.cov);
  const same = useMemo(() => longOnlyWeights(mine.mean, means, RECORD.cov), [mine.mean, means]);
  const better = same ? portfolioPoint(same, means, RECORD.cov) : mine;
  const least = frontier.reduce((a, b) => (b.sd < a.sd ? b : a));
  const gap = mine.sd - better.sd;
  const changed = means.some((m, i) => m !== ROUNDED[i]);
  const unused = same ? FUNDS.filter((_, i) => same[i] < 0.005) : [];

  return (
    <DemoFrame>
      <Plot
        label={`Your mix: expected return ${pct(mine.mean, 1)} and risk ${pct(mine.sd, 1)}. The efficient mix with the same return has a risk of ${pct(better.sd, 1)}.`}
        x={[0, 0.22]}
        y={[0, Math.max(0.13, Math.max(...means) + 0.015)]}
        height={330}
        xLabel="Risk (standard deviation of a year’s return)"
        yLabel="Expected return a year"
        fx={pctTick}
        fy={pctTick}
        readout={false}
        lines={[
          { pts: frontier.filter((p) => p.mean <= least.mean).map((p) => [p.sd, p.mean] as [number, number]), color: FIN.model, dash: true, width: 1.4 },
          { pts: frontier.filter((p) => p.mean >= least.mean).map((p) => [p.sd, p.mean] as [number, number]), color: FIN.model, label: 'efficient frontier', width: 2.8 },
        ]}
        points={[
          ...FUNDS.map((f, i) => ({ x: Math.sqrt(RECORD.cov[i][i]), y: means[i], color: f.color, label: f.key === 'international' ? 'overseas' : f.name, below: f.key === 'stocks' })),
          { x: better.sd, y: better.mean, color: FIN.model, hollow: true },
          { x: mine.sd, y: mine.mean, color: FIN.cash, r: 7, label: 'your mix', below: true },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={pct(mine.mean, 1)} label="expected return of your mix" tone="emerald" />
          <DemoStat value={pct(mine.sd, 1)} label="risk of your mix" tone="emerald" />
          <DemoStat value={pct(better.sd, 1)} label="least risk for the same return" tone="amber" />
          <DemoStat value={pct(least.sd, 1)} label="least risk of any mix" tone="amber" />
        </StatRow>
        <div className="space-y-2 text-xs">
          {[
            { name: 'Your mix', w: weights },
            { name: 'Efficient mix, same return', w: same ?? weights },
          ].map((row) => (
            <div key={row.name}>
              <div className="mb-1 text-muted-foreground">{row.name}</div>
              <div className="flex h-6 overflow-hidden rounded" role="img" aria-label={`${row.name}: ${FUNDS.map((f, i) => `${f.name} ${pct(row.w[i], 0)}`).join(', ')}`}>
                {FUNDS.map((f, i) =>
                  row.w[i] > 0.002 ? (
                    <span key={f.key} style={{ width: `${row.w[i] * 100}%`, background: f.color }} className="flex items-center justify-center overflow-hidden font-mono text-[11px] text-slate-950">
                      {row.w[i] > 0.1 ? pct(row.w[i], 0) : ''}
                    </span>
                  ) : null
                )}
              </div>
            </div>
          ))}
        </div>
        <DemoCallout>
          {gap < 0.0015 && mine.mean < least.mean - 0.0005 ? (
            <>Nothing else gives this return for less risk, yet your mix is on the dashed lower edge: the least risky mix of all is expected to return more.</>
          ) : gap < 0.0015 ? (
            <>Your mix is on the frontier. With these inputs, nothing else gives the same return for less risk.</>
          ) : (
            <>
              Another mix of the same funds would have the same expected return with {(gap * 100).toFixed(1)} points less risk.{' '}
              {unused.length > 0 && `It holds nothing in ${unused.map((f) => f.name).join(' or ')}. `}
            </>
          )}{' '}
          {changed
            ? 'You changed what the funds are expected to return, and the efficient mix moved with it. Its answer is only as good as those guesses.'
            : 'These returns are the record of 2003 to 2023, known only afterwards. Nudge one of them by a point or two below and watch the efficient mix lurch.'}
        </DemoCallout>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-3" role="group" aria-label="Your mix">
            <p className="text-xs font-semibold text-foreground">Your mix, in parts</p>
            {FUNDS.map((f, i) => (
              <LabeledSlider
                key={f.key}
                label={f.name}
                value={raw[i]}
                displayValue={`${raw[i]} (${pct(weights[i], 0)})`}
                min={0}
                max={100}
                step={5}
                tone={f.tone}
                onValueChange={(v) => setRaw((r) => (r.reduce((a, b) => a + b, 0) - r[i] + v > 0 ? r.map((x, j) => (j === i ? v : x)) : r))}
              />
            ))}
          </div>
          <div className="space-y-3" role="group" aria-label="Expected returns">
            <p className="text-xs font-semibold text-foreground">What you expect each to return</p>
            {FUNDS.map((f, i) => (
              <RateSlider key={f.key} label={f.name} value={means[i]} onValue={(v) => setMeans((ms) => ms.map((m, j) => (j === i ? v : m)))} min={0} max={0.16} step={0.001} digits={1} tone={f.tone} />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {same && <ActionButton onClick={() => setRaw(same.map((x) => Math.round(x * 100)))}>Use the efficient mix</ActionButton>}
          {changed && <ActionButton onClick={() => setMeans(ROUNDED)}>Back to the record</ActionButton>}
        </div>
        <DemoNote>
          Monthly returns from June 2003 to March 2023 of four index funds in the Thrift Savings Plan (C, S, I and F), a retirement plan for US government employees, scaled to a year. Risks and correlations are as recorded. No short sales. A
          picture of one past, not a guide to what to hold.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
