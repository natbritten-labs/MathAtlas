'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { breitWigner, RESONANCE_PEAKS, generateEECrossSection } from '@/lib/particle-physics/cross-sections';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 520;

// Plot margins
const MARGIN = { top: 60, right: 30, bottom: 70, left: 70 };
const PLOT_W = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_H = HEIGHT - MARGIN.top - MARGIN.bottom;

// Log scale range
const LOG_E_MIN = Math.log10(0.5);   // 0.5 GeV
const LOG_E_MAX = Math.log10(200);   // 200 GeV
const LOG_S_MIN = -2;                // 0.01 (arbitrary units)
const LOG_S_MAX = 5;                 // 100000

/** Map energy (GeV) to pixel x */
function energyToX(E: number): number {
  const logE = Math.log10(E);
  const t = (logE - LOG_E_MIN) / (LOG_E_MAX - LOG_E_MIN);
  return MARGIN.left + t * PLOT_W;
}

/** Map cross-section to pixel y */
function sigmaToY(sigma: number): number {
  if (sigma <= 0) return MARGIN.top + PLOT_H;
  const logS = Math.log10(sigma);
  const t = (logS - LOG_S_MIN) / (LOG_S_MAX - LOG_S_MIN);
  return MARGIN.top + (1 - t) * PLOT_H;
}

/** Map pixel x back to energy */
function xToEnergy(px: number): number {
  const t = (px - MARGIN.left) / PLOT_W;
  const logE = LOG_E_MIN + t * (LOG_E_MAX - LOG_E_MIN);
  return Math.pow(10, logE);
}

/**
 * CrossSectionCalculator -- Interactive log-log plot of e+e- -> hadrons cross-section
 * showing the 1/s QED continuum plus Breit-Wigner resonance peaks.
 * An animated sweep line highlights each resonance, and a draggable energy cursor
 * allows manual exploration.
 */
export function CrossSectionCalculator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [isDragging, setIsDragging] = useState(false);
  const [cursorEnergy, setCursorEnergy] = useState<number | null>(null);
  const [autoSweep, setAutoSweep] = useState(true);

  // Pre-generate data
  const dataRef = useRef(generateEECrossSection(0.5, 200, 2000));

  const getCanvasX = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    return (e.clientX - rect.left) * scaleX;
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const px = getCanvasX(e);
    if (px >= MARGIN.left && px <= MARGIN.left + PLOT_W) {
      setIsDragging(true);
      setAutoSweep(false);
      setCursorEnergy(xToEnergy(px));
    }
  }, [getCanvasX]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const px = getCanvasX(e);
    const clamped = Math.max(MARGIN.left, Math.min(MARGIN.left + PLOT_W, px));
    setCursorEnergy(xToEnergy(clamped));
  }, [isDragging, getCanvasX]);

  useTouchAsMouse(canvasRef, { sideways: true });

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = dataRef.current;
    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Plot area background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.fillRect(MARGIN.left, MARGIN.top, PLOT_W, PLOT_H);

      // Grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 0.5;

      // Vertical grid (energy decades)
      for (let logE = -1; logE <= 3; logE += 0.5) {
        const E = Math.pow(10, logE);
        const x = energyToX(E);
        if (x < MARGIN.left || x > MARGIN.left + PLOT_W) continue;
        ctx.beginPath();
        ctx.moveTo(x, MARGIN.top);
        ctx.lineTo(x, MARGIN.top + PLOT_H);
        ctx.stroke();
      }

      // Horizontal grid (sigma decades)
      for (let logS = LOG_S_MIN; logS <= LOG_S_MAX; logS += 1) {
        const y = sigmaToY(Math.pow(10, logS));
        ctx.beginPath();
        ctx.moveTo(MARGIN.left, y);
        ctx.lineTo(MARGIN.left + PLOT_W, y);
        ctx.stroke();
      }

      // Draw gradient fill under curve
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(energyToX(data[0].energy), MARGIN.top + PLOT_H);
      for (const pt of data) {
        const x = energyToX(pt.energy);
        const y = sigmaToY(pt.crossSection);
        ctx.lineTo(x, Math.max(MARGIN.top, Math.min(MARGIN.top + PLOT_H, y)));
      }
      ctx.lineTo(energyToX(data[data.length - 1].energy), MARGIN.top + PLOT_H);
      ctx.closePath();

      const fillGrad = ctx.createLinearGradient(0, MARGIN.top, 0, MARGIN.top + PLOT_H);
      fillGrad.addColorStop(0, 'rgba(59, 130, 246, 0.25)');
      fillGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.12)');
      fillGrad.addColorStop(1, 'rgba(139, 92, 246, 0.01)');
      ctx.fillStyle = fillGrad;
      ctx.fill();
      ctx.restore();

      // Draw the curve itself
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (const pt of data) {
        const x = energyToX(pt.energy);
        const y = sigmaToY(pt.crossSection);
        const cy = Math.max(MARGIN.top, Math.min(MARGIN.top + PLOT_H, y));
        if (!started) {
          ctx.moveTo(x, cy);
          started = true;
        } else {
          ctx.lineTo(x, cy);
        }
      }
      ctx.stroke();

      // Resonance peak labels
      for (const peak of RESONANCE_PEAKS) {
        const px = energyToX(peak.mass);
        const py = sigmaToY(peak.crossSection * 0.9);

        if (px < MARGIN.left || px > MARGIN.left + PLOT_W) continue;

        // Peak marker dot
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(px, Math.max(MARGIN.top + 4, py), 3, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = 'rgba(192, 132, 252, 0.9)';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(peak.particle, px, Math.max(MARGIN.top + 4, py) - 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '9px monospace';
        ctx.fillText(`${peak.mass.toFixed(peak.mass < 1 ? 3 : peak.mass < 10 ? 2 : 1)} GeV`, px, Math.max(MARGIN.top + 4, py) - 0);
      }

      // Sweep line / cursor
      let sweepEnergy: number;
      if (autoSweep) {
        // Sweep through energies cyclically
        const sweepPeriod = 12; // seconds
        const t = (time % sweepPeriod) / sweepPeriod;
        sweepEnergy = 0.5 * Math.pow(200 / 0.5, t);
      } else if (cursorEnergy !== null) {
        sweepEnergy = cursorEnergy;
      } else {
        sweepEnergy = 10;
      }

      const sweepX = energyToX(sweepEnergy);
      if (sweepX >= MARGIN.left && sweepX <= MARGIN.left + PLOT_W) {
        // Vertical sweep line
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sweepX, MARGIN.top);
        ctx.lineTo(sweepX, MARGIN.top + PLOT_H);
        ctx.stroke();
        ctx.setLineDash([]);

        // Compute sigma at this energy
        let sigma = 100 / (sweepEnergy * sweepEnergy);
        for (const peak of RESONANCE_PEAKS) {
          sigma += breitWigner(sweepEnergy, peak.mass, peak.width, peak.crossSection);
        }

        const sweepY = sigmaToY(sigma);
        const clampedY = Math.max(MARGIN.top, Math.min(MARGIN.top + PLOT_H, sweepY));

        // Dot on curve
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(sweepX, clampedY, 5, 0, Math.PI * 2);
        ctx.fill();

        // Glow
        const dotGlow = ctx.createRadialGradient(sweepX, clampedY, 0, sweepX, clampedY, 20);
        dotGlow.addColorStop(0, 'rgba(251, 191, 36, 0.5)');
        dotGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = dotGlow;
        ctx.beginPath();
        ctx.arc(sweepX, clampedY, 20, 0, Math.PI * 2);
        ctx.fill();

        // Check if near a resonance
        let nearPeak: typeof RESONANCE_PEAKS[0] | null = null;
        for (const peak of RESONANCE_PEAKS) {
          const relDist = Math.abs(sweepEnergy - peak.mass) / (peak.width * 20 + peak.mass * 0.05);
          if (relDist < 1) {
            nearPeak = peak;
            break;
          }
        }

        // Info box
        const boxX = Math.min(sweepX + 12, WIDTH - 160);
        const boxY = Math.max(MARGIN.top + 10, clampedY - 50);

        ctx.fillStyle = 'rgba(10, 10, 30, 0.85)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
        ctx.lineWidth = 1;
        const boxW = 140;
        const boxH = nearPeak ? 62 : 42;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.font = '11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`E = ${sweepEnergy.toFixed(2)} GeV`, boxX + 8, boxY + 16);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '10px monospace';
        ctx.fillText(`\u03C3 = ${sigma.toFixed(1)}`, boxX + 8, boxY + 32);

        if (nearPeak) {
          ctx.fillStyle = '#c084fc';
          ctx.font = 'bold 11px monospace';
          ctx.fillText(`${nearPeak.particle} resonance!`, boxX + 8, boxY + 52);

          // Glow the peak
          const peakX = energyToX(nearPeak.mass);
          const peakGlow = ctx.createRadialGradient(peakX, clampedY, 0, peakX, clampedY, 40);
          peakGlow.addColorStop(0, 'rgba(192, 132, 252, 0.3)');
          peakGlow.addColorStop(1, 'rgba(192, 132, 252, 0)');
          ctx.fillStyle = peakGlow;
          ctx.beginPath();
          ctx.arc(peakX, clampedY, 40, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Axes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      // X axis
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, MARGIN.top + PLOT_H);
      ctx.lineTo(MARGIN.left + PLOT_W, MARGIN.top + PLOT_H);
      ctx.stroke();
      // Y axis
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, MARGIN.top);
      ctx.lineTo(MARGIN.left, MARGIN.top + PLOT_H);
      ctx.stroke();

      // X axis labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      const xTicks = [0.5, 1, 2, 5, 10, 20, 50, 100, 200];
      for (const E of xTicks) {
        const x = energyToX(E);
        if (x < MARGIN.left || x > MARGIN.left + PLOT_W) continue;
        ctx.fillText(E >= 1 ? E.toString() : E.toFixed(1), x, MARGIN.top + PLOT_H + 16);
        // Tick mark
        ctx.beginPath();
        ctx.moveTo(x, MARGIN.top + PLOT_H);
        ctx.lineTo(x, MARGIN.top + PLOT_H + 4);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.stroke();
      }

      // X axis title
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('\u221As (GeV)', MARGIN.left + PLOT_W / 2, MARGIN.top + PLOT_H + 38);

      // Y axis labels
      ctx.textAlign = 'right';
      ctx.font = '10px monospace';
      for (let logS = LOG_S_MIN; logS <= LOG_S_MAX; logS += 1) {
        const y = sigmaToY(Math.pow(10, logS));
        if (y < MARGIN.top || y > MARGIN.top + PLOT_H) continue;
        const val = Math.pow(10, logS);
        const label = logS >= 0 ? val.toString() : val.toFixed(Math.abs(logS));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText(label, MARGIN.left - 8, y + 4);
        // Tick
        ctx.beginPath();
        ctx.moveTo(MARGIN.left - 4, y);
        ctx.lineTo(MARGIN.left, y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.stroke();
      }

      // Y axis title
      ctx.save();
      ctx.translate(16, MARGIN.top + PLOT_H / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('\u03C3 (arb. units)', 0, 0);
      ctx.restore();

      // Title
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(192, 132, 252, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('e\u207Ae\u207B \u2192 hadrons Cross-Section', 16, 28);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Breit-Wigner resonances on QED continuum', 16, 46);

      // Formula at bottom
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      fillMathText(
        ctx,
        '\u03C3(E) = \u03C3_peak \u00B7 s\u0393\u00B2 / [(s \u2212 M\u00B2)\u00B2 + M\u00B2\u0393\u00B2]',
        WIDTH / 2,
        HEIGHT - 10,
      );

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [autoSweep, cursorEnergy]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="p-3 flex flex-wrap items-center gap-4 text-sm">
        <ToggleButton
          pressed={autoSweep}
          onPressedChange={() => { setAutoSweep(true); setCursorEnergy(null); }}
          tone="purple"
        >
          Auto Sweep
        </ToggleButton>
        <span className="text-gray-500 text-xs">
          Click and drag on the plot to explore energies manually
        </span>
      </div>
    </div>
  );
}
