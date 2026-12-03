'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface PlacedPolygon {
  n: number;
  startAngle: number;
  endAngle: number;
}

const POLYGON_OPTIONS = [
  { n: 3, label: 'Triangle (3)' },
  { n: 4, label: 'Square (4)' },
  { n: 5, label: 'Pentagon (5)' },
  { n: 6, label: 'Hexagon (6)' },
  { n: 8, label: 'Octagon (8)' },
  { n: 10, label: 'Decagon (10)' },
  { n: 12, label: 'Dodecagon (12)' },
];

const POLY_COLORS: Record<number, string> = {
  3: '#0891b2',
  4: '#7c3aed',
  5: '#059669',
  6: '#d97706',
  8: '#dc2626',
  10: '#ec4899',
  12: '#2563eb',
};

// Known valid vertex-transitive tilings
const VALID_CONFIGS = new Set([
  '3.3.3.3.3.3', '4.4.4.4', '6.6.6',
  '3.3.3.3.6', '3.3.3.4.4', '3.3.4.3.4',
  '3.4.6.4', '3.6.3.6', '3.12.12',
  '4.6.12', '4.8.8',
]);

function internalAngle(n: number): number {
  return ((n - 2) * 180) / n;
}

/**
 * Vertex Figure Explorer
 * Users build a vertex figure by adding regular polygons around a central vertex.
 * The component validates whether the configuration can tile the plane.
 */
export function VertexFigureExplorerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [polygons, setPolygons] = useState<PlacedPolygon[]>([]);
  const [selectedN, setSelectedN] = useState(6);

  const WIDTH = 700;
  const HEIGHT = 400;

  const angleSum = polygons.reduce((sum, p) => sum + internalAngle(p.n), 0);
  const remaining = 360 - angleSum;
  const vertexConfig = polygons.map(p => p.n).join('.');
  const sortedConfig = [...polygons.map(p => p.n)].sort((a, b) => a - b).join('.');

  // Check multiple rotations of the config for validity
  const isValidTiling = (() => {
    const nums = polygons.map(p => p.n);
    if (Math.abs(angleSum - 360) > 0.01) return false;
    // Check all rotations and sorted
    for (let r = 0; r < nums.length; r++) {
      const rotated = [...nums.slice(r), ...nums.slice(0, r)];
      if (VALID_CONFIGS.has(rotated.join('.'))) return true;
      // Also check reverse
      const reversed = [...rotated].reverse();
      if (VALID_CONFIGS.has(reversed.join('.'))) return true;
    }
    if (VALID_CONFIGS.has(sortedConfig)) return true;
    return false;
  })();

  const canAdd = remaining >= internalAngle(selectedN) - 0.01;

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

    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;
    const baseR = 90;

    // Draw placed polygons
    let currentAngle = -Math.PI / 2; // Start from top
    for (const poly of polygons) {
      const intAngle = (internalAngle(poly.n) * Math.PI) / 180;
      const sideAngle = (2 * Math.PI) / poly.n;

      // The polygon is placed so that two of its edges meet at the vertex
      // with the interior angle facing the vertex
      const verts: [number, number][] = [];

      // First edge direction from center vertex
      const dir1 = currentAngle;

      // Build polygon vertices starting from center
      verts.push([cx, cy]);

      // First vertex along first edge
      verts.push([cx + baseR * Math.cos(dir1), cy + baseR * Math.sin(dir1)]);

      // Remaining vertices
      let angle = dir1;
      let px = cx + baseR * Math.cos(dir1);
      let py = cy + baseR * Math.sin(dir1);

      for (let i = 1; i < poly.n - 1; i++) {
        angle += Math.PI - sideAngle;
        px += baseR * Math.cos(angle);
        py += baseR * Math.sin(angle);
        verts.push([px, py]);
      }

      // Draw the polygon
      ctx.beginPath();
      ctx.moveTo(verts[0][0], verts[0][1]);
      for (let i = 1; i < verts.length; i++) {
        ctx.lineTo(verts[i][0], verts[i][1]);
      }
      ctx.closePath();
      ctx.fillStyle = POLY_COLORS[poly.n] || '#555';
      ctx.globalAlpha = 0.65;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label the polygon
      const labelAngle = currentAngle + intAngle / 2;
      const labelDist = baseR * 0.5;
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        String(poly.n),
        cx + labelDist * Math.cos(labelAngle),
        cy + labelDist * Math.sin(labelAngle)
      );

      currentAngle += intAngle;
    }

    // Draw the remaining gap indicator
    if (remaining > 0.01 && remaining < 360) {
      const gapStart = currentAngle;
      const gapEnd = -Math.PI / 2 + 2 * Math.PI;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + baseR * 0.7 * Math.cos(gapStart), cy + baseR * 0.7 * Math.sin(gapStart));
      ctx.arc(cx, cy, baseR * 0.7, gapStart, gapEnd);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label remaining angle
      const midGap = (gapStart + gapEnd) / 2;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `${remaining.toFixed(0)}°`,
        cx + baseR * 0.4 * Math.cos(midGap),
        cy + baseR * 0.4 * Math.sin(midGap)
      );
    }

    // Draw center vertex
    ctx.fillStyle = Math.abs(angleSum - 360) < 0.01 ? '#22d3ee' : '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    // Status overlay
    ctx.fillStyle = 'rgba(10, 10, 26, 0.8)';
    ctx.fillRect(10, 10, 250, 80);
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 250, 80);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(
      vertexConfig || '(empty)',
      20, 32
    );
    ctx.fillStyle = '#a5f3fc';
    ctx.font = '12px monospace';
    ctx.fillText(`Angle sum: ${angleSum.toFixed(1)}° / 360°`, 20, 50);

    if (Math.abs(angleSum - 360) < 0.01) {
      ctx.fillStyle = isValidTiling ? '#4ade80' : '#f87171';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(
        isValidTiling ? 'Valid tiling!' : 'Cannot tile the plane',
        20, 70
      );
    } else if (angleSum > 360.01) {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('Exceeds 360° - invalid', 20, 70);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText(`${remaining.toFixed(1)}° remaining`, 20, 70);
    }

    ctx.restore();
  }, [polygons, angleSum, remaining, vertexConfig, isValidTiling, sortedConfig]);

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

  const handleAdd = useCallback(() => {
    const angle = internalAngle(selectedN);
    if (angleSum + angle > 360.01) return;
    setPolygons(prev => {
      const startAngle = prev.reduce((sum, p) => sum + internalAngle(p.n), 0);
      return [...prev, { n: selectedN, startAngle, endAngle: startAngle + angle }];
    });
  }, [selectedN, angleSum]);

  const handleUndo = useCallback(() => {
    setPolygons(prev => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setPolygons([]);
  }, []);

  const progressPercent = Math.min(100, (angleSum / 360) * 100);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Vertex Figure Explorer
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Build a vertex figure by adding regular polygons. The angles must sum to exactly 360° to tile the plane.
        </p>

        {/* Progress bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Angle sum: {angleSum.toFixed(1)}°</span>
            <span>360°</span>
          </div>
          <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPercent}%`,
                backgroundColor:
                  Math.abs(angleSum - 360) < 0.01
                    ? isValidTiling ? '#22d3ee' : '#f87171'
                    : angleSum > 360 ? '#f87171' : '#0891b2',
              }}
            />
          </div>
        </div>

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
              Polygon:
            </label>
            <select
              value={selectedN}
              onChange={(e) => setSelectedN(Number(e.target.value))}
              className="px-3 py-1.5 text-sm rounded-md border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
            >
              {POLYGON_OPTIONS.map((opt) => (
                <option key={opt.n} value={opt.n}>
                  {opt.label} - {internalAngle(opt.n).toFixed(1)}°
                </option>
              ))}
            </select>
          </div>

          <ActionButton primary size="default" onClick={handleAdd} disabled={!canAdd}>
            Add polygon
          </ActionButton>

          <ActionButton onClick={handleUndo} size="default" disabled={polygons.length === 0}>
            Undo
          </ActionButton>

          <ActionButton onClick={handleClear} size="default" disabled={polygons.length === 0}>
            Clear
          </ActionButton>

          {vertexConfig && (
            <span className="text-sm font-mono text-cyan-400">
              Vertex: {vertexConfig}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
