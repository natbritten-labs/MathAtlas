'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Palette } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { getCanvasPoint } from '@/lib/canvas-pointer';

interface ColoredVertex {
  id: string;
  x: number;
  y: number;
  label: string;
  color: number | null;
}

interface Edge {
  source: string;
  target: string;
}

interface GraphPreset {
  name: string;
  chromaticNumber: number;
  vertices: ColoredVertex[];
  edges: Edge[];
}

const COLORS = ['#EF4444', '#3B82F6', '#22C55E', '#F59E0B', '#8B5CF6', '#EC4899'];
const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Amber', 'Violet', 'Pink'];

/**
 * Demo 1: Chromatic Number Explorer
 * Interactive graph coloring with preset graphs
 */
export function ChromaticNumberExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const presets: GraphPreset[] = [
    {
      name: 'Cycle C5 (χ=3)',
      chromaticNumber: 3,
      vertices: [
        { id: 'a', x: 200, y: 40, label: 'A', color: null },
        { id: 'b', x: 320, y: 100, label: 'B', color: null },
        { id: 'c', x: 280, y: 220, label: 'C', color: null },
        { id: 'd', x: 120, y: 220, label: 'D', color: null },
        { id: 'e', x: 80, y: 100, label: 'E', color: null },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'b', target: 'c' },
        { source: 'c', target: 'd' },
        { source: 'd', target: 'e' },
        { source: 'e', target: 'a' },
      ],
    },
    {
      name: 'Bipartite K₂,₃ (χ=2)',
      chromaticNumber: 2,
      vertices: [
        { id: 'a', x: 120, y: 80, label: 'A', color: null },
        { id: 'b', x: 280, y: 80, label: 'B', color: null },
        { id: 'c', x: 80, y: 200, label: 'C', color: null },
        { id: 'd', x: 200, y: 200, label: 'D', color: null },
        { id: 'e', x: 320, y: 200, label: 'E', color: null },
      ],
      edges: [
        { source: 'a', target: 'c' },
        { source: 'a', target: 'd' },
        { source: 'a', target: 'e' },
        { source: 'b', target: 'c' },
        { source: 'b', target: 'd' },
        { source: 'b', target: 'e' },
      ],
    },
    {
      name: 'Complete K4 (χ=4)',
      chromaticNumber: 4,
      vertices: [
        { id: 'a', x: 200, y: 50, label: 'A', color: null },
        { id: 'b', x: 320, y: 150, label: 'B', color: null },
        { id: 'c', x: 200, y: 230, label: 'C', color: null },
        { id: 'd', x: 80, y: 150, label: 'D', color: null },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'a', target: 'c' },
        { source: 'a', target: 'd' },
        { source: 'b', target: 'c' },
        { source: 'b', target: 'd' },
        { source: 'c', target: 'd' },
      ],
    },
    {
      name: 'Petersen (χ=3)',
      chromaticNumber: 3,
      vertices: [
        { id: 'a', x: 200, y: 30, label: 'A', color: null },
        { id: 'b', x: 310, y: 100, label: 'B', color: null },
        { id: 'c', x: 270, y: 220, label: 'C', color: null },
        { id: 'd', x: 130, y: 220, label: 'D', color: null },
        { id: 'e', x: 90, y: 100, label: 'E', color: null },
        { id: 'f', x: 200, y: 80, label: 'F', color: null },
        { id: 'g', x: 260, y: 130, label: 'G', color: null },
        { id: 'h', x: 235, y: 185, label: 'H', color: null },
        { id: 'i', x: 165, y: 185, label: 'I', color: null },
        { id: 'j', x: 140, y: 130, label: 'J', color: null },
      ],
      edges: [
        // Outer pentagon
        { source: 'a', target: 'b' },
        { source: 'b', target: 'c' },
        { source: 'c', target: 'd' },
        { source: 'd', target: 'e' },
        { source: 'e', target: 'a' },
        // Inner pentagram
        { source: 'f', target: 'h' },
        { source: 'h', target: 'j' },
        { source: 'j', target: 'g' },
        { source: 'g', target: 'i' },
        { source: 'i', target: 'f' },
        // Spokes
        { source: 'a', target: 'f' },
        { source: 'b', target: 'g' },
        { source: 'c', target: 'h' },
        { source: 'd', target: 'i' },
        { source: 'e', target: 'j' },
      ],
    },
  ];

  const [currentPreset, setCurrentPreset] = useState(0);
  const [vertices, setVertices] = useState<ColoredVertex[]>(presets[0].vertices);
  const [edges, setEdges] = useState<Edge[]>(presets[0].edges);
  const [selectedColor, setSelectedColor] = useState(0);
  // Announced after each colouring, so keyboard and screen reader users hear the result.
  const [announcement, setAnnouncement] = useState('');

  const canvasWidth = 400;
  const canvasHeight = 270;
  const vertexRadius = 22;

  // Load preset
  const loadPreset = (index: number) => {
    setCurrentPreset(index);
    setVertices(presets[index].vertices.map((v) => ({ ...v, color: null })));
    setEdges(presets[index].edges);
  };

  // Check for conflicts
  const getConflicts = useCallback((): Edge[] => {
    return edges.filter((e) => {
      const source = vertices.find((v) => v.id === e.source);
      const target = vertices.find((v) => v.id === e.target);
      return (
        source?.color !== null &&
        target?.color !== null &&
        source?.color === target?.color
      );
    });
  }, [vertices, edges]);

  // Get number of colors used
  const getColorsUsed = useCallback((): number => {
    const usedColors = new Set(
      vertices.filter((v) => v.color !== null).map((v) => v.color)
    );
    return usedColors.size;
  }, [vertices]);

  // Check if all vertices are colored
  const isComplete = useCallback((): boolean => {
    return vertices.every((v) => v.color !== null);
  }, [vertices]);

  // Find vertex at position
  const findVertexAt = useCallback(
    (x: number, y: number): ColoredVertex | undefined => {
      return vertices.find((v) => {
        const dx = v.x - x;
        const dy = v.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= vertexRadius;
      });
    },
    [vertices]
  );

  // Color a vertex
  const colorVertex = (vertexId: string) => {
    const next = vertices.map((v) =>
      v.id === vertexId ? { ...v, color: selectedColor } : v
    );
    setVertices(next);

    const label = next.find((v) => v.id === vertexId)?.label ?? vertexId;
    const used = new Set(next.filter((v) => v.color !== null).map((v) => v.color)).size;
    const clashes = edges.filter((e) => {
      const a = next.find((v) => v.id === e.source)?.color ?? null;
      const b = next.find((v) => v.id === e.target)?.color ?? null;
      return a !== null && a === b;
    }).length;
    setAnnouncement(
      `${label} coloured ${COLOR_NAMES[selectedColor]}. ${used} ${used === 1 ? 'colour' : 'colours'} used, ` +
        `${clashes} ${clashes === 1 ? 'conflict' : 'conflicts'}.`
    );
  };

  // Clear all colors
  const clearColors = () => {
    setVertices(vertices.map((v) => ({ ...v, color: null })));
  };

  // Reset to current preset
  const handleReset = () => {
    loadPreset(currentPreset);
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const conflicts = getConflicts();

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const isConflict = conflicts.some(
        (c) =>
          (c.source === edge.source && c.target === edge.target) ||
          (c.source === edge.target && c.target === edge.source)
      );

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isConflict ? '#EF4444' : '#CBD5E1';
      ctx.lineWidth = isConflict ? 4 : 2;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (vertex.color !== null) {
        ctx.fillStyle = COLORS[vertex.color];
      } else {
        ctx.fillStyle = '#94A3B8';
      }
      ctx.fill();

      ctx.strokeStyle = vertex.color !== null ? '#1F2937' : '#64748B';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, getConflicts]);

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { x, y } = getCanvasPoint(e, canvas);

    const vertex = findVertexAt(x, y);
    if (vertex) {
      colorVertex(vertex.id);
    }
  };

  const conflicts = getConflicts();
  const colorsUsed = getColorsUsed();
  const complete = isComplete();
  const isValid = conflicts.length === 0;
  const isOptimal = complete && isValid && colorsUsed === presets[currentPreset].chromaticNumber;

  return (
    <div>
      {/* Preset Selector */}
      <div className="flex flex-wrap gap-2 mb-6 justify-center">
        {presets.map((preset, i) => (
          <ToggleButton
            pressed={currentPreset === i}
            onPressedChange={() => loadPreset(i)}
            tone="violet"
            size="default"
            key={i}
          >
            {preset.name}
          </ToggleButton>
        ))}
      </div>

      {/* Color Palette */}
      <div className="flex items-center justify-center gap-2 mb-6">
        <Palette className="w-5 h-5 text-gray-500" />
        <span className="text-sm text-muted-foreground mr-2">Select color:</span>
        {COLORS.map((color, i) => (
          <button
            key={i}
            onClick={() => setSelectedColor(i)}
            className={`w-8 h-8 rounded-full transition-transform ${
              selectedColor === i ? 'ring-4 ring-offset-2 ring-gray-400 scale-110' : ''
            }`}
            style={{ backgroundColor: color }}
            title={COLOR_NAMES[i]}
            aria-label={COLOR_NAMES[i]}
            aria-pressed={selectedColor === i}
          />
        ))}
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950 rounded-lg p-3 border-2 border-violet-200 dark:border-violet-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Graph coloring canvas"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click a vertex, or use the vertex buttons below, to color it with the selected color
        </p>
        {/* The same action without a pointer: one button per vertex. */}
        <div
          role="group"
          aria-label="Vertices"
          className="flex flex-wrap items-center justify-center gap-2 mt-3"
        >
          {vertices.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => colorVertex(v.id)}
              aria-label={`Vertex ${v.label}, ${
                v.color === null ? 'uncoloured' : COLOR_NAMES[v.color]
              }. Color it ${COLOR_NAMES[selectedColor]}`}
              className="w-9 h-9 rounded-full border-2 border-gray-500 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
              style={{ backgroundColor: v.color === null ? '#94A3B8' : COLORS[v.color] }}
            >
              {v.label}
            </button>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </div>

      {/* Status */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">
            {colorsUsed}
          </div>
          <div className="text-xs text-muted-foreground">Colors Used</div>
        </div>
        <div className="p-3 bg-violet-50 dark:bg-violet-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-violet-600 dark:text-violet-400">
            {presets[currentPreset].chromaticNumber}
          </div>
          <div className="text-xs text-violet-700 dark:text-violet-300">χ(G) Optimal</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            isValid
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-xl font-bold ${
              isValid
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {conflicts.length}
          </div>
          <div className="text-xs text-muted-foreground">Conflicts</div>
        </div>
      </div>

      {/* Result Messages */}
      {complete && isValid && (
        <div
          className={`p-4 rounded-lg border mb-6 text-center ${
            isOptimal
              ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800'
              : 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800'
          }`}
        >
          <div
            className={`font-bold text-lg ${
              isOptimal
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {isOptimal ? 'Perfect! Optimal coloring!' : 'Valid coloring, but not optimal'}
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            {isOptimal
              ? `You used exactly χ(G) = ${colorsUsed} colors`
              : `You used ${colorsUsed} colors, but χ(G) = ${presets[currentPreset].chromaticNumber}`}
          </div>
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="p-4 bg-red-50 dark:bg-red-900/30 rounded-lg border border-red-200 dark:border-red-800 mb-6 text-center">
          <div className="font-bold text-red-700 dark:text-red-300">
            Conflict detected!
          </div>
          <div className="text-sm text-red-600 dark:text-red-400">
            Adjacent vertices have the same color
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center">
        <ActionButton onClick={clearColors} size="default" className="gap-2">
          Clear Colors
        </ActionButton>
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>
    </div>
  );
}
