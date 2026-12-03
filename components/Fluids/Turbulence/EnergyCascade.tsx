'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 400;
const VIS_HEIGHT = 200;
const PLOT_TOP = VIS_HEIGHT + 10;
const PLOT_LEFT = 70;
const PLOT_RIGHT = WIDTH - 30;
const PLOT_BOTTOM = HEIGHT - 25;
const PLOT_W = PLOT_RIGHT - PLOT_LEFT;
const PLOT_H = PLOT_BOTTOM - PLOT_TOP;

/**
 * Energy Cascade visualization showing:
 * - Top: animated eddies at decreasing scales (injection -> inertial -> dissipation)
 * - Bottom: log-log energy spectrum E(k) vs k with the Kolmogorov -5/3 law
 *
 * Sliders control energy injection rate (epsilon) and viscosity (nu),
 * which together determine the Kolmogorov microscale and the extent
 * of the inertial range.
 */
export function EnergyCascade() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [epsilon, setEpsilon] = useState(1.0); // energy injection rate
  const [nu, setNu] = useState(0.01); // kinematic viscosity

  // Kolmogorov microscale: eta = (nu^3 / epsilon)^(1/4)
  const eta = Math.pow((nu * nu * nu) / epsilon, 0.25);
  // Integral scale (proportional to energy-containing eddies)
  const L = Math.pow(epsilon, 0.5) / (nu + 0.001);
  const Ldisp = Math.min(L, 99999);
  // Reynolds number estimate: L/eta = Re^(3/4), so Re = (L/eta)^(4/3)
  const Re = Math.pow(L / (eta + 1e-10), 4 / 3);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // === TOP HALF: Eddy visualization ===

    // Dividing line
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, VIS_HEIGHT + 2);
    ctx.lineTo(WIDTH, VIS_HEIGHT + 2);
    ctx.stroke();

    // Three regions
    const regionW = WIDTH / 3;
    const regionLabels = ['Energy Injection', 'Inertial Range', 'Dissipation'];
    const regionColors = ['rgba(59, 130, 246, 0.15)', 'rgba(34, 197, 94, 0.1)', 'rgba(239, 68, 68, 0.1)'];
    const regionBorders = ['#3b82f6', '#22c55e', '#ef4444'];

    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = regionColors[i];
      ctx.fillRect(i * regionW, 0, regionW, VIS_HEIGHT);

      // Region label
      ctx.fillStyle = regionBorders[i];
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(regionLabels[i], i * regionW + regionW / 2, 16);
    }

    // Draw region dividers
    for (let i = 1; i < 3; i++) {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(i * regionW, 0);
      ctx.lineTo(i * regionW, VIS_HEIGHT);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw eddies: large at left, getting smaller toward right
    const visCenterY = VIS_HEIGHT / 2 + 10;

    // Energy injection region: large eddies
    const largeEddy = (cx: number, cy: number, radius: number, speed: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const segments = 60;
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2 + t * speed;
        // Spiral: radius decreases slightly
        const r = radius - (i / segments) * radius * 0.3;
        const px = cx + r * Math.cos(angle);
        const py = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    // Large eddies in injection region
    const injScale = 0.5 + epsilon * 0.3;
    largeEddy(regionW * 0.3, visCenterY - 20, 50 * injScale, 0.4, 'rgba(59, 130, 246, 0.7)');
    largeEddy(regionW * 0.7, visCenterY + 15, 40 * injScale, -0.5, 'rgba(96, 165, 250, 0.6)');

    // Medium eddies in inertial range
    const medCount = 6;
    for (let i = 0; i < medCount; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = regionW + regionW * 0.15 + col * regionW * 0.3;
      const cy = visCenterY - 30 + row * 55;
      const r = 18 + Math.sin(i * 1.7) * 6;
      const speed = (0.8 + i * 0.3) * (i % 2 === 0 ? 1 : -1);
      const alpha = 0.4 + Math.sin(i * 2.3) * 0.2;
      largeEddy(cx, cy, r, speed, `rgba(34, 197, 94, ${alpha})`);
    }

    // Small eddies in dissipation range
    const smallCount = 20;
    const kolmScale = Math.max(0.3, 1 - nu * 5);
    for (let i = 0; i < smallCount; i++) {
      const cx = regionW * 2 + 20 + (i % 5) * (regionW - 40) / 5;
      const cy = 30 + Math.floor(i / 5) * 42;
      const r = (3 + Math.sin(i * 3.1) * 2) * kolmScale;
      const speed = (2 + i * 0.5) * (i % 2 === 0 ? 1 : -1);
      const alpha = 0.3 + Math.sin(i * 1.1 + t) * 0.15;

      ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, t * speed, t * speed + Math.PI * 1.7);
      ctx.stroke();
    }

    // Cascade arrows between regions
    ctx.fillStyle = '#94a3b8';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u2192', regionW, visCenterY);
    ctx.fillText('\u2192', regionW * 2, visCenterY);

    ctx.font = '9px monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText('energy transfer', regionW, visCenterY + 16);
    ctx.fillText('energy transfer', regionW * 2, visCenterY + 16);

    // === BOTTOM HALF: Log-log energy spectrum E(k) vs k ===

    // Plot background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
    ctx.fillRect(PLOT_LEFT, PLOT_TOP, PLOT_W, PLOT_H);

    // Axes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PLOT_LEFT, PLOT_TOP);
    ctx.lineTo(PLOT_LEFT, PLOT_BOTTOM);
    ctx.lineTo(PLOT_RIGHT, PLOT_BOTTOM);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('log(k)  \u2192  wavenumber', (PLOT_LEFT + PLOT_RIGHT) / 2, HEIGHT - 4);

    ctx.save();
    ctx.translate(14, PLOT_TOP + PLOT_H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('log E(k)', 0, 0);
    ctx.restore();

    // The energy spectrum:
    //   E(k) = C * epsilon^(2/3) * k^(-5/3) in the inertial range
    //   with exponential roll-off at the dissipation scale kd = 1/eta
    //   and a peak at the integral scale kL = 1/L_integral
    const kMin = 0.5;
    const kMax = 1000;
    const logKmin = Math.log10(kMin);
    const logKmax = Math.log10(kMax);

    // Dissipation wavenumber
    const kd = 1 / (eta + 1e-6);
    const logKd = Math.log10(Math.min(kd, kMax));
    // Integral wavenumber
    const kL = Math.max(1, 2 / (Ldisp * 0.01 + 0.1));
    const logKL = Math.log10(kL);

    // Compute E(k) for plotting
    const C = 1.5; // Kolmogorov constant
    const spectrumAt = (k: number): number => {
      const ePow = Math.pow(epsilon, 2 / 3);
      const inertial = C * ePow * Math.pow(k, -5 / 3);
      // Low-k rise (energy-containing range)
      const lowKFactor = Math.pow(k / kL, 4) / (1 + Math.pow(k / kL, 4));
      // High-k dissipation cutoff
      const dissipationFactor = Math.exp(-2 * (k / kd));
      return inertial * lowKFactor * dissipationFactor;
    };

    // Find max for normalization
    let maxE = 0;
    for (let i = 0; i <= 200; i++) {
      const logK = logKmin + (i / 200) * (logKmax - logKmin);
      const k = Math.pow(10, logK);
      const e = spectrumAt(k);
      if (e > maxE) maxE = e;
    }

    const logEmin = Math.log10(maxE) - 6;
    const logEmax = Math.log10(maxE) + 0.5;

    const toPlotX = (logK: number) =>
      PLOT_LEFT + ((logK - logKmin) / (logKmax - logKmin)) * PLOT_W;
    const toPlotY = (logE: number) =>
      PLOT_BOTTOM - ((logE - logEmin) / (logEmax - logEmin)) * PLOT_H;

    // Shade the three regions on the plot
    // Energy-containing range: k < kL
    const xKL = toPlotX(logKL);
    const xKd = toPlotX(Math.min(logKd, logKmax));

    ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
    ctx.fillRect(PLOT_LEFT, PLOT_TOP, xKL - PLOT_LEFT, PLOT_H);

    ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
    ctx.fillRect(xKL, PLOT_TOP, xKd - xKL, PLOT_H);

    ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
    ctx.fillRect(xKd, PLOT_TOP, PLOT_RIGHT - xKd, PLOT_H);

    // Region labels on the plot
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(59, 130, 246, 0.6)';
    if (xKL - PLOT_LEFT > 30) ctx.fillText('energy', PLOT_LEFT + (xKL - PLOT_LEFT) / 2, PLOT_TOP + 12);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.6)';
    if (xKd - xKL > 40) ctx.fillText('inertial (k\u207B\u2075\u2044\u00B3)', xKL + (xKd - xKL) / 2, PLOT_TOP + 12);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.6)';
    if (PLOT_RIGHT - xKd > 30) ctx.fillText('dissipation', xKd + (PLOT_RIGHT - xKd) / 2, PLOT_TOP + 12);

    // Draw the -5/3 reference line in the inertial range
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    const refK1 = Math.max(kL, kMin);
    const refK2 = Math.min(kd, kMax);
    if (refK2 > refK1) {
      const refE1 = C * Math.pow(epsilon, 2 / 3) * Math.pow(refK1, -5 / 3);
      const refE2 = C * Math.pow(epsilon, 2 / 3) * Math.pow(refK2, -5 / 3);
      const lre1 = Math.log10(refE1);
      const lre2 = Math.log10(refE2);
      ctx.moveTo(toPlotX(Math.log10(refK1)), toPlotY(lre1));
      ctx.lineTo(toPlotX(Math.log10(refK2)), toPlotY(lre2));
      ctx.stroke();

      // Label: -5/3 slope
      ctx.fillStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.font = 'bold 10px monospace';
      const labelLogK = (Math.log10(refK1) + Math.log10(refK2)) / 2;
      const labelLogE = (lre1 + lre2) / 2;
      ctx.fillText('slope = -5/3', toPlotX(labelLogK), toPlotY(labelLogE) - 8);
    }
    ctx.setLineDash([]);

    // Draw actual spectrum curve
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 300; i++) {
      const logK = logKmin + (i / 300) * (logKmax - logKmin);
      const k = Math.pow(10, logK);
      const e = spectrumAt(k);
      if (e <= 0) continue;
      const logE = Math.log10(e);
      const px = toPlotX(logK);
      const py = toPlotY(logE);
      if (py > PLOT_BOTTOM || py < PLOT_TOP) continue;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // Mark Kolmogorov scale on the x-axis
    if (logKd < logKmax && logKd > logKmin) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xKd, PLOT_TOP);
      ctx.lineTo(xKd, PLOT_BOTTOM);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ef4444';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('k\u2098 = 1/\u03B7', xKd, PLOT_BOTTOM + 10);
    }

    // Mark integral scale
    if (logKL > logKmin && logKL < logKmax) {
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xKL, PLOT_TOP);
      ctx.lineTo(xKL, PLOT_BOTTOM);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#3b82f6';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('k\u2097 = 1/L', xKL, PLOT_BOTTOM + 10);
    }

    // Tick marks on axes
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    for (let logK = Math.ceil(logKmin); logK <= Math.floor(logKmax); logK++) {
      const px = toPlotX(logK);
      ctx.beginPath();
      ctx.moveTo(px, PLOT_BOTTOM);
      ctx.lineTo(px, PLOT_BOTTOM + 3);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillText(`10\u02E3${logK}`, px, PLOT_BOTTOM - 4);
    }
  }, [epsilon, nu, eta, Ldisp]);

  useEffect(() => {
    const loop = () => {
      timeRef.current += 0.016;
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  const handleReset = useCallback(() => {
    setEpsilon(1.0);
    setNu(0.01);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-3">
        {/* Parameter readouts */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-foreground/80">
            Kolmogorov scale <span className="text-yellow-500">&eta;</span> ={' '}
            <span className="text-yellow-400">{eta.toExponential(2)}</span>
          </span>
          <span className="text-foreground/80">
            Integral scale <span className="text-blue-400">L</span> ={' '}
            <span className="text-blue-400">{Ldisp.toFixed(1)}</span>
          </span>
          <span className="text-foreground/80">
            Re &asymp;{' '}
            <span className="text-green-400">{Re > 1e6 ? Re.toExponential(1) : Math.round(Re)}</span>
          </span>
        </div>

        {/* Epsilon slider */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Energy Injection Rate (&epsilon;):{' '}
            <span className="font-mono text-blue-400">{epsilon.toFixed(2)}</span>
          </label>
          <RangeInput
            min={0.1}
            max={5}
            step={0.1}
            value={epsilon}
            onChange={(e) => setEpsilon(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
            <span>0.1 (weak)</span>
            <span>5.0 (strong)</span>
          </div>
        </div>

        {/* Viscosity slider */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Viscosity (&nu;):{' '}
            <span className="font-mono text-green-400">{nu.toFixed(4)}</span>
          </label>
          <RangeInput
            min={0.0005}
            max={0.1}
            step={0.0005}
            value={nu}
            onChange={(e) => setNu(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
            <span>0.0005 (low &nu;, wide inertial range)</span>
            <span>0.1 (high &nu;, narrow range)</span>
          </div>
        </div>

        {/* Reset */}
        <div className="flex items-center gap-2">
          <ActionButton onClick={handleReset} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          Lower viscosity pushes the dissipation scale to smaller sizes, widening the
          inertial range where the k&#8315;&#8309;&#8260;&sup3; power law holds. Higher
          energy injection raises the entire spectrum.
        </p>
      </div>
    </div>
  );
}
