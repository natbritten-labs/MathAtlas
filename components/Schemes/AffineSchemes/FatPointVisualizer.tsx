'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Fat Point Visualizer
 *
 * Compares Spec(k[x]/(x)) = reduced point vs Spec(k[x]/(x²)) = fat point.
 * The fat point remembers a tangent direction — a morphism from the fat point
 * to a curve Y is exactly a point of Y plus a tangent vector.
 */
// Curve: a cubic y = x³ - x (defined outside component to avoid recreation)
const curveY = (x: number) => x * x * x - x;
const curveDY = (x: number) => 3 * x * x - 1;

export function FatPointVisualizer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [curveT, setCurveT] = useState(0.3);
  const [showFat, setShowFat] = useState(true);
  const [isAnimating, setIsAnimating] = useState(true);

  const curveRef = useRef(curveT);
  const isAnimatingRef = useRef(isAnimating);
  const showFatRef = useRef(showFat);
  useEffect(() => { curveRef.current = curveT; }, [curveT]);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);
  useEffect(() => { showFatRef.current = showFat; }, [showFat]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.55, cy = h * 0.5;
    const scale = 80;
    const fat = showFatRef.current;

    const toSx = (x: number) => cx + x * scale;
    const toSy = (y: number) => cy - y * scale;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(toSx(i), 0); ctx.lineTo(toSx(i), h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, toSy(i)); ctx.lineTo(w, toSy(i)); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

    // Curve
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = 0; px < w; px++) {
      const x = (px - cx) / scale;
      const y = curveY(x);
      const sy = toSy(y);
      if (sy < -50 || sy > h + 50) continue;
      if (px === 0) ctx.moveTo(px, sy);
      else ctx.lineTo(px, sy);
    }
    ctx.stroke();

    // Point on curve
    const t = curveRef.current;
    const ptX = t * 3 - 1.5;
    const ptY = curveY(ptX);
    const sx = toSx(ptX);
    const sy = toSy(ptY);

    // Fat point: tangent direction
    if (fat) {
      const dy = curveDY(ptX);
      const tangentLen = 50;
      const tangentDx = tangentLen / Math.sqrt(1 + dy * dy);
      const tangentDy = dy * tangentDx;

      // Tangent line (full)
      ctx.strokeStyle = '#f4364830';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx - tangentDx * 3, sy + tangentDy * 3);
      ctx.lineTo(sx + tangentDx * 3, sy - tangentDy * 3);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tangent arrow
      ctx.strokeStyle = '#f43648';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + tangentDx, sy - tangentDy);
      ctx.stroke();

      // Arrowhead
      const angle = Math.atan2(-tangentDy, tangentDx);
      ctx.beginPath();
      ctx.moveTo(sx + tangentDx, sy - tangentDy);
      ctx.lineTo(
        sx + tangentDx - 8 * Math.cos(angle - 0.4),
        sy - tangentDy + 8 * Math.sin(angle - 0.4)
      );
      ctx.moveTo(sx + tangentDx, sy - tangentDy);
      ctx.lineTo(
        sx + tangentDx - 8 * Math.cos(angle + 0.4),
        sy - tangentDy + 8 * Math.sin(angle + 0.4)
      );
      ctx.stroke();

      // Fat point glow (epsilon neighborhood)
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 18);
      grad.addColorStop(0, '#f4364840');
      grad.addColorStop(1, '#f4364800');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, 18, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = '#f43648';
      ctx.font = '11px monospace';
      ctx.fillText('Spec(k[ε]/(ε²))', sx + tangentDx + 8, sy - tangentDy - 4);
      ctx.fillText('= point + tangent', sx + tangentDx + 8, sy - tangentDy + 10);
    }

    // Point dot
    ctx.beginPath();
    ctx.arc(sx, sy, fat ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left panel: comparison
    const panelX = 10, panelY = 20, panelW = 180;

    ctx.fillStyle = '#1e1b3080';
    ctx.fillRect(panelX, panelY, panelW, 130);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('Reduced point:', panelX + 8, panelY + 20);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText('Spec(k[x]/(x)) = Spec(k)', panelX + 8, panelY + 36);
    ctx.fillText('= just a point', panelX + 8, panelY + 50);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('Fat point:', panelX + 8, panelY + 74);
    ctx.fillStyle = '#f43648';
    ctx.font = '10px monospace';
    ctx.fillText('Spec(k[ε]/(ε²))', panelX + 8, panelY + 90);
    ctx.fillText('= point + tangent dir', panelX + 8, panelY + 104);
    ctx.fillStyle = '#64748b';
    ctx.fillText('ε² = 0 but ε ≠ 0', panelX + 8, panelY + 120);

    // Curve label
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText('Y: y = x³ - x', w - 120, h - 10);
  }, []); // all state read via refs — stable callback

  // Animation
  useEffect(() => {
    let animId: number;
    const animate = () => {
      if (isAnimatingRef.current) {
        const newT = (curveRef.current + 0.002) % 1;
        curveRef.current = newT;
        setCurveT(newT);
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
            Position on curve
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.005}
            value={curveT}
            onChange={(e) => { setCurveT(Number(e.target.value)); setIsAnimating(false); }}
            className="w-full"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input type="checkbox" checked={showFat}
            onChange={(e) => setShowFat(e.target.checked)}
            className="rounded border-gray-300 text-rose-600 focus:ring-rose-500" />
          Show tangent (fat point)
        </label>

        <ToggleButton pressed={isAnimating} onPressedChange={() => setIsAnimating(!isAnimating)}>
          {isAnimating ? 'Pause' : 'Animate'}
        </ToggleButton>
      </div>

      <canvas
        ref={canvasRef}
        width={650}
        height={450}
        className="w-full rounded-lg border border-border"
      />

      <div className="bg-primary/10 rounded-md p-4 border border-primary/30 text-sm text-rose-800 dark:text-rose-200">
        <strong>Why fat points matter:</strong> A morphism from Spec(k[ε]/(ε²)) to a variety Y
        is exactly a point of Y together with a tangent vector at that point. The dual numbers
        k[ε]/(ε²) encode first-order infinitesimal data — the &quot;derivative&quot; of a map —
        in a purely algebraic way. Classical varieties can&apos;t see this; schemes can.
      </div>
    </div>
  );
}
