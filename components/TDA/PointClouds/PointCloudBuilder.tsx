'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  generateCircle,
  generateFigure8,
  generateSpiral,
  generateClusters,
  generateAnnulus,
  normalizePointCloud,
} from '@/lib/tda';
import type { Point2D, PointCloud } from '@/lib/tda';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type PresetType = 'circle' | 'figure8' | 'spiral' | 'clusters' | 'annulus' | 'custom';

interface PresetInfo {
  name: string;
  description: string;
  expectedH0: number;
  expectedH1: number;
}

const PRESETS: Record<PresetType, PresetInfo> = {
  circle: {
    name: 'Circle',
    description: 'Points sampled from a circle',
    expectedH0: 1,
    expectedH1: 1,
  },
  figure8: {
    name: 'Figure-8',
    description: 'Two linked loops',
    expectedH0: 1,
    expectedH1: 2,
  },
  spiral: {
    name: 'Spiral',
    description: 'Archimedean spiral (contractible)',
    expectedH0: 1,
    expectedH1: 0,
  },
  clusters: {
    name: '3 Clusters',
    description: 'Three separate point clusters',
    expectedH0: 3,
    expectedH1: 0,
  },
  annulus: {
    name: 'Annulus',
    description: 'Ring-shaped region',
    expectedH0: 1,
    expectedH1: 1,
  },
  custom: {
    name: 'Custom',
    description: 'Draw your own points',
    expectedH0: 0,
    expectedH1: 0,
  },
};

/**
 * Interactive point cloud generator and visualizer
 * Allows users to select preset shapes or draw custom point clouds
 */
export function PointCloudBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<PresetType>('circle');
  const [numPoints, setNumPoints] = useState(50);
  const [noise, setNoise] = useState(0.1);
  const [cloud, setCloud] = useState<PointCloud<Point2D> | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  const WIDTH = 500;
  const HEIGHT = 400;
  const PADDING = 40;
  const POINT_RADIUS = 5;

  // Generate point cloud based on preset
  const generateCloud = useCallback(() => {
    let newCloud: PointCloud<Point2D>;

    switch (preset) {
      case 'circle':
        newCloud = generateCircle(numPoints, 1, noise);
        break;
      case 'figure8':
        newCloud = generateFigure8(numPoints, 1, noise);
        break;
      case 'spiral':
        newCloud = generateSpiral(numPoints, 3, noise);
        break;
      case 'clusters':
        newCloud = generateClusters(3, Math.floor(numPoints / 3), 0.2);
        break;
      case 'annulus':
        newCloud = generateAnnulus(numPoints, 0.4, 1, noise);
        break;
      case 'custom':
        // Keep existing custom points
        if (cloud && preset === 'custom') return;
        newCloud = { points: [], dimension: 2 };
        break;
      default:
        newCloud = generateCircle(numPoints, 1, noise);
    }

    setCloud(normalizePointCloud(newCloud));
  }, [preset, numPoints, noise, cloud]);

  // Generate initial cloud
  useEffect(() => {
    generateCloud();
  }, [preset, numPoints, noise]);

  // Handle canvas click for custom drawing
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (preset !== 'custom') return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Convert to normalized coordinates [-1, 1]
      const normX = ((x - PADDING) / (WIDTH - 2 * PADDING)) * 2 - 1;
      const normY = -(((y - PADDING) / (HEIGHT - 2 * PADDING)) * 2 - 1);

      setCloud((prev) => ({
        points: [...(prev?.points || []), { x: normX, y: normY }],
        dimension: 2,
      }));
    },
    [preset]
  );

  // Handle mouse move for hover effect
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!cloud) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // Find closest point
      let closestIdx = -1;
      let closestDist = Infinity;

      cloud.points.forEach((p, i) => {
        const px = PADDING + ((p.x + 1) / 2) * (WIDTH - 2 * PADDING);
        const py = PADDING + ((1 - p.y) / 2) * (HEIGHT - 2 * PADDING);
        const dist = Math.sqrt((mx - px) ** 2 + (my - py) ** 2);

        if (dist < POINT_RADIUS * 2 && dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      });

      setHoveredPoint(closestIdx >= 0 ? closestIdx : null);
    },
    [cloud]
  );

  // Draw the visualization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cloud) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw grid
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.5;

    for (let i = 0; i <= 4; i++) {
      const x = PADDING + (i / 4) * (WIDTH - 2 * PADDING);
      const y = PADDING + (i / 4) * (HEIGHT - 2 * PADDING);

      ctx.beginPath();
      ctx.moveTo(x, PADDING);
      ctx.lineTo(x, HEIGHT - PADDING);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(PADDING, y);
      ctx.lineTo(WIDTH - PADDING, y);
      ctx.stroke();
    }

    // Draw axes
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;

    // X-axis
    const centerY = HEIGHT / 2;
    ctx.beginPath();
    ctx.moveTo(PADDING, centerY);
    ctx.lineTo(WIDTH - PADDING, centerY);
    ctx.stroke();

    // Y-axis
    const centerX = WIDTH / 2;
    ctx.beginPath();
    ctx.moveTo(centerX, PADDING);
    ctx.lineTo(centerX, HEIGHT - PADDING);
    ctx.stroke();

    // Draw points
    cloud.points.forEach((point, i) => {
      const x = PADDING + ((point.x + 1) / 2) * (WIDTH - 2 * PADDING);
      const y = PADDING + ((1 - point.y) / 2) * (HEIGHT - 2 * PADDING);

      // Glow effect for hovered point
      if (hoveredPoint === i) {
        ctx.beginPath();
        ctx.arc(x, y, POINT_RADIUS * 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.3)';
        ctx.fill();
      }

      // Point
      ctx.beginPath();
      ctx.arc(x, y, POINT_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = hoveredPoint === i ? '#22d3ee' : '#06b6d4';
      ctx.fill();

      // Point border
      ctx.strokeStyle = '#0e7490';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Draw point count
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${cloud.points.length} points`, 10, HEIGHT - 10);

    // Draw instructions for custom mode
    if (preset === 'custom' && cloud.points.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click to add points', WIDTH / 2, HEIGHT / 2);
    }
  }, [cloud, hoveredPoint, preset]);

  const info = PRESETS[preset];

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      {/* Controls */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex flex-wrap gap-4 items-center">
          {/* Preset selector */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Shape</label>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as PresetType)}
              className="bg-gray-800 text-white text-sm rounded px-3 py-1.5 border border-gray-600 focus:border-cyan-500 focus:outline-none"
            >
              {Object.entries(PRESETS).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.name}
                </option>
              ))}
            </select>
          </div>

          {/* Point count slider */}
          {preset !== 'custom' && (
            <div className="flex-1 min-w-[150px]">
              <label className="block text-xs text-gray-400 mb-1">
                Points: {numPoints}
              </label>
              <RangeInput
                min={10}
                max={100}
                value={numPoints}
                onChange={(e) => setNumPoints(Number(e.target.value))}
                className="w-full"
              />
            </div>
          )}

          {/* Noise slider */}
          {preset !== 'custom' && preset !== 'clusters' && (
            <div className="flex-1 min-w-[150px]">
              <label className="block text-xs text-gray-400 mb-1">
                Noise: {noise.toFixed(2)}
              </label>
              <RangeInput
                min={0}
                max={0.3}
                step={0.01}
                value={noise}
                onChange={(e) => setNoise(Number(e.target.value))}
                className="w-full"
              />
            </div>
          )}

          {/* Regenerate button */}
          {preset !== 'custom' && (
            <ActionButton primary size="default" onClick={generateCloud}>
              Regenerate
            </ActionButton>
          )}

          {/* Clear button for custom */}
          {preset === 'custom' && (
            <ActionButton
              primary
              tone="rose"
              size="default"
              onClick={() => setCloud({ points: [], dimension: 2 })}
            >
              Clear
            </ActionButton>
          )}
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredPoint(null)}
        className={`w-full ${preset === 'custom' ? 'cursor-crosshair' : 'cursor-default'}`}
      />

      {/* Info panel */}
      <div className="p-4 border-t border-gray-700 bg-gray-800/50">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-white font-medium">{info.name}</h4>
            <p className="text-gray-400 text-sm">{info.description}</p>
          </div>
          {preset !== 'custom' && (
            <div className="text-right">
              <p className="text-xs text-gray-400">Expected Topology</p>
              <p className="text-cyan-400 font-mono text-sm">
                H₀ = {info.expectedH0}, H₁ = {info.expectedH1}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
