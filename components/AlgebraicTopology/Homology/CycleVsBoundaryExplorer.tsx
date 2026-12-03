'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Triangulation of the torus as a square [0..4]x[0..4] with identified edges.
 * Vertices are on a 5x5 grid (but opposite edges are identified).
 * We label vertices by (row, col) mapped to a single index.
 */

// Grid size for the fundamental domain
const GRID = 4;
const CANVAS_W = 500;
const CANVAS_H = 500;
const PAD = 50;

// Map grid (r,c) to vertex ID, with identification of opposite edges
function vertexId(r: number, c: number): number {
  const rr = ((r % GRID) + GRID) % GRID;
  const cc = ((c % GRID) + GRID) % GRID;
  return rr * GRID + cc;
}

// Pixel position for grid point
function gridPos(r: number, c: number): [number, number] {
  const cellW = (CANVAS_W - 2 * PAD) / GRID;
  const cellH = (CANVAS_H - 2 * PAD) / GRID;
  return [PAD + c * cellW, PAD + r * cellH];
}

// Edge key (canonical: smaller id first, but we also need grid coords for drawing)
interface GridEdge {
  r0: number; c0: number;
  r1: number; c1: number;
  key: string; // canonical key using vertex IDs
}

// Build all edges from the triangulation of the square
function buildEdges(): GridEdge[] {
  const edges: GridEdge[] = [];
  const seen = new Set<string>();

  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      // Each square (r,c)-(r,c+1)-(r+1,c)-(r+1,c+1) split into two triangles
      // Triangle 1: (r,c), (r,c+1), (r+1,c)
      // Triangle 2: (r,c+1), (r+1,c+1), (r+1,c)
      const corners = [
        [r, c, r, c + 1],
        [r, c, r + 1, c],
        [r, c + 1, r + 1, c],    // diagonal
        [r, c + 1, r + 1, c + 1],
        [r + 1, c, r + 1, c + 1],
      ];

      for (const [r0, c0, r1, c1] of corners) {
        const id0 = vertexId(r0, c0);
        const id1 = vertexId(r1, c1);
        const key = id0 < id1 ? `${id0}-${id1}` : `${id1}-${id0}`;
        if (!seen.has(key)) {
          seen.add(key);
          edges.push({ r0, c0, r1, c1, key });
        }
      }
    }
  }
  return edges;
}

function edgeKey(id0: number, id1: number): string {
  return id0 < id1 ? `${id0}-${id1}` : `${id1}-${id0}`;
}

const ALL_EDGES = buildEdges();

// Classify a set of selected edge keys
type ChainClass = 'empty' | 'not-cycle' | 'boundary' | 'nontrivial';

function classifyChain(selectedKeys: Set<string>): { classification: ChainClass; label: string } {
  if (selectedKeys.size === 0) {
    return { classification: 'empty', label: 'Select edges to build a 1-chain' };
  }

  // Compute boundary of the 1-chain (mod 2): count how many times each vertex appears
  // In Z/2 coefficients, boundary of edge {u,v} = u + v
  const vertexCount = new Map<number, number>();
  for (const key of selectedKeys) {
    const [a, b] = key.split('-').map(Number);
    vertexCount.set(a, (vertexCount.get(a) || 0) + 1);
    vertexCount.set(b, (vertexCount.get(b) || 0) + 1);
  }

  // Check if boundary is zero (all counts even)
  let isCycle = true;
  for (const count of vertexCount.values()) {
    if (count % 2 !== 0) {
      isCycle = false;
      break;
    }
  }

  if (!isCycle) {
    return { classification: 'not-cycle', label: 'Not a cycle (boundary is nonzero)' };
  }

  // Check if it's a boundary: can we express it as the boundary of a 2-chain?
  // A 1-cycle on the torus is a boundary iff it's in the image of ∂₂.
  // We check by trying all subsets of triangles... but that's 2^32 which is too many.
  // Instead, use the known homology: H₁(T²; Z/2) = (Z/2)².
  // The generators are the horizontal loop (a-cycle) and vertical loop (b-cycle).
  // A cycle is a boundary iff its homology class is zero.
  // We compute the homology class by counting intersections with dual cycles.

  // Compute the mod-2 homology class by counting how the chain crosses the two
  // standard dual cycles: the vertical cut at column 0 and the horizontal cut at row 0.
  let crossA = 0; // crossings with vertical cut
  let crossB = 0; // crossings with horizontal cut

  for (const key of selectedKeys) {
    const edge = ALL_EDGES.find(e => e.key === key);
    if (!edge) continue;
    // Crosses vertical cut: edge goes from c=GRID-1 to c=GRID (which wraps to 0)
    const minC = Math.min(edge.c0, edge.c1);
    const maxC = Math.max(edge.c0, edge.c1);
    if (minC < GRID && maxC >= GRID) {
      crossA++;
    }
    const minR = Math.min(edge.r0, edge.r1);
    const maxR = Math.max(edge.r0, edge.r1);
    if (minR < GRID && maxR >= GRID) {
      crossB++;
    }
  }

  const homologyClass = ((crossA % 2) << 1) | (crossB % 2);

  if (homologyClass === 0) {
    return { classification: 'boundary', label: 'Cycle (boundary) -- bounds a 2-chain' };
  }
  return { classification: 'nontrivial', label: 'Cycle (nontrivial!) -- a homology generator' };
}

// Presets
type PresetName = 'a-cycle' | 'b-cycle' | 'boundary';

function getPresetEdges(preset: PresetName): Set<string> {
  const keys = new Set<string>();
  if (preset === 'a-cycle') {
    // Horizontal loop along row 0: edges (0,0)-(0,1), (0,1)-(0,2), ..., (0,GRID-1)-(0,GRID)
    for (let c = 0; c < GRID; c++) {
      const id0 = vertexId(0, c);
      const id1 = vertexId(0, c + 1);
      keys.add(edgeKey(id0, id1));
    }
  } else if (preset === 'b-cycle') {
    // Vertical loop along col 0
    for (let r = 0; r < GRID; r++) {
      const id0 = vertexId(r, 0);
      const id1 = vertexId(r + 1, 0);
      keys.add(edgeKey(id0, id1));
    }
  } else if (preset === 'boundary') {
    // Boundary of the first triangle: (0,0)-(0,1)-(1,0)
    const a = vertexId(0, 0);
    const b = vertexId(0, 1);
    const d = vertexId(1, 0);
    keys.add(edgeKey(a, b));
    keys.add(edgeKey(b, d));
    keys.add(edgeKey(a, d));
  }
  return keys;
}

/**
 * Demo 1: Cycle vs Boundary Explorer
 * Click edges on a triangulated torus to build 1-chains and classify them.
 */
export function CycleVsBoundaryExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedEdges, setSelectedEdges] = useState<Set<string>>(new Set());
  const [pulsePhase, setPulsePhase] = useState(0);

  const classification = classifyChain(selectedEdges);

  // Pulse animation for nontrivial cycles
  useEffect(() => {
    if (classification.classification !== 'nontrivial') return;
    let frame: number;
    const animate = () => {
      setPulsePhase(Date.now() / 600);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [classification.classification]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);

      // Find nearest edge
      let bestDist = Infinity;
      let bestKey = '';
      for (const edge of ALL_EDGES) {
        const [x0, y0] = gridPos(edge.r0, edge.c0);
        const [x1, y1] = gridPos(edge.r1, edge.c1);
        const d = distToSegment(x, y, x0, y0, x1, y1);
        if (d < bestDist) {
          bestDist = d;
          bestKey = edge.key;
        }
      }

      if (bestDist < 18 && bestKey) {
        setSelectedEdges(prev => {
          const next = new Set(prev);
          if (next.has(bestKey)) {
            next.delete(bestKey);
          } else {
            next.add(bestKey);
          }
          return next;
        });
      }
    },
    []
  );

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isNontrivial = classification.classification === 'nontrivial';
    const glowAlpha = isNontrivial ? 0.3 + 0.2 * Math.sin(pulsePhase) : 0;

    // Draw identification arrows on boundary
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);

    // Top & bottom edges (identified: a-direction)
    const [tlX, tlY] = gridPos(0, 0);
    const [trX, trY] = gridPos(0, GRID);
    const [blX, blY] = gridPos(GRID, 0);
    const [brX, brY] = gridPos(GRID, GRID);

    // Draw arrows along top
    ctx.beginPath();
    ctx.moveTo(tlX, tlY - 10);
    ctx.lineTo(trX, trY - 10);
    ctx.stroke();
    drawArrow(ctx, (tlX + trX) / 2 - 20, tlY - 10, (tlX + trX) / 2 + 20, trY - 10);

    // Bottom (same direction)
    ctx.beginPath();
    ctx.moveTo(blX, blY + 10);
    ctx.lineTo(brX, brY + 10);
    ctx.stroke();
    drawArrow(ctx, (blX + brX) / 2 - 20, blY + 10, (blX + brX) / 2 + 20, brY + 10);

    // Left & right edges (identified: b-direction)
    ctx.beginPath();
    ctx.moveTo(tlX - 10, tlY);
    ctx.lineTo(blX - 10, blY);
    ctx.stroke();
    drawArrow(ctx, tlX - 10, (tlY + blY) / 2 - 20, blX - 10, (tlY + blY) / 2 + 20);

    ctx.beginPath();
    ctx.moveTo(trX + 10, trY);
    ctx.lineTo(brX + 10, brY);
    ctx.stroke();
    drawArrow(ctx, trX + 10, (trY + brY) / 2 - 20, brX + 10, (trY + brY) / 2 + 20);

    ctx.setLineDash([]);
    ctx.restore();

    // Labels
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
    ctx.textAlign = 'center';
    ctx.fillText('a', (tlX + trX) / 2, tlY - 18);
    ctx.fillText('a', (blX + brX) / 2, blY + 24);
    ctx.fillText('b', tlX - 22, (tlY + blY) / 2);
    ctx.fillText('b', trX + 22, (trY + brY) / 2);

    // Light grid lines for all edges
    for (const edge of ALL_EDGES) {
      const [x0, y0] = gridPos(edge.r0, edge.c0);
      const [x1, y1] = gridPos(edge.r1, edge.c1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw selected edges with glow
    for (const key of selectedEdges) {
      const edge = ALL_EDGES.find(e => e.key === key);
      if (!edge) continue;
      const [x0, y0] = gridPos(edge.r0, edge.c0);
      const [x1, y1] = gridPos(edge.r1, edge.c1);

      if (isNontrivial) {
        // Glow effect
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.strokeStyle = `rgba(244, 63, 94, ${glowAlpha})`;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = classification.classification === 'nontrivial'
        ? '#e11d48'
        : classification.classification === 'boundary'
          ? '#f59e0b'
          : '#f43f5e';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Draw vertices
    for (let r = 0; r <= GRID; r++) {
      for (let c = 0; c <= GRID; c++) {
        const [x, y] = gridPos(r, c);
        // Check if this vertex has odd boundary count (nonzero boundary)
        const vid = vertexId(r, c);
        let count = 0;
        for (const key of selectedEdges) {
          const [a, b] = key.split('-').map(Number);
          if (a === vid || b === vid) count++;
        }
        const isOdd = count % 2 !== 0;

        ctx.beginPath();
        ctx.arc(x, y, isOdd ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = isOdd ? '#ef4444' : 'rgba(244, 63, 94, 0.4)';
        ctx.fill();
        if (isOdd) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

  }, [selectedEdges, classification, pulsePhase]);

  const applyPreset = (preset: PresetName) => {
    setSelectedEdges(getPresetEdges(preset));
  };

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-xs text-muted-foreground font-medium">Presets:</span>
        <ActionButton onClick={() => applyPreset('a-cycle')}>
          a-cycle (horizontal)
        </ActionButton>
        <ActionButton onClick={() => applyPreset('b-cycle')}>
          b-cycle (vertical)
        </ActionButton>
        <ActionButton onClick={() => applyPreset('boundary')}>
          Boundary of triangle
        </ActionButton>
        <ActionButton onClick={() => setSelectedEdges(new Set())} className="gap-1">
          <RotateCcw className="w-3 h-3" />
          Clear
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

      {/* Classification */}
      <div className="mt-4 bg-card rounded-lg p-4 shadow-sm">
        <div className="text-xs text-muted-foreground mb-1">
          Chain classification (Z/2 coefficients)
        </div>
        <div className={`font-mono text-sm font-semibold ${
          classification.classification === 'nontrivial'
            ? 'text-module'
            : classification.classification === 'boundary'
              ? 'text-amber-600 dark:text-amber-400'
              : classification.classification === 'not-cycle'
                ? 'text-muted-foreground'
                : 'text-muted-foreground'
        }`}>
          {classification.label}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">
          {selectedEdges.size} edge{selectedEdges.size !== 1 ? 's' : ''} selected
          {classification.classification === 'not-cycle' && (
            <span> &mdash; red vertices have odd boundary count</span>
          )}
        </div>
      </div>
    </div>
  );
}

// Arrow drawing helper
function drawArrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  const headLen = 8;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - headLen * Math.cos(angle - 0.4), y1 - headLen * Math.sin(angle - 0.4));
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - headLen * Math.cos(angle + 0.4), y1 - headLen * Math.sin(angle + 0.4));
  ctx.stroke();
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
