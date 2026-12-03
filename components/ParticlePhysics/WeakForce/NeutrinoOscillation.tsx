'use client';

import React, { useRef, useEffect, useState } from 'react';
import {
  neutrinoOscillationProbability,
  NEUTRINO_MIXING,
} from '@/lib/particle-physics/ckm';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 520;

// Neutrino flavor colors
const NU_E_COLOR = '#3b82f6';   // blue
const NU_MU_COLOR = '#f43f5e';  // rose
const NU_TAU_COLOR = '#22c55e'; // green

/**
 * NeutrinoOscillation -- Animated neutrino flavor oscillation probability
 * waves. Plots P(nu_e -> nu_e), P(nu_e -> nu_mu), and P(nu_e -> nu_tau)
 * as a function of baseline distance L. A travelling neutrino dot changes
 * color based on oscillation probabilities. Includes sliders for energy
 * and mixing angle theta_12.
 */
export function NeutrinoOscillation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [energy, setEnergy] = useState(1.0);        // GeV
  const [theta12, setTheta12] = useState(NEUTRINO_MIXING.theta12);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Plot area
    const plotLeft = 70;
    const plotRight = WIDTH - 30;
    const plotTop = 90;
    const plotBottom = 380;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    // L range in km
    const Lmax = 1000;

    // Mixing parameters
    const theta13 = NEUTRINO_MIXING.theta13;
    const theta23 = NEUTRINO_MIXING.theta23;
    const dM21sq = NEUTRINO_MIXING.deltaM21sq;
    const dM32sq = NEUTRINO_MIXING.deltaM32sq;
    const dM31sq = dM21sq + dM32sq;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle glow
      const bgGlow = ctx.createRadialGradient(WIDTH / 2, 250, 0, WIDTH / 2, 250, 400);
      bgGlow.addColorStop(0, 'rgba(59, 130, 246, 0.03)');
      bgGlow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(59, 130, 246, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Neutrino Flavor Oscillations', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      fillMathText(ctx, 'P(\u03BD\u2091 \u2192 \u03BD\u2091), P(\u03BD\u2091 \u2192 \u03BD_\u03BC), P(\u03BD\u2091 \u2192 \u03BD_\u03C4) as a function of distance L', 16, 48);

      // --- Compute probabilities using full 3-flavor approximation ---
      // Using the PMNS matrix parametrization:
      // P(nu_e -> nu_e) = 1 - P(nu_e -> nu_mu) - P(nu_e -> nu_tau)
      // We compute the two transition probabilities using:
      // P(e->mu) ~ sin^2(theta23) * sin^2(2*theta13) * sin^2(1.27*dM31*L/E)
      //          + cos^2(theta23) * sin^2(2*theta12) * sin^2(1.27*dM21*L/E)
      // P(e->tau) ~ cos^2(theta23) * sin^2(2*theta13) * sin^2(1.27*dM31*L/E)
      //           + sin^2(theta23) * sin^2(2*theta12) * sin^2(1.27*dM21*L/E) [approx]
      // We'll use the exact function for the dominant terms.

      const nPoints = 600;
      const probEE: number[] = [];
      const probEMu: number[] = [];
      const probETau: number[] = [];

      for (let i = 0; i <= nPoints; i++) {
        const L = (i / nPoints) * Lmax;

        // P(nu_e -> nu_mu) approximation (3-flavor)
        const s23sq = Math.sin(theta23) * Math.sin(theta23);
        const c23sq = Math.cos(theta23) * Math.cos(theta23);

        // Atmospheric term (theta13-driven)
        const pAtm13 = neutrinoOscillationProbability(theta13, dM31sq, L, energy);
        // Solar term (theta12-driven)
        const pSol12 = neutrinoOscillationProbability(theta12, dM21sq, L, energy);

        const pEMu = s23sq * pAtm13 + c23sq * pSol12;
        const pETau = c23sq * pAtm13 + s23sq * pSol12;

        // Ensure sum <= 1
        const pTotal = pEMu + pETau;
        const pEE = Math.max(0, 1 - pTotal);

        probEE.push(pEE);
        probEMu.push(pEMu);
        probETau.push(pETau);
      }

      // --- Draw plot axes ---
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotLeft, plotTop);
      ctx.lineTo(plotLeft, plotBottom);
      ctx.lineTo(plotRight, plotBottom);
      ctx.stroke();

      // Y axis labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      for (let p = 0; p <= 1.0; p += 0.2) {
        const y = plotBottom - p * plotH;
        ctx.fillText(p.toFixed(1), plotLeft - 8, y + 4);
        // Grid line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.beginPath();
        ctx.moveTo(plotLeft, y);
        ctx.lineTo(plotRight, y);
        ctx.stroke();
      }

      // X axis labels (distance)
      ctx.textAlign = 'center';
      for (let l = 0; l <= Lmax; l += 200) {
        const x = plotLeft + (l / Lmax) * plotW;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fillText(`${l}`, x, plotBottom + 16);
        if (l > 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.beginPath();
          ctx.moveTo(x, plotTop);
          ctx.lineTo(x, plotBottom);
          ctx.stroke();
        }
      }

      // Axis titles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Baseline L (km)', (plotLeft + plotRight) / 2, plotBottom + 34);

      ctx.save();
      ctx.translate(18, (plotTop + plotBottom) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('Probability', 0, 0);
      ctx.restore();

      // --- Draw probability curves ---
      // Fill under curves for a beautiful look
      const drawCurve = (data: number[], color: string, fillAlpha: number) => {
        // Fill
        ctx.fillStyle = color.slice(0, 7) + Math.round(fillAlpha * 255).toString(16).padStart(2, '0');
        ctx.beginPath();
        ctx.moveTo(plotLeft, plotBottom);
        for (let i = 0; i <= nPoints; i++) {
          const x = plotLeft + (i / nPoints) * plotW;
          const y = plotBottom - data[i] * plotH;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(plotRight, plotBottom);
        ctx.closePath();
        ctx.fill();

        // Stroke
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= nPoints; i++) {
          const x = plotLeft + (i / nPoints) * plotW;
          const y = plotBottom - data[i] * plotH;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      drawCurve(probETau, NU_TAU_COLOR, 0.06);
      drawCurve(probEMu, NU_MU_COLOR, 0.08);
      drawCurve(probEE, NU_E_COLOR, 0.1);

      // --- Animated neutrino dot ---
      const dotSpeed = 0.06; // fraction of Lmax per second
      const dotLFrac = ((time * dotSpeed) % 1.0);
      const dotIndex = Math.floor(dotLFrac * nPoints);
      const dotX = plotLeft + dotLFrac * plotW;

      const pE = probEE[dotIndex] || 0;
      const pMu = probEMu[dotIndex] || 0;
      const pTau = probETau[dotIndex] || 0;

      // Blend color based on probabilities
      const blendR = Math.round(pE * 59 + pMu * 244 + pTau * 34);
      const blendG = Math.round(pE * 130 + pMu * 63 + pTau * 197);
      const blendB = Math.round(pE * 246 + pMu * 94 + pTau * 94);
      const dotColor = `rgb(${blendR}, ${blendG}, ${blendB})`;

      // Draw on each curve
      const dotYEE = plotBottom - pE * plotH;

      // Vertical line at dot position
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(dotX, plotTop);
      ctx.lineTo(dotX, plotBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Main dot (follows survival probability curve)
      const dotGlow = ctx.createRadialGradient(dotX, dotYEE, 0, dotX, dotYEE, 20);
      dotGlow.addColorStop(0, dotColor.replace('rgb', 'rgba').replace(')', ', 0.8)'));
      dotGlow.addColorStop(1, dotColor.replace('rgb', 'rgba').replace(')', ', 0)'));
      ctx.fillStyle = dotGlow;
      ctx.beginPath();
      ctx.arc(dotX, dotYEE, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(dotX, dotYEE, 5, 0, Math.PI * 2);
      ctx.fill();

      // Smaller dots on mu and tau curves
      const dotYMu = plotBottom - pMu * plotH;
      const dotYTau = plotBottom - pTau * plotH;

      ctx.fillStyle = NU_MU_COLOR;
      ctx.beginPath();
      ctx.arc(dotX, dotYMu, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = NU_TAU_COLOR;
      ctx.beginPath();
      ctx.arc(dotX, dotYTau, 3, 0, Math.PI * 2);
      ctx.fill();

      // --- Legend ---
      const legX = plotRight - 200;
      const legY = plotTop + 10;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.roundRect(legX - 8, legY - 8, 200, 80, 6);
      ctx.fill();

      const legendItems = [
        { label: 'P(\u03BD\u2091 \u2192 \u03BD\u2091) survival', color: NU_E_COLOR },
        { label: 'P(\u03BD\u2091 \u2192 \u03BD_\u03BC) appearance', color: NU_MU_COLOR },
        { label: 'P(\u03BD\u2091 \u2192 \u03BD_\u03C4) appearance', color: NU_TAU_COLOR },
      ];

      legendItems.forEach((item, i) => {
        const ly = legY + 8 + i * 22;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(legX + 6, ly, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = item.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(legX - 2, ly);
        ctx.lineTo(legX + 14, ly);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        fillMathText(ctx, item.label, legX + 22, ly + 4);
      });

      // --- Probability readout at dot position ---
      const readX = 16;
      const readY = 400;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.roundRect(readX, readY, WIDTH - 32, 104, 6);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`L = ${(dotLFrac * Lmax).toFixed(0)} km    E = ${energy.toFixed(1)} GeV`, readX + 14, readY + 22);

      // Probability bars
      const barLeft = readX + 14;
      const barW = 200;
      const barH = 14;

      const drawProbBar = (y: number, prob: number, color: string, label: string) => {
        // Background
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.beginPath();
        ctx.roundRect(barLeft + 100, y, barW, barH, 3);
        ctx.fill();

        // Fill
        ctx.fillStyle = color + '99';
        ctx.beginPath();
        ctx.roundRect(barLeft + 100, y, barW * prob, barH, 3);
        ctx.fill();

        // Label
        ctx.fillStyle = color;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        fillMathText(ctx, label, barLeft, y + 11);

        // Value
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${(prob * 100).toFixed(1)}%`, barLeft + 100 + barW + 10, y + 11);
      };

      drawProbBar(readY + 36, pE, NU_E_COLOR, 'P(\u03BD\u2091 \u2192 \u03BD\u2091)');
      drawProbBar(readY + 56, pMu, NU_MU_COLOR, 'P(\u03BD\u2091 \u2192 \u03BD_\u03BC)');
      drawProbBar(readY + 76, pTau, NU_TAU_COLOR, 'P(\u03BD\u2091 \u2192 \u03BD_\u03C4)');

      // Sum check
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`\u2211P = ${(pE + pMu + pTau).toFixed(4)}`, WIDTH - 46, readY + 94);

      // Parameters display
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '10px monospace';
      ctx.fillText(`\u03B8\u2081\u2082 = ${(theta12 * 180 / Math.PI).toFixed(1)}\u00B0`, 480, readY + 44);
      ctx.fillText(`\u03B8\u2082\u2083 = ${(theta23 * 180 / Math.PI).toFixed(1)}\u00B0`, 480, readY + 58);
      ctx.fillText(`\u03B8\u2081\u2083 = ${(theta13 * 180 / Math.PI).toFixed(1)}\u00B0`, 480, readY + 72);
      ctx.fillText(`\u0394m\u00B2\u2082\u2081 = ${dM21sq.toExponential(2)} eV\u00B2`, 560, readY + 44);
      ctx.fillText(`\u0394m\u00B2\u2083\u2082 = ${dM32sq.toExponential(2)} eV\u00B2`, 560, readY + 58);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [energy, theta12]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex flex-wrap items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono text-xs">E (GeV)</span>
          <RangeInput
            min={0.1}
            max={10}
            step={0.1}
            value={energy}
            onChange={(e) => setEnergy(parseFloat(e.target.value))}
            className="w-28"
          />
          <span className="text-gray-400 w-12 font-mono text-xs">{energy.toFixed(1)}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono text-xs">&theta;&#8321;&#8322;</span>
          <RangeInput
            min={0.1}
            max={1.4}
            step={0.01}
            value={theta12}
            onChange={(e) => setTheta12(parseFloat(e.target.value))}
            className="w-28"
          />
          <span className="text-gray-400 w-12 font-mono text-xs">
            {(theta12 * 180 / Math.PI).toFixed(1)}&deg;
          </span>
        </label>
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">
          Neutrino changes flavor as it travels -- quantum interference!
        </span>
      </div>
    </div>
  );
}
