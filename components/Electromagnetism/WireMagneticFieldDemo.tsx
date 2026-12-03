'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

export function WireMagneticFieldDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(3);

  const W = 700;
  const H = 500;
  const centerX = W / 2;
  const centerY = H / 2;
  const mu0 = 4 * Math.PI * 1e-7;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const absI = Math.abs(current);
    const intoPage = current < 0;
    const direction = intoPage ? -1 : 1;

    // Draw concentric B-field rings
    const rings = [40, 70, 100, 135, 170, 210];
    for (const radius of rings) {
      // B magnitude (using scaled radius as proxy for physical distance)
      const rPhys = radius / 100; // convert pixels to ~meters
      const B = (mu0 * absI) / (2 * Math.PI * rPhys);
      const brightness = Math.min(1, B * 2e5);

      // Draw ring
      ctx.strokeStyle = `rgba(168, 85, 247, ${0.15 + brightness * 0.2})`;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Draw arrows along the ring (right-hand rule)
      const arrowCount = Math.max(6, Math.floor(radius * 0.12));
      for (let i = 0; i < arrowCount; i++) {
        const angle = (i / arrowCount) * Math.PI * 2;
        const px = centerX + Math.cos(angle) * radius;
        const py = centerY + Math.sin(angle) * radius;

        // Tangent direction (CCW for out-of-page, CW for into-page)
        const tx = -Math.sin(angle) * direction;
        const ty = Math.cos(angle) * direction;

        const arrowLen = 8 + brightness * 6;
        const tipX = px + tx * arrowLen;
        const tipY = py + ty * arrowLen;

        // Color by magnitude: brighter closer to wire
        const r = Math.floor(140 + brightness * 115);
        const g = Math.floor(60 + brightness * 60);
        const b = Math.floor(200 + brightness * 55);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.5 + brightness * 0.4})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Arrowhead
        const headLen = 4;
        const perpX = -ty * headLen * 0.6;
        const perpY = tx * headLen * 0.6;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - tx * headLen + perpX, tipY - ty * headLen + perpY);
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - tx * headLen - perpX, tipY - ty * headLen - perpY);
        ctx.stroke();
      }
    }

    // Draw the wire cross-section
    ctx.beginPath();
    ctx.arc(centerX, centerY, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (absI > 0.1) {
      if (intoPage) {
        // Cross (into page)
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(centerX - 6, centerY - 6);
        ctx.lineTo(centerX + 6, centerY + 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(centerX + 6, centerY - 6);
        ctx.lineTo(centerX - 6, centerY + 6);
        ctx.stroke();
      } else {
        // Dot (out of page)
        ctx.beginPath();
        ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();
      }
    }

    // Direction label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    if (absI < 0.1) {
      ctx.fillText('I = 0 (no current)', centerX, centerY + 22);
    } else {
      ctx.fillText(intoPage ? 'I into page (\u2297)' : 'I out of page (\u2299)', centerX, centerY + 22);
    }

    // B-field magnitude labels at some rings
    ctx.font = '9px monospace';
    ctx.fillStyle = '#a78bfa';
    ctx.textAlign = 'left';
    for (let ri = 0; ri < rings.length; ri += 2) {
      const radius = rings[ri];
      const rPhys = radius / 100;
      const B = absI > 0.01 ? (mu0 * absI) / (2 * Math.PI * rPhys) : 0;
      const label = B > 0.001 ? `B = ${(B * 1e6).toFixed(1)} \u00B5T` : B > 0 ? `B = ${(B * 1e9).toFixed(1)} nT` : 'B = 0';
      ctx.fillText(label, centerX + radius + 8, centerY - 6);
    }

    // Formula
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('B = \u00B5\u2080I / (2\u03C0r)', W / 2, 18);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText(`I = ${current.toFixed(1)} A`, W / 2, 38);

    // Right-hand rule reminder
    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Right-hand rule: thumb = I direction, fingers curl = B direction', 20, H - 20);
  }, [current]);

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
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Current I: {current.toFixed(1)} A {current < 0 ? '(into page)' : current > 0 ? '(out of page)' : '(off)'}
          </label>
          <RangeInput
            min={-5}
            max={5}
            step={0.5}
            value={current}
            onChange={e => setCurrent(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Cross-section of a current-carrying wire. The magnetic field forms concentric circles obeying the right-hand rule.
          Arrow brightness indicates field strength, which falls off as 1/r from the wire.
        </p>
      </div>
    </div>
  );
}
