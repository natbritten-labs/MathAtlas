'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { alphaS } from '@/lib/particle-physics/forces';
import { PARTICLE_COLORS, COLOR_CHARGE_COLORS } from '@/lib/particle-physics/constants';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 560;

const PLOT_LEFT = 70;
const PLOT_RIGHT = WIDTH - 30;
const PLOT_TOP = 70;
const PLOT_BOTTOM = 270;
const PLOT_W = PLOT_RIGHT - PLOT_LEFT;
const PLOT_H = PLOT_BOTTOM - PLOT_TOP;

const MIN_Q = 0.2;   // GeV
const MAX_Q = 1000;   // GeV

const PHYS_TOP = 310;
const PHYS_BOTTOM = HEIGHT - 30;
const PHYS_CX = WIDTH / 2;
const PHYS_CY = (PHYS_TOP + PHYS_BOTTOM) / 2;

function qToPlotX(q: number): number {
  const logMin = Math.log10(MIN_Q);
  const logMax = Math.log10(MAX_Q);
  const t = (Math.log10(q) - logMin) / (logMax - logMin);
  return PLOT_LEFT + t * PLOT_W;
}

function plotXToQ(px: number): number {
  const logMin = Math.log10(MIN_Q);
  const logMax = Math.log10(MAX_Q);
  const t = (px - PLOT_LEFT) / PLOT_W;
  return Math.pow(10, logMin + t * (logMax - logMin));
}

function alphaToPlotY(a: number): number {
  // Clamp alpha to [0, 1.2] for display
  const clamped = Math.min(1.2, Math.max(0, a));
  return PLOT_BOTTOM - (clamped / 1.2) * PLOT_H;
}

/**
 * AsymptoticFreedomExplorer -- Plot of alpha_s(Q) showing how the strong
 * coupling constant decreases at high energies (asymptotic freedom) and
 * grows at low energies (confinement). Drag a cursor across energy scales.
 * Bottom panel shows a physical picture: quarks bound at low energy, free at high energy.
 */
export function AsymptoticFreedomExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const dragRef = useRef(false);

  const [cursorQ, setCursorQ] = useState(5); // GeV

  const getCanvasCoords = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (WIDTH / rect.width),
      y: (e.clientY - rect.top) * (HEIGHT / rect.height),
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    // Only start drag if near the plot area
    if (x >= PLOT_LEFT - 10 && x <= PLOT_RIGHT + 10 && y >= PLOT_TOP - 20 && y <= PLOT_BOTTOM + 20) {
      dragRef.current = true;
      setCursorQ(Math.max(MIN_Q, Math.min(MAX_Q, plotXToQ(x))));
    }
  }, [getCanvasCoords]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const { x } = getCanvasCoords(e);
    setCursorQ(Math.max(MIN_Q, Math.min(MAX_Q, plotXToQ(x))));
  }, [getCanvasCoords]);

  useTouchAsMouse(canvasRef, { sideways: true });

  const handleMouseUp = useCallback(() => { dragRef.current = false; }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;


    const draw = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // --- Title ---
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Asymptotic Freedom Explorer', 16, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Drag cursor along the energy axis. \u03B1s decreases at high energy.', 16, 48);

      // =================== TOP: alpha_s plot ===================

      // Background zones
      // Confinement zone (low energy, left)
      const confineX = qToPlotX(1.5);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.06)';
      ctx.fillRect(PLOT_LEFT, PLOT_TOP, confineX - PLOT_LEFT, PLOT_H);

      // Perturbative zone (high energy, right)
      ctx.fillStyle = 'rgba(34, 197, 94, 0.04)';
      ctx.fillRect(confineX, PLOT_TOP, PLOT_RIGHT - confineX, PLOT_H);

      // Zone labels
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444';
      ctx.fillText('Confinement', (PLOT_LEFT + confineX) / 2, PLOT_TOP + 18);
      ctx.fillStyle = '#22c55e';
      ctx.fillText('Perturbative QCD', (confineX + PLOT_RIGHT) / 2, PLOT_TOP + 18);
      ctx.fillStyle = '#22c55e';
      ctx.font = '10px sans-serif';
      ctx.fillText('Asymptotic Freedom', (confineX + PLOT_RIGHT) / 2, PLOT_TOP + 32);
      ctx.restore();

      // Axes
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PLOT_LEFT, PLOT_TOP);
      ctx.lineTo(PLOT_LEFT, PLOT_BOTTOM);
      ctx.lineTo(PLOT_RIGHT, PLOT_BOTTOM);
      ctx.stroke();

      // Y axis ticks & labels
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      for (const a of [0, 0.2, 0.4, 0.6, 0.8, 1.0]) {
        const py = alphaToPlotY(a);
        ctx.fillText(a.toFixed(1), PLOT_LEFT - 8, py + 4);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.moveTo(PLOT_LEFT, py);
        ctx.lineTo(PLOT_RIGHT, py);
        ctx.stroke();
      }

      // X axis ticks (log scale)
      ctx.textAlign = 'center';
      for (const q of [0.5, 1, 2, 5, 10, 50, 100, 500]) {
        if (q < MIN_Q || q > MAX_Q) continue;
        const px = qToPlotX(q);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillText(q >= 1 ? String(q) : q.toFixed(1), px, PLOT_BOTTOM + 16);
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.beginPath();
        ctx.moveTo(px, PLOT_TOP);
        ctx.lineTo(px, PLOT_BOTTOM);
        ctx.stroke();
      }

      // Axis labels
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Energy Q (GeV)', (PLOT_LEFT + PLOT_RIGHT) / 2, PLOT_BOTTOM + 34);

      ctx.save();
      ctx.translate(18, (PLOT_TOP + PLOT_BOTTOM) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('\u03B1s(Q)', 0, 0);
      ctx.restore();

      // Plot alpha_s curve
      ctx.strokeStyle = PARTICLE_COLORS.strong;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let started = false;
      for (let px = PLOT_LEFT; px <= PLOT_RIGHT; px += 1) {
        const q = plotXToQ(px);
        const a = alphaS(q);
        const py = alphaToPlotY(a);
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // --- Cursor ---
      const cursorX = qToPlotX(cursorQ);
      const cursorAlpha = alphaS(cursorQ);
      const cursorY = alphaToPlotY(cursorAlpha);

      // Vertical cursor line
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cursorX, PLOT_TOP);
      ctx.lineTo(cursorX, PLOT_BOTTOM);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cursor dot on curve
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cursorX, cursorY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PARTICLE_COLORS.strong;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Value label
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      const labelX = cursorX + 10;
      const labelY = Math.max(PLOT_TOP + 20, cursorY - 10);
      ctx.fillText(`Q = ${cursorQ.toFixed(1)} GeV`, labelX, labelY);
      ctx.fillText(`\u03B1s = ${cursorAlpha.toFixed(4)}`, labelX, labelY + 16);

      // =================== BOTTOM: Physical picture ===================

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(30, PHYS_TOP - 8);
      ctx.lineTo(WIDTH - 30, PHYS_TOP - 8);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Physical Picture', 30, PHYS_TOP + 8);

      // Two quarks
      const quarkSep = 80;
      const q1x = PHYS_CX - quarkSep / 2;
      const q2x = PHYS_CX + quarkSep / 2;
      const qy = PHYS_CY + 10;

      // Binding line: thickness depends on alpha_s
      const lineThick = Math.max(0, cursorAlpha) * 12;
      if (lineThick > 0.3) {
        const bGrad = ctx.createLinearGradient(q1x, 0, q2x, 0);
        bGrad.addColorStop(0, COLOR_CHARGE_COLORS.red + Math.round(Math.min(255, cursorAlpha * 255)).toString(16).padStart(2, '0'));
        bGrad.addColorStop(1, COLOR_CHARGE_COLORS.blue + Math.round(Math.min(255, cursorAlpha * 255)).toString(16).padStart(2, '0'));
        ctx.strokeStyle = bGrad;
        ctx.lineWidth = lineThick;
        ctx.beginPath();
        ctx.moveTo(q1x, qy);
        ctx.lineTo(q2x, qy);
        ctx.stroke();
      }

      // Draw quark spheres
      const drawPhysQuark = (x: number, y: number, color: string, label: string) => {
        const r = 18;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2);
        glow.addColorStop(0, color + '44');
        glow.addColorStop(1, color + '00');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, r * 2, 0, Math.PI * 2);
        ctx.fill();

        const sg = ctx.createRadialGradient(x - 4, y - 4, 1, x, y, r);
        sg.addColorStop(0, '#fff');
        sg.addColorStop(0.3, color);
        sg.addColorStop(1, '#111');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x, y);
      };

      drawPhysQuark(q1x, qy, '#ef4444', 'q');
      drawPhysQuark(q2x, qy, '#3b82f6', 'q');

      // Regime label
      ctx.textBaseline = 'alphabetic';
      const regime = cursorAlpha > 0.5 ? 'CONFINED'
        : cursorAlpha > 0.2 ? 'Strongly Interacting'
        : cursorAlpha > 0.1 ? 'Perturbative'
        : 'Asymptotically Free';
      const regimeColor = cursorAlpha > 0.5 ? '#ef4444'
        : cursorAlpha > 0.2 ? '#f59e0b'
        : '#22c55e';

      ctx.fillStyle = regimeColor;
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(regime, PHYS_CX, qy - 40);

      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '11px sans-serif';
      if (cursorAlpha > 0.5) {
        ctx.fillText('Quarks cannot be separated -- colour confinement', PHYS_CX, qy + 40);
      } else if (cursorAlpha > 0.2) {
        ctx.fillText('Strong interaction still significant', PHYS_CX, qy + 40);
      } else {
        ctx.fillText('Quarks behave as nearly free particles at high Q', PHYS_CX, qy + 40);
      }

      // Coupling strength indicator
      ctx.fillStyle = regimeColor + '30';
      ctx.beginPath();
      ctx.arc(PHYS_CX, qy, 60 * cursorAlpha + 5, 0, Math.PI * 2);
      ctx.fill();

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [cursorQ]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-ew-resize"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="p-3 flex items-center gap-3">
        <span className="text-gray-400 text-xs">
          Drag on the plot to explore different energy scales
        </span>
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">
          Q = {cursorQ.toFixed(1)} GeV | αₛ = {alphaS(cursorQ).toFixed(4)}
        </span>
      </div>
    </div>
  );
}
