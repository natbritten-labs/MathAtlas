'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { drawVertex, drawWavyLine } from '@/lib/particle-physics/feynman';
import { alphaEM } from '@/lib/particle-physics/forces';
import { ALPHA_EM, MASSES } from '@/lib/particle-physics/constants';
import { fillMathText } from '@/lib/math-text';

/**
 * RunningCouplingQED -- Plots alpha(Q) vs energy Q on a log-linear plot.
 * Shows the running of the electromagnetic coupling due to vacuum polarization.
 * At low Q, alpha ~ 1/137. At high Q, alpha increases (screening is reduced).
 * Highlights the Landau pole region. Includes a draggable cursor and an inset
 * vacuum polarization bubble diagram.
 */

const WIDTH = 720;
const HEIGHT = 480;

// Plot region
const PLOT_LEFT = 80;
const PLOT_RIGHT = WIDTH - 30;
const PLOT_TOP = 50;
const PLOT_BOT = HEIGHT - 80;
const PLOT_W = PLOT_RIGHT - PLOT_LEFT;
const PLOT_H = PLOT_BOT - PLOT_TOP;

// Energy range (GeV) -- log scale
const LOG_Q_MIN = -4;  // 0.0001 GeV
const LOG_Q_MAX = 42;  // ~10^42 GeV (past the Landau pole)

// Alpha range (linear)
const ALPHA_MIN = 0;
const ALPHA_MAX = 0.06;

// Landau pole: where denominator hits zero
// 1 - (alpha/(3*pi)) * ln(Q^2/m_e^2) = 0  =>  Q_L = m_e * exp(3*pi/(2*alpha))
const LANDAU_LOG_Q = Math.log10(MASSES.electron * Math.exp(3 * Math.PI / (2 * ALPHA_EM)));

function logQToX(logQ: number): number {
  return PLOT_LEFT + ((logQ - LOG_Q_MIN) / (LOG_Q_MAX - LOG_Q_MIN)) * PLOT_W;
}

function alphaToY(a: number): number {
  return PLOT_BOT - ((a - ALPHA_MIN) / (ALPHA_MAX - ALPHA_MIN)) * PLOT_H;
}

function xToLogQ(x: number): number {
  return LOG_Q_MIN + ((x - PLOT_LEFT) / PLOT_W) * (LOG_Q_MAX - LOG_Q_MIN);
}

export function RunningCouplingQED() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [cursorLogQ, setCursorLogQ] = useState(2); // default ~100 GeV
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = WIDTH / rect.width;
    const mx = (e.clientX - rect.left) * sx;
    if (mx >= PLOT_LEFT && mx <= PLOT_RIGHT) {
      setDragging(true);
      setCursorLogQ(xToLogQ(mx));
      canvas.setPointerCapture(e.pointerId);
    }
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = WIDTH / rect.width;
    const mx = (e.clientX - rect.left) * sx;
    const logQ = Math.max(LOG_Q_MIN, Math.min(LOG_Q_MAX, xToLogQ(mx)));
    setCursorLogQ(logQ);
  }, [dragging]);

  const handlePointerUp = useCallback(() => {
    setDragging(false);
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

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Running of the QED Coupling Constant \u03B1(Q)', WIDTH / 2, 12);

      // Plot background
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(PLOT_LEFT, PLOT_TOP, PLOT_W, PLOT_H);

      // Grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;

      // Horizontal grid (alpha values)
      const alphaGrid = [0.005, 0.01, 0.015, 0.02, 0.03, 0.04, 0.05];
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const a of alphaGrid) {
        const y = alphaToY(a);
        if (y < PLOT_TOP || y > PLOT_BOT) continue;
        ctx.beginPath();
        ctx.moveTo(PLOT_LEFT, y);
        ctx.lineTo(PLOT_RIGHT, y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillText(a.toFixed(3), PLOT_LEFT - 6, y);
      }

      // Special line for 1/137
      const y137 = alphaToY(ALPHA_EM);
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.25)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(PLOT_LEFT, y137);
      ctx.lineTo(PLOT_RIGHT, y137);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(96, 165, 250, 0.5)';
      ctx.textAlign = 'left';
      ctx.font = '10px monospace';
      ctx.fillText('1/137', PLOT_LEFT + 4, y137 - 8);

      // Vertical grid (log Q)
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let logQ = -2; logQ <= 40; logQ += 4) {
        const x = logQToX(logQ);
        if (x < PLOT_LEFT || x > PLOT_RIGHT) continue;
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.beginPath();
        ctx.moveTo(x, PLOT_TOP);
        ctx.lineTo(x, PLOT_BOT);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font = '10px monospace';
        if (logQ === 0) {
          ctx.fillText('1 GeV', x, PLOT_BOT + 6);
        } else {
          fillMathText(ctx, `10^${logQ}`, x, PLOT_BOT + 6);
        }
      }

      // Axis labels
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Energy Scale Q (GeV)', (PLOT_LEFT + PLOT_RIGHT) / 2, PLOT_BOT + 22);

      ctx.save();
      ctx.translate(18, (PLOT_TOP + PLOT_BOT) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('\u03B1(Q)', 0, 0);
      ctx.restore();

      // Landau pole warning region
      const landauX = logQToX(LANDAU_LOG_Q);
      if (landauX < PLOT_RIGHT) {
        const grad = ctx.createLinearGradient(landauX - 60, 0, PLOT_RIGHT, 0);
        grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
        grad.addColorStop(0.3, 'rgba(244, 63, 94, 0.08)');
        grad.addColorStop(1, 'rgba(244, 63, 94, 0.18)');
        ctx.fillStyle = grad;
        ctx.fillRect(Math.max(PLOT_LEFT, landauX - 60), PLOT_TOP, PLOT_RIGHT - Math.max(PLOT_LEFT, landauX - 60), PLOT_H);

        // Landau pole vertical
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 3]);
        ctx.beginPath();
        ctx.moveTo(landauX, PLOT_TOP);
        ctx.lineTo(landauX, PLOT_BOT);
        ctx.stroke();
        ctx.setLineDash([]);

        // Label
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Landau Pole', landauX, PLOT_TOP - 4);
        ctx.font = '9px sans-serif';
        ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.textBaseline = 'top';
        ctx.fillText('Theory breaks down', landauX, PLOT_TOP + 4);
      }

      // Draw alpha(Q) curve
      ctx.beginPath();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2.5;
      let started = false;
      const numPoints = 600;
      for (let i = 0; i < numPoints; i++) {
        const logQ = LOG_Q_MIN + (i / (numPoints - 1)) * (LOG_Q_MAX - LOG_Q_MIN);
        const Q = Math.pow(10, logQ);
        const alpha = alphaEM(Q);
        if (alpha >= 1 || alpha > ALPHA_MAX * 1.5) break; // don't draw past blow-up
        const x = logQToX(logQ);
        const y = alphaToY(Math.min(alpha, ALPHA_MAX));
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Cursor
      const cursorX = logQToX(cursorLogQ);
      if (cursorX >= PLOT_LEFT && cursorX <= PLOT_RIGHT) {
        const Q = Math.pow(10, cursorLogQ);
        const alphaVal = alphaEM(Q);

        // Vertical line
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(cursorX, PLOT_TOP);
        ctx.lineTo(cursorX, PLOT_BOT);
        ctx.stroke();
        ctx.setLineDash([]);

        if (alphaVal < 1) {
          const cursorY = alphaToY(Math.min(alphaVal, ALPHA_MAX));

          // Dot on curve
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(cursorX, cursorY, 5, 0, Math.PI * 2);
          ctx.fill();

          // Info box
          const boxW = 140;
          const boxH = 42;
          let boxX = cursorX + 12;
          let boxY = cursorY - boxH - 8;
          if (boxX + boxW > PLOT_RIGHT) boxX = cursorX - boxW - 12;
          if (boxY < PLOT_TOP) boxY = cursorY + 12;

          ctx.fillStyle = 'rgba(10, 10, 26, 0.9)';
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, 4);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.font = '11px monospace';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          fillMathText(ctx, `Q = 10^${cursorLogQ.toFixed(1)} GeV`, boxX + 6, boxY + 6);
          ctx.fillText(`\u03B1 = ${alphaVal.toFixed(6)}`, boxX + 6, boxY + 22);
        }
      }

      // -------------------------------------------------------
      // Inset: Vacuum polarization bubble diagram
      // -------------------------------------------------------
      const insetX = PLOT_LEFT + 16;
      const insetY = PLOT_TOP + 12;
      const insetW = 170;
      const insetH = 90;

      // Inset bg
      ctx.fillStyle = 'rgba(10, 10, 26, 0.85)';
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(insetX, insetY, insetW, insetH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Vacuum Polarization', insetX + insetW / 2, insetY + 4);

      // Draw the bubble diagram: photon -> e+e- loop -> photon
      const bcx = insetX + insetW / 2;
      const bcy = insetY + insetH / 2 + 6;
      const bw = 50;

      // Incoming photon (wavy)
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      drawWavyLine(ctx, insetX + 16, bcy, bcx - bw / 2, bcy);
      ctx.restore();

      // Outgoing photon (wavy)
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      drawWavyLine(ctx, bcx + bw / 2, bcy, insetX + insetW - 16, bcy);
      ctx.restore();

      // Electron-positron loop (animated oval)
      const loopPhase = time * 2;
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // Top arc
      ctx.ellipse(bcx, bcy, bw / 2, 18, 0, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      // Bottom arc
      ctx.ellipse(bcx, bcy, bw / 2, 18, 0, 0, Math.PI);
      ctx.stroke();

      // Loop vertices
      drawVertex(ctx, bcx - bw / 2, bcy, 3, '#f43f5e');
      drawVertex(ctx, bcx + bw / 2, bcy, 3, '#f43f5e');

      // Arrows on loop to show circulation
      const arrowAngle = loopPhase % (Math.PI * 2);
      for (let i = 0; i < 2; i++) {
        const angle = arrowAngle + i * Math.PI;
        const ax = bcx + (bw / 2) * Math.cos(angle);
        const ay = bcy + 18 * Math.sin(angle);
        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.arc(ax, ay, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Labels
      ctx.fillStyle = 'rgba(96, 165, 250, 0.7)';
      ctx.font = '9px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('e\u207B', bcx, bcy - 20);
      ctx.textBaseline = 'top';
      ctx.fillText('e\u207A', bcx, bcy + 20);

      ctx.fillStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.font = '9px serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText('\u03B3', insetX + 10, bcy - 10);
      ctx.fillText('\u03B3', insetX + insetW - 10, bcy - 10);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [cursorLogQ]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair touch-pan-y touch-pinch-zoom"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
      <div className="p-3 text-xs text-gray-500">
        Click and drag on the plot to explore &alpha;(Q) at different energy scales.
        The blue curve shows how the fine-structure constant increases at higher energies
        due to vacuum polarization (charge screening).
      </div>
    </div>
  );
}
