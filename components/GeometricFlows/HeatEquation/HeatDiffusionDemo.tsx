'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const NUM_CELLS = 200;
const INITIAL_TEMP = 0.0;

function heatColor(t: number): string {
  // Blue (cold) -> white -> red (hot)
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.5) {
    const ratio = clamped * 2;
    const r = Math.round(30 + ratio * 225);
    const g = Math.round(60 + ratio * 195);
    const b = Math.round(200 + ratio * 55);
    return `rgb(${r},${g},${b})`;
  } else {
    const ratio = (clamped - 0.5) * 2;
    const r = Math.round(255);
    const g = Math.round(255 - ratio * 200);
    const b = Math.round(255 - ratio * 230);
    return `rgb(${r},${g},${b})`;
  }
}

export function HeatDiffusionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const tempRef = useRef<Float64Array>(new Float64Array(NUM_CELLS).fill(INITIAL_TEMP));
  const canvasSizeRef = useRef({ width: 700, height: 400 });

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [periodic, setPeriodic] = useState(false);
  const [, setTick] = useState(0);

  const resetTemp = useCallback(() => {
    tempRef.current = new Float64Array(NUM_CELLS).fill(INITIAL_TEMP);
    setIsPlaying(false);
    setTick((t) => t + 1);
  }, []);

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.floor(rect.width);
        canvasSizeRef.current = { width: w, height: 400 };
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = w;
          canvas.height = 400;
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Click handler — place heat source
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const barTop = 30;
      const barHeight = 80;
      const { width } = canvasSizeRef.current;

      // Check if click is on the bar area
      const cellIndex = Math.floor((x / width) * NUM_CELLS);
      if (cellIndex < 0 || cellIndex >= NUM_CELLS) return;

      const y = e.clientY - rect.top;
      // Allow clicking on bar or graph area
      if (y >= barTop - 10 && y <= barTop + barHeight + 200) {
        // Place a heat source with gaussian spread
        const temp = tempRef.current;
        for (let i = 0; i < NUM_CELLS; i++) {
          const dist = Math.abs(i - cellIndex);
          const addition = Math.exp(-(dist * dist) / 18) * 1.0;
          temp[i] = Math.min(1, temp[i] + addition);
        }
        setTick((t) => t + 1);
      }
    },
    []
  );

  // Right-click handler — place cold source
  const handleContextMenu = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const { width } = canvasSizeRef.current;
      const cellIndex = Math.floor((x / width) * NUM_CELLS);
      if (cellIndex < 0 || cellIndex >= NUM_CELLS) return;

      const temp = tempRef.current;
      for (let i = 0; i < NUM_CELLS; i++) {
        const dist = Math.abs(i - cellIndex);
        const reduction = Math.exp(-(dist * dist) / 18) * 1.0;
        temp[i] = Math.max(0, temp[i] - reduction);
      }
      setTick((t) => t + 1);
    },
    []
  );

  // Animation / diffusion step
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;
      const temp = tempRef.current;

      // Diffusion step
      if (isPlaying) {
        const dt = 0.2 * speed;
        const newTemp = new Float64Array(NUM_CELLS);
        for (let iter = 0; iter < Math.ceil(dt); iter++) {
          const src = iter === 0 ? temp : newTemp;
          for (let i = 0; i < NUM_CELLS; i++) {
            let left: number, right: number;
            if (periodic) {
              left = src[(i - 1 + NUM_CELLS) % NUM_CELLS];
              right = src[(i + 1) % NUM_CELLS];
            } else {
              left = i > 0 ? src[i - 1] : src[i];
              right = i < NUM_CELLS - 1 ? src[i + 1] : src[i];
            }
            newTemp[i] = src[i] + 0.4 * (left - 2 * src[i] + right);
          }
        }
        tempRef.current = newTemp;
      }

      // Clear
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      const barTop = 40;
      const barHeight = 70;
      const cellWidth = width / NUM_CELLS;

      // Draw heat bar
      for (let i = 0; i < NUM_CELLS; i++) {
        ctx.fillStyle = heatColor(temp[i]);
        ctx.fillRect(i * cellWidth, barTop, cellWidth + 1, barHeight);
      }

      // Bar border
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, barTop, width, barHeight);

      // Label
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Temperature Distribution', 8, barTop - 8);
      ctx.textAlign = 'right';
      ctx.fillText('Left-click: add heat | Right-click: add cold', width - 8, barTop - 8);

      // Graph area
      const graphTop = barTop + barHeight + 40;
      const graphHeight = height - graphTop - 30;

      // Graph background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, graphTop, width, graphHeight);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, graphTop, width, graphHeight);

      // Grid lines
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.5;
      for (let level = 0; level <= 4; level++) {
        const y = graphTop + (level / 4) * graphHeight;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Y-axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('1.0', 4, graphTop + 12);
      ctx.fillText('0.5', 4, graphTop + graphHeight / 2 + 4);
      ctx.fillText('0.0', 4, graphTop + graphHeight - 2);

      // Temperature profile line
      ctx.beginPath();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < NUM_CELLS; i++) {
        const x = (i / NUM_CELLS) * width;
        const y = graphTop + graphHeight - temp[i] * graphHeight;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Filled area under curve
      ctx.lineTo(width, graphTop + graphHeight);
      ctx.lineTo(0, graphTop + graphHeight);
      ctx.closePath();
      ctx.fillStyle = 'rgba(249, 115, 22, 0.15)';
      ctx.fill();

      // Graph label
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Temperature Profile u(x,t)', 8, graphTop - 8);

      // Total heat display
      let totalHeat = 0;
      for (let i = 0; i < NUM_CELLS; i++) totalHeat += temp[i];
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f97316';
      ctx.fillText(`Total heat: ${(totalHeat / NUM_CELLS).toFixed(4)}`, width - 8, graphTop - 8);

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [isPlaying, speed, periodic]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          width={700}
          height={400}
          className="w-full rounded cursor-crosshair"
          onClick={handleCanvasClick}
          onContextMenu={handleContextMenu}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        <ActionButton primary size="default" onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>

        <ActionButton onClick={resetTemp} size="default">
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed:
          <RangeInput
            min={1}
            max={20}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-24"
          />
          <span className="w-6 text-right font-mono">{speed}</span>
        </label>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={periodic}
            onChange={(e) => setPeriodic(e.target.checked)}
            className="accent-primary"
          />
          Periodic boundary (ring)
        </label>
      </div>
    </div>
  );
}
