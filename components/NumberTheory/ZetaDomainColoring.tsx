'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function ZetaDomainColoring() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const generationRef = useRef(0);
  const [bounds, setBounds] = useState({ xMin: -6, xMax: 6, yMin: -25, yMax: 25 });
  const [showGrid, setShowGrid] = useState(true);
  const [resolution, setResolution] = useState(200);
  const [isRendering, setIsRendering] = useState(false);

  // Create worker once on mount, terminate on unmount
  useEffect(() => {
    const worker = new Worker(
      new URL('./zeta-domain-coloring.worker.ts', import.meta.url)
    );
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  // Dispatch computation to worker when parameters change
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    const generation = ++generationRef.current;
    setIsRendering(true);

    const handleMessage = (e: MessageEvent) => {
      const msg = e.data;
      if (msg.type !== 'result') return;
      if (msg.generation !== generationRef.current) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pixels = new Uint8ClampedArray(msg.buffer);
      const imgData = new ImageData(pixels, msg.width, msg.height);
      ctx.putImageData(imgData, 0, 0);

      if (showGrid) {
        drawGridOverlay(ctx, msg.width, msg.height, bounds);
      }

      setIsRendering(false);
    };

    worker.addEventListener('message', handleMessage);

    worker.postMessage({
      type: 'compute',
      generation,
      width: resolution,
      height: resolution,
      bounds,
      terms: 50,
    });

    return () => {
      worker.removeEventListener('message', handleMessage);
    };
  }, [bounds, resolution, showGrid]);

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} className="rounded" />
          <span className="text-muted-foreground">Grid + critical line</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Detail:
          <RangeInput min={100} max={400} step={50} value={resolution} onChange={(e) => setResolution(Number(e.target.value))} className="w-24" />
        </label>
        <div className="flex gap-2 text-sm">
          <ActionButton onClick={() => setBounds({ xMin: -2, xMax: 3, yMin: -30, yMax: 30 })}>
            Critical strip
          </ActionButton>
          <ActionButton onClick={() => setBounds({ xMin: -6, xMax: 6, yMin: -25, yMax: 25 })}>
            Wide view
          </ActionButton>
        </div>
      </div>

      <div className="relative flex justify-center">
        <canvas
          ref={canvasRef}
          width={resolution}
          height={resolution}
          className="w-full max-w-[500px] rounded-lg border border-border"
          style={{ imageRendering: 'pixelated' }}
        />
        {isRendering && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
            <div className="text-white text-sm font-medium">Rendering...</div>
          </div>
        )}
      </div>

      <div className="text-xs text-muted-foreground text-center space-y-1">
        <p>Domain coloring of ζ(s): hue = argument, brightness = magnitude. Dashed line: Re(s) = 1/2 (critical line).</p>
        <p>Zeros appear as points where all colors meet. The Riemann Hypothesis asserts all non-trivial zeros lie on the dashed line.</p>
      </div>
    </div>
  );
}

function drawGridOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bounds: { xMin: number; xMax: number; yMin: number; yMax: number }
) {
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 0.5;

  for (let x = Math.ceil(bounds.xMin); x <= bounds.xMax; x++) {
    const px = ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * w;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
  }
  for (let y = Math.ceil(bounds.yMin); y <= bounds.yMax; y += 5) {
    const py = ((bounds.yMax - y) / (bounds.yMax - bounds.yMin)) * h;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }

  // Critical line Re(s) = 1/2
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  const critX = ((0.5 - bounds.xMin) / (bounds.xMax - bounds.xMin)) * w;
  ctx.beginPath();
  ctx.moveTo(critX, 0);
  ctx.lineTo(critX, h);
  ctx.stroke();
  ctx.setLineDash([]);
}
