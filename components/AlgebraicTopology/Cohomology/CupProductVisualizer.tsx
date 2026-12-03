'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Zap } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

type HighlightState = 'none' | 'alpha' | 'beta' | 'cup';

const CANVAS_W = 340;
const CANVAS_H = 340;

/**
 * Demo 2: Cup Product Visualizer
 * Side-by-side comparison: Torus T^2 vs S^1 v S^1 v S^2.
 * Same homology groups, different cup product structure!
 */
export function CupProductVisualizer() {
  const torusCanvasRef = useRef<HTMLCanvasElement>(null);
  const wedgeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [highlight, setHighlight] = useState<HighlightState>('none');
  const [animPhase, setAnimPhase] = useState(0);
  const animRef = useRef<number>(0);

  // Continuous animation
  useEffect(() => {
    const start = performance.now();
    const animate = (now: number) => {
      setAnimPhase(((now - start) % 4000) / 4000);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  // Draw Torus
  useEffect(() => {
    const canvas = torusCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    // Draw torus as a square with identifications
    const sqSize = 180;
    const sqX = cx - sqSize / 2;
    const sqY = cy - sqSize / 2;

    // Fill
    ctx.fillStyle = 'rgba(244, 63, 94, 0.06)';
    ctx.fillRect(sqX, sqY, sqSize, sqSize);

    // Grid lines (faint)
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.08)';
    ctx.lineWidth = 0.5;
    for (let i = 1; i < 4; i++) {
      const frac = i / 4;
      ctx.beginPath();
      ctx.moveTo(sqX + frac * sqSize, sqY);
      ctx.lineTo(sqX + frac * sqSize, sqY + sqSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sqX, sqY + frac * sqSize);
      ctx.lineTo(sqX + sqSize, sqY + frac * sqSize);
      ctx.stroke();
    }

    // Border with identification arrows
    ctx.lineWidth = 2;

    // Top & bottom (same direction - 'a' cycle)
    const aColor = highlight === 'alpha' || highlight === 'cup' ? '#e11d48' : 'rgba(225, 29, 72, 0.4)';
    const aWidth = highlight === 'alpha' || highlight === 'cup' ? 4 : 2;
    ctx.strokeStyle = aColor;
    ctx.lineWidth = aWidth;
    // Top
    ctx.beginPath();
    ctx.moveTo(sqX, sqY);
    ctx.lineTo(sqX + sqSize, sqY);
    ctx.stroke();
    // Bottom
    ctx.beginPath();
    ctx.moveTo(sqX, sqY + sqSize);
    ctx.lineTo(sqX + sqSize, sqY + sqSize);
    ctx.stroke();
    // Arrows
    drawArrow(ctx, sqX + sqSize / 2 - 10, sqY, sqX + sqSize / 2 + 10, sqY, aColor);
    drawArrow(ctx, sqX + sqSize / 2 - 10, sqY + sqSize, sqX + sqSize / 2 + 10, sqY + sqSize, aColor);

    // Left & right (same direction - 'b' cycle)
    const bColor = highlight === 'beta' || highlight === 'cup' ? '#3b82f6' : 'rgba(59, 130, 246, 0.4)';
    const bWidth = highlight === 'beta' || highlight === 'cup' ? 4 : 2;
    ctx.strokeStyle = bColor;
    ctx.lineWidth = bWidth;
    // Left
    ctx.beginPath();
    ctx.moveTo(sqX, sqY);
    ctx.lineTo(sqX, sqY + sqSize);
    ctx.stroke();
    // Right
    ctx.beginPath();
    ctx.moveTo(sqX + sqSize, sqY);
    ctx.lineTo(sqX + sqSize, sqY + sqSize);
    ctx.stroke();
    // Arrows
    drawArrow(ctx, sqX, sqY + sqSize / 2 - 10, sqX, sqY + sqSize / 2 + 10, bColor);
    drawArrow(ctx, sqX + sqSize, sqY + sqSize / 2 - 10, sqX + sqSize, sqY + sqSize / 2 + 10, bColor);

    // Alpha cocycle (horizontal line across the square)
    if (highlight === 'alpha' || highlight === 'cup') {
      const yy = sqY + sqSize * 0.5;
      ctx.beginPath();
      ctx.moveTo(sqX, yy);
      ctx.lineTo(sqX + sqSize, yy);
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = 'bold 14px serif';
      ctx.fillStyle = '#e11d48';
      ctx.textAlign = 'right';
      ctx.fillText('\u03B1', sqX - 8, yy + 5);
    }

    // Beta cocycle (vertical line across the square)
    if (highlight === 'beta' || highlight === 'cup') {
      const xx = sqX + sqSize * 0.5;
      ctx.beginPath();
      ctx.moveTo(xx, sqY);
      ctx.lineTo(xx, sqY + sqSize);
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = 'bold 14px serif';
      ctx.fillStyle = '#3b82f6';
      ctx.textAlign = 'center';
      ctx.fillText('\u03B2', xx, sqY - 8);
    }

    // Cup product intersection point
    if (highlight === 'cup') {
      const ix = sqX + sqSize * 0.5;
      const iy = sqY + sqSize * 0.5;
      const pulse = 8 + Math.sin(animPhase * Math.PI * 2) * 4;

      ctx.beginPath();
      ctx.arc(ix, iy, pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.4)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ix, iy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rays
      for (let a = 0; a < 6; a++) {
        const angle = (a / 6) * Math.PI * 2 + animPhase * Math.PI * 2;
        const rr = 12 + animPhase * 6;
        ctx.beginPath();
        ctx.moveTo(ix + Math.cos(angle) * 6, iy + Math.sin(angle) * 6);
        ctx.lineTo(ix + Math.cos(angle) * rr, iy + Math.sin(angle) * rr);
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.6 - animPhase * 0.3})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Labels
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
    ctx.textAlign = 'center';
    ctx.fillText('a', sqX + sqSize / 2, sqY - 16);
    ctx.fillText('b', sqX - 16, sqY + sqSize / 2 + 5);

    // Title
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#e11d48';
    ctx.textAlign = 'center';
    ctx.fillText('Torus T\u00B2', cx, h - 16);
  }, [highlight, animPhase]);

  // Draw Wedge Sum
  useEffect(() => {
    const canvas = wedgeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2 - 10;

    // Draw S^1 v S^1 v S^2 as two circles and a sphere touching at a point
    const r1 = 50;
    const baseY = cy + 20;

    // First S^1 (left loop)
    const circColor1 = highlight === 'alpha' || highlight === 'cup' ? '#e11d48' : 'rgba(225, 29, 72, 0.4)';
    ctx.beginPath();
    ctx.arc(cx - 55, baseY, r1, 0, Math.PI * 2);
    ctx.strokeStyle = circColor1;
    ctx.lineWidth = highlight === 'alpha' || highlight === 'cup' ? 4 : 2;
    ctx.stroke();

    if (highlight === 'alpha' || highlight === 'cup') {
      ctx.font = 'bold 14px serif';
      ctx.fillStyle = '#e11d48';
      ctx.textAlign = 'center';
      ctx.fillText('\u03B1', cx - 55, baseY);
    }

    // Second S^1 (right loop)
    const circColor2 = highlight === 'beta' || highlight === 'cup' ? '#3b82f6' : 'rgba(59, 130, 246, 0.4)';
    ctx.beginPath();
    ctx.arc(cx + 55, baseY, r1, 0, Math.PI * 2);
    ctx.strokeStyle = circColor2;
    ctx.lineWidth = highlight === 'beta' || highlight === 'cup' ? 4 : 2;
    ctx.stroke();

    if (highlight === 'beta' || highlight === 'cup') {
      ctx.font = 'bold 14px serif';
      ctx.fillStyle = '#3b82f6';
      ctx.textAlign = 'center';
      ctx.fillText('\u03B2', cx + 55, baseY);
    }

    // S^2 (sphere above, drawn as filled circle with shading)
    const sphR = 35;
    const sphY = cy - 60;

    const grad = ctx.createRadialGradient(cx - 8, sphY - 8, 2, cx, sphY, sphR);
    grad.addColorStop(0, 'rgba(168, 85, 247, 0.25)');
    grad.addColorStop(1, 'rgba(168, 85, 247, 0.05)');
    ctx.beginPath();
    ctx.arc(cx, sphY, sphR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '12px serif';
    ctx.fillStyle = 'rgba(168, 85, 247, 0.8)';
    ctx.textAlign = 'center';
    ctx.fillText('S\u00B2', cx, sphY + 4);

    // Wedge point
    ctx.beginPath();
    ctx.arc(cx, baseY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Line connecting sphere to wedge point
    ctx.beginPath();
    ctx.moveTo(cx, sphY + sphR);
    ctx.lineTo(cx, baseY - 5);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cup product result: show big red X when in cup mode
    if (highlight === 'cup') {
      // No intersection possible - loops live in different circles
      ctx.font = 'bold 48px sans-serif';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.6)';
      ctx.textAlign = 'center';
      ctx.fillText('0', cx, baseY + r1 + 40);

      ctx.font = '12px sans-serif';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.8)';
      ctx.fillText('\u03B1 \u222A \u03B2 = 0', cx, baseY + r1 + 56);
    }

    // Title
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#7c3aed';
    ctx.textAlign = 'center';
    ctx.fillText('S\u00B9 \u2228 S\u00B9 \u2228 S\u00B2', cx, h - 16);
  }, [highlight, animPhase]);

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <ToggleButton
          pressed={highlight === 'alpha'}
          onPressedChange={() => setHighlight(highlight === 'alpha' ? 'none' : 'alpha')}
        >
          Show &alpha;
        </ToggleButton>
        <ToggleButton
          pressed={highlight === 'beta'}
          onPressedChange={() => setHighlight(highlight === 'beta' ? 'none' : 'beta')}
          tone="blue"
        >
          Show &beta;
        </ToggleButton>
        <ToggleButton
          pressed={highlight === 'cup'}
          onPressedChange={() => setHighlight(highlight === 'cup' ? 'none' : 'cup')}
          tone="amber"
        >
          <Zap className="inline w-3 h-3 mr-1" />
          Cup product &alpha; &cup; &beta;
        </ToggleButton>
      </div>

      {/* Split-screen canvases */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
          <canvas
            ref={torusCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full"
          />
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg overflow-hidden">
          <canvas
            ref={wedgeCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full"
          />
        </div>
      </div>

      {/* Comparison table */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card rounded-lg p-4 shadow-sm">
          <div className="text-sm font-semibold text-module mb-2">Torus T&sup2;</div>
          <table className="w-full text-xs">
            <tbody>
              <tr>
                <td className="py-1 text-muted-foreground">H⁰</td>
                <td className="py-1 font-mono text-foreground/80">ℤ</td>
              </tr>
              <tr>
                <td className="py-1 text-muted-foreground">H&sup1;</td>
                <td className="py-1 font-mono text-foreground/80">ℤ &oplus; ℤ</td>
              </tr>
              <tr>
                <td className="py-1 text-muted-foreground">H&sup2;</td>
                <td className="py-1 font-mono text-foreground/80">ℤ</td>
              </tr>
              <tr>
                <td className="py-1 text-muted-foreground">&alpha; &cup; &beta;</td>
                <td className={`py-1 font-mono font-bold ${highlight === 'cup' ? 'text-yellow-500' : 'text-foreground/80'}`}>
                  &ne; 0 (generates H&sup2;)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="bg-card rounded-lg p-4 shadow-sm">
          <div className="text-sm font-semibold text-purple-600 dark:text-purple-400 mb-2">S&sup1; &or; S&sup1; &or; S&sup2;</div>
          <table className="w-full text-xs">
            <tbody>
              <tr>
                <td className="py-1 text-muted-foreground">H⁰</td>
                <td className="py-1 font-mono text-foreground/80">ℤ</td>
              </tr>
              <tr>
                <td className="py-1 text-muted-foreground">H&sup1;</td>
                <td className="py-1 font-mono text-foreground/80">ℤ &oplus; ℤ</td>
              </tr>
              <tr>
                <td className="py-1 text-muted-foreground">H&sup2;</td>
                <td className="py-1 font-mono text-foreground/80">ℤ</td>
              </tr>
              <tr>
                <td className="py-1 text-muted-foreground">&alpha; &cup; &beta;</td>
                <td className={`py-1 font-mono font-bold ${highlight === 'cup' ? 'text-red-500' : 'text-foreground/80'}`}>
                  = 0 (trivial!)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Dramatic comparison banner */}
      {highlight === 'cup' && (
        <div className="mt-4 bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 text-center">
          <p className="text-sm font-semibold text-yellow-700 dark:text-yellow-300">
            Same homology groups &mdash; different cup products!
          </p>
          <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
            The cup product detects that the torus has its two loops &ldquo;linked&rdquo; &mdash;
            they intersect in a point. In the wedge sum, the loops live in separate circles and cannot interact.
          </p>
        </div>
      )}
    </div>
  );
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number,
  x2: number, y2: number,
  color: string
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len === 0) return;
  const ux = dx / len;
  const uy = dy / len;
  const size = 6;

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - ux * size + uy * size * 0.5, y2 - uy * size - ux * size * 0.5);
  ctx.lineTo(x2 - ux * size - uy * size * 0.5, y2 - uy * size + ux * size * 0.5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
