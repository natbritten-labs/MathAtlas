'use client';

import { useEffect, useRef } from 'react';
import { C } from './palette';

/**
 * A grid of coloured cells on a canvas, stretched to its container. `paint` fills an RGBA buffer of
 * `nx` × `ny` pixels, top row first; `version` changes when it should be painted again.
 */
export function FieldCanvas({ nx, ny, paint, version, label, className }: { nx: number; ny: number; paint: (rgba: Uint8ClampedArray) => void; version: number | string; label: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  useEffect(() => {
    latest.current = paint;
    const ctx = ref.current?.getContext('2d');
    if (!ctx?.createImageData) return;
    const image = ctx.createImageData(nx, ny);
    if (!image?.data) return;
    latest.current(image.data);
    ctx.putImageData(image, 0, 0);
  }, [nx, ny, paint, version]);
  return <canvas ref={ref} width={nx} height={ny} role="img" aria-label={label} className={`block w-full ${className ?? ''}`} style={{ background: C.background, aspectRatio: `${nx} / ${ny}` }} />;
}
