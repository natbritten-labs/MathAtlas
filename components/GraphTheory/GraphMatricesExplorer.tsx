'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface Edge {
  source: string;
  target: string;
}

interface Preset {
  name: string;
  vertices: Vertex[];
  edges: Edge[];
}

type Matrix = number[][];

const PRESETS: Preset[] = [
  {
    name: 'Path P₄',
    vertices: [
      { id: 'a', x: 50, y: 100, label: '1' },
      { id: 'b', x: 150, y: 100, label: '2' },
      { id: 'c', x: 250, y: 100, label: '3' },
      { id: 'd', x: 350, y: 100, label: '4' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
    ],
  },
  {
    name: 'Cycle C₄',
    vertices: [
      { id: 'a', x: 100, y: 50, label: '1' },
      { id: 'b', x: 300, y: 50, label: '2' },
      { id: 'c', x: 300, y: 150, label: '3' },
      { id: 'd', x: 100, y: 150, label: '4' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
      { source: 'd', target: 'a' },
    ],
  },
  {
    name: 'Complete K₄',
    vertices: [
      { id: 'a', x: 200, y: 30, label: '1' },
      { id: 'b', x: 100, y: 120, label: '2' },
      { id: 'c', x: 200, y: 170, label: '3' },
      { id: 'd', x: 300, y: 120, label: '4' },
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
    name: 'Star S₄',
    vertices: [
      { id: 'a', x: 200, y: 100, label: '1' },
      { id: 'b', x: 100, y: 50, label: '2' },
      { id: 'c', x: 300, y: 50, label: '3' },
      { id: 'd', x: 200, y: 180, label: '4' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
      { source: 'a', target: 'd' },
    ],
  },
];

/**
 * Demo 1: Graph Matrices Explorer
 * Visualize Adjacency, Degree, and Laplacian matrices
 */
export function GraphMatricesExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices, setVertices] = useState<Vertex[]>(PRESETS[0].vertices);
  const [edges, setEdges] = useState<Edge[]>(PRESETS[0].edges);
  const [currentPreset, setCurrentPreset] = useState(0);
  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>(null);
  const [activeMatrix, setActiveMatrix] = useState<'A' | 'D' | 'L'>('A');

  const canvasWidth = 400;
  const canvasHeight = 200;
  const vertexRadius = 18;

  // Build Adjacency Matrix
  const buildAdjacencyMatrix = useCallback((): Matrix => {
    const n = vertices.length;
    const A: Matrix = Array(n)
      .fill(null)
      .map(() => Array(n).fill(0));

    const idxMap = new Map(vertices.map((v, i) => [v.id, i]));

    edges.forEach((e) => {
      const i = idxMap.get(e.source);
      const j = idxMap.get(e.target);
      if (i !== undefined && j !== undefined) {
        A[i][j] = 1;
        A[j][i] = 1;
      }
    });

    return A;
  }, [vertices, edges]);

  // Build Degree Matrix
  const buildDegreeMatrix = useCallback((A: Matrix): Matrix => {
    const n = A.length;
    const D: Matrix = Array(n)
      .fill(null)
      .map(() => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      D[i][i] = A[i].reduce((sum, val) => sum + val, 0);
    }

    return D;
  }, []);

  // Build Laplacian Matrix L = D - A
  const buildLaplacianMatrix = useCallback((A: Matrix, D: Matrix): Matrix => {
    const n = A.length;
    const L: Matrix = Array(n)
      .fill(null)
      .map(() => Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        L[i][j] = D[i][j] - A[i][j];
      }
    }

    return L;
  }, []);

  const A = buildAdjacencyMatrix();
  const D = buildDegreeMatrix(A);
  const L = buildLaplacianMatrix(A, D);

  const matrices = { A, D, L };
  const currentMatrix = matrices[activeMatrix];

  // Load preset
  const loadPreset = (index: number) => {
    setVertices(PRESETS[index].vertices);
    setEdges(PRESETS[index].edges);
    setCurrentPreset(index);
    setSelectedVertex(null);
    setHoveredCell(null);
  };

  // Find vertex at position
  const findVertexAt = useCallback(
    (x: number, y: number): Vertex | undefined => {
      return vertices.find((v) => {
        const dx = v.x - x;
        const dy = v.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= vertexRadius;
      });
    },
    [vertices]
  );

  // Check if edge exists
  const edgeExists = useCallback(
    (source: string, target: string): boolean => {
      return edges.some(
        (e) =>
          (e.source === source && e.target === target) ||
          (e.source === target && e.target === source)
      );
    },
    [edges]
  );

  // Toggle edge between two vertices
  const toggleEdge = (v1: string, v2: string) => {
    if (edgeExists(v1, v2)) {
      setEdges(
        edges.filter(
          (e) =>
            !(
              (e.source === v1 && e.target === v2) ||
              (e.source === v2 && e.target === v1)
            )
        )
      );
    } else {
      setEdges([...edges, { source: v1, target: v2 }]);
    }
  };

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvasWidth / rect.width);
    const y = (e.clientY - rect.top) * (canvasHeight / rect.height);

    const vertex = findVertexAt(x, y);

    if (vertex) {
      if (selectedVertex && selectedVertex !== vertex.id) {
        toggleEdge(selectedVertex, vertex.id);
        setSelectedVertex(null);
      } else if (selectedVertex === vertex.id) {
        setSelectedVertex(null);
      } else {
        setSelectedVertex(vertex.id);
      }
    } else {
      setSelectedVertex(null);
    }
  };

  // Get cell color based on value
  const getCellColor = (value: number, isHighlighted: boolean): string => {
    if (isHighlighted) {
      return 'bg-amber-200 dark:bg-amber-700';
    }
    if (value === 0) {
      return 'bg-secondary';
    }
    if (value > 0) {
      return value >= 3 ? 'bg-indigo-400 dark:bg-indigo-600' : 'bg-indigo-200 dark:bg-indigo-800';
    }
    return 'bg-rose-200 dark:bg-rose-800';
  };

  // Draw graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const idxMap = new Map(vertices.map((v, i) => [v.id, i]));

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const srcIdx = idxMap.get(edge.source)!;
      const tgtIdx = idxMap.get(edge.target)!;

      const isHighlighted =
        hoveredCell &&
        ((hoveredCell.row === srcIdx && hoveredCell.col === tgtIdx) ||
          (hoveredCell.row === tgtIdx && hoveredCell.col === srcIdx));

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isHighlighted ? '#F59E0B' : '#6366F1';
      ctx.lineWidth = isHighlighted ? 4 : 2;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex, idx) => {
      const isSelected = vertex.id === selectedVertex;
      const isHighlighted =
        hoveredCell && (hoveredCell.row === idx || hoveredCell.col === idx);

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = isHighlighted
        ? '#F59E0B'
        : isSelected
          ? '#4F46E5'
          : '#6366F1';
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#312E81' : '#4338CA';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, selectedVertex, hoveredCell]);

  return (
    <div>
      {/* Preset selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((preset, i) => (
          <ToggleButton
            pressed={currentPreset === i}
            onPressedChange={() => loadPreset(i)}
            tone="indigo"
            size="default"
            key={i}
          >
            {preset.name}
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
            onClick={handleCanvasClick}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Graph visualization"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click a vertex to select, click two vertices to toggle edge
        </p>
      </div>

      {/* Matrix selector */}
      <div className="flex justify-center gap-2 mb-4">
        {(['A', 'D', 'L'] as const).map((m) => (
          <ToggleButton
            pressed={activeMatrix === m}
            onPressedChange={() => setActiveMatrix(m)}
            tone="indigo"
            size="default"
            key={m}
            className="font-semibold"
          >
            {m === 'A' ? 'Adjacency (A)' : m === 'D' ? 'Degree (D)' : 'Laplacian (L)'}
          </ToggleButton>
        ))}
      </div>

      {/* Matrix display */}
      <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg border border-indigo-200 dark:border-indigo-800 mb-6">
        <div className="text-center font-semibold text-indigo-900 dark:text-indigo-200 mb-3">
          {activeMatrix === 'A'
            ? 'Adjacency Matrix A'
            : activeMatrix === 'D'
              ? 'Degree Matrix D'
              : 'Laplacian Matrix L = D - A'}
        </div>

        <div className="flex justify-center">
          <div className="inline-block">
            {/* Column headers */}
            <div className="flex">
              <div className="w-8 h-8"></div>
              {vertices.map((v) => (
                <div
                  key={v.id}
                  className="w-10 h-8 flex items-center justify-center text-sm font-semibold text-indigo-700 dark:text-indigo-300"
                >
                  {v.label}
                </div>
              ))}
            </div>

            {/* Matrix rows */}
            {currentMatrix.map((row, i) => (
              <div key={i} className="flex">
                <div className="w-8 h-10 flex items-center justify-center text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                  {vertices[i].label}
                </div>
                {row.map((val, j) => {
                  const isHighlighted =
                    hoveredCell?.row === i && hoveredCell?.col === j;
                  return (
                    <div
                      key={j}
                      className={`w-10 h-10 flex items-center justify-center text-sm font-mono font-bold border border-indigo-200 dark:border-indigo-700 transition-colors cursor-pointer ${getCellColor(val, isHighlighted)}`}
                      onMouseEnter={() => setHoveredCell({ row: i, col: j })}
                      onMouseLeave={() => setHoveredCell(null)}
                    >
                      {val}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Matrix properties */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {vertices.length}
          </div>
          <div className="text-xs text-muted-foreground">Vertices (n)</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {edges.length}
          </div>
          <div className="text-xs text-muted-foreground">Edges (m)</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {vertices.length}×{vertices.length}
          </div>
          <div className="text-xs text-muted-foreground">Matrix Size</div>
        </div>
      </div>

      {/* Reset button */}
      <div className="flex justify-center mb-6">
        <button
          onClick={() => loadPreset(currentPreset)}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Graph
        </button>
      </div>

    </div>
  );
}
