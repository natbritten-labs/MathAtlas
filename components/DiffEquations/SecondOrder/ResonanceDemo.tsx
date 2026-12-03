'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * ResonanceDemo - Forced harmonic oscillator showing resonance.
 * Top canvas: frequency response curve (amplitude vs driving frequency).
 * Bottom canvas: real-time displacement x(t).
 */
export function ResonanceDemo() {
  const freqCanvasRef = useRef<HTMLCanvasElement>(null);
  const timeCanvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    time: 0,
    trail: [] as { t: number; x: number }[],
  });

  const [omega, setOmega] = useState(1.0);
  const [zeta, setZeta] = useState(0.15);
  const [resetKey, setResetKey] = useState(0);

  const WIDTH = 700;
  const FREQ_HEIGHT = 350;
  const TIME_HEIGHT = 350;
  const omega0 = 1.0;
  const F0 = 1.0;

  // Steady-state amplitude: F0 / sqrt((omega0^2 - omega^2)^2 + (2*zeta*omega0*omega)^2)
  const steadyStateAmplitude = useCallback(
    (w: number, z: number): number => {
      const diff = omega0 * omega0 - w * w;
      const damp = 2 * z * omega0 * w;
      return F0 / Math.sqrt(diff * diff + damp * damp);
    },
    []
  );

  // Draw frequency response (static, redraws when params change)
  useEffect(() => {
    const canvas = freqCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const PAD_L = 50;
    const PAD_R = 20;
    const PAD_T = 30;
    const PAD_B = 40;
    const PW = WIDTH - PAD_L - PAD_R;
    const PH = FREQ_HEIGHT - PAD_T - PAD_B;

    ctx.clearRect(0, 0, WIDTH, FREQ_HEIGHT);

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, FREQ_HEIGHT);

    const glow = ctx.createRadialGradient(WIDTH / 2, FREQ_HEIGHT / 2, 0, WIDTH / 2, FREQ_HEIGHT / 2, 300);
    glow.addColorStop(0, 'rgba(14, 165, 233, 0.03)');
    glow.addColorStop(1, 'rgba(10, 10, 26, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, FREQ_HEIGHT);

    // Plot area
    ctx.fillStyle = '#0d0d22';
    ctx.fillRect(PAD_L, PAD_T, PW, PH);

    // Grid
    ctx.strokeStyle = '#1a1a3a';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const yy = PAD_T + (PH / 5) * i;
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

    // Find max amplitude for scaling
    const wRange = { min: 0.1, max: 3.0 };
    let ampMax = 0;
    for (let w = wRange.min; w <= wRange.max; w += 0.01) {
      ampMax = Math.max(ampMax, steadyStateAmplitude(w, zeta));
    }
    ampMax = Math.max(ampMax, 2); // minimum scale

    // Draw frequency response curve
    ctx.beginPath();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    for (let i = 0; i <= PW; i++) {
      const w = wRange.min + (i / PW) * (wRange.max - wRange.min);
      const amp = steadyStateAmplitude(w, zeta);
      const px = PAD_L + i;
      const py = PAD_T + PH - (amp / ampMax) * PH * 0.9;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Resonance peak marker (at omega_r = omega0 * sqrt(1 - 2*zeta^2))
    const omegaR =
      zeta < 1 / Math.sqrt(2)
        ? omega0 * Math.sqrt(1 - 2 * zeta * zeta)
        : omega0;
    const peakAmp = steadyStateAmplitude(omegaR, zeta);
    const peakPx = PAD_L + ((omegaR - wRange.min) / (wRange.max - wRange.min)) * PW;
    const peakPy = PAD_T + PH - (peakAmp / ampMax) * PH * 0.9;

    if (zeta < 1 / Math.sqrt(2)) {
      ctx.beginPath();
      ctx.arc(peakPx, peakPy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f97316';
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('resonance', peakPx, peakPy - 12);
    }

    // Current omega vertical line
    const omegaPx = PAD_L + ((omega - wRange.min) / (wRange.max - wRange.min)) * PW;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(omegaPx, PAD_T);
    ctx.lineTo(omegaPx, PAD_T + PH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Current amplitude dot on curve
    const currAmp = steadyStateAmplitude(omega, zeta);
    const currPy = PAD_T + PH - (currAmp / ampMax) * PH * 0.9;
    ctx.beginPath();
    ctx.arc(omegaPx, currPy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fill();

    // Amplitude readout
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`A = ${currAmp.toFixed(2)}`, omegaPx + 10, currPy - 5);

    // Axes labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Driving frequency \u03c9', PAD_L + PW / 2, FREQ_HEIGHT - 8);
    ctx.save();
    ctx.translate(14, PAD_T + PH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Amplitude', 0, 0);
    ctx.restore();

    // X-axis tick labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let w = 0.5; w <= 3.0; w += 0.5) {
      const xx = PAD_L + ((w - wRange.min) / (wRange.max - wRange.min)) * PW;
      ctx.fillText(w.toFixed(1), xx, PAD_T + PH + 15);
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `x'' + 2(${zeta.toFixed(2)})(1)x' + (1)x = cos(${omega.toFixed(2)}t)`,
      PAD_L + 5,
      20
    );

    // omega0 marker
    const omega0Px = PAD_L + ((omega0 - wRange.min) / (wRange.max - wRange.min)) * PW;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(omega0Px, PAD_T + PH - 5);
    ctx.lineTo(omega0Px, PAD_T + PH + 5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u03c9\u2080', omega0Px, PAD_T + PH + 25);
  }, [omega, zeta, steadyStateAmplitude]);

  // Animated time-domain plot
  useEffect(() => {
    const canvas = timeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    stateRef.current.time = 0;
    stateRef.current.trail = [];

    const PAD_L = 50;
    const PAD_R = 20;
    const PAD_T = 30;
    const PAD_B = 30;
    const PW = WIDTH - PAD_L - PAD_R;
    const PH = TIME_HEIGHT - PAD_T - PAD_B;
    const MID_Y = PAD_T + PH / 2;
    const TIME_WINDOW = 20;

    // Numerical integration: x'' + 2*zeta*omega0*x' + omega0^2*x = F0*cos(omega*t)
    let x = 0;
    let v = 0;
    const simDt = 0.005;

    const draw = () => {
      // Simulate several substeps
      for (let i = 0; i < 3; i++) {
        const accel =
          F0 * Math.cos(omega * stateRef.current.time) -
          2 * zeta * omega0 * v -
          omega0 * omega0 * x;
        v += accel * simDt;
        x += v * simDt;
        stateRef.current.time += simDt;
      }

      stateRef.current.trail.push({ t: stateRef.current.time, x });
      if (stateRef.current.trail.length > 3000) {
        stateRef.current.trail = stateRef.current.trail.slice(-2500);
      }

      ctx.clearRect(0, 0, WIDTH, TIME_HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, TIME_HEIGHT);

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

      // Zero line
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD_L, MID_Y);
      ctx.lineTo(PAD_L + PW, MID_Y);
      ctx.stroke();

      // Determine scale from current amplitude
      const currAmp = steadyStateAmplitude(omega, zeta);
      const yScale = Math.max(currAmp * 1.3, 1.5);

      // Draw trail
      const trail = stateRef.current.trail;
      if (trail.length > 1) {
        const tMax = Math.max(trail[trail.length - 1].t, TIME_WINDOW);
        const tMin = tMax - TIME_WINDOW;

        ctx.beginPath();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        let started = false;
        for (const pt of trail) {
          if (pt.t < tMin) continue;
          const px = PAD_L + ((pt.t - tMin) / TIME_WINDOW) * PW;
          const py = MID_Y - (pt.x / yScale) * (PH / 2);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }

      // Labels
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('x(t) - Displacement over time', PAD_L + PW / 2, 18);

      ctx.fillStyle = '#64748b';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`t = ${stateRef.current.time.toFixed(1)}s`, PAD_L + PW, TIME_HEIGHT - 8);

      // Y-axis scale
      ctx.textAlign = 'right';
      ctx.fillText(`+${yScale.toFixed(1)}`, PAD_L - 5, PAD_T + 12);
      ctx.fillText(`-${yScale.toFixed(1)}`, PAD_L - 5, PAD_T + PH - 2);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [omega, zeta, resetKey, steadyStateAmplitude]);

  return (
    <div>
      <canvas
        ref={freqCanvasRef}
        width={WIDTH}
        height={FREQ_HEIGHT}
        className="w-full rounded-t-lg"
        style={{ maxWidth: WIDTH }}
      />
      <canvas
        ref={timeCanvasRef}
        width={WIDTH}
        height={TIME_HEIGHT}
        className="w-full rounded-b-lg"
        style={{ maxWidth: WIDTH }}
      />
      <div className="mt-3 border border-border rounded-lg p-4 bg-white dark:bg-gray-800/50">
        <div className="flex flex-wrap gap-6 mb-3">
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Driving frequency <em>&omega;</em> = {omega.toFixed(2)}
            </span>
            <RangeInput
              min={0.1}
              max={3}
              step={0.01}
              value={omega}
              onChange={(e) => {
                setOmega(parseFloat(e.target.value));
                setResetKey((k) => k + 1);
              }}
              className="w-48"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Damping ratio <em>&zeta;</em> = {zeta.toFixed(2)}
            </span>
            <RangeInput
              min={0.05}
              max={1}
              step={0.01}
              value={zeta}
              onChange={(e) => {
                setZeta(parseFloat(e.target.value));
                setResetKey((k) => k + 1);
              }}
              className="w-48"
            />
          </label>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>
            Natural frequency &omega;<sub>0</sub> = {omega0.toFixed(1)} (fixed)
          </span>
          <span>
            Steady-state amplitude: <strong className="text-cyan-400">{steadyStateAmplitude(omega, zeta).toFixed(2)}</strong>
          </span>
          {Math.abs(omega - omega0) < 0.15 && zeta < 0.3 && (
            <span className="text-orange-400 font-semibold animate-pulse">
              Near resonance!
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
