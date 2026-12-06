'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { CPI_ITEMS } from '@/lib/macroeconomics/data/prices';
import { BASKET_YEARS, averageAnnualRate, basketIndex, itemRelatives, officialCpiIndex, type CpiItemKey } from '@/lib/macroeconomics/indices';
import { fmt } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Build your own consumer price index. Each slider is a share of your
 * spending in 2000; the index weights each item's real BLS price change by
 * that share, exactly as the BLS builds the CPI (a Laspeyres index). Compare
 * your inflation with the official CPI-U, and see which items drove it.
 */

type Weights = Record<CpiItemKey, number>;

const PRESETS: { name: string; weights: Weights }[] = [
  {
    name: 'Renting commuter',
    weights: { rent: 30, groceries: 12, eatingOut: 8, gasoline: 10, electricity: 4, newCars: 6, usedCars: 4, airfares: 2, medical: 8, tuition: 0, apparel: 4 },
  },
  {
    name: 'Student',
    weights: { rent: 25, groceries: 10, eatingOut: 12, gasoline: 3, electricity: 3, newCars: 0, usedCars: 3, airfares: 4, medical: 4, tuition: 30, apparel: 6 },
  },
  {
    name: 'Retiree who owns a car',
    weights: { rent: 0, groceries: 18, eatingOut: 8, gasoline: 8, electricity: 8, newCars: 8, usedCars: 0, airfares: 4, medical: 30, tuition: 0, apparel: 3 },
  },
  {
    name: 'Equal shares',
    weights: { rent: 10, groceries: 10, eatingOut: 10, gasoline: 10, electricity: 10, newCars: 10, usedCars: 10, airfares: 10, medical: 10, tuition: 10, apparel: 10 },
  },
];

const OFFICIAL = officialCpiIndex();
const LAST = BASKET_YEARS.length - 1;

export function BuildABasket() {
  const [weights, setWeights] = useState<Weights>(PRESETS[0].weights);
  const index = useMemo(() => basketIndex(weights), [weights]);
  const total = Object.values(weights).reduce((a, b) => a + b, 0);

  const contributions = CPI_ITEMS.map((it) => {
    const w = total > 0 ? weights[it.key] / total : 0;
    const rel = itemRelatives(it.key);
    return { key: it.key, label: it.label, share: w, rise: (rel[LAST] - 1) * 100, points: w * (rel[LAST] - 1) * 100 };
  }).sort((a, b) => b.points - a.points);
  const top = contributions[0];
  const yours = averageAnnualRate(index);
  const official = averageAnnualRate(OFFICIAL);

  const lines = useMemo(
    () => [
      { pts: BASKET_YEARS.map((y, i) => [y, OFFICIAL[i]] as [number, number]), color: ECON.actual, label: 'official CPI-U' },
      { pts: BASKET_YEARS.map((y, i) => [y, index[i]] as [number, number]), color: ECON.inflation, label: 'your basket', width: 3 },
    ],
    [index]
  );

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[BASKET_YEARS[0], BASKET_YEARS[LAST]]}
        yLabel="Price index, 2000 = 100"
        hLines={[{ y: 100, color: ECON.muted }]}
        height={280}
        ariaLabel={`Your basket's price index against the official CPI, 2000 to ${BASKET_YEARS[LAST]}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(yours, 2)}%`} label="your average inflation a year" tone="rose" />
          <DemoStat value={`${fmt(official, 2)}%`} label="official CPI-U a year" />
          <DemoStat value={`$${fmt(index[LAST], 0)}`} label={`what $100 of your 2000 basket costs in ${BASKET_YEARS[LAST]}`} tone="rose" />
          <DemoStat value={`${fmt(top.rise, 0)}%`} label={`${top.label.toLowerCase()} since 2000`} tone="amber" />
        </div>
        <DemoCallout>
          {total <= 0 ? (
            'Your basket is empty. Give some weight to at least one item.'
          ) : (
            <>
              Your prices rose {fmt(yours, 2)}% a year against {fmt(official, 2)}% for the official CPI
              {Math.abs(yours - official) < 0.15 ? ', almost exactly the national average' : yours > official ? ', so the headline figure understates your inflation' : ', so the headline figure overstates yours'}.
              The biggest contributor is {top.label.toLowerCase()}, which adds {fmt(top.points, 0)} of your {fmt(index[LAST] - 100, 0)}{' '}
              points.{' '}
              {weights.tuition > 15 ? 'Tuition and childcare prices have more than doubled since 2000.' : weights.medical > 20 ? 'Medical services have risen far faster than the average.' : ''}
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => setWeights(p.weights)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {CPI_ITEMS.map((it) => (
            <LabeledSlider
              key={it.key}
              label={`${it.label} (${fmt((itemRelatives(it.key)[LAST] - 1) * 100, 0)}%)`}
              value={weights[it.key]}
              displayValue={`${fmt(total > 0 ? (100 * weights[it.key]) / total : 0, 0)}%`}
              min={0}
              max={40}
              step={1}
              onValueChange={(v) => setWeights((w) => ({ ...w, [it.key]: v }))}
            />
          ))}
        </div>
        <DemoNote>
          Each label shows that item’s price change from 2000 to {BASKET_YEARS[LAST]}; the right-hand figure is its share of your
          basket. Source: BLS CPI-U item indexes (annual averages of seasonally adjusted monthly values), via FRED. Weights are
          spending shares in the base year and stay fixed, as in the official CPI between its weight updates.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
