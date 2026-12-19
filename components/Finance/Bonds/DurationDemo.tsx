'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bondFlows, bondPrice, macaulayDuration, modifiedDuration } from '@/lib/finance/bonds';
import { Plot } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

/** The bond's payments as weights on a beam: duration is where it balances. */
export function DurationDemo() {
  const [coupon, setCoupon] = useState(0.06);
  const [years, setYears] = useState(10);
  const [y, setY] = useState(0.05);
  const bond = { coupon, years };
  const price = bondPrice(bond, y);
  const D = macaulayDuration(bond, y);
  const flows = bondFlows(bond).map(([t, c]) => ({ t, c, pv: c * Math.pow(1 + y / 2, -2 * t) }));
  const last = flows[flows.length - 1];
  const span = years + 1;
  const half = 0.19;

  return (
    <DemoFrame>
      <Plot
        label={`Payments of a ${years}-year bond as weights on a beam. They balance at ${D.toFixed(2)} years.`}
        x={[0, span]}
        y={[0, Math.max(...flows.map((f) => f.c)) * 1.1]}
        height={300}
        xLabel="Years from now"
        yLabel="Payment (pale) and its value today"
        fy={(v) => `$${+v.toPrecision(3)}`}
        readout={false}
        legend={false}
        bars={flows.flatMap((f) => [
          { x0: f.t - half, x1: f.t + half, y1: f.c, color: 'rgba(148, 163, 184, 0.25)' },
          { x0: f.t - half, x1: f.t + half, y1: f.pv, color: FIN.bond },
        ])}
      >
        {({ sx, left, right, bottom, top }) => (
          <g>
            <line x1={left} x2={right} y1={bottom} y2={bottom} stroke={FIN.text} strokeWidth={2.5} />
            <line x1={sx(D)} x2={sx(D)} y1={top} y2={bottom} stroke={FIN.option} strokeDasharray="5 4" />
            <path d={`M${sx(D)},${bottom + 1}l9,14h-18z`} fill={FIN.option} stroke={FIN.background} strokeWidth={2} />
          </g>
        )}
      </Plot>
      <DemoControls>
        <StatRow>
          <DemoStat value={`${D.toFixed(2)} years`} label="Macaulay duration: the balance point" tone="orange" />
          <DemoStat value={pct(modifiedDuration(bond, y) / 100, 2)} label="price lost if the yield rises 1 point (estimate)" tone="rose" />
          <DemoStat value={`$${price.toFixed(2)}`} label="price per $100 of face value" tone="cyan" />
          <DemoStat value={pct(last.pv / price, 0)} label="of the price rests on the last payment" />
        </StatRow>
        <DemoCallout>
          {coupon === 0 ? (
            <>With no coupons there is a single payment, so the beam balances right under it: duration equals maturity.</>
          ) : D < years * 0.6 ? (
            <>
              This bond lasts {plural(years, 'year')} but balances at {D.toFixed(1)}. Coupons pay much of its value back long before the end, so in its sensitivity to rates it behaves like a single payment {D.toFixed(1)} years away.
            </>
          ) : (
            <>
              The payments balance at {D.toFixed(1)} years. Raise the coupon or the yield and more of the value sits near the start, so the orange marker moves left. Lower either one and it moves right.
            </>
          )}
        </DemoCallout>
        <ControlGrid>
          <RateSlider label="Coupon a year" value={coupon} onValue={setCoupon} max={0.15} />
          <LabeledSlider label="Years to maturity" value={years} displayValue={plural(years, 'year')} min={1} max={30} onValueChange={setYears} />
          <RateSlider label="Yield a year" value={y} onValue={setY} max={0.15} tone="violet" />
        </ControlGrid>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setCoupon(0)}>Remove the coupons</ActionButton>
          <ActionButton onClick={() => { setCoupon(0.06); setYears(30); setY(0.05); }}>30-year bond</ActionButton>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
