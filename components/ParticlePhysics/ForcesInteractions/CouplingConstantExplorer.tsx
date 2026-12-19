'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { generateCouplingData, alphaEM, alphaS, alphaWeak } from '@/lib/particle-physics/forces';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * CouplingConstantExplorer -- Running coupling constants vs energy scale.
 * Log-log plot showing alpha_s (strong), alpha_EM, and alpha_W (weak) as
 * functions of energy. A draggable vertical line shows coupling values at
 * the selected energy. Curves converge at GUT scale ~10^15 GeV.
 */
export function CouplingConstantExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [energyFrac, setEnergyFrac] = useState(0.3); // 0..1 maps to log range
  const draggingRef = useRef(false);

  const WIDTH = 700;
  const HEIGHT = 480;

  // Plot region
  const plotLeft = 80;
  const plotRight = WIDTH - 30;
  const plotTop = 65;
  const plotBottom = HEIGHT - 80;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  // Log axis ranges
  const minLogE = 0;   // 10^0 = 1 GeV
  const maxLogE = 17;  // 10^17 GeV
  const minLogA = -3;  // alpha = 10^-3
  const maxLogA = 0.3; // alpha ~ 2

  // Data
  const data = generateCouplingData(1, 1e17, 400);

  const logEtoX = (logE: number) => plotLeft + ((logE - minLogE) / (maxLogE - minLogE)) * plotW;
  const logAtoY = (logA: number) => plotBottom - ((logA - minLogA) / (maxLogA - minLogA)) * plotH;
  const xToLogE = (x: number) => minLogE + ((x - plotLeft) / plotW) * (maxLogE - minLogE);

  const currentLogE = minLogE + energyFrac * (maxLogE - minLogE);
  const currentE = Math.pow(10, currentLogE);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    const lineX = logEtoX(currentLogE);
    if (Math.abs(mx - lineX) < 20) {
      draggingRef.current = true;
      canvas.setPointerCapture(e.pointerId);
    }
  }, [currentLogE]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    const logE = xToLogE(mx);
    const frac = (logE - minLogE) / (maxLogE - minLogE);
    setEnergyFrac(Math.max(0, Math.min(1, frac)));
  }, []);

  const handlePointerUp = useCallback(() => {
    draggingRef.current = false;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background with subtle gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      bgGrad.addColorStop(0, '#0a0a1a');
      bgGrad.addColorStop(0.5, '#0c0c22');
      bgGrad.addColorStop(1, '#0a0a1a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Running Coupling Constants', 18, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText('Coupling strength vs energy scale (drag the vertical line)', 18, 48);

      // Plot background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.fillRect(plotLeft, plotTop, plotW, plotH);

      // Grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '9px monospace';

      // X-axis grid (energy)
      for (let le = 0; le <= 16; le += 2) {
        const x = logEtoX(le);
        ctx.beginPath();
        ctx.moveTo(x, plotTop);
        ctx.lineTo(x, plotBottom);
        ctx.stroke();
        ctx.textAlign = 'center';
        fillMathText(ctx, `10^${le}`, x, plotBottom + 14);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Energy (GeV)', (plotLeft + plotRight) / 2, plotBottom + 35);

      // Y-axis grid (coupling)
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '9px monospace';
      for (let la = -3; la <= 0; la += 0.5) {
        const y = logAtoY(la);
        if (y < plotTop || y > plotBottom) continue;
        ctx.beginPath();
        ctx.moveTo(plotLeft, y);
        ctx.lineTo(plotRight, y);
        ctx.stroke();
        if (la === Math.floor(la)) {
          fillMathText(ctx, `10^${la}`, plotLeft - 6, y + 3);
        }
      }
      // Y-axis label
      ctx.save();
      ctx.translate(16, (plotTop + plotBottom) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Coupling Strength (\u03B1)', 0, 0);
      ctx.restore();

      // Axes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotLeft, plotTop);
      ctx.lineTo(plotLeft, plotBottom);
      ctx.lineTo(plotRight, plotBottom);
      ctx.stroke();

      // GUT unification region highlight
      const gutLogE = 15;
      const gutX = logEtoX(gutLogE);
      const gutW = logEtoX(16.5) - gutX;
      const gutGrad = ctx.createLinearGradient(gutX, plotTop, gutX + gutW, plotTop);
      gutGrad.addColorStop(0, 'rgba(255, 215, 0, 0.0)');
      gutGrad.addColorStop(0.5, 'rgba(255, 215, 0, 0.06)');
      gutGrad.addColorStop(1, 'rgba(255, 215, 0, 0.0)');
      ctx.fillStyle = gutGrad;
      ctx.fillRect(gutX, plotTop, gutW, plotH);

      ctx.fillStyle = 'rgba(255, 215, 0, 0.4)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GUT Scale', gutX + gutW / 2, plotTop + 14);
      ctx.fillText('Unification?', gutX + gutW / 2, plotTop + 26);
      ctx.textAlign = 'left';

      // Draw coupling curves
      const curves: { key: 'strong' | 'em' | 'weak'; color: string; label: string }[] = [
        { key: 'strong', color: PARTICLE_COLORS.strong, label: '\u03B1_s (strong)' },
        { key: 'em', color: PARTICLE_COLORS.electromagnetic, label: '\u03B1_EM' },
        { key: 'weak', color: PARTICLE_COLORS.weak, label: '\u03B1_W (weak)' },
      ];

      for (const curve of curves) {
        const cr = parseInt(curve.color.slice(1, 3), 16);
        const cg = parseInt(curve.color.slice(3, 5), 16);
        const cb = parseInt(curve.color.slice(5, 7), 16);

        // Glow pass
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.15)`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        let started = false;
        for (const pt of data) {
          const val = curve.key === 'strong' ? pt.strong : curve.key === 'em' ? pt.em : pt.weak;
          if (val <= 0) continue;
          const logE = Math.log10(pt.energy);
          const logA = Math.log10(val);
          const x = logEtoX(logE);
          const y = logAtoY(logA);
          if (y < plotTop - 5 || y > plotBottom + 5) continue;
          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Main line
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.85)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        started = false;
        for (const pt of data) {
          const val = curve.key === 'strong' ? pt.strong : curve.key === 'em' ? pt.em : pt.weak;
          if (val <= 0) continue;
          const logE = Math.log10(pt.energy);
          const logA = Math.log10(val);
          const x = logEtoX(logE);
          const y = logAtoY(logA);
          if (y < plotTop - 5 || y > plotBottom + 5) continue;
          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Current energy vertical line
      const lineX = logEtoX(currentLogE);
      const pulse = 0.6 + 0.3 * Math.sin(time * 3);

      ctx.strokeStyle = `rgba(255, 255, 255, ${0.3 * pulse})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(lineX, plotTop);
      ctx.lineTo(lineX, plotBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Handle
      ctx.fillStyle = `rgba(255, 255, 255, ${0.7 * pulse})`;
      ctx.beginPath();
      ctx.moveTo(lineX - 6, plotTop - 2);
      ctx.lineTo(lineX + 6, plotTop - 2);
      ctx.lineTo(lineX, plotTop + 8);
      ctx.closePath();
      ctx.fill();

      // Current values readout
      const emVal = alphaEM(currentE);
      const sVal = alphaS(currentE);
      const wVal = alphaWeak(currentE);

      // Dots on curves
      const vals: { val: number; color: string; label: string }[] = [
        { val: sVal, color: PARTICLE_COLORS.strong, label: `\u03B1_s = ${sVal.toFixed(4)}` },
        { val: emVal, color: PARTICLE_COLORS.electromagnetic, label: `\u03B1_EM = ${emVal.toFixed(4)}` },
        { val: wVal, color: PARTICLE_COLORS.weak, label: `\u03B1_W = ${wVal.toFixed(4)}` },
      ];

      const readoutY = plotBottom + 44;
      ctx.font = '11px monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.textAlign = 'left';
      fillMathText(ctx, `E = ${currentE.toExponential(1)} GeV`, plotLeft, readoutY);

      for (let i = 0; i < vals.length; i++) {
        const v = vals[i];
        if (v.val > 0) {
          const logA = Math.log10(v.val);
          const dotY = logAtoY(logA);
          if (dotY >= plotTop && dotY <= plotBottom) {
            // Dot
            ctx.fillStyle = v.color;
            ctx.beginPath();
            ctx.arc(lineX, dotY, 5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Readout text
        ctx.fillStyle = v.color;
        fillMathText(ctx, v.label, plotLeft + 180 + i * 170, readoutY);
      }

      // Legend
      ctx.textAlign = 'left';
      for (let i = 0; i < curves.length; i++) {
        const c = curves[i];
        const lx = plotRight - 120;
        const ly = plotTop + 20 + i * 18;
        ctx.fillStyle = c.color;
        ctx.fillRect(lx, ly - 5, 12, 3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '10px sans-serif';
        fillMathText(ctx, c.label, lx + 16, ly);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [energyFrac]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-ew-resize touch-pan-y touch-pinch-zoom"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2 flex-1">
          <span>Energy</span>
          <RangeInput
            min={0}
            max={1}
            step={0.002}
            value={energyFrac}
            onChange={(e) => setEnergyFrac(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="text-gray-400 font-mono text-xs w-24">
            {Math.pow(10, minLogE + energyFrac * (maxLogE - minLogE)).toExponential(1)} GeV
          </span>
        </label>
      </div>
    </div>
  );
}
