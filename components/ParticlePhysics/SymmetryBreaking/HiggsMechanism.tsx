'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * HiggsMechanism — Before/after mass acquisition visualization.
 * Left panel: "Before EWSB" — W, Z, photon bounce around massless at speed of light.
 * Right panel: "After EWSB" — particles slog through the Higgs field, slower proportional to mass.
 * A VEV slider transitions smoothly between the two states.
 * Fermion masses shown proportional to Yukawa coupling.
 */

interface SimParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  name: string;
  symbol: string;
  massGeV: number;       // mass at full EWSB (v=246)
  color: string;
  radius: number;
  yukawa: number;        // Yukawa coupling (for fermions) or gauge coupling scale
}

export function HiggsMechanism() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [vev, setVev] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 460;
  const HALF = WIDTH / 2;
  const PANEL_PAD = 16;
  const PANEL_TOP = 50;
  const PANEL_BOTTOM = HEIGHT - 50;
  const PANEL_HEIGHT = PANEL_BOTTOM - PANEL_TOP;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Create particles for left (before) and right (after) panels
    // These represent the SAME particles, but displayed in two contexts
    const makeParticles = (xMin: number, xMax: number): SimParticle[] => {
      const w = xMax - xMin;
      const makeP = (name: string, symbol: string, mass: number, color: string, yukawa: number): SimParticle => ({
        x: xMin + Math.random() * w,
        y: PANEL_TOP + Math.random() * PANEL_HEIGHT,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        name,
        symbol,
        massGeV: mass,
        color,
        radius: 8,
        yukawa,
      });

      return [
        makeP('W boson', 'W^{\u00B1}', 80.4, '#a855f7', 0),
        makeP('Z boson', 'Z\u2070', 91.2, '#8b5cf6', 0),
        makeP('Photon', '\u03B3', 0, '#fbbf24', 0),
        makeP('Electron', 'e\u207B', 0.000511, '#3b82f6', 2.94e-6),
        makeP('Top quark', 't', 172.8, '#f43f5e', 0.994),
        makeP('Muon', '\u03BC\u207B', 0.1057, '#60a5fa', 6.08e-4),
      ];
    };

    const leftParticles = makeParticles(PANEL_PAD, HALF - PANEL_PAD);
    const rightParticles = makeParticles(HALF + PANEL_PAD, WIDTH - PANEL_PAD);

    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const vFrac = vev / 246; // 0 to 1

      // ---- Draw panels ----
      // Left panel: Before EWSB
      ctx.fillStyle = 'rgba(30, 30, 50, 0.6)';
      ctx.fillRect(PANEL_PAD, PANEL_TOP, HALF - 2 * PANEL_PAD, PANEL_HEIGHT);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.strokeRect(PANEL_PAD, PANEL_TOP, HALF - 2 * PANEL_PAD, PANEL_HEIGHT);

      // Right panel: After EWSB — Higgs field background
      // The Higgs field intensity scales with VEV
      const fieldGrad = ctx.createLinearGradient(HALF + PANEL_PAD, PANEL_TOP, WIDTH - PANEL_PAD, PANEL_BOTTOM);
      fieldGrad.addColorStop(0, `rgba(16, 185, 129, ${0.03 + vFrac * 0.12})`);
      fieldGrad.addColorStop(0.5, `rgba(52, 211, 153, ${0.02 + vFrac * 0.08})`);
      fieldGrad.addColorStop(1, `rgba(16, 185, 129, ${0.03 + vFrac * 0.12})`);
      ctx.fillStyle = fieldGrad;
      ctx.fillRect(HALF + PANEL_PAD, PANEL_TOP, HALF - 2 * PANEL_PAD, PANEL_HEIGHT);
      ctx.strokeStyle = `rgba(52, 211, 153, ${0.15 + vFrac * 0.3})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(HALF + PANEL_PAD, PANEL_TOP, HALF - 2 * PANEL_PAD, PANEL_HEIGHT);

      // Higgs field "dots" pattern (vacuum condensate)
      if (vFrac > 0.01) {
        ctx.fillStyle = `rgba(52, 211, 153, ${vFrac * 0.15})`;
        const dotSpacing = 28;
        for (let dx = HALF + PANEL_PAD + 14; dx < WIDTH - PANEL_PAD; dx += dotSpacing) {
          for (let dy = PANEL_TOP + 14; dy < PANEL_BOTTOM; dy += dotSpacing) {
            const wobble = Math.sin(time * 1.5 + dx * 0.05 + dy * 0.07) * 2;
            ctx.beginPath();
            ctx.arc(dx + wobble, dy + wobble * 0.7, 1.5, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      }

      // ---- Update and draw particles ----
      const updateParticles = (
        particles: SimParticle[],
        xMin: number,
        xMax: number,
        isBefore: boolean,
      ) => {
        for (const p of particles) {
          // Speed: before EWSB all travel at "c" (fast); after, heavy ones slow down
          let speedScale: number;
          if (isBefore) {
            speedScale = 3.0; // all fast (massless)
          } else {
            // After EWSB: speed inversely proportional to mass (heavy = slow)
            const effectiveMass = p.massGeV * vFrac;
            if (effectiveMass < 0.001) {
              speedScale = 3.0; // still massless (photon)
            } else {
              speedScale = Math.max(0.15, 3.0 / (1 + effectiveMass * 0.06));
            }
          }

          // Normalize velocity then scale
          const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
          if (speed > 0.01) {
            p.vx = (p.vx / speed) * speedScale;
            p.vy = (p.vy / speed) * speedScale;
          }

          p.x += p.vx;
          p.y += p.vy;

          // Bounce off walls
          if (p.x - p.radius < xMin) { p.x = xMin + p.radius; p.vx = Math.abs(p.vx); }
          if (p.x + p.radius > xMax) { p.x = xMax - p.radius; p.vx = -Math.abs(p.vx); }
          if (p.y - p.radius < PANEL_TOP) { p.y = PANEL_TOP + p.radius; p.vy = Math.abs(p.vy); }
          if (p.y + p.radius > PANEL_BOTTOM) { p.y = PANEL_BOTTOM - p.radius; p.vy = -Math.abs(p.vy); }

          // Draw particle glow
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 2.5);
          glow.addColorStop(0, p.color.replace(')', ', 0.3)').replace('rgb', 'rgba'));
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.5, 0, 2 * Math.PI);
          ctx.fill();

          // Draw particle body
          // Size scales with effective mass in "after" panel
          let displayRadius = p.radius;
          if (!isBefore && vFrac > 0.01) {
            const effectiveMass = p.massGeV * vFrac;
            displayRadius = Math.max(5, Math.min(14, 5 + Math.log(1 + effectiveMass) * 2));
          }

          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, displayRadius, 0, 2 * Math.PI);
          ctx.fill();

          // Symbol label
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          fillMathText(ctx, p.symbol, p.x, p.y - displayRadius - 5);

          // Mass label (only in "after" panel)
          if (!isBefore && vFrac > 0.1) {
            const effectiveMass = p.massGeV * vFrac;
            let massLabel: string;
            if (effectiveMass < 0.001) {
              massLabel = 'massless';
            } else if (effectiveMass < 1) {
              massLabel = `${(effectiveMass * 1000).toFixed(1)} MeV`;
            } else {
              massLabel = `${effectiveMass.toFixed(1)} GeV`;
            }
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.font = '9px monospace';
            ctx.fillText(massLabel, p.x, p.y + displayRadius + 12);
          }

          // "massless" label in before panel
          if (isBefore) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.font = '9px monospace';
            ctx.fillText('massless', p.x, p.y + p.radius + 12);
          }

          ctx.textAlign = 'left';
        }
      };

      updateParticles(leftParticles, PANEL_PAD, HALF - PANEL_PAD, true);
      updateParticles(rightParticles, HALF + PANEL_PAD, WIDTH - PANEL_PAD, false);

      // ---- Panel titles ----
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Higgs Mechanism: Mass Acquisition', 16, 28);

      // Left title
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Before EWSB', HALF / 2, PANEL_TOP - 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText('v = 0  \u2014  all particles massless', HALF / 2, PANEL_TOP - 22 + 28);

      // Right title
      ctx.fillStyle = `rgba(52, 211, 153, ${0.5 + vFrac * 0.5})`;
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('After EWSB', HALF + HALF / 2, PANEL_TOP - 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText(`v = ${vev.toFixed(0)} GeV  \u2014  Higgs field on`, HALF + HALF / 2, PANEL_TOP - 22 + 28);
      ctx.textAlign = 'left';

      // ---- Central divider ----
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(HALF, PANEL_TOP);
      ctx.lineTo(HALF, PANEL_BOTTOM);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrow from left to right
      const arrowY = PANEL_BOTTOM + 22;
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(HALF / 2 + 60, arrowY);
      ctx.lineTo(HALF + HALF / 2 - 60, arrowY);
      ctx.stroke();
      // Arrowhead
      ctx.fillStyle = 'rgba(52, 211, 153, 0.6)';
      ctx.beginPath();
      ctx.moveTo(HALF + HALF / 2 - 60, arrowY);
      ctx.lineTo(HALF + HALF / 2 - 70, arrowY - 5);
      ctx.lineTo(HALF + HALF / 2 - 70, arrowY + 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Higgs field turns on', HALF, arrowY + 4);
      ctx.textAlign = 'left';

      // ---- Fermion Yukawa legend (bottom-right) ----
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Mass = Yukawa \u00D7 v/\u221A2', WIDTH - 170, HEIGHT - 10);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [vev]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span>VEV (v)</span>
          <RangeInput
            min={0}
            max={246}
            step={1}
            value={vev}
            onChange={(e) => setVev(parseFloat(e.target.value))}
            className="w-48"
          />
          <span className="text-gray-400 w-20 font-mono text-xs">{vev.toFixed(0)} GeV</span>
        </label>
        <span className="text-gray-500 text-xs">
          Slide to give particles mass. Photon stays massless.
        </span>
      </div>
    </div>
  );
}
