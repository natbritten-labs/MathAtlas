'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

interface Point {
  x: number;
  y: number;
}

export function KochSnowflake() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [iterations, setIterations] = useState(4);
  const [showMeasurements, setShowMeasurements] = useState(true);

  const size = 600;
  const padding = 50;

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, size, size);

    // Generate Koch curve between two points
    const kochCurve = (p1: Point, p2: Point, depth: number): Point[] => {
      if (depth === 0) {
        return [p1, p2];
      }

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;

      // Divide into thirds
      const a: Point = p1;
      const b: Point = { x: p1.x + dx / 3, y: p1.y + dy / 3 };
      const d: Point = { x: p1.x + (2 * dx) / 3, y: p1.y + (2 * dy) / 3 };
      const e: Point = p2;

      // Create peak (rotate 60 degrees)
      const angle = Math.PI / 3;
      const midDx = d.x - b.x;
      const midDy = d.y - b.y;
      const c: Point = {
        x: b.x + midDx * Math.cos(angle) - midDy * Math.sin(angle),
        y: b.y + midDx * Math.sin(angle) + midDy * Math.cos(angle),
      };

      // Recursively subdivide
      const segment1 = kochCurve(a, b, depth - 1);
      const segment2 = kochCurve(b, c, depth - 1);
      const segment3 = kochCurve(c, d, depth - 1);
      const segment4 = kochCurve(d, e, depth - 1);

      // Combine (removing duplicate points)
      return [
        ...segment1.slice(0, -1),
        ...segment2.slice(0, -1),
        ...segment3.slice(0, -1),
        ...segment4,
      ];
    };

    // Initial triangle vertices
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = (size - 2 * padding) / 2;

    const v1: Point = {
      x: centerX,
      y: centerY - radius,
    };
    const v2: Point = {
      x: centerX - radius * Math.sin((2 * Math.PI) / 3),
      y: centerY - radius * Math.cos((2 * Math.PI) / 3),
    };
    const v3: Point = {
      x: centerX + radius * Math.sin((2 * Math.PI) / 3),
      y: centerY - radius * Math.cos((2 * Math.PI) / 3),
    };

    // Generate snowflake
    const side1 = kochCurve(v1, v2, iterations);
    const side2 = kochCurve(v2, v3, iterations);
    const side3 = kochCurve(v3, v1, iterations);

    const snowflake = [
      ...side1.slice(0, -1),
      ...side2.slice(0, -1),
      ...side3.slice(0, -1),
    ];

    // Draw snowflake
    ctx.beginPath();
    ctx.moveTo(snowflake[0].x, snowflake[0].y);
    for (let i = 1; i < snowflake.length; i++) {
      ctx.lineTo(snowflake[i].x, snowflake[i].y);
    }
    ctx.closePath();

    // Fill with gradient
    const gradient = ctx.createRadialGradient(
      centerX,
      centerY,
      0,
      centerX,
      centerY,
      radius
    );
    gradient.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
    gradient.addColorStop(1, 'rgba(6, 182, 212, 0.1)');
    ctx.fillStyle = gradient;
    ctx.fill();

    // Stroke
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Measurements
    if (showMeasurements) {
      const initialSideLength = radius * Math.sqrt(3);
      const numSegments = Math.pow(4, iterations) * 3;
      const segmentLength = initialSideLength / Math.pow(3, iterations);
      const totalPerimeter = numSegments * segmentLength;

      // Calculate area (Koch snowflake area formula)
      const initialArea = (Math.sqrt(3) / 4) * initialSideLength * initialSideLength;
      const areaMultiplier = 8 / 5; // Limit as iterations → ∞
      const currentArea = initialArea * (1 + (areaMultiplier - 1) * (1 - Math.pow(4 / 9, iterations)));

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';

      const lines = [
        `Iteration: ${iterations}`,
        `Segments: ${numSegments.toLocaleString()}`,
        `Perimeter: ${totalPerimeter.toFixed(1)} (→ ∞)`,
        `Area: ${currentArea.toFixed(1)} (→ finite)`,
        `Dimension: log(4)/log(3) ≈ 1.262`,
      ];

      lines.forEach((line, i) => {
        ctx.fillText(line, 10, 20 + i * 15);
      });
    }
  }, [iterations, showMeasurements]);

  useEffect(() => {
    render();
  }, [render]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="w-full"
        style={{ maxWidth: size }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Iteration control */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Iterations: {iterations}
          </label>
          <RangeInput
            min={0}
            max={6}
            value={iterations}
            onChange={(e) => setIterations(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Show measurements toggle */}
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showMeasurements}
            onChange={(e) => setShowMeasurements(e.target.checked)}
            className="rounded"
          />
          Show Measurements
        </label>

        <p className="text-sm text-muted-foreground">
          The Koch snowflake has <strong>infinite perimeter</strong> but{' '}
          <strong>finite area</strong>. Each iteration replaces every segment
          with 4 segments 1/3 the length - the perimeter grows by 4/3 each time!
        </p>
      </div>
    </div>
  );
}
