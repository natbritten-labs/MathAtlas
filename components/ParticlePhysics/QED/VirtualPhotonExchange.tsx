'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { drawPropagator, drawVertex, drawWavyLine } from '@/lib/particle-physics/feynman';
import { ALPHA_EM } from '@/lib/particle-physics/constants';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * VirtualPhotonExchange -- Split-screen visualization of Moller scattering.
 * Left: Feynman diagram (e-e scattering via virtual photon exchange).
 * Right: Physical picture of two electrons deflecting via EM repulsion.
 * The photon exchange on the diagram side and the deflection on the physical
 * side are animated in sync. A slider controls the coupling strength.
 */

const WIDTH = 720;
const HEIGHT = 420;

const MID_X = WIDTH / 2;

// Feynman diagram coordinates (left half)
const DIAG_LEFT = 40;
const DIAG_RIGHT = MID_X - 40;
const DIAG_CX = (DIAG_LEFT + DIAG_RIGHT) / 2;
const DIAG_TOP = 80;
const DIAG_BOT = HEIGHT - 60;

// Physical picture coordinates (right half)
const PHYS_LEFT = MID_X + 40;
const PHYS_RIGHT = WIDTH - 40;
const PHYS_CX = (PHYS_LEFT + PHYS_RIGHT) / 2;
const PHYS_CY = HEIGHT / 2;

export function VirtualPhotonExchange() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [coupling, setCoupling] = useState(1.0); // multiplier on alpha

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.012;
      const t = (time % 4) / 4; // cycle 0..1 over 4 units of time

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(MID_X, 30);
      ctx.lineTo(MID_X, HEIGHT - 20);
      ctx.stroke();
      ctx.setLineDash([]);

      // Section titles
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Feynman Diagram', DIAG_CX, 14);
      ctx.fillText('Physical Picture', PHYS_CX, 14);

      // -------------------------------------------------------
      // LEFT: Feynman diagram of Moller scattering
      // -------------------------------------------------------
      const v1x = DIAG_CX;
      const v1y = DIAG_TOP + 40;
      const v2x = DIAG_CX;
      const v2y = DIAG_BOT - 40;

      // Incoming electrons
      drawPropagator(ctx, DIAG_LEFT, DIAG_TOP, v1x, v1y, 'fermion', '#60a5fa', 2);
      drawPropagator(ctx, DIAG_LEFT, DIAG_BOT, v2x, v2y, 'fermion', '#60a5fa', 2);

      // Outgoing electrons
      drawPropagator(ctx, v1x, v1y, DIAG_RIGHT, DIAG_TOP, 'fermion', '#60a5fa', 2);
      drawPropagator(ctx, v2x, v2y, DIAG_RIGHT, DIAG_BOT, 'fermion', '#60a5fa', 2);

      // Vertices
      drawVertex(ctx, v1x, v1y, 5, '#f43f5e');
      drawVertex(ctx, v2x, v2y, 5, '#f43f5e');

      // Virtual photon (animated wavy line that "travels" between vertices)
      const photonProgress = Math.min(1, t * 3); // photon appears in first third
      if (photonProgress > 0) {
        const photonEndY = v1y + (v2y - v1y) * photonProgress;
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        drawWavyLine(ctx, v1x, v1y, v1x, photonEndY);
        ctx.restore();
      }

      // Labels
      ctx.fillStyle = '#60a5fa';
      ctx.font = '12px serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('e\u207B', DIAG_LEFT - 6, DIAG_TOP);
      ctx.fillText('e\u207B', DIAG_LEFT - 6, DIAG_BOT);
      ctx.textAlign = 'left';
      ctx.fillText('e\u207B', DIAG_RIGHT + 6, DIAG_TOP);
      ctx.fillText('e\u207B', DIAG_RIGHT + 6, DIAG_BOT);

      // Photon label
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'italic 13px serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('\u03B3 (virtual)', v1x + 10, (v1y + v2y) / 2);

      // Off-shell indicator
      ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('q\u00B2 < 0 (space-like)', v1x + 10, (v1y + v2y) / 2 + 16);
      ctx.fillText('Off mass shell: E\u00B2 \u2260 p\u00B2c\u00B2', v1x + 10, (v1y + v2y) / 2 + 30);

      // -------------------------------------------------------
      // RIGHT: Physical picture -- two electrons deflecting
      // -------------------------------------------------------
      const alpha = ALPHA_EM * coupling;
      const deflectionAngle = Math.min(Math.PI / 3, alpha * 45); // visual scaling

      // Approach phase: t 0..0.4, deflect phase: t 0.4..0.7, depart: 0.7..1
      const approachRadius = 120;
      const minDist = 30 + (1 - coupling) * 40; // closer at weaker coupling

      let e1x: number, e1y: number, e2x: number, e2y: number;

      if (t < 0.4) {
        // Approaching
        const p = t / 0.4;
        e1x = PHYS_CX - approachRadius * (1 - p) - minDist / 2;
        e1y = PHYS_CY - approachRadius * (1 - p) * 0.3;
        e2x = PHYS_CX + approachRadius * (1 - p) + minDist / 2;
        e2y = PHYS_CY + approachRadius * (1 - p) * 0.3;
      } else if (t < 0.7) {
        // Deflecting (closest approach)
        const p = (t - 0.4) / 0.3;
        e1x = PHYS_CX - minDist / 2;
        e1y = PHYS_CY;
        e2x = PHYS_CX + minDist / 2;
        e2y = PHYS_CY;
        // Add deflection
        const deflect = p * deflectionAngle;
        e1x -= Math.sin(deflect) * 20 * p;
        e1y -= Math.cos(deflect) * 30 * p;
        e2x += Math.sin(deflect) * 20 * p;
        e2y += Math.cos(deflect) * 30 * p;
      } else {
        // Departing
        const p = (t - 0.7) / 0.3;
        const baseDeflect = deflectionAngle;
        e1x = PHYS_CX - minDist / 2 - Math.sin(baseDeflect) * 20 - p * approachRadius * Math.sin(baseDeflect);
        e1y = PHYS_CY - 30 - p * approachRadius * Math.cos(baseDeflect) * 0.5;
        e2x = PHYS_CX + minDist / 2 + Math.sin(baseDeflect) * 20 + p * approachRadius * Math.sin(baseDeflect);
        e2y = PHYS_CY + 30 + p * approachRadius * Math.cos(baseDeflect) * 0.5;
      }

      // Draw electric field lines between electrons (when close)
      const dist = Math.sqrt((e2x - e1x) ** 2 + (e2y - e1y) ** 2);
      if (dist < 200) {
        const fieldAlpha = Math.max(0, 1 - dist / 200) * 0.3;
        ctx.strokeStyle = `rgba(251, 191, 36, ${fieldAlpha})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        for (let i = -2; i <= 2; i++) {
          const offset = i * 8;
          ctx.beginPath();
          ctx.moveTo(e1x, e1y + offset);
          ctx.quadraticCurveTo((e1x + e2x) / 2, (e1y + e2y) / 2 + offset + i * 5, e2x, e2y + offset);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // Electrons as glowing circles
      for (const [ex, ey, label] of [[e1x, e1y, 'e\u207B'], [e2x, e2y, 'e\u207B']] as [number, number, string][]) {
        // Glow
        const glow = ctx.createRadialGradient(ex, ey, 0, ex, ey, 24);
        glow.addColorStop(0, 'rgba(96, 165, 250, 0.5)');
        glow.addColorStop(1, 'rgba(96, 165, 250, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ex, ey, 24, 0, Math.PI * 2);
        ctx.fill();

        // Core
        const core = ctx.createRadialGradient(ex - 3, ey - 3, 1, ex, ey, 10);
        core.addColorStop(0, '#93c5fd');
        core.addColorStop(1, '#1e40af');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(ex, ey, 10, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, ex, ey);
      }

      // Coupling strength display
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const effectiveAlpha = (ALPHA_EM * coupling).toFixed(5);
      ctx.fillText(`\u03B1 = ${effectiveAlpha}`, PHYS_LEFT, HEIGHT - 42);
      ctx.fillText(`Coupling: ${coupling.toFixed(2)}\u00D7`, PHYS_LEFT, HEIGHT - 26);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [coupling]);

  const handleSlider = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCoupling(parseFloat(e.target.value));
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
      />
      <div className="p-3 flex items-center gap-4 text-sm text-gray-400">
        <label className="flex items-center gap-2 whitespace-nowrap">
          Coupling Strength
          <RangeInput
            min={0.1}
            max={5}
            step={0.1}
            value={coupling}
            onChange={handleSlider}
            className="w-40"
          />
          <span className="text-xs font-mono w-12">{coupling.toFixed(1)}x</span>
        </label>
        <span className="text-xs text-gray-500 ml-auto">
          M&oslash;ller scattering: e&minus; e&minus; &rarr; e&minus; e&minus;
        </span>
      </div>
    </div>
  );
}
