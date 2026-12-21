'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ISCO, bindingEnergy, circularOrbit, integrateOrbit } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, drawAxes, drawCurve, drawHole, fmt, makePlot, ring, useCanvas } from '../shared/kit';
import { drawOrbit } from './orbitDraw';

/**
 * Put a particle on a circular orbit at radius r and give it a small outward kick. Outside 6M it
 * oscillates about the circle; inside, the circle sits on a hump of the potential and the kick
 * sends the particle into the hole or away.
 */

const TAU = 1500;

export function IscoDemo() {
  const [r, setR] = useState(8);
  const [kick, setKick] = useState(0.01);
  const c = useMemo(() => circularOrbit(r), [r]);
  const run = useMemo(() => integrateOrbit(r, kick, c.L, { maxTau: TAU, maxSteps: 30_000, step: 0.2, rMax: 60 }), [r, kick, c.L]);
  const rs = run.samples.map((s) => s.r);
  const lo = Math.min(...rs);
  const hi = Math.max(...rs);
  const periodT = (2 * Math.PI) / c.omega;

  const ref = useCanvas(
    (ctx, width, height) => {
      const narrow = width < 560;
      const orbitW = narrow ? height * 0.9 : Math.min(320, width * 0.4);
      const cx = orbitW / 2;
      const cy = height / 2;
      const scale = (Math.min(orbitW, height) / 2 - 10) / 16;
      drawHole(ctx, cx, cy, 2 * scale);
      ring(ctx, cx, cy, ISCO * scale, INK.gr, [4, 4]);
      ring(ctx, cx, cy, 3 * scale, INK.light, [3, 3]);
      drawOrbit(ctx, run.samples, cx, cy, scale, INK.energy, 1.3);
      if (!narrow) {
        const plot = makePlot(width, height, [0, TAU], [0, 20], { left: orbitW + 52, right: 22, top: 14, bottom: 40 });
        drawAxes(ctx, plot, [0, 500, 1000, 1500], [2, 6, 10, 15, 20], { xLabel: 'proper time τ (M)', yLabel: '' });
        drawCurve(ctx, plot, [[0, ISCO], [TAU, ISCO]], INK.gr, 1, [4, 4]);
        drawCurve(ctx, plot, [[0, 2], [TAU, 2]], INK.horizonEdge, 1, [4, 4]);
        drawCurve(ctx, plot, run.samples.map((s) => [s.tau, s.r] as [number, number]), INK.energy, 2);
      }
    },
    [run],
  );

  const stable = c.stable;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`A circular orbit at ${fmt(r, 2)} M given a kick ${run.fate === 'plunged' ? 'plunges into the hole' : run.fate === 'escaped' ? 'escapes' : 'stays bound'}`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Radius of the circular orbit" value={r} displayValue={`${fmt(r, 2)} M`} min={3.2} max={14} step={0.02} onValueChange={setR} />
        <LabeledSlider label="Outward kick, dr/dτ" value={kick} displayValue={fmt(kick, 3)} min={-0.03} max={0.03} step={0.001} onValueChange={setKick} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(100 * bindingEnergy(r), 2)}%`} label="of rest energy given up to get there" tone="emerald" />
          <DemoStat value={`${fmt(c.speed, 3)} c`} label="speed, measured by a hovering observer" />
          <DemoStat value={`${fmt(periodT, 0)} M`} label="period, far-away clock" />
          <DemoStat value={run.fate === 'running' ? `${fmt(lo, 2)}–${fmt(hi, 2)} M` : run.fate} label="after the kick" alarming={run.fate === 'plunged'} tone="teal" />
        </div>
        <DemoCallout>
          {stable ? (
            <>
              At {fmt(r, 2)} M the circle sits at the bottom of a dip in the potential. The kick makes the particle swing between {fmt(lo, 2)} and {fmt(hi, 2)} M and back; the orbit survives.
              {r < 6.5 && ' The dip is very shallow this close to 6M, so the swings are wide and slow.'}
            </>
          ) : run.fate === 'running' ? (
            <>
              Inside 6M every circular orbit sits on top of a hump. With{kick === 0 ? ' no kick' : ' so small a kick'} the particle balances for a while, but any push, even rounding error, ends it.
            </>
          ) : (
            <>
              Inside 6M every circular orbit sits on top of a hump, so the smallest push sends the particle {run.fate === 'plunged' ? 'down into the hole' : 'outwards'}. Gas in an accretion disk spirals
              inwards to this radius, then falls in.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>kicked orbit</Key>
          <Key colour={INK.gr} dashed>
            innermost stable circular orbit, 6M
          </Key>
          <Key colour={INK.light} dashed>
            photon sphere, 3M
          </Key>
        </Legend>
        <DemoNote>
          Circular orbits: L² = r²/(r − 3), E = (1 − 2/r)/√(1 − 3/r), Ω = r<sup>−3/2</sup> in units of M. The energy given up is 1 − E, about 5.7% at 6M.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
