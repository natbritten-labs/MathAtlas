'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';

interface Point {
  x: number;
  y: number;
}

/**
 * Demo 4: The Rubber Sheet Analogy
 * Interactive demonstration of allowed deformations
 */
export function RubberSheet() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPoint, setDragPoint] = useState<Point | null>(null);
  const [deformations, setDeformations] = useState<Point[]>([]);

  const gridSize = 20;
  const canvasWidth = 400;
  const canvasHeight = 300;

  // Reset deformations
  const handleReset = () => {
    setDeformations([]);
    setDragPoint(null);
  };

  // Apply deformation based on drag points
  const applyDeformation = useCallback((x: number, y: number): Point => {
    let newX = x;
    let newY = y;

    deformations.forEach((point) => {
      const dx = x - point.x;
      const dy = y - point.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const influence = Math.max(0, 1 - distance / 100);

      // Simple deformation: pull towards drag point
      newX += influence * (point.x - x) * 0.3;
      newY += influence * (point.y - y) * 0.3;
    });

    return { x: newX, y: newY };
  }, [deformations]);

  // Draw grid with deformations
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw deformed grid
    ctx.strokeStyle = '#8B5CF6';
    ctx.lineWidth = 2;

    // Vertical lines
    for (let x = 0; x <= canvasWidth; x += gridSize) {
      ctx.beginPath();
      for (let y = 0; y <= canvasHeight; y += 5) {
        const deformedX = applyDeformation(x, y).x;
        const deformedY = applyDeformation(x, y).y;

        if (y === 0) {
          ctx.moveTo(deformedX, deformedY);
        } else {
          ctx.lineTo(deformedX, deformedY);
        }
      }
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = 0; y <= canvasHeight; y += gridSize) {
      ctx.beginPath();
      for (let x = 0; x <= canvasWidth; x += 5) {
        const deformedX = applyDeformation(x, y).x;
        const deformedY = applyDeformation(x, y).y;

        if (x === 0) {
          ctx.moveTo(deformedX, deformedY);
        } else {
          ctx.lineTo(deformedX, deformedY);
        }
      }
      ctx.stroke();
    }

    // Draw circle on the grid
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;
    const radius = 60;

    for (let angle = 0; angle <= Math.PI * 2; angle += 0.1) {
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      const deformed = applyDeformation(x, y);

      if (angle === 0) {
        ctx.moveTo(deformed.x, deformed.y);
      } else {
        ctx.lineTo(deformed.x, deformed.y);
      }
    }
    ctx.closePath();
    ctx.stroke();

    // Draw deformation points
    deformations.forEach((point) => {
      ctx.fillStyle = '#8B5CF6';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw drag point
    if (dragPoint) {
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(dragPoint.x, dragPoint.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [deformations, dragPoint, applyDeformation]);

  // Mouse event handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setIsDragging(true);
    setDragPoint({ x, y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setDragPoint({ x, y });
  };

  const handleMouseUp = () => {
    if (isDragging && dragPoint) {
      setDeformations([...deformations, dragPoint]);
      setDragPoint(null);
    }
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    setDragPoint(null);
  };

  return (
    <div>
      {/* Interactive Canvas */}
      <div className="mb-6 flex justify-center">
        <div className="relative bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-4 border-2 border-primary/30">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            className="cursor-crosshair bg-card rounded"
            aria-label="Interactive rubber sheet deformation grid"
          />
        </div>
      </div>

      {/* Reset Button */}
      <div className="flex justify-center">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-primary/90 dark:bg-purple-500 dark:hover:bg-purple-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Grid
        </button>
      </div>

    </div>
  );
}
