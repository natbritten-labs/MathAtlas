'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Geodesic Equation Stepper
//
// Step-by-step visualization of numerical integration of the geodesic equation:
//   d²x^μ / dτ² + Γ^μ_αβ (dx^α/dτ)(dx^β/dτ) = 0
//
// Shows a particle moving on a 2D surface with velocity arrows and
// Christoffel symbol contributions. Step forward/backward buttons.
// ---------------------------------------------------------------------------

interface GeodesicState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Christoffel symbols for a Schwarzschild-like 2D surface.
 *  Returns [Gamma^x_xx, Gamma^x_xy, Gamma^x_yy, Gamma^y_xx, Gamma^y_xy, Gamma^y_yy]
 */
function christoffel(x: number, y: number): [number, number, number, number, number, number] {
  // Simple curved surface: radial potential well centered at origin
  const r = Math.sqrt(x * x + y * y) + 0.5;
  const M = 2.0;
  const factor = M / (r * r * r);

  // Approximate Christoffel symbols for radial curvature
  return [
    -factor * x, // Γ^x_xx
    -factor * y * 0.5, // Γ^x_xy
    factor * x * 0.3, // Γ^x_yy
    factor * y * 0.3, // Γ^y_xx
    -factor * x * 0.5, // Γ^y_xy
    -factor * y, // Γ^y_yy
  ];
}

/** One RK4 step of the geodesic equation. */
function geodesicStep(state: GeodesicState, dt: number): GeodesicState {
  const f = (s: GeodesicState): { dvx: number; dvy: number } => {
    const [Gxxx, Gxxy, Gxyy, Gyxx, Gyxy, Gyyy] = christoffel(s.x, s.y);
    return {
      dvx: -(Gxxx * s.vx * s.vx + 2 * Gxxy * s.vx * s.vy + Gxyy * s.vy * s.vy),
      dvy: -(Gyxx * s.vx * s.vx + 2 * Gyxy * s.vx * s.vy + Gyyy * s.vy * s.vy),
    };
  };

  const k1 = f(state);
  const s2: GeodesicState = {
    x: state.x + state.vx * dt * 0.5,
    y: state.y + state.vy * dt * 0.5,
    vx: state.vx + k1.dvx * dt * 0.5,
    vy: state.vy + k1.dvy * dt * 0.5,
  };
  const k2 = f(s2);
  const s3: GeodesicState = {
    x: state.x + s2.vx * dt * 0.5,
    y: state.y + s2.vy * dt * 0.5,
    vx: state.vx + k2.dvx * dt * 0.5,
    vy: state.vy + k2.dvy * dt * 0.5,
  };
  const k3 = f(s3);
  const s4: GeodesicState = {
    x: state.x + s3.vx * dt,
    y: state.y + s3.vy * dt,
    vx: state.vx + k3.dvx * dt,
    vy: state.vy + k3.dvy * dt,
  };
  const k4 = f(s4);

  return {
    x: state.x + (state.vx + 2 * s2.vx + 2 * s3.vx + s4.vx) * dt / 6,
    y: state.y + (state.vy + 2 * s2.vy + 2 * s3.vy + s4.vy) * dt / 6,
    vx: state.vx + (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx) * dt / 6,
    vy: state.vy + (k1.dvy + 2 * k2.dvy + 2 * k3.dvy + k4.dvy) * dt / 6,
  };
}

const INITIAL_STATE: GeodesicState = { x: -5, y: 3, vx: 1.5, vy: -0.3 };
const DT = 0.15;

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
  ctx.lineTo(x2 - headLen * Math.cos(angle - 0.35), y2 - headLen * Math.sin(angle - 0.35));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle + 0.35), y2 - headLen * Math.sin(angle + 0.35));
  ctx.stroke();
}

export function GeodesicEquationStepper() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [history, setHistory] = useState<GeodesicState[]>([INITIAL_STATE]);
  const [stepIndex, setStepIndex] = useState(0);

  const currentState = history[stepIndex];

  const stepForward = useCallback(() => {
    if (stepIndex < history.length - 1) {
      // Already computed
      setStepIndex((i) => i + 1);
    } else {
      // Compute next step
      const nextState = geodesicStep(currentState, DT);
      setHistory((h) => [...h, nextState]);
      setStepIndex((i) => i + 1);
    }
  }, [stepIndex, history, currentState]);

  const stepBackward = useCallback(() => {
    if (stepIndex > 0) {
      setStepIndex((i) => i - 1);
    }
  }, [stepIndex]);

  const reset = useCallback(() => {
    setHistory([INITIAL_STATE]);
    setStepIndex(0);
  }, []);

  // Drawing
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const pad = { left: 40, right: 200, top: 30, bottom: 40 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const cx = pad.left + plotW / 2;
    const cy = pad.top + plotH / 2;
    const scale = plotW / 16; // world units to pixels

    const toScreenX = (wx: number) => cx + wx * scale;
    const toScreenY = (wy: number) => cy - wy * scale;

    // --- Draw background curvature field ---
    const gridStep = 0.8;
    for (let wx = -8; wx <= 8; wx += gridStep) {
      for (let wy = -5; wy <= 5; wy += gridStep) {
        const r = Math.sqrt(wx * wx + wy * wy) + 0.5;
        const intensity = Math.min(0.15, 2 / (r * r));
        ctx.fillStyle = `rgba(245, 158, 11, ${intensity.toFixed(3)})`;
        const sx = toScreenX(wx);
        const sy = toScreenY(wy);
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Central mass indicator
    ctx.fillStyle = 'rgba(245, 158, 11, 0.3)';
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', cx, cy + 25);

    // --- Draw trail ---
    if (history.length > 1) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= stepIndex && i < history.length; i++) {
        const s = history[i];
        const sx = toScreenX(s.x);
        const sy = toScreenY(s.y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Step dots
      for (let i = 0; i <= stepIndex && i < history.length; i++) {
        const s = history[i];
        const sx = toScreenX(s.x);
        const sy = toScreenY(s.y);
        ctx.fillStyle = i === stepIndex ? '#fbbf24' : 'rgba(251, 191, 36, 0.3)';
        ctx.beginPath();
        ctx.arc(sx, sy, i === stepIndex ? 7 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // --- Current state ---
    const state = history[stepIndex];
    const sx = toScreenX(state.x);
    const sy = toScreenY(state.y);

    // Velocity arrow (cyan)
    const velScale = scale * 0.6;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    drawArrow(
      ctx,
      sx,
      sy,
      sx + state.vx * velScale,
      sy - state.vy * velScale,
      8,
    );

    // Christoffel acceleration arrow (red)
    const [Gxxx, Gxxy, Gxyy, Gyxx, Gyxy, Gyyy] = christoffel(state.x, state.y);
    const ax = -(Gxxx * state.vx * state.vx + 2 * Gxxy * state.vx * state.vy + Gxyy * state.vy * state.vy);
    const ay = -(Gyxx * state.vx * state.vx + 2 * Gyxy * state.vx * state.vy + Gyyy * state.vy * state.vy);
    const accScale = velScale * 2;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    drawArrow(
      ctx,
      sx,
      sy,
      sx + ax * accScale,
      sy - ay * accScale,
      6,
    );

    // Particle glow
    ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
    ctx.beginPath();
    ctx.arc(sx, sy, 14, 0, Math.PI * 2);
    ctx.fill();

    // Particle
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();

    // --- Info panel (right side) ---
    const infoX = W - pad.right + 16;
    let infoY = pad.top + 10;

    ctx.fillStyle = '#d4d4d8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Geodesic Equation', infoX, infoY);

    infoY += 24;
    ctx.fillStyle = '#f59e0b';
    ctx.font = '10px monospace';
    ctx.fillText('d\u00B2x\u1D50/d\u03C4\u00B2 +', infoX, infoY);
    infoY += 14;
    ctx.fillText('  \u0393\u1D50\u2090\u1D47 (dx\u1D43/d\u03C4)(dx\u1D47/d\u03C4) = 0', infoX, infoY);

    infoY += 28;
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.fillText(`Step: ${stepIndex}`, infoX, infoY);
    infoY += 16;
    ctx.fillText(`\u03C4 = ${(stepIndex * DT).toFixed(2)}`, infoX, infoY);

    infoY += 24;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px monospace';
    ctx.fillText('Position:', infoX, infoY);
    infoY += 14;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`  x = ${state.x.toFixed(3)}`, infoX, infoY);
    infoY += 14;
    ctx.fillText(`  y = ${state.y.toFixed(3)}`, infoX, infoY);

    infoY += 20;
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('Velocity:', infoX, infoY);
    infoY += 14;
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`  v\u02E3 = ${state.vx.toFixed(3)}`, infoX, infoY);
    infoY += 14;
    ctx.fillText(`  v\u02B8 = ${state.vy.toFixed(3)}`, infoX, infoY);

    infoY += 20;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px monospace';
    ctx.fillText('\u0393-acceleration:', infoX, infoY);
    infoY += 14;
    ctx.fillStyle = '#ef4444';
    ctx.fillText(`  a\u02E3 = ${ax.toFixed(4)}`, infoX, infoY);
    infoY += 14;
    ctx.fillText(`  a\u02B8 = ${ay.toFixed(4)}`, infoX, infoY);

    // Legend
    infoY += 28;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(infoX, infoY);
    ctx.lineTo(infoX + 14, infoY);
    ctx.stroke();
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    ctx.fillText('Velocity dx\u1D50/d\u03C4', infoX + 20, infoY + 3);

    infoY += 16;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(infoX, infoY);
    ctx.lineTo(infoX + 14, infoY);
    ctx.stroke();
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('\u0393-correction', infoX + 20, infoY + 3);

    // Axes
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, H - pad.bottom);
    ctx.lineTo(pad.left + plotW, H - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x', pad.left + plotW / 2, H - pad.bottom + 20);
    ctx.save();
    ctx.translate(pad.left - 20, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('y', 0, 0);
    ctx.restore();
  }, [history, stepIndex]);

  useEffect(() => {
    draw();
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
      draw();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: 420 }}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <ActionButton onClick={stepBackward} size="default" disabled={stepIndex === 0}>
            Step Back
          </ActionButton>

          <ActionButton onClick={stepForward} size="default">
            Step Forward
          </ActionButton>

          {/* Multi-step: take 10 steps */}
          <ActionButton
            onClick={() => {
              for (let i = 0; i < 10; i++) {
                setHistory((h) => {
                  const last = h[h.length - 1];
                  return [...h, geodesicStep(last, DT)];
                });
              }
              setStepIndex((s) => s + 10);
            }}
            size="default"
          >
            +10 Steps
          </ActionButton>

          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>

          <span className="text-xs text-gray-500 font-mono">
            Step {stepIndex} / {'\u03C4'} = {(stepIndex * DT).toFixed(2)}
          </span>
        </div>

        <div className="bg-gray-100 dark:bg-gray-900/60 rounded p-3 font-mono text-xs text-gray-300">
          <span className="text-amber-400">
            d{'\u00B2'}x{'\u1D50'}/d{'\u03C4'}{'\u00B2'} + {'\u0393'}{'\u1D50'}{'\u2090'}{'\u1D47'}{' '}(dx{'\u1D43'}/d{'\u03C4'})(dx{'\u1D47'}/d{'\u03C4'}) = 0
          </span>
          <br />
          <span className="text-gray-500">
            Each step numerically integrates the geodesic equation using RK4.
            The Christoffel symbols {'\u0393'} encode how the coordinate
            basis vectors change from point to point.
          </span>
        </div>
      </div>
    </div>
  );
}
