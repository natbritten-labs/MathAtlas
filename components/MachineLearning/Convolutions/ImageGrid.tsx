'use client';

import React from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import type { Img } from '@/lib/machine-learning/cnn';
import { divergingColour } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * A small image drawn as square cells: greyscale for intensities in [0, 1], or green/rose for signed
 * values scaled by `scale`. Optional outline around a window of cells, and pointer input (tap or
 * drag) reporting the cell under the pointer.
 */
export function ImageGrid({
  image,
  size,
  signed = false,
  scale = 1,
  label,
  outline,
  onCell,
}: {
  image: Img;
  size: number;
  signed?: boolean;
  scale?: number;
  label: string;
  outline?: { x: number; y: number; w: number; h: number; colour: string };
  onCell?: (x: number, y: number, first: boolean) => void;
}) {
  const cell = size / image.w;
  const at = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / Math.max(1, box.width)) * image.w);
    const y = Math.floor(((e.clientY - box.top) / Math.max(1, box.height)) * image.h);
    return [Math.max(0, Math.min(image.w - 1, x)), Math.max(0, Math.min(image.h - 1, y))] as const;
  };
  const drag = useSinglePointerDrag<true, SVGSVGElement>({
    onStart: (e) => {
      if (!onCell) return null;
      const [x, y] = at(e);
      onCell(x, y, true);
      return true;
    },
    onMove: (e) => {
      const [x, y] = at(e);
      onCell?.(x, y, false);
    },
  });
  return (
    <svg
      width={size}
      height={(size * image.h) / image.w}
      viewBox={`0 0 ${size} ${(size * image.h) / image.w}`}
      role="img"
      aria-label={label}
      style={{ display: 'block', touchAction: onCell ? 'pinch-zoom' : undefined, cursor: onCell ? 'crosshair' : undefined }}
      {...(onCell ? drag : {})}
    >
      <rect width={size} height={(size * image.h) / image.w} fill={INK.background} />
      {Array.from(image.data, (v, i) => {
        const g = Math.round(255 * Math.max(0, Math.min(1, v)));
        return (
          <rect
            key={i}
            x={(i % image.w) * cell}
            y={Math.floor(i / image.w) * cell}
            width={cell + 0.3}
            height={cell + 0.3}
            fill={signed ? divergingColour(v / scale) : `rgb(${g}, ${g}, ${g})`}
          />
        );
      })}
      {outline && (
        <rect x={outline.x * cell} y={outline.y * cell} width={outline.w * cell} height={outline.h * cell} fill="none" stroke={outline.colour} strokeWidth={2} />
      )}
    </svg>
  );
}
