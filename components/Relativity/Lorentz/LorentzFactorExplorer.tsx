'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { gamma } from '@/lib/relativity/constants';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 450;

// Plot area
const PLOT_LEFT = 70;
const PLOT_RIGHT = WIDTH - 30;
const PLOT_TOP = 50;
const PLOT_BOTTOM = HEIGHT - 60;
const PLOT_W = PLOT_RIGHT - PLOT_LEFT;
const PLOT_H = PLOT_BOTTOM - PLOT_TOP;

// Y-axis range: gamma from 1 to MAX_GAMMA
const MAX_GAMMA = 15;
const CURVE_SAMPLES = 500;

export function LorentzFactorExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverBeta, setHoverBeta] = useState<number | null>(null);
  const [lockedBeta, setLockedBeta] = useState<number | null>(0.6);
  const isDragging = useRef(false);

  const betaToX = useCallback((b: number) => PLOT_LEFT + b * PLOT_W, []);
  const gammaToY = useCallback(
    (g: number) => PLOT_BOTTOM - ((Math.min(g, MAX_GAMMA) - 1) / (MAX_GAMMA - 1)) * PLOT_H,
    [],
  );
  const xToBeta = useCallback(
    (px: number) => Math.max(0, Math.min(0.999, (px - PLOT_LEFT) / PLOT_W)),
    [],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Title
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('Lorentz Factor Explorer', 20, 28);

    // --- Grid ---
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 0.5;

    // Horizontal grid lines (gamma values)
    const gammaGridValues = [1, 2, 3, 5, 7, 10, 15];
    for (const gv of gammaGridValues) {
      if (gv > MAX_GAMMA) continue;
      const y = gammaToY(gv);
      ctx.beginPath();
      ctx.moveTo(PLOT_LEFT, y);
      ctx.lineTo(PLOT_RIGHT, y);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(gv.toString(), PLOT_LEFT - 8, y + 4);
      ctx.textAlign = 'left';
    }

    // Vertical grid lines (v/c values)
    const betaGridValues = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.99];
    for (const bv of betaGridValues) {
      const x = betaToX(bv);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.beginPath();
      ctx.moveTo(x, PLOT_TOP);
      ctx.lineTo(x, PLOT_BOTTOM);
      ctx.stroke();

      if (bv <= 0.9 || bv === 0.99) {
        ctx.fillStyle = '#64748b';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(bv.toFixed(bv >= 0.95 ? 2 : 1), x, PLOT_BOTTOM + 16);
        ctx.textAlign = 'left';
      }
    }

    // Axes
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    // Y axis
    ctx.beginPath();
    ctx.moveTo(PLOT_LEFT, PLOT_TOP);
    ctx.lineTo(PLOT_LEFT, PLOT_BOTTOM);
    ctx.stroke();
    // X axis
    ctx.beginPath();
    ctx.moveTo(PLOT_LEFT, PLOT_BOTTOM);
    ctx.lineTo(PLOT_RIGHT, PLOT_BOTTOM);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('v / c', (PLOT_LEFT + PLOT_RIGHT) / 2, HEIGHT - 10);
    ctx.textAlign = 'left';

    // Y axis label (rotated)
    ctx.save();
    ctx.translate(18, (PLOT_TOP + PLOT_BOTTOM) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('\u03B3 (Lorentz factor)', 0, 0);
    ctx.restore();

    // --- Curve: gamma vs v/c ---
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= CURVE_SAMPLES; i++) {
      const b = (i / CURVE_SAMPLES) * 0.999;
      const g = gamma(b);
      const x = betaToX(b);
      const y = gammaToY(g);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Asymptote indicator at v = c
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(betaToX(1), PLOT_TOP);
    ctx.lineTo(betaToX(1), PLOT_BOTTOM);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ef4444';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('v = c', betaToX(1), PLOT_TOP - 6);
    ctx.fillText('\u03B3 \u2192 \u221E', betaToX(1), PLOT_TOP + 14);
    ctx.textAlign = 'left';

    // --- Interactive point ---
    const activeBeta = hoverBeta ?? lockedBeta;
    if (activeBeta !== null) {
      const g = gamma(activeBeta);
      const px = betaToX(activeBeta);
      const py = gammaToY(g);

      // Crosshair lines
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, PLOT_BOTTOM);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(PLOT_LEFT, py);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Point on curve
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.stroke();

      // --- Info panel ---
      const panelW = 210;
      const panelH = 120;
      let panelX = px + 18;
      let panelY = py - panelH / 2;
      // Keep panel in bounds
      if (panelX + panelW > WIDTH - 10) panelX = px - panelW - 18;
      if (panelY < PLOT_TOP) panelY = PLOT_TOP;
      if (panelY + panelH > PLOT_BOTTOM) panelY = PLOT_BOTTOM - panelH;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(panelX, panelY, panelW, panelH, 6);
      ctx.fill();
      ctx.stroke();

      const lengthFactor = 1 / g; // length contracts by 1/gamma
      const massIncrease = g; // relativistic mass = gamma * m0

      ctx.font = '11px monospace';
      const infoLines = [
        { label: 'v/c (\u03B2)', value: activeBeta.toFixed(4), color: '#fbbf24' },
        { label: '\u03B3', value: g >= 1000 ? '\u221E' : g.toFixed(4), color: '#f59e0b' },
        { label: 'Time dilation', value: `\u00D7${g >= 1000 ? '\u221E' : g.toFixed(3)}`, color: '#60a5fa' },
        { label: 'Length factor', value: `\u00D7${lengthFactor.toFixed(4)}`, color: '#34d399' },
        { label: 'Rel. mass', value: `\u00D7${g >= 1000 ? '\u221E' : massIncrease.toFixed(3)}`, color: '#f472b6' },
      ];
      infoLines.forEach((ln, i) => {
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(ln.label, panelX + 8, panelY + 20 + i * 20);
        ctx.fillStyle = ln.color;
        ctx.textAlign = 'right';
        ctx.fillText(ln.value, panelX + panelW - 8, panelY + 20 + i * 20);
        ctx.textAlign = 'left';
      });

      // --- Colored quantity curves (subtle) ---
      // Time dilation (same as gamma)
      // already drawn as main curve

      // Length contraction (1/gamma)
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i <= CURVE_SAMPLES; i++) {
        const b = (i / CURVE_SAMPLES) * 0.999;
        const lf = 1 / gamma(b);
        // map 0..1 to PLOT_BOTTOM..PLOT_TOP using same scale as gamma 1..MAX_GAMMA
        const y = PLOT_BOTTOM - ((lf * MAX_GAMMA - 1) / (MAX_GAMMA - 1)) * PLOT_H;
        const x = betaToX(b);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Legend
      const legX = PLOT_LEFT + 10;
      const legY = PLOT_TOP + 8;
      ctx.font = '10px monospace';

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(legX, legY, 12, 2);
      ctx.fillText('\u03B3 (time dilation / rel. mass)', legX + 18, legY + 4);

      ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(legX, legY + 16);
      ctx.lineTo(legX + 12, legY + 16);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.fillText('1/\u03B3 (length contraction factor)', legX + 18, legY + 20);
    }

    // --- Formula ---
    ctx.fillStyle = '#64748b';
    ctx.font = '12px monospace';
    ctx.fillText('\u03B3 = 1 / \u221A(1 \u2212 v\u00B2/c\u00B2)', 20, HEIGHT - 10);
  }, [hoverBeta, lockedBeta, betaToX, gammaToY]);

  useEffect(() => {
    draw();
  }, [draw]);

  const getCanvasBeta = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const px = (e.clientX - rect.left) * scaleX;
      const scaleY = HEIGHT / rect.height;
      const py = (e.clientY - rect.top) * scaleY;
      // Only respond if within plot area
      if (px < PLOT_LEFT - 10 || px > PLOT_RIGHT + 10 || py < PLOT_TOP - 10 || py > PLOT_BOTTOM + 20) {
        return null;
      }
      return xToBeta(px);
    },
    [xToBeta],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const b = getCanvasBeta(e);
      if (isDragging.current && b !== null) {
        setLockedBeta(b);
        setHoverBeta(null);
      } else {
        setHoverBeta(b);
      }
    },
    [getCanvasBeta],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const b = getCanvasBeta(e);
      if (b !== null) {
        isDragging.current = true;
        setLockedBeta(b);
        setHoverBeta(null);
      }
    },
    [getCanvasBeta],
  );

  useTouchAsMouse(canvasRef, { sideways: true });

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  const handleMouseLeave = useCallback(() => {
    isDragging.current = false;
    setHoverBeta(null);
  }, []);

  const activeBeta = hoverBeta ?? lockedBeta;

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-gray-800">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ imageRendering: 'auto' }}
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {activeBeta !== null && (
          <span className="font-mono text-sm text-amber-400">
            v = {activeBeta.toFixed(3)}c &nbsp; | &nbsp; γ ={' '}
            {gamma(activeBeta) >= 1000 ? '\u221E' : gamma(activeBeta).toFixed(4)}
          </span>
        )}
        <span className="text-xs text-gray-500">
          Click or drag on the curve to explore values
        </span>
        <ActionButton
          onClick={() => {
            setLockedBeta(0.6);
            setHoverBeta(null);
          }}
        >
          Reset
        </ActionButton>
      </div>
    </div>
  );
}
