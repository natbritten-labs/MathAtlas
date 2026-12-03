'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Riemann Curvature Demo
//
// Shows geodesic deviation: two initially parallel geodesics that converge
// (positive curvature) or diverge (negative curvature) in curved space, but
// stay parallel in flat space. Animated particles follow the geodesics.
// Shows the Riemann tensor equation / geodesic deviation equation.
// ---------------------------------------------------------------------------

type CurvatureMode = 'flat' | 'positive' | 'negative';

interface ModeInfo {
  label: string;
  description: string;
  color: string;
}

const MODES: Record<CurvatureMode, ModeInfo> = {
  flat: {
    label: 'Flat Space (R = 0)',
    description:
      'Geodesics remain parallel. The Riemann tensor vanishes everywhere.',
    color: '#6b7280',
  },
  positive: {
    label: 'Positive Curvature',
    description:
      'Geodesics converge (like meridians on a sphere). Nearby particles approach each other.',
    color: '#f59e0b',
  },
  negative: {
    label: 'Negative Curvature',
    description:
      'Geodesics diverge (like on a saddle surface). Nearby particles spread apart.',
    color: '#22d3ee',
  },
};

const MODE_KEYS: CurvatureMode[] = ['flat', 'positive', 'negative'];

/** Compute geodesic y-offset as a function of parameter t and curvature. */
function geodesicY(
  baseY: number,
  separation: number,
  t: number,
  mode: CurvatureMode,
): number {
  switch (mode) {
    case 'flat':
      return baseY + separation;
    case 'positive':
      // Converging: separation decreases like cos(K*t)
      return baseY + separation * Math.cos(t * 0.8);
    case 'negative':
      // Diverging: separation increases like cosh(K*t)
      return baseY + separation * Math.cosh(t * 0.4);
  }
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  headLen: number = 8,
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - 0.4),
    y2 - headLen * Math.sin(angle - 0.4),
  );
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + 0.4),
    y2 - headLen * Math.sin(angle + 0.4),
  );
  ctx.stroke();
}

export function RiemannCurvatureDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<CurvatureMode>('positive');
  const [playing, setPlaying] = useState(true);
  const animRef = useRef(0);
  const progressRef = useRef(0);
  const lastTimeRef = useRef(0);

  const draw = useCallback(
    (timestamp: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = canvas.width;
      const H = canvas.height;

      // Update animation
      if (playing && lastTimeRef.current > 0) {
        const dt = (timestamp - lastTimeRef.current) / 1000;
        progressRef.current += dt * 0.3;
        if (progressRef.current > 3.5) progressRef.current = 0;
      }
      lastTimeRef.current = timestamp;

      const t = progressRef.current;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const pad = { left: 50, right: 180, top: 40, bottom: 50 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;

      const midY = pad.top + plotH / 2;
      const sep = plotH * 0.15; // initial separation

      // --- Draw geodesic curves ---
      const nPts = 200;
      const tMax = 3.5;

      // Geodesic 1 (upper)
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= nPts; i++) {
        const ti = (i / nPts) * tMax;
        const x = pad.left + (ti / tMax) * plotW;
        const y = geodesicY(midY, -sep, ti, mode);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Geodesic 2 (lower)
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      for (let i = 0; i <= nPts; i++) {
        const ti = (i / nPts) * tMax;
        const x = pad.left + (ti / tMax) * plotW;
        const y = geodesicY(midY, sep, ti, mode);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // --- Draw separation arrows at intervals ---
      ctx.strokeStyle = 'rgba(156, 163, 175, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      for (let ti = 0; ti <= tMax; ti += 0.7) {
        const x = pad.left + (ti / tMax) * plotW;
        const y1 = geodesicY(midY, -sep, ti, mode);
        const y2 = geodesicY(midY, sep, ti, mode);
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // --- Animated particles ---
      const particleT = Math.min(t, tMax);
      const px = pad.left + (particleT / tMax) * plotW;
      const py1 = geodesicY(midY, -sep, particleT, mode);
      const py2 = geodesicY(midY, sep, particleT, mode);

      // Particle 1
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(px, py1, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py1, 10, 0, Math.PI * 2);
      ctx.stroke();

      // Particle 2
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(px, py2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py2, 10, 0, Math.PI * 2);
      ctx.stroke();

      // Velocity arrows on particles
      const dt = 0.05;
      const nextPy1 = geodesicY(midY, -sep, particleT + dt, mode);
      const nextPy2 = geodesicY(midY, sep, particleT + dt, mode);
      const arrowScale = 30;
      const dx = (dt / tMax) * plotW;

      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      drawArrow(
        ctx,
        px,
        py1,
        px + dx * arrowScale,
        py1 + (nextPy1 - py1) * arrowScale,
        6,
      );
      drawArrow(
        ctx,
        px,
        py2,
        px + dx * arrowScale,
        py2 + (nextPy2 - py2) * arrowScale,
        6,
      );

      // Separation vector between particles
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      drawArrow(ctx, px, py1, px, py2, 5);

      // Current separation label
      const curSep = Math.abs(py2 - py1);
      const initSep = 2 * sep;
      ctx.fillStyle = '#ef4444';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `\u03BE = ${(curSep / initSep).toFixed(2)}\u03BE\u2080`,
        px + 8,
        (py1 + py2) / 2,
      );

      // --- Axis labels ---
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        '\u03BB (affine parameter)',
        pad.left + plotW / 2,
        H - pad.bottom + 30,
      );

      ctx.save();
      ctx.translate(16, midY);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('separation \u03BE', 0, 0);
      ctx.restore();

      // Axis lines
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top);
      ctx.lineTo(pad.left, H - pad.bottom);
      ctx.lineTo(pad.left + plotW, H - pad.bottom);
      ctx.stroke();

      // --- Info panel (right side) ---
      const infoX = W - pad.right + 16;
      const infoY = pad.top + 10;

      ctx.fillStyle = '#d4d4d8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Geodesic Deviation', infoX, infoY);

      ctx.fillStyle = MODES[mode].color;
      ctx.font = '11px sans-serif';
      ctx.fillText(MODES[mode].label, infoX, infoY + 20);

      // Equation
      ctx.fillStyle = '#f59e0b';
      ctx.font = '11px monospace';
      ctx.fillText('d\u00B2\u03BE\u1D43/d\u03C4\u00B2 =', infoX, infoY + 52);
      ctx.fillText(' -R\u1D43\u2095\u1D9C\u1D48 u\u1D47 \u03BE\u1D9C u\u1D48', infoX, infoY + 68);

      ctx.fillStyle = '#6b7280';
      ctx.font = '10px sans-serif';
      ctx.fillText('\u03BE = deviation vector', infoX, infoY + 96);
      ctx.fillText('u = tangent vector', infoX, infoY + 112);
      ctx.fillText('R = Riemann tensor', infoX, infoY + 128);

      // Mode descriptions
      ctx.fillStyle = '#4b5563';
      ctx.font = '10px sans-serif';
      const desc = MODES[mode].description;
      const words = desc.split(' ');
      let line = '';
      let lineY = infoY + 158;
      for (const word of words) {
        if ((line + word).length > 25) {
          ctx.fillText(line, infoX, lineY);
          lineY += 14;
          line = word + ' ';
        } else {
          line += word + ' ';
        }
      }
      if (line) ctx.fillText(line, infoX, lineY);

      // Legend
      lineY += 28;
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(infoX, lineY - 3, 14, 3);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px sans-serif';
      ctx.fillText('Geodesics', infoX + 20, lineY);

      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(infoX, lineY + 14 - 3, 14, 3);
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('Velocity', infoX + 20, lineY + 14);

      ctx.fillStyle = '#ef4444';
      ctx.fillRect(infoX, lineY + 28 - 3, 14, 3);
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('Separation \u03BE', infoX + 20, lineY + 28);

      animRef.current = requestAnimationFrame(draw);
    },
    [mode, playing],
  );

  useEffect(() => {
    lastTimeRef.current = 0;
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * 2;
      canvas.height = rect.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(2, 2);
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: 400 }}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Mode toggle buttons */}
          <span className="text-sm font-medium text-foreground/80">
            Curvature:
          </span>
          <div className="flex gap-2">
            {MODE_KEYS.map((k) => (
              <ToggleButton
                pressed={k === mode}
                onPressedChange={() => {
                  setMode(k);
                  progressRef.current = 0;
                }}
                size="default"
                key={k}
              >
                {MODES[k].label}
              </ToggleButton>
            ))}
          </div>

          {/* Play / Pause */}
          <ToggleButton
            pressed={playing}
            onPressedChange={() => setPlaying((p) => !p)}
            size="default"
          >
            {playing ? 'Pause' : 'Play'}
          </ToggleButton>

          {/* Reset */}
          <ActionButton
            onClick={() => {
              progressRef.current = 0;
            }}
            size="default"
          >
            Reset
          </ActionButton>
        </div>

        <div className="bg-gray-100 dark:bg-gray-900/60 rounded p-3 font-mono text-xs text-gray-300">
          <span className="text-amber-400">Geodesic deviation equation:</span>{' '}
          d{'\u00B2'}{'\u03BE'}{'\u1D43'}/d{'\u03C4'}{'\u00B2'} = -R{'\u1D43'}{'\u2095'}{'\u1D9C'}{'\u1D48'}{' '}u{'\u1D47'}{' '}{'\u03BE'}{'\u1D9C'}{' '}u{'\u1D48'}
          <br />
          <span className="text-gray-500">
            The Riemann tensor R measures how nearby geodesics accelerate
            relative to each other.
          </span>
        </div>
      </div>
    </div>
  );
}
