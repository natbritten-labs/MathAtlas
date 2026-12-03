'use client';

import React, { useState } from 'react';
import { regionCode } from '@/lib/set-theory/algebra';
import { INK, MONO, SETS, SETS_SOFT, label, pointerPos, useCanvas } from '../shared/canvas';
import { fillRegion, regionAt, regionSpots, vennLayout } from './venn';

export interface VennElement {
  name: string;
  region: number;
  /** In the shaded set: drawn bright. */
  inResult: boolean;
}

/**
 * A Venn diagram of 1, 2 or 3 sets on a canvas. `shaded` (a mask over the 2ᵏ regions) is filled in
 * the result colour, `bad` in rose on top. With `onToggle`, tapping a region reports it. Element discs
 * (`elements`) are placed inside their regions; without them each region shows its membership code.
 */
export function VennCanvas({
  k,
  shaded,
  bad = 0,
  highlight = null,
  onToggle,
  onHover,
  elements,
  showCodes = true,
  className = 'h-72 sm:h-80',
  ariaLabel,
}: {
  k: number;
  shaded: number;
  bad?: number;
  highlight?: number | null;
  onToggle?: (region: number) => void;
  onHover?: (region: number | null) => void;
  elements?: VennElement[];
  showCodes?: boolean;
  className?: string;
  ariaLabel: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const lit = highlight ?? hover;
  const elementKey = elements?.map((e) => `${e.name}:${e.region}:${e.inResult ? 1 : 0}`).join(',') ?? '';

  const ref = useCanvas(
    (ctx, w, h) => {
      const L = vennLayout(k, w, h);
      const regions = 1 << L.k;
      // The universe and the sets, faintly.
      ctx.fillStyle = INK.universeSoft;
      ctx.fillRect(L.rect.x, L.rect.y, L.rect.w, L.rect.h);
      L.circles.forEach((c, j) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI);
        ctx.fillStyle = SETS_SOFT[j];
        ctx.globalAlpha = 0.55;
        ctx.fill();
        ctx.globalAlpha = 1;
      });
      for (let r = 0; r < regions; r++) {
        if (shaded & (1 << r)) fillRegion(ctx, L, r, INK.resultSoft);
        if (bad & (1 << r)) fillRegion(ctx, L, r, 'rgba(251, 113, 133, 0.5)');
        if (lit === r) fillRegion(ctx, L, r, 'rgba(255, 255, 255, 0.12)');
      }
      // Outlines on top.
      ctx.strokeStyle = INK.universe;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(L.rect.x, L.rect.y, L.rect.w, L.rect.h);
      L.circles.forEach((c, j) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI);
        ctx.strokeStyle = SETS[j];
        ctx.lineWidth = 2;
        ctx.stroke();
      });
      label(ctx, 'U', L.rect.x + 6, L.rect.y + 12, INK.dim);
      L.names.forEach((p, j) => label(ctx, 'ABC'[j], p.x, p.y, SETS[j], p.align, 'bold 15px ui-sans-serif, system-ui, sans-serif'));

      const radius = 10;
      const count = new Array(regions).fill(0);
      for (const e of elements ?? []) if (e.region < regions) count[e.region]++;
      const spots = regionSpots(L, count, radius);

      if (elements && elements.length > 0) {
        const used = new Array(regions).fill(0);
        for (const e of elements) {
          if (e.region >= regions) continue;
          const spot = spots[e.region].spots[used[e.region]++];
          if (!spot) continue;
          ctx.beginPath();
          ctx.arc(spot.x, spot.y, radius, 0, 2 * Math.PI);
          ctx.fillStyle = e.inResult ? INK.result : 'rgba(30, 41, 59, 0.95)';
          ctx.fill();
          ctx.strokeStyle = e.inResult ? '#dbeafe' : INK.muted;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.save();
          ctx.font = MONO;
          ctx.fillStyle = e.inResult ? '#0b1020' : INK.text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(e.name, spot.x, spot.y + 0.5);
          ctx.restore();
        }
      } else if (showCodes) {
        for (let r = 0; r < regions; r++) {
          const p = spots[r].label;
          const on = (shaded & (1 << r)) !== 0;
          label(ctx, regionCode(r, L.k), p.x, p.y + 4, on ? '#e0ecff' : INK.dim, 'center');
        }
      }
    },
    [k, shaded, bad, lit, elementKey, showCodes],
  );

  const regionFromEvent = (e: React.PointerEvent<HTMLCanvasElement> | React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const [x, y] = pointerPos(e);
    return regionAt(vennLayout(k, canvas.clientWidth, canvas.clientHeight), x, y);
  };

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={ariaLabel}
      className={`block w-full ${className} ${onToggle ? 'cursor-pointer' : ''}`}
      style={{ background: INK.background }}
      onClick={onToggle ? (e) => {
        const r = regionFromEvent(e);
        if (r !== null) onToggle(r);
      } : undefined}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = regionFromEvent(e);
        setHover(r);
        onHover?.(r);
      }}
      onPointerLeave={() => {
        setHover(null);
        onHover?.(null);
      }}
    />
  );
}
