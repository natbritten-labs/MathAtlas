'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { GOLD, TINY, panel } from '@/components/Economics/EmergentEconomies/shared/sim';
import { COOP_DEFAULTS, longRun } from '@/lib/economics/cycles-and-chaos/babysitting';
import { FUCHSIA, withAlpha } from '../shared/colors';

/**
 * Activity against money. Each point is a long run of the co-op with a
 * given number of coupons per household. With the price of an evening
 * fixed at one coupon the curve is a hump: too little money is a
 * recession, too much an excess of demand. Let the price float and the
 * curve goes flat, because the price simply scales with the coupons (the
 * gold line) and a coupon's real value adjusts: money is neutral when
 * prices are flexible, and matters when they are not.
 */

const SUPPLIES = Array.from({ length: 33 }, (_, i) => 0.5 + i * 0.25);
const X_MAX = 8.5;

export function MoneyCurve() {
  const [supply, setSupply] = useState(2);
  const [floating, setFloating] = useState(false);
  const fixed = useMemo(() => SUPPLIES.map((m) => longRun(m, COOP_DEFAULTS, { households: 80, weeks: 360, burnIn: 120 })), []);
  const flex = useMemo(() => SUPPLIES.map((m) => longRun(m, { ...COOP_DEFAULTS, floatPrice: true }, { households: 80, weeks: 360, burnIn: 120 })), []);
  const nearest = SUPPLIES.reduce((best, m, i) => (Math.abs(m - supply) < Math.abs(SUPPLIES[best] - supply) ? i : best), 0);
  const now = (floating ? flex : fixed)[nearest];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Long-run evenings out per household per week', { padLeft: 36, padBottom: 24 });
      const yMax = 0.42;
      const sx = (m: number) => b.x + (m / X_MAX) * b.w;
      const sy = (o: number) => b.y + b.h - (o / yMax) * b.h;
      for (const o of [0, 0.1, 0.2, 0.3, 0.4]) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.beginPath();
        ctx.moveTo(b.x, Math.round(sy(o)) + 0.5);
        ctx.lineTo(b.x + b.w, Math.round(sy(o)) + 0.5);
        ctx.stroke();
        drawScreenText(ctx, o.toFixed(1), b.x - 4, sy(o), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      }
      for (let m = 0; m <= 8; m += 2) drawScreenText(ctx, String(m), sx(m), b.y + b.h + 3, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'coupons per household →', b.x + b.w, b.y + b.h + 13, { color: ECON.muted, align: 'right', font: TINY });
      // the reserve people want
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx(4), b.y);
      ctx.lineTo(sx(4), b.y + b.h);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'reserve wanted', sx(4) + 4, b.y + b.h - 4, { color: ECON.muted, baseline: 'bottom', font: TINY });
      drawScreenText(ctx, 'recession', sx(1.2), sy(0.06), { color: 'rgba(244, 63, 94, 0.8)', align: 'center', font: TINY });
      drawScreenText(ctx, 'too few sitters', sx(7.4), sy(0.06), { color: 'rgba(251, 146, 60, 0.8)', align: 'center', font: TINY });
      const curve = (pts: { outings: number }[], color: string, w: number, dash: number[] = []) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(sx(SUPPLIES[i]), sy(p.outings)) : ctx.moveTo(sx(SUPPLIES[i]), sy(p.outings))));
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.setLineDash(dash);
        ctx.stroke();
        ctx.setLineDash([]);
      };
      curve(fixed, floating ? withAlpha(FUCHSIA, 0.35) : FUCHSIA, floating ? 1.5 : 2.5);
      if (floating) {
        curve(flex, '#34d399', 2.5);
        // the price of an evening, on its own scale at the right
        const pMax = Math.max(...flex.map((p) => p.price)) * 1.1;
        const py = (p: number) => b.y + b.h - (p / pMax) * b.h;
        ctx.beginPath();
        flex.forEach((p, i) => (i ? ctx.lineTo(sx(SUPPLIES[i]), py(p.price)) : ctx.moveTo(sx(SUPPLIES[i]), py(p.price))));
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([2, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, 'price of an evening (coupons), right scale', sx(X_MAX) - 4, py(flex[flex.length - 1].price) - 6, { color: GOLD, align: 'right', baseline: 'bottom', font: TINY });
        drawScreenText(ctx, `${pMax.toFixed(1)}`, b.x + b.w + 2, b.y, { color: GOLD, baseline: 'middle', font: TINY });
      }
      drawScreenText(ctx, floating ? 'fixed price (faint) and floating price (green)' : 'price fixed at one coupon', b.x + 6, b.y + 2, { color: floating ? '#34d399' : FUCHSIA, font: TINY });
      // the marker
      ctx.save();
      ctx.shadowColor = '#f8fafc';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(sx(SUPPLIES[nearest]), sy(now.outings), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    [supply, floating, fixed, flex]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block h-[340px] w-full"
        role="img"
        aria-label={`Long-run evenings out against coupons per household. At ${SUPPLIES[nearest]} coupons each, ${now.outings.toFixed(2)} evenings out per household per week with the price ${floating ? 'floating' : 'fixed'}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={SUPPLIES[nearest].toFixed(2)} label="coupons per household" tone="amber" />
          <DemoStat value={now.outings.toFixed(2)} label="evenings out per household per week" tone="fuchsia" />
          <DemoStat value={now.price.toFixed(2)} label="coupons per evening" />
        </div>
        <DemoCallout>
          {floating
            ? 'With a floating price the number of coupons hardly matters: scarce coupons just make evenings cheaper, until each household’s coupons again buy the reserve of evenings it wants. That is the classical view of money. The real co-op’s price was fixed by its rules, like the sticky wages and prices of a real economy.'
            : 'Activity peaks when the coupons in circulation match the reserves people want to hold. Fewer coupons and the co-op slumps; more and sitters run short. With the price fixed, the supply of money decides how much babysitting gets done.'}
        </DemoCallout>
        <LabeledSlider label="Coupons per household" value={supply} min={0.5} max={8.5} step={0.25} displayValue={supply.toFixed(2)} onValueChange={setSupply} tone="amber" />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={floating} onPressedChange={setFloating} tone="emerald">
            Let the price of an evening float
          </ToggleButton>
        </div>
        <DemoNote>
          Each point averages 240 weeks of an 80-household co-op after a settling-in period. With a floating price, an evening
          costs a little more each week that goers outnumber sitters, and a little less when sitters outnumber goers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
