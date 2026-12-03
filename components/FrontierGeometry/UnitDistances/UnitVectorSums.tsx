'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { exponent, minkowskiWindow, unitPairs } from '@/lib/frontier-geometry/unit-distance';
import { INK, useCanvas2D } from '../shared/useCanvas2D';

/**
 * Project a window of a high-dimensional lattice to the plane. Each point is
 * Σ ε_i·u_i for unit vectors u_i and ε_i ∈ {0, …, w−1}, so stepping one
 * coordinate is a unit step. In general position nothing coincides and you get
 * k·w^{k−1}·(w−1) unit pairs on w^k points — linear in n. When the directions
 * are related (roots of unity), points collide and extra unit distances
 * appear. The 2026 construction is this picture in a number field, where the
 * supply of usable unit directions grows with the dimension.
 */

type Family = 'generic' | 'hex' | 'twelve';
const HEIGHT = 420;

function anglesFor(family: Family, k: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < k; i++) {
    if (family === 'generic') out.push(0.37 + i * 0.9137 * Math.PI * (1 + 0.071 * i));
    else if (family === 'hex') out.push((i * Math.PI) / 3);
    else out.push((i * Math.PI) / 6);
  }
  return out;
}

export function UnitVectorSums() {
  const [family, setFamily] = useState<Family>('twelve');
  const [k, setK] = useState(4);
  const [w, setW] = useState(3);

  const maxK = w >= 4 ? 4 : w === 3 ? 5 : 7;
  const kk = Math.min(k, maxK);
  const angles = useMemo(() => anglesFor(family, kk), [family, kk]);
  const points = useMemo(() => minkowskiWindow(angles, w), [angles, w]);
  const pairs = useMemo(() => unitPairs(points), [points]);
  const raw = w ** kk;

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      if (points.length === 0) return;
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const scale = Math.min((width - 40) / Math.max(maxX - minX, 1), (height - 40) / Math.max(maxY - minY, 1));
      const ox = width / 2 - ((minX + maxX) / 2) * scale;
      const oy = height / 2 + ((minY + maxY) / 2) * scale;
      const X = (x: number) => ox + x * scale;
      const Y = (y: number) => oy - y * scale;

      ctx.lineWidth = pairs.length > 3000 ? 0.5 : 1;
      ctx.strokeStyle = INK.accentSoft;
      ctx.beginPath();
      for (const [i, j] of pairs) {
        ctx.moveTo(X(points[i].x), Y(points[i].y));
        ctx.lineTo(X(points[j].x), Y(points[j].y));
      }
      ctx.stroke();

      const r = Math.max(1.4, Math.min(3.2, scale * 0.08));
      ctx.fillStyle = INK.accent;
      for (const p of points) {
        ctx.beginPath();
        ctx.arc(X(p.x), Y(p.y), r, 0, 2 * Math.PI);
        ctx.fill();
      }

      // the unit directions, as a key in the corner
      const kx = 46;
      const ky = height - 46;
      ctx.strokeStyle = INK.cool;
      ctx.lineWidth = 1.5;
      for (const a of angles) {
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx + 30 * Math.cos(a), ky - 30 * Math.sin(a));
        ctx.stroke();
      }
      ctx.fillStyle = INK.muted;
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.fillText('directions', kx - 28, ky + 44 - 4);
    },
    [points, pairs, angles]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Sums of unit vectors with unit-distance pairs joined" />
      <DemoControls>
        <OptionGroup
          aria-label="Directions"
          options={[
            { value: 'generic', label: 'Unrelated directions' },
            { value: 'hex', label: 'Multiples of 60°' },
            { value: 'twelve', label: 'Multiples of 30°' },
          ]}
          value={family}
          onValueChange={setFamily}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Directions k" value={kk} min={1} max={maxK} onValueChange={setK} />
          <LabeledSlider label="Steps per direction w" value={w} min={2} max={5} onValueChange={setW} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={points.length} label={`points (of ${raw} sums)`} />
          <DemoStat value={pairs.length} label="unit pairs" />
          <DemoStat value={(pairs.length / Math.max(points.length, 1)).toFixed(2)} label="unit pairs per point" />
          <DemoStat value={exponent(points.length, pairs.length).toFixed(3)} label="exponent" />
        </div>
        <DemoNote>
          With unrelated directions every sum is a different point, and each point gains about one
          unit neighbour per direction. Related directions make sums collide, packing more unit pairs
          onto fewer points.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
