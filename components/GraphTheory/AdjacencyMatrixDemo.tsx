'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
}

/**
 * Demo 4: Adjacency Matrix Visualizer
 * Click matrix cells to toggle edges, see graph update in real-time
 */
export function AdjacencyMatrixDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>([
    { id: '0', x: 100, y: 50, label: 'A' },
    { id: '1', x: 200, y: 50, label: 'B' },
    { id: '2', x: 200, y: 150, label: 'C' },
    { id: '3', x: 100, y: 150, label: 'D' },
  ]);

  // Adjacency matrix (symmetric for undirected graph)
  const [matrix, setMatrix] = useState<number[][]>([
    [0, 1, 0, 1],
    [1, 0, 1, 0],
    [0, 1, 0, 1],
    [1, 0, 1, 0],
  ]);

  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>(null);

  const canvasWidth = 300;
  const canvasHeight = 200;
  const vertexRadius = 22;

  // Toggle edge in matrix (keeps it symmetric for undirected)
  const toggleEdge = (row: number, col: number) => {
    if (row === col) return; // No self-loops

    const newMatrix = matrix.map((r) => [...r]);
    const newValue = matrix[row][col] === 0 ? 1 : 0;
    newMatrix[row][col] = newValue;
    newMatrix[col][row] = newValue; // Symmetric
    setMatrix(newMatrix);
  };

  // Reset to initial state
  const handleReset = () => {
    setMatrix([
      [0, 1, 0, 1],
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [1, 0, 1, 0],
    ]);
  };

  // Get edges from matrix
  const getEdges = useCallback(() => {
    const edges: { source: number; target: number }[] = [];
    for (let i = 0; i < matrix.length; i++) {
      for (let j = i + 1; j < matrix[i].length; j++) {
        if (matrix[i][j] === 1) {
          edges.push({ source: i, target: j });
        }
      }
    }
    return edges;
  }, [matrix]);

  // Draw graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const edges = getEdges();

    // Determine highlighted edge from hovered cell
    const highlightedEdge =
      hoveredCell && hoveredCell.row !== hoveredCell.col
        ? { source: Math.min(hoveredCell.row, hoveredCell.col), target: Math.max(hoveredCell.row, hoveredCell.col) }
        : null;

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices[edge.source];
      const target = vertices[edge.target];

      const isHighlighted =
        highlightedEdge &&
        edge.source === highlightedEdge.source &&
        edge.target === highlightedEdge.target;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isHighlighted ? '#06B6D4' : '#0D9488';
      ctx.lineWidth = isHighlighted ? 5 : 3;
      ctx.stroke();
    });

    // Draw potential edge (if hovering over a 0 cell)
    if (
      hoveredCell &&
      hoveredCell.row !== hoveredCell.col &&
      matrix[hoveredCell.row][hoveredCell.col] === 0
    ) {
      const source = vertices[hoveredCell.row];
      const target = vertices[hoveredCell.col];

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw vertices
    vertices.forEach((vertex, index) => {
      const isHighlighted =
        hoveredCell &&
        (hoveredCell.row === index || hoveredCell.col === index) &&
        hoveredCell.row !== hoveredCell.col;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = isHighlighted ? '#06B6D4' : '#14B8A6';
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? '#0891B2' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, matrix, hoveredCell, getEdges]);

  // Count edges
  const edgeCount = getEdges().length;

  return (
    <div>
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Matrix */}
        <div>
          <h4 className="font-semibold text-foreground mb-3">Adjacency Matrix</h4>
          <div className="inline-block">
            {/* Column headers */}
            <div className="flex ml-8">
              {vertices.map((v) => (
                <div
                  key={v.id}
                  className="w-10 h-8 flex items-center justify-center font-bold text-module"
                >
                  {v.label}
                </div>
              ))}
            </div>

            {/* Matrix rows */}
            {matrix.map((row, rowIndex) => (
              <div key={rowIndex} className="flex">
                {/* Row header */}
                <div className="w-8 h-10 flex items-center justify-center font-bold text-module">
                  {vertices[rowIndex].label}
                </div>

                {/* Matrix cells */}
                {row.map((cell, colIndex) => {
                  const isDiagonal = rowIndex === colIndex;
                  const isHovered =
                    hoveredCell?.row === rowIndex && hoveredCell?.col === colIndex;

                  return (
                    <button
                      key={colIndex}
                      onClick={() => toggleEdge(rowIndex, colIndex)}
                      onMouseEnter={() => setHoveredCell({ row: rowIndex, col: colIndex })}
                      onMouseLeave={() => setHoveredCell(null)}
                      disabled={isDiagonal}
                      className={`w-10 h-10 flex items-center justify-center font-mono text-lg border transition-colors ${
                        isDiagonal
                          ? 'bg-secondary text-gray-400 cursor-not-allowed'
                          : cell === 1
                            ? isHovered
                              ? 'bg-cyan-200 dark:bg-cyan-800 text-cyan-900 dark:text-cyan-100 border-cyan-400'
                              : 'bg-primary/10 text-teal-800 dark:text-teal-200 border-primary/30 hover:bg-teal-200 dark:hover:bg-teal-800'
                            : isHovered
                              ? 'bg-gray-200 dark:bg-gray-600 border-gray-400'
                              : 'bg-card border-border hover:bg-muted/50'
                      }`}
                    >
                      {cell}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <p className="mt-3 text-sm text-muted-foreground">
            Click a cell to toggle the edge. Diagonal is always 0 (no self-loops).
          </p>
        </div>

        {/* Graph Visualization */}
        <div>
          <h4 className="font-semibold text-foreground mb-3">Graph</h4>
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className="bg-card rounded w-full"
              aria-label="Graph visualization"
            />
          </div>
          <div className="mt-3 flex gap-4 text-sm">
            <span className="text-module">|V| = {vertices.length}</span>
            <span className="text-cyan-600 dark:text-cyan-400">|E| = {edgeCount}</span>
          </div>
        </div>
      </div>

      {/* Reset Button */}
      <div className="flex justify-center">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Matrix
        </button>
      </div>
    </div>
  );
}
