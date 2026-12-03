'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  generateCircle,
  generateFigure8,
  generateClusters,
  generateAnnulus,
  normalizePointCloud,
  buildFiltration,
  computePersistentHomology,
  DIMENSION_COLORS,
} from '@/lib/tda';
import type { Point2D, PointCloud, PersistencePair } from '@/lib/tda';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type PresetType = 'circle' | 'figure8' | 'clusters' | 'annulus';

/**
 * Barcode visualization for persistent homology
 *
 * Shows the birth and death of topological features as horizontal bars.
 * Long bars indicate significant features; short bars are likely noise.
 */
export function BarcodeGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<PresetType>('circle');
  const [pairs, setPairs] = useState<PersistencePair[]>([]);
  const [maxFiltration, setMaxFiltration] = useState(1);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [selectedDim, setSelectedDim] = useState<number | null>(null);
  const [showThreshold, setShowThreshold] = useState(false);
  const [threshold, setThreshold] = useState(0.1);

  const WIDTH = 600;
  const HEIGHT = 350;
  const MARGIN = { top: 30, right: 30, bottom: 50, left: 80 };

  // Generate point cloud and compute persistence
  const generateAndCompute = useCallback(() => {
    let newCloud: PointCloud<Point2D>;
    const n = 30;
    const noise = 0.08;

    switch (preset) {
      case 'circle':
        newCloud = generateCircle(n, 1, noise);
        break;
      case 'figure8':
        newCloud = generateFigure8(n, 1, noise);
        break;
      case 'clusters':
        newCloud = generateClusters(3, 10, 0.15);
        break;
      case 'annulus':
        newCloud = generateAnnulus(n, 0.4, 1, noise);
        break;
      default:
        newCloud = generateCircle(n, 1, noise);
    }

    const normalized = normalizePointCloud(newCloud);

    // Compute persistent homology
    const filtration = buildFiltration(normalized);
    const { result } = computePersistentHomology(filtration);

    setPairs(result.pairs);
    setMaxFiltration(result.maxFiltration);
  }, [preset]);

  // Initial computation
  useEffect(() => {
    generateAndCompute();
  }, [preset]);

  // Filter and sort bars
  const filteredPairs = useMemo(() => {
    let filtered = pairs.filter((p) => p.death !== Infinity);

    if (selectedDim !== null) {
      filtered = filtered.filter((p) => p.dimension === selectedDim);
    }

    if (showThreshold) {
      filtered = filtered.filter((p) => p.persistence >= threshold * maxFiltration);
    }

    // Sort by dimension, then by birth
    return filtered.sort((a, b) => {
      if (a.dimension !== b.dimension) return a.dimension - b.dimension;
      return a.birth - b.birth;
    });
  }, [pairs, selectedDim, showThreshold, threshold, maxFiltration]);

  // Essential features (never die)
  const essentialPairs = useMemo(() => {
    let essential = pairs.filter((p) => p.death === Infinity);
    if (selectedDim !== null) {
      essential = essential.filter((p) => p.dimension === selectedDim);
    }
    return essential;
  }, [pairs, selectedDim]);

  // Handle mouse move for hover
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const barHeight = 12;
      const barSpacing = 4;
      const totalBars = filteredPairs.length + essentialPairs.length;

      if (mx < MARGIN.left || mx > WIDTH - MARGIN.right) {
        setHoveredBar(null);
        return;
      }

      const barIndex = Math.floor((my - MARGIN.top) / (barHeight + barSpacing));

      if (barIndex >= 0 && barIndex < totalBars) {
        setHoveredBar(barIndex);
      } else {
        setHoveredBar(null);
      }
    },
    [filteredPairs, essentialPairs]
  );

  // Draw barcode
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
    const barHeight = 12;
    const barSpacing = 4;

    // Scale function
    const xScale = (v: number) => MARGIN.left + (v / maxFiltration) * plotWidth;

    // Draw axis
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN.left, HEIGHT - MARGIN.bottom);
    ctx.lineTo(WIDTH - MARGIN.right, HEIGHT - MARGIN.bottom);
    ctx.stroke();

    // Draw ticks
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';

    for (let i = 0; i <= 5; i++) {
      const v = (maxFiltration * i) / 5;
      const x = xScale(v);

      ctx.beginPath();
      ctx.moveTo(x, HEIGHT - MARGIN.bottom);
      ctx.lineTo(x, HEIGHT - MARGIN.bottom + 5);
      ctx.stroke();

      ctx.fillText(v.toFixed(2), x, HEIGHT - MARGIN.bottom + 18);
    }

    // Axis label
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText('Filtration Value (ε)', WIDTH / 2, HEIGHT - 10);

    // Draw threshold line
    if (showThreshold) {
      const threshX = xScale(threshold * maxFiltration);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(threshX, MARGIN.top - 10);
      ctx.lineTo(threshX, HEIGHT - MARGIN.bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('threshold', threshX + 5, MARGIN.top);
    }

    // Draw bars
    let y = MARGIN.top;

    const allBars = [...filteredPairs, ...essentialPairs];

    allBars.forEach((pair, i) => {
      const isEssential = pair.death === Infinity;
      const x1 = xScale(pair.birth);
      const x2 = isEssential ? WIDTH - MARGIN.right : xScale(pair.death);

      const color = DIMENSION_COLORS[pair.dimension as 0 | 1 | 2] || DIMENSION_COLORS[0];
      const isHovered = hoveredBar === i;

      // Bar background (for hover)
      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(MARGIN.left, y - 2, plotWidth, barHeight + 4);
      }

      // Draw bar
      ctx.fillStyle = isHovered ? color.fill : color.fill + 'cc';
      ctx.fillRect(x1, y, x2 - x1, barHeight);

      // Bar border
      ctx.strokeStyle = color.stroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(x1, y, x2 - x1, barHeight);

      // Essential indicator (arrow)
      if (isEssential) {
        ctx.fillStyle = color.fill;
        ctx.beginPath();
        ctx.moveTo(x2, y + barHeight / 2);
        ctx.lineTo(x2 - 8, y);
        ctx.lineTo(x2 - 8, y + barHeight);
        ctx.closePath();
        ctx.fill();
      }

      // Dimension label
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`H${pair.dimension}`, MARGIN.left - 8, y + barHeight - 2);

      y += barHeight + barSpacing;
    });

    // Legend
    ctx.textAlign = 'left';
    [0, 1].forEach((dim, i) => {
      const color = DIMENSION_COLORS[dim as 0 | 1];
      const lx = WIDTH - MARGIN.right - 100 + i * 55;
      const ly = HEIGHT - MARGIN.bottom + 35;

      ctx.fillStyle = color.fill;
      ctx.fillRect(lx, ly - 8, 12, 12);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.fillText(dim === 0 ? 'H₀' : 'H₁', lx + 16, ly + 1);
    });
  }, [filteredPairs, essentialPairs, maxFiltration, hoveredBar, showThreshold, threshold]);

  // Get info for hovered bar
  const hoveredPair = useMemo(() => {
    if (hoveredBar === null) return null;
    const allBars = [...filteredPairs, ...essentialPairs];
    return allBars[hoveredBar] || null;
  }, [hoveredBar, filteredPairs, essentialPairs]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      {/* Controls */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex flex-wrap gap-4 items-center">
          {/* Preset selector */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Point Cloud</label>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as PresetType)}
              className="bg-gray-800 text-white text-sm rounded px-3 py-1.5 border border-gray-600 focus:border-cyan-500 focus:outline-none"
            >
              <option value="circle">Circle</option>
              <option value="figure8">Figure-8</option>
              <option value="clusters">3 Clusters</option>
              <option value="annulus">Annulus</option>
            </select>
          </div>

          {/* Dimension filter */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Dimension</label>
            <div className="flex gap-1">
              <ToggleButton
                pressed={selectedDim === null}
                onPressedChange={() => setSelectedDim(null)}
                size="default"
              >
                All
              </ToggleButton>
              <ToggleButton
                pressed={selectedDim === 0}
                onPressedChange={() => setSelectedDim(0)}
                size="default"
              >
                H₀
              </ToggleButton>
              <ToggleButton
                pressed={selectedDim === 1}
                onPressedChange={() => setSelectedDim(1)}
                tone="purple"
                size="default"
              >
                H₁
              </ToggleButton>
            </div>
          </div>

          {/* Threshold toggle */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showThreshold}
                onChange={(e) => setShowThreshold(e.target.checked)}
                className="accent-amber-500"
              />
              Threshold
            </label>
            {showThreshold && (
              <RangeInput
                min={0}
                max={0.5}
                step={0.01}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-24"
              />
            )}
          </div>

          {/* Regenerate */}
          <ActionButton primary size="default" onClick={generateAndCompute} className="ml-auto">
            Regenerate
          </ActionButton>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredBar(null)}
        className="w-full cursor-crosshair"
      />

      {/* Info panel */}
      <div className="p-4 border-t border-gray-700 bg-gray-800/50">
        {hoveredPair ? (
          <div className="flex items-center gap-6">
            <div>
              <span className="text-gray-400 text-sm">Dimension:</span>{' '}
              <span className="text-white font-mono">H{hoveredPair.dimension}</span>
            </div>
            <div>
              <span className="text-gray-400 text-sm">Birth:</span>{' '}
              <span className="text-cyan-400 font-mono">{hoveredPair.birth.toFixed(3)}</span>
            </div>
            <div>
              <span className="text-gray-400 text-sm">Death:</span>{' '}
              <span className="text-purple-400 font-mono">
                {hoveredPair.death === Infinity ? '∞' : hoveredPair.death.toFixed(3)}
              </span>
            </div>
            <div>
              <span className="text-gray-400 text-sm">Persistence:</span>{' '}
              <span className="text-amber-400 font-mono">
                {hoveredPair.death === Infinity
                  ? '∞'
                  : hoveredPair.persistence.toFixed(3)}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-gray-400 text-sm">
            Hover over a bar to see details. Long bars indicate significant topological
            features; short bars are typically noise.
          </p>
        )}
      </div>
    </div>
  );
}
