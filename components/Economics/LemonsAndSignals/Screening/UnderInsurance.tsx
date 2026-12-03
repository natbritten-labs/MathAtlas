'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawLabel, drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { certaintyEquivalent, fairFullInsurance, separatingMenu } from '@/lib/economics/lemons-and-signals/screening';
import { TINY, panel, yTicks } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, GOOD_TYPE, MONEY } from '../shared/colors';
import { MARKET, drawIndifference, drawPlane, kd } from './plane';

/**
 * Why safe customers are under-insured. In the separating menu the
 * low-risk contract must sit on or below the high-risk customers’
 * indifference curve, or they would grab it. Make the high-risk customers
 * riskier and that curve drops, squeezing the safe customers’ coverage.
 */

const HEIGHT = 420;

function lowCoverageShare(pHigh: number) {
  const m = { ...MARKET, pHigh };
  return separatingMenu(m).lowCoverage / m.loss;
}

export function UnderInsurance() {
  const [pHigh, setPHigh] = useState(0.5);
  const m = { ...MARKET, pHigh };
  const menu = separatingMenu(m);
  const share = menu.lowCoverage / m.loss;
  const fullLow = fairFullInsurance(m, m.pLow);
  const cost = certaintyEquivalent(m.pLow, fullLow) - certaintyEquivalent(m.pLow, menu.low);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 620;
      const planeRect = wide ? { x: 0, y: 0, w: width * 0.58, h: height } : { x: 0, y: 0, w: width, h: 250 };
      const view = drawPlane(ctx, m, planeRect);
      drawIndifference(ctx, view, m.pHigh, menu.high, BAD_TYPE, 2);
      drawIndifference(ctx, view, m.pLow, menu.low, 'rgba(34, 211, 238, 0.65)');
      drawPoint(ctx, view, fullLow.c1, fullLow.c2, { color: GOOD_TYPE, r: 6, hollow: true });
      drawLabel(ctx, view, 'what safe customers would buy if seen', fullLow.c1, fullLow.c2, { color: GOOD_TYPE, dx: -8, dy: -8, align: 'right', font: TINY });
      drawPoint(ctx, view, menu.high.c1, menu.high.c2, { color: BAD_TYPE, r: 7 });
      drawLabel(ctx, view, 'high-risk: full cover', menu.high.c1, menu.high.c2, { color: BAD_TYPE, dx: 10, dy: 4, baseline: 'top' });
      drawPoint(ctx, view, menu.low.c1, menu.low.c2, { color: GOOD_TYPE, r: 7 });
      drawLabel(ctx, view, `low-risk: ${Math.round(share * 100)}% cover`, menu.low.c1, menu.low.c2, { color: GOOD_TYPE, dx: -10, dy: 6, align: 'right', baseline: 'top' });
      // coverage of safe customers against the high-risk accident probability
      const box = wide ? { x: width * 0.6, y: 10, w: width * 0.4 - 10, h: height - 20 } : { x: 10, y: 262, w: width - 20, h: height - 272 };
      const b = panel(ctx, box, 'Safe customers’ coverage', { padLeft: 36, padBottom: 22 });
      yTicks(ctx, b, [0, 0.5, 1], 0, 1, (v) => `${Math.round(v * 100)}%`);
      const px = (p: number) => b.x + ((p - 0.2) / 0.6) * b.w;
      const py = (v: number) => b.y + b.h - v * b.h;
      ctx.strokeStyle = GOOD_TYPE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const p = 0.2 + (i / 60) * 0.6;
        if (i) ctx.lineTo(px(p), py(lowCoverageShare(p)));
        else ctx.moveTo(px(p), py(lowCoverageShare(p)));
      }
      ctx.stroke();
      ctx.fillStyle = MONEY;
      ctx.beginPath();
      ctx.arc(px(pHigh), py(share), 5, 0, Math.PI * 2);
      ctx.fill();
      for (const p of [0.2, 0.5, 0.8]) drawScreenText(ctx, `${Math.round(p * 100)}%`, px(p), b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'high-risk accident chance →', b.x + b.w, b.y + b.h + 14, { color: ECON.muted, align: 'right', font: TINY });
    },
    [pHigh]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`With high-risk accident chance ${Math.round(pHigh * 100)}%, safe customers can buy only ${Math.round(share * 100)}% cover, worth ${kd(cost)} less to them than full cover at their fair price.`}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(share * 100)}%`} label="of the loss covered for safe customers" tone="cyan" />
          <DemoStat value="100%" label="covered for high-risk customers" tone="rose" />
          <DemoStat value={kd(cost)} label="what the shortfall costs a safe customer" alarming={cost > 3} />
        </div>
        <DemoCallout>
          The coral curve is every contract a high-risk customer likes exactly as much as full cover at the high-risk price. The safe
          customers’ contract has to stay on or below it, so they get only {Math.round(share * 100)}% cover at a fair price. They
          would gladly pay that same fair price for more, but any more would attract the high-risk customers too. The riskier the
          high-risk group, the tighter the squeeze.
        </DemoCallout>
        <LabeledSlider
          label="Accident chance for high-risk customers"
          value={pHigh}
          displayValue={`${Math.round(pHigh * 100)}%`}
          min={0.2}
          max={0.8}
          step={0.01}
          onValueChange={setPHigh}
          tone="rose"
        />
        <DemoNote>
          Low-risk customers have a 15% chance of the $75k accident. The cost of the shortfall is the drop in their certainty
          equivalent (the sure wealth they would accept instead) compared with full cover at their own fair price, under
          logarithmic utility.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
