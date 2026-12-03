'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  generateCircle,
  generateFigure8,
  generateClusters,
  generateAnnulus,
  normalizePointCloud,
  buildVietorisRips,
  maxPairwiseDistance,
  DIMENSION_COLORS,
} from '@/lib/tda';
import type { Point2D, PointCloud, SimplicialComplex } from '@/lib/tda';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type PresetType = 'circle' | 'figure8' | 'clusters' | 'annulus';

/**
 * Interactive Vietoris-Rips complex builder - the hero demo of TDA
 *
 * Shows how simplicial complexes are constructed from point clouds
 * by connecting points within distance epsilon and filling cliques.
 */
export function VietorisRipsBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<PresetType>('circle');
  const [cloud, setCloud] = useState<PointCloud<Point2D> | null>(null);
  const [epsilon, setEpsilon] = useState(0.3);
  const [maxEpsilon, setMaxEpsilon] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showRadii, setShowRadii] = useState(true);
  const [showEdges, setShowEdges] = useState(true);
  const [showTriangles, setShowTriangles] = useState(true);
  const animRef = useRef<number>(0);
  const playRef = useRef(false);

  const WIDTH = 600;
  const HEIGHT = 450;
  const PADDING = 50;
  const POINT_RADIUS = 6;

  // Generate point cloud
  const generateCloud = useCallback(() => {
    let newCloud: PointCloud<Point2D>;
    const n = 25;
    const noise = 0.08;

    switch (preset) {
      case 'circle':
        newCloud = generateCircle(n, 1, noise);
        break;
      case 'figure8':
        newCloud = generateFigure8(n, 1, noise);
        break;
      case 'clusters':
        newCloud = generateClusters(3, 8, 0.15);
        break;
      case 'annulus':
        newCloud = generateAnnulus(n, 0.4, 1, noise);
        break;
      default:
        newCloud = generateCircle(n, 1, noise);
    }

    const normalized = normalizePointCloud(newCloud);
    setCloud(normalized);
    setMaxEpsilon(maxPairwiseDistance(normalized) * 0.6);
    setEpsilon(0);
  }, [preset]);

  // Initial generation
  useEffect(() => {
    generateCloud();
  }, [preset]);

  // Build VR complex
  const complex = useMemo<SimplicialComplex | null>(() => {
    if (!cloud) return null;
    return buildVietorisRips(cloud, epsilon, 2);
  }, [cloud, epsilon]);

  // Compute Betti numbers (simple approximation)
  const bettiNumbers = useMemo(() => {
    if (!complex || !cloud) return [0, 0];

    // β₀: Count connected components using Union-Find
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

    // Union vertices connected by edges
    for (const simplex of complex.simplices) {
      if (simplex.dimension === 1) {
        union(simplex.vertices[0], simplex.vertices[1]);
      }
    }

    const components = new Set<number>();
    for (let i = 0; i < n; i++) {
      components.add(find(i));
    }
    const beta0 = components.size;

    // β₁: Euler characteristic approximation
    const vertices = complex.simplices.filter((s) => s.dimension === 0).length;
    const edges = complex.simplices.filter((s) => s.dimension === 1).length;
    const triangles = complex.simplices.filter((s) => s.dimension === 2).length;

    const chi = vertices - edges + triangles;
    const beta1 = Math.max(0, beta0 - chi);

    return [beta0, beta1];
  }, [complex, cloud]);

  // Animation playback
  useEffect(() => {
    playRef.current = isPlaying;

    if (isPlaying) {
      const animate = () => {
        if (!playRef.current) return;

        setEpsilon((prev) => {
          const next = prev + maxEpsilon * 0.005;
          if (next >= maxEpsilon) {
            setIsPlaying(false);
            return maxEpsilon;
          }
          return next;
        });

        animRef.current = requestAnimationFrame(animate);
      };

      animRef.current = requestAnimationFrame(animate);
    }

    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying, maxEpsilon]);

  // Transform point to canvas coordinates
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

    // Draw epsilon radii around points
    if (showRadii) {
      const radiusPixels = (epsilon / 2) * ((WIDTH - 2 * PADDING) / 2);

      for (const [x, y] of points) {
        ctx.beginPath();
        ctx.arc(x, y, radiusPixels, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.08)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Draw triangles (2-simplices)
    if (showTriangles) {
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

        ctx.fillStyle = 'rgba(236, 72, 153, 0.25)';
        ctx.fill();
      }
    }

    // Draw edges (1-simplices)
    if (showEdges) {
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;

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
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i];

      // Glow
      ctx.beginPath();
      ctx.arc(x, y, POINT_RADIUS + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.3)';
      ctx.fill();

      // Point
      ctx.beginPath();
      ctx.arc(x, y, POINT_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = '#06b6d4';
      ctx.fill();
      ctx.strokeStyle = '#0e7490';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }, [cloud, complex, epsilon, toCanvas, showRadii, showEdges, showTriangles]);

  // Simplex counts
  const counts = useMemo(() => {
    if (!complex) return { vertices: 0, edges: 0, triangles: 0 };
    return {
      vertices: complex.simplices.filter((s) => s.dimension === 0).length,
      edges: complex.simplices.filter((s) => s.dimension === 1).length,
      triangles: complex.simplices.filter((s) => s.dimension === 2).length,
    };
  }, [complex]);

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

          {/* Epsilon slider */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-gray-400 mb-1">
              Radius ε = {epsilon.toFixed(3)}
            </label>
            <RangeInput
              min={0}
              max={maxEpsilon}
              step={maxEpsilon / 200}
              value={epsilon}
              onChange={(e) => {
                setEpsilon(Number(e.target.value));
                setIsPlaying(false);
              }}
              className="w-full"
            />
          </div>

          {/* Play/Pause button */}
          <ActionButton
            primary
            tone={isPlaying ? 'amber' : undefined}
            size="default"
            onClick={() => {
              if (epsilon >= maxEpsilon) setEpsilon(0);
              setIsPlaying(!isPlaying);
            }}
          >
            {isPlaying ? 'Pause' : epsilon >= maxEpsilon ? 'Replay' : 'Play'}
          </ActionButton>

          {/* Regenerate */}
          <ActionButton
            onClick={() => {
              generateCloud();
              setIsPlaying(false);
            }}
            size="default"
          >
            New Points
          </ActionButton>
        </div>

        {/* Display toggles */}
        <div className="flex gap-4 mt-3">
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showRadii}
              onChange={(e) => setShowRadii(e.target.checked)}
              className="accent-primary"
            />
            ε-balls
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showEdges}
              onChange={(e) => setShowEdges(e.target.checked)}
              className="accent-purple-500"
            />
            Edges
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showTriangles}
              onChange={(e) => setShowTriangles(e.target.checked)}
              className="accent-pink-500"
            />
            Triangles
          </label>
        </div>
      </div>

      {/* Canvas */}
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />

      {/* Stats panel */}
      <div className="p-4 border-t border-gray-700 bg-gray-800/50">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {/* Simplex counts */}
          <div className="text-center">
            <div className="text-cyan-400 text-2xl font-bold">{counts.vertices}</div>
            <div className="text-gray-400 text-xs">Vertices</div>
          </div>
          <div className="text-center">
            <div className="text-purple-400 text-2xl font-bold">{counts.edges}</div>
            <div className="text-gray-400 text-xs">Edges</div>
          </div>
          <div className="text-center">
            <div className="text-pink-400 text-2xl font-bold">{counts.triangles}</div>
            <div className="text-gray-400 text-xs">Triangles</div>
          </div>

          {/* Betti numbers */}
          <div className="text-center">
            <div className="text-2xl font-bold" style={{ color: DIMENSION_COLORS[0].fill }}>
              {bettiNumbers[0]}
            </div>
            <div className="text-gray-400 text-xs">β₀ (components)</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold" style={{ color: DIMENSION_COLORS[1].fill }}>
              {bettiNumbers[1]}
            </div>
            <div className="text-gray-400 text-xs">β₁ (loops)</div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 pt-3 border-t border-gray-700 text-xs text-gray-400">
          <p>
            The <strong className="text-cyan-400">Vietoris-Rips complex</strong> connects
            points within distance ε and fills in all cliques. Watch how topological
            features (components, loops) appear and disappear as ε increases.
          </p>
        </div>
      </div>
    </div>
  );
}
