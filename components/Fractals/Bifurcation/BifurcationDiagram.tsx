'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  logisticMap,
  lyapunovExponent,
  findPeriod,
  PERIOD_DOUBLING_POINTS,
} from '@/lib/fractals/bifurcation';
import { ActionButton } from '@/components/shared/DemoControls';
import { getCanvasPoint } from '@/lib/canvas-pointer';

export function BifurcationDiagram() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rMin, setRMin] = useState(2.5);
  const [rMax, setRMax] = useState(4.0);
  const [hoveredR, setHoveredR] = useState<number | null>(null);
  const [selectedR, setSelectedR] = useState<number | null>(3.7);
  const [showLyapunov, setShowLyapunov] = useState(false);

  const width = 800;
  const height = 500;

  const renderBifurcation = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, width, height);

    const transient = 500;
    const iterations = 200;

    // Create density map for better visualization
    const density = new Uint32Array(width * height);

    // For each pixel column (r value)
    for (let px = 0; px < width; px++) {
      const r = rMin + (px / width) * (rMax - rMin);

      let x = 0.5;

      // Skip transient
      for (let i = 0; i < transient; i++) {
        x = logisticMap(x, r);
      }

      // Plot attractor points
      for (let i = 0; i < iterations; i++) {
        x = logisticMap(x, r);

        // Map x to pixel y (inverted)
        const py = Math.floor((1 - x) * height);

        if (py >= 0 && py < height) {
          density[py * width + px]++;
        }
      }
    }

    // Find max density for normalization
    let maxDensity = 0;
    for (let i = 0; i < density.length; i++) {
      if (density[i] > maxDensity) maxDensity = density[i];
    }

    // Render with color based on density
    const imageData = ctx.createImageData(width, height);
    for (let i = 0; i < density.length; i++) {
      const d = density[i];
      if (d > 0) {
        // Logarithmic scaling for better visibility
        const intensity = Math.pow(d / maxDensity, 0.3);

        // Emerald/cyan color scheme
        const r = Math.floor(16 + 200 * intensity * 0.3);
        const g = Math.floor(185 + 70 * intensity);
        const b = Math.floor(129 + 100 * intensity);

        imageData.data[i * 4] = r;
        imageData.data[i * 4 + 1] = g;
        imageData.data[i * 4 + 2] = b;
        imageData.data[i * 4 + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Draw Lyapunov exponent if enabled
    if (showLyapunov) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.8)';
      ctx.lineWidth = 1;

      for (let px = 0; px < width; px += 2) {
        const r = rMin + (px / width) * (rMax - rMin);
        const lambda = lyapunovExponent(r, 500);

        // Map Lyapunov exponent to y position
        // lambda in [-3, 1] roughly
        const normalizedLambda = (lambda + 2) / 3;
        const py = height - normalizedLambda * height;

        if (px === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }

      ctx.stroke();

      // Draw zero line (chaos threshold)
      const zeroY = height - (2 / 3) * height;
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(0, zeroY);
      ctx.lineTo(width, zeroY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw selected r vertical line
    if (selectedR !== null && selectedR >= rMin && selectedR <= rMax) {
      const px = ((selectedR - rMin) / (rMax - rMin)) * width;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
    }

    // Draw axes labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`r = ${rMin.toFixed(2)}`, 5, height - 5);
    ctx.textAlign = 'right';
    ctx.fillText(`r = ${rMax.toFixed(2)}`, width - 5, height - 5);
    ctx.textAlign = 'left';
    ctx.fillText('x = 1', 5, 15);
    ctx.fillText('x = 0', 5, height - 20);
  }, [rMin, rMax, selectedR, showLyapunov]);

  useEffect(() => {
    renderBifurcation();
  }, [renderBifurcation]);

  // r at the pointer, read along the axis as drawn (the canvas shrinks on narrow screens).
  const rAtPointer = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x } = getCanvasPoint(e, e.currentTarget);
    const t = Math.min(1, Math.max(0, x / width));
    return rMin + t * (rMax - rMin);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setSelectedR(rAtPointer(e));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setHoveredR(rAtPointer(e));
  };

  const zoomToRegion = (newMin: number, newMax: number) => {
    setRMin(newMin);
    setRMax(newMax);
  };

  const period = selectedR !== null ? findPeriod(selectedR) : null;
  const lambda = selectedR !== null ? lyapunovExponent(selectedR) : null;
  // Zooming changes the view, not the selection, so a selected r can sit outside
  // the range on screen. Say so rather than show a readout with no line to match.
  const selectedOutOfView = selectedR !== null && (selectedR < rMin || selectedR > rMax);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full cursor-crosshair"
        style={{ maxWidth: width }}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoveredR(null)}
        aria-label="Bifurcation diagram of the logistic map"
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Info display */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          {hoveredR !== null && (
            <span className="text-muted-foreground">
              Hover: r = {hoveredR.toFixed(4)}
            </span>
          )}
          {selectedR !== null && (
            <>
              <span className="text-red-500">
                Selected: r = {selectedR.toFixed(4)}
                {selectedOutOfView && <span>, outside this view</span>}
              </span>
              <span className="text-muted-foreground">
                Period: {period === -1 ? 'Chaotic' : period}
              </span>
              <span className="text-muted-foreground">
                λ = {lambda?.toFixed(3)} {lambda !== null && lambda > 0 ? '(chaos)' : '(stable)'}
              </span>
            </>
          )}
        </div>

        {/* Zoom presets */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Zoom to Region
          </label>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => zoomToRegion(2.5, 4.0)} size="default">
              Full View
            </ActionButton>
            <ActionButton onClick={() => zoomToRegion(3.4, 3.7)} size="default">
              Period Doubling
            </ActionButton>
            <ActionButton onClick={() => zoomToRegion(3.56, 3.58)} size="default">
              Feigenbaum Point
            </ActionButton>
            <ActionButton onClick={() => zoomToRegion(3.82, 3.86)} size="default">
              Period-3 Window
            </ActionButton>
            <ActionButton onClick={() => zoomToRegion(3.84, 3.857)} size="default">
              Self-Similarity
            </ActionButton>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showLyapunov}
              onChange={(e) => setShowLyapunov(e.target.checked)}
              className="rounded"
            />
            Show Lyapunov Exponent (λ)
          </label>
        </div>

        {/* Key r values */}
        <div className="text-sm text-muted-foreground">
          <strong>Key values:</strong>{' '}
          r = {PERIOD_DOUBLING_POINTS.r1} (period-2),{' '}
          r ≈ {PERIOD_DOUBLING_POINTS.rInfinity.toFixed(4)} (chaos onset),{' '}
          r ≈ {PERIOD_DOUBLING_POINTS.r3Window} (period-3)
        </div>

        <p className="text-sm text-muted-foreground">
          <strong>Click</strong> to select an r value. The diagram shows stable
          values of x for each r in the logistic map x → rx(1-x). Watch order
          become chaos through <strong>period doubling</strong>.
        </p>
      </div>
    </div>
  );
}
