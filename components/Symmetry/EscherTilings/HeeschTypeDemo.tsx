'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

const WIDTH = 700;
const HEIGHT = 400;

interface HeeschType {
  name: string;
  edges: string[]; // T, G, C labels for each edge pair
  description: string;
}

const HEESCH_TYPES: HeeschType[] = [
  {
    name: 'TTTT',
    edges: ['T', 'T', 'T', 'T'],
    description: 'All four edges translate to their opposite. The simplest type -- Escher used this frequently.',
  },
  {
    name: 'TGTG',
    edges: ['T', 'G', 'T', 'G'],
    description: 'Top/bottom translate, left/right relate by glide reflection. Creates alternating orientations.',
  },
  {
    name: 'CCCC',
    edges: ['C', 'C', 'C', 'C'],
    description: 'Each edge rotates 180 degrees to meet the adjacent edge at each corner. Four rotation centers.',
  },
  {
    name: 'TT',
    edges: ['T', 'T'],
    description: 'A hexagonal type: two pairs of edges translate. The remaining edges are free (interior).',
  },
  {
    name: 'CC',
    edges: ['C', 'C'],
    description: 'Two pairs of edges related by 180-degree rotation. Creates pinwheel-like arrangements.',
  },
  {
    name: 'CG',
    edges: ['C', 'G'],
    description: 'One pair by rotation, one pair by glide reflection. Combines two different symmetry operations.',
  },
];

const EDGE_COLORS = [
  '#ff6b6b', // red
  '#51cf66', // green
  '#339af0', // blue
  '#fcc419', // yellow
];

const TILE_FILL_COLORS = [
  'rgba(0,229,255,0.25)',
  'rgba(0,229,255,0.15)',
  'rgba(77,208,225,0.25)',
  'rgba(77,208,225,0.15)',
];

function drawEdgeCurve(
  ctx: CanvasRenderingContext2D,
  x0: number, y0: number,
  x1: number, y1: number,
  type: string,
  amplitude: number,
  color: string,
  labelSide: number = 1,
  drawLabel: boolean = false
) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len; // perpendicular normal
  const ny = dx / len;

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();

  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let px = x0 + dx * t;
    let py = y0 + dy * t;

    let offset = 0;
    if (type === 'T') {
      // Translation: sine bump
      offset = Math.sin(t * Math.PI) * amplitude;
    } else if (type === 'G') {
      // Glide reflection: asymmetric curve
      offset = Math.sin(t * Math.PI * 2) * amplitude * 0.7;
    } else if (type === 'C') {
      // Rotation: S-curve (antisymmetric)
      offset = Math.sin(t * Math.PI * 2) * amplitude * 0.6 * (t < 0.5 ? 1 : -1);
      // Smooth the transition
      const blend = Math.pow(Math.sin(t * Math.PI), 0.5);
      offset = Math.sin(t * Math.PI * 2) * amplitude * 0.6 * blend;
    }

    px += nx * offset * labelSide;
    py += ny * offset * labelSide;

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Draw label at midpoint
  if (drawLabel) {
    const labelX = mx + nx * (amplitude + 14) * labelSide;
    const labelY = my + ny * (amplitude + 14) * labelSide;
    ctx.font = 'bold 14px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type, labelX, labelY);
  }
}

function drawArrowBetween(
  ctx: CanvasRenderingContext2D,
  x0: number, y0: number,
  x1: number, y1: number,
  color: string,
  label: string
) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;

  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Arrowhead
  const headLen = 6;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * headLen - uy * 3, y1 - uy * headLen + ux * 3);
  ctx.lineTo(x1 - ux * headLen + uy * 3, y1 - uy * headLen - ux * 3);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Label
  ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const perpX = -uy;
  const perpY = ux;
  ctx.fillText(label, mx + perpX * 10, my + perpY * 10);
  ctx.globalAlpha = 1;
}

export function HeeschTypeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedType, setSelectedType] = useState(0);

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

    const ht = HEESCH_TYPES[selectedType];

    // --- Left side: Fundamental tile with labeled edges ---
    const tileLeft = 60;
    const tileTop = 60;
    const tileW = 140;
    const tileH = 140;

    // Section title
    ctx.font = 'bold 15px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#e0f7fa';
    ctx.textAlign = 'left';
    ctx.fillText('Fundamental Tile', tileLeft, tileTop - 18);

    // Tile background
    ctx.fillStyle = 'rgba(0,229,255,0.08)';
    ctx.fillRect(tileLeft, tileTop, tileW, tileH);

    const amp = 15;

    // Draw four edges with colors and deformations based on Heesch type
    // For TTTT: 4 edges, each pair (top/bottom, left/right) shares a color
    // For TT, CC, CG: use 2 pairs

    if (ht.edges.length === 4) {
      // Top edge (edge 0)
      drawEdgeCurve(ctx,
        tileLeft, tileTop,
        tileLeft + tileW, tileTop,
        ht.edges[0], amp, EDGE_COLORS[0], -1, true
      );
      // Right edge (edge 1)
      drawEdgeCurve(ctx,
        tileLeft + tileW, tileTop,
        tileLeft + tileW, tileTop + tileH,
        ht.edges[1], amp, EDGE_COLORS[1], 1, true
      );
      // Bottom edge (edge 2) - paired with top
      drawEdgeCurve(ctx,
        tileLeft, tileTop + tileH,
        tileLeft + tileW, tileTop + tileH,
        ht.edges[2], amp, EDGE_COLORS[2], 1, true
      );
      // Left edge (edge 3) - paired with right
      drawEdgeCurve(ctx,
        tileLeft, tileTop,
        tileLeft, tileTop + tileH,
        ht.edges[3], amp, EDGE_COLORS[3], -1, true
      );

      // Draw pairing arrows
      const midY = tileTop + tileH / 2;
      drawArrowBetween(ctx,
        tileLeft + tileW / 2, tileTop - 5,
        tileLeft + tileW / 2, tileTop + tileH + 5,
        EDGE_COLORS[0],
        ht.edges[0] === 'T' ? 'translate' : ht.edges[0] === 'G' ? 'glide' : 'rotate'
      );
      drawArrowBetween(ctx,
        tileLeft + tileW + 5, midY,
        tileLeft - 5, midY,
        EDGE_COLORS[1],
        ht.edges[1] === 'T' ? 'translate' : ht.edges[1] === 'G' ? 'glide' : 'rotate'
      );
    } else {
      // 2-edge types (TT, CC, CG) - hexagonal-like, show as modified quad
      // Top edge
      drawEdgeCurve(ctx,
        tileLeft, tileTop,
        tileLeft + tileW, tileTop,
        ht.edges[0], amp, EDGE_COLORS[0], -1, true
      );
      // Bottom edge - paired with top
      drawEdgeCurve(ctx,
        tileLeft, tileTop + tileH,
        tileLeft + tileW, tileTop + tileH,
        ht.edges[0], amp, EDGE_COLORS[0], 1, true
      );
      // Right edge
      drawEdgeCurve(ctx,
        tileLeft + tileW, tileTop,
        tileLeft + tileW, tileTop + tileH,
        ht.edges[1], amp, EDGE_COLORS[1], 1, true
      );
      // Left edge - paired with right
      drawEdgeCurve(ctx,
        tileLeft, tileTop,
        tileLeft, tileTop + tileH,
        ht.edges[1], amp, EDGE_COLORS[1], -1, true
      );

      // Arrows
      drawArrowBetween(ctx,
        tileLeft + tileW / 2, tileTop - 5,
        tileLeft + tileW / 2, tileTop + tileH + 5,
        EDGE_COLORS[0],
        ht.edges[0] === 'T' ? 'translate' : ht.edges[0] === 'G' ? 'glide' : 'rotate'
      );
      const midY = tileTop + tileH / 2;
      drawArrowBetween(ctx,
        tileLeft + tileW + 5, midY,
        tileLeft - 5, midY,
        EDGE_COLORS[1],
        ht.edges[1] === 'T' ? 'translate' : ht.edges[1] === 'G' ? 'glide' : 'rotate'
      );
    }

    // Type name label
    ctx.font = 'bold 28px ui-monospace, monospace';
    ctx.fillStyle = '#00e5ff';
    ctx.textAlign = 'center';
    ctx.fillText(ht.name, tileLeft + tileW / 2, tileTop + tileH + 55);

    // Edge legend
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    const legendY = tileTop + tileH + 75;
    ctx.fillText('T = Translation   G = Glide reflection   C = 180\u00b0 Rotation', tileLeft - 20, legendY);

    // --- Right side: Tiling pattern ---
    const tilingLeft = 300;
    const tilingTop = 30;
    const tilingW = 370;
    const tilingH = 340;

    ctx.font = 'bold 15px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#e0f7fa';
    ctx.textAlign = 'left';
    ctx.fillText('Tiling Pattern', tilingLeft + 10, tilingTop + 12);

    // Clip to tiling area
    ctx.save();
    ctx.beginPath();
    ctx.rect(tilingLeft, tilingTop + 20, tilingW, tilingH - 20);
    ctx.clip();

    const tileSize = 55;
    const cols = Math.ceil(tilingW / tileSize) + 1;
    const rows = Math.ceil(tilingH / tileSize) + 1;
    const steps = 16;

    for (let row = -1; row < rows; row++) {
      for (let col = -1; col < cols; col++) {
        const tx = tilingLeft + col * tileSize;
        const ty = tilingTop + 20 + row * tileSize;

        const isFlippedX = (ht.edges.includes('G') && row % 2 !== 0);
        const isRotated = (ht.edges.includes('C') && (row + col) % 2 !== 0);

        const colorIdx = ((row % 2 + 2) % 2 * 2 + (col % 2 + 2) % 2) % 4;

        ctx.beginPath();

        // Draw tile with deformed edges appropriate to the Heesch type
        const smallAmp = tileSize * 0.12;

        // Determine edge types for this specific tile
        const topType = ht.edges[0];
        const rightType = ht.edges.length === 4 ? ht.edges[1] : ht.edges[1];
        const sideSign = isFlippedX ? -1 : 1;
        const rotSign = isRotated ? -1 : 1;

        // Top edge
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          let offset = 0;
          if (topType === 'T') offset = Math.sin(t * Math.PI) * smallAmp;
          else if (topType === 'G') offset = Math.sin(t * Math.PI * 2) * smallAmp * 0.7 * sideSign;
          else if (topType === 'C') offset = Math.sin(t * Math.PI * 2) * smallAmp * 0.6 * rotSign;

          const px = tx + tileSize * t;
          const py = ty - offset;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }

        // Right edge
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          let offset = 0;
          if (rightType === 'T') offset = Math.sin(t * Math.PI) * smallAmp;
          else if (rightType === 'G') offset = Math.sin(t * Math.PI * 2) * smallAmp * 0.7 * sideSign;
          else if (rightType === 'C') offset = Math.sin(t * Math.PI * 2) * smallAmp * 0.6 * rotSign;

          const px = tx + tileSize + offset;
          const py = ty + tileSize * t;
          ctx.lineTo(px, py);
        }

        // Bottom edge (reversed)
        for (let s = steps; s >= 0; s--) {
          const t = s / steps;
          let offset = 0;
          if (topType === 'T') offset = Math.sin(t * Math.PI) * smallAmp;
          else if (topType === 'G') offset = Math.sin(t * Math.PI * 2) * smallAmp * 0.7 * sideSign;
          else if (topType === 'C') offset = Math.sin(t * Math.PI * 2) * smallAmp * 0.6 * rotSign;

          const px = tx + tileSize * t;
          const py = ty + tileSize - offset;
          ctx.lineTo(px, py);
        }

        // Left edge (reversed)
        for (let s = steps; s > 0; s--) {
          const t = s / steps;
          let offset = 0;
          if (rightType === 'T') offset = Math.sin(t * Math.PI) * smallAmp;
          else if (rightType === 'G') offset = Math.sin(t * Math.PI * 2) * smallAmp * 0.7 * sideSign;
          else if (rightType === 'C') offset = Math.sin(t * Math.PI * 2) * smallAmp * 0.6 * rotSign;

          const px = tx + offset;
          const py = ty + tileSize * t;
          ctx.lineTo(px, py);
        }

        ctx.closePath();

        ctx.fillStyle = TILE_FILL_COLORS[colorIdx];
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,229,255,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.restore();

    // Border around tiling area
    ctx.strokeStyle = 'rgba(0,229,255,0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(tilingLeft, tilingTop + 20, tilingW, tilingH - 20);

    // Description
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.textAlign = 'left';
    const descLines = wrapText(ctx, ht.description, tilingW - 20);
    descLines.forEach((line, i) => {
      ctx.fillText(line, tilingLeft + 10, tilingTop + tilingH + 10 + i * 16);
    });

    ctx.restore();
  }, [selectedType]);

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
          Heesch Types
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Heesch types classify how tile edges relate to each other through symmetry operations.
          Each type defines a recipe for creating Escher-like tessellations.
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
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Heesch Type:
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(Number(e.target.value))}
              className="px-3 py-1.5 text-sm font-mono rounded-md border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-cyan-500"
            >
              {HEESCH_TYPES.map((ht, i) => (
                <option key={ht.name} value={i}>
                  {ht.name}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-muted-foreground">
            Select a type to see how its edge symmetries create different tiling patterns
          </p>
        </div>
      </div>
    </div>
  );
}

/** Simple word-wrap for canvas text */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const testLine = currentLine + ' ' + words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth) {
      lines.push(currentLine);
      currentLine = words[i];
    } else {
      currentLine = testLine;
    }
  }
  lines.push(currentLine);
  return lines;
}
