'use client';

import React, { useRef, useEffect, useState } from 'react';
import { mexicanHatPotential, vacuumExpectationValue } from '@/lib/particle-physics/higgs';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * GoldstoneBosonDemo — Shows the two types of excitations on the Mexican hat potential:
 * - Radial mode (Higgs boson): oscillates toward/away from center — massive (rose)
 * - Angular mode (Goldstone boson): slides along the valley — massless (blue)
 *
 * Draws a 2D cross-section of V(r) and an overhead valley view with two animated particles.
 */
export function GoldstoneBosonDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [mu, setMu] = useState(1.0);
  const [lambda, setLambda] = useState(0.25);

  const WIDTH = 700;
  const HEIGHT = 480;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const vev = vacuumExpectationValue(mu, lambda);
    const vMin = mexicanHatPotential(vev, mu, lambda);

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // ---- LEFT: 2D Cross-section V(r) ----
      const leftW = WIDTH * 0.55;
      const plotLeft = 50;
      const plotRight = leftW - 30;
      const plotTop = 80;
      const plotBottom = HEIGHT - 90;
      const plotW = plotRight - plotLeft;
      const plotH = plotBottom - plotTop;

      // Axes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotLeft, plotTop);
      ctx.lineTo(plotLeft, plotBottom);
      ctx.lineTo(plotRight, plotBottom);
      ctx.stroke();

      // Labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('r = |\u03C6|', (plotLeft + plotRight) / 2, plotBottom + 18);
      ctx.save();
      ctx.translate(plotLeft - 18, (plotTop + plotBottom) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('V(r)', 0, 0);
      ctx.restore();
      ctx.textAlign = 'left';

      // r range: -RANGE to +RANGE (to show the hat cross section through center)
      const RANGE = 2.2;

      // Map r -> screen x (centered at plotLeft + plotW/2)
      const rToX = (r: number) => plotLeft + ((r + RANGE) / (2 * RANGE)) * plotW;
      // Map V -> screen y
      const vRange = Math.abs(vMin) * 2.5;
      const vToY = (v: number) => plotBottom - ((v - vMin * 1.3) / vRange) * plotH;

      // Draw potential curve
      ctx.lineWidth = 2;
      const potGrad = ctx.createLinearGradient(plotLeft, plotTop, plotLeft, plotBottom);
      potGrad.addColorStop(0, 'rgba(244, 63, 94, 0.8)');
      potGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.8)');
      potGrad.addColorStop(1, 'rgba(52, 211, 153, 0.8)');
      ctx.strokeStyle = potGrad;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const r = -RANGE + (2 * RANGE * i) / 200;
        const v = mexicanHatPotential(Math.abs(r), mu, lambda);
        const sx = rToX(r);
        const sy = vToY(v);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Fill under curve with subtle gradient
      ctx.lineTo(rToX(RANGE), plotBottom);
      ctx.lineTo(rToX(-RANGE), plotBottom);
      ctx.closePath();
      const fillGrad = ctx.createLinearGradient(plotLeft, plotTop, plotLeft, plotBottom);
      fillGrad.addColorStop(0, 'rgba(168, 85, 247, 0.05)');
      fillGrad.addColorStop(1, 'rgba(52, 211, 153, 0.08)');
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // VEV markers (vertical dashed lines at +/- vev)
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.lineWidth = 1;
      for (const sign of [-1, 1]) {
        const vx = rToX(sign * vev);
        ctx.beginPath();
        ctx.moveTo(vx, plotTop);
        ctx.lineTo(vx, plotBottom);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // VEV labels
      ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+v', rToX(vev), plotBottom + 12);
      ctx.fillText('-v', rToX(-vev), plotBottom + 12);
      ctx.textAlign = 'left';

      // Zero line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(plotLeft, vToY(0));
      ctx.lineTo(plotRight, vToY(0));
      ctx.stroke();

      // ---- RADIAL MODE (Higgs boson) ----
      // Oscillates in r around vev
      const radialFreq = 2 * mu; // Higgs mass: V''(v) = 4 mu^2, so m_H = 2 mu
      const radialAmp = 0.35;
      const radialR = vev + radialAmp * Math.sin(radialFreq * time * 2);
      const radialV = mexicanHatPotential(radialR, mu, lambda);
      const radialSx = rToX(radialR);
      const radialSy = vToY(radialV);

      // Draw oscillation arrow on the curve
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(rToX(vev - radialAmp), vToY(mexicanHatPotential(vev - radialAmp, mu, lambda)));
      ctx.lineTo(rToX(vev + radialAmp), vToY(mexicanHatPotential(vev + radialAmp, mu, lambda)));
      ctx.stroke();
      ctx.setLineDash([]);

      // Radial particle (rose)
      const rGlow = ctx.createRadialGradient(radialSx, radialSy, 0, radialSx, radialSy, 18);
      rGlow.addColorStop(0, 'rgba(244, 63, 94, 0.7)');
      rGlow.addColorStop(0.5, 'rgba(244, 63, 94, 0.2)');
      rGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = rGlow;
      ctx.beginPath();
      ctx.arc(radialSx, radialSy, 18, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(radialSx, radialSy, 7, 0, 2 * Math.PI);
      ctx.fill();

      // ---- ANGULAR MODE (Goldstone boson) ----
      // The angular mode on the 2D cross-section is "free motion along the valley"
      // Represented as a particle sitting at the VEV, moving laterally (at the minimum)
      // We'll show it as a blue ball that wobbles at the minimum with no restoring force
      const goldstoneAngle = time * 1.5;
      // On the 2D plot, the angular mode is at r = vev, V = vMin (always at minimum)
      // We'll show it sliding back and forth at the bottom of the valley (the flat direction)
      const goldstoneSx = rToX(-vev); // on the left VEV (opposite side, for visual separation)
      const goldstoneSy = vToY(vMin);

      // Blue glow for Goldstone
      const gGlow = ctx.createRadialGradient(goldstoneSx, goldstoneSy, 0, goldstoneSx, goldstoneSy, 18);
      gGlow.addColorStop(0, 'rgba(96, 165, 250, 0.7)');
      gGlow.addColorStop(0.5, 'rgba(96, 165, 250, 0.2)');
      gGlow.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = gGlow;
      ctx.beginPath();
      ctx.arc(goldstoneSx, goldstoneSy, 18, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(goldstoneSx, goldstoneSy, 7, 0, 2 * Math.PI);
      ctx.fill();

      // ---- RIGHT: Overhead view of the valley ----
      const rightCx = leftW + (WIDTH - leftW) / 2;
      const rightCy = (plotTop + plotBottom) / 2 + 10;
      const valleyR = 90;

      // Draw the potential valley as a circle
      // Outer ring (higher potential)
      for (let ring = 4; ring >= 0; ring--) {
        const rr = valleyR + ring * 12;
        const alpha = 0.03 + ring * 0.02;
        ctx.strokeStyle = `rgba(168, 85, 247, ${alpha})`;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(rightCx, rightCy, rr, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Inner region (higher potential — the "hat")
      const hatGrad = ctx.createRadialGradient(rightCx, rightCy, 0, rightCx, rightCy, valleyR * 0.5);
      hatGrad.addColorStop(0, 'rgba(244, 63, 94, 0.15)');
      hatGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = hatGrad;
      ctx.beginPath();
      ctx.arc(rightCx, rightCy, valleyR * 0.5, 0, 2 * Math.PI);
      ctx.fill();

      // Valley circle (the minimum ring)
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rightCx, rightCy, valleyR, 0, 2 * Math.PI);
      ctx.stroke();

      // Valley glow
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.15)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(rightCx, rightCy, valleyR, 0, 2 * Math.PI);
      ctx.stroke();

      // Center dot
      ctx.fillStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.beginPath();
      ctx.arc(rightCx, rightCy, 4, 0, 2 * Math.PI);
      ctx.fill();

      // ---- Radial mode on overhead view ----
      // Oscillates in/out from the center along a fixed angle
      const radFixedAngle = Math.PI * 0.3;
      const radOverR = valleyR + (radialR - vev) * (valleyR / vev) * 1.5;
      const radOX = rightCx + radOverR * Math.cos(radFixedAngle);
      const radOY = rightCy - radOverR * Math.sin(radFixedAngle);

      // Radial arrow
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      const rInner = valleyR - radialAmp * (valleyR / vev) * 1.5;
      const rOuter = valleyR + radialAmp * (valleyR / vev) * 1.5;
      ctx.moveTo(rightCx + rInner * Math.cos(radFixedAngle), rightCy - rInner * Math.sin(radFixedAngle));
      ctx.lineTo(rightCx + rOuter * Math.cos(radFixedAngle), rightCy - rOuter * Math.sin(radFixedAngle));
      ctx.stroke();
      ctx.setLineDash([]);

      // Radial particle on overhead
      const rOGlow = ctx.createRadialGradient(radOX, radOY, 0, radOX, radOY, 14);
      rOGlow.addColorStop(0, 'rgba(244, 63, 94, 0.7)');
      rOGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = rOGlow;
      ctx.beginPath();
      ctx.arc(radOX, radOY, 14, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(radOX, radOY, 6, 0, 2 * Math.PI);
      ctx.fill();

      // ---- Goldstone mode on overhead view ----
      // Moves freely along the valley circle (tangential)
      const goldOX = rightCx + valleyR * Math.cos(goldstoneAngle);
      const goldOY = rightCy - valleyR * Math.sin(goldstoneAngle);

      // Trail
      const trailSegs = 20;
      for (let i = 0; i < trailSegs; i++) {
        const tA = goldstoneAngle - (i / trailSegs) * 0.8;
        const tx = rightCx + valleyR * Math.cos(tA);
        const ty = rightCy - valleyR * Math.sin(tA);
        const alpha = (1 - i / trailSegs) * 0.4;
        ctx.fillStyle = `rgba(96, 165, 250, ${alpha})`;
        ctx.beginPath();
        ctx.arc(tx, ty, 3 * (1 - i / trailSegs), 0, 2 * Math.PI);
        ctx.fill();
      }

      // Goldstone particle on overhead
      const gOGlow = ctx.createRadialGradient(goldOX, goldOY, 0, goldOX, goldOY, 14);
      gOGlow.addColorStop(0, 'rgba(96, 165, 250, 0.7)');
      gOGlow.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = gOGlow;
      ctx.beginPath();
      ctx.arc(goldOX, goldOY, 14, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(goldOX, goldOY, 6, 0, 2 * Math.PI);
      ctx.fill();

      // ---- Labels ----
      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Goldstone vs Higgs Modes', 16, 28);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Two excitations of the broken symmetry vacuum', 16, 48);

      // Cross-section label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText('Cross-section: V(r)', plotLeft, plotTop - 8);

      // Overhead label
      ctx.fillText('Overhead view', leftW + 10, plotTop - 8);
      ctx.fillText('(looking down the V axis)', leftW + 10, plotTop + 6);

      // Legend boxes
      const legY = HEIGHT - 60;

      // Radial mode legend
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(30, legY, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('Radial mode (Higgs boson)', 44, legY + 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px sans-serif';
      fillMathText(ctx, `Massive: m_H = 2\u03BC = ${(2 * mu).toFixed(2)}`, 44, legY + 18);
      ctx.fillText('Costs energy to climb the potential walls', 44, legY + 32);

      // Goldstone mode legend
      const legX2 = WIDTH / 2 + 10;
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(legX2, legY, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('Angular mode (Goldstone boson)', legX2 + 14, legY + 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Massless: no energy cost along the valley', legX2 + 14, legY + 18);
      ctx.fillText('"Eaten" by gauge bosons to become their longitudinal mode', legX2 + 14, legY + 32);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [mu, lambda]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono">&mu;</span>
          <RangeInput
            min={0.5}
            max={2}
            step={0.05}
            value={mu}
            onChange={(e) => setMu(parseFloat(e.target.value))}
            className="w-28"
          />
          <span className="text-gray-400 w-10 font-mono text-xs">{mu.toFixed(2)}</span>
        </label>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono">&lambda;</span>
          <RangeInput
            min={0.1}
            max={1}
            step={0.05}
            value={lambda}
            onChange={(e) => setLambda(parseFloat(e.target.value))}
            className="w-28"
          />
          <span className="text-gray-400 w-10 font-mono text-xs">{lambda.toFixed(2)}</span>
        </label>
        <span className="text-gray-500 text-xs">
          Rose = massive Higgs mode. Blue = massless Goldstone mode.
        </span>
      </div>
    </div>
  );
}
