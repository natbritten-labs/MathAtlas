'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Play } from 'lucide-react';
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

interface GraphPreset {
  name: string;
  hasPath: boolean;
  vertices: Vertex[];
  edges: Edge[];
}

/**
 * Demo 3: Hamiltonian Path Explorer
 * Try to find paths visiting all vertices exactly once
 */
export function HamiltonianPathExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const presets: GraphPreset[] = [
    {
      name: 'Pentagon (Has Path)',
      hasPath: true,
      vertices: [
        { id: 'a', x: 200, y: 40, label: 'A' },
        { id: 'b', x: 320, y: 100, label: 'B' },
        { id: 'c', x: 280, y: 200, label: 'C' },
        { id: 'd', x: 120, y: 200, label: 'D' },
        { id: 'e', x: 80, y: 100, label: 'E' },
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
      name: 'Spider (No Path)',
      hasPath: false,
      // Three legs hang off the center, so there are three degree-1 vertices;
      // a path has only two endpoints, so no Hamiltonian path exists.
      vertices: [
        { id: 'a', x: 120, y: 80, label: 'A' },
        { id: 'b', x: 60, y: 40, label: 'B' },
        { id: 'c', x: 200, y: 130, label: 'C' },
        { id: 'd', x: 200, y: 30, label: 'D' },
        { id: 'e', x: 280, y: 80, label: 'E' },
        { id: 'f', x: 340, y: 40, label: 'F' },
      ],
      edges: [
        { source: 'c', target: 'a' },
        { source: 'a', target: 'b' },
        { source: 'c', target: 'd' },
        { source: 'c', target: 'e' },
        { source: 'e', target: 'f' },
      ],
    },
    {
      name: 'Complete K5 (Has Cycle)',
      hasPath: true,
      vertices: [
        { id: 'a', x: 200, y: 30, label: 'A' },
        { id: 'b', x: 320, y: 90, label: 'B' },
        { id: 'c', x: 280, y: 200, label: 'C' },
        { id: 'd', x: 120, y: 200, label: 'D' },
        { id: 'e', x: 80, y: 90, label: 'E' },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'a', target: 'c' },
        { source: 'a', target: 'd' },
        { source: 'a', target: 'e' },
        { source: 'b', target: 'c' },
        { source: 'b', target: 'd' },
        { source: 'b', target: 'e' },
        { source: 'c', target: 'd' },
        { source: 'c', target: 'e' },
        { source: 'd', target: 'e' },
      ],
    },
    {
      name: 'Star Graph (No Path)',
      hasPath: false,
      vertices: [
        { id: 'a', x: 200, y: 120, label: 'A' },
        { id: 'b', x: 200, y: 40, label: 'B' },
        { id: 'c', x: 300, y: 120, label: 'C' },
        { id: 'd', x: 200, y: 200, label: 'D' },
        { id: 'e', x: 100, y: 120, label: 'E' },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'a', target: 'c' },
        { source: 'a', target: 'd' },
        { source: 'a', target: 'e' },
      ],
    },
  ];

  const [currentPreset, setCurrentPreset] = useState(0);
  const [vertices, setVertices] = useState<Vertex[]>(presets[0].vertices);
  const [edges, setEdges] = useState<Edge[]>(presets[0].edges);

  const [userPath, setUserPath] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchPath, setSearchPath] = useState<string[]>([]);
  const [foundPath, setFoundPath] = useState<string[] | null>(null);
  const [backtrackCount, setBacktrackCount] = useState(0);

  const canvasWidth = 400;
  const canvasHeight = 240;
  const vertexRadius = 22;

  // Get neighbors
  const getNeighbors = useCallback(
    (vertexId: string): string[] => {
      return edges
        .filter((e) => e.source === vertexId || e.target === vertexId)
        .map((e) => (e.source === vertexId ? e.target : e.source));
    },
    [edges]
  );

  // Load preset
  const loadPreset = (index: number) => {
    setCurrentPreset(index);
    setVertices(presets[index].vertices);
    setEdges(presets[index].edges);
    setUserPath([]);
    setSearchPath([]);
    setFoundPath(null);
    setBacktrackCount(0);
  };

  // User clicks to build path manually
  const handleVertexClick = (vertexId: string) => {
    if (isSearching) return;

    if (userPath.length === 0) {
      // Start new path
      setUserPath([vertexId]);
    } else {
      const last = userPath[userPath.length - 1];

      if (userPath.includes(vertexId)) {
        // Clicking visited vertex - backtrack
        const idx = userPath.indexOf(vertexId);
        setUserPath(userPath.slice(0, idx + 1));
      } else if (getNeighbors(last).includes(vertexId)) {
        // Valid next vertex
        setUserPath([...userPath, vertexId]);
      }
    }
  };

  // Backtracking search with animation
  const runBacktrackingSearch = async () => {
    setIsSearching(true);
    setUserPath([]);
    setFoundPath(null);
    setBacktrackCount(0);

    let backtracks = 0;
    let found: string[] | null = null;

    const search = async (
      path: string[],
      visited: Set<string>
    ): Promise<boolean> => {
      setSearchPath([...path]);
      await new Promise((r) => setTimeout(r, 200));

      if (path.length === vertices.length) {
        found = [...path];
        return true;
      }

      const current = path[path.length - 1];
      const neighbors = getNeighbors(current);

      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          path.push(neighbor);

          if (await search(path, visited)) {
            return true;
          }

          // Backtrack
          path.pop();
          visited.delete(neighbor);
          backtracks++;
          setBacktrackCount(backtracks);
          setSearchPath([...path]);
          await new Promise((r) => setTimeout(r, 150));
        }
      }

      return false;
    };

    // Try starting from each vertex
    for (const start of vertices) {
      const visited = new Set<string>([start.id]);
      const path = [start.id];

      if (await search(path, visited)) {
        break;
      }
    }

    setFoundPath(found);
    setSearchPath([]);
    setIsSearching(false);
  };

  // Reset
  const handleReset = () => {
    setUserPath([]);
    setSearchPath([]);
    setFoundPath(null);
    setBacktrackCount(0);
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

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const activePath = isSearching ? searchPath : userPath;

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      // Check if this edge is in the path
      let isPathEdge = false;
      for (let i = 0; i < activePath.length - 1; i++) {
        const from = activePath[i];
        const to = activePath[i + 1];
        if (
          (from === edge.source && to === edge.target) ||
          (from === edge.target && to === edge.source)
        ) {
          isPathEdge = true;
          break;
        }
      }

      // Check if in found path
      let isFoundEdge = false;
      if (foundPath) {
        for (let i = 0; i < foundPath.length - 1; i++) {
          const from = foundPath[i];
          const to = foundPath[i + 1];
          if (
            (from === edge.source && to === edge.target) ||
            (from === edge.target && to === edge.source)
          ) {
            isFoundEdge = true;
            break;
          }
        }
      }

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);

      if (isFoundEdge) {
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 5;
      } else if (isPathEdge) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 4;
      } else {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
      }
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const pathIndex = activePath.indexOf(vertex.id);
      const isInPath = pathIndex !== -1;
      const isCurrent = pathIndex === activePath.length - 1 && activePath.length > 0;
      const isInFoundPath = foundPath?.includes(vertex.id);

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (isInFoundPath) {
        ctx.fillStyle = '#10B981';
      } else if (isCurrent) {
        ctx.fillStyle = '#F59E0B';
      } else if (isInPath) {
        ctx.fillStyle = '#06B6D4';
      } else {
        ctx.fillStyle = '#94A3B8';
      }
      ctx.fill();

      ctx.strokeStyle = isCurrent ? '#D97706' : isInPath || isInFoundPath ? '#0891B2' : '#64748B';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);

      // Path order number
      if (isInPath || (foundPath && isInFoundPath)) {
        const orderIdx = foundPath ? foundPath.indexOf(vertex.id) : pathIndex;
        ctx.font = 'bold 10px system-ui';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(
          String(orderIdx + 1),
          vertex.x + vertexRadius - 4,
          vertex.y - vertexRadius + 4
        );
      }
    });
  }, [vertices, edges, userPath, searchPath, foundPath, isSearching]);

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const vertex = findVertexAt(x, y);
    if (vertex) {
      handleVertexClick(vertex.id);
    }
  };

  const userFoundPath = userPath.length === vertices.length;

  return (
    <div>
      {/* Preset Selector */}
      <div className="flex flex-wrap gap-2 mb-6 justify-center">
        {presets.map((preset, i) => (
          <ToggleButton
            pressed={currentPreset === i}
            onPressedChange={() => loadPreset(i)}
            size="default"
            key={i}
            disabled={isSearching}
          >
            {preset.name}
          </ToggleButton>
        ))}
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Hamiltonian path explorer"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click vertices to build a path visiting each exactly once
        </p>
      </div>

      {/* Status */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">
            {(isSearching ? searchPath : userPath).length} / {vertices.length}
          </div>
          <div className="text-xs text-muted-foreground">Vertices Visited</div>
        </div>
        <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
            {backtrackCount}
          </div>
          <div className="text-xs text-amber-700 dark:text-amber-300">Backtracks</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            presets[currentPreset].hasPath
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-lg font-bold ${
              presets[currentPreset].hasPath
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {presets[currentPreset].hasPath ? 'Yes' : 'No'}
          </div>
          <div className="text-xs text-muted-foreground">Has Path?</div>
        </div>
      </div>

      {/* Result Messages */}
      {userFoundPath && (
        <div className="p-4 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800 mb-6 text-center">
          <div className="font-bold text-green-700 dark:text-green-300 text-lg">
            You found a Hamiltonian path!
          </div>
          <div className="text-sm text-green-600 dark:text-green-400 mt-1">
            Path: {userPath.map((id) => vertices.find((v) => v.id === id)?.label).join(' → ')}
          </div>
        </div>
      )}

      {foundPath && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6 text-center">
          <div className="font-bold text-emerald-700 dark:text-emerald-300 text-lg">
            Algorithm found a path!
          </div>
          <div className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
            Path: {foundPath.map((id) => vertices.find((v) => v.id === id)?.label).join(' → ')}
          </div>
          <div className="text-xs text-emerald-500 dark:text-emerald-500 mt-1">
            (after {backtrackCount} backtracks)
          </div>
        </div>
      )}

      {foundPath === null && !isSearching && backtrackCount > 0 && (
        <div className="p-4 bg-red-50 dark:bg-red-900/30 rounded-lg border border-red-200 dark:border-red-800 mb-6 text-center">
          <div className="font-bold text-red-700 dark:text-red-300 text-lg">
            No Hamiltonian path exists!
          </div>
          <div className="text-sm text-red-600 dark:text-red-400 mt-1">
            Exhaustive search complete after {backtrackCount} backtracks
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={runBacktrackingSearch}
          disabled={isSearching}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          Run Backtracking
        </button>
        <button
          onClick={handleReset}
          disabled={isSearching}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 disabled:opacity-50 rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>
    </div>
  );
}
