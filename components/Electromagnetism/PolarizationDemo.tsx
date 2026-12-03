'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 460;

type PolarizationMode = 'linear' | 'circular' | 'elliptical';

export function PolarizationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const [mode, setMode] = useState<PolarizationMode>('linear');
  const [ellipticity, setEllipticity] = useState<number>(0.5);
  const [rightHanded, setRightHanded] = useState<boolean>(true);

  const draw = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    const dpr = window.devicePixelRatio || 1;
    const canvas = ctx.canvas;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const omega = 0.03;
    const phase = omega * t;
    const dir = rightHanded ? 1 : -1;

    // Left panel: end-on view of E-field tip
    const leftCx = W * 0.25;
    const leftCy = H * 0.5;
    const radius = 80;

    // Compute E-tip based on mode
    const ratioY = mode === 'linear' ? 0 : mode === 'circular' ? 1 : ellipticity;
    const ex = Math.cos(phase);
    const ey = dir * ratioY * Math.sin(phase);

    // Draw axes for end-on view
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftCx - radius - 20, leftCy);
    ctx.lineTo(leftCx + radius + 20, leftCy);
    ctx.moveTo(leftCx, leftCy - radius - 20);
    ctx.lineTo(leftCx, leftCy + radius + 20);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Ex', leftCx + radius + 30, leftCy + 4);
    ctx.fillText('Ey', leftCx, leftCy - radius - 25);

    // Draw trace (recent history)
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const traceSteps = 200;
    for (let i = 0; i <= traceSteps; i++) {
      const tp = phase - (traceSteps - i) * omega;
      const tx = Math.cos(tp) * radius;
      const ty = -dir * ratioY * Math.sin(tp) * radius;
      if (i === 0) ctx.moveTo(leftCx + tx, leftCy + ty);
      else ctx.lineTo(leftCx + tx, leftCy + ty);
    }
    ctx.stroke();

    // Draw current E-field arrow
    const tipX = leftCx + ex * radius;
    const tipY = leftCy - ey * radius;
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(leftCx, leftCy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Arrowhead
    const angle = Math.atan2(leftCy - tipY, tipX - leftCx);
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - 10 * Math.cos(angle - 0.3), tipY + 10 * Math.sin(angle - 0.3));
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - 10 * Math.cos(angle + 0.3), tipY + 10 * Math.sin(angle + 0.3));
    ctx.stroke();

    // Dot at tip
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4, 0, 2 * Math.PI);
    ctx.fillStyle = '#a855f7';
    ctx.fill();

    // Rotation indicator for circular/elliptical
    if (ratioY > 0.1) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      const rr = radius + 15;
      ctx.beginPath();
      ctx.arc(leftCx, leftCy, rr, rightHanded ? 0 : Math.PI, rightHanded ? Math.PI * 1.5 : Math.PI * 2.5);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rightHanded ? 'RH' : 'LH', leftCx, leftCy + rr + 15);
    }

    // Right panel: side view of 3D wave
    const rStart = W * 0.48;
    const rEnd = W - 30;
    const rLen = rEnd - rStart;
    const rMidY = H * 0.5;
    const waveAmp = 70;
    const k = 2 * Math.PI / 150;

    // z-axis
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rStart, rMidY);
    ctx.lineTo(rEnd, rMidY);
    ctx.stroke();

    // E vertical component
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= rLen; i += 2) {
      const z = rStart + i;
      const val = waveAmp * Math.cos(k * i - phase);
      const y = rMidY - val;
      if (i === 0) ctx.moveTo(z, y);
      else ctx.lineTo(z, y);
    }
    ctx.stroke();

    // E horizontal component (perspective tilt)
    if (ratioY > 0.05) {
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= rLen; i += 2) {
        const z = rStart + i;
        const val = waveAmp * ratioY * dir * Math.sin(k * i - phase) * 0.35;
        const y = rMidY + val;
        if (i === 0) ctx.moveTo(z, y);
        else ctx.lineTo(z, y);
      }
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('End-on View (looking along z)', leftCx, 22);
    ctx.fillText('Side View (wave along z)', (rStart + rEnd) / 2, 22);

    const modeLabel = mode === 'linear' ? 'Linear Polarization' :
      mode === 'circular' ? 'Circular Polarization' : 'Elliptical Polarization';
    ctx.fillStyle = '#a855f7';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(modeLabel, W / 2, H - 10);
  }, [mode, ellipticity, rightHanded]);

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
          <span className="text-sm font-medium text-foreground/80">Mode:</span>
          {(['linear', 'circular', 'elliptical'] as const).map((m) => (
            <ToggleButton
              pressed={mode === m}
              onPressedChange={() => setMode(m)}
              size="default"
              key={m}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setRightHanded((r) => !r)} size="default">
            {rightHanded ? 'Right-Handed' : 'Left-Handed'}
          </ActionButton>
        </div>
        {mode === 'elliptical' && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-foreground/80">
              Ellipticity: {ellipticity.toFixed(2)}
            </span>
            <RangeInput
              min={0}
              max={1}
              step={0.01}
              value={ellipticity}
              onChange={(e) => setEllipticity(Number(e.target.value))}
              className="flex-1"
            />
            <span className="text-xs text-gray-500">0 = linear, 1 = circular</span>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          The left view shows the E-field tip trace as seen looking along the propagation direction.
          Toggle rotation direction and polarization mode to explore different states.
        </p>
      </div>
    </div>
  );
}
