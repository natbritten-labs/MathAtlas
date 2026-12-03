'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
  degree: number;
  addedAt: number; // Step when vertex was added
}

interface Edge {
  source: string;
  target: string;
  addedAt: number;
}

/**
 * Demo 3: Scale-Free Networks (Barabási-Albert)
 * Shows preferential attachment and "rich get richer" phenomenon
 */
export function ScaleFreeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices, setVertices] = useState<Vertex[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [m] = useState(2); // Edges per new vertex
  const maxVertices = 20;

  const canvasWidth = 400;
  const canvasHeight = 300;
  const vertexRadius = 14;

  // Initialize with a small complete graph
  const initialize = useCallback(() => {
    const initialCount = m + 1; // Start with m+1 vertices
    const newVertices: Vertex[] = [];
    const newEdges: Edge[] = [];

    // Create initial vertices in circle
    for (let i = 0; i < initialCount; i++) {
      const angle = (2 * Math.PI * i) / initialCount - Math.PI / 2;
      newVertices.push({
        id: `v${i}`,
        x: canvasWidth / 2 + 60 * Math.cos(angle),
        y: canvasHeight / 2 + 50 * Math.sin(angle),
        label: String(i + 1),
        degree: initialCount - 1,
        addedAt: 0,
      });
    }

    // Fully connect initial vertices
    for (let i = 0; i < initialCount; i++) {
      for (let j = i + 1; j < initialCount; j++) {
        newEdges.push({ source: `v${i}`, target: `v${j}`, addedAt: 0 });
      }
    }

    setVertices(newVertices);
    setEdges(newEdges);
    setStep(0);
    setIsPlaying(false);
  }, [m]);

  // Add one vertex with preferential attachment
  const addVertex = useCallback(() => {
    if (vertices.length >= maxVertices) {
      setIsPlaying(false);
      return;
    }

    const newStep = step + 1;
    const newIdx = vertices.length;

    // Calculate total degree for probability
    const totalDegree = vertices.reduce((sum, v) => sum + v.degree, 0);

    // Select m vertices with probability proportional to degree
    const selected = new Set<number>();
    const newEdges: Edge[] = [];

    while (selected.size < m && selected.size < vertices.length) {
      let r = Math.random() * totalDegree;
      for (let j = 0; j < vertices.length; j++) {
        r -= vertices[j].degree;
        if (r <= 0 && !selected.has(j)) {
          selected.add(j);
          newEdges.push({
            source: `v${j}`,
            target: `v${newIdx}`,
            addedAt: newStep,
          });
          break;
        }
      }
    }

    // Position new vertex - use radial layout based on when added
    const angle = (2 * Math.PI * newIdx) / maxVertices - Math.PI / 2;
    const radius = 80 + (newIdx / maxVertices) * 40;

    const newVertex: Vertex = {
      id: `v${newIdx}`,
      x: canvasWidth / 2 + radius * Math.cos(angle),
      y: canvasHeight / 2 + radius * Math.sin(angle),
      label: String(newIdx + 1),
      degree: selected.size,
      addedAt: newStep,
    };

    // Update degrees of connected vertices
    const updatedVertices = vertices.map((v) => {
      const idx = parseInt(v.id.slice(1));
      if (selected.has(idx)) {
        return { ...v, degree: v.degree + 1 };
      }
      return v;
    });

    setVertices([...updatedVertices, newVertex]);
    setEdges((prev) => [...prev, ...newEdges]);
    setStep(newStep);
  }, [vertices, step, m]);

  // Auto-play animation
  useEffect(() => {
    if (!isPlaying) return;

    const timer = setTimeout(() => {
      addVertex();
    }, 800);

    return () => clearTimeout(timer);
  }, [isPlaying, addVertex]);

  // Initialize on mount
  useEffect(() => {
    initialize();
  }, [initialize]);

  // Compute degree distribution
  const degreeDistribution = useCallback(() => {
    const dist = new Map<number, number>();
    vertices.forEach((v) => {
      dist.set(v.degree, (dist.get(v.degree) || 0) + 1);
    });
    return Array.from(dist.entries()).sort((a, b) => a[0] - b[0]);
  }, [vertices]);

  // Find hub vertices (top 3 by degree)
  const hubs = useMemo(
    () => [...vertices].sort((a, b) => b.degree - a.degree).slice(0, 3),
    [vertices]
  );
  const hubIds = useMemo(() => new Set(hubs.map((h) => h.id)), [hubs]);
  const maxDegree = hubs.length > 0 ? hubs[0].degree : 0;

  // Draw graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const isNew = edge.addedAt === step;
      const isHubEdge = hubIds.has(edge.source) || hubIds.has(edge.target);

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isNew ? '#10B981' : isHubEdge ? '#D946EF' : '#E879F9';
      ctx.lineWidth = isNew ? 3 : isHubEdge ? 2 : 1;
      ctx.globalAlpha = isNew ? 1 : 0.6;
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const isHub = hubIds.has(vertex.id);
      const isNew = vertex.addedAt === step && step > 0;
      const radius = isHub ? vertexRadius + 4 : vertexRadius;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, radius, 0, Math.PI * 2);

      if (isNew) {
        ctx.fillStyle = '#10B981';
        ctx.strokeStyle = '#059669';
      } else if (isHub) {
        ctx.fillStyle = '#D946EF';
        ctx.strokeStyle = '#A21CAF';
      } else {
        ctx.fillStyle = '#F0ABFC';
        ctx.strokeStyle = '#E879F9';
      }

      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${isHub ? '11px' : '9px'} system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, step, hubIds]);

  const distribution = degreeDistribution();

  return (
    <div>
      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-fuchsia-50 to-pink-50 dark:from-fuchsia-950 dark:to-pink-950 rounded-lg p-3 border-2 border-fuchsia-200 dark:border-fuchsia-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Barabási-Albert scale-free network"
          />
        </div>
        <div className="flex justify-center gap-6 mt-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded-full bg-fuchsia-500"></div>
            <span>Hub vertices</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-fuchsia-300"></div>
            <span>Regular vertices</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span>New vertex</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-4 mb-6">
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          disabled={vertices.length >= maxVertices}
          className="flex items-center gap-2 px-6 py-3 bg-fuchsia-600 hover:bg-fuchsia-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          {isPlaying ? 'Pause' : vertices.length >= maxVertices ? 'Complete' : 'Play'}
        </button>
        <button
          onClick={() => !isPlaying && addVertex()}
          disabled={isPlaying || vertices.length >= maxVertices}
          className="flex items-center gap-2 px-4 py-3 bg-muted hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 text-foreground/80 font-semibold rounded-lg transition-colors"
        >
          Step
        </button>
        <button
          onClick={initialize}
          className="flex items-center gap-2 px-4 py-3 bg-muted hover:bg-gray-300 dark:hover:bg-gray-600 text-foreground/80 font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="p-3 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-fuchsia-600 dark:text-fuchsia-400">
            {vertices.length}
          </div>
          <div className="text-xs text-fuchsia-700 dark:text-fuchsia-300">Vertices</div>
        </div>
        <div className="p-3 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-fuchsia-600 dark:text-fuchsia-400">
            {edges.length}
          </div>
          <div className="text-xs text-fuchsia-700 dark:text-fuchsia-300">Edges</div>
        </div>
        <div className="p-3 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-fuchsia-600 dark:text-fuchsia-400">
            {maxDegree}
          </div>
          <div className="text-xs text-fuchsia-700 dark:text-fuchsia-300">Max Degree</div>
        </div>
        <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {step}
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-300">Steps</div>
        </div>
      </div>

      {/* Degree distribution */}
      <div className="p-4 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg border border-fuchsia-200 dark:border-fuchsia-800 mb-6">
        <div className="font-semibold text-fuchsia-900 dark:text-fuchsia-200 mb-3 text-center">
          Degree Distribution
        </div>
        <div className="flex items-end justify-center gap-1 h-20">
          {distribution.map(([degree, count]) => (
            <div key={degree} className="flex flex-col items-center">
              <div
                className="w-8 bg-fuchsia-500 rounded-t"
                style={{ height: `${(count / vertices.length) * 60 + 10}px` }}
              ></div>
              <div className="text-xs text-muted-foreground mt-1">{degree}</div>
            </div>
          ))}
        </div>
        <div className="text-center text-xs text-muted-foreground mt-2">
          Degree (number of connections)
        </div>
      </div>

      {/* Hub info */}
      {hubs.length > 0 && (
        <div className="p-4 bg-fuchsia-100 dark:bg-fuchsia-900/50 rounded-lg border border-fuchsia-300 dark:border-fuchsia-700 mb-6">
          <div className="font-bold text-fuchsia-800 dark:text-fuchsia-200 mb-2">
            Hub Vertices (Most Connected)
          </div>
          <div className="flex gap-4 justify-center">
            {hubs.map((hub, i) => (
              <div key={hub.id} className="text-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                    i === 0
                      ? 'bg-fuchsia-600'
                      : i === 1
                        ? 'bg-fuchsia-500'
                        : 'bg-fuchsia-400'
                  }`}
                >
                  {hub.label}
                </div>
                <div className="text-sm text-fuchsia-700 dark:text-fuchsia-300 mt-1">
                  Degree: {hub.degree}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
