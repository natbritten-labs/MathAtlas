'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
  cluster: number;
}

interface Edge {
  source: string;
  target: string;
}

interface Preset {
  name: string;
  vertices: Vertex[];
  edges: Edge[];
  fiedlerVector: number[]; // Pre-computed for accuracy
}

const PRESETS: Preset[] = [
  {
    name: 'Two Triangles',
    vertices: [
      { id: 'a', x: 60, y: 60, label: '1', cluster: -1 },
      { id: 'b', x: 120, y: 120, label: '2', cluster: -1 },
      { id: 'c', x: 60, y: 180, label: '3', cluster: -1 },
      { id: 'd', x: 280, y: 60, label: '4', cluster: -1 },
      { id: 'e', x: 340, y: 120, label: '5', cluster: -1 },
      { id: 'f', x: 280, y: 180, label: '6', cluster: -1 },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'a' },
      { source: 'd', target: 'e' },
      { source: 'e', target: 'f' },
      { source: 'f', target: 'd' },
      { source: 'b', target: 'f' }, // Bridge edge
    ],
    fiedlerVector: [-0.465, -0.261, -0.465, 0.465, 0.465, 0.261],
  },
  {
    name: 'Barbell',
    vertices: [
      { id: 'a', x: 50, y: 80, label: '1', cluster: -1 },
      { id: 'b', x: 100, y: 40, label: '2', cluster: -1 },
      { id: 'c', x: 100, y: 120, label: '3', cluster: -1 },
      { id: 'd', x: 150, y: 80, label: '4', cluster: -1 },
      { id: 'e', x: 250, y: 80, label: '5', cluster: -1 },
      { id: 'f', x: 300, y: 40, label: '6', cluster: -1 },
      { id: 'g', x: 300, y: 120, label: '7', cluster: -1 },
      { id: 'h', x: 350, y: 80, label: '8', cluster: -1 },
    ],
    edges: [
      // Left clique
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
      { source: 'a', target: 'd' },
      { source: 'b', target: 'c' },
      { source: 'b', target: 'd' },
      { source: 'c', target: 'd' },
      // Right clique
      { source: 'e', target: 'f' },
      { source: 'e', target: 'g' },
      { source: 'e', target: 'h' },
      { source: 'f', target: 'g' },
      { source: 'f', target: 'h' },
      { source: 'g', target: 'h' },
      // Bridge
      { source: 'd', target: 'e' },
    ],
    fiedlerVector: [-0.383, -0.383, -0.383, -0.247, 0.247, 0.383, 0.383, 0.383],
  },
  {
    name: 'Path P₆',
    vertices: [
      { id: 'a', x: 40, y: 100, label: '1', cluster: -1 },
      { id: 'b', x: 110, y: 100, label: '2', cluster: -1 },
      { id: 'c', x: 180, y: 100, label: '3', cluster: -1 },
      { id: 'd', x: 250, y: 100, label: '4', cluster: -1 },
      { id: 'e', x: 320, y: 100, label: '5', cluster: -1 },
      { id: 'f', x: 390, y: 100, label: '6', cluster: -1 },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
      { source: 'd', target: 'e' },
      { source: 'e', target: 'f' },
    ],
    fiedlerVector: [-0.558, -0.408, -0.149, 0.149, 0.408, 0.558],
  },
];

/**
 * Demo 3: Spectral Clustering
 * Use Fiedler vector to partition graphs
 */
export function SpectralClustering() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [currentPreset, setCurrentPreset] = useState(0);
  const [vertices, setVertices] = useState<Vertex[]>(
    PRESETS[0].vertices.map((v) => ({ ...v, cluster: -1 }))
  );
  const [isClustered, setIsClustered] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const preset = PRESETS[currentPreset];

  const canvasWidth = 420;
  const canvasHeight = 200;
  const vertexRadius = 20;

  // Load preset
  const loadPreset = (index: number) => {
    setCurrentPreset(index);
    setVertices(PRESETS[index].vertices.map((v) => ({ ...v, cluster: -1 })));
    setIsClustered(false);
  };

  // Run clustering animation
  const runClustering = async () => {
    setIsAnimating(true);
    setIsClustered(false);

    // Reset clusters
    setVertices(preset.vertices.map((v) => ({ ...v, cluster: -1 })));
    await new Promise((r) => setTimeout(r, 500));

    // Animate assigning clusters based on Fiedler vector sign
    const fiedler = preset.fiedlerVector;

    for (let i = 0; i < preset.vertices.length; i++) {
      await new Promise((r) => setTimeout(r, 300));
      setVertices((prev) =>
        prev.map((v, idx) =>
          idx <= i ? { ...v, cluster: fiedler[idx] >= 0 ? 1 : 0 } : v
        )
      );
    }

    setIsClustered(true);
    setIsAnimating(false);
  };

  // Reset
  const handleReset = () => {
    setVertices(preset.vertices.map((v) => ({ ...v, cluster: -1 })));
    setIsClustered(false);
  };

  // Count vertices in each cluster
  const cluster0Count = vertices.filter((v) => v.cluster === 0).length;
  const cluster1Count = vertices.filter((v) => v.cluster === 1).length;

  // Count cut edges (edges between clusters)
  const cutEdges = isClustered
    ? preset.edges.filter((e) => {
        const srcIdx = preset.vertices.findIndex((v) => v.id === e.source);
        const tgtIdx = preset.vertices.findIndex((v) => v.id === e.target);
        const srcCluster = vertices[srcIdx]?.cluster;
        const tgtCluster = vertices[tgtIdx]?.cluster;
        return srcCluster !== -1 && tgtCluster !== -1 && srcCluster !== tgtCluster;
      }).length
    : 0;

  // Draw graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw edges
    preset.edges.forEach((edge) => {
      const sourceIdx = preset.vertices.findIndex((v) => v.id === edge.source);
      const targetIdx = preset.vertices.findIndex((v) => v.id === edge.target);
      const source = vertices[sourceIdx];
      const target = vertices[targetIdx];
      if (!source || !target) return;

      const isCutEdge =
        isClustered &&
        source.cluster !== -1 &&
        target.cluster !== -1 &&
        source.cluster !== target.cluster;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isCutEdge ? '#EF4444' : '#94A3B8';
      ctx.lineWidth = isCutEdge ? 3 : 2;
      if (isCutEdge) {
        ctx.setLineDash([5, 5]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (vertex.cluster === 0) {
        ctx.fillStyle = '#0EA5E9'; // Sky
      } else if (vertex.cluster === 1) {
        ctx.fillStyle = '#F43F5E'; // Rose
      } else {
        ctx.fillStyle = '#6366F1'; // Indigo (unclustered)
      }
      ctx.fill();

      ctx.strokeStyle =
        vertex.cluster === 0
          ? '#0369A1'
          : vertex.cluster === 1
            ? '#BE123C'
            : '#4338CA';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, preset, isClustered]);

  return (
    <div>
      {/* Preset selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={currentPreset === i}
            onPressedChange={() => loadPreset(i)}
            tone="indigo"
            size="default"
            key={i}
            disabled={isAnimating}
          >
            {p.name}
          </ToggleButton>
        ))}
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-3 border-2 border-indigo-200 dark:border-indigo-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Spectral clustering visualization"
          />
        </div>
        {isClustered && (
          <p className="text-xs text-center text-muted-foreground mt-2">
            Red dashed lines = cut edges (edges between clusters)
          </p>
        )}
      </div>

      {/* Fiedler vector display */}
      <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg border border-indigo-200 dark:border-indigo-800 mb-6">
        <div className="font-semibold text-indigo-900 dark:text-indigo-200 mb-3">
          Fiedler Vector (eigenvector of λ₂)
        </div>
        <div className="flex flex-wrap gap-2">
          {preset.fiedlerVector.map((val, i) => {
            const isPositive = val >= 0;
            const vertexCluster = vertices[i]?.cluster;
            return (
              <div
                key={i}
                className={`px-3 py-2 rounded font-mono text-sm border-2 ${
                  vertexCluster === -1
                    ? 'bg-secondary border-border'
                    : isPositive
                      ? 'bg-rose-100 dark:bg-rose-900/50 border-rose-300 dark:border-rose-700'
                      : 'bg-sky-100 dark:bg-sky-900/50 border-sky-300 dark:border-sky-700'
                }`}
              >
                <div className="text-xs text-muted-foreground mb-1">
                  v{i + 1}
                </div>
                <div
                  className={
                    vertexCluster === -1
                      ? 'text-foreground/80'
                      : isPositive
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-sky-700 dark:text-sky-300'
                  }
                >
                  {val >= 0 ? '+' : ''}
                  {val.toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>
        <div className="text-sm text-indigo-700 dark:text-indigo-300 mt-3">
          Cluster assignment: <strong>negative → Cluster A (blue)</strong>,{' '}
          <strong>positive → Cluster B (red)</strong>
        </div>
      </div>

      {/* Clustering stats */}
      {isClustered && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="p-3 bg-sky-50 dark:bg-sky-900/30 rounded-lg text-center border border-sky-200 dark:border-sky-800">
            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">
              {cluster0Count}
            </div>
            <div className="text-xs text-sky-700 dark:text-sky-300">Cluster A</div>
          </div>
          <div className="p-3 bg-rose-50 dark:bg-rose-900/30 rounded-lg text-center border border-rose-200 dark:border-rose-800">
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              {cluster1Count}
            </div>
            <div className="text-xs text-rose-700 dark:text-rose-300">Cluster B</div>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-center border border-amber-200 dark:border-amber-800">
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {cutEdges}
            </div>
            <div className="text-xs text-amber-700 dark:text-amber-300">Cut Edges</div>
          </div>
        </div>
      )}

      {/* Result message */}
      {isClustered && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6 text-center">
          <div className="font-bold text-emerald-700 dark:text-emerald-300">
            Spectral clustering complete!
          </div>
          <div className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
            The graph is partitioned into 2 clusters with {cutEdges} edge
            {cutEdges !== 1 ? 's' : ''} crossing the cut.
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button
          onClick={runClustering}
          disabled={isAnimating || isClustered}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          {isAnimating ? 'Clustering...' : 'Run Clustering'}
        </button>
        <button
          onClick={handleReset}
          disabled={isAnimating}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 text-foreground/80 font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-6 mb-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-sky-500"></div>
          <span className="text-muted-foreground">Cluster A (negative)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-rose-500"></div>
          <span className="text-muted-foreground">Cluster B (positive)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-indigo-500"></div>
          <span className="text-muted-foreground">Unclustered</span>
        </div>
      </div>

    </div>
  );
}
