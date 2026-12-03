'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  generateCircle,
  generateFigure8,
  generateClusters,
  generateAnnulus,
  normalizePointCloud,
  buildVietorisRips,
  DIMENSION_COLORS,
} from '@/lib/tda';
import type { Point2D, PointCloud } from '@/lib/tda';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type PresetType = 'circle' | 'figure8' | 'clusters' | 'annulus';

interface BettiInfo {
  dimension: number;
  symbol: string;
  name: string;
  description: string;
}

const BETTI_INFO: BettiInfo[] = [
  {
    dimension: 0,
    symbol: 'β₀',
    name: 'Connected Components',
    description: 'Number of separate pieces',
  },
  {
    dimension: 1,
    symbol: 'β₁',
    name: 'Loops / Holes',
    description: 'Number of 1-dimensional holes',
  },
  {
    dimension: 2,
    symbol: 'β₂',
    name: 'Voids / Cavities',
    description: 'Number of 2-dimensional voids',
  },
];

/**
 * Interactive Betti number calculator
 *
 * Demonstrates how Betti numbers capture topological features:
 * β₀ = connected components, β₁ = loops, β₂ = voids
 */
export function BettiNumberCalculator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<PresetType>('circle');
  const [cloud, setCloud] = useState<PointCloud<Point2D> | null>(null);
  const [epsilon, setEpsilon] = useState(0.25);
  const [maxEpsilon, setMaxEpsilon] = useState(1);
  const [showComplex, setShowComplex] = useState(true);

  const WIDTH = 400;
  const HEIGHT = 350;
  const PADDING = 40;
  const POINT_RADIUS = 5;

  // Generate point cloud
  const generateCloud = useCallback(() => {
    let newCloud: PointCloud<Point2D>;
    const n = 20;
    const noise = 0.06;

    switch (preset) {
      case 'circle':
        newCloud = generateCircle(n, 1, noise);
        break;
      case 'figure8':
        newCloud = generateFigure8(n, 1, noise);
        break;
      case 'clusters':
        newCloud = generateClusters(3, 7, 0.12);
        break;
      case 'annulus':
        newCloud = generateAnnulus(n, 0.4, 1, noise);
        break;
      default:
        newCloud = generateCircle(n, 1, noise);
    }

    const normalized = normalizePointCloud(newCloud);
    setCloud(normalized);

    // Set appropriate max epsilon
    let maxDist = 0;
    for (let i = 0; i < normalized.points.length; i++) {
      for (let j = i + 1; j < normalized.points.length; j++) {
        const dx = normalized.points[i].x - normalized.points[j].x;
        const dy = normalized.points[i].y - normalized.points[j].y;
        maxDist = Math.max(maxDist, Math.sqrt(dx * dx + dy * dy));
      }
    }
    setMaxEpsilon(maxDist * 0.6);
    setEpsilon(maxDist * 0.2);
  }, [preset]);

  useEffect(() => {
    generateCloud();
  }, [preset]);

  // Build complex and compute Betti numbers
  const { complex, bettiNumbers } = useMemo(() => {
    if (!cloud) return { complex: null, bettiNumbers: [0, 0, 0] };

    const vrComplex = buildVietorisRips(cloud, epsilon, 2);

    // Compute β₀ using Union-Find
    const n = cloud.points.length;
    const parent = Array.from({ length: n }, (_, i) => i);

    const find = (x: number): number => {
      if (parent[x] !== x) parent[x] = find(parent[x]);
      return parent[x];
    };

    const union = (x: number, y: number): void => {
      const px = find(x);
      const py = find(y);
      if (px !== py) parent[px] = py;
    };

    for (const simplex of vrComplex.simplices) {
      if (simplex.dimension === 1) {
        union(simplex.vertices[0], simplex.vertices[1]);
      }
    }

    const components = new Set<number>();
    for (let i = 0; i < n; i++) {
      components.add(find(i));
    }
    const beta0 = components.size;

    // Compute β₁ using Euler characteristic
    const vertices = vrComplex.simplices.filter((s) => s.dimension === 0).length;
    const edges = vrComplex.simplices.filter((s) => s.dimension === 1).length;
    const triangles = vrComplex.simplices.filter((s) => s.dimension === 2).length;

    const chi = vertices - edges + triangles;
    const beta1 = Math.max(0, beta0 - chi);

    // β₂ would require full homology computation - assume 0 for 2D
    const beta2 = 0;

    return { complex: vrComplex, bettiNumbers: [beta0, beta1, beta2] };
  }, [cloud, epsilon]);

  // Simplex counts
  const counts = useMemo(() => {
    if (!complex) return { vertices: 0, edges: 0, triangles: 0 };
    return {
      vertices: complex.simplices.filter((s) => s.dimension === 0).length,
      edges: complex.simplices.filter((s) => s.dimension === 1).length,
      triangles: complex.simplices.filter((s) => s.dimension === 2).length,
    };
  }, [complex]);

  // Transform to canvas coordinates
  const toCanvas = useCallback(
    (p: Point2D): [number, number] => {
      const x = PADDING + ((p.x + 1) / 2) * (WIDTH - 2 * PADDING);
      const y = PADDING + ((1 - p.y) / 2) * (HEIGHT - 2 * PADDING);
      return [x, y];
    },
    []
  );

  // Draw visualization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cloud || !complex) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const points = cloud.points.map(toCanvas);

    if (showComplex) {
      // Draw triangles
      for (const simplex of complex.simplices) {
        if (simplex.dimension !== 2) continue;

        const [i, j, k] = simplex.vertices;
        const [x1, y1] = points[i];
        const [x2, y2] = points[j];
        const [x3, y3] = points[k];

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fillStyle = 'rgba(236, 72, 153, 0.2)';
        ctx.fill();
      }

      // Draw edges
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.5;

      for (const simplex of complex.simplices) {
        if (simplex.dimension !== 1) continue;

        const [i, j] = simplex.vertices;
        const [x1, y1] = points[i];
        const [x2, y2] = points[j];

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Draw vertices
    for (const [x, y] of points) {
      ctx.beginPath();
      ctx.arc(x, y, POINT_RADIUS + 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.3)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, POINT_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = '#06b6d4';
      ctx.fill();
    }
  }, [cloud, complex, toCanvas, showComplex]);

  // Expected values for presets
  const expected = useMemo(() => {
    switch (preset) {
      case 'circle':
        return { beta0: 1, beta1: 1 };
      case 'figure8':
        return { beta0: 1, beta1: 2 };
      case 'clusters':
        return { beta0: 3, beta1: 0 };
      case 'annulus':
        return { beta0: 1, beta1: 1 };
      default:
        return { beta0: 0, beta1: 0 };
    }
  }, [preset]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      {/* Controls */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex flex-wrap gap-4 items-center">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Shape</label>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as PresetType)}
              className="bg-gray-800 text-white text-sm rounded px-3 py-1.5 border border-gray-600 focus:border-cyan-500 focus:outline-none"
            >
              <option value="circle">Circle (β₁=1)</option>
              <option value="figure8">Figure-8 (β₁=2)</option>
              <option value="clusters">3 Clusters (β₀=3)</option>
              <option value="annulus">Annulus (β₁=1)</option>
            </select>
          </div>

          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs text-gray-400 mb-1">
              ε = {epsilon.toFixed(3)}
            </label>
            <RangeInput
              min={0}
              max={maxEpsilon}
              step={maxEpsilon / 100}
              value={epsilon}
              onChange={(e) => setEpsilon(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showComplex}
              onChange={(e) => setShowComplex(e.target.checked)}
              className="accent-primary"
            />
            Show complex
          </label>

          <ActionButton primary size="default" onClick={generateCloud}>
            Regenerate
          </ActionButton>
        </div>
      </div>

      <div className="flex flex-col md:flex-row">
        {/* Canvas */}
        <div className="flex-1">
          <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
        </div>

        {/* Betti numbers panel */}
        <div className="w-full md:w-64 p-4 bg-gray-800/50 border-l border-gray-700">
          <h4 className="text-white font-medium mb-4">Betti Numbers</h4>

          {BETTI_INFO.map((info, i) => (
            <div
              key={info.dimension}
              className="mb-4 p-3 rounded-lg"
              style={{
                backgroundColor:
                  i < 2
                    ? `${DIMENSION_COLORS[info.dimension as 0 | 1].fill}20`
                    : 'rgba(100, 116, 139, 0.2)',
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className="text-2xl font-bold font-mono"
                  style={{
                    color:
                      i < 2
                        ? DIMENSION_COLORS[info.dimension as 0 | 1].fill
                        : '#64748b',
                  }}
                >
                  {info.symbol} = {bettiNumbers[i]}
                </span>
                {i < 2 && (
                  <span className="text-xs text-gray-400">
                    (expected: {i === 0 ? expected.beta0 : expected.beta1})
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-300">{info.name}</div>
              <div className="text-xs text-gray-500">{info.description}</div>
            </div>
          ))}

          {/* Simplex counts */}
          <div className="mt-4 pt-4 border-t border-gray-700">
            <h5 className="text-gray-400 text-xs mb-2">Simplex Counts</h5>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-cyan-400 font-mono">{counts.vertices}</div>
                <div className="text-xs text-gray-500">V</div>
              </div>
              <div>
                <div className="text-purple-400 font-mono">{counts.edges}</div>
                <div className="text-xs text-gray-500">E</div>
              </div>
              <div>
                <div className="text-pink-400 font-mono">{counts.triangles}</div>
                <div className="text-xs text-gray-500">T</div>
              </div>
            </div>
            <div className="text-center mt-2 text-xs text-gray-500">
              χ = V - E + T = {counts.vertices - counts.edges + counts.triangles}
            </div>
          </div>
        </div>
      </div>

      {/* Info panel */}
      <div className="p-4 border-t border-gray-700 bg-gray-800/30">
        <p className="text-gray-400 text-sm">
          <strong className="text-cyan-400">Betti numbers</strong> count topological
          features that persist across the filtration. Adjust ε to see how they change
          as the complex fills in.
        </p>
      </div>
    </div>
  );
}
