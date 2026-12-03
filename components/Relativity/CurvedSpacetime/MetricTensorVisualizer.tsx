'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

// ---------------------------------------------------------------------------
// Metric types
// ---------------------------------------------------------------------------

type MetricType = 'flat' | 'schwarzschild' | 'polar';

interface MetricInfo {
  label: string;
  description: string;
  /** Returns [g_xx, g_xy, g_yx, g_yy] at a given grid position (u,v) in [0,1]x[0,1]. */
  tensor: (u: number, v: number) => [number, number, number, number];
  /** Distort a point (u, v) in [0,1]x[0,1] -> (x, y) in pixel coords. */
  distort: (u: number, v: number, w: number, h: number) => [number, number];
}

const METRICS: Record<MetricType, MetricInfo> = {
  flat: {
    label: 'Flat (Euclidean)',
    description: 'g_ij = diag(1, 1). Uniform grid, equal cell areas.',
    tensor: () => [1, 0, 0, 1],
    distort: (u, v, w, h) => [u * w, v * h],
  },
  schwarzschild: {
    label: 'Schwarzschild-like',
    description:
      'Radial compression near a central mass. Grid cells shrink toward the center.',
    tensor: (u, v) => {
      const cx = 0.5,
        cy = 0.5;
      const dx = u - cx,
        dy = v - cy;
      const r = Math.sqrt(dx * dx + dy * dy) + 0.05;
      const rs = 0.15; // Schwarzschild radius analog
      const factor = 1 / (1 - rs / r);
      const clampedFactor = Math.min(factor, 5);
      return [clampedFactor, 0, 0, clampedFactor];
    },
    distort: (u, v, w, h) => {
      const cx = 0.5,
        cy = 0.5;
      const dx = u - cx,
        dy = v - cy;
      const r = Math.sqrt(dx * dx + dy * dy) + 0.001;
      const rs = 0.15;
      // Push points outward near center (embedding-style distortion)
      const stretch = 1 + (rs / (r + 0.05)) * 0.4;
      const nx = cx + dx * stretch;
      const ny = cy + dy * stretch;
      return [nx * w, ny * h];
    },
  },
  polar: {
    label: 'Polar Coordinates',
    description:
      'g_ij = diag(1, r\u00B2). Cells stretch in the angular direction as r increases.',
    tensor: (u, v) => {
      const cx = 0.5,
        cy = 0.5;
      const dx = u - cx,
        dy = v - cy;
      const r = Math.sqrt(dx * dx + dy * dy) + 0.01;
      // In polar coords: g_rr = 1, g_theta_theta = r^2
      const scale = r * 4; // scale up for visibility
      return [1, 0, 0, scale * scale];
    },
    distort: (u, v, w, h) => {
      const cx = 0.5,
        cy = 0.5;
      const dx = u - cx,
        dy = v - cy;
      const r = Math.sqrt(dx * dx + dy * dy);
      const theta = Math.atan2(dy, dx);
      // Stretch angular direction: effectively make circles bigger
      const nr = r + r * r * 0.6;
      const nx = cx + nr * Math.cos(theta);
      const ny = cy + nr * Math.sin(theta);
      return [nx * w, ny * h];
    },
  },
};

const METRIC_KEYS: MetricType[] = ['flat', 'schwarzschild', 'polar'];

// ---------------------------------------------------------------------------
// Color mapping for area distortion
// ---------------------------------------------------------------------------

function areaColor(ratio: number): string {
  // ratio = distorted area / flat area
  // < 1 => compressed (blue-ish), > 1 => stretched (red/amber)
  if (ratio < 0.01) return 'rgba(245, 158, 11, 0.6)'; // extreme
  const t = Math.min(Math.max((ratio - 1) / 2, -1), 1); // clamp to [-1, 1]
  if (t >= 0) {
    // Stretched -> amber
    const a = 0.08 + t * 0.35;
    return `rgba(245, 158, 11, ${a.toFixed(3)})`;
  } else {
    // Compressed -> cyan
    const a = 0.08 + Math.abs(t) * 0.35;
    return `rgba(34, 211, 238, ${a.toFixed(3)})`;
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MetricTensorVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [metric, setMetric] = useState<MetricType>('flat');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const pad = 30;
    const plotW = W - 2 * pad;
    const plotH = H - 2 * pad;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const m = METRICS[metric];
    const gridN = 20; // number of grid divisions

    // Precompute distorted grid points
    const pts: [number, number][][] = [];
    for (let i = 0; i <= gridN; i++) {
      pts[i] = [];
      for (let j = 0; j <= gridN; j++) {
        const u = i / gridN;
        const v = j / gridN;
        const [dx, dy] = m.distort(u, v, plotW, plotH);
        pts[i][j] = [pad + dx, pad + dy];
      }
    }

    // Draw filled cells colored by area distortion
    for (let i = 0; i < gridN; i++) {
      for (let j = 0; j < gridN; j++) {
        const p00 = pts[i][j];
        const p10 = pts[i + 1][j];
        const p01 = pts[i][j + 1];
        const p11 = pts[i + 1][j + 1];

        // Compute area via cross product of diagonals (approximate)
        const ax = p10[0] - p00[0],
          ay = p10[1] - p00[1];
        const bx = p01[0] - p00[0],
          by = p01[1] - p00[1];
        const cellArea = Math.abs(ax * by - ay * bx);
        const flatArea = (plotW / gridN) * (plotH / gridN);
        const ratio = cellArea / flatArea;

        ctx.fillStyle = areaColor(ratio);
        ctx.beginPath();
        ctx.moveTo(p00[0], p00[1]);
        ctx.lineTo(p10[0], p10[1]);
        ctx.lineTo(p11[0], p11[1]);
        ctx.lineTo(p01[0], p01[1]);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw grid lines
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.lineWidth = 1;

    // Horizontal lines
    for (let j = 0; j <= gridN; j++) {
      ctx.beginPath();
      for (let i = 0; i <= gridN; i++) {
        const [x, y] = pts[i][j];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Vertical lines
    for (let i = 0; i <= gridN; i++) {
      ctx.beginPath();
      for (let j = 0; j <= gridN; j++) {
        const [x, y] = pts[i][j];
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Draw tensor info at a few sample points
    const samplePts = [
      [0.25, 0.25],
      [0.5, 0.5],
      [0.75, 0.75],
      [0.3, 0.7],
    ];
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    for (const [su, sv] of samplePts) {
      const [sx, sy] = m.distort(su, sv, plotW, plotH);
      const [g11, g12, , g22] = m.tensor(su, sv);

      // Small circle at sample point
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(pad + sx, pad + sy, 3, 0, Math.PI * 2);
      ctx.fill();

      // Tensor label
      ctx.fillStyle = '#fbbf24';
      const label = `(${g11.toFixed(1)}, ${g12.toFixed(1)}; ${g22.toFixed(1)})`;
      fillMathText(ctx, label, pad + sx, pad + sy - 8);
    }

    // Title / metric info
    ctx.fillStyle = '#d4d4d8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `Metric: ${m.label}`, pad, 18);

    // Legend
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#9ca3af';
    ctx.textAlign = 'right';
    ctx.fillText('Amber = stretched  |  Cyan = compressed', W - pad, 18);
  }, [metric]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Redraw on resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * 2;
      canvas.height = rect.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(2, 2);
      draw();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: 420 }}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        {/* Metric selector */}
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-foreground/80">
            Metric:
          </label>
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as MetricType)}
            className="bg-gray-100 dark:bg-gray-900 text-foreground text-sm rounded px-3 py-1.5 border border-border focus:ring-amber-500 focus:border-amber-500"
          >
            {METRIC_KEYS.map((k) => (
              <option key={k} value={k}>
                {METRICS[k].label}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <p className="text-xs text-muted-foreground">
          <MathText>{METRICS[metric].description}</MathText>
        </p>

        {/* Tensor display */}
        <div className="bg-gray-100 dark:bg-gray-900/60 rounded p-3 font-mono text-xs text-gray-300">
          <span className="text-amber-400">g</span>
          <sub>ij</sub> components shown at sample points as (g
          <sub>11</sub>, g<sub>12</sub>; g<sub>22</sub>). Cell color
          indicates area distortion relative to flat space.
        </div>
      </div>
    </div>
  );
}
