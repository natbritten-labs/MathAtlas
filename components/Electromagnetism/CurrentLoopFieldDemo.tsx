'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

export function CurrentLoopFieldDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(3);
  const [loopRadius, setLoopRadius] = useState(2);

  const W = 700;
  const H = 520;
  const mu0 = 4 * Math.PI * 1e-7;

  // B on axis of circular loop: B = mu0 * I * R^2 / (2 * (R^2 + z^2)^(3/2))
  const bOnAxis = useCallback((z: number, I: number, R: number) => {
    return (mu0 * I * R * R) / (2 * Math.pow(R * R + z * z, 1.5));
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const fieldH = 300;
    const graphH = 150;
    const graphTop = fieldH + 30;
    const centerX = W / 2;
    const centerY = fieldH / 2 + 20;
    const R = loopRadius;
    const I = current;
    const rPx = R * 30; // visual radius

    // Draw the current loop (side view = ellipse)
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, 4, rPx, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Current direction arrows on loop
    ctx.fillStyle = '#a855f7';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    if (I > 0) {
      ctx.fillText('\u2299', centerX, centerY - rPx - 6); // out at top
      ctx.fillText('\u2297', centerX, centerY + rPx + 12); // in at bottom
    } else if (I < 0) {
      ctx.fillText('\u2297', centerX, centerY - rPx - 6);
      ctx.fillText('\u2299', centerX, centerY + rPx + 12);
    }

    // Draw magnetic field lines (dipole-like pattern)
    const sign = I >= 0 ? 1 : -1;
    const absI = Math.abs(I);
    const fieldAlpha = Math.min(0.7, 0.1 + absI * 0.12);

    if (absI > 0.1) {
      // Upper half field lines
      const lineRadii = [1.2, 1.8, 2.5, 3.5, 5.0];
      for (const lr of lineRadii) {
        ctx.strokeStyle = `rgba(168, 85, 247, ${fieldAlpha})`;
        ctx.lineWidth = 1.2;
        // Top half
        ctx.beginPath();
        let started = false;
        for (let t = 0.05; t <= Math.PI - 0.05; t += 0.03) {
          const r = lr * Math.sin(t) * Math.sin(t);
          const z = r * Math.cos(t) * 50 * sign;
          const rho = r * Math.sin(t) * 50;
          const px = centerX + z;
          const py = centerY - rho;
          if (px < 20 || px > W - 20 || py < 15 || py > fieldH) { started = false; continue; }
          if (!started) { ctx.moveTo(px, py); started = true; } else { ctx.lineTo(px, py); }
        }
        ctx.stroke();
        // Bottom half (mirror)
        ctx.beginPath();
        started = false;
        for (let t = 0.05; t <= Math.PI - 0.05; t += 0.03) {
          const r = lr * Math.sin(t) * Math.sin(t);
          const z = r * Math.cos(t) * 50 * sign;
          const rho = r * Math.sin(t) * 50;
          const px = centerX + z;
          const py = centerY + rho;
          if (px < 20 || px > W - 20 || py < 15 || py > fieldH) { started = false; continue; }
          if (!started) { ctx.moveTo(px, py); started = true; } else { ctx.lineTo(px, py); }
        }
        ctx.stroke();
      }

      // Arrows on field lines to show direction
      for (const lr of [1.8, 3.5]) {
        const t = 0.6;
        const r = lr * Math.sin(t) * Math.sin(t);
        const z = r * Math.cos(t) * 50 * sign;
        const rho = r * Math.sin(t) * 50;
        const px = centerX + z;
        const py = centerY - rho;
        ctx.fillStyle = `rgba(168, 85, 247, ${fieldAlpha + 0.2})`;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Axis line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(40, centerY);
    ctx.lineTo(W - 40, centerY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('z-axis', W - 45, centerY - 6);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Magnetic Field of a Current Loop (Side View)', W / 2, 14);

    // Formulas
    const BCenter = absI > 0.01 ? (mu0 * absI) / (2 * R) : 0;
    ctx.fillStyle = '#a78bfa';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`At center: B = \u00B5\u2080I/(2R) = ${(BCenter * 1e6).toFixed(2)} \u00B5T`, 20, fieldH + 12);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    fillMathText(ctx, 'On axis: B = \u00B5\u2080IR\u00B2 / (2(R\u00B2+z\u00B2)^(3/2))', 20, fieldH + 26);

    // B(z) graph
    const gLeft = 60;
    const gRight = W - 40;
    const gTop = graphTop + 10;
    const gBot = graphTop + graphH - 10;
    const gW = gRight - gLeft;
    const gH = gBot - gTop;
    const zMax = 8;

    // Graph axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gLeft, gBot);
    ctx.lineTo(gRight, gBot);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gLeft + gW / 2, gTop);
    ctx.lineTo(gLeft + gW / 2, gBot);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('z', gRight + 12, gBot + 4);
    ctx.fillText('B(z)', gLeft + gW / 2, gTop - 4);

    // Plot B(z)
    if (absI > 0.01) {
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const bMax = bOnAxis(0, absI, R);
      for (let px = 0; px <= gW; px++) {
        const z = -zMax + (px / gW) * 2 * zMax;
        const b = bOnAxis(z, absI, R);
        const py = gBot - (b / bMax) * gH * 0.85;
        if (px === 0) ctx.moveTo(gLeft + px, py);
        else ctx.lineTo(gLeft + px, py);
      }
      ctx.stroke();

      // Mark center
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(gLeft + gW / 2, gBot - gH * 0.85, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // "Far field resembles dipole" note
    ctx.fillStyle = '#64748b';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Far from loop: B \u221D 1/z\u00B3 (magnetic dipole)', gRight, gBot + 16);
  }, [current, loopRadius, bOnAxis]);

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
              Current I: {current.toFixed(1)} A
            </label>
            <RangeInput
              min={0.5}
              max={5}
              step={0.5}
              value={current}
              onChange={e => setCurrent(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Loop radius R: {loopRadius.toFixed(1)} m
            </label>
            <RangeInput
              min={0.5}
              max={4}
              step={0.5}
              value={loopRadius}
              onChange={e => setLoopRadius(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Field lines of a current loop resemble a bar magnet (magnetic dipole). The graph shows B along the axis,
          peaking at the center and falling off as 1/z&sup3; far away.
        </p>
      </div>
    </div>
  );
}
