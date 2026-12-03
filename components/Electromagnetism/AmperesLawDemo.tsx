'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

interface Wire {
  x: number;
  y: number;
  current: number; // positive = out of screen (dot), negative = into screen (cross)
  label: string;
}

const WIRES: Wire[] = [
  { x: 200, y: 180, current: 3, label: 'I₁ = 3A (out)' },
  { x: 400, y: 180, current: -2, label: 'I₂ = 2A (in)' },
  { x: 300, y: 300, current: 5, label: 'I₃ = 5A (out)' },
  { x: 500, y: 280, current: -1, label: 'I₄ = 1A (in)' },
];

interface LoopPreset {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const LOOP_PRESETS: LoopPreset[] = [
  { label: 'Enclose I₁ only', x: 140, y: 120, w: 120, h: 120 },
  { label: 'Enclose I₁ & I₂', x: 130, y: 120, w: 340, h: 120 },
  { label: 'Enclose I₁, I₂ & I₃', x: 130, y: 110, w: 340, h: 240 },
  { label: 'Enclose all four', x: 130, y: 110, w: 440, h: 240 },
];

const MU_0 = 4 * Math.PI * 1e-7;
const W = 700;
const H = 440;

export function AmperesLawDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const loop = LOOP_PRESETS[presetIdx];

    // Draw B-field circles around each wire (faint)
    for (const wire of WIRES) {
      for (let r = 20; r <= 80; r += 20) {
        ctx.beginPath();
        ctx.arc(wire.x, wire.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = wire.current > 0 ? 'rgba(168,130,255,0.12)' : 'rgba(255,130,168,0.12)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    // Draw Amperian loop (dashed purple)
    ctx.setLineDash([8, 5]);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(loop.x, loop.y, loop.w, loop.h);
    ctx.setLineDash([]);

    // Label loop
    ctx.fillStyle = '#a78bfa';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Amperian Loop', loop.x + 4, loop.y - 6);

    // Direction arrows on loop
    const arrowPts = [
      { x: loop.x + loop.w / 2, y: loop.y, dx: 6, dy: 0 },
      { x: loop.x + loop.w, y: loop.y + loop.h / 2, dx: 0, dy: 6 },
      { x: loop.x + loop.w / 2, y: loop.y + loop.h, dx: -6, dy: 0 },
      { x: loop.x, y: loop.y + loop.h / 2, dx: 0, dy: -6 },
    ];
    ctx.fillStyle = '#a78bfa';
    for (const ap of arrowPts) {
      ctx.beginPath();
      ctx.moveTo(ap.x + ap.dx * 1.5, ap.y + ap.dy * 1.5);
      ctx.lineTo(ap.x - ap.dx + ap.dy * 0.7, ap.y - ap.dy - ap.dx * 0.7);
      ctx.lineTo(ap.x - ap.dx - ap.dy * 0.7, ap.y - ap.dy + ap.dx * 0.7);
      ctx.closePath();
      ctx.fill();
    }

    // Draw wires
    let enclosedSum = 0;
    for (const wire of WIRES) {
      const enclosed =
        wire.x > loop.x &&
        wire.x < loop.x + loop.w &&
        wire.y > loop.y &&
        wire.y < loop.y + loop.h;

      if (enclosed) enclosedSum += wire.current;

      // Wire circle
      ctx.beginPath();
      ctx.arc(wire.x, wire.y, 18, 0, Math.PI * 2);
      ctx.fillStyle = enclosed ? '#7c3aed' : '#1e1b4b';
      ctx.fill();
      ctx.strokeStyle = enclosed ? '#a78bfa' : '#4c1d95';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Dot or cross
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      if (wire.current > 0) {
        // Dot (out of screen)
        ctx.beginPath();
        ctx.arc(wire.x, wire.y, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Cross (into screen)
        ctx.beginPath();
        ctx.moveTo(wire.x - 6, wire.y - 6);
        ctx.lineTo(wire.x + 6, wire.y + 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(wire.x + 6, wire.y - 6);
        ctx.lineTo(wire.x - 6, wire.y + 6);
        ctx.stroke();
      }

      // Wire label
      ctx.fillStyle = enclosed ? '#c4b5fd' : '#6b7280';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(wire.label, wire.x, wire.y + 34);
    }

    // Compute result
    const lineIntegral = MU_0 * enclosedSum;

    // Info panel
    ctx.fillStyle = 'rgba(15,10,40,0.85)';
    ctx.fillRect(20, H - 110, 660, 95);
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, H - 110, 660, 95);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, "Ampere's Law:  \u222E B \u00B7 dl = \u03BC\u2080 \u00D7 I_enclosed", 36, H - 82);

    ctx.font = '13px monospace';
    ctx.fillStyle = '#a78bfa';
    fillMathText(ctx, `I_enclosed = ${enclosedSum >= 0 ? '+' : ''}${enclosedSum} A`, 36, H - 58);
    ctx.fillText(
      `\u222E B \u00B7 dl = \u03BC\u2080 \u00D7 (${enclosedSum}) = ${lineIntegral.toExponential(3)} T\u00B7m`,
      36,
      H - 38
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(
      'Only wires enclosed by the loop contribute to the line integral.',
      36,
      H - 18
    );

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("Ampere's Law — Cross-Section View", W / 2, 24);
  }, [presetIdx]);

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
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">Loop position:</span>
          {LOOP_PRESETS.map((lp, i) => (
            <ToggleButton pressed={i === presetIdx} onPressedChange={() => setPresetIdx(i)} key={i}>
              {lp.label}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          The dashed purple rectangle is the Amperian loop. Wires shown as circles with a dot
          (current out of screen) or cross (current into screen). Only enclosed currents contribute
          to the line integral.
        </p>
      </div>
    </div>
  );
}
