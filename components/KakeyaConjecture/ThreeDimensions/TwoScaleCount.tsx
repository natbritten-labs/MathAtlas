'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { twoScale } from '@/lib/kakeya/tubes3d';
import { multiscaleCount } from '@/lib/kakeya/sticky';
import { INK, drawAxes, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { fixed } from '../shared/format';

/**
 * The multiscale count from the Wang–Zahl proof, μ_T ≤ μ_coarse · μ_fine, measured on a two-scale
 * family, next to the older estimate with μ_Tρ in place of μ_coarse.
 */

const GRID = 40;

export function TwoScaleCount() {
  const [rho, setRho] = useState(0.25);
  const [width, setWidth] = useState(0.08);
  const [sticky, setSticky] = useState(true);
  const coarse = 10;
  const fine = 12;
  const tubes = useMemo(() => twoScale(coarse, fine, rho, sticky, 5), [rho, sticky]);
  const m = useMemo(() => multiscaleCount(tubes, fine, width / 2, rho, GRID), [tubes, width, rho]);
  const efficient = m.muCoarse * m.muFineTypical;
  const older = m.muRho * m.muFineTypical;
  const strict = m.muCoarse * m.muFine;

  const ref = useCanvas(
    (ctx, w, h) => {
      const bars: { name: string; value: number; colour: string }[] = [
        { name: 'μ_T', value: m.muT, colour: INK.tube },
        { name: 'μ_coarse·μ_fine', value: efficient, colour: INK.proved },
        { name: 'μ_Tρ·μ_fine', value: older, colour: INK.muted },
      ];
      const top = Math.max(1, ...bars.map((b) => b.value)) * 1.15;
      const plot = makePlot(w, h, [0, bars.length], [0, top], { left: 40, right: 10, top: 14, bottom: 32 });
      drawAxes(ctx, plot, [], niceTicks(0, top, 4), { fmtY: (v) => fixed(v, v < 10 ? 1 : 0) });
      bars.forEach((b, i) => {
        const x0 = plot.x(i + 0.18);
        const x1 = plot.x(i + 0.82);
        ctx.fillStyle = b.colour;
        ctx.fillRect(x0, plot.y(b.value), x1 - x0, plot.y(0) - plot.y(b.value));
        label(ctx, fixed(b.value, 2), (x0 + x1) / 2, plot.y(b.value) - 9, INK.text, 'center');
        label(ctx, b.name, (x0 + x1) / 2, plot.y(0) + 16, INK.dim, 'center');
      });
    },
    [m, efficient, older]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[260px] w-full rounded"
          role="img"
          aria-label="Bars comparing the typical number of thin tubes through a point with the products of coarse and fine multiplicities"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(m.muT, 2)} label="μ_T: thin tubes through a typical point" tone="amber" />
          <DemoStat value={fixed(m.muCoarse, 2)} label="μ_coarse: fat tubes contributing there" tone="emerald" />
          <DemoStat value={fixed(m.muFineTypical, 2)} label="μ_fine: overlap inside one fat tube" tone="emerald" />
          <DemoStat value={fixed(m.muRho, 2)} label="μ_Tρ: fat tubes through the point" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Family"
          options={[
            { value: 'sticky', label: 'Sticky', tone: 'emerald' },
            { value: 'loose', label: 'Not sticky', tone: 'rose' },
          ]}
          value={sticky ? 'sticky' : 'loose'}
          onValueChange={(v) => setSticky(v === 'sticky')}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Fat tube width ρ" min={0.12} max={0.4} step={0.01} value={rho} displayValue={fixed(rho, 2)} onValueChange={setRho} />
          <LabeledSlider label="Thin tube width δ" min={0.04} max={0.12} step={0.01} value={width} displayValue={fixed(width, 2)} onValueChange={setWidth} />
        </div>
        <Legend>
          <Key colour={INK.tube}><span>μ<sub>T</sub>, measured</span></Key>
          <Key colour={INK.proved}>the efficient product</Key>
          <Key colour={INK.muted}>the older product</Key>
        </Legend>
        <DemoCallout tone={m.muT <= strict + 1e-9 ? 'emerald' : 'rose'}>
          At a typical point {fixed(m.muT, 2)} thin tubes overlap. They come from about {fixed(m.muCoarse, 2)} fat tubes, and inside one fat tube the thin tubes overlap
          about {fixed(m.muFineTypical, 2)}-fold (at most {m.muFine}-fold anywhere), so μ<sub>T</sub> ≤ μ<sub>coarse</sub>·μ<sub>fine</sub>. The older estimate counts every fat tube through the
          point, {fixed(m.muRho, 2)} on average, even those whose thin tubes miss it, and so overestimates by a factor of {m.muCoarse > 0 ? fixed(m.muRho / m.muCoarse, 2) : '–'}.
          In the proof, wasted factors like this compound over many scales; Zahl’s survey calls the efficient version a key new ingredient.
        </DemoCallout>
        <DemoNote>
          {coarse} fat tubes with {fine} thin tubes each, counted on a {GRID}³ voxel grid. At each covered voxel the number of thin tubes splits by fat tube, so it is at
          most (the number of fat tubes contributing) × (the largest contribution); averaging over the union gives μ<sub>T</sub> ≤ μ<sub>coarse</sub> × max μ<sub>fine</sub> exactly. The typical
          μ<sub>fine</sub> is the largest average overlap inside a single fat tube, which is the quantity in the survey’s inequality (3.7), stated there up to constant and
          logarithmic factors.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
