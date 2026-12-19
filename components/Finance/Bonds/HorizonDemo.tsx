'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FACE, horizonValue, macaulayDuration } from '@/lib/finance/bonds';
import { Plot, sample } from '../shared/Plot';
import { ControlGrid, RateSlider, StatRow } from '../shared/controls';
import { pct, plural } from '../shared/format';
import { FIN } from '../shared/palette';

const signed = (v: number) => `${v < 0 ? '−' : '+'}${pct(Math.abs(v), 2)}`;

/** Yields jump the day after you buy. Wealth from the bond over time, against no jump. */
export function HorizonDemo() {
  const [y0, setY0] = useState(0.04);
  const [jump, setJump] = useState(0.02);
  const [years, setYears] = useState(10);
  const [pick, setPick] = useState(3);
  const bond = { coupon: y0, years };
  const t = Math.min(pick, years);
  const y1 = Math.max(0, y0 + jump);
  const D = macaulayDuration(bond, y0);
  const before = horizonValue(bond, y0, t);
  const after = horizonValue(bond, y1, t);
  const all = [0, years].flatMap((u) => [horizonValue(bond, y0, u), horizonValue(bond, y1, u)]);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.08 + 1;
  const ret = (w: number) => (t > 0 ? 2 * (Math.pow(w / FACE, 1 / (2 * t)) - 1) : 0);

  return (
    <DemoFrame>
      <Plot
        label={`A ${years}-year bond bought at ${FACE}, when its yield jumps from ${pct(y0, 2)} to ${pct(y1, 2)} the next day. After ${t} years it is worth ${after.toFixed(2)} with coupons, against ${before.toFixed(2)} without the jump.`}
        x={[0, years]}
        y={[lo - pad, hi + pad]}
        height={300}
        xLabel="Years after buying"
        yLabel="Bond plus reinvested coupons, per $100 invested"
        fy={(v) => `$${Math.round(v)}`}
        readX={(v) => `year ${v.toFixed(1)}`}
        readY={(v) => `$${v.toFixed(2)}`}
        onPick={(v) => setPick(Math.round(v * 2) / 2)}
        lines={[
          { pts: sample((u) => horizonValue(bond, y0, u), 0, years), color: FIN.model, label: 'yield unchanged', dash: true },
          { pts: sample((u) => horizonValue(bond, y1, u), 0, years), color: FIN.bond, label: `yield moves to ${pct(y1, 2)}`, width: 2.8 },
        ]}
        vRules={[{ at: D, color: FIN.option, label: `duration ${D.toFixed(1)}` }]}
        points={[{ x: t, y: after, color: FIN.bond }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={signed(horizonValue(bond, y1, 0) / FACE - 1)} label="change in value on the first day" tone={jump > 0 ? 'rose' : 'emerald'} />
          <DemoStat value={`$${after.toFixed(2)}`} label={`worth after ${plural(t, 'year')}`} tone="cyan" />
          <DemoStat value={signed(after / before - 1)} label="against no change in yields" tone={after >= before ? 'emerald' : 'rose'} />
          <DemoStat value={t > 0 ? pct(ret(after), 2) : '–'} label="return a year so far" />
        </StatRow>
        <DemoCallout>
          {jump === 0 || y1 === y0 ? (
            <>With no change in yields the two lines are one. Move the jump.</>
          ) : jump > 0 ? (
            after < before ? (
              <>
                The higher yield has cost you {pct(Math.abs(after / before - 1), 1)} after {plural(t, 'year')}. But coupons are now reinvested at a better rate, so the gap closes. It is gone by about {D.toFixed(1)} years, the bond’s duration.
              </>
            ) : (
              <>After {plural(t, 'year')} the rise in yields has left you ahead by {pct(after / before - 1, 1)}. The first-day loss has been paid back by reinvesting coupons at the higher rate.</>
            )
          ) : after > before ? (
            <>Falling yields raised the price at once, and you are {pct(after / before - 1, 1)} ahead. Coupons now earn less, so the lead fades and is gone by about {D.toFixed(1)} years.</>
          ) : (
            <>After {plural(t, 'year')} the fall in yields has left you {pct(Math.abs(after / before - 1), 1)} behind. The first-day gain was real, but every coupon since has been reinvested at a lower rate.</>
          )}
        </DemoCallout>
        <ControlGrid columns={2}>
          <LabeledSlider label="Jump in yields the next day" value={jump} displayValue={`${jump < 0 ? '−' : '+'}${Math.abs(jump * 100).toFixed(2)} points`} min={-0.04} max={0.06} step={0.0025} onValueChange={(v) => setJump(+v.toFixed(4))} tone="cyan" />
          <RateSlider label="Yield when bought, and coupon" value={y0} onValue={setY0} max={0.1} min={0.0025} tone="amber" />
          <LabeledSlider label="Years to maturity" value={years} displayValue={plural(years, 'year')} min={1} max={30} onValueChange={setYears} />
          <LabeledSlider label="Look after" value={t} displayValue={plural(t, 'year')} min={0} max={years} step={0.5} onValueChange={setPick} />
        </ControlGrid>
        <DemoNote>The yield jumps once and then stays. Coupons are reinvested at the new yield, which is never let below zero.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
