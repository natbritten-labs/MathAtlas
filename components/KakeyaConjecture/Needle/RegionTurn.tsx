'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { polygonArea } from '@/lib/kakeya/geometry';
import { type RegionId, SweepRaster, needleAngle, palPhase, region } from '@/lib/kakeya/needle';
import { INK, disc, makeView, segment, tracePolygon, useAnimationLoop, useCanvas } from '../shared/canvas';
import { fixed } from '../shared/format';
import { drawRaster } from './raster';

/**
 * The three classical ways to turn a needle, each computed exactly: a disc (spin about the middle),
 * Kakeya's deltoid (the needle is the chord from z(σ) to z(σ + π)), and Pál's triangle (three
 * 60° swings about the corners with slides between). The swept area is measured as the motion runs.
 */

const BOX = { x0: -0.8, y0: -0.8, size: 1.6 };
const SAMPLES = 900;

const OPTIONS = [
  { value: 'disc' as const, label: 'Disc' },
  { value: 'deltoid' as const, label: 'Deltoid' },
  { value: 'pal' as const, label: 'Pál’s triangle' },
];

export function RegionTurn() {
  const [id, setId] = useState<RegionId>('deltoid');
  const [u, setU] = useState(0.35);
  const [playing, setPlaying] = useState(false);
  const r = useMemo(() => region(id), [id]);
  const polygonMeasured = useMemo(() => polygonArea(r.polygon), [r]);
  const sweep = useRef<{ raster: SweepRaster; id: RegionId; upTo: number } | null>(null);

  // Replay the motion from 0 to u through the raster (restarting if u moved backwards).
  const raster = useMemo(() => {
    let s = sweep.current;
    if (!s || s.id !== id || u < s.upTo) {
      s = { raster: new SweepRaster(360, BOX), id, upTo: 0 };
      s.raster.moveTo(r.needle(0));
    }
    const from = Math.round(s.upTo * SAMPLES);
    const to = Math.round(u * SAMPLES);
    for (let i = from + 1; i <= to; i++) s.raster.moveTo(r.needle(i / SAMPLES));
    s.upTo = to / SAMPLES;
    sweep.current = s;
    return s.raster;
  }, [id, u, r]);

  const uRef = useRef(u);
  uRef.current = u;
  useAnimationLoop((dt) => {
    const next = Math.min(1, uRef.current + dt * 0.12);
    uRef.current = next;
    setU(next);
    if (next >= 1) setPlaying(false);
  }, playing);

  const needle = r.needle(u);
  const phase = id === 'pal' ? palPhase(u) : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height, [BOX.x0, BOX.x0 + BOX.size], [BOX.y0, BOX.y0 + BOX.size], 10);
      tracePolygon(ctx, view, r.polygon);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fill();
      drawRaster(ctx, view, raster, [56, 189, 248, 140]);
      tracePolygon(ctx, view, r.polygon);
      ctx.strokeStyle = INK.dim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const [a, b] = needle;
      segment(ctx, view, a, b, INK.needle, 4);
      disc(ctx, view.x(a[0]), view.y(a[1]), 5, INK.accent);
      disc(ctx, view.x(b[0]), view.y(b[1]), 6, '#f8fafc');
    },
    [r, raster.count, u]
  );

  const turned = Math.abs(raster.turned);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas
          ref={ref}
          className="h-[320px] w-full rounded sm:h-[380px]"
          role="img"
          aria-label={`A unit needle turning inside ${r.name}, with the area swept so far shaded`}
        />
        <div className="grid grid-cols-2 content-start gap-3 md:grid-cols-1">
          <DemoStat value={`${r.areaText} = ${fixed(r.area, 4)}`} label="area of the region (exact)" />
          <DemoStat value={fixed(polygonMeasured, 4)} label="area of the drawn outline (shoelace)" />
          <DemoStat value={fixed(raster.area, 4)} label="area swept so far (measured)" tone="cyan" />
          <DemoStat value={`${((turned * 180) / Math.PI).toFixed(0)}°`} label={`turned so far; direction ${((((needleAngle(needle) * 180) / Math.PI) % 360 + 360) % 360).toFixed(0)}°`} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          options={OPTIONS}
          value={id}
          onValueChange={(v) => {
            setId(v);
            setU(0);
            setPlaying(false);
          }}
          aria-label="Region"
        />
        <LabeledSlider label="Progress of the half-turn" min={0} max={1} step={0.001} value={u} displayValue={`${(u * 100).toFixed(0)}%`} onValueChange={(v) => { setPlaying(false); setU(v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (u >= 1) setU(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : u >= 1 ? 'Play again' : 'Play'}
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.needle}>the needle</Key>
          <Key colour="#f8fafc">its head</Key>
          <Key colour={INK.area}>swept so far</Key>
          <Key colour={INK.dim}>the region</Key>
        </Legend>
        <RegionCallout id={id} u={u} swept={raster.area} area={r.area} phase={phase} />
        <DemoNote>
          Each motion is computed from its formula: in the deltoid z(t) = ¼(2e<sup>it</sup> + e<sup>−2it</sup>) the needle is the chord from z(σ) to z(σ + π), which has length 1,
          direction σ and touches the curve; in Pál’s triangle (side 2/√3) the needle swings 60° about a corner and slides along a side, three times. The swept
          area is measured on a 360 × 360 grid, so it reads slightly under the exact area.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RegionCallout({
  id,
  u,
  swept,
  area,
  phase,
}: {
  id: RegionId;
  u: number;
  swept: number;
  area: number;
  phase: { index: number; kind: 'rotate' | 'slide' } | null;
}) {
  if (u >= 1) {
    return (
      <DemoCallout tone="emerald">
        Turned end for end. The needle swept {fixed(swept, 3)} of the region’s {fixed(area, 3)}: it needs all of it.{' '}
        {id === 'disc'
          ? 'The disc is the obvious answer and the worst of the three.'
          : id === 'deltoid'
            ? 'The deltoid is half the disc, and it was Kakeya’s guess for the smallest region of all.'
            : 'The triangle is not as small as the deltoid, but it is convex, and among convex regions nothing smaller works.'}
      </DemoCallout>
    );
  }
  if (id === 'disc') {
    return (
      <DemoCallout>
        Spinning about its middle, each end of the needle traces the circle of radius ½, so the whole disc of area π/4 gets swept. Every other method on this page
        does better.
      </DemoCallout>
    );
  }
  if (id === 'deltoid') {
    return (
      <DemoCallout>
        Both ends stay on the curve and the needle stays tangent to it, sliding and turning at once. While the needle makes its half-turn, its midpoint goes
        once round the circle inscribed in the deltoid, the other way. The region is half the area of the disc.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      {phase?.kind === 'rotate'
        ? `Swinging 60° about a corner. The far end traces an arc of radius 1, and since the triangle has height 1 the arc just touches the opposite side: there is no room to spare.`
        : `Sliding along a side to the next corner. A slide along the needle’s own line sweeps no area, so these moves are free.`}{' '}
      Three swings of 60° make the half-turn.
    </DemoCallout>
  );
}
