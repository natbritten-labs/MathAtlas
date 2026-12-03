'use client';

import React, { useState, useCallback, useRef } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: number;
  x: number;
  y: number;
}

interface Edge {
  id: number;
  from: number;
  to: number;
}

interface ActionEntry {
  type: 'vertex' | 'edge';
  vertexId?: number;
  edgeId?: number;
}

function segmentsIntersect(
  ax1: number, ay1: number, ax2: number, ay2: number,
  bx1: number, by1: number, bx2: number, by2: number
): boolean {
  const d1x = ax2 - ax1;
  const d1y = ay2 - ay1;
  const d2x = bx2 - bx1;
  const d2y = by2 - by1;

  const cross = d1x * d2y - d1y * d2x;
  if (Math.abs(cross) < 1e-10) return false;

  const dx = bx1 - ax1;
  const dy = by1 - ay1;

  const t = (dx * d2y - dy * d2x) / cross;
  const u = (dx * d1y - dy * d1x) / cross;

  return t > 0.01 && t < 0.99 && u > 0.01 && u < 0.99;
}

function findCrossingEdges(vertices: Vertex[], edges: Edge[]): Set<number> {
  const crossingIds = new Set<number>();
  const vertexMap = new Map(vertices.map((v) => [v.id, v]));

  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const e1 = edges[i];
      const e2 = edges[j];

      // Skip edges that share a vertex
      if (e1.from === e2.from || e1.from === e2.to || e1.to === e2.from || e1.to === e2.to) {
        continue;
      }

      const v1a = vertexMap.get(e1.from);
      const v1b = vertexMap.get(e1.to);
      const v2a = vertexMap.get(e2.from);
      const v2b = vertexMap.get(e2.to);

      if (!v1a || !v1b || !v2a || !v2b) continue;

      if (segmentsIntersect(v1a.x, v1a.y, v1b.x, v1b.y, v2a.x, v2a.y, v2b.x, v2b.y)) {
        crossingIds.add(e1.id);
        crossingIds.add(e2.id);
      }
    }
  }
  return crossingIds;
}

const MAX_VERTICES = 10;

export function PlanarGraphDrawer() {
  const [vertices, setVertices] = useState<Vertex[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [selectedVertex, setSelectedVertex] = useState<number | null>(null);
  const [history, setHistory] = useState<ActionEntry[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const nextVertexId = useRef(1);
  const nextEdgeId = useRef(1);
  const svgRef = useRef<SVGSVGElement>(null);

  const crossingEdges = findCrossingEdges(vertices, edges);
  const isPlanar = crossingEdges.size === 0;

  const getSvgCoords = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const svgPt = pt.matrixTransform(ctm.inverse());
    return { x: svgPt.x, y: svgPt.y };
  }, []);

  const handleSvgClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (dragging !== null) return;
      const target = e.target as SVGElement;
      if (target.closest('[data-vertex]')) return;

      const coords = getSvgCoords(e);
      if (!coords) return;

      if (vertices.length >= MAX_VERTICES) return;

      const id = nextVertexId.current++;
      setVertices((prev) => [...prev, { id, x: coords.x, y: coords.y }]);
      setHistory((prev) => [...prev, { type: 'vertex', vertexId: id }]);
      setSelectedVertex(null);
    },
    [vertices.length, dragging, getSvgCoords]
  );

  const handleVertexClick = useCallback(
    (vertexId: number) => {
      if (dragging !== null) return;

      if (selectedVertex === null) {
        setSelectedVertex(vertexId);
      } else if (selectedVertex === vertexId) {
        setSelectedVertex(null);
      } else {
        // Check if edge already exists
        const exists = edges.some(
          (e) =>
            (e.from === selectedVertex && e.to === vertexId) ||
            (e.from === vertexId && e.to === selectedVertex)
        );
        if (!exists) {
          const id = nextEdgeId.current++;
          setEdges((prev) => [...prev, { id, from: selectedVertex, to: vertexId }]);
          setHistory((prev) => [...prev, { type: 'edge', edgeId: id }]);
        }
        setSelectedVertex(null);
      }
    },
    [selectedVertex, edges, dragging]
  );

  const handlePointerDown = useCallback(
    (e: React.MouseEvent | React.TouchEvent, vertexId: number) => {
      e.preventDefault();
      e.stopPropagation();
      setDragging(vertexId);
    },
    []
  );

  const handlePointerMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement> | React.TouchEvent<SVGSVGElement>) => {
      if (dragging === null) return;
      const coords = getSvgCoords(e);
      if (!coords) return;
      setVertices((prev) =>
        prev.map((v) => (v.id === dragging ? { ...v, x: coords.x, y: coords.y } : v))
      );
    },
    [dragging, getSvgCoords]
  );

  const handlePointerUp = useCallback(() => {
    if (dragging !== null) {
      setDragging(null);
    }
  }, [dragging]);

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    if (last.type === 'edge') {
      setEdges((prev) => prev.filter((e) => e.id !== last.edgeId));
    } else if (last.type === 'vertex') {
      setVertices((prev) => prev.filter((v) => v.id !== last.vertexId));
      setEdges((prev) =>
        prev.filter((e) => e.from !== last.vertexId && e.to !== last.vertexId)
      );
      // Also remove any edge history entries for removed edges
      setHistory((prev) =>
        prev.filter(
          (h) =>
            h.type !== 'edge' ||
            !edges.some(
              (e) =>
                e.id === h.edgeId &&
                (e.from === last.vertexId || e.to === last.vertexId)
            )
        )
      );
    }
    setSelectedVertex(null);
  }, [history, edges]);

  const handleClearAll = useCallback(() => {
    setVertices([]);
    setEdges([]);
    setHistory([]);
    setSelectedVertex(null);
    setDragging(null);
    nextVertexId.current = 1;
    nextEdgeId.current = 1;
  }, []);

  const vertexMap = new Map(vertices.map((v) => [v.id, v]));

  return (
    <div className="bg-card rounded-lg border border-border p-4 sm:p-6">
      {/* Status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-3">
          <span className="text-sm text-foreground/80">
            Vertices: <strong>{vertices.length}</strong>/{MAX_VERTICES}
          </span>
          <span className="text-sm text-foreground/80">
            Edges: <strong>{edges.length}</strong>
          </span>
        </div>
        <div
          className={`px-3 py-1 rounded-full text-sm font-medium ${
            edges.length === 0
              ? 'bg-secondary text-muted-foreground'
              : isPlanar
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
          }`}
        >
          Planar: {edges.length === 0 ? '--' : isPlanar ? 'Yes' : 'No'}
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full overflow-hidden rounded-lg border border-border bg-muted/50 cursor-crosshair">
        <svg
          ref={svgRef}
          viewBox="0 0 500 400"
          className="w-full h-auto select-none"
          style={{ maxHeight: '420px', touchAction: 'none' }}
          onClick={handleSvgClick}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
        >
          {/* Grid hint */}
          {vertices.length === 0 && (
            <text
              x="250"
              y="200"
              textAnchor="middle"
              className="fill-gray-400 dark:fill-gray-500 select-none"
              style={{ fontSize: '14px' }}
            >
              Click to place vertices
            </text>
          )}

          {/* Edges */}
          {edges.map((edge) => {
            const fromV = vertexMap.get(edge.from);
            const toV = vertexMap.get(edge.to);
            if (!fromV || !toV) return null;
            const isCrossing = crossingEdges.has(edge.id);
            return (
              <line
                key={`edge-${edge.id}`}
                x1={fromV.x}
                y1={fromV.y}
                x2={toV.x}
                y2={toV.y}
                stroke={isCrossing ? '#ef4444' : '#6b7280'}
                strokeWidth={isCrossing ? 2.5 : 2}
                opacity="0.8"
              />
            );
          })}

          {/* Vertices */}
          {vertices.map((v) => (
            <g
              key={`vertex-${v.id}`}
              data-vertex="true"
              style={{ cursor: 'pointer' }}
              onClick={(e) => {
                e.stopPropagation();
                handleVertexClick(v.id);
              }}
              onMouseDown={(e) => handlePointerDown(e, v.id)}
              onTouchStart={(e) => handlePointerDown(e, v.id)}
            >
              <circle
                cx={v.x}
                cy={v.y}
                r="12"
                fill={
                  selectedVertex === v.id
                    ? '#2563eb'
                    : '#3b82f6'
                }
                stroke={selectedVertex === v.id ? '#1d4ed8' : 'white'}
                strokeWidth="2"
              />
              <text
                x={v.x}
                y={v.y + 4}
                textAnchor="middle"
                className="fill-white select-none pointer-events-none"
                style={{ fontSize: '10px', fontWeight: 600 }}
              >
                {v.id}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Instructions */}
      <p className="text-xs text-muted-foreground mt-2">
        Click canvas to add vertices. Click one vertex then another to connect them.
        Drag vertices to reposition. Crossing edges turn red.
      </p>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mt-3">
        <ActionButton
          onClick={handleUndo}
          size="default"
          disabled={history.length === 0}
          className="gap-1.5"
        >
          <Undo2 className="w-3.5 h-3.5" />
          Undo
        </ActionButton>
        <ActionButton onClick={handleClearAll} size="default" className="gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          Clear All
        </ActionButton>
      </div>
    </div>
  );
}
