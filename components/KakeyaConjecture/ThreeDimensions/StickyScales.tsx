'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { twoScale } from '@/lib/kakeya/tubes3d';
import { type ScaleSample, rescaleGroup, scaleSample } from '@/lib/kakeya/sticky';
import { TubeViewer3D } from '../shared/TubeViewer3D';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, num } from '../shared/format';

/**
 * Sticky and non-sticky two-scale tube families: the union measured at many scales, and one fat tube
 * rescaled to show the fine structure inside it.
 */

const DELTA = 0.02;
const RADII = [0.015, 0.022, 0.033, 0.05, 0.075, 0.11, 0.16];
/** Finer voxels for thin tubes, coarser for fat ones, to keep each measurement quick. */
const gridFor = (r: number) => (r < 0.05 ? 64 : 40);
const AMBER = 0xfbbf24;
const FUCHSIA = 0xf0abfc;

export function StickyScales() {
  const [coarse, setCoarse] = useState(10);
  const [fine, setFine] = useState(10);
  const [rho, setRho] = useState(0.2);
  const [sticky, setSticky] = useState(true);
  const [view, setView] = useState<'family' | 'inside'>('family');
  const [group, setGroup] = useState(0);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);

  const families = useMemo(
    () => ({ sticky: twoScale(coarse, fine, rho, true, seed), loose: twoScale(coarse, fine, rho, false, seed) }),
    [coarse, fine, rho, seed]
  );
  const tubes = sticky ? families.sticky : families.loose;
  const g = Math.min(group, coarse - 1);
  const shown = useMemo(() => (view === 'family' ? tubes : rescaleGroup(tubes, g, fine, rho)), [view, tubes, g, fine, rho]);
  const colours = useMemo(() => (view === 'family' ? tubes.map((_, i) => (Math.floor(i / fine) === g ? FUCHSIA : AMBER)) : AMBER), [view, tubes, fine, g]);

  // Scale profiles for both families, measured a few radii per frame.
  const key = `${coarse}|${fine}|${rho}|${seed}`;
  const profile = useRef<{ key: string; sticky: ScaleSample[]; loose: ScaleSample[] }>({ key: '', sticky: [], loose: [] });
  if (profile.current.key !== key) profile.current = { key, sticky: [], loose: [] };
  const total = 2 * RADII.length;
  const measured = profile.current.sticky.length + profile.current.loose.length;
  useChunkedLoop(
    (budget) => {
      const p = profile.current;
      const t0 = performance.now();
      while (p.sticky.length + p.loose.length < total && performance.now() - t0 < budget) {
        if (p.sticky.length <= p.loose.length) p.sticky.push(scaleSample(families.sticky, RADII[p.sticky.length], gridFor(RADII[p.sticky.length])));
        else p.loose.push(scaleSample(families.loose, RADII[p.loose.length], gridFor(RADII[p.loose.length])));
      }
      setTick((t) => (t + 1) % 1_000_000);
      return p.sticky.length + p.loose.length < total;
    },
    measured < total,
    { budgetMs: 14 }
  );

  const prof = profile.current;
  const chart = useCanvas(
    (ctx, width, height) => {
      const lx = (r: number) => Math.log10(r);
      const N = coarse * fine;
      const yMax = Math.log10(N) + 0.3;
      const plot = makePlot(width, height, [lx(RADII[0]), lx(RADII[RADII.length - 1])], [0, yMax], { left: 46, right: 12, top: 14, bottom: 38 });
      const xt = [0.02, 0.05, 0.1].map(lx);
      const yt = [1, 10, 100, 1000].filter((v) => Math.log10(v) <= yMax).map((v) => Math.log10(v));
      drawAxes(ctx, plot, xt, yt, { xLabel: 'scale r (tube radius)', fmtX: (v) => String(Number((10 ** v).toPrecision(1))), fmtY: (v) => String(Math.round(10 ** v)) });
      // Reference levels: all thin tubes, and one tube per fat tube.
      drawCurve(ctx, plot, [[lx(RADII[0]), Math.log10(N)], [lx(RADII[RADII.length - 1]), Math.log10(N)]], INK.muted, 1, [3, 4]);
      drawCurve(ctx, plot, [[lx(RADII[0]), Math.log10(coarse)], [lx(RADII[RADII.length - 1]), Math.log10(coarse)]], INK.muted, 1, [3, 4]);
      label(ctx, `${N} thin tubes`, plot.left + plot.width - 4, plot.y(Math.log10(N)) - 9, INK.dim, 'right');
      label(ctx, `${coarse} fat tubes`, plot.left + plot.width - 4, plot.y(Math.log10(coarse)) + 10, INK.dim, 'right');
      // ρ/2, the fat tubes' radius.
      drawCurve(ctx, plot, [[lx(rho / 2), 0], [lx(rho / 2), yMax]], INK.accentSoft, 2);
      // Labelled at the foot of the line, clear of the reference labels on the right.
      const rhoX = plot.x(lx(rho / 2));
      const nearRight = rhoX > plot.left + plot.width * 0.85;
      label(ctx, 'ρ/2', rhoX + (nearRight ? -4 : 4), plot.top + plot.height - 8, INK.accent, nearRight ? 'right' : 'left');
      for (const [samples, colour] of [
        [prof.loose, INK.gap],
        [prof.sticky, INK.proved],
      ] as const) {
        const pts: [number, number][] = samples.map((s) => [lx(s.radius), Math.log10(Math.max(1, s.distinct))]);
        drawCurve(ctx, plot, pts, colour, 2);
        for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3, colour);
      }
    },
    [prof.sticky.length, prof.loose.length, coarse, fine, rho]
  );

  const at = (samples: ScaleSample[], r: number) => samples.find((s) => Math.abs(s.radius - r) < 1e-9);
  const coarseR = RADII.reduce((best, r) => (Math.abs(r - rho / 2) < Math.abs(best - rho / 2) ? r : best), RADII[0]);
  const stickyCoarse = at(prof.sticky, coarseR);
  const looseCoarse = at(prof.loose, coarseR);
  const fineS = at(sticky ? prof.sticky : prof.loose, RADII[0]);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <TubeViewer3D
          tubes={shown}
          radius={view === 'family' ? DELTA / 2 : DELTA / 2 / rho}
          colours={colours}
          opacity={0.45}
          height={340}
          ariaLabel={view === 'family' ? `${tubes.length} thin tubes in ${coarse} groups; drag to rotate` : `The thin tubes of one fat tube, rescaled to unit width; drag to rotate`}
        />
        <div className="space-y-3">
          <canvas
            ref={chart}
            className="h-[260px] w-full rounded"
            role="img"
            aria-label="How many tubes the family looks like at each scale, for the sticky family in emerald and the non-sticky one in rose, on log scales"
          />
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={stickyCoarse ? num(stickyCoarse.distinct, 3) : '…'} label={`sticky: tubes seen at r = ${coarseR}`} tone="emerald" />
            <DemoStat value={looseCoarse ? num(looseCoarse.distinct, 3) : '…'} label={`non-sticky: tubes seen at r = ${coarseR}`} tone="rose" />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Family"
            options={[
              { value: 'sticky', label: 'Sticky', tone: 'emerald' },
              { value: 'loose', label: 'Not sticky', tone: 'rose' },
            ]}
            value={sticky ? 'sticky' : 'loose'}
            onValueChange={(v) => setSticky(v === 'sticky')}
          />
          <OptionGroup
            aria-label="View"
            options={[
              { value: 'family', label: 'Whole family' },
              { value: 'inside', label: 'Inside one fat tube, rescaled' },
            ]}
            value={view}
            onValueChange={(v) => setView(v as 'family' | 'inside')}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New family</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Fat tubes (coarse directions)" min={4} max={16} value={coarse} onValueChange={(v) => setCoarse(Math.round(v))} />
          <LabeledSlider label="Thin tubes in each" min={3} max={14} value={fine} onValueChange={(v) => setFine(Math.round(v))} />
          <LabeledSlider label="Fat tube width ρ" min={0.1} max={0.3} step={0.01} value={rho} displayValue={fixed(rho, 2)} onValueChange={setRho} />
          <LabeledSlider label="Highlighted fat tube" min={0} max={coarse - 1} value={g} onValueChange={(v) => setGroup(Math.round(v))} />
        </div>
        <Legend>
          <Key colour={INK.tube}><span>thin tubes (width δ = {DELTA})</span></Key>
          <Key colour={INK.needle}>the highlighted group</Key>
          <Key colour={INK.proved}>sticky family</Key>
          <Key colour={INK.gap}>non-sticky family, same directions</Key>
        </Legend>
        <StickyCallout sticky={sticky} view={view} coarse={coarse} fine={fine} s={stickyCoarse} l={looseCoarse} fineS={fineS} />
        <DemoNote>
          Each family has {coarse} spread-out coarse directions; around each, {fine} thin tubes point within angle ρ of it. In the sticky family the thin tubes also sit
          inside a common fat tube; in the other they keep their directions but are scattered. The chart thickens every tube to radius r, measures the union’s volume
          on a voxel grid (64³ for thin tubes, 40³ for fat ones), and divides by one tube’s volume: roughly how many essentially different tubes the family looks like at scale r. The rescaled view
          stretches one fat tube across by 1/ρ, so its thin tubes become tubes of width δ/ρ with spread-out directions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function StickyCallout({
  sticky,
  view,
  coarse,
  fine,
  s,
  l,
  fineS,
}: {
  sticky: boolean;
  view: 'family' | 'inside';
  coarse: number;
  fine: number;
  s?: ScaleSample;
  l?: ScaleSample;
  fineS?: ScaleSample;
}) {
  if (!s || !l) return <DemoCallout>Measuring the union at seven scales…</DemoCallout>;
  if (view === 'inside')
    return (
      <DemoCallout tone={sticky ? 'emerald' : 'rose'}>
        {sticky
          ? `Rescaled, the ${fine} thin tubes inside one fat tube look like a small Kakeya-type family of their own: tubes in spread-out directions filling a unit tube. That is the self-similarity: the same picture at the coarse scale and inside each fat tube.`
          : `Without stickiness the thin tubes that share a coarse direction are not inside one fat tube, so rescaling a single tube’s neighbourhood shows only scattered fragments: there is no copy of the whole picture at the finer scale.`}
      </DemoCallout>
    );
  return (
    <DemoCallout tone={sticky ? 'emerald' : 'rose'}>
      At the finest scale both families look like about {fineS ? Math.round(fineS.distinct) : coarse * fine} tubes (a little under the {coarse * fine} drawn, where
      they overlap). Thickened to the fat tubes’ width, the sticky family looks like {num(s.distinct, 1)} tubes and the other like {num(l.distinct, 1)}: the sticky
      tubes are merging towards {coarse} fat tubes, each holding a rescaled copy of the same kind of family. Katz, Łaba and Tao showed that a Besicovitch set in ℝ³
      with Minkowski dimension near 5/2 would have tubes that are sticky, plany and grainy; Wang and Zahl settled the sticky case first, in 2022.
    </DemoCallout>
  );
}
