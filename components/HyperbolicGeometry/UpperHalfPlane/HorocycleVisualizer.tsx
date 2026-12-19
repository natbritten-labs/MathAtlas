'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { UpperHalfPlanePoint } from '@/lib/hyperbolic-geometry';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 450;

const VIEW_X_MIN = -5;
const VIEW_X_MAX = 5;
const VIEW_Y_MAX = 5;

function toCanvas(p: UpperHalfPlanePoint): [number, number] {
  const px = ((p.x - VIEW_X_MIN) / (VIEW_X_MAX - VIEW_X_MIN)) * WIDTH;
  const py = HEIGHT - (p.y / VIEW_Y_MAX) * HEIGHT;
  return [px, py];
}

function fromCanvasX(cx: number): number {
  return VIEW_X_MIN + (cx / WIDTH) * (VIEW_X_MAX - VIEW_X_MIN);
}

type CurveMode = 'horocycle' | 'equidistant';

export function HorocycleVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [idealX, setIdealX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [mode, setMode] = useState<CurveMode>('horocycle');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // --- Background ---
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // --- Faint grid ---
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 0.5;
    for (let yVal = 1; yVal < VIEW_Y_MAX; yVal++) {
      const [, gy] = toCanvas({ x: 0, y: yVal });
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(WIDTH, gy);
      ctx.stroke();
    }
    for (let xVal = Math.ceil(VIEW_X_MIN); xVal <= VIEW_X_MAX; xVal++) {
      const [gx] = toCanvas({ x: xVal, y: 0 });
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, HEIGHT);
      ctx.stroke();
    }

    // --- x-axis boundary ---
    const [, boundaryY] = toCanvas({ x: 0, y: 0 });
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, boundaryY);
    ctx.lineTo(WIDTH, boundaryY);
    ctx.stroke();

    const [idealCanvasX] = toCanvas({ x: idealX, y: 0 });

    if (mode === 'horocycle') {
      drawHorocycles(ctx, idealX);
    } else {
      drawEquidistantCurves(ctx, idealX, idealCanvasX, boundaryY);
    }

    // --- Ideal point marker ---
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(idealCanvasX, boundaryY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Label
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`\u03BE = ${idealX.toFixed(1)}`, idealCanvasX, boundaryY + 20);
    ctx.textAlign = 'left';

    // --- Info overlay ---
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 240, 50, 6);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px monospace';
    if (mode === 'horocycle') {
      ctx.fillText('Horocycles at ideal point \u03BE', 16, 24);
      ctx.fillStyle = '#818cf8';
      ctx.fillText('Circles tangent to boundary', 16, 40);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('("circles of infinite radius")', 16, 52);
    } else {
      ctx.fillText('Equidistant curves', 16, 24);
      ctx.fillStyle = '#34d399';
      ctx.fillText('Constant distance from vertical', 16, 40);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('geodesic through \u03BE', 16, 52);
    }

    // Drag instruction
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(WIDTH - 230, 8, 222, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText('Drag the amber point on boundary', WIDTH - 222, 26);
  }, [idealX, mode]);

  function drawHorocycles(
    ctx: CanvasRenderingContext2D,
    xi: number
  ) {
    // Horocycles tangent to x-axis at (xi, 0):
    // They are Euclidean circles of radius r centered at (xi, r).
    // In UHP coords: center=(xi, r), Euclidean radius r.
    const radii = [0.15, 0.35, 0.6, 1.0, 1.5, 2.2, 3.2];

    radii.forEach((r, i) => {
      const center: UpperHalfPlanePoint = { x: xi, y: r };
      const [ccx, ccy] = toCanvas(center);
      const rPixels = (r / VIEW_Y_MAX) * HEIGHT;

      const alpha = 0.7 - i * 0.07;
      ctx.strokeStyle = `rgba(129, 140, 248, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ccx, ccy, rPixels, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Also draw horizontal horocycles (horocycles at the point at infinity)
    const hHeights = [0.5, 1.0, 2.0, 3.5];
    hHeights.forEach((h, i) => {
      const [, hy] = toCanvas({ x: 0, y: h });
      const alpha = 0.25 - i * 0.04;
      ctx.strokeStyle = `rgba(251, 191, 36, ${Math.max(0.08, alpha)})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, hy);
      ctx.lineTo(WIDTH, hy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      ctx.fillStyle = `rgba(251, 191, 36, ${Math.max(0.3, alpha + 0.15)})`;
      ctx.font = '10px monospace';
      ctx.fillText(`y = ${h}`, WIDTH - 50, hy - 4);
    });

    // Faint label for horizontal horocycles
    ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.font = '10px monospace';
    ctx.fillText('horocycles at \u221E', WIDTH - 110, 18);
  }

  function drawEquidistantCurves(
    ctx: CanvasRenderingContext2D,
    xi: number,
    idealCX: number,
    boundaryY: number
  ) {
    // The vertical geodesic through xi is x = xi.
    // Equidistant curves from x = xi are Euclidean lines through (xi, 0)
    // making a constant angle with the vertical.
    // In UHP these appear as rays from (xi, 0) at various angles.

    // Draw the reference geodesic (vertical line)
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(idealCX, 0);
    ctx.lineTo(idealCX, boundaryY);
    ctx.stroke();

    ctx.fillStyle = '#f87171';
    ctx.font = '10px monospace';
    ctx.fillText('geodesic', idealCX + 6, 20);

    // Equidistant curves: for a vertical geodesic x = xi, the loci at
    // constant hyperbolic distance d are Euclidean lines (rays from boundary)
    // making angle theta with the vertical, where sinh(d) = |tan(theta)|.
    // These appear as Euclidean lines through (xi, 0): x = xi + y * tan(theta).
    const angles = [15, 30, 45, 60, 72];

    angles.forEach((deg, i) => {
      const theta = (deg * Math.PI) / 180;
      const tanTheta = Math.tan(theta);
      const d = Math.asinh(Math.abs(tanTheta));

      const alpha = 0.7 - i * 0.1;
      ctx.strokeStyle = `rgba(52, 211, 153, ${alpha})`;
      ctx.lineWidth = 1.5;

      // Draw both sides
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        const yBottom = 0.01;
        const yTop = VIEW_Y_MAX;
        const xBottom = xi + sign * yBottom * tanTheta;
        const xTop = xi + sign * yTop * tanTheta;
        const [x1, y1] = toCanvas({ x: xBottom, y: yBottom });
        const [x2, y2] = toCanvas({ x: xTop, y: yTop });
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Label the distance
      const labelY = 2.0;
      const labelX = xi + labelY * tanTheta;
      if (labelX < VIEW_X_MAX - 0.3) {
        const [lx, ly] = toCanvas({ x: labelX, y: labelY });
        ctx.fillStyle = `rgba(52, 211, 153, ${Math.max(0.4, alpha)})`;
        ctx.font = '10px monospace';
        ctx.fillText(`d=${d.toFixed(2)}`, lx + 4, ly - 4);
      }
    });
  }

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;

      // Check if near boundary
      const [, boundaryY] = toCanvas({ x: 0, y: 0 });
      if (Math.abs(cy - boundaryY) < 20) {
        setIsDragging(true);
        setIdealX(fromCanvasX(cx));
      }
    },
    [],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDragging) return;
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const cx = (e.clientX - rect.left) * scaleX;
      setIdealX(fromCanvasX(cx));
    },
    [isDragging],
  );

  useTouchAsMouse(canvasRef, { held: () => isDragging });

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-gray-800">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-grab"
          style={{ imageRendering: 'auto' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <ToggleButton pressed={mode === 'horocycle'} onPressedChange={() => setMode('horocycle')}>
            Horocycles
          </ToggleButton>
          <ToggleButton
            pressed={mode === 'equidistant'}
            onPressedChange={() => setMode('equidistant')}
            tone="emerald"
          >
            Equidistant Curves
          </ToggleButton>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <span className="font-mono text-amber-400">{'\u03BE'} = {idealX.toFixed(1)}</span>
          <RangeInput
            min={VIEW_X_MIN + 0.5}
            max={VIEW_X_MAX - 0.5}
            step={0.1}
            value={idealX}
            onChange={(e) => setIdealX(parseFloat(e.target.value))}
            className="w-36"
          />
        </label>
      </div>

      <div className="bg-gray-800/60 rounded-lg p-4 text-sm">
        {mode === 'horocycle' ? (
          <p className="text-gray-300">
            <strong className="text-indigo-400">Horocycles</strong> are curves
            that are orthogonal to every geodesic converging to the ideal point.
            They can be thought of as &quot;circles centered at infinity.&quot;
            In the upper half-plane, horocycles at a finite boundary point{' '}
            <span className="font-mono text-amber-400">{'\u03BE'}</span> are
            Euclidean circles tangent to the x-axis at{' '}
            <span className="font-mono text-amber-400">{'\u03BE'}</span>.
            Horocycles at{' '}
            <span className="font-mono text-amber-400">{'\u221E'}</span>{' '}
            (dashed amber) are horizontal lines y = const.
          </p>
        ) : (
          <p className="text-gray-300">
            <strong className="text-emerald-400">Equidistant curves</strong>{' '}
            are the locus of points at constant hyperbolic distance from a
            geodesic. Unlike horocycles, they are <em>not</em> geodesics
            themselves. For a vertical geodesic x ={' '}
            <span className="font-mono text-amber-400">{'\u03BE'}</span>, the
            equidistant curves are Euclidean lines through (
            <span className="font-mono text-amber-400">{'\u03BE'}</span>, 0)
            at constant angle from the vertical.
          </p>
        )}
      </div>
    </div>
  );
}
