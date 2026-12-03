'use client';

import React, { useRef } from 'react';

/** A coloured mark with a caption, for the legend under a demo. */
export function Key({ colour, dashed, children }: { colour: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      {dashed ? (
        <span className="inline-block h-0 w-4 border-t-2 border-dashed" style={{ borderColor: colour }} />
      ) : (
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: colour }} />
      )}
      <span>{children}</span>
    </span>
  );
}

/** A row of legend keys. */
export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">{children}</div>;
}

/**
 * Turns the time since the last frame into a whole number of fixed physics
 * steps, carrying the remainder so no simulated time is lost or invented.
 */
export function useStepBudget(dt: number): (elapsed: number) => number {
  const carry = useRef(0);
  return (elapsed) => {
    carry.current += elapsed;
    const steps = Math.floor(carry.current / dt);
    carry.current -= steps * dt;
    return steps;
  };
}

/** A dashed straight line in pixel coordinates. */
export function dashedLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  width = 1.5,
  dash: number[] = [6, 4],
): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

export const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));
