'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestGuessShare, continuousGrowth, continuousKelly, expectedGuessGrowth, kellyWithGuesses } from '@/lib/finance/kelly';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { fmt, pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const PEOPLE = 300;

/** Kelly betting when the edge has to be estimated from past returns. */
export function GuessDemo() {
  const [mu, setMu] = useState(0.05);
  const [sigma, setSigma] = useState(0.17);
  const [years, setYears] = useState(20);
  const [share, setShare] = useState(1);
  const [seed, setSeed] = useState(1);
  const people = useMemo(() => kellyWithGuesses(mu, sigma, years, share, PEOPLE, seed), [mu, sigma, years, share, seed]);
  const k = continuousKelly(mu, sigma);
  const peak = continuousGrowth(mu, sigma, k);
  const hiX = Math.max(1, k * 3);
  const over = people.filter((x) => x.growth < 0).length;
  const best = bestGuessShare(mu, sigma, years);
  const average = (s: number) => expectedGuessGrowth(mu, sigma, years, s);
  const yl = Math.max(peak * 1.3, 0.005);
  const lowest = Math.min(average(1.6), average(0), -peak * 0.5) * 1.1;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plot
          label={`${PEOPLE} investors each guess the edge from ${years} years of returns and hold ${pct(share, 0)} of the Kelly amount for their guess. ${over} of them do worse than cash.`}
          x={[0, hiX]}
          y={[-yl * 2, yl]}
          height={310}
          left={48}
          xLabel="Holding, as a multiple of wealth"
          yLabel="Growth a year above cash"
          fx={(v) => `${+v.toPrecision(3)}×`}
          fy={(v) => pct(v, 1)}
          readout={false}
          lines={[{ pts: sample((f) => continuousGrowth(mu, sigma, f), 0, hiX), color: FIN.stock, label: 'true growth of each holding', width: 2.2 }]}
          points={[
            ...people.filter((x) => x.fraction <= hiX).map((x) => ({ x: x.fraction, y: x.growth, color: x.growth >= 0 ? FIN.option : FIN.loss, r: 2.8 })),
            { x: k, y: peak, color: FIN.cash, r: 6, label: 'true Kelly' },
          ]}
        />
        <Plot
          label={`Average growth against the share of Kelly held. The best share is ${pct(best, 0)}.`}
          x={[0, 1.6]}
          y={[lowest, Math.max(peak, 0.002) * 1.15]}
          height={310}
          left={48}
          xLabel="Share of the Kelly amount you hold"
          yLabel="Average growth a year above cash"
          fx={(v) => pct(v, 0)}
          fy={(v) => pct(v, 1)}
          readout={false}
          onPick={(v) => setShare(Math.round(v * 20) / 20)}
          lines={[
            { pts: sample((s) => s * (1 - s / 2) * 2 * peak, 0, 1.6), color: FIN.actual, dash: true, label: 'if you knew the edge', width: 1.6 },
            { pts: sample(average, 0, 1.6), color: FIN.option, label: 'guessing it', width: 2.8 },
          ]}
          vRules={[{ at: best, color: FIN.cash, label: `best: ${pct(best, 0)}` }]}
          points={[{ x: share, y: average(share), color: FIN.option, r: 7 }]}
        />
      </div>
      <DemoControls>
        <StatRow>
          <DemoStat value={`${fmt(k, 2)}×`} label="true Kelly holding" tone="emerald" />
          <DemoStat value={`±${pct(sigma / Math.sqrt(years), 1)}`} label={`typical error of a guess from ${plural(years, 'year')}`} tone="amber" />
          <DemoStat value={pct(average(share), 2)} label="average growth, guessing" tone={average(share) >= 0 ? 'orange' : 'rose'} />
          <DemoStat value={`${over} of ${PEOPLE}`} label="hold so much that they do worse than cash" tone="rose" />
        </StatRow>
        <DemoCallout>
          {mu === 0 ? (
            <>There is no edge at all here, but a guess can still come out positive. Anyone who bets on it only adds risk.</>
          ) : share > best + 0.1 ? (
            <>
              The true edge is {pct(mu, 1)} a year, but {plural(years, 'year')} of returns only pins it down to about ±{pct(sigma / Math.sqrt(years), 1)}. Some guess too high and overshoot the hill. Holding {pct(best, 0)} of what the formula says would do better on average.
            </>
          ) : share < best - 0.1 ? (
            <>A cautious {pct(share, 0)} of Kelly. Few of the {PEOPLE} end on the losing side of the hill, at the price of some growth.</>
          ) : (
            <>
              This is about the best share for an edge known this badly. More years of data would push it towards 100%, slowly: it takes four times the data to halve the error.
            </>
          )}
        </DemoCallout>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>{PEOPLE} new guesses</ActionButton>
        <ControlGrid columns={2}>
          <LabeledSlider label="Share of Kelly that everyone holds" value={share} displayValue={pct(share, 0)} min={0} max={1.6} step={0.05} onValueChange={(v) => setShare(+v.toFixed(2))} tone="orange" />
          <LabeledSlider label="Years of past returns to guess from" value={years} min={1} max={200} onValueChange={setYears} tone="amber" />
          <RateSlider label="True return above cash a year" value={mu} onValue={setMu} max={0.15} step={0.005} digits={1} tone="emerald" />
          <RateSlider label="Volatility a year" value={sigma} onValue={setSigma} min={0.05} max={0.5} step={0.01} digits={0} />
        </ControlGrid>
        <DemoNote>One risky asset and cash, adjusted continuously. A holding above 1× is borrowed. The average on the right allows negative holdings when a guess is negative; the dots on the left stay at zero instead. Invented numbers, not advice on how much to hold.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
