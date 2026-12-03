'use client';

import React, { useRef, useEffect } from 'react';
import { Complex, complexToPixel, pixelToComplex } from '@/lib/complex';

interface ComplexPlaneProps {
  width?: number;
  height?: number;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  showGrid?: boolean;
  showAxes?: boolean;
  showUnitCircle?: boolean;
  points?: Array<{
    z: Complex;
    color?: string;
    label?: string;
    size?: number;
  }>;
  vectors?: Array<{
    from: Complex;
    to: Complex;
    color?: string;
    label?: string;
    dashed?: boolean;
  }>;
  lines?: Array<{
    from: Complex;
    to: Complex;
    color?: string;
    dashed?: boolean;
  }>;
  circles?: Array<{
    center: Complex;
    radius: number;
    color?: string;
    fill?: boolean;
  }>;
  onHover?: (z: Complex | null) => void;
  onClick?: (z: Complex) => void;
}

/**
 * Base component for rendering the complex plane
 * Provides grid, axes, and geometric primitives
 */
export function ComplexPlane({
  width = 600,
  height = 600,
  xMin = -3,
  xMax = 3,
  yMin = -3,
  yMax = 3,
  showGrid = true,
  showAxes = true,
  showUnitCircle = false,
  points = [],
  vectors = [],
  lines = [],
  circles = [],
  onHover,
  onClick,
}: ComplexPlaneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const bounds = { xMin, xMax, yMin, yMax };
  const canvas = { width, height };

  // Render the plane
  useEffect(() => {
    const canvasElement = canvasRef.current;
    if (!canvasElement) return;

    const ctx = canvasElement.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw grid
    if (showGrid) {
      drawGrid(ctx);
    }

    // Draw axes
    if (showAxes) {
      drawAxes(ctx);
    }

    // Draw unit circle
    if (showUnitCircle) {
      drawUnitCircle(ctx);
    }

    // Draw circles
    circles.forEach((circle) => {
      drawCircle(ctx, circle);
    });

    // Draw lines
    lines.forEach((line) => {
      drawLine(ctx, line.from, line.to, line.color, line.dashed);
    });

    // Draw vectors
    vectors.forEach((vector) => {
      drawVector(ctx, vector);
    });

    // Draw points
    points.forEach((point) => {
      drawPoint(ctx, point);
    });
    // Drawing functions are stable and don't need to be in deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    width,
    height,
    xMin,
    xMax,
    yMin,
    yMax,
    showGrid,
    showAxes,
    showUnitCircle,
    points,
    vectors,
    lines,
    circles,
  ]);

  // Helper: Draw grid
  const drawGrid = (ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
      const pixel = complexToPixel({ re: x, im: 0 }, bounds, canvas);
      ctx.beginPath();
      ctx.moveTo(pixel.x, 0);
      ctx.lineTo(pixel.x, height);
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) {
      const pixel = complexToPixel({ re: 0, im: y }, bounds, canvas);
      ctx.beginPath();
      ctx.moveTo(0, pixel.y);
      ctx.lineTo(width, pixel.y);
      ctx.stroke();
    }
  };

  // Helper: Draw axes
  const drawAxes = (ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;

    // Real axis
    const realAxisY = complexToPixel({ re: 0, im: 0 }, bounds, canvas).y;
    ctx.beginPath();
    ctx.moveTo(0, realAxisY);
    ctx.lineTo(width, realAxisY);
    ctx.stroke();

    // Imaginary axis
    const imagAxisX = complexToPixel({ re: 0, im: 0 }, bounds, canvas).x;
    ctx.beginPath();
    ctx.moveTo(imagAxisX, 0);
    ctx.lineTo(imagAxisX, height);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#374151';
    ctx.font = '14px sans-serif';
    ctx.fillText('Re', width - 25, realAxisY - 10);
    ctx.fillText('Im', imagAxisX + 10, 20);
  };

  // Helper: Draw unit circle
  const drawUnitCircle = (ctx: CanvasRenderingContext2D) => {
    const center = complexToPixel({ re: 0, im: 0 }, bounds, canvas);
    const edgePoint = complexToPixel({ re: 1, im: 0 }, bounds, canvas);
    const radius = edgePoint.x - center.x;

    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  // Helper: Draw point
  const drawPoint = (
    ctx: CanvasRenderingContext2D,
    point: { z: Complex; color?: string; label?: string; size?: number }
  ) => {
    const pixel = complexToPixel(point.z, bounds, canvas);
    const size = point.size || 6;

    ctx.fillStyle = point.color || '#f97316'; // Orange default
    ctx.beginPath();
    ctx.arc(pixel.x, pixel.y, size, 0, 2 * Math.PI);
    ctx.fill();

    // Draw label if provided
    if (point.label) {
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(point.label, pixel.x + 10, pixel.y - 10);
    }
  };

  // Helper: Draw vector (arrow from 'from' to 'to')
  const drawVector = (
    ctx: CanvasRenderingContext2D,
    vector: { from: Complex; to: Complex; color?: string; label?: string; dashed?: boolean }
  ) => {
    const fromPixel = complexToPixel(vector.from, bounds, canvas);
    const toPixel = complexToPixel(vector.to, bounds, canvas);

    ctx.strokeStyle = vector.color || '#3b82f6'; // Blue default
    ctx.lineWidth = 2;

    if (vector.dashed) {
      ctx.setLineDash([5, 5]);
    }

    // Draw line
    ctx.beginPath();
    ctx.moveTo(fromPixel.x, fromPixel.y);
    ctx.lineTo(toPixel.x, toPixel.y);
    ctx.stroke();

    // Draw arrowhead
    const angle = Math.atan2(toPixel.y - fromPixel.y, toPixel.x - fromPixel.x);
    const headLength = 12;

    ctx.fillStyle = vector.color || '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(toPixel.x, toPixel.y);
    ctx.lineTo(
      toPixel.x - headLength * Math.cos(angle - Math.PI / 6),
      toPixel.y - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      toPixel.x - headLength * Math.cos(angle + Math.PI / 6),
      toPixel.y - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();

    ctx.setLineDash([]);

    // Draw label if provided
    if (vector.label) {
      const midX = (fromPixel.x + toPixel.x) / 2;
      const midY = (fromPixel.y + toPixel.y) / 2;
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(vector.label, midX + 5, midY - 5);
    }
  };

  // Helper: Draw line
  const drawLine = (
    ctx: CanvasRenderingContext2D,
    from: Complex,
    to: Complex,
    color?: string,
    dashed?: boolean
  ) => {
    const fromPixel = complexToPixel(from, bounds, canvas);
    const toPixel = complexToPixel(to, bounds, canvas);

    ctx.strokeStyle = color || '#6b7280';
    ctx.lineWidth = 2;

    if (dashed) {
      ctx.setLineDash([5, 5]);
    }

    ctx.beginPath();
    ctx.moveTo(fromPixel.x, fromPixel.y);
    ctx.lineTo(toPixel.x, toPixel.y);
    ctx.stroke();

    ctx.setLineDash([]);
  };

  // Helper: Draw circle
  const drawCircle = (
    ctx: CanvasRenderingContext2D,
    circle: { center: Complex; radius: number; color?: string; fill?: boolean }
  ) => {
    const centerPixel = complexToPixel(circle.center, bounds, canvas);
    const edgePoint = complexToPixel(
      { re: circle.center.re + circle.radius, im: circle.center.im },
      bounds,
      canvas
    );
    const radiusPixels = edgePoint.x - centerPixel.x;

    ctx.strokeStyle = circle.color || '#9ca3af';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(centerPixel.x, centerPixel.y, radiusPixels, 0, 2 * Math.PI);

    if (circle.fill) {
      ctx.fillStyle = circle.color ? `${circle.color}33` : '#9ca3af33'; // 20% opacity
      ctx.fill();
    }

    ctx.stroke();
  };

  // Mouse handlers
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onHover) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const z = pixelToComplex(px, py, bounds, canvas);
    onHover(z);
  };

  const handleMouseLeave = () => {
    if (onHover) {
      onHover(null);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onClick) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const z = pixelToComplex(px, py, bounds, canvas);
    onClick(z);
  };

  return (
    <div className="flex justify-center">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="border-2 border-border rounded-lg bg-card cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
      />
    </div>
  );
}
