'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 400;

interface PolygonInfo {
  name: string;
  sides: number;
  interiorAngle: number;
  tilesPerfectly: boolean;
}

const POLYGONS: PolygonInfo[] = [
  { name: 'Triangles', sides: 3, interiorAngle: 60, tilesPerfectly: true },
  { name: 'Squares', sides: 4, interiorAngle: 90, tilesPerfectly: true },
  { name: 'Pentagons', sides: 5, interiorAngle: 108, tilesPerfectly: false },
  { name: 'Hexagons', sides: 6, interiorAngle: 120, tilesPerfectly: true },
];

function polygonVertices(
  cx: number,
  cy: number,
  r: number,
  sides: number,
  startAngle: number = -Math.PI / 2
): [number, number][] {
  const verts: [number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const a = startAngle + (2 * Math.PI * i) / sides;
    verts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return verts;
}

function drawPoly(ctx: CanvasRenderingContext2D, verts: [number, number][], fill: string, stroke: string) {
  ctx.beginPath();
  ctx.moveTo(verts[0][0], verts[0][1]);
  for (let i = 1; i < verts.length; i++) {
    ctx.lineTo(verts[i][0], verts[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/**
 * Forbidden Symmetries
 * Shows why only 2-, 3-, 4-, and 6-fold rotational symmetries are compatible
 * with periodic tilings, while 5-fold symmetry leaves gaps.
 */
export function ForbiddenSymmetryDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selected, setSelected] = useState(2); // start on pentagons

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const info = POLYGONS[selected];
    const { sides, interiorAngle, tilesPerfectly } = info;

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('Forbidden Symmetries', 16, 24);

    // Tiling area
    const tilingCx = WIDTH / 2 - 60;
    const tilingCy = HEIGHT / 2 + 10;

    if (sides === 3) {
      // Equilateral triangles tiling
      const r = 32;
      const h = r * Math.sqrt(3) / 2;
      const rows = 5;
      const cols = 9;
      const startX = tilingCx - cols * r * 0.5;
      const startY = tilingCy - rows * h * 0.5;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const cx = startX + col * r + (row % 2 === 0 ? 0 : r * 0.5);
          const cy = startY + row * h;

          // Upward triangle
          const up: [number, number][] = [
            [cx, cy - h * 2 / 3],
            [cx - r / 2, cy + h / 3],
            [cx + r / 2, cy + h / 3],
          ];
          drawPoly(ctx, up, 'rgba(34, 211, 238, 0.4)', 'rgba(165, 243, 252, 0.6)');

          // Downward triangle
          const down: [number, number][] = [
            [cx, cy + h / 3],
            [cx + r / 2, cy - h * 2 / 3 + h],
            [cx - r / 2 + r, cy - h * 2 / 3 + h],
          ];
          if (col < cols - 1) {
            drawPoly(ctx, down, 'rgba(13, 148, 136, 0.4)', 'rgba(165, 243, 252, 0.6)');
          }
        }
      }
    } else if (sides === 4) {
      // Square tiling
      const s = 40;
      const rows = 6;
      const cols = 8;
      const startX = tilingCx - (cols * s) / 2;
      const startY = tilingCy - (rows * s) / 2;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = startX + col * s;
          const y = startY + row * s;
          const verts: [number, number][] = [
            [x, y],
            [x + s, y],
            [x + s, y + s],
            [x, y + s],
          ];
          const shade = (row + col) % 2 === 0 ? 'rgba(34, 211, 238, 0.4)' : 'rgba(13, 148, 136, 0.4)';
          drawPoly(ctx, verts, shade, 'rgba(165, 243, 252, 0.6)');
        }
      }
    } else if (sides === 5) {
      // Pentagon attempt - show gaps
      const r = 38;
      // Place a central pentagon and surround it
      const center: [number, number][] = polygonVertices(tilingCx, tilingCy, r, 5);
      drawPoly(ctx, center, 'rgba(34, 211, 238, 0.5)', 'rgba(165, 243, 252, 0.8)');

      // Place pentagons on each edge
      const placed: [number, number][][] = [center];
      for (let i = 0; i < 5; i++) {
        const v1 = center[i];
        const v2 = center[(i + 1) % 5];
        // Midpoint of edge
        const mx = (v1[0] + v2[0]) / 2;
        const my = (v1[1] + v2[1]) / 2;
        // Direction outward from centre
        const dx = mx - tilingCx;
        const dy = my - tilingCy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        // The new pentagon centre: reflect the edge midpoint outward
        const edgeLen = Math.sqrt((v2[0] - v1[0]) ** 2 + (v2[1] - v1[1]) ** 2);
        const apothem = edgeLen / (2 * Math.tan(Math.PI / 5));
        const ncx = mx + (dx / dist) * apothem * 2;
        const ncy = my + (dy / dist) * apothem * 2;
        // Rotate so that the shared edge aligns
        const edgeAngle = Math.atan2(v2[1] - v1[1], v2[0] - v1[0]);
        const startAngle = edgeAngle + Math.PI / 2 + Math.PI / 5;
        const verts = polygonVertices(ncx, ncy, r, 5, startAngle);
        drawPoly(ctx, verts, 'rgba(34, 211, 238, 0.35)', 'rgba(165, 243, 252, 0.7)');
        placed.push(verts);
      }

      // Highlight the gap regions by filling the background area between pentagons
      // Draw gap indicators - the wedge-shaped gaps between adjacent outer pentagons
      ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);

      // Draw "GAP" labels at gap locations
      for (let i = 0; i < 5; i++) {
        const v1 = center[i];
        const v2 = center[(i + 1) % 5];
        const mx = (v1[0] + v2[0]) / 2;
        const my = (v1[1] + v2[1]) / 2;
        const dx = mx - tilingCx;
        const dy = my - tilingCy;

        // Gap location: between two adjacent outer pentagons (at the vertex of the central one)
        const vx = center[(i + 1) % 5];
        const outDx = vx[0] - tilingCx;
        const outDy = vx[1] - tilingCy;
        const outDist = Math.sqrt(outDx * outDx + outDy * outDy);
        const gapX = vx[0] + (outDx / outDist) * r * 0.7;
        const gapY = vx[1] + (outDy / outDist) * r * 0.7;

        // Draw a small gap indicator arc
        ctx.beginPath();
        const gapAngle = (2 * Math.PI) / 5;
        const edgeAngle1 = Math.atan2(dy, dx);
        ctx.arc(vx[0], vx[1], r * 0.45, edgeAngle1 - gapAngle * 0.3, edgeAngle1 + gapAngle * 0.3);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('gap', gapX, gapY + 4);
        ctx.setLineDash([4, 3]);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
      }
      ctx.setLineDash([]);
    } else if (sides === 6) {
      // Hexagonal tiling
      const r = 28;
      const w = r * Math.sqrt(3);
      const h = r * 1.5;
      const rows = 6;
      const cols = 7;
      const startX = tilingCx - (cols * w) / 2;
      const startY = tilingCy - (rows * h) / 2;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const cx = startX + col * w + (row % 2 === 0 ? 0 : w / 2);
          const cy = startY + row * h;
          const verts = polygonVertices(cx, cy, r, 6, 0);
          const shade =
            (row + col) % 3 === 0
              ? 'rgba(34, 211, 238, 0.4)'
              : (row + col) % 3 === 1
                ? 'rgba(13, 148, 136, 0.4)'
                : 'rgba(6, 182, 212, 0.3)';
          drawPoly(ctx, verts, shade, 'rgba(165, 243, 252, 0.5)');
        }
      }
    }

    // Info panel on the right
    const infoX = WIDTH - 200;
    const infoY = 60;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(infoX - 10, infoY - 10, 195, 160, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Regular ${info.name}`, infoX, infoY + 8);

    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Interior angle: ${interiorAngle}\u00B0`, infoX, infoY + 32);

    const ratio = 360 / interiorAngle;
    const isInteger = Math.abs(ratio - Math.round(ratio)) < 0.001;
    ctx.fillText(`360\u00B0 / ${interiorAngle}\u00B0 = ${ratio.toFixed(3)}`, infoX, infoY + 52);

    ctx.fillStyle = isInteger ? '#22d3ee' : '#ef4444';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(
      isInteger ? `= ${Math.round(ratio)} (integer)` : 'Not an integer!',
      infoX,
      infoY + 72
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui, sans-serif';
    const msg = tilesPerfectly
      ? `${Math.round(ratio)} polygons meet at each vertex,\nfilling 360\u00B0 exactly.`
      : `Polygons cannot meet at a vertex\nwithout gaps or overlaps.`;
    const lines = msg.split('\n');
    lines.forEach((line, i) => {
      ctx.fillText(line, infoX, infoY + 96 + i * 16);
    });

    // Verdict
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = tilesPerfectly ? '#22d3ee' : '#ef4444';
    ctx.fillText(tilesPerfectly ? 'Tiles perfectly!' : 'Cannot tile the plane!', infoX, infoY + 140);

    ctx.restore();
  }, [selected]);

  // DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  // Redraw
  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Forbidden Symmetries
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Only 2-, 3-, 4-, and 6-fold rotational symmetries are compatible with periodic tilings. Pentagons (5-fold)
          leave unavoidable gaps &mdash; their 108&deg; interior angle does not divide 360&deg;.
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg border border-gray-700"
            style={{ width: WIDTH, height: HEIGHT, maxWidth: '100%' }}
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/50 p-4 rounded-b-lg">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-foreground/80">Polygon:</span>
          {POLYGONS.map((p, i) => (
            <ToggleButton
              pressed={selected === i}
              onPressedChange={() => setSelected(i)}
              size="default"
              key={p.name}
            >
              {p.name}
              {!p.tilesPerfectly && (
                <span className="ml-1 text-red-300 text-xs">(gaps!)</span>
              )}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
