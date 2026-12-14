'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { BOUNDED, NEAR_ONE_TWO, renderRows, type ComplexMap, type View } from '@/lib/collatz/fractal';
import { useLoop, useWidth } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * The Collatz fractal: each point z of the complex plane coloured by how fast its orbit under a
 * smooth extension of T runs off to infinity. Rendered a few rows at a time on animation frames
 * (about 8 ms of work per frame), paused while scrolled away, at the container's width and the
 * screen's pixel density (capped so a frame never holds more than 360,000 pixels).
 */

const MAPS: { value: ComplexMap; label: string }[] = [
  { value: 'chamberland', label: 'Chamberland' },
  { value: 'critical', label: 'Letherman–Schleicher–Wood' },
];
const PRESETS: { label: string; view: View }[] = [
  { label: 'Wide', view: { cx: 2, cy: 0, halfWidth: 6 } },
  { label: 'Around 1 and 2', view: { cx: 1.5, cy: 0, halfWidth: 1.5 } },
  { label: 'Near −1', view: { cx: -1, cy: 0, halfWidth: 0.8 } },
  { label: 'Out along the axis', view: { cx: 9, cy: 0, halfWidth: 1.2 } },
];
const MAX_PIXELS = 360_000;
const FRAME_MS = 8;
const ASPECT = 0.62;

/** Escape after k steps → a colour from deep blue to white; settling near 1 ↔ 2 → emerald; otherwise bounded → violet. */
function colourOf(t: number, maxIter: number): [number, number, number] {
  if (t === NEAR_ONE_TWO) return [16, 120, 90];
  if (t === BOUNDED) return [70, 50, 120];
  const s = Math.sqrt(Math.min(1, t / Math.max(8, maxIter * 0.6)));
  // From the background (10, 10, 26) through blue (96, 165, 250) to near-white.
  if (s < 0.6) {
    const u = s / 0.6;
    return [10 + 86 * u, 10 + 155 * u, 26 + 224 * u];
  }
  const u = (s - 0.6) / 0.4;
  return [96 + 140 * u, 165 + 75 * u, 250];
}

interface Job {
  w: number;
  h: number;
  next: number;
  out: Int32Array;
  counts: { escaped: number; settled: number; bounded: number };
}

export function CollatzFractal() {
  const [map, setMap] = useState<ComplexMap>('chamberland');
  const [view, setView] = useState<View>(PRESETS[0].view);
  const [maxIter, setMaxIter] = useState(40);
  const [wrap, width] = useWidth<HTMLDivElement>(600);
  const canvas = useRef<HTMLCanvasElement>(null);
  const job = useRef<Job | null>(null);
  const [progress, setProgress] = useState({ rows: 0, of: 1, escaped: 0, settled: 0, bounded: 0 });
  const [running, setRunning] = useState(true);

  const cssW = Math.max(240, width);
  const cssH = Math.round(cssW * ASPECT);
  const size = useMemo(() => {
    const dpr = typeof window === 'undefined' ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.min(dpr, Math.sqrt(MAX_PIXELS / (cssW * cssH)));
    return { w: Math.max(60, Math.round(cssW * scale)), h: Math.max(36, Math.round(cssH * scale)) };
  }, [cssW, cssH]);

  // A new picture whenever the view, the map, the iteration cap or the size changes.
  useEffect(() => {
    const { w, h } = size;
    job.current = { w, h, next: 0, out: new Int32Array(w * h), counts: { escaped: 0, settled: 0, bounded: 0 } };
    const c = canvas.current;
    if (c) {
      c.width = w;
      c.height = h;
      const ctx = typeof c.getContext === 'function' ? c.getContext('2d') : null;
      if (ctx) {
        ctx.fillStyle = INK.background;
        ctx.fillRect(0, 0, w, h);
      }
    }
    setProgress({ rows: 0, of: h, escaped: 0, settled: 0, bounded: 0 });
    setRunning(true);
  }, [map, view, maxIter, size]);

  useEffect(
    () => () => {
      job.current = null;
    },
    [],
  );

  useLoop(wrap, running, () => {
    const j = job.current;
    if (!j) return;
    const start = performance.now();
    const row0 = j.next;
    while (j.next < j.h && performance.now() - start < FRAME_MS) {
      renderRows(map, view, j.w, j.h, maxIter, j.next, j.next + 1, j.out);
      for (let i = j.next * j.w; i < (j.next + 1) * j.w; i++) {
        const t = j.out[i];
        if (t === NEAR_ONE_TWO) j.counts.settled++;
        else if (t === BOUNDED) j.counts.bounded++;
        else j.counts.escaped++;
      }
      j.next++;
    }
    const c = canvas.current;
    const ctx = c && typeof c.getContext === 'function' ? c.getContext('2d') : null;
    if (ctx && j.next > row0) {
      const img = ctx.createImageData(j.w, j.next - row0);
      for (let r = row0; r < j.next; r++) {
        for (let i = 0; i < j.w; i++) {
          const [red, green, blue] = colourOf(j.out[r * j.w + i], maxIter);
          const o = ((r - row0) * j.w + i) * 4;
          img.data[o] = red;
          img.data[o + 1] = green;
          img.data[o + 2] = blue;
          img.data[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, row0);
    }
    setProgress({ rows: j.next, of: j.h, ...j.counts });
    if (j.next >= j.h) setRunning(false);
  });

  const zoomAt = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width <= 0) return;
    const fx = (e.clientX - box.left) / box.width - 0.5;
    const fy = (e.clientY - box.top) / box.height - 0.5;
    const halfHeight = view.halfWidth * ASPECT;
    setView({ cx: view.cx + fx * 2 * view.halfWidth, cy: view.cy - fy * 2 * halfHeight, halfWidth: Math.max(1e-6, view.halfWidth / 2) });
  };

  const total = Math.max(1, progress.escaped + progress.settled + progress.bounded);
  const pct = (n: number) => `${((100 * n) / total).toFixed(1)}%`;
  const done = progress.rows >= progress.of;
  const x0 = view.cx - view.halfWidth;
  const x1 = view.cx + view.halfWidth;
  const y1 = view.halfWidth * ASPECT;
  const num = (v: number) => (Math.abs(v) < 1e-9 ? '0' : (+v.toPrecision(4)).toString().replace('-', '−'));
  const callout = done
    ? `Real part ${num(x0)} to ${num(x1)}, imaginary part ${num(view.cy - y1)} to ${num(view.cy + y1)}: ${pct(progress.escaped)} of the points escape within ${maxIter} steps, ${pct(progress.settled)} settle onto the cycle 1 ↔ 2, and ${pct(progress.bounded)} stay bounded without reaching it, ${
        map === 'critical'
          ? 'mostly settling at 0 or −1, which T fixes and which this map makes superattracting.'
          : 'mostly settling at 0, at an attracting fixed point near −1.28, or on the second attracting cycle near 1.19 ↔ 2.14 (here −1 repels).'
      } ${
        map === 'critical'
          ? 'With every integer a critical point, each positive integer sits in a superattracting basin: the emerald blobs strung along the positive real axis, one around each whole number whose orbit reaches 1.'
          : 'Off the real axis almost everything escapes: the cosine terms grow like e to the π |Im z|. The structure clusters along the real line, where the map agrees with T at the integers.'
      }`
    : `Drawing row ${progress.rows} of ${progress.of}${running ? '' : ' (paused while off screen)'}.`;

  return (
    <DemoFrame>
      <div ref={wrap} style={{ background: INK.background, width: '100%' }}>
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Escape-time picture of the ${map === 'critical' ? 'Letherman–Schleicher–Wood' : 'Chamberland'} extension of the Collatz map; click to zoom in`}
          onClick={zoomAt}
          style={{ width: '100%', height: cssH, display: 'block', cursor: 'zoom-in', imageRendering: 'auto' }}
        />
      </div>
      <DemoControls>
        <OptionGroup options={MAPS} value={map} onValueChange={setMap} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setView(p.view)}>
              {p.label}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setView({ ...view, halfWidth: Math.min(50, view.halfWidth * 2) })}>Zoom out</ActionButton>
        </div>
        <LabeledSlider label="Steps before giving up" value={maxIter} min={10} max={200} step={10} displayValue={String(maxIter)} onValueChange={(v) => setMaxIter(Math.round(v))} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={pct(progress.escaped)} label="Escape to infinity" />
          <DemoStat value={pct(progress.settled)} label="Settle onto 1 ↔ 2" tone="emerald" />
          <DemoStat value={pct(progress.bounded)} label="Bounded, elsewhere" tone="violet" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Click the picture to zoom in by 2 at that point. Brighter blue means the orbit took longer to escape (past |Im z| = 12 or |z| = 10⁶); emerald points end within 10⁻³ of 1 or 2;
          violet points have done neither within the step limit, usually because they settle at a different fixed point or cycle. Chamberland’s map is f(z) = z + ¼ − ((2z + 1)/4)·cos πz. The Letherman–Schleicher–Wood map f₀ also agrees with T on the integers, and
          makes every integer a critical point; its formula is in the drawer below.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
