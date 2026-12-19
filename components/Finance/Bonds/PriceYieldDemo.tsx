'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bondPrice, estimatedChange, modifiedDuration } from '@/lib/finance/bonds';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { pct, pctTick, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const MAX = 0.15;

/** A bond's price against its yield, with the straight line of duration and the curve of convexity. */
export function PriceYieldDemo() {
  const [coupon, setCoupon] = useState(0.04);
  const [years, setYears] = useState(30);
  const [from, setFrom] = useState(0.04);
  const [to, setTo] = useState(0.06);
  const [estimate, setEstimate] = useState<'line' | 'curve'>('line');
  const bond = { coupon, years };
  const p0 = bondPrice(bond, from);
  const p1 = bondPrice(bond, to);
  const actual = p1 / p0 - 1;
  const guess = estimatedChange(bond, from, to - from, estimate === 'curve');
  const top = bondPrice(bond, 0);
  const dp = (p: number) => `${p.toFixed(2)}`;

  return (
    <DemoFrame>
      <Plot
        label={`Price of a ${years}-year bond with a ${pct(coupon, 2)} coupon. At a yield of ${pct(from, 2)} it costs ${dp(p0)}; at ${pct(to, 2)}, ${dp(p1)}.`}
        x={[0, MAX]}
        y={[0, top * 1.05]}
        height={320}
        xLabel="Yield a year"
        yLabel="Price per $100 of face value"
        fx={pctTick}
        fy={(v) => `$${v}`}
        readX={(v) => pct(v, 2)}
        readY={(v) => `$${v.toFixed(2)}`}
        onPick={(v) => setTo(Math.round(v * 400) / 400)}
        lines={[
          { pts: sample((y) => bondPrice(bond, y), 0, MAX), color: FIN.bond, label: 'price', width: 2.8 },
          {
            pts: sample((y) => p0 * (1 + estimatedChange(bond, from, y - from, estimate === 'curve')), 0, MAX),
            color: FIN.model,
            label: estimate === 'curve' ? 'estimate from duration and convexity' : 'estimate from duration',
            dash: true,
          },
        ]}
        hRules={[{ at: 100, color: FIN.dim, label: 'face value' }]}
        points={[
          { x: from, y: p0, color: FIN.model },
          { x: to, y: p1, color: FIN.bond, label: `$${dp(p1)}` },
        ]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={`$${dp(p1)}`} label={`price at a yield of ${pct(to, 2)}`} tone="cyan" />
          <DemoStat value={pct(actual, 1)} label="change in price" tone={actual >= 0 ? 'emerald' : 'rose'} />
          <DemoStat value={pct(guess, 1)} label={estimate === 'curve' ? 'estimate with convexity' : 'estimate from duration alone'} tone="amber" />
          <DemoStat value={modifiedDuration(bond, from).toFixed(1)} label="modified duration: % lost per point of yield" />
        </StatRow>
        <DemoCallout>
          {Math.abs(to - from) < 1e-9 ? (
            <>
              {Math.abs(coupon - from) < 1e-9
                ? 'The coupon equals the yield, so the bond sells for exactly its face value.'
                : coupon > from
                  ? 'The coupon is above the yield, so buyers pay more than face value for it.'
                  : 'The coupon is below the yield, so the bond sells for less than face value.'}{' '}
              Drag along the curve to move the yield.
            </>
          ) : (
            <>
              The yield went {to > from ? 'up' : 'down'} by {(Math.abs(to - from) * 100).toFixed(2)} points and the price {to > from ? 'fell' : 'rose'} {pct(Math.abs(actual), 1)}. The estimate says {guess > 0 ? 'a rise' : 'a fall'} of {pct(Math.abs(guess), 1)}.{' '}
              {Math.abs(actual - guess) < 0.002
                ? 'For a move this small they agree.'
                : estimate === 'line'
                  ? 'The straight line always promises a price below the real one, because the curve bends upwards.'
                  : Math.abs(actual - guess) < Math.abs(actual - estimatedChange(bond, from, to - from, false))
                    ? 'Adding the bend gets closer, though it still drifts off for large moves.'
                    : 'For a move this large, adding the bend overshoots and does worse than the straight line.'}
            </>
          )}
        </DemoCallout>
        <OptionGroup
          aria-label="Estimate"
          value={estimate}
          onValueChange={setEstimate}
          options={[
            { value: 'line', label: 'Duration only' },
            { value: 'curve', label: 'Add convexity' },
          ]}
        />
        <ControlGrid columns={2}>
          <RateSlider label="Coupon a year" value={coupon} onValue={setCoupon} max={0.12} />
          <LabeledSlider label="Years to maturity" value={years} displayValue={plural(years, 'year')} min={1} max={40} onValueChange={setYears} />
          <RateSlider label="Yield before" value={from} onValue={setFrom} max={MAX} tone="amber" />
          <RateSlider label="Yield after" value={to} onValue={setTo} max={MAX} tone="cyan" />
        </ControlGrid>
        <DemoNote>Coupons are paid twice a year and yields are quoted the same way, as US Treasury bonds do.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
