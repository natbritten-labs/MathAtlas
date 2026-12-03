'use client';

import React, { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Poincaré Disk Slice
// ---------------------------------------------------------------------------
// A constant-time slice of AdS is hyperbolic space, drawn as a Poincaré disk
// with a {5,4} tiling: every pentagon is the same hyperbolic size, yet they
// appear to shrink toward the rim — there is infinite area near the boundary.
// A radial slider sweeps the holographic energy scale: the rim is the UV
// (high energy) of the boundary theory, the center is the deep IR.
// ---------------------------------------------------------------------------

interface Vec2 {
  x: number;
  y: number;
}

interface EdgeGeo {
  isLine: boolean;
  c: Vec2; // circle center (if !isLine)
  r: number; // circle radius (if !isLine)
  dir: Vec2; // line direction (if isLine)
}

interface Tile {
  verts: Vec2[];
  depth: number;
}

// Geodesic through two interior points, orthogonal to the unit circle.
function edgeThrough(z1: Vec2, z2: Vec2): EdgeGeo {
  const a1 = 2 * z1.x;
  const b1 = 2 * z1.y;
  const e1 = z1.x * z1.x + z1.y * z1.y + 1;
  const a2 = 2 * z2.x;
  const b2 = 2 * z2.y;
  const e2 = z2.x * z2.x + z2.y * z2.y + 1;
  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-9) {
    // Diameter: straight line through the origin
    const dx = z2.x - z1.x;
    const dy = z2.y - z1.y;
    const len = Math.hypot(dx, dy) || 1;
    return { isLine: true, c: { x: 0, y: 0 }, r: 0, dir: { x: dx / len, y: dy / len } };
  }
  const cx = (e1 * b2 - e2 * b1) / det;
  const cy = (a1 * e2 - a2 * e1) / det;
  const r = Math.sqrt(cx * cx + cy * cy - 1);
  return { isLine: false, c: { x: cx, y: cy }, r, dir: { x: 0, y: 0 } };
}

function reflectAcross(z: Vec2, edge: EdgeGeo): Vec2 {
  if (edge.isLine) {
    const d = edge.dir;
    const dot = z.x * d.x + z.y * d.y;
    return { x: 2 * dot * d.x - z.x, y: 2 * dot * d.y - z.y };
  }
  const vx = z.x - edge.c.x;
  const vy = z.y - edge.c.y;
  const s = (edge.r * edge.r) / (vx * vx + vy * vy);
  return { x: edge.c.x + s * vx, y: edge.c.y + s * vy };
}

// Build the {p,q} tiling by reflecting the central polygon.
function buildTiling(p: number, q: number, maxDepth: number, maxTiles: number): Tile[] {
  // Hyperbolic distance from center to vertex: cosh d = cos(pi/q) / sin(pi/p)
  const coshD = Math.cos(Math.PI / q) / Math.sin(Math.PI / p);
  const d = Math.log(coshD + Math.sqrt(coshD * coshD - 1));
  const rv = Math.tanh(d / 2);

  const central: Vec2[] = [];
  for (let k = 0; k < p; k++) {
    const a = Math.PI / 2 + (2 * Math.PI * k) / p;
    central.push({ x: rv * Math.cos(a), y: rv * Math.sin(a) });
  }

  const tiles: Tile[] = [{ verts: central, depth: 0 }];
  const seen = new Set<string>();
  const keyOf = (verts: Vec2[]): string => {
    let cx = 0;
    let cy = 0;
    for (const v of verts) {
      cx += v.x;
      cy += v.y;
    }
    cx /= verts.length;
    cy /= verts.length;
    return `${cx.toFixed(4)},${cy.toFixed(4)}`;
  };
  seen.add(keyOf(central));

  let frontier: Tile[] = [tiles[0]];
  for (let depth = 1; depth <= maxDepth; depth++) {
    const next: Tile[] = [];
    for (const tile of frontier) {
      for (let e = 0; e < p; e++) {
        const z1 = tile.verts[e];
        const z2 = tile.verts[(e + 1) % p];
        const edge = edgeThrough(z1, z2);
        const newVerts = tile.verts.map((v) => reflectAcross(v, edge));
        const key = keyOf(newVerts);
        if (seen.has(key)) continue;
        // Skip tiles too close to the rim to render meaningfully
        let cx = 0;
        let cy = 0;
        for (const v of newVerts) {
          cx += v.x;
          cy += v.y;
        }
        cx /= p;
        cy /= p;
        if (Math.hypot(cx, cy) > 0.995) continue;
        seen.add(key);
        const t: Tile = { verts: newVerts, depth };
        tiles.push(t);
        next.push(t);
        if (tiles.length >= maxTiles) return tiles;
      }
    }
    frontier = next;
  }
  return tiles;
}

// Sample the geodesic edge between two points as a polyline.
function sampleEdge(z1: Vec2, z2: Vec2, samples: number): Vec2[] {
  const edge = edgeThrough(z1, z2);
  const pts: Vec2[] = [];
  if (edge.isLine) {
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      pts.push({ x: z1.x + (z2.x - z1.x) * t, y: z1.y + (z2.y - z1.y) * t });
    }
    return pts;
  }
  const a1 = Math.atan2(z1.y - edge.c.y, z1.x - edge.c.x);
  const a2 = Math.atan2(z2.y - edge.c.y, z2.x - edge.c.x);
  let da = a2 - a1;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  for (let i = 0; i <= samples; i++) {
    const a = a1 + da * (i / samples);
    pts.push({ x: edge.c.x + edge.r * Math.cos(a), y: edge.c.y + edge.r * Math.sin(a) });
  }
  return pts;
}

const TILE_FILLS = ['#1e1b4b', '#312e81', '#3730a3', '#27245f', '#232160'];

export function PoincareDiskSlice() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [radialPos, setRadialPos] = useState(0.55);

  const tiles = useMemo(() => buildTiling(5, 4, 5, 700), []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 440;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) / 2 - 24;
    const toPx = (v: Vec2): [number, number] => [cx + v.x * R, cy - v.y * R];

    // Tiles
    for (const tile of tiles) {
      ctx.beginPath();
      let first = true;
      for (let e = 0; e < tile.verts.length; e++) {
        const seg = sampleEdge(tile.verts[e], tile.verts[(e + 1) % tile.verts.length], 12);
        for (const pt of seg) {
          const [px, py] = toPx(pt);
          if (first) {
            ctx.moveTo(px, py);
            first = false;
          } else {
            ctx.lineTo(px, py);
          }
        }
      }
      ctx.closePath();
      ctx.fillStyle = TILE_FILLS[tile.depth % TILE_FILLS.length];
      ctx.fill();
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Boundary circle
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Energy-scale ring
    ctx.beginPath();
    ctx.arc(cx, cy, radialPos * R, 0, Math.PI * 2);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText('IR (low energy)', cx, cy - 6);
    ctx.fillText('deep interior', cx, cy + 12);
    ctx.fillStyle = '#818cf8';
    ctx.fillText('UV (high energy) — the boundary', cx, cy - R - 10);

    // Ring marker label
    ctx.fillStyle = '#22d3ee';
    ctx.textAlign = 'left';
    ctx.fillText('energy scale', cx + radialPos * R + 8, cy + 4);
  }, [tiles, radialPos]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  // Hyperbolic quantities for the readout
  const s = Math.min(radialPos, 0.995);
  const rho = Math.log((1 + s) / (1 - s)); // proper distance = 2 artanh(s)
  const sinhHalf = (Math.exp(rho / 2) - Math.exp(-rho / 2)) / 2;
  const area = 4 * Math.PI * sinhHalf * sinhHalf;
  const energyScale = Math.exp(rho);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 440 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Radial position (holographic energy scale): {radialPos.toFixed(2)}
          </label>
          <RangeInput
            min={0.05}
            max={0.98}
            step={0.01}
            value={radialPos}
            onChange={(e) => setRadialPos(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>center = IR (long distances)</span>
            <span>rim = UV (short distances)</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">Proper distance from center</span>
            <span className="text-foreground">{rho.toFixed(2)} (AdS radii)</span>
          </div>
          <div>
            <span className="text-gray-500 block">Hyperbolic area enclosed</span>
            <span className="text-indigo-500 dark:text-indigo-400">{area.toFixed(1)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">Energy scale &mu; &prop; e<sup>&rho;</sup></span>
            <span className="text-cyan-600 dark:text-cyan-400">
              {energyScale > 1000 ? energyScale.toExponential(1) : energyScale.toFixed(1)}
            </span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          A {'{5,4}'} tiling of the hyperbolic plane: every pentagon has exactly the same
          hyperbolic area, yet infinitely many of them pile up near the rim — the area near
          the boundary is infinite. In AdS/CFT this radial direction is the
          <strong> energy scale</strong> of the boundary theory: physics near the rim encodes
          short-distance (UV) boundary physics, and the deep interior encodes long-distance
          (IR) physics. Energy-scale readout is schematic.
        </p>
      </div>
    </div>
  );
}
