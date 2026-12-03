'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * P¹ Gluing Animator
 *
 * Shows the projective line P¹ as two copies of A¹ = Spec(k[t])
 * glued along A¹ \ {0} = Spec(k[t, t⁻¹]) via the transition function t ↦ 1/t.
 */
export function P1GluingAnimator({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [glueT, setGlueT] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const glueTRef = useRef(glueT);
  const isAnimatingRef = useRef(isAnimating);
  useEffect(() => { glueTRef.current = glueT; }, [glueT]);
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

    const t = glueTRef.current;
    const cy = h * 0.5;

    if (t < 0.3) {
      // Phase 1: Two separate lines
      const lineLen = w * 0.35;

      // U₀ = Spec(k[t])
      const u0x = w * 0.25 - lineLen / 2;
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(u0x, cy);
      ctx.lineTo(u0x + lineLen, cy);
      ctx.stroke();

      // Zero point on U₀
      ctx.beginPath();
      ctx.arc(u0x + lineLen * 0.3, cy, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#f43f5e';
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.font = '11px monospace';
      ctx.fillText('0', u0x + lineLen * 0.3 - 3, cy + 22);

      // Infinity point on U₀ (will be glued)
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.fillText('→ ∞', u0x + lineLen + 4, cy + 4);

      // U₁ = Spec(k[s]), s = 1/t
      const u1x = w * 0.75 - lineLen / 2;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(u1x, cy);
      ctx.lineTo(u1x + lineLen, cy);
      ctx.stroke();

      // Zero point on U₁
      ctx.beginPath();
      ctx.arc(u1x + lineLen * 0.7, cy, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#22d3ee';
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.font = '11px monospace';
      ctx.fillText('0', u1x + lineLen * 0.7 - 3, cy + 22);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.fillText('∞ ←', u1x - 28, cy + 4);

      // Labels
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('U₀ = Spec(k[t])', u0x, cy - 30);
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('U₁ = Spec(k[s])', u1x, cy - 30);

      // Overlap region highlight
      const overlapStart0 = u0x + lineLen * 0.5;
      const overlapEnd0 = u0x + lineLen;
      const overlapStart1 = u1x;
      const overlapEnd1 = u1x + lineLen * 0.5;

      ctx.fillStyle = '#fbbf2420';
      ctx.fillRect(overlapStart0, cy - 15, overlapEnd0 - overlapStart0, 30);
      ctx.fillRect(overlapStart1, cy - 15, overlapEnd1 - overlapStart1, 30);

      // Transition function label
      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px monospace';
      ctx.fillText('s = 1/t', w * 0.48, cy - 45);
      ctx.strokeStyle = '#fbbf2480';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(overlapEnd0, cy - 20);
      ctx.quadraticCurveTo(w * 0.5, cy - 50, overlapStart1, cy - 20);
      ctx.stroke();
      ctx.setLineDash([]);

    } else {
      // Phase 2: Glued into a circle (P¹)
      const radius = 100;
      const cx = w * 0.5;

      // Draw P¹ as a circle
      // U₀ covers top half (everything except south pole = ∞ in U₀)
      // U₁ covers bottom half (everything except north pole = ∞ in U₁)
      ctx.lineWidth = 4;

      // U₀ arc (top, rose)
      ctx.strokeStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, -Math.PI * 0.85, Math.PI * 0.85, false);
      ctx.stroke();

      // U₁ arc (bottom, cyan) — drawn in reverse to show overlap
      ctx.strokeStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, Math.PI * 0.15, Math.PI * 1.85, false);
      ctx.stroke();

      // Overlap regions (yellow tint)
      ctx.strokeStyle = '#fbbf2480';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, -Math.PI * 0.15, Math.PI * 0.15, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, Math.PI * 0.85, Math.PI * 1.15, false);
      ctx.stroke();

      // Special points
      // "0 in U₀" = north pole
      const northX = cx, northY = cy - radius;
      ctx.beginPath();
      ctx.arc(northX, northY, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#f43f5e';
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.font = '11px monospace';
      ctx.fillText('t = 0', northX + 12, northY + 4);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.fillText('(s = ∞)', northX + 12, northY + 18);

      // "0 in U₁" = south pole
      const southX = cx, southY = cy + radius;
      ctx.beginPath();
      ctx.arc(southX, southY, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#22d3ee';
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.font = '11px monospace';
      ctx.fillText('s = 0', southX + 12, southY + 4);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.fillText('(t = ∞)', southX + 12, southY + 18);

      // Labels
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('P¹', cx - 8, cy + 4);

      ctx.fillStyle = '#f43f5e';
      ctx.font = '11px monospace';
      ctx.fillText('U₀', cx + radius + 15, cy - 30);
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('U₁', cx - radius - 30, cy + 35);
    }

    // Phase label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    if (t < 0.3) {
      ctx.fillText('Two affine lines, not yet glued', 10, 24);
    } else {
      ctx.fillText('P¹ = U₀ ∪ U₁, glued via s = 1/t', 10, 24);
    }
  }, []);

  // Animation
  useEffect(() => {
    let animId: number;
    const animate = () => {
      if (isAnimatingRef.current) {
        const newT = Math.min(1, glueTRef.current + 0.005);
        glueTRef.current = newT;
        setGlueT(newT);
        if (newT >= 1) setIsAnimating(false);
      }
      draw();
      animId = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(animId);
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Gluing: {glueT < 0.3 ? 'Separate' : 'Glued'} ({(glueT * 100).toFixed(0)}%)
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.005}
            value={glueT}
            onChange={(e) => { setGlueT(Number(e.target.value)); setIsAnimating(false); }}
            className="w-full"
          />
        </div>
        <ActionButton primary size="default" onClick={() => { setGlueT(0); setIsAnimating(true); }}>
          Animate gluing
        </ActionButton>
        <ActionButton onClick={() => { setGlueT(0); setIsAnimating(false); }} size="default">
          Reset
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={650}
        height={400}
        className="w-full rounded-lg border border-border"
      />

      <div className="flex gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-rose-500" />
          <span className="text-muted-foreground">U₀ = Spec(k[t]) — covers everything except ∞</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-400" />
          <span className="text-muted-foreground">U₁ = Spec(k[s]) — covers everything except 0</span>
        </div>
      </div>
    </div>
  );
}
