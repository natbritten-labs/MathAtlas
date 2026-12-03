'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

type ShapeType = 'ellipse' | 'star' | 'blob';

interface Point {
  x: number;
  y: number;
}

const NUM_POINTS = 128;
const PANEL_LABELS = [
  { name: 'Curve Shortening', eq: '\u2202\u03B3/\u2202t = \u03BAn' },
  { name: 'Area-Preserving CSF', eq: '\u2202\u03B3/\u2202t = (\u03BA \u2212 \u03BA\u0304)n' },
  { name: 'Affine CSF', eq: '\u2202\u03B3/\u2202t = \u03BA^(1/3) n' },
  { name: 'Length-Preserving', eq: 'adjusts to keep L constant' },
];

function generateShape(type: ShapeType, cx: number, cy: number, scale: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < NUM_POINTS; i++) {
    const theta = (2 * Math.PI * i) / NUM_POINTS;
    let r: number;
    switch (type) {
      case 'ellipse':
        r = scale / Math.sqrt((Math.cos(theta) * Math.cos(theta)) / (1.8 * 1.8) + (Math.sin(theta) * Math.sin(theta)) / (0.7 * 0.7));
        break;
      case 'star': {
        const base = 0.6 + 0.4 * Math.cos(5 * theta);
        r = scale * base;
        break;
      }
      case 'blob': {
        const seed = [0.15, -0.1, 0.2, -0.08, 0.12, -0.18, 0.1];
        let rr = 0.8;
        for (let k = 0; k < seed.length; k++) {
          rr += seed[k] * Math.cos((k + 2) * theta + k * 0.7);
        }
        r = scale * rr;
        break;
      }
      default:
        r = scale;
    }
    pts.push({ x: cx + r * Math.cos(theta), y: cy + r * Math.sin(theta) });
  }
  return pts;
}

function computeCurvature(pts: Point[]): number[] {
  const n = pts.length;
  const kappas: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const ds1 = Math.sqrt(dx1 * dx1 + dy1 * dy1) || 1e-10;
    const ds2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1e-10;
    const ds = 0.5 * (ds1 + ds2);
    const cross = dx1 * dy2 - dy1 * dx2;
    kappas[i] = cross / (ds1 * ds2 * ds + 1e-12);
  }
  return kappas;
}

function computeNormals(pts: Point[]): Point[] {
  const n = pts.length;
  const normals: Point[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.sqrt(tx * tx + ty * ty) || 1e-10;
    // Inward normal (rotate tangent by -90 degrees)
    normals[i] = { x: ty / len, y: -tx / len };
  }
  return normals;
}

function evolveCSF(pts: Point[], dt: number): Point[] {
  const kappas = computeCurvature(pts);
  const normals = computeNormals(pts);
  return pts.map((p, i) => ({
    x: p.x + dt * kappas[i] * normals[i].x,
    y: p.y + dt * kappas[i] * normals[i].y,
  }));
}

function evolveAreaPreserving(pts: Point[], dt: number): Point[] {
  const kappas = computeCurvature(pts);
  const normals = computeNormals(pts);
  const avg = kappas.reduce((s, k) => s + k, 0) / kappas.length;
  return pts.map((p, i) => ({
    x: p.x + dt * (kappas[i] - avg) * normals[i].x,
    y: p.y + dt * (kappas[i] - avg) * normals[i].y,
  }));
}

function evolveAffineCSF(pts: Point[], dt: number): Point[] {
  const kappas = computeCurvature(pts);
  const normals = computeNormals(pts);
  return pts.map((p, i) => {
    const k = kappas[i];
    const signedPow = Math.sign(k) * Math.pow(Math.abs(k), 1 / 3);
    return {
      x: p.x + dt * signedPow * normals[i].x,
      y: p.y + dt * signedPow * normals[i].y,
    };
  });
}

function computeLength(pts: Point[]): number {
  let len = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const next = pts[(i + 1) % n];
    const dx = next.x - pts[i].x;
    const dy = next.y - pts[i].y;
    len += Math.sqrt(dx * dx + dy * dy);
  }
  return len;
}

function evolveLengthPreserving(pts: Point[], dt: number): Point[] {
  const origLen = computeLength(pts);
  // First do CSF step
  const evolved = evolveCSF(pts, dt);
  // Then rescale to preserve length
  const newLen = computeLength(evolved);
  if (newLen < 1e-6) return evolved;
  const scale = origLen / newLen;
  // Find centroid
  let cx = 0, cy = 0;
  for (const p of evolved) { cx += p.x; cy += p.y; }
  cx /= evolved.length;
  cy /= evolved.length;
  return evolved.map(p => ({
    x: cx + (p.x - cx) * scale,
    y: cy + (p.y - cy) * scale,
  }));
}

const FLOW_FUNCTIONS = [evolveCSF, evolveAreaPreserving, evolveAffineCSF, evolveLengthPreserving];

const FLOW_COLORS = ['#f97316', '#22c55e', '#3b82f6', '#a855f7'];

export function FlowComparisonDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const curvesRef = useRef<Point[][]>([]);
  const canvasSizeRef = useRef({ width: 800, height: 600 });

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [shape, setShape] = useState<ShapeType>('ellipse');
  const [, setTick] = useState(0);

  const initCurves = useCallback((shapeType: ShapeType) => {
    const { width, height } = canvasSizeRef.current;
    const pw = width / 2;
    const ph = height / 2;
    const scale = Math.min(pw, ph) * 0.32;
    curvesRef.current = [0, 1, 2, 3].map(idx => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = pw * col + pw / 2;
      const cy = ph * row + ph / 2;
      return generateShape(shapeType, cx, cy, scale);
    });
    setIsPlaying(false);
    setTick(t => t + 1);
  }, []);

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.floor(rect.width);
        const h = Math.floor(Math.min(w * 0.75, 600));
        canvasSizeRef.current = { width: w, height: h };
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = w;
          canvas.height = h;
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Init curves on shape change
  useEffect(() => {
    initCurves(shape);
  }, [shape, initCurves]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;
      const curves = curvesRef.current;
      const pw = width / 2;
      const ph = height / 2;

      // Evolve
      if (isPlaying && curves.length === 4) {
        const dt = 0.3 * speed;
        for (let s = 0; s < Math.ceil(dt); s++) {
          for (let idx = 0; idx < 4; idx++) {
            if (curves[idx].length > 3) {
              curves[idx] = FLOW_FUNCTIONS[idx](curves[idx], 0.3);
            }
          }
        }
      }

      // Dark background
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      // Draw panel borders
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pw, 0);
      ctx.lineTo(pw, height);
      ctx.moveTo(0, ph);
      ctx.lineTo(width, ph);
      ctx.stroke();

      // Draw each panel
      for (let idx = 0; idx < 4; idx++) {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const ox = pw * col;
        const oy = ph * row;

        // Panel label
        ctx.fillStyle = FLOW_COLORS[idx];
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        fillMathText(ctx, PANEL_LABELS[idx].name, ox + 8, oy + 20);
        ctx.font = '11px monospace';
        ctx.fillStyle = '#9ca3af';
        fillMathText(ctx, PANEL_LABELS[idx].eq, ox + 8, oy + 36);

        // Draw curve
        if (curves[idx] && curves[idx].length > 2) {
          const pts = curves[idx];
          const kappas = computeCurvature(pts);
          const maxK = Math.max(...kappas.map(Math.abs), 0.01);

          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.closePath();
          ctx.strokeStyle = FLOW_COLORS[idx];
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Fill with translucent color
          ctx.fillStyle = FLOW_COLORS[idx] + '15';
          ctx.fill();

          // Draw curvature highlights on points with high curvature
          for (let i = 0; i < pts.length; i += 4) {
            const intensity = Math.abs(kappas[i]) / maxK;
            if (intensity > 0.3) {
              ctx.beginPath();
              ctx.arc(pts[i].x, pts[i].y, 2 + intensity * 2, 0, Math.PI * 2);
              ctx.fillStyle = FLOW_COLORS[idx] + Math.round(intensity * 180 + 40).toString(16).padStart(2, '0');
              ctx.fill();
            }
          }
        }
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [isPlaying, speed]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          className="w-full rounded"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        <ActionButton primary size="default" onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>

        <ActionButton onClick={() => initCurves(shape)} size="default">
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed:
          <RangeInput
            min={1}
            max={15}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-24"
          />
          <span className="w-6 text-right font-mono">{speed}</span>
        </label>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Shape:
          <select
            value={shape}
            onChange={(e) => setShape(e.target.value as ShapeType)}
            className="px-2 py-1 rounded border border-border bg-white dark:bg-gray-700 text-foreground text-sm"
          >
            <option value="ellipse">Ellipse</option>
            <option value="star">Star</option>
            <option value="blob">Random Blob</option>
          </select>
        </label>
      </div>
    </div>
  );
}
