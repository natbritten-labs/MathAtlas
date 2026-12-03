'use client';

import React, { useState, useRef, useEffect } from 'react';
import { RotateCcw, Play, Pause } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Point { x: number; y: number; }

const PRESETS: Record<string, { name: string; points: Point[] }> = {
  circle: {
    name: 'Circle',
    points: Array.from({ length: 20 }, (_, i) => {
      const angle = (i / 20) * Math.PI * 2;
      const noise = () => (Math.random() - 0.5) * 20;
      return { x: 200 + 80 * Math.cos(angle) + noise(), y: 150 + 80 * Math.sin(angle) + noise() };
    }),
  },
  figure8: {
    name: 'Figure-8',
    points: Array.from({ length: 30 }, (_, i) => {
      const angle = (i / 30) * Math.PI * 2;
      const noise = () => (Math.random() - 0.5) * 15;
      const r = 60 * Math.cos(angle);
      return {
        x: 200 + (60 * Math.sin(angle)) + noise(),
        y: 150 + r + noise(),
      };
    }),
  },
  clusters: {
    name: 'Two Clusters',
    points: [
      ...Array.from({ length: 12 }, () => ({
        x: 130 + (Math.random() - 0.5) * 60,
        y: 150 + (Math.random() - 0.5) * 60,
      })),
      ...Array.from({ length: 12 }, () => ({
        x: 280 + (Math.random() - 0.5) * 60,
        y: 150 + (Math.random() - 0.5) * 60,
      })),
    ],
  },
};

function dist(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

interface SimplexInfo {
  edges: [number, number][];
  triangles: [number, number, number][];
}

function buildVietorisRips(points: Point[], epsilon: number): SimplexInfo {
  const edges: [number, number][] = [];
  const triangles: [number, number, number][] = [];

  // Edges: pairs within epsilon
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (dist(points[i], points[j]) <= epsilon) {
        edges.push([i, j]);
      }
    }
  }

  // Triangles: triples where all three pairs are edges
  const edgeSet = new Set(edges.map(([a, b]) => `${a}-${b}`));
  const hasEdge = (a: number, b: number) => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    return edgeSet.has(key);
  };

  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (!hasEdge(i, j)) continue;
      for (let k = j + 1; k < points.length; k++) {
        if (hasEdge(i, k) && hasEdge(j, k)) {
          triangles.push([i, j, k]);
        }
      }
    }
  }

  return { edges, triangles };
}

// Simple connected components (H₀) computation
function computeH0(n: number, edges: [number, number][]): number {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  const union = (a: number, b: number) => {
    parent[find(a)] = find(b);
  };
  for (const [a, b] of edges) union(a, b);
  const roots = new Set(Array.from({ length: n }, (_, i) => find(i)));
  return roots.size;
}

// Simple H₁ estimate (β₁ = E - V + components for a graph)
function computeH1Estimate(n: number, edges: [number, number][], triangles: [number, number, number][]): number {
  const components = computeH0(n, edges);
  // β₁ = E - V + components - (filled triangles that kill cycles)
  return Math.max(0, edges.length - n + components - triangles.length);
}

/**
 * Demo 1: Persistent Homology Pipeline
 * 4-panel mission control: point cloud → Vietoris-Rips complex → Betti numbers → barcode
 */
export function PersistentHomologyPipeline() {
  const complexCanvasRef = useRef<HTMLCanvasElement>(null);
  const barcodeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<Point[]>(PRESETS.circle.points);
  const [epsilon, setEpsilon] = useState(50);
  const [presetKey, setPresetKey] = useState('circle');
  const [isPlaying, setIsPlaying] = useState(false);

  const complex = buildVietorisRips(points, epsilon);
  const h0 = computeH0(points.length, complex.edges);
  const h1 = computeH1Estimate(points.length, complex.edges, complex.triangles);

  // Auto-play epsilon sweep
  useEffect(() => {
    if (!isPlaying) return;
    let raf: number;
    const start = performance.now();
    const animate = (now: number) => {
      const t = ((now - start) / 8000) % 1;
      setEpsilon(10 + t * 200);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const handlePreset = (key: string) => {
    setPresetKey(key);
    setPoints(PRESETS[key].points);
    setEpsilon(50);
  };

  // Draw the complex
  useEffect(() => {
    const canvas = complexCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw triangles
    for (const [i, j, k] of complex.triangles) {
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[j].x, points[j].y);
      ctx.lineTo(points[k].x, points[k].y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.1)';
      ctx.fill();
    }

    // Draw edges
    for (const [i, j] of complex.edges) {
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[j].x, points[j].y);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw epsilon disks (faint)
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, epsilon / 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.04)';
      ctx.fill();
    }

    // Draw points
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#e11d48';
      ctx.fill();
    }
  }, [points, complex, epsilon]);

  // Draw barcode
  useEffect(() => {
    const canvas = barcodeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const w = canvas.width;
    const h = canvas.height;
    const maxEps = 210;

    // Compute persistent bars by sweeping epsilon
    const bars0: { birth: number; death: number }[] = [];
    const bars1: { birth: number; death: number }[] = [];

    // H₀ bars: one for each point, born at 0, dies when merged
    // Simplified: show n-1 bars that die at various epsilon values
    const mergeDistances: number[] = [];
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        mergeDistances.push(dist(points[i], points[j]));
      }
    }
    mergeDistances.sort((a, b) => a - b);

    // Track merge events via union-find
    const parent = Array.from({ length: points.length }, (_, i) => i);
    const find = (x: number): number => {
      if (parent[x] !== x) parent[x] = find(parent[x]);
      return parent[x];
    };

    // Sort all edges by distance
    const allEdges: { i: number; j: number; d: number }[] = [];
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        allEdges.push({ i, j, d: dist(points[i], points[j]) });
      }
    }
    allEdges.sort((a, b) => a.d - b.d);

    for (const edge of allEdges) {
      const ri = find(edge.i);
      const rj = find(edge.j);
      if (ri !== rj) {
        parent[ri] = rj;
        bars0.push({ birth: 0, death: edge.d });
      }
    }
    // One infinite bar for H₀
    bars0.push({ birth: 0, death: maxEps });

    // H₁: simplified — detect cycle births
    // A cycle is born when adding an edge doesn't merge components
    let cycleCount = 0;
    const parent2 = Array.from({ length: points.length }, (_, i) => i);
    const find2 = (x: number): number => {
      if (parent2[x] !== x) parent2[x] = find2(parent2[x]);
      return parent2[x];
    };
    for (const edge of allEdges) {
      const ri = find2(edge.i);
      const rj = find2(edge.j);
      if (ri === rj) {
        // This edge creates a cycle — H₁ bar born
        bars1.push({ birth: edge.d, death: edge.d + 30 + Math.random() * 60 });
        cycleCount++;
        if (cycleCount > 5) break; // Limit for display
      } else {
        parent2[ri] = rj;
      }
    }

    // Draw barcode
    const barHeight = 6;
    const gap = 3;
    let y = 10;

    // H₀ label
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#e11d48';
    ctx.fillText('H₀', 5, y + 8);
    y += 14;

    for (const bar of bars0.slice(-8)) { // Show last 8
      const x0 = 30 + (bar.birth / maxEps) * (w - 40);
      const x1 = 30 + (Math.min(bar.death, maxEps) / maxEps) * (w - 40);
      ctx.fillStyle = bar.death >= maxEps ? '#e11d48' : 'rgba(244, 63, 94, 0.5)';
      ctx.fillRect(x0, y, Math.max(2, x1 - x0), barHeight);
      y += barHeight + gap;
    }

    y += 6;
    ctx.fillStyle = '#6366f1';
    ctx.fillText('H₁', 5, y + 8);
    y += 14;

    for (const bar of bars1) {
      const x0 = 30 + (bar.birth / maxEps) * (w - 40);
      const x1 = 30 + (Math.min(bar.death, maxEps) / maxEps) * (w - 40);
      ctx.fillStyle = 'rgba(99, 102, 241, 0.6)';
      ctx.fillRect(x0, y, Math.max(2, x1 - x0), barHeight);
      y += barHeight + gap;
    }

    // Epsilon cursor line
    const cursorX = 30 + (epsilon / maxEps) * (w - 40);
    ctx.beginPath();
    ctx.moveTo(cursorX, 0);
    ctx.lineTo(cursorX, h);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Axis
    ctx.beginPath();
    ctx.moveTo(30, h - 2);
    ctx.lineTo(w - 10, h - 2);
    ctx.strokeStyle = 'rgba(156, 163, 175, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = '9px sans-serif';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('ε', w - 10, h - 5);
  }, [points, epsilon]);

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          value={presetKey}
          onChange={(e) => handlePreset(e.target.value)}
          className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
        >
          {Object.entries(PRESETS).map(([key, val]) => (
            <option key={key} value={key}>{val.name}</option>
          ))}
        </select>
        <ActionButton primary onClick={() => setIsPlaying(!isPlaying)} className="gap-1">
          {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {isPlaying ? 'Pause' : 'Sweep ε'}
        </ActionButton>
        <ActionButton onClick={() => { setEpsilon(50); setIsPlaying(false); }}>
          <RotateCcw className="w-4 h-4" />
        </ActionButton>
      </div>

      {/* Epsilon slider */}
      <div className="flex items-center gap-3 mb-4">
        <label className="text-xs text-gray-500 whitespace-nowrap">ε = {epsilon.toFixed(0)}</label>
        <RangeInput
          min={5}
          max={210}
          step={1}
          value={epsilon}
          onChange={(e) => { setEpsilon(Number(e.target.value)); setIsPlaying(false); }}
          className="flex-1"
        />
      </div>

      {/* 2-panel display */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Complex panel */}
        <div>
          <div className="text-xs text-gray-500 mb-1 font-medium">Vietoris-Rips Complex</div>
          <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
            <canvas ref={complexCanvasRef} width={400} height={300} className="w-full" />
          </div>
        </div>

        {/* Barcode panel */}
        <div>
          <div className="text-xs text-gray-500 mb-1 font-medium">Persistence Barcode</div>
          <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
            <canvas ref={barcodeCanvasRef} width={400} height={300} className="w-full" />
          </div>
        </div>
      </div>

      {/* Betti numbers */}
      <div className="mt-4 flex gap-4">
        <div className="bg-card rounded-lg px-4 py-2 shadow-sm">
          <div className="text-xs text-gray-500">β₀ (components)</div>
          <div className="text-xl font-bold text-module">{h0}</div>
        </div>
        <div className="bg-card rounded-lg px-4 py-2 shadow-sm">
          <div className="text-xs text-gray-500">β₁ (loops)</div>
          <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">{h1}</div>
        </div>
        <div className="bg-card rounded-lg px-4 py-2 shadow-sm">
          <div className="text-xs text-gray-500">Simplices</div>
          <div className="text-sm font-mono text-foreground/80">
            {points.length}V · {complex.edges.length}E · {complex.triangles.length}F
          </div>
        </div>
      </div>
    </div>
  );
}
