'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * Animate the blow-up of a nodal cubic y² = x²(x+1) at the origin.
 * As parameter t goes from 0 to 1, the node separates into two branches
 * and the exceptional divisor (a circle) appears.
 */
export function BlowupAnimator({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [blowupT, setBlowupT] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const blowupTRef = useRef(blowupT);
  const isAnimatingRef = useRef(isAnimating);
  useEffect(() => { blowupTRef.current = blowupT; }, [blowupT]);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2, cy = h / 2;
    const scale = 80;
    const t = blowupTRef.current;

    const toSx = (x: number) => cx + x * scale;
    const toSy = (y: number) => cy - y * scale;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let x = -4; x <= 4; x++) {
      ctx.beginPath(); ctx.moveTo(toSx(x), 0); ctx.lineTo(toSx(x), h); ctx.stroke();
    }
    for (let y = -3; y <= 3; y++) {
      ctx.beginPath(); ctx.moveTo(0, toSy(y)); ctx.lineTo(w, toSy(y)); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

    // Draw the curve: y² = x²(x+1)
    // With blow-up parameter t, the branches separate:
    // The strict transform in the blow-up is smooth.
    // We interpolate between singular and resolved.

    ctx.lineWidth = 2.5;
    const step = 0.005;

    // Upper branch
    ctx.strokeStyle = '#8b5cf6';
    ctx.beginPath();
    let started = false;
    for (let x = -1; x <= 3; x += step) {
      const rhs = x * x * (x + 1);
      if (rhs < 0) { started = false; continue; }
      let y = Math.sqrt(rhs);

      // Apply blow-up transformation: separate branches near origin
      const dist = Math.sqrt(x * x + y * y);
      const separation = t * 0.3 * Math.exp(-dist * dist * 2);
      y += separation;

      const sx = toSx(x);
      const sy = toSy(y);
      if (sy < 0 || sy > h || sx < 0 || sx > w) { started = false; continue; }
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Lower branch
    ctx.strokeStyle = '#8b5cf6';
    ctx.beginPath();
    started = false;
    for (let x = -1; x <= 3; x += step) {
      const rhs = x * x * (x + 1);
      if (rhs < 0) { started = false; continue; }
      let y = -Math.sqrt(rhs);

      const dist = Math.sqrt(x * x + y * y);
      const separation = t * 0.3 * Math.exp(-dist * dist * 2);
      y -= separation;

      const sx = toSx(x);
      const sy = toSy(y);
      if (sy < 0 || sy > h || sx < 0 || sx > w) { started = false; continue; }
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Exceptional divisor: a circle that appears at the origin during blow-up
    if (t > 0.01) {
      const radius = t * 0.5 * scale;
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.globalAlpha = Math.min(1, t * 3);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Label
      ctx.fillStyle = '#f97316';
      ctx.font = '11px monospace';
      ctx.fillText('E (exceptional divisor)', cx + radius + 8, cy - 4);
      ctx.globalAlpha = 1;
    }

    // Singular point or resolved marker
    if (t < 0.1) {
      // Node at origin
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.font = '11px monospace';
      ctx.fillText('node (singular)', cx + 10, cy - 8);
    }

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText('y² = x²(x+1)', 12, 24);
    ctx.fillText(`blow-up: t = ${t.toFixed(2)}`, 12, 44);

    if (t > 0.9) {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('RESOLVED — branches separated', 12, 64);
    }
  }, []);

  // Animation loop
  useEffect(() => {
    const render = () => {
      if (isAnimatingRef.current) {
        const newT = Math.min(1, blowupTRef.current + 0.008);
        blowupTRef.current = newT;
        setBlowupT(newT);
        if (newT >= 1) setIsAnimating(false);
      }
      draw();
      animRef.current = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Blow-up parameter: {blowupT.toFixed(2)}
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.005}
            value={blowupT}
            onChange={(e) => { setBlowupT(Number(e.target.value)); setIsAnimating(false); }}
            className="w-full"
          />
        </div>
        <ActionButton
          primary
          size="default"
          onClick={() => { setBlowupT(0); setIsAnimating(true); }}
        >
          Animate blow-up
        </ActionButton>
        <ActionButton onClick={() => { setBlowupT(0); setIsAnimating(false); }} size="default">
          Reset
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={600}
        height={450}
        className="w-full rounded-lg border border-border"
      />

      <div className="flex gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-violet-500" />
          <span className="text-muted-foreground">Strict transform (curve branches)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-orange-500" />
          <span className="text-muted-foreground">Exceptional divisor E ≅ P¹</span>
        </div>
      </div>
    </div>
  );
}
