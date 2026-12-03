'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

export function DragonCurve() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [iterations, setIterations] = useState(12);
  const [colorMode, setColorMode] = useState<'gradient' | 'direction'>('gradient');

  const size = 600;

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, size, size);

    // Generate dragon curve sequence using L-system
    // Rules: F -> F+G, G -> F-G
    // + = turn right, - = turn left
    let sequence = 'F';
    for (let i = 0; i < iterations; i++) {
      let newSequence = '';
      for (const char of sequence) {
        if (char === 'F') {
          newSequence += 'F+G';
        } else if (char === 'G') {
          newSequence += 'F-G';
        } else {
          newSequence += char;
        }
      }
      sequence = newSequence;
    }

    // Calculate bounds first
    let x = 0;
    let y = 0;
    let angle = 0;
    let minX = 0, maxX = 0, minY = 0, maxY = 0;

    for (const char of sequence) {
      if (char === 'F' || char === 'G') {
        x += Math.cos(angle);
        y += Math.sin(angle);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      } else if (char === '+') {
        angle += Math.PI / 2;
      } else if (char === '-') {
        angle -= Math.PI / 2;
      }
    }

    // Calculate scaling
    const padding = 40;
    const curveWidth = maxX - minX;
    const curveHeight = maxY - minY;
    const scaleX = (size - 2 * padding) / curveWidth;
    const scaleY = (size - 2 * padding) / curveHeight;
    const scale = Math.min(scaleX, scaleY);

    const offsetX = padding - minX * scale + (size - 2 * padding - curveWidth * scale) / 2;
    const offsetY = padding - minY * scale + (size - 2 * padding - curveHeight * scale) / 2;

    // Draw the curve
    x = 0;
    y = 0;
    angle = 0;
    let step = 0;
    const totalSteps = sequence.replace(/[+-]/g, '').length;

    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    let prevX = offsetX + x * scale;
    let prevY = offsetY + y * scale;

    for (const char of sequence) {
      if (char === 'F' || char === 'G') {
        x += Math.cos(angle);
        y += Math.sin(angle);

        const currX = offsetX + x * scale;
        const currY = offsetY + y * scale;

        // Color based on mode
        let hue;
        if (colorMode === 'gradient') {
          hue = 160 + (step / totalSteps) * 60;
        } else {
          // Color by direction
          const dir = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          hue = (dir / (2 * Math.PI)) * 360;
        }

        ctx.strokeStyle = `hsl(${hue}, 70%, 50%)`;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(currX, currY);
        ctx.stroke();

        prevX = currX;
        prevY = currY;
        step++;
      } else if (char === '+') {
        angle += Math.PI / 2;
      } else if (char === '-') {
        angle -= Math.PI / 2;
      }
    }

    // Info
    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Iteration: ${iterations}`, 10, 20);
    ctx.fillText(`Segments: ${totalSteps.toLocaleString()}`, 10, 35);
    ctx.fillText(`Dimension: 2 (space-filling!)`, 10, 50);
  }, [iterations, colorMode]);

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
            min={1}
            max={16}
            value={iterations}
            onChange={(e) => setIterations(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Color mode */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Color Mode
          </label>
          <div className="flex gap-2">
            <ToggleButton
              pressed={colorMode === 'gradient'}
              onPressedChange={() => setColorMode('gradient')}
              tone="emerald"
              size="default"
            >
              Gradient
            </ToggleButton>
            <ToggleButton
              pressed={colorMode === 'direction'}
              onPressedChange={() => setColorMode('direction')}
              tone="emerald"
              size="default"
            >
              Direction
            </ToggleButton>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          The <strong>Dragon Curve</strong> can be made by folding a strip of
          paper in half repeatedly, then unfolding at 90° angles. It tiles the
          plane and has fractal dimension 2!
        </p>
      </div>
    </div>
  );
}
