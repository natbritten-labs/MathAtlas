'use client';

import React, { useEffect, useRef } from 'react';
import { GRAY, paintGrid, type ColorMap } from '@/components/Fourier/shared/kit';

/**
 * A square image of values painted on a canvas at its own resolution and scaled up by CSS with
 * crisp pixels, with a caption underneath. Pointer handlers receive the pixel under the pointer.
 */
export function ImageCanvas({
  values,
  size,
  caption,
  label,
  lut = GRAY,
  lo = 0,
  hi = 1,
  tint,
  onPixel,
  className,
}: {
  values: ArrayLike<number>;
  size: number;
  caption?: React.ReactNode;
  label: string;
  lut?: ColorMap;
  lo?: number;
  hi?: number;
  tint?: (i: number, rgb: [number, number, number]) => void;
  /** Called with the pixel under the pointer on press and on drag. */
  onPixel?: (x: number, y: number, first: boolean) => void;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const down = useRef(false);
  useEffect(() => {
    paintGrid(ref.current, values, size, size, { lut, lo, hi, tint });
  });

  const pixel = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] | null => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const x = Math.floor(((e.clientX - r.left) / r.width) * size);
    const y = Math.floor(((e.clientY - r.top) / r.height) * size);
    if (!(x >= 0 && x < size && y >= 0 && y < size)) return null;
    return [x, y];
  };

  return (
    <figure className={className}>
      <canvas
        ref={ref}
        width={size}
        height={size}
        role="img"
        aria-label={label}
        className="block aspect-square w-full rounded"
        style={{ imageRendering: 'pixelated', cursor: onPixel ? 'crosshair' : undefined, touchAction: onPixel ? 'none' : undefined, background: '#0a0a1a' }}
        onPointerDown={
          onPixel
            ? (e) => {
                down.current = true;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                const p = pixel(e);
                if (p) onPixel(p[0], p[1], true);
              }
            : undefined
        }
        onPointerMove={
          onPixel
            ? (e) => {
                if (!down.current) return;
                const p = pixel(e);
                if (p) onPixel(p[0], p[1], false);
              }
            : undefined
        }
        onPointerUp={() => (down.current = false)}
        onPointerLeave={() => (down.current = false)}
      />
      {caption && <figcaption className="mt-1 text-center text-[11px] leading-tight text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}
