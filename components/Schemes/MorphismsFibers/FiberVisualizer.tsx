'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Fiber Visualizer
 *
 * Shows fibers of the projection from the parabola y = x² to the y-axis.
 * - y > 0: fiber = two points (±√y)
 * - y = 0: fiber = one fat point (scheme-theoretic double point)
 * - y < 0: no real points, but the fiber is Spec C, one point with residue field C
 */
export function FiberVisualizer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [baseY, setBaseY] = useState(1.0);
  const [isAnimating, setIsAnimating] = useState(true);

  const baseYRef = useRef(baseY);
  const isAnimatingRef = useRef(isAnimating);
  useEffect(() => { baseYRef.current = baseY; }, [baseY]);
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

    // Layout: curve on left, base on right
    const curveW = w * 0.6;
    const baseX = w * 0.78;
    const scale = 70;

    const curveCx = curveW * 0.5;
    const curveCy = h * 0.55;

    const toSx = (x: number) => curveCx + x * scale;
    const toSy = (y: number) => curveCy - y * scale;

    // Divider
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(curveW + 20, 0);
    ctx.lineTo(curveW + 20, h);
    ctx.stroke();

    // --- LEFT: Parabola y = x² ---

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(toSx(i), 0); ctx.lineTo(toSx(i), h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, toSy(i)); ctx.lineTo(curveW, toSy(i)); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(0, curveCy); ctx.lineTo(curveW, curveCy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(curveCx, 0); ctx.lineTo(curveCx, h); ctx.stroke();

    // Parabola
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let px = 0; px < curveW; px++) {
      const x = (px - curveCx) / scale;
      const y = x * x;
      const sy = toSy(y);
      if (sy < -20 || sy > h + 20) continue;
      if (px === 0) ctx.moveTo(px, sy);
      else ctx.lineTo(px, sy);
    }
    ctx.stroke();

    // Fiber line (horizontal at y = baseY)
    const fiberSy = toSy(baseYRef.current);
    if (fiberSy > 0 && fiberSy < h) {
      ctx.strokeStyle = '#f4364850';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, fiberSy);
      ctx.lineTo(curveW, fiberSy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Fiber points
    const by = baseYRef.current;
    if (by > 0.01) {
      // Two points
      const sqrtY = Math.sqrt(by);
      const p1x = toSx(sqrtY);
      const p2x = toSx(-sqrtY);

      for (const px of [p1x, p2x]) {
        ctx.beginPath();
        ctx.arc(px, fiberSy, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#f43f5e';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.fillStyle = '#f43f5e';
      ctx.font = '10px monospace';
      ctx.fillText(`x = ±${sqrtY.toFixed(2)}`, p1x + 10, fiberSy - 10);
    } else if (Math.abs(by) < 0.01) {
      // Fat point at origin
      const ox = toSx(0);
      const oy = toSy(0);

      // Fat point glow
      const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, 20);
      grad.addColorStop(0, '#fbbf2460');
      grad.addColorStop(1, '#fbbf2400');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ox, oy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px monospace';
      ctx.fillText('fat point!', ox + 14, oy - 6);
      ctx.font = '9px monospace';
      ctx.fillText('(multiplicity 2)', ox + 14, oy + 8);
    }
    // by < 0: no real points, nothing to draw

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText('X: y = x²', 10, 24);
    ctx.fillText('π: (x, y) ↦ y', 10, 40);

    // --- RIGHT: Base (y-axis) ---
    const baseTop = 40;
    const baseBottom = h - 40;
    const baseMid = (baseTop + baseBottom) / 2;

    // Base line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(baseX, baseTop);
    ctx.lineTo(baseX, baseBottom);
    ctx.stroke();

    // Tick marks
    for (let y = -2; y <= 3; y++) {
      const tickY = baseMid - y * scale * 0.6;
      if (tickY < baseTop || tickY > baseBottom) continue;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(baseX - 5, tickY);
      ctx.lineTo(baseX + 5, tickY);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '9px monospace';
      ctx.fillText(String(y), baseX + 10, tickY + 3);
    }

    // Current base point
    const basePtY = baseMid - by * scale * 0.6;
    ctx.beginPath();
    ctx.arc(baseX, basePtY, 8, 0, Math.PI * 2);
    ctx.fillStyle = by > 0.01 ? '#f43f5e' : Math.abs(by) < 0.01 ? '#fbbf24' : '#64748b';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Fiber description
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px monospace';
    const descX = baseX + 25;

    if (by > 0.01) {
      ctx.fillStyle = '#f43f5e';
      ctx.fillText('Fiber = 2 points', descX, basePtY + 4);
    } else if (Math.abs(by) < 0.01) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('Fiber = fat point', descX, basePtY - 4);
      ctx.font = '9px monospace';
      ctx.fillText('(scheme sees tangency!)', descX, basePtY + 10);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillText('No real points: fiber = Spec C', descX, basePtY + 4);
    }

    // Base label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText('Y = A¹', baseX - 15, baseTop - 10);
    ctx.fillText('(base)', baseX - 15, baseTop + 4);

    // Connection arrow
    ctx.strokeStyle = '#f4364850';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(curveCx + 40, fiberSy);
    ctx.lineTo(baseX - 15, basePtY);
    ctx.stroke();
    ctx.setLineDash([]);
  }, []);

  // Animation
  useEffect(() => {
    let animId: number;
    let time = 0;
    const animate = () => {
      if (isAnimatingRef.current) {
        time += 0.008;
        const newY = 2 * Math.sin(time) - 0.3;
        baseYRef.current = newY;
        setBaseY(newY);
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
            Base point y = {baseY.toFixed(2)}
          </label>
          <RangeInput
            min={-1.5}
            max={3}
            step={0.01}
            value={baseY}
            onChange={(e) => { setBaseY(Number(e.target.value)); setIsAnimating(false); }}
            className="w-full"
          />
        </div>
        <ToggleButton pressed={isAnimating} onPressedChange={() => setIsAnimating(!isAnimating)}>
          {isAnimating ? 'Pause' : 'Animate'}
        </ToggleButton>
      </div>

      <canvas
        ref={canvasRef}
        width={700}
        height={450}
        className="w-full rounded-lg border border-border"
      />

      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="bg-primary/10 rounded-md p-3 border border-primary/30">
          <span className="font-mono text-module">y &gt; 0:</span>
          <span className="text-module ml-1">2 points (±√y)</span>
        </div>
        <div className="bg-amber-50 dark:bg-amber-950 rounded-md p-3 border border-amber-200 dark:border-amber-800">
          <span className="font-mono text-amber-700 dark:text-amber-300">y = 0:</span>
          <span className="text-amber-600 dark:text-amber-400 ml-1">fat point (mult 2)</span>
        </div>
        <div className="bg-muted/50 rounded-md p-3 border border-border">
          <span className="font-mono text-foreground/80">y &lt; 0:</span>
          <span className="text-muted-foreground ml-1">no real points: Spec C</span>
        </div>
      </div>
    </div>
  );
}
