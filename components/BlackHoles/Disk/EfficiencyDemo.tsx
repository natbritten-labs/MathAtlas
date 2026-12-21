'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FUSION_EFFICIENCY } from '@/lib/black-holes/disk';
import { efficiency, iscoRadius } from '@/lib/black-holes/kerr';
import { C, M_SUN, YEAR, sci, trim } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, makePlot, useCanvas } from '../shared/kit';

/**
 * The fraction of rest energy that gas radiates on its way down a thin disk, 1 − E at the
 * innermost stable orbit, against the black hole's spin, with hydrogen fusion for scale. The
 * luminosity slider turns it into the mass a quasar must swallow per year.
 */

const L_SUN = 3.828e26;

export function EfficiencyDemo() {
  const [spin, setSpin] = useState(0);
  const [logL, setLogL] = useState(39);
  const eta = efficiency(Math.abs(spin), spin >= 0);
  const isco = iscoRadius(Math.abs(spin), spin >= 0);
  const L = 10 ** logL;
  const perYear = (L / (eta * C * C)) * YEAR / M_SUN;
  const fusionPerYear = (L / (FUSION_EFFICIENCY * C * C)) * YEAR / M_SUN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-1, 1], [0, 0.45], { left: 56, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [-1, -0.5, 0, 0.5, 1], [0, 0.1, 0.2, 0.3, 0.4], {
        xLabel: 'spin a (negative: disk turns against the hole)',
        yLabel: 'efficiency',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      const pts: [number, number][] = [];
      for (let a = -0.999; a <= 0.999; a += 0.003) pts.push([a, efficiency(Math.abs(a), a >= 0)]);
      pts.push([0.999, efficiency(0.999, true)]);
      drawCurve(ctx, plot, pts, INK.gr, 2.4);
      drawCurve(ctx, plot, [[-1, FUSION_EFFICIENCY], [1, FUSION_EFFICIENCY]], INK.energy, 1.5, [6, 4]);
      disc(ctx, plot.x(spin), plot.y(eta), 6, INK.gr);
    },
    [spin],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[280px] w-full" role="img" aria-label={`At spin ${fmt(spin, 3)} a thin disk radiates ${fmt(eta * 100, 1)} percent of the rest energy of the gas`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Spin of the hole, a = J/M² (sign: same or opposite way to the disk)" aria-label="Spin of the hole" value={spin} displayValue={fmt(spin, 3)} min={-0.998} max={0.998} step={0.001} onValueChange={setSpin} />
        <LabeledSlider label="Luminosity of the quasar" value={logL} displayValue={`${sci(L, 2)} W`} min={30} max={41} step={0.05} onValueChange={setLogL} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(eta * 100, 2)}%`} label="of rest energy radiated" tone="teal" />
          <DemoStat value={`${fmt(isco, 2)} M`} label="innermost stable orbit" />
          <DemoStat value={`${trim(eta / FUSION_EFFICIENCY)}×`} label="hydrogen fusion’s 0.71%" tone="emerald" />
          <DemoStat value={`${trim(perYear)} M☉/yr`} label="gas swallowed per year" tone="amber" />
        </div>
        <DemoCallout>
          At {sci(L, 2)} W, {trim(L / L_SUN)} times the Sun’s output, the hole must swallow {trim(perYear)} solar masses of gas a year. A star running on fusion would need to burn{' '}
          {trim(fusionPerYear)} solar masses of hydrogen a year for the same power.{' '}
          {spin > 0.9
            ? 'The disk can reach close to a fast-spinning hole, so the gas falls further before it plunges and gives up much more energy.'
            : spin < -0.5
              ? 'Gas orbiting against the spin must stop further out, so it gives up less energy.'
              : 'For a hole that does not spin, the figure is 1 − √(8/9) = 5.72%.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>thin disk: 1 − E at the innermost stable orbit</Key>
          <Key colour={INK.energy} dashed>
            hydrogen fusion
          </Key>
        </Legend>
        <DemoNote>
          Efficiency of a Novikov–Thorne thin disk, from the Kerr circular-orbit energy at the innermost stable orbit of J. M. Bardeen, W. H. Press and S. A. Teukolsky (1972). Fusion of hydrogen
          to helium releases 0.71% of the rest mass. The brightest quasars approach 10⁴¹ W.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
