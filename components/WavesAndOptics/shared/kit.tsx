'use client';

import React, { useCallback, useEffect, useState, type RefObject } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { useAnimationLoop } from '@/components/Complexity/shared/canvas';
import { useSound } from '@/components/Fourier/shared/audio';

export { useCanvas, makePlot, drawAxes, drawCurve, disc } from '@/components/Complexity/shared/canvas';
export { label } from '@/components/Mechanics/shared/canvas';

/**
 * Shared pieces for the Waves and Optics demos.
 *
 * Colour code, the same in every lesson:
 *  - the wave or moving body itself:            INK.wave (fuchsia)
 *  - a second wave, or a comparison run:        INK.other (sky)
 *  - an exact formula or closed form:           INK.exact (teal), usually dashed
 *  - energy, and anything conserved:            INK.energy (emerald)
 *  - a measured value, a reading, a probe:      INK.measured (amber)
 *  - a drive, a force, a source:                INK.drive (rose)
 *  - walls, glass, lenses and other matter:     INK.matter (slate)
 * Light of a particular colour is drawn in that colour (see lib/waves/colour.ts).
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.55)',
  wave: '#e879f9',
  waveSoft: 'rgba(232, 121, 249, 0.25)',
  other: '#38bdf8',
  otherSoft: 'rgba(56, 189, 248, 0.25)',
  exact: '#2dd4bf',
  energy: '#a3e635',
  measured: '#fbbf24',
  drive: '#fb7185',
  matter: '#94a3b8',
  matterSoft: 'rgba(148, 163, 184, 0.18)',
  glass: 'rgba(125, 211, 252, 0.16)',
};

export const DEG = Math.PI / 180;

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** A number with a fixed number of decimals, or a dash when it is not finite. */
export function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  const s = v.toFixed(digits);
  return s === `-${(0).toFixed(digits)}` ? (0).toFixed(digits) : s.replace('-', '−');
}

/** True while the element is on screen (or when the browser cannot tell). */
function useOnScreen<T extends Element>(ref: RefObject<T | null>): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return visible;
}

/** An animation loop that runs only while `running` and the element in `ref` is on screen. */
export function useSimLoop(frame: (dt: number) => void, running: boolean, ref: RefObject<Element | null>) {
  const visible = useOnScreen(ref);
  useAnimationLoop(frame, running && visible);
}

/** A demo's sound (see useSound), which also stops when the reader switches to another tab. */
export function useDemoSound(ref: RefObject<Element | null>) {
  const sound = useSound(ref);
  const { stop } = sound;
  useEffect(() => {
    const onChange = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [stop]);
  return sound;
}

/** A counter that changes on `redraw()`, for readouts of a simulation held in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

/** Pointer position in CSS pixels relative to the element. */
export function cssPoint(e: { clientX: number; clientY: number; currentTarget: Element }): [number, number] {
  const r = e.currentTarget.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{children}</div>;
}

export function Key({ colour, dashed = false, dot = false, children }: { colour: string; dashed?: boolean; dot?: boolean; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {dot ? (
        <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: colour }} />
      ) : (
        <span aria-hidden className="inline-block w-5" style={{ borderTop: `${dashed ? '2px dashed' : '3px solid'} ${colour}` }} />
      )}
      <span>{children}</span>
    </span>
  );
}

/** Play/Pause and an optional Reset. */
export function PlayButtons({ running, onToggle, onReset, resetLabel = 'Reset', children }: { running: boolean; onToggle: () => void; onReset?: () => void; resetLabel?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton onClick={onToggle} primary={!running}>
        {running ? 'Pause' : 'Play'}
      </ActionButton>
      {onReset && <ActionButton onClick={onReset}>{resetLabel}</ActionButton>}
      {children}
    </div>
  );
}

/** The dark box a canvas sits in. */
export function CanvasBox({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={className} style={{ background: INK.background }}>
      {children}
    </div>
  );
}

/**
 * Paint a scalar field (row-major, nx × ny) into a rectangle of the canvas with a diverging map:
 * positive fuchsia, negative sky, zero dark; walls (mask = 1) in slate. `scale` is the value that
 * maps to full colour.
 */
export function paintField(
  ctx: CanvasRenderingContext2D,
  field: ArrayLike<number>,
  nx: number,
  ny: number,
  rect: { x: number; y: number; w: number; h: number },
  scale: number,
  mask?: ArrayLike<number>,
  mode: 'signed' | 'magnitude' = 'signed',
) {
  const img = new ImageData(nx, ny);
  const d = img.data;
  const s = scale > 0 ? 1 / scale : 0;
  for (let k = 0; k < nx * ny; k++) {
    const o = 4 * k;
    if (mask && mask[k]) {
      d[o] = 148;
      d[o + 1] = 163;
      d[o + 2] = 184;
      d[o + 3] = 255;
      continue;
    }
    const raw = field[k];
    const v = Number.isFinite(raw) ? raw * s : 0;
    if (mode === 'magnitude') {
      const t = Math.min(1, Math.abs(v));
      d[o] = 10 + 222 * t;
      d[o + 1] = 10 + 111 * t;
      d[o + 2] = 26 + 223 * t;
    } else {
      const t = Math.max(-1, Math.min(1, v));
      if (t >= 0) {
        d[o] = 10 + 222 * t;
        d[o + 1] = 10 + 111 * t;
        d[o + 2] = 26 + 223 * t;
      } else {
        d[o] = 10 + 46 * -t;
        d[o + 1] = 10 + 179 * -t;
        d[o + 2] = 26 + 222 * -t;
      }
    }
    d[o + 3] = 255;
  }
  const off = document.createElement('canvas');
  off.width = nx;
  off.height = ny;
  const octx = off.getContext('2d');
  if (!octx) return;
  octx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(off, rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}

/** A straight line in pixel coordinates. */
export function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width = 1, dash: number[] = []) {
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

/** A polyline through pixel points. */
export function polyline(ctx: CanvasRenderingContext2D, pts: readonly [number, number][], colour: string, width = 2, dash: number[] = []) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  let pen = false;
  for (const [x, y] of pts) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      pen = false;
      continue;
    }
    if (pen) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
    pen = true;
  }
  ctx.stroke();
  ctx.restore();
}
