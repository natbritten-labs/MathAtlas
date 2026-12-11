'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type BrushVolumes, type VoxelMaskJob, brushJob, brushSummary, capsuleVolume } from '@/lib/kakeya/brush';
import { hairbrush } from '@/lib/kakeya/tubes3d';
import { TubeViewer3D } from '../shared/TubeViewer3D';
import { INK, drawAxes, intTicks, label, makePlot, niceTicks, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, grouped, percent } from '../shared/format';

/**
 * Wolff's hairbrush: a stem tube, and tubes crossing it, grouped into planes through the stem. The
 * voxel volume of each plane's tubes, their sum, and the volume of the whole brush: different planes
 * share almost nothing, and what they share sits next to the stem.
 */

const RADIUS = 0.025;
const GRID = 72;
const STEM_COLOUR = 0xe879f9;

/** A colour per plane, spread round the hue circle. */
function planeColour(p: number, planes: number): string {
  return `hsl(${Math.round((360 * p) / Math.max(1, planes) + 20) % 360}, 80%, 62%)`;
}

function hslToHex(css: string): number {
  const m = css.match(/hsl\((\d+), (\d+)%, (\d+)%\)/);
  if (!m) return 0xfbbf24;
  const h = Number(m[1]) / 360;
  const s = Number(m[2]) / 100;
  const l = Number(m[3]) / 100;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    const u = ((t % 1) + 1) % 1;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  const c = [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255));
  return (c[0] << 16) | (c[1] << 8) | c[2];
}

export function HairbrushDemo() {
  const [planes, setPlanes] = useState(8);
  const [perPlane, setPerPlane] = useState(10);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const tubes = useMemo(() => hairbrush(planes, perPlane, seed), [planes, perPlane, seed]);
  const colours = useMemo(
    () => tubes.map((_, i) => (i === 0 ? STEM_COLOUR : hslToHex(planeColour(Math.floor((i - 1) / perPlane), planes)))),
    [tubes, planes, perPlane]
  );
  const key = `${planes}:${perPlane}:${seed}`;
  const state = useRef<{ key: string; job: VoxelMaskJob; result: BrushVolumes | null } | null>(null);
  if (!state.current || state.current.key !== key) state.current = { key, job: brushJob(tubes, planes, perPlane, RADIUS, GRID), result: null };
  const st = state.current;

  useChunkedLoop(
    (ms) => {
      const s = state.current;
      if (!s || s.result) return false;
      s.job.step(ms);
      if (s.job.done) {
        s.result = brushSummary(s.job, planes);
        setTick((t) => (t + 1) % 1_000_000);
        return false;
      }
      return true;
    },
    !st.result,
    { budgetMs: 12 }
  );

  const res = st.result;
  const ref = useCanvas(
    (ctx, width, height) => {
      if (!res) {
        label(ctx, 'Counting voxels…', 12, 20, INK.dim);
        return;
      }
      const naive = perPlane * capsuleVolume(RADIUS);
      // Keep the no-overlap level inside the chart so the dashed line is always visible.
      const top = Math.max(0.01, naive, ...res.perPlane) * 1.15;
      const plot = makePlot(width, height, [0.4, planes + 0.6], [0, top], { left: 48, right: 10, top: 12, bottom: 34 });
      drawAxes(ctx, plot, intTicks(1, planes, 8), niceTicks(0, top, 4), { xLabel: 'plane through the stem', fmtY: (v) => v.toFixed(3) });
      const bw = Math.max(2, (plot.x(1) - plot.x(0)) * 0.7);
      res.perPlane.forEach((v, p) => {
        ctx.fillStyle = planeColour(p, planes);
        const y = plot.y(v);
        ctx.fillRect(plot.x(p + 1) - bw / 2, y, bw, plot.y(0) - y);
      });
      ctx.strokeStyle = INK.tube;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(naive));
      ctx.lineTo(plot.left + plot.width, plot.y(naive));
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `${perPlane} × |T|`, plot.left + plot.width - 4, plot.y(naive) - 8, INK.tube, 'right');
    },
    [res, planes, perPlane]
  );

  const sharedShare = res && res.sumPlanes > 0 ? res.shared / res.sumPlanes : Number.NaN;
  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <TubeViewer3D
            tubes={tubes}
            radius={RADIUS}
            colours={colours}
            opacity={0.35}
            height={300}
            ariaLabel={`A hairbrush: a fuchsia stem and ${planes * perPlane} tubes crossing it, in ${planes} planes through the stem, each plane its own colour`}
          />
          <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Bar chart of the volume of each plane's tubes, against the volume they would have with no overlap" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={res ? fixed(res.sumPlanes, 4) : '…'} label="Σ of the plane volumes" tone="amber" />
          <DemoStat value={res ? fixed(res.union, 4) : '…'} label="volume of the whole brush" tone="cyan" />
          <DemoStat value={Number.isFinite(sharedShare) ? percent(sharedShare) : '…'} label="shared by two or more planes" tone="fuchsia" />
          <DemoStat
            value={res && res.shared > 0 ? percent(res.sharedNearStem / res.shared, 0) : '–'}
            label="of that within 4 radii of the stem"
          />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Planes through the stem" min={1} max={16} value={planes} onValueChange={setPlanes} />
          <LabeledSlider label="Tubes per plane" min={2} max={16} value={perPlane} onValueChange={setPerPlane} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New crossing points</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.accent}>the stem</Key>
          <Key colour={planeColour(0, 3)}>one colour per plane</Key>
          <Key colour={INK.tube} dashed>
            plane volume with no overlap
          </Key>
        </Legend>
        <HairbrushCallout planes={planes} perPlane={perPlane} res={res} />
        <DemoNote>
          Each tube crosses the stem at a random height, at an angle of at least 25° to it, and lies in one of the planes through the stem (evenly spaced in angle).
          Volumes are voxel counts on a 72³ grid over [−0.75, 0.75]³, tube radius 0.025; the stem itself is left out of the plane volumes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function HairbrushCallout({ planes, perPlane, res }: { planes: number; perPlane: number; res: BrushVolumes | null }) {
  if (!res) return <DemoCallout>Counting voxels…</DemoCallout>;
  if (planes === 1) {
    return (
      <DemoCallout>
        One plane is a two-dimensional problem: {grouped(perPlane)} tubes crossing a line, in a slab of thickness δ. Add planes and watch whether their volumes
        add up.
      </DemoCallout>
    );
  }
  const lost = res.sumPlanes > 0 ? 1 - res.union / res.sumPlanes : 0;
  return (
    <DemoCallout tone="fuchsia">
      The {grouped(planes)} planes have volumes summing to {fixed(res.sumPlanes, 4)}, and the brush as a whole has volume {fixed(res.union, 4)}: only{' '}
      {percent(lost)} is lost to overlap between planes{res.shared > 0 ? `, and ${percent(res.sharedNearStem / res.shared, 0)} of the shared volume sits right next to the stem` : ''}. Two planes through the stem meet only in the stem&rsquo;s neighbourhood,
      so tubes in different planes barely meet. That is Wolff&rsquo;s point: the brush is at least as big as the sum of its planes, and each plane is a planar Kakeya
      problem, which is solved.
    </DemoCallout>
  );
}
