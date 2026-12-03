'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

type LatticeType = 'oblique' | 'rectangular' | 'centered-rectangular' | 'square' | 'hexagonal';

interface LatticeConfig {
  id: LatticeType;
  label: string;
  a: { x: number; y: number };
  b: { x: number; y: number };
  groups: string[];
  rotations: { order: number; x: number; y: number }[];
  mirrorLines: { x1: number; y1: number; x2: number; y2: number }[];
  glideLines: { x1: number; y1: number; x2: number; y2: number }[];
}

const LATTICES: LatticeConfig[] = [
  {
    id: 'oblique',
    label: 'Oblique',
    a: { x: 80, y: 0 },
    b: { x: 30, y: 70 },
    groups: ['p1', 'p2'],
    rotations: [
      { order: 2, x: 0.5, y: 0.5 },
    ],
    mirrorLines: [],
    glideLines: [],
  },
  {
    id: 'rectangular',
    label: 'Rectangular',
    a: { x: 90, y: 0 },
    b: { x: 0, y: 65 },
    groups: ['pm', 'pg', 'pmm', 'pmg', 'pgg'],
    rotations: [
      { order: 2, x: 0.5, y: 0.5 },
      { order: 2, x: 0, y: 0.5 },
      { order: 2, x: 0.5, y: 0 },
    ],
    mirrorLines: [
      { x1: 0, y1: -1, x2: 0, y2: 2 },
      { x1: 0.5, y1: -1, x2: 0.5, y2: 2 },
    ],
    glideLines: [
      { x1: 0.25, y1: -1, x2: 0.25, y2: 2 },
    ],
  },
  {
    id: 'centered-rectangular',
    label: 'Centered Rectangular',
    a: { x: 90, y: 0 },
    b: { x: 0, y: 65 },
    groups: ['cm', 'cmm'],
    rotations: [
      { order: 2, x: 0.5, y: 0.5 },
      { order: 2, x: 0, y: 0.5 },
    ],
    mirrorLines: [
      { x1: 0, y1: -1, x2: 0, y2: 2 },
    ],
    glideLines: [
      { x1: 0.5, y1: -1, x2: 0.5, y2: 2 },
    ],
  },
  {
    id: 'square',
    label: 'Square',
    a: { x: 75, y: 0 },
    b: { x: 0, y: 75 },
    groups: ['p4', 'p4m', 'p4g'],
    rotations: [
      { order: 4, x: 0, y: 0 },
      { order: 4, x: 0.5, y: 0.5 },
      { order: 2, x: 0.5, y: 0 },
      { order: 2, x: 0, y: 0.5 },
    ],
    mirrorLines: [
      { x1: -1, y1: 0, x2: 2, y2: 0 },
      { x1: 0, y1: -1, x2: 0, y2: 2 },
      { x1: -1, y1: -1, x2: 2, y2: 2 },
      { x1: -1, y1: 1, x2: 2, y2: -2 },
    ],
    glideLines: [
      { x1: -1, y1: 0.5, x2: 2, y2: 0.5 },
    ],
  },
  {
    id: 'hexagonal',
    label: 'Hexagonal',
    a: { x: 80, y: 0 },
    b: { x: 40, y: 69 },
    groups: ['p3', 'p3m1', 'p31m', 'p6', 'p6m'],
    rotations: [
      { order: 6, x: 0, y: 0 },
      { order: 3, x: 1 / 3, y: 1 / 3 },
      { order: 3, x: 2 / 3, y: 2 / 3 },
      { order: 2, x: 0.5, y: 0 },
      { order: 2, x: 0, y: 0.5 },
      { order: 2, x: 0.5, y: 0.5 },
    ],
    mirrorLines: [
      { x1: -1, y1: 0, x2: 2, y2: 0 },
      { x1: 0, y1: -1, x2: 0, y2: 2 },
      { x1: -1, y1: -1, x2: 2, y2: 2 },
    ],
    glideLines: [],
  },
];

const W = 700;
const H = 400;

const ROTATION_COLORS: Record<number, string> = {
  2: '#f87171',
  3: '#34d399',
  4: '#60a5fa',
  6: '#fbbf24',
};

const ROTATION_SIZES: Record<number, number> = {
  2: 4,
  3: 6,
  4: 7,
  6: 9,
};

export function LatticeExplorerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [latticeType, setLatticeType] = useState<LatticeType>('square');

  const lattice = LATTICES.find((l) => l.id === latticeType) || LATTICES[0];

  const drawScene = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Lattices & Symmetry Elements', W / 2, 24);

    // Lattice drawing area
    const originX = 200;
    const originY = 220;
    const { a, b } = lattice;

    // Draw grid of lattice cells
    const rangeI = 5;
    const rangeJ = 4;

    // Draw lattice lines (connecting lattice points)
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 0.5;
    for (let i = -rangeI; i <= rangeI; i++) {
      for (let j = -rangeJ; j <= rangeJ; j++) {
        const px = originX + i * a.x + j * b.x;
        const py = originY + i * a.y + j * b.y;

        // Draw to neighbor in a direction
        const nx1 = px + a.x;
        const ny1 = py + a.y;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx1, ny1);
        ctx.stroke();

        // Draw to neighbor in b direction
        const nx2 = px + b.x;
        const ny2 = py + b.y;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx2, ny2);
        ctx.stroke();
      }
    }

    // Draw mirror lines
    if (lattice.mirrorLines.length > 0) {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 4]);
      for (const ml of lattice.mirrorLines) {
        for (let i = -2; i <= 2; i++) {
          for (let j = -2; j <= 2; j++) {
            const offX = i * a.x + j * b.x;
            const offY = i * a.y + j * b.y;
            const x1 = originX + ml.x1 * a.x + ml.y1 * b.x + offX;
            const y1 = originY + ml.x1 * a.y + ml.y1 * b.y + offY;
            const x2 = originX + ml.x2 * a.x + ml.y2 * b.x + offX;
            const y2 = originY + ml.x2 * a.y + ml.y2 * b.y + offY;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      }
      ctx.setLineDash([]);
    }

    // Draw glide lines
    if (lattice.glideLines.length > 0) {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      for (const gl of lattice.glideLines) {
        for (let i = -2; i <= 2; i++) {
          for (let j = -2; j <= 2; j++) {
            const offX = i * a.x + j * b.x;
            const offY = i * a.y + j * b.y;
            const x1 = originX + gl.x1 * a.x + gl.y1 * b.x + offX;
            const y1 = originY + gl.x1 * a.y + gl.y1 * b.y + offY;
            const x2 = originX + gl.x2 * a.x + gl.y2 * b.x + offX;
            const y2 = originY + gl.x2 * a.y + gl.y2 * b.y + offY;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      }
      ctx.setLineDash([]);
    }

    // Draw lattice points
    for (let i = -rangeI; i <= rangeI; i++) {
      for (let j = -rangeJ; j <= rangeJ; j++) {
        const px = originX + i * a.x + j * b.x;
        const py = originY + i * a.y + j * b.y;

        if (px < -20 || px > W + 20 || py < 30 || py > H + 20) continue;

        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();

        // For centered rectangular, also draw center points
        if (lattice.id === 'centered-rectangular') {
          const cx = px + a.x / 2 + b.x / 2;
          const cy = py + a.y / 2 + b.y / 2;
          if (cx > -20 && cx < W + 20 && cy > 30 && cy < H + 20) {
            ctx.beginPath();
            ctx.arc(cx, cy, 3, 0, Math.PI * 2);
            ctx.fillStyle = '#94a3b8';
            ctx.fill();
          }
        }
      }
    }

    // Draw rotation centers
    for (const rot of lattice.rotations) {
      for (let i = -3; i <= 3; i++) {
        for (let j = -2; j <= 2; j++) {
          const px = originX + (i + rot.x) * a.x + (j + rot.y) * b.x;
          const py = originY + (i + rot.x) * a.y + (j + rot.y) * b.y;

          if (px < 10 || px > W - 10 || py < 40 || py > H - 10) continue;

          const color = ROTATION_COLORS[rot.order] || '#ffffff';
          const size = ROTATION_SIZES[rot.order] || 4;

          ctx.beginPath();
          ctx.arc(px, py, size, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.7;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.stroke();

          // Draw the order number inside larger markers
          if (size >= 6) {
            ctx.fillStyle = '#0a0a1a';
            ctx.font = `bold ${size}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(rot.order), px, py);
          }
        }
      }
    }
    ctx.textBaseline = 'alphabetic';

    // Highlight one fundamental cell
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX + a.x, originY + a.y);
    ctx.lineTo(originX + a.x + b.x, originY + a.y + b.y);
    ctx.lineTo(originX + b.x, originY + b.y);
    ctx.closePath();
    ctx.stroke();

    // Draw lattice vector labels
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('a', originX + a.x / 2, originY + a.y / 2 - 10);
    ctx.fillText('b', originX + b.x / 2 - 10, originY + b.y / 2);

    // Draw vector arrows
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    // Vector a
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX + a.x, originY + a.y);
    ctx.stroke();
    // Arrowhead for a
    const aLen = Math.sqrt(a.x * a.x + a.y * a.y);
    const adx = a.x / aLen;
    const ady = a.y / aLen;
    ctx.beginPath();
    ctx.moveTo(originX + a.x, originY + a.y);
    ctx.lineTo(originX + a.x - 8 * adx + 4 * ady, originY + a.y - 8 * ady - 4 * adx);
    ctx.moveTo(originX + a.x, originY + a.y);
    ctx.lineTo(originX + a.x - 8 * adx - 4 * ady, originY + a.y - 8 * ady + 4 * adx);
    ctx.stroke();

    // Vector b
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX + b.x, originY + b.y);
    ctx.stroke();
    const bLen = Math.sqrt(b.x * b.x + b.y * b.y);
    const bdx = b.x / bLen;
    const bdy = b.y / bLen;
    ctx.beginPath();
    ctx.moveTo(originX + b.x, originY + b.y);
    ctx.lineTo(originX + b.x - 8 * bdx + 4 * bdy, originY + b.y - 8 * bdy - 4 * bdx);
    ctx.moveTo(originX + b.x, originY + b.y);
    ctx.lineTo(originX + b.x - 8 * bdx - 4 * bdy, originY + b.y - 8 * bdy + 4 * bdx);
    ctx.stroke();

    // === Right side info panel ===
    const infoX = 480;

    // Lattice name
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${lattice.label} Lattice`, infoX, 60);

    // Compatible groups
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText('Compatible wallpaper groups:', infoX, 90);

    ctx.font = 'bold 13px monospace';
    const groupsPerRow = 3;
    for (let i = 0; i < lattice.groups.length; i++) {
      const row = Math.floor(i / groupsPerRow);
      const col = i % groupsPerRow;
      ctx.fillStyle = '#22d3ee';
      ctx.fillText(lattice.groups[i], infoX + col * 65, 112 + row * 20);
    }

    // Legend
    const legendY = 190;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText('Legend:', infoX, legendY);

    // Lattice point
    ctx.beginPath();
    ctx.arc(infoX + 8, legendY + 18, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px sans-serif';
    ctx.fillText('Lattice point', infoX + 20, legendY + 22);

    // Rotation orders
    let ly = legendY + 40;
    for (const order of [2, 3, 4, 6]) {
      const color = ROTATION_COLORS[order];
      const size = ROTATION_SIZES[order];
      ctx.beginPath();
      ctx.arc(infoX + 8, ly, size * 0.7, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.7;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px sans-serif';
      ctx.fillText(`${order}-fold rotation`, infoX + 20, ly + 4);
      ly += 22;
    }

    // Mirror line
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(infoX, ly);
    ctx.lineTo(infoX + 16, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Mirror line', infoX + 20, ly + 4);
    ly += 22;

    // Glide line
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(infoX, ly);
    ctx.lineTo(infoX + 16, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Glide line', infoX + 20, ly + 4);

    // Unit cell
    ly += 22;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(infoX, ly - 5, 14, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Unit cell', infoX + 20, ly + 4);
  }, [lattice]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    drawScene(ctx);
  }, [latticeType, drawScene]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">Lattice Type:</label>
          <select
            value={latticeType}
            onChange={(e) => setLatticeType(e.target.value as LatticeType)}
            className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
          >
            {LATTICES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>

          <span className="text-sm text-muted-foreground ml-auto">
            {lattice.groups.length} wallpaper group{lattice.groups.length !== 1 ? 's' : ''} on this lattice
          </span>
        </div>

        <p className="text-xs text-muted-foreground">
          Every wallpaper group is built on one of five Bravais lattice types. The lattice determines which rotation orders and reflection symmetries are possible. The cyan outline shows the unit cell; colored dots mark rotation centers of different orders.
        </p>
      </div>
    </div>
  );
}
