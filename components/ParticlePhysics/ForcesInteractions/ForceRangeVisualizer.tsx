'use client';

import React, { useRef, useEffect, useState } from 'react';
import { coulombPotential, yukawaPotential } from '@/lib/particle-physics/forces';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * ForceRangeVisualizer -- Potential wells for different forces.
 * Shows V(r) for Coulomb (1/r, infinite range), Yukawa (e^{-mr}/r, short range),
 * and the QCD linear confinement potential V(r) = sigma*r - alpha/r.
 * Animated test particle rolls in each well. Slider controls boson mass
 * to illustrate how range depends on mediator mass.
 */
export function ForceRangeVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [bosonMass, setBosonMass] = useState(1.0); // dimensionless mass parameter

  const WIDTH = 700;
  const HEIGHT = 520;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Three panels: EM, Weak, Strong
    const panels = [
      {
        label: 'Electromagnetic (Coulomb)',
        sublabel: 'V(r) = -\u03B1/r   (infinite range, m_\u03B3 = 0)',
        color: PARTICLE_COLORS.electromagnetic,
        potential: (r: number) => coulombPotential(r, 1 / 137),
        yMin: -0.04,
        yMax: 0.005,
        particleOscillation: 'orbit',
      },
      {
        label: 'Weak (Yukawa)',
        sublabel: `V(r) = -\u03B1 e^{-mr}/r   (short range, m_W ~ ${bosonMass.toFixed(1)})`,
        color: PARTICLE_COLORS.weak,
        potential: (r: number) => yukawaPotential(r, bosonMass, 0.03),
        yMin: -0.08,
        yMax: 0.01,
        particleOscillation: 'decay',
      },
      {
        label: 'Strong (Confinement)',
        sublabel: 'V(r) = \u03C3r - \u03B1_s/r   (linear + Coulomb)',
        color: PARTICLE_COLORS.strong,
        potential: (r: number) => {
          if (r <= 0) return -Infinity;
          const sigma = 0.018; // string tension (dimensionless for display)
          const alphaStrong = 0.3;
          return sigma * r - alphaStrong / r;
        },
        yMin: -0.5,
        yMax: 0.3,
        particleOscillation: 'confined',
      },
    ];

    const panelH = (HEIGHT - 80) / 3;
    const panelLeft = 60;
    const panelRight = WIDTH - 30;
    const panelW = panelRight - panelLeft;

    const hexToRGB = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return { r, g, b };
    };

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Force Range & Potential Wells', 18, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText('How mediator mass determines force range', 18, 48);

      for (let p = 0; p < panels.length; p++) {
        const panel = panels[p];
        const { r: cr, g: cg, b: cb } = hexToRGB(panel.color);
        const topY = 60 + p * panelH;
        const bottomY = topY + panelH - 15;
        const pH = bottomY - topY;

        // Panel background
        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.02)`;
        ctx.fillRect(panelLeft, topY, panelW, pH);
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.15)`;
        ctx.lineWidth = 1;
        ctx.strokeRect(panelLeft, topY, panelW, pH);

        // Panel label
        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.9)`;
        ctx.font = 'bold 12px sans-serif';
        fillMathText(ctx, panel.label, panelLeft + 8, topY + 16);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '10px monospace';
        fillMathText(ctx, panel.sublabel, panelLeft + 8, topY + 30);

        // Plot region within panel
        const plotTop = topY + 36;
        const plotBot = bottomY - 4;
        const plotH = plotBot - plotTop;

        // V(r) = 0 line
        const zeroY = plotTop + (panel.yMax / (panel.yMax - panel.yMin)) * plotH;
        if (zeroY > plotTop && zeroY < plotBot) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(panelLeft, zeroY);
          ctx.lineTo(panelRight, zeroY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
          ctx.font = '8px monospace';
          ctx.fillText('V=0', panelLeft + 2, zeroY - 3);
        }

        // r-axis label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.font = '9px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('r \u2192', panelRight - 2, plotBot + 10);
        ctx.textAlign = 'left';

        // Draw potential curve
        const rMin = 0.3;
        const rMax = 40;
        const steps = 300;

        // First pass: glow
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.12)`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < steps; i++) {
          const frac = i / (steps - 1);
          const r = rMin + frac * (rMax - rMin);
          const v = panel.potential(r);
          if (!isFinite(v)) continue;

          const x = panelLeft + frac * panelW;
          const yFrac = (panel.yMax - v) / (panel.yMax - panel.yMin);
          const y = plotTop + yFrac * plotH;

          if (y < plotTop - 10 || y > plotBot + 10) { started = false; continue; }
          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Second pass: main line
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.85)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        started = false;
        for (let i = 0; i < steps; i++) {
          const frac = i / (steps - 1);
          const r = rMin + frac * (rMax - rMin);
          const v = panel.potential(r);
          if (!isFinite(v)) continue;

          const x = panelLeft + frac * panelW;
          const yFrac = (panel.yMax - v) / (panel.yMax - panel.yMin);
          const y = plotTop + yFrac * plotH;

          if (y < plotTop - 10 || y > plotBot + 10) { started = false; continue; }
          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Fill below curve (potential well)
        ctx.beginPath();
        started = false;
        let lastX = panelLeft;
        for (let i = 0; i < steps; i++) {
          const frac = i / (steps - 1);
          const r = rMin + frac * (rMax - rMin);
          const v = panel.potential(r);
          if (!isFinite(v)) continue;

          const x = panelLeft + frac * panelW;
          const yFrac = (panel.yMax - v) / (panel.yMax - panel.yMin);
          const y = Math.max(plotTop, Math.min(plotBot, plotTop + yFrac * plotH));

          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
          lastX = x;
        }
        if (started && zeroY > plotTop && zeroY < plotBot) {
          ctx.lineTo(lastX, zeroY);
          ctx.lineTo(panelLeft, zeroY);
          ctx.closePath();
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.05)`;
          ctx.fill();
        }

        // Animated test particle in the well
        let particleR: number;
        let particleV: number;

        if (panel.particleOscillation === 'orbit') {
          // Particle oscillates at a certain radius
          particleR = 6 + 8 * Math.abs(Math.sin(time * 0.8));
          particleV = panel.potential(particleR);
        } else if (panel.particleOscillation === 'decay') {
          // Particle escapes outward (Yukawa: short range)
          const cycle = (time * 0.5) % 3;
          particleR = rMin + cycle * 6;
          particleV = panel.potential(particleR);
        } else {
          // Confined: bounces in potential well
          particleR = 2 + 12 * Math.abs(Math.sin(time * 0.6));
          particleV = panel.potential(particleR);
        }

        if (isFinite(particleV)) {
          const pFrac = (particleR - rMin) / (rMax - rMin);
          const px = panelLeft + pFrac * panelW;
          const pyFrac = (panel.yMax - particleV) / (panel.yMax - panel.yMin);
          const py = plotTop + pyFrac * plotH;

          if (py >= plotTop && py <= plotBot && px >= panelLeft && px <= panelRight) {
            // Particle glow
            const glow = ctx.createRadialGradient(px, py, 0, px, py, 14);
            glow.addColorStop(0, `rgba(255, 255, 255, 0.5)`);
            glow.addColorStop(0.4, `rgba(${cr}, ${cg}, ${cb}, 0.3)`);
            glow.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(px, py, 14, 0, 2 * Math.PI);
            ctx.fill();

            // Particle dot
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.8)`;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        // Range indicator for Yukawa
        if (p === 1 && bosonMass > 0) {
          const rangeR = 1 / bosonMass; // characteristic range = 1/m
          const rangeFrac = (rangeR - rMin) / (rMax - rMin);
          if (rangeFrac > 0 && rangeFrac < 1) {
            const rangeX = panelLeft + rangeFrac * panelW;
            ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.4)`;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(rangeX, plotTop);
            ctx.lineTo(rangeX, plotBot);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.6)`;
            ctx.font = '9px monospace';
            ctx.fillText(`range ~ 1/m`, rangeX + 4, plotTop + 10);
          }
        }
      }

      // Mass label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '10px monospace';
      fillMathText(ctx, `Boson mass parameter: m = ${bosonMass.toFixed(2)}  |  Range ~ 1/m = ${(1 / bosonMass).toFixed(2)}`,
        panelLeft,
        HEIGHT - 10,
      );

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [bosonMass]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2 flex-1">
          <span>Boson mass (weak force mediator)</span>
          <RangeInput
            min={0.1}
            max={8}
            step={0.05}
            value={bosonMass}
            onChange={(e) => setBosonMass(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="text-gray-400 font-mono text-xs w-20">m = {bosonMass.toFixed(2)}</span>
        </label>
        <span className="text-gray-500 text-xs">Higher mass = shorter range</span>
      </div>
    </div>
  );
}
