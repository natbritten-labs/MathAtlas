'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawFunction, drawLabel, drawPoint, drawSegment, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { drawLegend, econView, useCanvasDrag } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import {
  effort,
  effortCostAt,
  landlordProfit,
  optimalShare,
  riskPremium,
  type AgencyModel,
} from '@/lib/economics/lemons-and-signals/moral-hazard';
import { GOOD_TYPE, MONEY } from '../shared/colors';
import { FARM } from './Sharecropper';

/**
 * The incentive–insurance trade-off on one chart. As the farmer’s share β
 * rises, effort adds to the crop (green) but costs him effort (rose) and
 * risk (violet). The gold curve is what is left for the landlord; its peak
 * is the optimal share β* = 1/(1 + rσ²c/a²). Make the farmer more
 * risk-averse or the weather noisier and the peak slides toward a wage.
 */

const HEIGHT = 380;

export function IncentiveTradeoff() {
  const [share, setShare] = useState(0.5);
  const [riskAversion, setRiskAversion] = useState(FARM.riskAversion);
  const [noise, setNoise] = useState(FARM.noise);
  const m: AgencyModel = { ...FARM, riskAversion, noise };
  const best = optimalShare(m);
  const viewRef = useRef<PlotView | null>(null);
  const drag = useCanvasDrag((px) => {
    const v = viewRef.current;
    if (v) setShare(Math.round(Math.min(1, Math.max(0, v.wx(px))) * 100) / 100);
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: 1.04, yMax: 34, xMin: -0.08, yMin: -3 }, { xLabel: 'farmer’s share β', yLabel: '$ thousand a year', xStep: 0.25, yStep: 10 });
      viewRef.current = view;
      const extra = (b: number) => m.productivity * effort(m, b);
      drawFunction(ctx, view, extra, { color: ECON.glut, from: 0, to: 1 });
      drawFunction(ctx, view, (b) => effortCostAt(m, b), { color: '#fb7185', from: 0, to: 1, dash: [6, 4] });
      drawFunction(ctx, view, (b) => riskPremium(m, b), { color: ECON.revenueLine, from: 0, to: 1, dash: [6, 4] });
      drawFunction(ctx, view, (b) => landlordProfit(m, b), { color: MONEY, from: 0, to: 1, width: 3 });
      drawSegment(ctx, view, best, 0, best, landlordProfit(m, best), { color: MONEY, dash: [3, 4] });
      drawPoint(ctx, view, best, landlordProfit(m, best), { color: MONEY, r: 6 });
      drawLabel(ctx, view, `β* = ${Math.round(best * 100)}%`, best, landlordProfit(m, best), { color: MONEY, dx: 8, dy: -8 });
      drawSegment(ctx, view, share, view.yMin, share, view.yMax, { color: GOOD_TYPE, width: 1.5 });
      drawPoint(ctx, view, share, landlordProfit(m, share), { color: GOOD_TYPE, r: 5 });
      drawLegend(ctx, width, [
        ['extra crop', ECON.glut],
        ['effort cost', '#fb7185'],
        ['risk premium', ECON.revenueLine],
        ['landlord’s profit', MONEY],
      ]);
    },
    [share, riskAversion, noise]
  );

  const lost = landlordProfit(m, best) - landlordProfit(m, share);
  const firstBest = landlordProfit({ ...m, noise: 0 }, 1);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-ew-resize"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Landlord’s profit against the farmer’s share; the best share is ${Math.round(best * 100)}%. Selected share ${Math.round(share * 100)}% gives $${landlordProfit(m, share).toFixed(1)}k.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(best * 100)}%`} label="best share for the farmer" tone="amber" />
          <DemoStat value={`$${lost.toFixed(2)}k`} label="profit given up at your share" alarming={lost > 1} />
          <DemoStat value={`$${(firstBest - landlordProfit(m, best)).toFixed(2)}k`} label="lost to hidden effort, even at best" />
        </div>
        <DemoCallout>
          {riskAversion === 0 || noise === 0 ? (
            <>
              With {noise === 0 ? 'no weather risk' : 'a farmer who doesn’t mind risk'}, selling him the farm outright (β = 100%) is
              best: he keeps every extra dollar he produces, so he chooses exactly the efficient effort.
            </>
          ) : (
            <>
              Raising the share buys effort, but each extra point of incentive loads more weather risk onto the farmer, which he
              must be paid to accept. The best contract stops at β* = {Math.round(best * 100)}%, short of full incentives, and
              some value is lost compared with a world where effort could be seen and contracted on.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Farmer’s share (or drag on the chart)" value={share} displayValue={`${Math.round(share * 100)}%`} min={0} max={1} step={0.01} onValueChange={setShare} tone="cyan" />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Farmer’s risk aversion" value={riskAversion} displayValue={riskAversion.toFixed(2)} min={0} max={0.5} step={0.01} onValueChange={setRiskAversion} />
          <LabeledSlider label="Weather noise (s.d. of the crop)" value={noise} displayValue={`$${noise}k`} min={0} max={20} step={1} onValueChange={setNoise} />
        </div>
        <DemoNote>
          Same farm as above. Effort e = aβ/c, so the extra crop is 20β and the effort cost 10β² (in $1k); the risk premium is
          rβ²σ²/2. The landlord’s profit is the total surplus minus the farmer’s $20k outside option.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
