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
 * Persistence diagram visualization
 *
 * Each point (b, d) represents a feature that is born at filtration value b
 * and dies at filtration value d. Points near the diagonal are noise;
 * points far from the diagonal are significant features.
 */
export function PersistenceDiagramPlot() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<PresetType>('circle');
  const [pairs, setPairs] = useState<PersistencePair[]>([]);
  const [maxFiltration, setMaxFiltration] = useState(1);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const [selectedDim, setSelectedDim] = useState<number | null>(null);
  const [showPersistenceLine, setShowPersistenceLine] = useState(false);
  const [persistenceThreshold, setPersistenceThreshold] = useState(0.1);

  const WIDTH = 500;
  const HEIGHT = 500;
  const MARGIN = { top: 30, right: 30, bottom: 60, left: 60 };
  const POINT_RADIUS = 7;

  // Generate and compute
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

    const filtration = buildFiltration(normalized);
    const { result } = computePersistentHomology(filtration);

    setPairs(result.pairs);
    setMaxFiltration(result.maxFiltration);
  }, [preset]);

  useEffect(() => {
    generateAndCompute();
  }, [preset]);

  // Filter pairs
  const filteredPairs = useMemo(() => {
    let filtered = pairs.filter((p) => p.death !== Infinity);
    if (selectedDim !== null) {
      filtered = filtered.filter((p) => p.dimension === selectedDim);
    }
    return filtered;
  }, [pairs, selectedDim]);

  // Essential features
  const essentialPairs = useMemo(() => {
    let essential = pairs.filter((p) => p.death === Infinity);
    if (selectedDim !== null) {
      essential = essential.filter((p) => p.dimension === selectedDim);
    }
    return essential;
  }, [pairs, selectedDim]);

  // Scale functions
  const plotSize = WIDTH - MARGIN.left - MARGIN.right;

  const xScale = useCallback(
    (v: number) => MARGIN.left + (v / maxFiltration) * plotSize,
    [maxFiltration, plotSize]
  );

  const yScale = useCallback(
    (v: number) => HEIGHT - MARGIN.bottom - (v / maxFiltration) * plotSize,
    [maxFiltration, plotSize]
  );

  // Handle mouse move
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      let closestIdx = -1;
      let closestDist = Infinity;

      filteredPairs.forEach((pair, i) => {
        const px = xScale(pair.birth);
        const py = yScale(pair.death);
        const dist = Math.sqrt((mx - px) ** 2 + (my - py) ** 2);

        if (dist < POINT_RADIUS * 2 && dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      });

      setHoveredPoint(closestIdx >= 0 ? closestIdx : null);
    },
    [filteredPairs, xScale, yScale]
  );

  // Draw diagram
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;

    for (let i = 0; i <= 5; i++) {
      const v = (maxFiltration * i) / 5;
      const x = xScale(v);
      const y = yScale(v);

      ctx.beginPath();
      ctx.moveTo(x, MARGIN.top);
      ctx.lineTo(x, HEIGHT - MARGIN.bottom);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(MARGIN.left, y);
      ctx.lineTo(WIDTH - MARGIN.right, y);
      ctx.stroke();
    }

    // Draw diagonal (birth = death line)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xScale(0), yScale(0));
    ctx.lineTo(xScale(maxFiltration), yScale(maxFiltration));
    ctx.stroke();

    // Diagonal label
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.save();
    ctx.translate(xScale(maxFiltration * 0.7), yScale(maxFiltration * 0.7) - 10);
    ctx.rotate(-Math.PI / 4);
    ctx.fillText('birth = death', 0, 0);
    ctx.restore();

    // Draw persistence threshold line (parallel to diagonal)
    if (showPersistenceLine) {
      const offset = persistenceThreshold * maxFiltration;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(xScale(0), yScale(offset));
      ctx.lineTo(xScale(maxFiltration - offset), yScale(maxFiltration));
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px sans-serif';
      ctx.fillText(
        `persistence = ${(persistenceThreshold * maxFiltration).toFixed(2)}`,
        xScale(maxFiltration * 0.1),
        yScale(maxFiltration * 0.1 + offset) - 5
      );
    }

    // Draw axes
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(MARGIN.left, HEIGHT - MARGIN.bottom);
    ctx.lineTo(WIDTH - MARGIN.right, HEIGHT - MARGIN.bottom);
    ctx.stroke();

    // Y-axis
    ctx.beginPath();
    ctx.moveTo(MARGIN.left, MARGIN.top);
    ctx.lineTo(MARGIN.left, HEIGHT - MARGIN.bottom);
    ctx.stroke();

    // Ticks and labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';

    for (let i = 0; i <= 5; i++) {
      const v = (maxFiltration * i) / 5;

      // X ticks
      const x = xScale(v);
      ctx.textAlign = 'center';
      ctx.fillText(v.toFixed(2), x, HEIGHT - MARGIN.bottom + 18);

      // Y ticks
      const y = yScale(v);
      ctx.textAlign = 'right';
      ctx.fillText(v.toFixed(2), MARGIN.left - 8, y + 4);
    }

    // Axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Birth', WIDTH / 2, HEIGHT - 15);

    ctx.save();
    ctx.translate(18, HEIGHT / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Death', 0, 0);
    ctx.restore();

    // Draw points
    filteredPairs.forEach((pair, i) => {
      const px = xScale(pair.birth);
      const py = yScale(pair.death);
      const color = DIMENSION_COLORS[pair.dimension as 0 | 1 | 2] || DIMENSION_COLORS[0];
      const isHovered = hoveredPoint === i;

      // Glow for hovered
      if (isHovered) {
        ctx.beginPath();
        ctx.arc(px, py, POINT_RADIUS + 6, 0, Math.PI * 2);
        ctx.fillStyle = color.fill + '40';
        ctx.fill();
      }

      // Point
      ctx.beginPath();
      ctx.arc(px, py, POINT_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = color.fill;
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#fff' : color.stroke;
      ctx.lineWidth = isHovered ? 2 : 1;
      ctx.stroke();
    });

    // Draw essential features at infinity (along top edge)
    essentialPairs.forEach((pair) => {
      const px = xScale(pair.birth);
      const color = DIMENSION_COLORS[pair.dimension as 0 | 1 | 2] || DIMENSION_COLORS[0];

      // Diamond shape for essential
      ctx.beginPath();
      ctx.moveTo(px, MARGIN.top + 10);
      ctx.lineTo(px - 6, MARGIN.top + 16);
      ctx.lineTo(px, MARGIN.top + 22);
      ctx.lineTo(px + 6, MARGIN.top + 16);
      ctx.closePath();
      ctx.fillStyle = color.fill;
      ctx.fill();
      ctx.strokeStyle = color.stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Essential label
    if (essentialPairs.length > 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('∞', WIDTH - MARGIN.right + 15, MARGIN.top + 18);
    }

    // Legend
    ctx.textAlign = 'left';
    const legendY = MARGIN.top + 5;
    [0, 1].forEach((dim, i) => {
      const color = DIMENSION_COLORS[dim as 0 | 1];
      const lx = MARGIN.left + 10 + i * 50;

      ctx.beginPath();
      ctx.arc(lx + 6, legendY + 6, 5, 0, Math.PI * 2);
      ctx.fillStyle = color.fill;
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.fillText(dim === 0 ? 'H₀' : 'H₁', lx + 16, legendY + 10);
    });
  }, [
    filteredPairs,
    essentialPairs,
    maxFiltration,
    hoveredPoint,
    showPersistenceLine,
    persistenceThreshold,
    xScale,
    yScale,
  ]);

  // Hovered pair info
  const hoveredPair = useMemo(() => {
    if (hoveredPoint === null) return null;
    return filteredPairs[hoveredPoint] || null;
  }, [hoveredPoint, filteredPairs]);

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

          {/* Persistence line toggle */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showPersistenceLine}
                onChange={(e) => setShowPersistenceLine(e.target.checked)}
                className="accent-amber-500"
              />
              Show persistence threshold
            </label>
            {showPersistenceLine && (
              <RangeInput
                min={0.01}
                max={0.5}
                step={0.01}
                value={persistenceThreshold}
                onChange={(e) => setPersistenceThreshold(Number(e.target.value))}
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
        onMouseLeave={() => setHoveredPoint(null)}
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
              <span className="text-purple-400 font-mono">{hoveredPair.death.toFixed(3)}</span>
            </div>
            <div>
              <span className="text-gray-400 text-sm">Persistence:</span>{' '}
              <span className="text-amber-400 font-mono">{hoveredPair.persistence.toFixed(3)}</span>
            </div>
          </div>
        ) : (
          <p className="text-gray-400 text-sm">
            Points represent (birth, death) pairs. Distance from diagonal = persistence.
            Points far from diagonal are significant features; near diagonal is noise.
          </p>
        )}
      </div>
    </div>
  );
}
