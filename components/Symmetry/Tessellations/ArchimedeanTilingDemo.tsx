'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

interface ArchimedeanTiling {
  name: string;
  vertex: string;
}

const ARCHIMEDEAN_TILINGS: ArchimedeanTiling[] = [
  { name: 'Snub hexagonal', vertex: '3.3.3.3.6' },
  { name: 'Elongated triangular', vertex: '3.3.3.4.4' },
  { name: 'Snub square', vertex: '3.3.4.3.4' },
  { name: 'Rhombitrihexagonal', vertex: '3.4.6.4' },
  { name: 'Trihexagonal', vertex: '3.6.3.6' },
  { name: 'Truncated hexagonal', vertex: '3.12.12' },
  { name: 'Truncated trihexagonal', vertex: '4.6.12' },
  { name: 'Truncated square', vertex: '4.8.8' },
];

// Color palette for each polygon type
const POLY_COLORS: Record<number, string> = {
  3: '#0891b2',   // triangle - cyan
  4: '#7c3aed',   // square - violet
  5: '#059669',   // pentagon - green
  6: '#d97706',   // hexagon - amber
  8: '#dc2626',   // octagon - red
  12: '#2563eb',  // dodecagon - blue
};

function regularPolygonVerts(cx: number, cy: number, n: number, r: number, startAngle: number = -Math.PI / 2): [number, number][] {
  const verts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const angle = startAngle + (2 * Math.PI * i) / n;
    verts.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  return verts;
}

/**
 * Archimedean Tilings
 * Shows the 8 semi-regular tilings of the plane.
 */
export function ArchimedeanTilingDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedIdx, setSelectedIdx] = useState(3); // rhombitrihexagonal by default

  const WIDTH = 700;
  const HEIGHT = 500;

  // We generate tiles by a placement approach for each tiling type
  const drawTiling = useCallback((ctx: CanvasRenderingContext2D) => {
    const tiling = ARCHIMEDEAN_TILINGS[selectedIdx];
    const midX = WIDTH / 2;
    const midY = HEIGHT / 2;

    // Helper to draw a regular polygon
    const drawPoly = (cx: number, cy: number, n: number, size: number, rotation: number, filled: boolean = true) => {
      const verts = regularPolygonVerts(cx, cy, n, size, rotation);
      ctx.beginPath();
      ctx.moveTo(verts[0][0], verts[0][1]);
      for (let i = 1; i < verts.length; i++) {
        ctx.lineTo(verts[i][0], verts[i][1]);
      }
      ctx.closePath();
      if (filled) {
        ctx.fillStyle = POLY_COLORS[n] || '#555';
        ctx.globalAlpha = 0.75;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    // Edge length for all tilings
    const s = 32;

    // For simplicity and correctness, we draw each tiling with its specific geometry
    switch (tiling.vertex) {
      case '4.8.8': {
        // Truncated square tiling: octagons and squares
        const octR = s / (2 * Math.sin(Math.PI / 8));
        const octW = 2 * octR * Math.cos(Math.PI / 8);
        const gap = s;
        const stepX = octW + gap * Math.cos(Math.PI / 4);
        const stepY = octW + gap * Math.cos(Math.PI / 4);
        const cols = Math.ceil(WIDTH / stepX) + 3;
        const rows = Math.ceil(HEIGHT / stepY) + 3;
        const offX = midX - (cols / 2) * stepX;
        const offY = midY - (rows / 2) * stepY;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cx = offX + c * stepX;
            const cy = offY + r * stepY;
            drawPoly(cx, cy, 8, octR, Math.PI / 8);
            // Square in the gap
            const sqCx = cx + stepX / 2;
            const sqCy = cy + stepY / 2;
            const sqR = s / (2 * Math.sin(Math.PI / 4));
            drawPoly(sqCx, sqCy, 4, sqR, Math.PI / 4);
          }
        }
        break;
      }
      case '3.6.3.6': {
        // Trihexagonal (kagome): hexagons and triangles
        const hexR = s;
        const h = hexR * Math.sqrt(3);
        const cols = Math.ceil(WIDTH / (3 * hexR)) + 4;
        const rows = Math.ceil(HEIGHT / h) + 4;
        const offX = midX - (cols / 2) * 3 * hexR;
        const offY = midY - (rows / 2) * h;
        for (let r = -1; r < rows; r++) {
          for (let c = -1; c < cols; c++) {
            const cx = offX + c * 3 * hexR;
            const cy = offY + r * h + (c % 2 !== 0 ? h / 2 : 0);
            drawPoly(cx, cy, 6, hexR, 0);
            // Triangles around the hexagon edges
            for (let i = 0; i < 6; i++) {
              const angle = (Math.PI / 3) * i;
              const triCx = cx + hexR * 2 * Math.cos(angle) * 0.577;
              const triCy = cy + hexR * 2 * Math.sin(angle) * 0.577;
              // Only draw if not out of bounds
              if (triCx > -s * 2 && triCx < WIDTH + s * 2 && triCy > -s * 2 && triCy < HEIGHT + s * 2) {
                drawPoly(triCx, triCy, 3, hexR * 0.57, angle + Math.PI / 6);
              }
            }
          }
        }
        break;
      }
      case '3.4.6.4': {
        // Rhombitrihexagonal: triangles, squares, hexagons
        const hexR = s;
        const dx = s * (1 + Math.sqrt(3));
        const dy = s * (1 + Math.sqrt(3));
        const cols = Math.ceil(WIDTH / dx) + 4;
        const rows = Math.ceil(HEIGHT / dy) + 4;
        const offX = midX - (cols / 2) * dx;
        const offY = midY - (rows / 2) * dy;

        for (let r = -1; r < rows; r++) {
          for (let c = -1; c < cols; c++) {
            const cx = offX + c * dx + (r % 2 !== 0 ? dx / 2 : 0);
            const cy = offY + r * dy;

            // Central hexagon
            drawPoly(cx, cy, 6, hexR, Math.PI / 6);

            // Squares on each edge of hexagon
            for (let i = 0; i < 6; i++) {
              const angle = (Math.PI / 3) * i + Math.PI / 6;
              const sqDist = hexR * Math.cos(Math.PI / 6) + s / 2;
              const sqCx = cx + sqDist * Math.cos(angle);
              const sqCy = cy + sqDist * Math.sin(angle);
              const sqR = s / (2 * Math.sin(Math.PI / 4));
              drawPoly(sqCx, sqCy, 4, sqR, angle + Math.PI / 4);
            }

            // Triangles in the gaps
            for (let i = 0; i < 6; i++) {
              const angle = (Math.PI / 3) * i + Math.PI / 3 + Math.PI / 6;
              const triDist = hexR + s * 0.82;
              const triCx = cx + triDist * Math.cos(angle);
              const triCy = cy + triDist * Math.sin(angle);
              const triR = s / Math.sqrt(3);
              drawPoly(triCx, triCy, 3, triR, angle + Math.PI / 2);
            }
          }
        }
        break;
      }
      case '3.3.3.3.6': {
        // Snub hexagonal: hexagons surrounded by triangles
        const hexR = s;
        const dx = s * (2 + Math.sqrt(3));
        const dy = s * (2 + Math.sqrt(3)) * Math.sqrt(3) / 2;
        const cols = Math.ceil(WIDTH / dx) + 4;
        const rows = Math.ceil(HEIGHT / dy) + 4;
        const offX = midX - (cols / 2) * dx;
        const offY = midY - (rows / 2) * dy;

        for (let r = -1; r < rows; r++) {
          for (let c = -1; c < cols; c++) {
            const cx = offX + c * dx + (r % 2 !== 0 ? dx / 2 : 0);
            const cy = offY + r * dy;
            drawPoly(cx, cy, 6, hexR, 0);
            // Ring of triangles
            for (let i = 0; i < 12; i++) {
              const angle = (Math.PI / 6) * i;
              const triDist = hexR * 1.35;
              const triCx = cx + triDist * Math.cos(angle);
              const triCy = cy + triDist * Math.sin(angle);
              const triR = s * 0.55;
              drawPoly(triCx, triCy, 3, triR, angle + (i % 2 === 0 ? 0 : Math.PI));
            }
          }
        }
        break;
      }
      case '3.3.3.4.4': {
        // Elongated triangular: rows of squares alternating with rows of triangles
        const h = s * Math.sqrt(3) / 2;
        const rows = Math.ceil(HEIGHT / (s + h)) + 4;
        const cols = Math.ceil(WIDTH / s) + 4;
        const offX = midX - (cols / 2) * s;
        const offY = midY - (rows / 2) * (s + h);

        for (let r = -1; r < rows; r++) {
          for (let c = -1; c < cols; c++) {
            const y = offY + r * (s + h);
            const x = offX + c * s;

            // Square row
            const sqR = s / (2 * Math.sin(Math.PI / 4));
            drawPoly(x + s / 2, y + s / 2, 4, sqR, Math.PI / 4);

            // Triangle row below
            const triR = s / Math.sqrt(3);
            // Upward triangle
            drawPoly(x + s / 2, y + s + h / 3, 3, triR, -Math.PI / 2);
            // Downward triangle
            drawPoly(x + s, y + s + 2 * h / 3, 3, triR, Math.PI / 2);
          }
        }
        break;
      }
      case '3.3.4.3.4': {
        // Snub square: squares and triangles
        const sqR = s / (2 * Math.sin(Math.PI / 4));
        const triR = s / Math.sqrt(3);
        const step = s * (1 + Math.sqrt(3) / 2);
        const cols = Math.ceil(WIDTH / step) + 4;
        const rows = Math.ceil(HEIGHT / step) + 4;
        const offX = midX - (cols / 2) * step;
        const offY = midY - (rows / 2) * step;

        for (let r = -1; r < rows; r++) {
          for (let c = -1; c < cols; c++) {
            const shift = (r % 2 !== 0) ? step * 0.5 : 0;
            const cx = offX + c * step + shift;
            const cy = offY + r * step;
            const rot = ((r + c) % 2 === 0) ? Math.PI / 4 : 0;
            drawPoly(cx, cy, 4, sqR, rot);
            // Triangles around
            for (let i = 0; i < 4; i++) {
              const angle = rot + (Math.PI / 2) * i + Math.PI / 4;
              const triDist = s * 0.75;
              drawPoly(cx + triDist * Math.cos(angle), cy + triDist * Math.sin(angle), 3, triR, angle + Math.PI / 6);
            }
          }
        }
        break;
      }
      case '3.12.12': {
        // Truncated hexagonal: dodecagons and triangles
        const dodR = s / (2 * Math.sin(Math.PI / 12));
        const dx = dodR * 2 * Math.cos(Math.PI / 12) + s * 0.28;
        const dy = dodR * 2 * Math.cos(Math.PI / 12) * Math.sqrt(3) / 2 + s * 0.15;
        const cols = Math.ceil(WIDTH / dx) + 4;
        const rows = Math.ceil(HEIGHT / dy) + 4;
        const offX = midX - (cols / 2) * dx;
        const offY = midY - (rows / 2) * dy;

        for (let r = -1; r < rows; r++) {
          for (let c = -1; c < cols; c++) {
            const cx = offX + c * dx + (r % 2 !== 0 ? dx / 2 : 0);
            const cy = offY + r * dy;
            drawPoly(cx, cy, 12, dodR, Math.PI / 12);
            // Triangles in gaps
            for (let i = 0; i < 6; i++) {
              const angle = (Math.PI / 3) * i;
              const triDist = dodR * 1.12;
              const triR = s / Math.sqrt(3);
              drawPoly(cx + triDist * Math.cos(angle), cy + triDist * Math.sin(angle), 3, triR, angle + Math.PI / 2);
            }
          }
        }
        break;
      }
      case '4.6.12': {
        // Truncated trihexagonal: squares, hexagons, dodecagons
        const dodR = s / (2 * Math.sin(Math.PI / 12));
        const dx = dodR * 3.5;
        const dy = dodR * 3.0;
        const cols = Math.ceil(WIDTH / dx) + 4;
        const rows = Math.ceil(HEIGHT / dy) + 4;
        const offX = midX - (cols / 2) * dx;
        const offY = midY - (rows / 2) * dy;

        for (let r = -1; r < rows; r++) {
          for (let c = -1; c < cols; c++) {
            const cx = offX + c * dx + (r % 2 !== 0 ? dx / 2 : 0);
            const cy = offY + r * dy;
            drawPoly(cx, cy, 12, dodR, Math.PI / 12);
            // Hexagons and squares around
            for (let i = 0; i < 6; i++) {
              const angle = (Math.PI / 3) * i + Math.PI / 6;
              const dist = dodR * 1.15;
              if (i % 2 === 0) {
                const hexR = s * 0.65;
                drawPoly(cx + dist * Math.cos(angle), cy + dist * Math.sin(angle), 6, hexR, angle);
              } else {
                const sqR = s / (2 * Math.sin(Math.PI / 4));
                drawPoly(cx + dist * Math.cos(angle), cy + dist * Math.sin(angle), 4, sqR, angle + Math.PI / 4);
              }
            }
          }
        }
        break;
      }
    }

    // Label overlay
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(10, 10, 26, 0.8)';
    ctx.fillRect(10, 10, 260, 50);
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 260, 50);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${tiling.name}`, 20, 32);
    ctx.fillStyle = '#a5f3fc';
    ctx.font = '13px monospace';
    ctx.fillText(`Vertex configuration: ${tiling.vertex}`, 20, 50);
  }, [selectedIdx]);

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
    drawTiling(ctx);
    ctx.restore();
  }, [drawTiling]);

  // DPR setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Archimedean Tilings
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          The 8 semi-regular tilings use two or more types of regular polygons, with the same arrangement at every vertex.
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
        <div className="flex flex-wrap items-center gap-4">
          <label className="text-sm font-medium text-foreground/80">
            Tiling:
          </label>
          <select
            value={selectedIdx}
            onChange={(e) => setSelectedIdx(Number(e.target.value))}
            className="px-3 py-1.5 text-sm rounded-md border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
          >
            {ARCHIMEDEAN_TILINGS.map((t, i) => (
              <option key={i} value={i}>
                ({t.vertex}) - {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
