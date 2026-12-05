'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { TINY, panel, yTicks } from '@/components/EmergentEconomies/shared/sim';
import { expectedRevenues, simulateRevenues, type Scenario, type ScenarioParams } from '@/lib/auctions-and-market-design/revenue';
import { mean, mulberry32, stdev } from '@/lib/auctions-and-market-design/random';
import { FORMAT_INK, INK, dollars } from '../shared/ink';
import { curve, dot, legend, vMark, xTicks, type Axes } from '../ClassicAuctions/chart';

/**
 * Expected revenue of the first-price and second-price auctions as one
 * assumption of revenue equivalence is relaxed: risk aversion (utility x^ρ)
 * or asymmetry (one bidder's values spread over [0, ω], the other's over
 * [0, 1]). Curves are exact; dots with error bars come from simulating
 * 5,000 auctions at the current setting.
 */

const HEIGHT = 300;

export function BrokenEquivalence() {
  const [scenario, setScenario] = useState<Scenario>('risk-averse');
  const [rho, setRho] = useState(0.5);
  const [omega, setOmega] = useState(2);
  const [n, setN] = useState(3);
  const [sims, setSims] = useState<{ x: number; first: [number, number]; second: [number, number] }[]>([]);
  const [seed, setSeed] = useState(1);

  const params: ScenarioParams = { scenario, n: scenario === 'asymmetric' ? 2 : n, rho: scenario === 'risk-averse' ? rho : 1, omega };
  const exact = expectedRevenues(params);
  const xr = scenario === 'asymmetric' ? { lo: 1, hi: 4, x: omega } : { lo: 0.05, hi: 1, x: rho };
  const param = (x: number): ScenarioParams => (scenario === 'asymmetric' ? { ...params, omega: x } : { ...params, rho: x });
  const yr = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 40; i++) {
      const e = expectedRevenues(param(xr.lo + ((xr.hi - xr.lo) * i) / 40));
      lo = Math.min(lo, e.first, e.second);
      hi = Math.max(hi, e.first, e.second);
    }
    const pad = Math.max(0.03, (hi - lo) * 0.15);
    return { lo: Math.max(0, lo - pad), hi: hi + pad };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario, n]);

  function simulate() {
    const t = simulateRevenues(mulberry32(seed), params, 5000);
    setSeed((s) => s + 1);
    const ci = (xs: number[]) => [mean(xs), (1.96 * stdev(xs)) / Math.sqrt(xs.length)] as [number, number];
    setSims((s) => [...s, { x: xr.x, first: ci(t.first), second: ci(t.second) }].slice(-12));
  }

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const title = scenario === 'asymmetric' ? 'Expected revenue as one bidder grows stronger' : scenario === 'risk-averse' ? 'Expected revenue as bidders grow more risk averse' : 'Expected revenue, standard assumptions';
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, title, { padLeft: 46, padBottom: 34 });
      const a: Axes = { b, xlo: scenario === 'risk-averse' ? xr.hi : xr.lo, xhi: scenario === 'risk-averse' ? xr.lo : xr.hi, ylo: yr.lo, yhi: yr.hi };
      const mid = (yr.lo + yr.hi) / 2;
      yTicks(ctx, b, [yr.lo + (yr.hi - yr.lo) * 0.15, mid, yr.hi].map((v) => Math.round(v * 100) / 100), yr.lo, yr.hi, (v) => dollars(v));
      if (scenario === 'standard') {
        xTicks(ctx, a, [1, 0.5, 0.05], () => '');
        const e = exact;
        curve(ctx, a, () => e.first, { color: FORMAT_INK['first-price'], width: 3 });
        curve(ctx, a, () => e.second, { color: FORMAT_INK['second-price'], width: 2, dash: [6, 4] });
        drawScreenText(ctx, 'risk-neutral bidders with identical value distributions', b.x + b.w / 2, b.y + b.h + 16, { color: INK.muted, align: 'center', font: TINY });
      } else {
        const ticks = scenario === 'asymmetric' ? [1, 2, 3, 4] : [1, 0.75, 0.5, 0.25, 0.05];
        xTicks(ctx, a, ticks, (v) => (scenario === 'asymmetric' ? `ω = ${v}` : `ρ = ${v}`));
        drawScreenText(ctx, scenario === 'asymmetric' ? 'strong bidder’s top value →' : 'more risk averse →', b.x + b.w, b.y + b.h + 16, { color: INK.muted, align: 'right', font: TINY });
        curve(ctx, a, (x) => expectedRevenues(param(x)).first, { color: FORMAT_INK['first-price'], width: 3, steps: 80 });
        curve(ctx, a, (x) => expectedRevenues(param(x)).second, { color: FORMAT_INK['second-price'], width: 2, dash: [6, 4], steps: 80 });
        vMark(ctx, a, xr.x, INK.you, undefined, { dash: [2, 3] });
      }
      for (const s of scenario === 'standard' ? sims.slice(-1) : sims) {
        for (const [key, color] of [['first', FORMAT_INK['first-price']], ['second', FORMAT_INK['second-price']]] as const) {
          const [m, h] = s[key];
          const x = scenario === 'standard' ? (a.xlo + a.xhi) / 2 + (key === 'first' ? -0.04 : 0.04) : s.x;
          dot(ctx, a, x, m, color, 4);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          const px = b.x + ((x - a.xlo) / (a.xhi - a.xlo)) * b.w;
          const y = (v: number) => b.y + b.h - ((v - a.ylo) / (a.yhi - a.ylo)) * b.h;
          ctx.beginPath();
          ctx.moveTo(px, y(m - h));
          ctx.lineTo(px, y(m + h));
          ctx.stroke();
        }
      }
      legend(ctx, b.x + 8, b.y + 4, [
        [FORMAT_INK['first-price'], 'first price (and Dutch)'],
        [FORMAT_INK['second-price'], 'second price (and English)'],
        [INK.value, 'dots: 5,000 simulated auctions, 95% bars'],
      ], b.w - 16);
    },
    [scenario, rho, omega, n, sims, yr]
  );

  const diff = exact.first - exact.second;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Expected first-price revenue ${dollars(exact.first, 1)} against second-price ${dollars(exact.second, 1)}.`} />
      <DemoControls>
        <OptionGroup
          aria-label="Which assumption to break"
          options={[
            { value: 'standard', label: 'Standard' },
            { value: 'risk-averse', label: 'Risk-averse bidders' },
            { value: 'asymmetric', label: 'A strong and a weak bidder' },
          ]}
          value={scenario}
          onValueChange={(s) => {
            setScenario(s);
            setSims([]);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={dollars(exact.first, 1)} label="first price, expected" tone="orange" />
          <DemoStat value={dollars(exact.second, 1)} label="second price, expected" tone="violet" />
          <DemoStat value={`${diff >= 0 ? '+' : '−'}${dollars(Math.abs(diff), 1)}`} label="first minus second" />
        </div>
        <DemoCallout>
          {scenario === 'standard' ? (
            <>Risk-neutral bidders, independent values from one distribution: the two lines coincide at {dollars(exact.first, 1)}. Simulate to see the dots agree, then break an assumption.</>
          ) : scenario === 'risk-averse' ? (
            rho > 0.97 ? (
              <>At ρ = 1 bidders are risk neutral and the lines meet. Slide ρ down to make them fear losing.</>
            ) : (
              <>
                Risk-averse bidders hate losing in a first-price auction, so they insure themselves by bidding more: {Math.round(((n - 1) / (n - 1 + rho)) * 100)}% of value instead
                of {Math.round(((n - 1) / n) * 100)}%. In a second-price auction bidding your value is still dominant, so nothing changes. The first-price auction earns{' '}
                {dollars(diff, 1)} more.
              </>
            )
          ) : omega < 1.05 ? (
            <>With ω = 1 the two bidders are alike and the auctions earn the same. Make one stronger.</>
          ) : (
            <>
              The strong bidder’s values reach {dollars(omega)}. In the first-price auction the weak bidder bids more aggressively and the strong one shades
              more, so revenue differs by {dollars(Math.abs(diff), 1)}, and sometimes the weak bidder wins with the lower value. Revenue equivalence needs
              symmetric bidders.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={simulate}>
            Simulate 5,000 auctions
          </ActionButton>
          <ActionButton onClick={() => setSims([])}>Clear dots</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {scenario === 'asymmetric' ? (
            <LabeledSlider label="Strong bidder’s top value ω (weak bidder’s is $100)" value={omega} displayValue={dollars(omega)} min={1} max={4} step={0.1} onValueChange={setOmega} />
          ) : (
            <LabeledSlider label="Risk attitude ρ (utility = profit^ρ)" value={rho} displayValue={rho.toFixed(2)} min={0.05} max={1} step={0.05} onValueChange={setRho} disabled={scenario === 'standard'} />
          )}
          <LabeledSlider label="Bidders" value={scenario === 'asymmetric' ? 2 : n} min={2} max={8} step={1} onValueChange={(v) => { setN(v); setSims([]); }} disabled={scenario === 'asymmetric'} />
        </div>
        <DemoNote>
          Risk aversion: utility x<sup>ρ</sup> with uniform values, first-price bid (n−1)/(n−1+ρ)·v, while second-price bidders still bid their values. Asymmetry: two bidders, values uniform
          on [0, ω] and [0, 1], with the exact equilibrium of Griesmer, Levitan &amp; Shubik (1967).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
