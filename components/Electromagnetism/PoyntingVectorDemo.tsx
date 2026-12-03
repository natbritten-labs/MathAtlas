'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 480;

type Preset = 'radiating' | 'wire';

export function PoyntingVectorDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const [preset, setPreset] = useState<Preset>('radiating');

  const drawArrow = useCallback(
    (ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, color: string, lineW: number) => {
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
      const angle = Math.atan2(dy, dx);
      const headLen = Math.min(8, len * 0.4);
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x + dx - headLen * Math.cos(angle - 0.35), y + dy - headLen * Math.sin(angle - 0.35));
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x + dx - headLen * Math.cos(angle + 0.35), y + dy - headLen * Math.sin(angle + 0.35));
      ctx.stroke();
    }, []
  );

  const draw = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    const dpr = window.devicePixelRatio || 1;
    const canvas = ctx.canvas;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const pulse = 0.6 + 0.4 * Math.sin(0.05 * t);
    const cx = W / 2;
    const cy = H / 2;

    if (preset === 'radiating') {
      // Radiating point source
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Radiating Source \u2014 Energy flows outward', cx, 22);

      // Source dot
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, 2 * Math.PI);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();

      // Draw E, B, S in radial pattern
      const rings = 4;
      const perRing = 12;
      for (let r = 1; r <= rings; r++) {
        const radius = 50 + r * 45;
        for (let i = 0; i < perRing; i++) {
          const angle = (i / perRing) * 2 * Math.PI;
          const px = cx + radius * Math.cos(angle);
          const py = cy + radius * Math.sin(angle);

          // E-field: tangential (perpendicular to radial, in the plane)
          const eTang = 22 * pulse / r;
          const eAngle = angle + Math.PI / 2;
          drawArrow(ctx, px, py, eTang * Math.cos(eAngle), eTang * Math.sin(eAngle), '#a855f7', 1.5);

          // B-field: out of page (draw as dot or cross) - shown as small circle
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(196, 181, 253, 0.7)';
          ctx.fill();
          // Dot = out of page
          ctx.beginPath();
          ctx.arc(px, py, 1, 0, 2 * Math.PI);
          ctx.fillStyle = '#c4b5fd';
          ctx.fill();

          // S = (1/mu0)(E x B) points radially outward
          const sLen = 30 * pulse / r;
          drawArrow(ctx, px, py, sLen * Math.cos(angle), sLen * Math.sin(angle), '#f59e0b', 2);
        }
      }

      // Legend
      ctx.fillStyle = '#a855f7';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('\u2192 E (tangential)', 20, H - 55);
      ctx.fillStyle = '#c4b5fd';
      ctx.fillText('\u25CF B (out of page)', 20, H - 38);
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('\u2192 S = (1/\u03BC\u2080)(E \u00D7 B) (radial outward)', 20, H - 21);

    } else {
      // Current-carrying wire
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Current in Wire \u2014 Energy flows inward (Poynting paradox)', cx, 22);

      // Draw wire vertically
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx, 50);
      ctx.lineTo(cx, H - 50);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Wire (current \u2191)', cx, H - 35);

      // E-field: parallel to wire (upward, drives current)
      const ePositions = [120, 200, 280, 360];
      for (const yp of ePositions) {
        const offsets = [-120, -70, 70, 120];
        for (const xOff of offsets) {
          const px = cx + xOff;
          drawArrow(ctx, px, yp + 15, 0, -30 * pulse, '#a855f7', 1.5);
        }
      }

      // B-field: circles the wire (clockwise seen from top for current going up)
      const bRadii = [60, 100, 140];
      for (const r of bRadii) {
        ctx.strokeStyle = 'rgba(196, 181, 253, 0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);

        const bArrows = 8;
        for (let i = 0; i < bArrows; i++) {
          const angle = (i / bArrows) * 2 * Math.PI;
          const bx = cx + r * Math.cos(angle);
          const by = cy + r * Math.sin(angle);
          const tangAngle = angle + Math.PI / 2;
          const bLen = 15 * pulse;
          drawArrow(ctx, bx, by, bLen * Math.cos(tangAngle), bLen * Math.sin(tangAngle), '#c4b5fd', 1.2);
        }
      }

      // S = E x B points radially INWARD (energy flows into the wire)
      for (const r of [80, 130]) {
        const sArrows = 10;
        for (let i = 0; i < sArrows; i++) {
          const angle = (i / sArrows) * 2 * Math.PI;
          const sx = cx + r * Math.cos(angle);
          const sy = cy + r * Math.sin(angle);
          const sLen = 25 * pulse;
          // Points inward (toward center)
          drawArrow(ctx, sx, sy, -sLen * Math.cos(angle), -sLen * Math.sin(angle), '#f59e0b', 2);
        }
      }

      // Legend
      ctx.fillStyle = '#a855f7';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('\u2192 E (parallel to wire)', 20, H - 55);
      ctx.fillStyle = '#c4b5fd';
      ctx.fillText('\u2192 B (circles wire)', 20, H - 38);
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('\u2192 S = (1/\u03BC\u2080)(E \u00D7 B) (radial inward \u2014 energy \u2192 heat)', 20, H - 21);
    }

    // Formula
    ctx.fillStyle = '#c4b5fd';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('S = (1/\u03BC\u2080)(E \u00D7 B)  [W/m\u00B2]', W - 20, H - 10);
  }, [preset, drawArrow]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      timeRef.current += 1;
      draw(ctx, timeRef.current);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">Preset:</span>
          {([['radiating', 'Radiating Source'], ['wire', 'Current in Wire']] as const).map(([key, label]) => (
            <ToggleButton
              pressed={preset === key}
              onPressedChange={() => setPreset(key)}
              size="default"
              key={key}
            >
              {label}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          The Poynting vector S shows the direction of electromagnetic energy flow.
          For a radiating source, energy flows outward. For a resistive wire, energy flows inward from the fields.
        </p>
      </div>
    </div>
  );
}
