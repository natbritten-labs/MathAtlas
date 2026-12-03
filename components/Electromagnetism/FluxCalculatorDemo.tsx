'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type SurfaceShape = 'sphere' | 'cylinder' | 'cube';

const W = 700;
const H = 500;
const CX = W / 2;
const CY = H / 2;
const N_SAMPLES = 64;

function surfacePoints(shape: SurfaceShape, rotAngle: number): { x: number; y: number; nx: number; ny: number }[] {
  const pts: { x: number; y: number; nx: number; ny: number }[] = [];
  const R = 140;

  if (shape === 'sphere') {
    for (let i = 0; i < N_SAMPLES; i++) {
      const a = (i / N_SAMPLES) * 2 * Math.PI + rotAngle;
      pts.push({ x: R * Math.cos(a), y: R * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
    }
  } else if (shape === 'cylinder') {
    const hw = R * 0.8;
    const hh = R;
    const perSide = Math.floor(N_SAMPLES / 4);
    // top
    for (let i = 0; i < perSide; i++) {
      const t = -1 + (2 * i) / perSide;
      pts.push({ x: t * hw, y: -hh, nx: 0, ny: -1 });
    }
    // right
    for (let i = 0; i < perSide; i++) {
      const t = -1 + (2 * i) / perSide;
      pts.push({ x: hw, y: t * hh, nx: 1, ny: 0 });
    }
    // bottom
    for (let i = 0; i < perSide; i++) {
      const t = 1 - (2 * i) / perSide;
      pts.push({ x: t * hw, y: hh, nx: 0, ny: 1 });
    }
    // left
    for (let i = 0; i < perSide; i++) {
      const t = 1 - (2 * i) / perSide;
      pts.push({ x: -hw, y: t * hh, nx: -1, ny: 0 });
    }
  } else {
    // cube
    const s = R * 0.9;
    const perSide = Math.floor(N_SAMPLES / 4);
    for (let i = 0; i < perSide; i++) {
      const t = -1 + (2 * i) / perSide;
      pts.push({ x: t * s, y: -s, nx: 0, ny: -1 });
    }
    for (let i = 0; i < perSide; i++) {
      const t = -1 + (2 * i) / perSide;
      pts.push({ x: s, y: t * s, nx: 1, ny: 0 });
    }
    for (let i = 0; i < perSide; i++) {
      const t = 1 - (2 * i) / perSide;
      pts.push({ x: t * s, y: s, nx: 0, ny: 1 });
    }
    for (let i = 0; i < perSide; i++) {
      const t = 1 - (2 * i) / perSide;
      pts.push({ x: -s, y: t * s, nx: -1, ny: 0 });
    }
  }
  return pts;
}

export function FluxCalculatorDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const angleRef = useRef(0);
  const [Q, setQ] = useState(1);
  const [shape, setShape] = useState<SurfaceShape>('sphere');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    angleRef.current += 0.003;
    const rot = angleRef.current;

    // Gaussian surface
    const pts = surfacePoints(shape, rot);
    ctx.beginPath();
    if (shape === 'sphere') {
      ctx.arc(CX, CY, 140, 0, 2 * Math.PI);
    } else {
      const first = pts[0];
      ctx.moveTo(CX + first.x, CY + first.y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(CX + pts[i].x, CY + pts[i].y);
      }
      ctx.closePath();
    }
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.06)';
    ctx.fill();

    // E-field arrows from center charge and normal vectors on surface
    const arrowStep = Math.max(1, Math.floor(pts.length / 20));

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const r = Math.sqrt(p.x * p.x + p.y * p.y);
      if (r < 1) continue;
      const eDir = { x: p.x / r, y: p.y / r };

      if (i % arrowStep !== 0) continue;
      const px = CX + p.x;
      const py = CY + p.y;

      // E-field arrow (from charge outward)
      const eLen = Math.min(Math.abs(Q) * 30, 40) * Math.sign(Q);
      const tipX = px + eDir.x * eLen;
      const tipY = py + eDir.y * eLen;
      ctx.strokeStyle = Q >= 0 ? '#c084fc' : '#818cf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Arrowhead
      const headLen = 6;
      const angle = Math.atan2(eDir.y, eDir.x) * Math.sign(Q);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - headLen * Math.cos(angle - 0.4), tipY - headLen * Math.sin(angle - 0.4));
      ctx.lineTo(tipX - headLen * Math.cos(angle + 0.4), tipY - headLen * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fillStyle = Q >= 0 ? '#c084fc' : '#818cf8';
      ctx.fill();

      // Normal vector (shorter, gray)
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + p.nx * 18, py + p.ny * 18);
      ctx.stroke();
    }

    // Center charge
    ctx.beginPath();
    ctx.arc(CX, CY, 16, 0, 2 * Math.PI);
    ctx.fillStyle = Q >= 0 ? '#a855f7' : '#c4b5fd';
    ctx.fill();
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Q >= 0 ? '+' : '\u2212', CX, CY);

    // Info
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Gauss\'s Law: \u03A6 = Q/\u03B5\u2080', W / 2, 10);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = '13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Q = ${Q >= 0 ? '+' : ''}${Q.toFixed(1)}`, 14, H - 60);
    ctx.fillText(`\u03A6 = Q/\u03B5\u2080 = ${Q >= 0 ? '+' : ''}${Q.toFixed(1)}`, 14, H - 40);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText('Flux is independent of surface shape!', 14, H - 20);

    animRef.current = requestAnimationFrame(draw);
  }, [Q, shape]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">Q:</label>
          <RangeInput
            min={-3}
            max={3}
            step={0.1}
            value={Q}
            onChange={(e) => setQ(Number(e.target.value))}
            className="flex-1 min-w-[120px]"
          />
          <span className="text-sm font-mono text-purple-400 w-12 text-right">
            {Q >= 0 ? '+' : ''}{Q.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-foreground/80">Surface:</span>
          {(['sphere', 'cylinder', 'cube'] as const).map((s) => (
            <ToggleButton
              pressed={shape === s}
              onPressedChange={() => setShape(s)}
              size="default"
              key={s}
            >
              {s}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          The total electric flux through any closed surface equals Q/&#949;&#8320;, regardless of the surface shape. Purple arrows show E-field; gray arrows show outward normals.
        </p>
      </div>
    </div>
  );
}
