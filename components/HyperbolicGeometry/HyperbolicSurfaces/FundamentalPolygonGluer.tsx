'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  drawDiskBoundary,
  diskToCanvas,
} from '@/lib/hyperbolic-geometry/visualization';
import { centralPolygonCircumradius } from '@/lib/hyperbolic-geometry/tessellations';
import type { PoincareDiskPoint } from '@/lib/hyperbolic-geometry/types';
import { ActionButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 230;

// Edge pair colors: 4 pairs for an octagon
const PAIR_COLORS = [
  { normal: '#818cf8', highlight: '#4f46e5' }, // indigo - pair 1↔5
  { normal: '#f472b6', highlight: '#db2777' }, // pink   - pair 2↔6
  { normal: '#34d399', highlight: '#059669' }, // green  - pair 3↔7
  { normal: '#fb923c', highlight: '#ea580c' }, // orange - pair 4↔8
];

/**
 * Compute the 8 vertices of a regular octagon inscribed in the Poincare disk.
 * For a {8,8} tiling the circumradius gives the right hyperbolic octagon.
 * We use a slightly smaller radius for visual clarity.
 */
function getOctagonVertices(): PoincareDiskPoint[] {
  const R = centralPolygonCircumradius(8, 8) || 0.58;
  const vertices: PoincareDiskPoint[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (2 * Math.PI * i) / 8 - Math.PI / 8;
    vertices.push({
      x: R * Math.cos(angle),
      y: R * Math.sin(angle),
    });
  }
  return vertices;
}

/**
 * Draw an arrow along an edge to indicate gluing direction.
 */
function drawEdgeArrow(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: string,
  lineWidth: number
) {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  const nx = dx / len;
  const ny = dy / len;

  // Draw the edge
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();

  // Draw arrowhead at midpoint
  const arrowSize = 8;
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.moveTo(mx + nx * arrowSize, my + ny * arrowSize);
  ctx.lineTo(mx - ny * arrowSize * 0.5, my + nx * arrowSize * 0.5);
  ctx.lineTo(mx + ny * arrowSize * 0.5, my - nx * arrowSize * 0.5);
  ctx.closePath();
  ctx.fill();
}

export function FundamentalPolygonGluer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [highlightedPair, setHighlightedPair] = useState<number | null>(null);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    const handler = () => {
      setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    };
    mql.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Fill disk interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();

    // Draw boundary
    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    const vertices = getOctagonVertices();
    const canvasVerts = vertices.map((v) => diskToCanvas(v, CX, CY, DISK_RADIUS));

    // Fill octagon
    ctx.beginPath();
    canvasVerts.forEach((v, i) => {
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.fillStyle = isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.1)';
    ctx.fill();

    // Draw edges with pair coloring
    // Pairing: edge i ↔ edge (i+4) for i=0..3
    for (let i = 0; i < 8; i++) {
      const pairIndex = i < 4 ? i : i - 4;
      const isHighlighted = highlightedPair === pairIndex;
      const colorSet = PAIR_COLORS[pairIndex];
      const color = isHighlighted ? colorSet.highlight : colorSet.normal;
      const lineWidth = isHighlighted ? 4 : 2;

      const from = canvasVerts[i];
      const to = canvasVerts[(i + 1) % 8];

      drawEdgeArrow(ctx, from, to, color, lineWidth);

      // Highlighted pair gets a glow
      if (isHighlighted) {
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw vertices
    canvasVerts.forEach((v) => {
      ctx.beginPath();
      ctx.arc(v.x, v.y, 4, 0, 2 * Math.PI);
      ctx.fillStyle = isDark ? '#e2e8f0' : '#374151';
      ctx.fill();
    });

    // Labels for edges
    for (let i = 0; i < 8; i++) {
      const from = canvasVerts[i];
      const to = canvasVerts[(i + 1) % 8];
      const mx = (from.x + to.x) / 2;
      const my = (from.y + to.y) / 2;
      // Offset label outward from center
      const ox = mx - CX;
      const oy = my - CY;
      const oLen = Math.sqrt(ox * ox + oy * oy) || 1;
      const labelX = mx + (ox / oLen) * 18;
      const labelY = my + (oy / oLen) * 18;

      const pairIndex = i < 4 ? i : i - 4;
      const isHighlighted = highlightedPair === pairIndex;
      ctx.fillStyle = isHighlighted
        ? PAIR_COLORS[pairIndex].highlight
        : isDark
          ? '#9ca3af'
          : '#6b7280';
      ctx.font = isHighlighted ? 'bold 13px monospace' : '12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1}`, labelX, labelY);
    }

    // Info text
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(
      'Regular octagon in the Poincare disk. Edges paired: 1↔5, 2↔6, 3↔7, 4↔8',
      12,
      HEIGHT - 12
    );
  }, [highlightedPair, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ imageRendering: 'auto' }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-foreground/80">
          Highlight pair:
        </span>
        {PAIR_COLORS.map((colorSet, i) => (
          <button
            key={i}
            onClick={() =>
              setHighlightedPair((prev) => (prev === i ? null : i))
            }
            className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
              highlightedPair === i
                ? 'ring-2 ring-offset-1 ring-offset-white dark:ring-offset-gray-900'
                : ''
            }`}
            style={{
              backgroundColor:
                highlightedPair === i ? colorSet.highlight : colorSet.normal,
              color: '#fff',
            }}
          >
            {i + 1} ↔ {i + 5}
          </button>
        ))}
        <ActionButton onClick={() => setHighlightedPair(null)}>
          Clear
        </ActionButton>
      </div>

      <p className="text-xs text-muted-foreground">
        Gluing opposite edges of this hyperbolic octagon (edge 1 to edge 5, etc.)
        produces a closed genus-2 surface &mdash; a two-holed torus with a
        hyperbolic metric. All eight vertices of the octagon are identified to a
        single point on the resulting surface.
      </p>
    </div>
  );
}
