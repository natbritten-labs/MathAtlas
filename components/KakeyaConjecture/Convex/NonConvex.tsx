'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type Point, convexHull, polygonArea } from '@/lib/kakeya/geometry';
import { PAL_AREA, deltoidNeedle, deltoidPolygon } from '@/lib/kakeya/needle';
import { coverSegment, defaultAlpha, hullArea, twoTreeCover } from '@/lib/kakeya/besicovitch';
import { INK, label, makeView, segment, tracePolygon, useCanvas } from '../shared/canvas';
import { degrees, fixed, percent } from '../shared/format';
import { useUnionArea } from '../Besicovitch/useUnionArea';

/**
 * Drop convexity and the triangle is beaten. Kakeya's deltoid and a pair of Perron trees both hold
 * a unit segment in every direction with less area than 1/√3, while their convex hulls, which are
 * convex sets with the same property, still need more than 1/√3.
 */

type SetId = 'deltoid' | 'trees';

export function NonConvex() {
  const [id, setId] = useState<SetId>('deltoid');
  const [depth, setDepth] = useState(4);
  const [dir, setDir] = useState(60);

  const deltoid = useMemo(() => deltoidPolygon(1440), []);
  const cover = useMemo(() => twoTreeCover(depth, defaultAlpha(depth), [-0.15, 0.1]), [depth]);
  const union = useUnionArea(id === 'trees' ? cover.triangles : null);

  const angle = (dir * Math.PI) / 180;
  const deltoidHull = useMemo(() => convexHull(deltoid), [deltoid]);
  const treeHull = useMemo(() => convexHull(cover.triangles.flat()), [cover]);

  const area = id === 'deltoid' ? polygonArea(deltoid) : union.area;
  const hArea = id === 'deltoid' ? polygonArea(deltoidHull) : hullArea(cover.triangles);
  const seg: [Point, Point] | null = id === 'deltoid' ? (deltoidNeedle(angle) as [Point, Point]) : coverSegment(cover, angle)?.segment ?? null;

  const ref = useCanvas(
    (ctx, w, h) => {
      const hull = id === 'deltoid' ? deltoidHull : treeHull;
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const [x, y] of hull) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      const view = makeView(w, h, [x0 - 0.1, x1 + 0.1], [y0 - 0.1, y1 + 0.1], 10);
      tracePolygon(ctx, view, hull);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = INK.dim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      if (id === 'deltoid') {
        tracePolygon(ctx, view, deltoid);
        ctx.fillStyle = INK.areaSoft;
        ctx.fill();
        ctx.strokeStyle = INK.area;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        for (const t of cover.triangles) {
          tracePolygon(ctx, view, t);
          ctx.fill();
        }
      }
      if (seg) segment(ctx, view, seg[0], seg[1], INK.needle, 3);
      label(ctx, 'dashed: convex hull', 8, h - 10, INK.dim);
    },
    [id, deltoid, deltoidHull, treeHull, cover, seg]
  );

  const beats = Number.isFinite(area) && area < PAL_AREA;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[320px] w-full rounded"
          role="img"
          aria-label="A non-convex set in blue holding a unit segment in the chosen direction, with its convex hull dashed"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(area) ? fixed(area, 4) : `${percent(union.progress, 0)}…`} label="area of the set" tone="cyan" />
          <DemoStat value={fixed(PAL_AREA, 4)} label="Pál’s triangle, 1/√3" tone="emerald" />
          <DemoStat value={fixed(hArea, 4)} label="area of its convex hull" />
          <DemoStat value={Number.isFinite(area) ? percent(area / PAL_AREA, 0) : '–'} label="set ÷ triangle" tone={beats ? 'emerald' : 'rose'} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Set"
          value={id}
          onValueChange={setId}
          options={[
            { value: 'deltoid', label: 'Kakeya’s deltoid' },
            { value: 'trees', label: 'Two Perron trees' },
          ]}
        />
        {id === 'trees' && <LabeledSlider label="Depth of each tree (2ᵏ slivers)" min={0} max={7} value={depth} onValueChange={setDepth} />}
        <LabeledSlider label="Direction of the unit segment" min={0} max={179} value={dir} displayValue={degrees(angle, 0)} onValueChange={setDir} />
        <Legend>
          <Key colour={INK.area}>the set</Key>
          <Key colour={INK.needle}>its unit segment in the chosen direction</Key>
          <Key colour={INK.dim} dashed>
            convex hull
          </Key>
        </Legend>
        <NonConvexCallout id={id} area={area} hull={hArea} depth={depth} />
        <DemoNote>
          The deltoid is traced with 1,440 points (its exact area is π/8 ≈ 0.3927); its unit segment in direction σ joins the points at parameters σ and σ + π. The
          trees are Perron trees with base 2 and height 1, the second turned a quarter turn, and their area is the exact area of the union of the triangles. Each
          tree’s triangles hold unit segments in a 90° fan of directions, so the two together hold one in every direction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function NonConvexCallout({ id, area, hull, depth }: { id: SetId; area: number; hull: number; depth: number }) {
  if (!Number.isFinite(area)) return <DemoCallout>Computing the exact area of the union…</DemoCallout>;
  if (id === 'deltoid') {
    return (
      <DemoCallout tone="emerald">
        The deltoid has area {fixed(area, 4)}, about {percent(area / PAL_AREA, 0)} of Pál’s triangle, yet it holds a unit segment in every direction (drag the
        direction slider). It is not convex: its convex hull, a triangle with corners at the three cusps, has area {fixed(hull, 4)}, more than 1/√3, as Pál’s theorem
        requires of any convex set.
      </DemoCallout>
    );
  }
  if (area >= PAL_AREA) {
    return (
      <DemoCallout>
        At depth {depth} the two trees cover {fixed(area, 4)}, more than the triangle. Deepen them: sliding more slivers together makes the overlaps grow.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      At depth {depth} the two trees hold a unit segment in every direction in area {fixed(area, 4)}, less than Pál’s {fixed(PAL_AREA, 4)}, while their convex hull
      needs {fixed(hull, 4)}. Without convexity there is no floor at all: deeper trees keep shrinking, as{' '}
      <Link href="/kakeya-conjecture/besicovitch-sets" className="text-module hover:underline">
        Besicovitch Sets
      </Link>{' '}
      shows.
    </DemoCallout>
  );
}
