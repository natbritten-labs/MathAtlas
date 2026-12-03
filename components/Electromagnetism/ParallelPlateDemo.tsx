'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

export function ParallelPlateDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [separation, setSeparation] = useState(3);
  const [charge, setCharge] = useState(3);

  const W = 700;
  const H = 460;
  const eps0 = 8.854e-12;
  const A = 0.01; // plate area in m^2

  // Derived quantities
  const sigma = charge / A;
  const E = sigma / eps0;
  const V = E * (separation * 0.01);
  const C = eps0 * A / (separation * 0.01);
  const U = 0.5 * C * V * V;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const plateW = 340;
    const plateH = 6;
    const centerX = W / 2;
    const gap = 40 + separation * 40; // visual gap
    const topPlateY = H / 2 - gap / 2;
    const botPlateY = H / 2 + gap / 2;

    // Draw plates
    const drawPlate = (y: number, positive: boolean) => {
      ctx.fillStyle = positive ? '#a855f7' : '#3b82f6';
      ctx.fillRect(centerX - plateW / 2, y - plateH / 2, plateW, plateH);
      // Charge symbols
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const symbol = positive ? '+' : '\u2212';
      const count = 12;
      for (let i = 0; i < count; i++) {
        const x = centerX - plateW / 2 + (plateW / (count + 1)) * (i + 1);
        ctx.fillText(symbol, x, y);
      }
    };

    drawPlate(topPlateY, true);
    drawPlate(botPlateY, false);

    // Labels
    ctx.fillStyle = '#a78bfa';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('+Q', centerX + plateW / 2 + 10, topPlateY);
    ctx.fillStyle = '#60a5fa';
    ctx.fillText('\u2212Q', centerX + plateW / 2 + 10, botPlateY);

    // Uniform E-field arrows between plates
    const arrowCols = 10;
    const arrowStartY = topPlateY + plateH / 2 + 8;
    const arrowEndY = botPlateY - plateH / 2 - 8;

    const drawArrow = (x: number, y1: number, y2: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();
      // Arrowhead pointing down
      ctx.beginPath();
      ctx.moveTo(x, y2);
      ctx.lineTo(x - 4, y2 - 8);
      ctx.moveTo(x, y2);
      ctx.lineTo(x + 4, y2 - 8);
      ctx.stroke();
    };

    // Interior arrows (uniform field)
    for (let i = 0; i < arrowCols; i++) {
      const x = centerX - plateW / 2 + (plateW / (arrowCols + 1)) * (i + 1);
      const alpha = 0.3 + (charge / 5) * 0.5;
      drawArrow(x, arrowStartY, arrowEndY, `rgba(200, 180, 255, ${alpha})`);
    }

    // Fringing fields at edges
    const drawFringe = (side: number) => {
      const edgeX = centerX + side * plateW / 2;
      ctx.strokeStyle = 'rgba(200, 180, 255, 0.25)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const offset = (i + 1) * 12 * side;
        const curveX = edgeX + offset;
        ctx.beginPath();
        ctx.moveTo(edgeX, topPlateY + 10);
        ctx.quadraticCurveTo(curveX, H / 2, edgeX, botPlateY - 10);
        ctx.stroke();
        // Small arrowhead at midpoint
        const midY = H / 2;
        const tangentX = offset * 0.05;
        ctx.beginPath();
        ctx.moveTo(curveX * 0.5 + edgeX * 0.5 + tangentX, midY);
        ctx.lineTo(curveX * 0.5 + edgeX * 0.5 + tangentX - 3, midY - 5);
        ctx.stroke();
      }
    };

    drawFringe(1);
    drawFringe(-1);

    // Equipotential lines between plates (horizontal, evenly spaced)
    const numEquipot = 6;
    ctx.setLineDash([4, 4]);
    for (let i = 1; i <= numEquipot; i++) {
      const y = topPlateY + (i / (numEquipot + 1)) * (botPlateY - topPlateY);
      const vLevel = V * (1 - i / (numEquipot + 1));
      const t = i / (numEquipot + 1);
      ctx.strokeStyle = `rgba(${Math.floor(168 - t * 100)}, ${Math.floor(85 + t * 80)}, ${Math.floor(247 - t * 150)}, 0.4)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(centerX - plateW / 2 + 10, y);
      ctx.lineTo(centerX + plateW / 2 - 10, y);
      ctx.stroke();
      // Label
      ctx.fillStyle = 'rgba(200, 180, 255, 0.5)';
      ctx.font = '9px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${(vLevel / 1e6).toFixed(1)} MV`, centerX - plateW / 2 - 4, y + 3);
    }
    ctx.setLineDash([]);

    // Separation indicator
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    const indX = centerX + plateW / 2 + 40;
    ctx.beginPath();
    ctx.moveTo(indX, topPlateY);
    ctx.lineTo(indX, botPlateY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(indX - 5, topPlateY);
    ctx.lineTo(indX + 5, topPlateY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(indX - 5, botPlateY);
    ctx.lineTo(indX + 5, botPlateY);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`d = ${separation} cm`, indX + 8, H / 2 + 4);

    // Formulas display
    const formX = 30;
    const formY = H - 90;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`E = \u03C3/\u03B5\u2080 = ${(E / 1e6).toFixed(1)} MV/m`, formX, formY);
    ctx.fillText(`V = Ed = ${(V / 1e6).toFixed(2)} MV`, formX, formY + 20);
    ctx.fillText(`C = \u03B5\u2080A/d = ${(C * 1e12).toFixed(2)} pF`, formX, formY + 40);
    ctx.fillText(`U = \u00BDC V\u00B2 = ${U < 1 ? (U * 1e3).toFixed(2) + ' mJ' : U.toFixed(2) + ' J'}`, formX, formY + 60);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Parallel Plate Capacitor', W / 2, 20);
  }, [separation, charge, E, V, C, U]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Plate separation d: {separation} cm
            </label>
            <RangeInput
              min={1}
              max={5}
              step={0.5}
              value={separation}
              onChange={e => setSeparation(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Charge Q: {charge} C
            </label>
            <RangeInput
              min={1}
              max={5}
              step={0.5}
              value={charge}
              onChange={e => setCharge(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Uniform E-field between parallel plates with fringing at edges. Dashed horizontal lines are equipotentials.
          Adjust separation and charge to see how E, V, C, and stored energy U change.
        </p>
      </div>
    </div>
  );
}
