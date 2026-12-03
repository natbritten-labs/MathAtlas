'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * DampingComparisonDemo - Side-by-side comparison of damping regimes.
 * Shows underdamped, critically damped, and overdamped solutions simultaneously
 * with adjustable zeta for one curve and envelope curves for underdamped case.
 */
export function DampingComparisonDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({ time: 0 });

  const [userZeta, setUserZeta] = useState(0.5);
  const [resetKey, setResetKey] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 400;
  const omega0 = 1.0;

  // Fixed damping ratios for the three reference curves
  const ZETA_UNDER = 0.2;
  const ZETA_CRIT = 1.0;
  const ZETA_OVER = 2.0;

  // Solve x(t) for x(0)=1, x'(0)=0 with given zeta and omega0
  const solve = useCallback(
    (t: number, zeta: number): number => {
      const gamma = zeta * omega0;
      const disc = gamma * gamma - omega0 * omega0;

      if (Math.abs(disc) < 0.0001) {
        // Critically damped
        return (1 + gamma * t) * Math.exp(-gamma * t);
      } else if (disc < 0) {
        // Underdamped
        const wd = Math.sqrt(-disc);
        return (
          Math.exp(-gamma * t) *
          (Math.cos(wd * t) + (gamma / wd) * Math.sin(wd * t))
        );
      } else {
        // Overdamped
        const sqrtDisc = Math.sqrt(disc);
        const r1 = -gamma + sqrtDisc;
        const r2 = -gamma - sqrtDisc;
        const A = r2 / (r2 - r1);
        const B = 1 - A;
        return A * Math.exp(r1 * t) + B * Math.exp(r2 * t);
      }
    },
    []
  );

  // Envelope for underdamped: A * e^(-zeta*omega0*t), where A = sqrt(1 + (zeta/sqrt(1-zeta^2))^2)
  const envelope = useCallback(
    (t: number, zeta: number): number => {
      if (zeta >= 1) return 0;
      const gamma = zeta * omega0;
      const wd = Math.sqrt(omega0 * omega0 - gamma * gamma);
      const A = Math.sqrt(1 + (gamma / wd) * (gamma / wd));
      return A * Math.exp(-gamma * t);
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    stateRef.current.time = 0;

    const dt = 1 / 60;
    const PAD_L = 50;
    const PAD_R = 160; // room for legend
    const PAD_T = 35;
    const PAD_B = 40;
    const PW = WIDTH - PAD_L - PAD_R;
    const PH = HEIGHT - PAD_T - PAD_B;
    const MID_Y = PAD_T + PH / 2;
    const TIME_MAX = 15;

    const colors = {
      under: '#22c55e',
      crit: '#f97316',
      over: '#ef4444',
      user: '#22d3ee',
    };

    const draw = () => {
      stateRef.current.time += dt;
      const tNow = stateRef.current.time;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const glow = ctx.createRadialGradient(
        PAD_L + PW / 2,
        HEIGHT / 2,
        0,
        PAD_L + PW / 2,
        HEIGHT / 2,
        300
      );
      glow.addColorStop(0, 'rgba(14, 165, 233, 0.03)');
      glow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Plot area
      ctx.fillStyle = '#0d0d22';
      ctx.fillRect(PAD_L, PAD_T, PW, PH);

      // Grid
      ctx.strokeStyle = '#1a1a3a';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const yy = PAD_T + (PH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(PAD_L, yy);
        ctx.lineTo(PAD_L + PW, yy);
        ctx.stroke();
      }
      for (let i = 0; i <= 6; i++) {
        const xx = PAD_L + (PW / 6) * i;
        ctx.beginPath();
        ctx.moveTo(xx, PAD_T);
        ctx.lineTo(xx, PAD_T + PH);
        ctx.stroke();
      }

      // Zero line
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD_L, MID_Y);
      ctx.lineTo(PAD_L + PW, MID_Y);
      ctx.stroke();

      // Y scale: -0.5 to 1.2
      const yMin = -0.5;
      const yMax = 1.2;
      const yRange = yMax - yMin;

      const toScreen = (t: number, val: number) => ({
        px: PAD_L + (t / TIME_MAX) * PW,
        py: PAD_T + PH - ((val - yMin) / yRange) * PH,
      });

      // Helper to draw a curve up to tNow
      const drawCurve = (
        zetaVal: number,
        color: string,
        lineWidth: number
      ) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        const steps = Math.min(Math.floor((tNow / TIME_MAX) * PW), PW);
        for (let i = 0; i <= steps; i++) {
          const t = (i / PW) * TIME_MAX;
          const val = solve(t, zetaVal);
          const { px, py } = toScreen(t, val);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      // Draw envelope curves for underdamped (dashed)
      if (ZETA_UNDER < 1) {
        const steps = Math.min(Math.floor((tNow / TIME_MAX) * PW), PW);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = colors.under;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.4;

        // Upper envelope
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = (i / PW) * TIME_MAX;
          const env = envelope(t, ZETA_UNDER);
          const { px, py } = toScreen(t, env);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Lower envelope
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = (i / PW) * TIME_MAX;
          const env = -envelope(t, ZETA_UNDER);
          const { px, py } = toScreen(t, env);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
      }

      // Also draw envelope for user curve if underdamped
      if (userZeta < 1) {
        const steps = Math.min(Math.floor((tNow / TIME_MAX) * PW), PW);
        ctx.setLineDash([3, 5]);
        ctx.strokeStyle = colors.user;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.3;

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = (i / PW) * TIME_MAX;
          const env = envelope(t, userZeta);
          const { px, py } = toScreen(t, env);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = (i / PW) * TIME_MAX;
          const env = -envelope(t, userZeta);
          const { px, py } = toScreen(t, env);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
      }

      // Draw the three fixed curves
      drawCurve(ZETA_UNDER, colors.under, 2);
      drawCurve(ZETA_CRIT, colors.crit, 2);
      drawCurve(ZETA_OVER, colors.over, 2);

      // Draw user curve
      drawCurve(userZeta, colors.user, 2.5);

      // Axes labels
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('t (time)', PAD_L + PW / 2, HEIGHT - 8);

      ctx.save();
      ctx.translate(14, PAD_T + PH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('x(t)', 0, 0);
      ctx.restore();

      // Y-axis ticks
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('1.0', PAD_L - 5, toScreen(0, 1).py + 4);
      ctx.fillText('0', PAD_L - 5, MID_Y + 4);

      // X-axis ticks
      ctx.textAlign = 'center';
      for (let t = 0; t <= TIME_MAX; t += 5) {
        const xx = PAD_L + (t / TIME_MAX) * PW;
        ctx.fillText(String(t), xx, PAD_T + PH + 15);
      }

      // Title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        'x\u2033 + 2\u03b6\u03c9\u2080x\u2032 + \u03c9\u2080\u00b2x = 0,  x(0)=1, x\u2032(0)=0',
        PAD_L + 5,
        22
      );

      // Legend (right side)
      const legendX = PAD_L + PW + 15;
      let legendY = PAD_T + 20;
      const legendLine = (color: string, label: string, dashed = false) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        if (dashed) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(legendX, legendY);
        ctx.lineTo(legendX + 25, legendY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = color;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(label, legendX + 30, legendY + 4);
        legendY += 24;
      };

      legendLine(colors.under, `\u03b6 = ${ZETA_UNDER} (under)`);
      legendLine(colors.crit, `\u03b6 = ${ZETA_CRIT} (critical)`);
      legendLine(colors.over, `\u03b6 = ${ZETA_OVER} (over)`);
      legendLine(colors.user, `\u03b6 = ${userZeta.toFixed(2)} (yours)`);

      legendY += 10;
      ctx.fillStyle = '#64748b';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Dashed: envelope', legendX, legendY);
      legendY += 14;
      fillMathText(ctx, '\u00b1Ae^(-\u03b6\u03c9\u2080t)', legendX, legendY);

      // Regime label for user
      let userRegime = 'underdamped';
      if (Math.abs(userZeta - 1) < 0.02) userRegime = 'critically damped';
      else if (userZeta > 1) userRegime = 'overdamped';

      legendY += 30;
      ctx.fillStyle = colors.user;
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(`Your curve:`, legendX, legendY);
      legendY += 16;
      ctx.fillText(userRegime, legendX, legendY);

      // Cap animation time
      if (stateRef.current.time < TIME_MAX + 2) {
        animRef.current = requestAnimationFrame(draw);
      }
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [userZeta, resetKey, solve, envelope]);

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full rounded-lg"
        style={{ maxWidth: WIDTH }}
      />
      <div className="mt-3 border border-border rounded-lg p-4 bg-white dark:bg-gray-800/50">
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Your damping ratio <em>&zeta;</em> = {userZeta.toFixed(2)}
            </span>
            <RangeInput
              min={0.05}
              max={3}
              step={0.01}
              value={userZeta}
              onChange={(e) => {
                setUserZeta(parseFloat(e.target.value));
                setResetKey((k) => k + 1);
              }}
              className="w-56"
            />
          </label>
          <div className="flex gap-3 text-xs text-muted-foreground">
            <span>
              <span
                className="inline-block w-3 h-0.5 mr-1 align-middle"
                style={{ backgroundColor: '#22c55e' }}
              />
              Underdamped (&zeta;=0.2)
            </span>
            <span>
              <span
                className="inline-block w-3 h-0.5 mr-1 align-middle"
                style={{ backgroundColor: '#f97316' }}
              />
              Critical (&zeta;=1)
            </span>
            <span>
              <span
                className="inline-block w-3 h-0.5 mr-1 align-middle"
                style={{ backgroundColor: '#ef4444' }}
              />
              Overdamped (&zeta;=2)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
