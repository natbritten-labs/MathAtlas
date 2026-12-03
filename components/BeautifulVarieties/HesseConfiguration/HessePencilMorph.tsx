'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  sampleImplicitCurve,
  hessePencilF,
  pencilT,
  HESSE_REAL_BASE_POINTS,
  THETA_FERMAT,
  THETA_TRIANGLE_XYZ,
  THETA_TRIANGLE_MINUS3,
  MINUS3_ISOLATED_POINT,
} from '@/lib/beautiful-varieties/hesse';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const X_MIN = -3.2;
const X_MAX = 3.2;
const Y_MIN = -3.2;
const Y_MAX = 3.2;

// How close theta must be to a degenerate value to trigger the highlight
const SNAP_EPS = 0.008;

const SNAPS = [
  { name: 'Fermat cubic (t = 0)', theta: THETA_FERMAT, degenerate: false },
  { name: 'Triangle xyz = 0 (t = ∞)', theta: THETA_TRIANGLE_XYZ, degenerate: true },
  { name: 'Triangle t = -3', theta: THETA_TRIANGLE_MINUS3, degenerate: true },
];

export function HessePencilMorph({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const thetaRef = useRef(0);

  const [theta, setTheta] = useState(0);
  const [playing, setPlaying] = useState(false);

  thetaRef.current = theta;

  const t = pencilT(theta);
  const atXyzTriangle = Math.abs(theta - THETA_TRIANGLE_XYZ) < SNAP_EPS;
  const atMinus3Triangle = Math.abs(theta - THETA_TRIANGLE_MINUS3) < SNAP_EPS;

  const draw = useCallback((th: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const toSx = (x: number) => ((x - X_MIN) / (X_MAX - X_MIN)) * w;
    const toSy = (y: number) => h - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * h;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let x = -3; x <= 3; x++) {
      ctx.beginPath(); ctx.moveTo(toSx(x), 0); ctx.lineTo(toSx(x), h); ctx.stroke();
    }
    for (let y = -3; y <= 3; y++) {
      ctx.beginPath(); ctx.moveTo(0, toSy(y)); ctx.lineTo(w, toSy(y)); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(0, toSy(0)); ctx.lineTo(w, toSy(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toSx(0), 0); ctx.lineTo(toSx(0), h); ctx.stroke();

    const nearXyz = Math.abs(th - THETA_TRIANGLE_XYZ) < SNAP_EPS;
    const nearMinus3 = Math.abs(th - THETA_TRIANGLE_MINUS3) < SNAP_EPS;

    // Current pencil member in the z = 1 chart
    const segments = sampleImplicitCurve(hessePencilF(th), X_MIN, X_MAX, Y_MIN, Y_MAX, 220);
    ctx.strokeStyle = nearXyz || nearMinus3 ? '#f472b6' : '#e879f9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (const [p, q] of segments) {
      ctx.moveTo(toSx(p.x), toSy(p.y));
      ctx.lineTo(toSx(q.x), toSy(q.y));
    }
    ctx.stroke();

    // Highlight the degenerate triangle members
    if (nearXyz) {
      // xyz = 0: lines x = 0 and y = 0 in this chart; z = 0 is at infinity
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(toSx(0), 0); ctx.lineTo(toSx(0), h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, toSy(0)); ctx.lineTo(w, toSy(0)); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.font = '11px monospace';
      ctx.fillText('x = 0', toSx(0) + 6, 16);
      ctx.fillText('y = 0', w - 46, toSy(0) - 6);
      ctx.fillText('z = 0: the line at infinity', 8, 16);
    }
    if (nearMinus3) {
      // (x + y + z)(two complex-conjugate lines); real locus: x + y + 1 = 0
      // plus the isolated point (1, 1) where the complex lines cross
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(toSx(X_MIN), toSy(-X_MIN - 1));
      ctx.lineTo(toSx(X_MAX), toSy(-X_MAX - 1));
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.font = '11px monospace';
      ctx.fillText('x + y + z = 0', toSx(-2.9), toSy(2.2));

      const ix = toSx(MINUS3_ISOLATED_POINT.x);
      const iy = toSy(MINUS3_ISOLATED_POINT.y);
      ctx.beginPath();
      ctx.arc(ix, iy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('(1, 1): two complex lines cross here', ix + 10, iy + 4);
    }

    // Pinned real base points — every member passes through them
    ctx.font = '11px monospace';
    for (const p of HESSE_REAL_BASE_POINTS) {
      const sx = toSx(p.x);
      const sy = toSy(p.y);
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#d946ef';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#f0abfc';
      ctx.fillText(`(${p.x}, ${p.y})`, sx + 10, sy - 8);
    }

    // Hint at the third real base point (1:-1:0), at infinity in direction (1, -1)
    const ax = toSx(2.55);
    const ay = toSy(-2.55);
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(toSx(1.9), toSy(-1.9));
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f0abfc';
    ctx.beginPath();
    ctx.moveTo(toSx(2.7), toSy(-2.7));
    ctx.lineTo(ax - 9, ay - 1);
    ctx.lineTo(ax + 1, ay + 9);
    ctx.closePath();
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillText('3rd real base point (1:-1:0): at infinity', toSx(3.05), toSy(-2.95));
    ctx.textAlign = 'left';
  }, []);

  // Redraw on slider change
  useEffect(() => {
    if (!playing) draw(theta);
  }, [theta, playing, draw]);

  // Play loop: sweep theta through [0, pi), wrapping (RP^1 is a circle)
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      let th = thetaRef.current + dt * 0.35;
      if (th >= Math.PI) th -= Math.PI;
      thetaRef.current = th;
      setTheta(th);
      draw(th);
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [playing, draw]);

  const tLabel = !isFinite(t) ? '∞' : Math.abs(t) > 999 ? (t > 0 ? '> 999' : '< -999') : t.toFixed(2);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton primary onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        {SNAPS.map((s) => (
          <button
            key={s.name}
            onClick={() => { setPlaying(false); setTheta(s.theta); }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              Math.abs(theta - s.theta) < SNAP_EPS
                ? s.degenerate
                  ? 'bg-amber-500 text-white'
                  : 'bg-primary text-primary-foreground'
                : 'bg-secondary text-foreground/80 hover:bg-fuchsia-100 dark:hover:bg-fuchsia-900/30'
            }`}
          >
            {s.name}
          </button>
        ))}
        <span className="px-3 py-1.5 rounded-md text-xs bg-muted/50 text-muted-foreground">
          t = -3ω, -3ω²: the other two triangles are complex — off the real slider
        </span>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground/80 mb-1">
          Pencil parameter θ = {theta.toFixed(3)} &nbsp;·&nbsp; t = μ/λ = tan θ = {tLabel}
        </label>
        <RangeInput
          min={0}
          max={Math.PI - 1e-6}
          step={0.002}
          value={theta}
          onChange={(e) => { setPlaying(false); setTheta(Number(e.target.value)); }}
          className="w-full"
        />
        <div className="flex justify-between text-[10px] font-mono text-gray-400">
          <span>t = 0 (Fermat)</span>
          <span>t = ∞ (xyz = 0)</span>
          <span>t → 0 (wraps around)</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={640}
        height={640}
        className="w-full rounded-lg border border-border"
      />

      {(atXyzTriangle || atMinus3Triangle) && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          {atXyzTriangle ? (
            <>
              <strong>Degenerate member t = ∞:</strong> the cubic collapses to xyz = 0 —
              the triangle of lines x = 0, y = 0, and z = 0 (the line at infinity in this
              chart). These are 3 of the configuration&apos;s 12 lines.
            </>
          ) : (
            <>
              <strong>Degenerate member t = -3:</strong> the cubic factors into the real
              line x + y + z = 0 plus two complex-conjugate lines, which meet at the
              single real point (1, 1). Another 3 of the 12 lines — only one visible
              over the reals.
            </>
          )}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        The fuchsia dots never move: they are base points of the pencil — every single
        member threads through them, no matter how wildly the curve morphs. All 9 base
        points are shared; the other 7 are complex or at infinity.
      </p>
    </div>
  );
}
