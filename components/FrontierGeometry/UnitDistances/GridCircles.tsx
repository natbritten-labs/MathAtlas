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
import {
  exponent,
  gridPairCount,
  gridPairs,
  latticeVectors,
} from '@/lib/frontier-geometry/unit-distance';
import { INK, useCanvas2D } from '../shared/useCanvas2D';

/**
 * Erdős's grid. Pick a squared distance m, rescale the L×L grid by 1/√m, and
 * every pair of grid points at distance √m becomes a unit distance. The number
 * of such pairs is driven by r₂(m), the number of ways to write m as a sum of
 * two squares, and m = 5·13·17·… with many primes ≡ 1 (mod 4) makes r₂ large.
 */

const DISTANCES = [1, 5, 25, 65, 325, 1105] as const;
const HEIGHT = 420;

export function GridCircles() {
  const [side, setSide] = useState(14);
  const [m, setM] = useState<number>(25);
  const [focus, setFocus] = useState<number | null>(null);

  const vectors = useMemo(() => latticeVectors(m), [m]);
  const pairs = useMemo(() => gridPairs(side, m), [side, m]);
  const count = useMemo(() => gridPairCount(side, m), [side, m]);
  const nearest = gridPairCount(side, 1);
  const n = side * side;
  const centre = focus ?? Math.floor(side / 2) * side + Math.floor(side / 2);

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const pad = 24;
      const step = Math.min((width - 2 * pad) / (side - 1), (height - 2 * pad) / (side - 1));
      const ox = (width - step * (side - 1)) / 2;
      const oy = (height - step * (side - 1)) / 2;
      const at = (i: number): [number, number] => [ox + (i % side) * step, oy + Math.floor(i / side) * step];

      // every pair at distance √m
      ctx.strokeStyle = INK.accentSoft;
      ctx.lineWidth = pairs.length > 4000 ? 0.4 : 0.8;
      ctx.globalAlpha = Math.min(1, 1600 / Math.max(pairs.length, 1) + 0.25);
      ctx.beginPath();
      for (const [i, j] of pairs) {
        const [x1, y1] = at(i);
        const [x2, y2] = at(j);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // the circle of radius √m around the focused point
      const [cx, cy] = at(centre);
      ctx.strokeStyle = INK.cool;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.sqrt(m) * step, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);

      const partners = new Set<number>();
      const fx = centre % side;
      const fy = Math.floor(centre / side);
      for (const [a, b] of vectors) {
        const x = fx + a;
        const y = fy + b;
        if (x >= 0 && x < side && y >= 0 && y < side) partners.add(y * side + x);
      }

      for (let i = 0; i < n; i++) {
        const [x, y] = at(i);
        ctx.beginPath();
        ctx.arc(x, y, i === centre ? 4.5 : partners.has(i) ? 3.6 : 2, 0, 2 * Math.PI);
        ctx.fillStyle = i === centre ? INK.cool : partners.has(i) ? INK.accent : INK.muted;
        ctx.fill();
      }
      ctx.strokeStyle = INK.cool;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const p of partners) {
        const [x, y] = at(p);
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    },
    [side, m, pairs, vectors, centre]
  );

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const pad = 24;
    const step = Math.min((width - 2 * pad) / (side - 1), (height - 2 * pad) / (side - 1));
    const ox = (width - step * (side - 1)) / 2;
    const oy = (height - step * (side - 1)) / 2;
    const gx = Math.round((e.clientX - rect.left - ox) / step);
    const gy = Math.round((e.clientY - rect.top - oy) / step);
    if (gx >= 0 && gx < side && gy >= 0 && gy < side) setFocus(gy * side + gx);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT }}
        aria-label="Square grid with every pair at the chosen distance joined"
      />
      <DemoControls>
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">Squared distance m (shrink the grid by √m to make it 1)</div>
          <OptionGroup
            aria-label="Squared distance"
            options={DISTANCES.map((d) => ({ value: d, label: d === 1 ? '1' : `${d}` }))}
            value={m}
            onValueChange={(v) => setM(v)}
          />
        </div>
        <LabeledSlider
          label="Grid side L"
          value={side}
          min={6}
          max={40}
          onValueChange={(v) => {
            setSide(v);
            setFocus(null);
          }}
          displayValue={`${side} × ${side}`}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n} label="points n" />
          <DemoStat value={vectors.length} label="ways to write m as a² + b²" />
          <DemoStat value={count.toLocaleString()} label={`pairs at distance √${m}`} />
          <DemoStat
            value={exponent(n, count).toFixed(3)}
            label={`exponent (vs ${exponent(n, nearest).toFixed(3)} for m = 1)`}
          />
        </div>
        <DemoNote>
          Click any point to draw its circle. The orange web joins every pair at distance √m;
          m = 5·13·17 = 1105 has 32 representations, but needs a big grid before it pays off.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
