'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { burnPlan, horizonToSingularity } from '@/lib/black-holes/inside';
import { KNOWN_BLACK_HOLES } from '@/lib/black-holes/data/catalogue';
import { f } from '@/lib/black-holes/schwarzschild';
import { M_SUN, formatDuration, timeUnit } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, useCanvas } from '../shared/kit';

/**
 * How long can you last inside? A fall from rest at R crosses the horizon with energy
 * E = √(1 − 2M/R) per unit mass. One instant rocket burn at radius r_b changes E to E′. The proper
 * time from horizon to singularity is largest when E′ = 0, and never more than πM.
 */

const E_RANGE: [number, number] = [-1.5, 1.5];
const SGR = KNOWN_BLACK_HOLES.find((b) => b.id === 'sgr-a')!;
const SGR_SECONDS = timeUnit(SGR.mass * M_SUN);

export function LastMomentsDemo() {
  const [R, setR] = useState(10);
  const [rBurn, setRBurn] = useState(1.5);
  const [E2, setE2] = useState(0.3);
  const E1 = Math.sqrt(f(R));
  const plan = burnPlan(R, rBurn, E2);
  const noBurn = horizonToSingularity(R);
  const best = burnPlan(R, rBurn, 0);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, E_RANGE, [0, 3.4], { left: 52, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], [0, 1, 2, 3], { xLabel: 'energy after the burn, E′', yLabel: 'proper time inside (M)', fmtX: (v) => fmt(v, 1) });
      const pts: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const e = E_RANGE[0] + ((E_RANGE[1] - E_RANGE[0]) * i) / 300;
        pts.push([e, burnPlan(R, rBurn, e).tau]);
      }
      drawCurve(ctx, plot, [[E_RANGE[0], Math.PI], [E_RANGE[1], Math.PI]], INK.exact, 1.3, [6, 4]);
      label(ctx, 'πM', plot.x(E_RANGE[0]) + 6, plot.y(Math.PI) - 8, INK.exact);
      drawCurve(ctx, plot, [[E_RANGE[0], noBurn], [E_RANGE[1], noBurn]], INK.muted, 1.2, [2, 4]);
      label(ctx, 'no burn', plot.x(E_RANGE[0]) + 6, plot.y(noBurn) - 8, INK.dim);
      drawCurve(ctx, plot, pts, INK.gr, 2.4);
      disc(ctx, plot.x(E1), plot.y(noBurn), 4, INK.muted);
      disc(ctx, plot.x(E2), plot.y(plan.tau), 6, INK.gr);
    },
    [R, rBurn, E2, noBurn, plan.tau, E1],
  );

  const gain = plan.tau - noBurn;

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[280px] w-full"
          role="img"
          aria-label={`Proper time from horizon to singularity against the energy after a burn; this plan lasts ${fmt(plan.tau, 3)} M against ${fmt(noBurn, 3)} M without a burn`}
        />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Fall from rest at" value={R} displayValue={`${fmt(R, 1)} M`} min={2.1} max={60} step={0.1} onValueChange={setR} />
        <LabeledSlider label="Burn at radius" value={rBurn} displayValue={`${fmt(rBurn, 2)} M`} min={0.05} max={1.99} step={0.01} onValueChange={setRBurn} />
        <LabeledSlider label="Energy after the burn, E′" value={E2} displayValue={fmt(E2, 2)} min={E_RANGE[0]} max={E_RANGE[1]} step={0.01} onValueChange={setE2} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setE2(0)}>Burn to E′ = 0</ActionButton>
          <ActionButton onClick={() => setE2(Math.round(E1 * 100) / 100)}>No burn</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(plan.tau, 3)} M`} label="horizon to singularity" tone="teal" />
          <DemoStat value={`${gain >= 0 ? '+' : '−'}${fmt(Math.abs(gain), 3)} M`} label="against no burn" />
          <DemoStat value={`${fmt(plan.deltaV, 3)} c`} label="speed change of the burn" tone="amber" />
          <DemoStat value={formatDuration(plan.tau * SGR_SECONDS)} label="for Sagittarius A*" />
        </div>
        <DemoCallout>
          {Math.abs(E2) < 0.005 ? (
            <>
              With E′ = 0 this plan lasts {fmt(best.tau, 3)} M, the most any burn at {fmt(rBurn, 2)} M can give. Burning earlier, nearer the horizon, gets closer to the limit of πM ≈ 3.142 M, but the burn
              needs a speed change of {fmt(plan.deltaV, 2)} c. Inside the hole Sagittarius A*, πM is about {formatDuration(Math.PI * SGR_SECONDS)}.
            </>
          ) : gain < 0 ? (
            <>
              This burn shortens the trip by {fmt(-gain, 3)} M. Inside the horizon a rocket cannot hold you away from the singularity; all it can do is change E′, and moving E′ further
              from zero, in either direction, leaves less time. Press “Burn to E′ = 0”.
            </>
          ) : (
            <>
              This burn buys {fmt(gain, 3)} M of extra proper time. The curve peaks at E′ = 0, the path that is momentarily at rest in the hole’s own frame. Any burn further than that costs time again.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>proper time with one burn</Key>
          <Key colour={INK.exact} dashed>
            πM, the most possible
          </Key>
          <Key colour={INK.muted} dashed>
            falling freely, no burn
          </Key>
        </Legend>
        <DemoNote>
          Inside the horizon a radial geodesic of energy E has (dr/dτ)² = E² − 1 + 2M/r, and every E is allowed. The proper time to r = 0 is ∫ dr/√(E² − 1 + 2M/r), largest for E = 0, where it is πM
          from the horizon. The burn is taken as instantaneous; its speed change is the relative speed of the two geodesics at r<sub>b</sub>. Times for Sagittarius A* use the mass from GRAVITY (2022).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
