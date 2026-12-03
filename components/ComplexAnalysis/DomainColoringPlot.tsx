'use client';

import React, { useRef, useEffect, useState } from 'react';
import {
  Complex,
  pixelToComplex,
  complexToRGB,
  PlotBounds,
  DomainColoringOptions,
} from '@/lib/complex';

interface DomainColoringPlotProps {
  fn: (z: Complex) => Complex;
  width?: number;
  height?: number;
  bounds?: PlotBounds;
  options?: DomainColoringOptions;
  showAxes?: boolean;
  onHover?: (z: Complex | null, fz: Complex | null) => void;
}

/**
 * Domain coloring visualization for complex functions
 * Color hue = phase (argument), Color brightness = magnitude
 */
export function DomainColoringPlot({
  fn,
  width = 500,
  height = 500,
  bounds = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 },
  options = {},
  showAxes = true,
  onHover,
}: DomainColoringPlotProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ z: Complex; fz: Complex } | null>(null);

  // Render the domain coloring
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsRendering(true);

    // Use setTimeout to allow UI to update
    const renderTimeout = setTimeout(() => {
      renderDomainColoring(ctx, fn, width, height, bounds, options);

      if (showAxes) {
        drawAxes(ctx, width, height, bounds);
      }

      setIsRendering(false);
    }, 10);

    return () => clearTimeout(renderTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fn, width, height, bounds.xMin, bounds.xMax, bounds.yMin, bounds.yMax, options.phaseOnly, options.logScale, showAxes]);

  // Handle mouse move
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const z = pixelToComplex(px, py, bounds, { width, height });

    try {
      const fz = fn(z);
      setHoverInfo({ z, fz });
      if (onHover) {
        onHover(z, fz);
      }
    } catch {
      setHoverInfo(null);
      if (onHover) {
        onHover(z, null);
      }
    }
  };

  const handleMouseLeave = () => {
    setHoverInfo(null);
    if (onHover) {
      onHover(null, null);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="border-2 border-border rounded-lg cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />
        {isRendering && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg">
            <div className="text-white font-semibold">Rendering...</div>
          </div>
        )}
      </div>

      {/* Hover info */}
      {hoverInfo && (
        <div className="text-xs font-mono text-foreground/80 bg-secondary px-3 py-2 rounded">
          <span className="font-semibold">z =</span> {hoverInfo.z.re.toFixed(3)} +{' '}
          {hoverInfo.z.im.toFixed(3)}i
          <span className="ml-4 font-semibold">f(z) =</span> {hoverInfo.fz.re.toFixed(3)} +{' '}
          {hoverInfo.fz.im.toFixed(3)}i
        </div>
      )}
    </div>
  );
}

/**
 * Render domain coloring to canvas
 */
function renderDomainColoring(
  ctx: CanvasRenderingContext2D,
  fn: (z: Complex) => Complex,
  width: number,
  height: number,
  bounds: PlotBounds,
  options: DomainColoringOptions
) {
  const imageData = ctx.createImageData(width, height);
  const data = imageData.data;

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const z = pixelToComplex(px, py, bounds, { width, height });

      let rgb: [number, number, number];
      try {
        const fz = fn(z);
        rgb = complexToRGB(fz, options);
      } catch {
        // If function evaluation fails, show black
        rgb = [0, 0, 0];
      }

      const idx = (py * width + px) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Draw coordinate axes
 */
function drawAxes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bounds: PlotBounds
) {
  const { xMin, xMax, yMin, yMax } = bounds;

  // Calculate pixel coordinates of axes
  const xRange = xMax - xMin;
  const yRange = yMax - yMin;

  const zeroX = ((0 - xMin) / xRange) * width;
  const zeroY = ((yMax - 0) / yRange) * height;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1;

  // Draw horizontal axis (Re)
  if (zeroY >= 0 && zeroY <= height) {
    ctx.beginPath();
    ctx.moveTo(0, zeroY);
    ctx.lineTo(width, zeroY);
    ctx.stroke();
  }

  // Draw vertical axis (Im)
  if (zeroX >= 0 && zeroX <= width) {
    ctx.beginPath();
    ctx.moveTo(zeroX, 0);
    ctx.lineTo(zeroX, height);
    ctx.stroke();
  }
}
