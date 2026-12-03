'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  growEllipsoid,
  ellipseAxes,
  latticePoints,
  quadraticForm,
  ROGERS_CIRCLE_DENSITY,
  type GrowthResult,
} from '@/lib/sphere-packing/ellipsoid';
import { makeSeededRandom } from '@/lib/sphere-packing/pour';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * A live run of the growth process behind Klartag's 2025 bound.
 *
 * An ellipse inflates inside the integer lattice along a random direction,
 * freezes when a lattice point lands on its boundary, then grows along the one
 * direction still free until a second point stops it. The result is the
 * largest ellipse of that family with an empty interior — and an empty
 * interior is exactly a packing.
 */

const VIEW = 4.6; // half-width of the drawn region, in lattice units

type Phase = 'idle' | 'growing' | 'done';

export function KlartagEllipsoid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [seed, setSeed] = useState(7);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<GrowthResult | null>(null);
  const [showPacking, setShowPacking] = useState(false);

  const stateRef = useRef({ phase, progress, result, showPacking });
  useEffect(() => {
    stateRef.current = { phase, progress, result, showPacking };
  }, [phase, progress, result, showPacking]);

  const run = useCallback((nextSeed: number) => {
    const grown = growEllipsoid(makeSeededRandom(nextSeed * 2654435761));
    setResult(grown);
    setProgress(0);
    setPhase('growing');
  }, []);

  useEffect(() => {
    run(seed);
    // Only on mount; the button drives subsequent runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drive the growth animation.
  useEffect(() => {
    if (phase !== 'growing') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setProgress((p) => {
        const next = p + dt * 0.55;
        if (next >= 1) {
          setPhase('done');
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  // Draw.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      animRef.current = requestAnimationFrame(draw);
      const { result: res, progress: t, showPacking: packing } = stateRef.current;
      if (!res) return;

      const dpr = Math.min(window.devicePixelRatio, 2);
      const cssWidth = canvas.clientWidth;
      const cssHeight = canvas.clientHeight;
      if (canvas.width !== cssWidth * dpr || canvas.height !== cssHeight * dpr) {
        canvas.width = cssWidth * dpr;
        canvas.height = cssHeight * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      const scale = Math.min(cssWidth, cssHeight) / (VIEW * 2);
      const cx = cssWidth / 2;
      const cy = cssHeight / 2;
      const toScreen = (x: number, y: number): [number, number] => [
        cx + x * scale,
        cy - y * scale,
      ];

      ctx.fillStyle = '#0a0a16';
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      // The interpolated ellipse: step 0 for the first half, step 1 after.
      const stepCount = res.steps.length;
      const which = Math.min(stepCount - 1, Math.floor(t * stepCount));
      const localT = Math.min(1, t * stepCount - which);
      const startA = which === 0 ? { a: 40, b: 0, c: 40 } : res.steps[which - 1].A;
      const targetA = res.steps[which].A;
      // Interpolating the quadratic form keeps the intermediate shapes valid
      // ellipses, which interpolating the axes would not.
      const A = {
        a: startA.a + (targetA.a - startA.a) * localT,
        b: startA.b + (targetA.b - startA.b) * localT,
        c: startA.c + (targetA.c - startA.c) * localT,
      };

      const axes = ellipseAxes(A);

      // ---- Packing preview: translates of E/2 at every lattice point ----
      if (packing && stateRef.current.phase === 'done') {
        ctx.save();
        for (let x = -6; x <= 6; x++) {
          for (let y = -6; y <= 6; y++) {
            const [sx, sy] = toScreen(x, y);
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(-axes.angle);
            ctx.beginPath();
            ctx.ellipse(
              0,
              0,
              (axes.major / 2) * scale,
              (axes.minor / 2) * scale,
              0,
              0,
              Math.PI * 2,
            );
            ctx.fillStyle = 'rgba(167, 139, 250, 0.18)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(167, 139, 250, 0.5)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      }

      // ---- Lattice points ----
      for (const [x, y] of latticePoints(9)) {
        const [sx, sy] = toScreen(x, y);
        if (sx < -10 || sx > cssWidth + 10 || sy < -10 || sy > cssHeight + 10) continue;
        const inside = quadraticForm(A, x, y) < 1 - 1e-9;
        // A captured point starts glowing once its own growth step is done.
        const capturedAt = res.boundaryPoints.findIndex(
          (p) => p[0] === x && p[1] === y,
        );
        const onBoundary = capturedAt >= 0 && t * stepCount >= capturedAt + 1;

        ctx.beginPath();
        ctx.arc(sx, sy, onBoundary ? 5.5 : 3, 0, Math.PI * 2);
        // A point inside would break the packing; it should never happen, and
        // colouring it red makes any failure obvious rather than invisible.
        ctx.fillStyle = inside
          ? '#ef4444'
          : onBoundary
            ? '#fbbf24'
            : '#4b5563';
        ctx.fill();

        if (onBoundary) {
          ctx.beginPath();
          ctx.arc(sx, sy, 9, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // Origin
      const [ox, oy] = toScreen(0, 0);
      ctx.beginPath();
      ctx.arc(ox, oy, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e5e7eb';
      ctx.fill();

      // ---- Growth direction arrow ----
      if (stateRef.current.phase === 'growing') {
        const dir = res.steps[which].direction;
        ctx.beginPath();
        ctx.moveTo(...toScreen(-dir[0] * VIEW, -dir[1] * VIEW));
        ctx.lineTo(...toScreen(dir[0] * VIEW, dir[1] * VIEW));
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // ---- The ellipse ----
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(-axes.angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, axes.major * scale, axes.minor * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  const handleRun = () => {
    const next = seed + 1;
    setSeed(next);
    setShowPacking(false);
    run(next);
  };

  const density = result?.density ?? 0;
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <canvas ref={canvasRef} className="w-full block" style={{ height: 460 }} />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={handleRun}>
            Grow another ellipse
          </ActionButton>
          <ToggleButton
            pressed={showPacking}
            onPressedChange={() => setShowPacking((s) => !s)}
            disabled={phase !== 'done'}
          >
            {showPacking ? 'Hide' : 'Show'} the packing it certifies
          </ToggleButton>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-module">
              {phase === 'done' ? pct(density) : '…'}
            </div>
            <div className="text-[10px] text-muted-foreground">
              density of this run
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-muted-foreground">
              {pct(ROGERS_CIRCLE_DENSITY)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              the deterministic circle
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
              {pct(HEXAGONAL_DENSITY)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              proven optimum
            </div>
          </div>
        </div>

        {/* Where this run landed between the two reference densities */}
        <div>
          <div className="relative h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-violet-500 transition-all duration-300"
              style={{
                width: `${
                  ((density - ROGERS_CIRCLE_DENSITY) /
                    (HEXAGONAL_DENSITY - ROGERS_CIRCLE_DENSITY)) *
                  100
                }%`,
              }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
            <span>circle</span>
            <span>hexagonal optimum</span>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Yellow points are the ones that stopped the growth and now rest on the
          boundary; the dashed line is the direction the ellipse is still free
          to grow in. Nothing ever ends up strictly inside — that emptiness is
          what makes the arrangement a packing. Run it a few times: the random
          direction chosen at the start changes where it lands, and it beats the
          circle every time.
        </p>
      </div>
    </div>
  );
}
