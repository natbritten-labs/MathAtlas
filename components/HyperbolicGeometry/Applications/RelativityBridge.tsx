'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { KleinPoint } from '@/lib/hyperbolic-geometry/types';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 550;
const CX = WIDTH / 2;
const CY = 260;
const DISK_RADIUS = 200;

/**
 * Draw the Klein disk boundary.
 */
function drawKleinBoundary(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/**
 * Klein disk to canvas coords.
 */
function kleinToCanvas(p: KleinPoint): { x: number; y: number } {
  return {
    x: CX + p.x * DISK_RADIUS,
    y: CY - p.y * DISK_RADIUS,
  };
}

/**
 * Canvas coords to Klein disk.
 */
function canvasToKlein(cx: number, cy: number): KleinPoint {
  return {
    x: (cx - CX) / DISK_RADIUS,
    y: -(cy - CY) / DISK_RADIUS,
  };
}

/**
 * Relativistic velocity addition in the Klein model.
 * Given v1 and v2 as Klein points (|v| < 1 in units of c),
 * compute the relativistic sum.
 *
 * For collinear velocities along the same direction:
 *   v_rel = (v1 + v2) / (1 + v1*v2)
 *
 * For the general case, we use the Einstein velocity addition formula
 * via the Klein model (Mobius addition in the Beltrami-Klein disk).
 */
function einsteinVelocityAdd(
  v1: KleinPoint,
  v2: KleinPoint
): KleinPoint {
  const v1Mag2 = v1.x * v1.x + v1.y * v1.y;
  const v1Mag = Math.sqrt(v1Mag2);

  if (v1Mag < 1e-10) return v2;

  const gamma = 1 / Math.sqrt(Math.max(1e-12, 1 - v1Mag2));
  const dot = v1.x * v2.x + v1.y * v2.y;

  const denom = 1 + dot;
  if (Math.abs(denom) < 1e-12) return { x: 0, y: 0 };

  // Parallel and perpendicular components
  const factor1 = 1 / denom;
  const factor2 = gamma / (1 + gamma);

  const rx =
    factor1 *
    (v1.x + v2.x / gamma + factor2 * dot * v1.x);
  const ry =
    factor1 *
    (v1.y + v2.y / gamma + factor2 * dot * v1.y);

  // Clamp to inside the disk
  const rMag2 = rx * rx + ry * ry;
  if (rMag2 >= 0.999) {
    const scale = 0.999 / Math.sqrt(rMag2);
    return { x: rx * scale, y: ry * scale };
  }

  return { x: rx, y: ry };
}

/**
 * Compute rapidity (hyperbolic angle) from Klein speed.
 * rapidity = atanh(|v|/c), here |v| is already in units of c.
 */
function rapidity(v: KleinPoint): number {
  const mag = Math.sqrt(v.x * v.x + v.y * v.y);
  if (mag >= 1) return Infinity;
  return Math.atanh(mag);
}

/**
 * Draw an arrow from start to end.
 */
function drawArrow(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: string,
  lineWidth: number
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 2) return;

  const nx = dx / len;
  const ny = dy / len;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;

  // Line
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x - nx * 8, to.y - ny * 8);
  ctx.stroke();

  // Arrowhead
  const headSize = 10;
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(
    to.x - nx * headSize + ny * headSize * 0.4,
    to.y - ny * headSize - nx * headSize * 0.4
  );
  ctx.lineTo(
    to.x - nx * headSize - ny * headSize * 0.4,
    to.y - ny * headSize + nx * headSize * 0.4
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function RelativityBridge() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [v1, setV1] = useState<KleinPoint | null>(null);
  const [v2, setV2] = useState<KleinPoint | null>(null);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    const handler = () => {
      setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    };
    mql.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Fill disk interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();

    // Draw speed-of-light boundary (|v| = c)
    drawKleinBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    // Label the boundary
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('|v| = c', CX + DISK_RADIUS + 20, CY);

    // Origin label
    ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('rest', CX + 5, CY - 5);

    // Origin dot
    ctx.beginPath();
    ctx.arc(CX, CY, 3, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#e2e8f0' : '#374151';
    ctx.fill();

    // Draw v1 arrow (from center)
    if (v1) {
      const v1Canvas = kleinToCanvas(v1);
      drawArrow(ctx, { x: CX, y: CY }, v1Canvas, '#818cf8', 2.5);

      // Label
      const v1Mag = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
      ctx.fillStyle = '#818cf8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `v\u2081 = ${(v1Mag * 100).toFixed(0)}% c`,
        v1Canvas.x + 8,
        v1Canvas.y - 8
      );
    }

    // Draw v2 arrow (from v1 tip, in cyan)
    if (v1 && v2) {
      const v1Canvas = kleinToCanvas(v1);
      // The v2 arrow starts from v1's tip
      const v2End: KleinPoint = {
        x: v1.x + v2.x * 0.5,
        y: v1.y + v2.y * 0.5,
      };
      // Clamp
      const v2EndMag = Math.sqrt(v2End.x * v2End.x + v2End.y * v2End.y);
      let v2EndCanvas: { x: number; y: number };
      if (v2EndMag >= 0.99) {
        const sc = 0.99 / v2EndMag;
        v2EndCanvas = kleinToCanvas({ x: v2End.x * sc, y: v2End.y * sc });
      } else {
        v2EndCanvas = kleinToCanvas(v2End);
      }

      drawArrow(ctx, v1Canvas, v2EndCanvas, '#34d399', 2.5);

      const v2Mag = Math.sqrt(v2.x * v2.x + v2.y * v2.y);
      ctx.fillStyle = '#34d399';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `v\u2082 = ${(v2Mag * 100).toFixed(0)}% c`,
        v2EndCanvas.x + 8,
        v2EndCanvas.y - 8
      );

      // Compute v1 magnitude for display
      const v1Mag = Math.sqrt(v1.x * v1.x + v1.y * v1.y);

      // Compute relativistic sum
      const vRel = einsteinVelocityAdd(v1, v2);
      const vRelCanvas = kleinToCanvas(vRel);
      drawArrow(ctx, { x: CX, y: CY }, vRelCanvas, '#fb923c', 3);

      const vRelMag = Math.sqrt(vRel.x * vRel.x + vRel.y * vRel.y);
      ctx.fillStyle = '#fb923c';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      fillMathText(ctx, `v_{rel} = ${(vRelMag * 100).toFixed(0)}% c`,
        vRelCanvas.x + 8,
        vRelCanvas.y + 16
      );

      // Naive Galilean sum (for comparison)
      const vNaive: KleinPoint = { x: v1.x + v2.x, y: v1.y + v2.y };
      const vNaiveMag = Math.sqrt(vNaive.x * vNaive.x + vNaive.y * vNaive.y);

      // Draw dashed line for Galilean sum (may exit disk)
      const naiveEndX = CX + vNaive.x * DISK_RADIUS;
      const naiveEndY = CY - vNaive.y * DISK_RADIUS;
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(naiveEndX, naiveEndY);
      ctx.stroke();
      ctx.restore();

      // Math display below the disk
      const mathY = CY + DISK_RADIUS + 30;

      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.font = '13px monospace';
      ctx.textAlign = 'left';

      ctx.fillText('Rapidity (hyperbolic angle):', 20, mathY);
      const r1 = rapidity(v1);
      const r2 = rapidity(v2);
      const rRel = rapidity(vRel);

      ctx.fillStyle = '#818cf8';
      ctx.fillText(`\u03C6\u2081 = atanh(${v1Mag.toFixed(3)}) = ${r1.toFixed(3)}`, 30, mathY + 20);
      ctx.fillStyle = '#34d399';
      ctx.fillText(`\u03C6\u2082 = atanh(${v2Mag.toFixed(3)}) = ${r2.toFixed(3)}`, 30, mathY + 38);
      ctx.fillStyle = '#fb923c';
      fillMathText(ctx, `\u03C6\u2081 + \u03C6\u2082 = ${(r1 + r2).toFixed(3)}  |  \u03C6_{rel} = ${rRel.toFixed(3)}`,
        30,
        mathY + 56
      );

      ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
      ctx.font = '11px sans-serif';
      const collinear = Math.abs(v1.x * v2.y - v1.y * v2.x) < 0.05;
      if (collinear) {
        fillMathText(ctx, `Collinear case: v_{rel} = (${v1Mag.toFixed(2)} + ${v2Mag.toFixed(2)}) / (1 + ${v1Mag.toFixed(2)}*${v2Mag.toFixed(2)}) = ${vRelMag.toFixed(3)} < 1 (always!)`,
          30,
          mathY + 78
        );
      }
      ctx.fillText(
        `Galilean sum: ${(vNaiveMag * 100).toFixed(0)}% c (dashed)  |  Relativistic: ${(vRelMag * 100).toFixed(0)}% c (orange, always < c)`,
        30,
        mathY + 96
      );
    }

    // Instructions
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    if (!v1) {
      ctx.fillText('Click inside the disk to set v\u2081 (first velocity)', 12, HEIGHT - 12);
    } else if (!v2) {
      ctx.fillText('Click again to set v\u2082 (second velocity)', 12, HEIGHT - 12);
    }
  }, [v1, v2, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;

      const kp = canvasToKlein(px, py);
      const r2 = kp.x * kp.x + kp.y * kp.y;
      if (r2 >= 0.95) return;

      if (!v1) {
        setV1(kp);
      } else if (!v2) {
        setV2(kp);
      } else {
        // Reset
        setV1(kp);
        setV2(null);
      }
    },
    [v1, v2]
  );

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ imageRendering: 'auto' }}
          onClick={handleClick}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <ActionButton
          onClick={() => {
            setV1(null);
            setV2(null);
          }}
        >
          Clear
        </ActionButton>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3 h-1 rounded bg-indigo-400" />
          v<sub>1</sub>
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3 h-1 rounded bg-green-400" />
          v<sub>2</sub>
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3 h-1 rounded bg-orange-400" />
          v<sub>rel</sub> (relativistic sum)
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3 h-1 rounded bg-gray-400 border-dashed border-t" />
          Galilean sum (may exit disk)
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        The Klein disk represents velocity space where the boundary is the speed
        of light c. Rapidity &phi; = atanh(|v|/c) is the hyperbolic distance
        from the origin. For collinear velocities, rapidity is additive
        (&phi;<sub>1</sub> + &phi;<sub>2</sub> = &phi;<sub>rel</sub>) while
        velocity is not (&mdash; it follows the formula v<sub>rel</sub> =
        (v<sub>1</sub> + v<sub>2</sub>) / (1 + v<sub>1</sub>v<sub>2</sub>/c<sup>2</sup>)).
      </p>
    </div>
  );
}
