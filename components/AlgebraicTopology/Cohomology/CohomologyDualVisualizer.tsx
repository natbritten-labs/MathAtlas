'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, MousePointerClick } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Triangulated torus represented as a flat square [0,1]x[0,1]
 * with edge identifications: left~right, top~bottom.
 * We use a 3x3 grid of vertices (9 vertices, with identifications on boundary).
 */

interface GridVertex {
  row: number;
  col: number;
  x: number;
  y: number;
}

interface GridEdge {
  v0: number; // index into vertices
  v1: number;
  horizontal: boolean; // direction for visualization
}

type Mode = 'cycle' | 'cocycle';

const GRID_SIZE = 4; // 4x4 grid of squares => 5x5 vertices before identification
const CANVAS_W = 520;
const CANVAS_H = 420;
const PAD = 60;

function buildTorusGrid() {
  // Create vertices on a grid. Boundary identifications:
  // vertex (row, GRID_SIZE) ~ vertex (row, 0)
  // vertex (GRID_SIZE, col) ~ vertex (0, col)
  const vertices: GridVertex[] = [];
  const vertexIndex: number[][] = [];

  const cellW = (CANVAS_W - 2 * PAD) / GRID_SIZE;
  const cellH = (CANVAS_H - 2 * PAD) / GRID_SIZE;

  // We only store GRID_SIZE x GRID_SIZE unique vertices (boundary identified)
  for (let r = 0; r < GRID_SIZE; r++) {
    vertexIndex[r] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const idx = vertices.length;
      vertexIndex[r][c] = idx;
      vertices.push({
        row: r,
        col: c,
        x: PAD + c * cellW,
        y: PAD + r * cellH,
      });
    }
  }

  // Build edges: horizontal and vertical
  const edges: GridEdge[] = [];
  // Horizontal edges
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const nextC = (c + 1) % GRID_SIZE;
      edges.push({ v0: vertexIndex[r][c], v1: vertexIndex[r][nextC], horizontal: true });
    }
  }
  // Vertical edges
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const nextR = (r + 1) % GRID_SIZE;
      edges.push({ v0: vertexIndex[r][c], v1: vertexIndex[nextR][c], horizontal: false });
    }
  }

  return { vertices, edges, vertexIndex, cellW, cellH };
}

const { vertices: VERTICES, edges: EDGES, cellW: CELL_W, cellH: CELL_H } = buildTorusGrid();

/**
 * Demo 1: Cohomology Dual Visualizer
 * Shows the duality between homology cycles and cohomology cocycles on a torus.
 * Draw cycles (loops) and cocycles (edge assignments), then compute their pairing.
 */
export function CohomologyDualVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>('cycle');
  const [cycleEdges, setCycleEdges] = useState<Set<number>>(new Set());
  const [cocycleEdges, setCocycleEdges] = useState<Set<number>>(new Set());
  const [sparkles, setSparkles] = useState<{ x: number; y: number; t: number }[]>([]);
  const animRef = useRef<number>(0);

  // Compute pairing: sum of cocycle values on cycle edges (mod 2)
  const pairing = useCallback(() => {
    let sum = 0;
    cycleEdges.forEach((eIdx) => {
      if (cocycleEdges.has(eIdx)) sum += 1;
    });
    return sum % 2;
  }, [cycleEdges, cocycleEdges]);

  const pairingValue = pairing();

  const getEdgeScreenCoords = useCallback((eIdx: number) => {
    const edge = EDGES[eIdx];
    const v0 = VERTICES[edge.v0];
    const v1 = VERTICES[edge.v1];
    let x0 = v0.x, y0 = v0.y, x1 = v1.x, y1 = v1.y;

    // Handle wrap-around edges: draw them at the boundary
    if (edge.horizontal && Math.abs(v1.x - v0.x) > CELL_W * 1.5) {
      // Wrapping horizontal edge
      if (v1.x < v0.x) {
        x1 = v0.x + CELL_W;
      } else {
        x0 = v1.x + CELL_W;
      }
    }
    if (!edge.horizontal && Math.abs(v1.y - v0.y) > CELL_H * 1.5) {
      if (v1.y < v0.y) {
        y1 = v0.y + CELL_H;
      } else {
        y0 = v1.y + CELL_H;
      }
    }

    return { x0, y0, x1, y1, mx: (x0 + x1) / 2, my: (y0 + y1) / 2 };
  }, []);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      // Find closest edge
      let bestDist = Infinity;
      let bestIdx = -1;
      for (let i = 0; i < EDGES.length; i++) {
        const { x0, y0, x1, y1 } = getEdgeScreenCoords(i);
        const d = distToSegment(mx, my, x0, y0, x1, y1);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }

      if (bestDist > 20 || bestIdx < 0) return;

      if (mode === 'cycle') {
        setCycleEdges((prev) => {
          const next = new Set(prev);
          if (next.has(bestIdx)) next.delete(bestIdx);
          else next.add(bestIdx);
          return next;
        });
      } else {
        setCocycleEdges((prev) => {
          const next = new Set(prev);
          if (next.has(bestIdx)) next.delete(bestIdx);
          else next.add(bestIdx);
          return next;
        });
      }
    },
    [mode, getEdgeScreenCoords]
  );

  // Sparkle animation for intersection points
  useEffect(() => {
    if (cycleEdges.size === 0 || cocycleEdges.size === 0) {
      setSparkles([]);
      return;
    }

    const intersections: { x: number; y: number }[] = [];
    cycleEdges.forEach((eIdx) => {
      if (cocycleEdges.has(eIdx)) {
        const { mx, my } = getEdgeScreenCoords(eIdx);
        intersections.push({ x: mx, y: my });
      }
    });

    if (intersections.length === 0) {
      setSparkles([]);
      return;
    }

    const startTime = performance.now();
    const animate = (now: number) => {
      const t = ((now - startTime) % 2000) / 2000;
      setSparkles(intersections.map((p) => ({ ...p, t })));
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [cycleEdges, cocycleEdges, getEdgeScreenCoords]);

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Background grid
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.12)';
    ctx.lineWidth = 1;

    // Draw all edges as faint grid
    for (let i = 0; i < EDGES.length; i++) {
      const { x0, y0, x1, y1 } = getEdgeScreenCoords(i);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // Draw identification arrows on boundary
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);

    // Right boundary (identified with left)
    const rightX = PAD + GRID_SIZE * CELL_W;
    ctx.beginPath();
    ctx.moveTo(rightX, PAD);
    ctx.lineTo(rightX, PAD + GRID_SIZE * CELL_H);
    ctx.stroke();

    // Bottom boundary (identified with top)
    const bottomY = PAD + GRID_SIZE * CELL_H;
    ctx.beginPath();
    ctx.moveTo(PAD, bottomY);
    ctx.lineTo(PAD + GRID_SIZE * CELL_W, bottomY);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.restore();

    // Draw cycle edges (rose)
    cycleEdges.forEach((eIdx) => {
      const { x0, y0, x1, y1 } = getEdgeScreenCoords(eIdx);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Glow
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.3)';
      ctx.lineWidth = 10;
      ctx.stroke();
    });

    // Draw cocycle edges (blue)
    cocycleEdges.forEach((eIdx) => {
      const { x0, y0, x1, y1 } = getEdgeScreenCoords(eIdx);
      // Draw a perpendicular tick mark to indicate cocycle assignment
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      const nx = -dy / len;
      const ny = dx / len;
      const mx2 = (x0 + x1) / 2;
      const my2 = (y0 + y1) / 2;

      // Draw the edge with blue
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.6)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Draw perpendicular tick
      ctx.beginPath();
      ctx.moveTo(mx2 - nx * 12, my2 - ny * 12);
      ctx.lineTo(mx2 + nx * 12, my2 + ny * 12);
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Blue "1" label
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#3b82f6';
      ctx.textAlign = 'center';
      ctx.fillText('1', mx2 + nx * 18, my2 + ny * 18 + 4);
    });

    // Sparkles at intersections
    for (const spark of sparkles) {
      const r1 = 4 + spark.t * 16;
      const r2 = 2 + spark.t * 10;
      const alpha = Math.max(0, 1 - spark.t);

      ctx.beginPath();
      ctx.arc(spark.x, spark.y, r1, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(250, 204, 21, ${alpha * 0.5})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(spark.x, spark.y, r2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(250, 204, 21, ${alpha * 0.9})`;
      ctx.fill();

      // Star rays
      for (let a = 0; a < 4; a++) {
        const angle = (a / 4) * Math.PI * 2 + spark.t * Math.PI;
        const rr = 6 + spark.t * 12;
        ctx.beginPath();
        ctx.moveTo(spark.x, spark.y);
        ctx.lineTo(spark.x + Math.cos(angle) * rr, spark.y + Math.sin(angle) * rr);
        ctx.strokeStyle = `rgba(250, 204, 21, ${alpha * 0.8})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Draw vertices
    for (const v of VERTICES) {
      ctx.beginPath();
      ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.fill();
    }

    // Labels
    ctx.font = '13px serif';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
    ctx.textAlign = 'center';
    ctx.fillText('a', PAD + GRID_SIZE * CELL_W / 2, PAD - 12);
    ctx.fillText('a', PAD + GRID_SIZE * CELL_W / 2, PAD + GRID_SIZE * CELL_H + 18);

    ctx.save();
    ctx.translate(PAD - 14, PAD + GRID_SIZE * CELL_H / 2);
    ctx.fillText('b', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(PAD + GRID_SIZE * CELL_W + 16, PAD + GRID_SIZE * CELL_H / 2);
    ctx.fillText('b', 0, 0);
    ctx.restore();

    // Identification arrows
    const arrowSize = 8;
    ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
    // Top arrow (pointing right)
    const topMidX = PAD + GRID_SIZE * CELL_W / 2;
    ctx.beginPath();
    ctx.moveTo(topMidX + arrowSize, PAD - 4);
    ctx.lineTo(topMidX - arrowSize, PAD - 4 - arrowSize / 2);
    ctx.lineTo(topMidX - arrowSize, PAD - 4 + arrowSize / 2);
    ctx.closePath();
    ctx.fill();
    // Left arrow (pointing down)
    const leftMidY = PAD + GRID_SIZE * CELL_H / 2;
    ctx.beginPath();
    ctx.moveTo(PAD - 4, leftMidY + arrowSize);
    ctx.lineTo(PAD - 4 - arrowSize / 2, leftMidY - arrowSize);
    ctx.lineTo(PAD - 4 + arrowSize / 2, leftMidY - arrowSize);
    ctx.closePath();
    ctx.fill();
  }, [cycleEdges, cocycleEdges, sparkles, getEdgeScreenCoords]);

  const handleReset = () => {
    setCycleEdges(new Set());
    setCocycleEdges(new Set());
  };

  // Preset: horizontal cycle (a-cycle)
  const presetHorizontalCycle = () => {
    const newCycle = new Set<number>();
    // Row 1, all horizontal edges
    for (let c = 0; c < GRID_SIZE; c++) {
      newCycle.add(c + GRID_SIZE * 1); // horizontal edges for row 1
    }
    setCycleEdges(newCycle);
  };

  // Preset: vertical cocycle (dual to a-cycle)
  const presetVerticalCocycle = () => {
    const newCocycle = new Set<number>();
    // All vertical edges in column 1
    const hEdgeCount = GRID_SIZE * GRID_SIZE; // horizontal edges come first
    for (let r = 0; r < GRID_SIZE; r++) {
      newCocycle.add(hEdgeCount + r * GRID_SIZE + 1); // vertical edges for col 1
    }
    setCocycleEdges(newCocycle);
  };

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <ToggleButton pressed={mode === 'cycle'} onPressedChange={() => setMode('cycle')}>
          Cycle mode
        </ToggleButton>
        <ToggleButton
          pressed={mode === 'cocycle'}
          onPressedChange={() => setMode('cocycle')}
          tone="blue"
        >
          Cocycle mode
        </ToggleButton>
        <div className="w-px h-5 bg-gray-300 dark:bg-gray-600" />
        <ActionButton onClick={() => { presetHorizontalCycle(); presetVerticalCocycle(); }}>
          <MousePointerClick className="inline w-3 h-3 mr-1" />
          Load example
        </ActionButton>
        <ActionButton onClick={handleReset}>
          <RotateCcw className="inline w-3 h-3 mr-1" />
          Reset
        </ActionButton>
      </div>

      {/* Canvas */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="w-full cursor-pointer"
          onClick={handleCanvasClick}
        />
      </div>

      {/* Pairing display */}
      <div className="mt-4 flex items-center gap-4">
        <div className="flex-1 bg-card rounded-lg p-4 shadow-sm">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs text-muted-foreground mb-1">Cycle edges</div>
              <span className="font-mono text-sm text-module font-semibold">
                {cycleEdges.size}
              </span>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-1">Cocycle edges</div>
              <span className="font-mono text-sm text-blue-600 dark:text-blue-400 font-semibold">
                {cocycleEdges.size}
              </span>
            </div>
            <div className="flex-1" />
            <div className="text-right">
              <div className="text-xs text-muted-foreground mb-1">
                Evaluation &lang;cocycle, cycle&rang; (mod 2)
              </div>
              <span
                className={`font-mono text-2xl font-bold ${
                  cycleEdges.size > 0 && cocycleEdges.size > 0
                    ? pairingValue !== 0
                      ? 'text-yellow-500'
                      : 'text-gray-400'
                    : 'text-gray-300 dark:text-gray-600'
                }`}
              >
                {cycleEdges.size > 0 && cocycleEdges.size > 0 ? pairingValue : '---'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block w-4 h-1 bg-rose-600 rounded" /> Cycle (1-chain)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-4 h-1 bg-blue-500 rounded" /> Cocycle (1-cochain)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-yellow-400" /> Intersection spark
        </span>
      </div>
    </div>
  );
}

// Geometry helper
function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
