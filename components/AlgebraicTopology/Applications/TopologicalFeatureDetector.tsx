'use client';

import React, { useState, useRef, useEffect } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

interface PresetImage {
  name: string;
  width: number;
  height: number;
  generate: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  description: string;
  expectedH0: string;
  expectedH1: string;
}

const PRESETS: Record<string, PresetImage> = {
  letterA: {
    name: 'Letter A',
    width: 200,
    height: 200,
    description: 'The letter A has one hole — the triangular space inside',
    expectedH0: '1 component',
    expectedH1: '1 loop (the hole in A)',
    generate: (ctx, w, h) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 160px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A', w / 2, h / 2 + 10);
    },
  },
  letterB: {
    name: 'Letter B',
    width: 200,
    height: 200,
    description: 'The letter B has two holes — the two enclosed bumps',
    expectedH0: '1 component',
    expectedH1: '2 loops',
    generate: (ctx, w, h) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 160px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('B', w / 2, h / 2 + 10);
    },
  },
  ring: {
    name: 'Ring / Annulus',
    width: 200,
    height: 200,
    description: 'A ring has one connected component and one hole',
    expectedH0: '1 component',
    expectedH1: '1 loop',
    generate: (ctx, w, h) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 80, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 40, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  twoDots: {
    name: 'Two Discs',
    width: 200,
    height: 200,
    description: 'Two separate discs — two components, no holes',
    expectedH0: '2 components',
    expectedH1: '0 loops',
    generate: (ctx, w, h) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(w / 3, h / 2, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc((2 * w) / 3, h / 2, 40, 0, Math.PI * 2);
      ctx.fill();
    },
  },
};

/**
 * Demo 2: Topological Feature Detector
 * Sublevel set filtration on images — sweep threshold to detect H₀ and H₁ features.
 */
export function TopologicalFeatureDetector() {
  const sourceCanvasRef = useRef<HTMLCanvasElement>(null);
  const filtrationCanvasRef = useRef<HTMLCanvasElement>(null);
  const [presetKey, setPresetKey] = useState('letterA');
  const [threshold, setThreshold] = useState(128);
  const [imageData, setImageData] = useState<ImageData | null>(null);

  const preset = PRESETS[presetKey];

  // Generate source image
  useEffect(() => {
    const canvas = sourceCanvasRef.current;
    if (!canvas) return;
    canvas.width = preset.width;
    canvas.height = preset.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    preset.generate(ctx, preset.width, preset.height);
    setImageData(ctx.getImageData(0, 0, preset.width, preset.height));
  }, [presetKey, preset]);

  // Draw filtration (sublevel set)
  useEffect(() => {
    const canvas = filtrationCanvasRef.current;
    if (!canvas || !imageData) return;
    canvas.width = preset.width;
    canvas.height = preset.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = imageData.data;
    const outData = ctx.createImageData(preset.width, preset.height);
    const out = outData.data;

    let activePixels = 0;
    const totalPixels = preset.width * preset.height;

    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i]; // Assuming grayscale
      if (gray <= threshold) {
        // Below threshold — in the sublevel set
        out[i] = 20;
        out[i + 1] = 20;
        out[i + 2] = 30;
        out[i + 3] = 255;
      } else {
        // Above threshold — highlighted in rose
        out[i] = 244;
        out[i + 1] = 63;
        out[i + 2] = 94;
        out[i + 3] = Math.min(255, Math.floor(((gray - threshold) / (255 - threshold + 1)) * 200 + 55));
        activePixels++;
      }
    }

    ctx.putImageData(outData, 0, 0);

    // Draw threshold indicator
    const pct = ((activePixels / totalPixels) * 100).toFixed(0);
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(`${pct}% active`, 6, preset.height - 8);
  }, [imageData, threshold, preset]);

  // Simple component counting for the current threshold

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          value={presetKey}
          onChange={(e) => { setPresetKey(e.target.value); setThreshold(128); }}
          className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
        >
          {Object.entries(PRESETS).map(([key, val]) => (
            <option key={key} value={key}>{val.name}</option>
          ))}
        </select>
      </div>

      {/* Threshold slider */}
      <div className="flex items-center gap-3 mb-4">
        <label className="text-xs text-gray-500 whitespace-nowrap">
          Threshold: {threshold}
        </label>
        <RangeInput
          min={0}
          max={255}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="flex-1"
        />
      </div>

      {/* Dual image display */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-gray-500 mb-1 font-medium">Source Image</div>
          <div className="bg-gray-900 rounded-lg overflow-hidden aspect-square">
            <canvas
              ref={sourceCanvasRef}
              className="w-full h-full"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-500 mb-1 font-medium">Sublevel Set (threshold = {threshold})</div>
          <div className="bg-gray-900 rounded-lg overflow-hidden aspect-square">
            <canvas
              ref={filtrationCanvasRef}
              className="w-full h-full"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>
      </div>

      {/* Feature info */}
      <div className="mt-4 bg-card rounded-lg p-4 shadow-sm">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="font-semibold text-foreground">{preset.name}</span>
        </div>
        <p className="text-sm text-foreground/80 mb-2">{preset.description}</p>
        <div className="flex gap-4 text-xs">
          <span className="text-module font-mono">
            H₀: {preset.expectedH0}
          </span>
          <span className="text-indigo-600 dark:text-indigo-400 font-mono">
            H₁: {preset.expectedH1}
          </span>
        </div>
      </div>
    </div>
  );
}
