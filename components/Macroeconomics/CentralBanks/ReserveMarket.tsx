'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { POLICY_RATES_LATEST, RESERVES_M } from '@/lib/macroeconomics/data/money';
import { ampleThreshold, fundsRate, type CorridorSettings } from '@/lib/macroeconomics/policy';
import { points } from '@/lib/macroeconomics/series';
import { SMALL_FONT, chartView, clearChart, drawAxes, drawHLine, drawPath, drawVLine, fmt } from '../shared/chart';

/**
 * The market for reserves. Banks' demand for reserves slopes down: when
 * reserves are scarce they bid the overnight rate up toward the discount
 * window rate; when reserves are ample nobody lends below what the Fed pays
 * on reserves, so the demand curve goes flat. In the old system the Fed hit
 * its target by fine-tuning a scarce supply; in today's ample-reserves
 * system it moves the rate by moving interest on reserves.
 */

type Regime = 'ample' | 'scarce';
const LATEST = points(RESERVES_M).at(-1)!;

export function ReserveMarket() {
  const [regime, setRegime] = useState<Regime>('ample');
  const [iorb, setIorb] = useState<number>(POLICY_RATES_LATEST.interestOnReserves);
  const [reserves, setReserves] = useState(LATEST.v);
  const [target, setTarget] = useState(5.25);
  const [scarceReserves, setScarceReserves] = useState(40);

  const ample: CorridorSettings = { iorb, rrp: iorb - 0.15, discount: iorb + 0.1, scale: 450 };
  const scarce: CorridorSettings = { iorb: 0, rrp: 0, discount: target + 1, scale: 18 };
  const s = regime === 'ample' ? ample : scarce;
  const R = regime === 'ample' ? reserves : scarceReserves;
  const xMax = regime === 'ample' ? 4500 : 120;
  const rate = fundsRate(R, s);
  const threshold = ampleThreshold(s);
  const lower = regime === 'ample' ? iorb - 0.15 : target - 0.125;
  const upper = regime === 'ample' ? iorb + 0.1 : target + 0.125;
  const onTarget = rate >= lower - 1e-9 && rate <= upper + 1e-9;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const yMin = regime === 'ample' ? Math.max(0, iorb - 0.5) : 0;
      const yMax = regime === 'ample' ? iorb + 0.6 : target + 2;
      const view = chartView(width, height, { xMin: 0, xMax, yMin, yMax });
      clearChart(ctx, width, height);
      drawAxes(ctx, view, { xLabel: 'Reserves ($bn)', yLabel: 'Overnight rate (%)', yFormat: (v) => `${fmt(v, regime === 'ample' ? 2 : 0)}%` });
      ctx.fillStyle = 'rgba(167, 139, 250, 0.12)';
      ctx.fillRect(view.sx(0), view.sy(upper), view.sx(xMax) - view.sx(0), view.sy(lower) - view.sy(upper));
      // Inside the band at the lower left, clear of the right-hand line labels.
      drawScreenText(ctx, 'target range', view.sx(xMax * 0.3), view.sy(lower) - 3, { color: ECON.rate, baseline: 'bottom', font: SMALL_FONT });
      drawHLine(ctx, view, s.discount, ECON.inflation, 'discount window (ceiling)');
      if (regime === 'ample') {
        drawHLine(ctx, view, s.iorb, ECON.money, 'interest on reserves');
        drawHLine(ctx, view, s.rrp, ECON.demand, 'reverse repo (floor)');
      }
      const pts: [number, number][] = [];
      for (let k = 0; k <= 200; k++) {
        const x = (xMax * k) / 200;
        pts.push([x, fundsRate(x, s)]);
      }
      drawPath(ctx, view, pts, { color: ECON.demand, width: 2.5 });
      drawVLine(ctx, view, R, ECON.supply, `supply ${fmt(R, 0)}bn`, []);
      if (regime === 'ample') drawVLine(ctx, view, threshold, ECON.muted, 'ample from here');
      drawPoint(ctx, view, R, rate, { color: ECON.equilibrium, r: 6 });
    },
    [regime, iorb, reserves, target, scarceReserves]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 300 }} role="img" aria-label={`Market for reserves: ${fmt(R, 0)} billion of reserves gives an overnight rate of ${fmt(rate, 2)}%.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(rate, 2)}%`} label="overnight (fed funds) rate" tone="violet" />
          <DemoStat value={`${fmt(lower, 2)}–${fmt(upper, 2)}%`} label="target range" />
          <DemoStat value={`$${fmt(R, 0)}bn`} label="reserves supplied" tone="orange" />
          <DemoStat value={onTarget ? 'on target' : rate > upper ? 'too high' : 'too low'} label="the Fed’s verdict" alarming={!onTarget} />
        </div>
        <DemoCallout>
          {regime === 'ample'
            ? reserves > threshold
              ? `With $${fmt(reserves, 0)}bn of reserves the demand curve is flat: adding or draining a few hundred billion barely moves the rate, which sits just under interest on reserves. To raise rates, the Fed raises the rate it pays on reserves and the whole flat section moves up. Try the interest-on-reserves slider.`
              : `Below about $${fmt(threshold, 0)}bn reserves start to become scarce and the rate climbs off the floor toward the discount rate, as it did in the repo-market spike of September 2019.`
            : onTarget
              ? `On target. In this pre-2008 system reserves were scarce, a few tens of billions, and the New York Fed’s trading desk added or drained them every morning to keep the funds rate at the target.`
              : `Off target by ${fmt(Math.abs(rate - target), 2)} points. In the scarce system every billion matters: ${rate > target ? 'add' : 'drain'} reserves until the rate lands in the range.`}
        </DemoCallout>
        <OptionGroup
          aria-label="Operating system"
          value={regime}
          onValueChange={setRegime}
          options={[
            { value: 'ample', label: 'Ample reserves (today)' },
            { value: 'scarce', label: 'Scarce reserves (before 2008)' },
          ]}
        />
        {regime === 'ample' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="Interest on reserve balances" value={iorb} displayValue={`${fmt(iorb, 2)}%`} min={0.15} max={6} step={0.05} onValueChange={setIorb} tone="emerald" />
            <LabeledSlider label="Reserves supplied" value={reserves} displayValue={`$${fmt(reserves, 0)}bn`} min={0} max={4500} step={10} onValueChange={setReserves} tone="orange" />
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="Target for the funds rate" value={target} displayValue={`${fmt(target, 2)}%`} min={1} max={8} step={0.25} onValueChange={setTarget} tone="violet" />
            <LabeledSlider label="Reserves supplied" value={scarceReserves} displayValue={`$${fmt(scarceReserves, 0)}bn`} min={0} max={120} step={0.5} onValueChange={setScarceReserves} tone="orange" />
          </div>
        )}
        <DemoNote>
          Stylised demand curve. The ample-reserves settings start from the Fed’s rates on {POLICY_RATES_LATEST.date} (target{' '}
          {fmt(POLICY_RATES_LATEST.targetLower, 2)}–{fmt(POLICY_RATES_LATEST.targetUpper, 2)}%, interest on reserves{' '}
          {fmt(POLICY_RATES_LATEST.interestOnReserves, 2)}%) and actual reserves of ${fmt(LATEST.v, 0)}bn (Federal Reserve Board,
          H.3 and H.15); here the range is drawn around interest on reserves.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
