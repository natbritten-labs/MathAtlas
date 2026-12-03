'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

function catalanNumber(n: number): number {
  let c = 1;
  for (let i = 0; i < n; i++) c = (c * 2 * (2 * i + 1)) / (i + 2);
  return Math.round(c);
}

type Triangle = [number, number, number];

function generateTriangulations(vertices: number): Triangle[][] {
  if (vertices < 3) return [];
  if (vertices === 3) return [[[0, 1, 2]]];

  // Fix edge (0, vertices-1) and pick a third vertex k to form a triangle.
  // Recursively triangulate the two sub-polygons on either side.
  const triangulate = (poly: number[]): Triangle[][] => {
    const len = poly.length;
    if (len < 3) return [[]];
    if (len === 3) return [[[poly[0], poly[1], poly[2]]]];
    const res: Triangle[][] = [];
    // Fix the edge poly[0]—poly[len-1], pick each interior vertex k
    for (let k = 1; k < len - 1; k++) {
      const tri: Triangle = [poly[0], poly[k], poly[len - 1]];
      const leftPoly = poly.slice(0, k + 1);       // poly[0..k]
      const rightPoly = poly.slice(k);               // poly[k..len-1]
      const leftResults = leftPoly.length > 2 ? triangulate(leftPoly) : [[]];
      const rightResults = rightPoly.length > 2 ? triangulate(rightPoly) : [[]];
      for (const l of leftResults) {
        for (const r of rightResults) {
          res.push([...l, tri, ...r]);
        }
      }
    }
    return res;
  };

  const poly = Array.from({ length: vertices }, (_, i) => i);
  return triangulate(poly);
}

const TRI_COLORS = [
  'rgba(249,115,22,0.25)', 'rgba(59,130,246,0.25)', 'rgba(16,185,129,0.25)',
  'rgba(168,85,247,0.25)', 'rgba(236,72,153,0.25)', 'rgba(234,179,8,0.25)',
  'rgba(6,182,212,0.25)', 'rgba(239,68,68,0.25)',
];
const TRI_STROKES = ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#ec4899', '#eab308', '#06b6d4', '#ef4444'];

export function PolygonTriangulationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nSides, setNSides] = useState(5);
  const [currentIdx, setCurrentIdx] = useState(0);

  const W = 700;
  const H = 450;

  const triangulations = useMemo(() => generateTriangulations(nSides), [nSides]);
  const catalan = catalanNumber(nSides - 2);

  const vertices = useMemo(() => {
    const cx = W / 2;
    const cy = H / 2 - 10;
    const r = Math.min(W, H) / 2 - 80;
    return Array.from({ length: nSides }, (_, i) => {
      const angle = (2 * Math.PI * i) / nSides - Math.PI / 2;
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    });
  }, [nSides]);

  const safeIdx = Math.min(currentIdx, triangulations.length - 1);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const tris = triangulations[safeIdx] || [];

    // Draw filled triangles
    tris.forEach((tri, i) => {
      ctx.beginPath();
      ctx.moveTo(vertices[tri[0]].x, vertices[tri[0]].y);
      ctx.lineTo(vertices[tri[1]].x, vertices[tri[1]].y);
      ctx.lineTo(vertices[tri[2]].x, vertices[tri[2]].y);
      ctx.closePath();
      ctx.fillStyle = TRI_COLORS[i % TRI_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = TRI_STROKES[i % TRI_STROKES.length];
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Draw polygon edges
    ctx.beginPath();
    vertices.forEach((v, i) => {
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw diagonals
    tris.forEach((tri, i) => {
      for (let a = 0; a < 3; a++) {
        for (let b = a + 1; b < 3; b++) {
          const v1 = tri[a], v2 = tri[b];
          const isEdge = Math.abs(v1 - v2) === 1 || Math.abs(v1 - v2) === nSides - 1;
          if (!isEdge) {
            ctx.beginPath();
            ctx.moveTo(vertices[v1].x, vertices[v1].y);
            ctx.lineTo(vertices[v2].x, vertices[v2].y);
            ctx.strokeStyle = TRI_STROKES[i % TRI_STROKES.length];
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      }
    });

    // Draw vertices
    vertices.forEach((v, i) => {
      ctx.beginPath();
      ctx.arc(v.x, v.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#f97316';
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0a0a1a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), v.x, v.y);
    });

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Triangulations of a ${nSides}-gon`, W / 2, 22);

    // Info
    ctx.fillStyle = '#f97316';
    ctx.font = '13px monospace';
    ctx.fillText(`C${nSides - 2} = ${catalan} triangulations`, W / 2, H - 30);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(`Triangulation ${safeIdx + 1} of ${triangulations.length}`, W / 2, H - 10);
  }, [nSides, safeIdx, vertices, triangulations, catalan]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[140px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Sides: {nSides}
            </label>
            <RangeInput min={3} max={7} value={nSides} onChange={e => { setNSides(Number(e.target.value)); setCurrentIdx(0); }} className="w-full" />
          </div>
          <div className="flex gap-2">
            <ActionButton
              onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
              size="default"
              disabled={safeIdx === 0}
            >
              Prev
            </ActionButton>
            <ActionButton
              onClick={() => setCurrentIdx(i => Math.min(triangulations.length - 1, i + 1))}
              size="default"
              disabled={safeIdx >= triangulations.length - 1}
            >
              Next
            </ActionButton>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Each triangulation divides the polygon into non-overlapping triangles using non-crossing diagonals. The count equals C(n-2), the Catalan number.
        </p>
      </div>
    </div>
  );
}
