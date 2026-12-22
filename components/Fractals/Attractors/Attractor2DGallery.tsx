'use client';

import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ATTRACTORS_2D, Map2DParams } from '@/lib/fractals/attractors';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Attractor2DGalleryProps {
  initialAttractor?: string;
}

export function Attractor2DGallery({ initialAttractor = 'Clifford' }: Attractor2DGalleryProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedAttractor, setSelectedAttractor] = useState<Map2DParams>(
    ATTRACTORS_2D.find((a) => a.name === initialAttractor) || ATTRACTORS_2D[0]
  );
  const [iterations, setIterations] = useState(100000);
  const [params, setParams] = useState(selectedAttractor.params);

  const width = 700;
  const height = 700;

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, width, height);

    // Create density map
    const density = new Uint32Array(width * height);
    const scale = selectedAttractor.defaultScale;
    const center = selectedAttractor.defaultCenter;

    let x = 0.1;
    let y = 0.1;

    // Iterate and accumulate density
    for (let i = 0; i < iterations; i++) {
      [x, y] = selectedAttractor.iterate(x, y, params);

      // Skip transient
      if (i < 100) continue;

      // Map to pixel coordinates
      const px = Math.floor((x - center[0] + scale) / (2 * scale) * width);
      const py = Math.floor((y - center[1] + scale) / (2 * scale) * height);

      if (px >= 0 && px < width && py >= 0 && py < height) {
        density[py * width + px]++;
      }
    }

    // Find max density
    let maxDensity = 0;
    for (let i = 0; i < density.length; i++) {
      if (density[i] > maxDensity) maxDensity = density[i];
    }

    // Render with color based on density
    const imageData = ctx.createImageData(width, height);
    for (let i = 0; i < density.length; i++) {
      const d = density[i];
      if (d > 0) {
        // Logarithmic scaling
        const intensity = Math.pow(Math.log(d + 1) / Math.log(maxDensity + 1), 0.7);

        // Gradient from dark teal to bright cyan
        const r = Math.floor(16 + 100 * intensity);
        const g = Math.floor(185 + 70 * intensity);
        const b = Math.floor(200 + 55 * intensity);

        imageData.data[i * 4] = r;
        imageData.data[i * 4 + 1] = g;
        imageData.data[i * 4 + 2] = b;
        imageData.data[i * 4 + 3] = Math.floor(255 * Math.min(1, intensity + 0.3));
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }, [selectedAttractor, iterations, params]);

  useEffect(() => {
    render();
  }, [render]);

  useEffect(() => {
    setParams(selectedAttractor.params);
  }, [selectedAttractor]);

  const randomizeParams = () => {
    const newParams: Record<string, number> = {};
    for (const key of Object.keys(params)) {
      // Randomize within reasonable bounds
      newParams[key] = (Math.random() - 0.5) * 4;
    }
    setParams(newParams);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full"
        style={{ maxWidth: width }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Attractor selector */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Select 2D Attractor
          </label>
          <div className="flex flex-wrap gap-2">
            {ATTRACTORS_2D.map((attractor) => (
              <ToggleButton
                pressed={selectedAttractor.name === attractor.name}
                onPressedChange={() => setSelectedAttractor(attractor)}
                tone="emerald"
                size="default"
                key={attractor.name}
              >
                {attractor.name}
              </ToggleButton>
            ))}
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground italic">
          {selectedAttractor.description}
        </p>

        {/* Parameter sliders */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(params).map(([key, value]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                {key} = {value.toFixed(2)}
              </label>
              <RangeInput
                min={-3}
                max={3}
                step={0.01}
                value={value}
                onChange={(e) =>
                  setParams({ ...params, [key]: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <ActionButton primary tone="emerald" size="default" onClick={randomizeParams}>
            Randomize
          </ActionButton>

          <ActionButton onClick={() => setParams(selectedAttractor.params)} size="default">
            Reset Params
          </ActionButton>

          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">
              Iterations:
            </label>
            <select
              value={iterations}
              onChange={(e) => setIterations(Number(e.target.value))}
              className="px-2 py-1 rounded-md bg-secondary text-sm"
            >
              <option value={10000}>10K</option>
              <option value={50000}>50K</option>
              <option value={100000}>100K</option>
              <option value={500000}>500K</option>
              <option value={1000000}>1M</option>
            </select>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          These <strong>iterated maps</strong> create intricate patterns
          by applying simple transformations millions of times. Adjust the parameters
          to explore an infinite variety of forms.
        </p>
      </div>
      <DemoShare name="attractors-2d" fields={() => [
        choice('system', selectedAttractor, ATTRACTORS_2D, setSelectedAttractor),
        choice('iterations', iterations, [10000, 50000, 100000, 500000, 1000000], setIterations),
        ...['a', 'b', 'c', 'd'].map(key => numeric(key, params[key] ?? 0, -3, 3, value =>
          setParams(prev => key in prev ? { ...prev, [key]: value } : prev))),
      ]} />
    </div>
  );
}
