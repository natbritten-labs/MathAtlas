'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type InitialShape = 'oval' | 'peanut' | 'figure-eight' | 'dented';

interface Point {
  x: number;
  y: number;
}

const NUM_POINTS = 160;

function generateShape(type: InitialShape, cx: number, cy: number, scale: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < NUM_POINTS; i++) {
    const theta = (2 * Math.PI * i) / NUM_POINTS;
    let r: number;
    switch (type) {
      case 'oval':
        r = scale / Math.sqrt(
          (Math.cos(theta) * Math.cos(theta)) / (1.6 * 1.6) +
          (Math.sin(theta) * Math.sin(theta)) / (0.7 * 0.7)
        );
        break;
      case 'peanut': {
        const base = 0.55 + 0.35 * Math.cos(2 * theta);
        r = scale * base;
        break;
      }
      case 'figure-eight': {
        // Lemniscate-like shape (but always convex-ish to keep it simple closed)
        const base = 0.5 + 0.4 * Math.abs(Math.cos(2 * theta));
        r = scale * base;
        break;
      }
      case 'dented': {
        const base = 0.8 - 0.3 * Math.exp(-((theta - Math.PI) * (theta - Math.PI)) / 0.3);
        r = scale * base;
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
    normals[i] = { x: ty / len, y: -tx / len };
  }
  return normals;
}

function computeWillmoreEnergy(pts: Point[]): number {
  const kappas = computeCurvature(pts);
  const n = pts.length;
  let energy = 0;
  for (let i = 0; i < n; i++) {
    const next = pts[(i + 1) % n];
    const dx = next.x - pts[i].x;
    const dy = next.y - pts[i].y;
    const ds = Math.sqrt(dx * dx + dy * dy);
    energy += kappas[i] * kappas[i] * ds;
  }
  return energy;
}

function evolveWillmore(pts: Point[], dt: number): Point[] {
  const n = pts.length;
  const kappas = computeCurvature(pts);
  const normals = computeNormals(pts);

  // Willmore flow velocity: -d^2(kappa)/ds^2 - 0.5*kappa^3
  // We approximate d^2(kappa)/ds^2 with finite differences
  const dkk: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const ds1 = Math.sqrt((curr.x - prev.x) ** 2 + (curr.y - prev.y) ** 2) || 1e-10;
    const ds2 = Math.sqrt((next.x - curr.x) ** 2 + (next.y - curr.y) ** 2) || 1e-10;
    const ds = 0.5 * (ds1 + ds2);
    const kPrev = kappas[(i - 1 + n) % n];
    const kCurr = kappas[i];
    const kNext = kappas[(i + 1) % n];
    dkk[i] = (kNext - 2 * kCurr + kPrev) / (ds * ds);
  }

  return pts.map((p, i) => {
    const v = -(dkk[i] + 0.5 * kappas[i] * kappas[i] * kappas[i]);
    return {
      x: p.x + dt * v * normals[i].x,
      y: p.y + dt * v * normals[i].y,
    };
  });
}

function evolveCSF(pts: Point[], dt: number): Point[] {
  const kappas = computeCurvature(pts);
  const normals = computeNormals(pts);
  return pts.map((p, i) => ({
    x: p.x + dt * kappas[i] * normals[i].x,
    y: p.y + dt * kappas[i] * normals[i].y,
  }));
}

export function WillmoreFlowDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const canvasSizeRef = useRef({ width: 800, height: 500 });

  const willmoreCurveRef = useRef<Point[]>([]);
  const csfCurveRef = useRef<Point[]>([]);
  const energyHistoryRef = useRef<number[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(3);
  const [initialShape, setInitialShape] = useState<InitialShape>('peanut');
  const [, setTick] = useState(0);

  const initCurves = useCallback((shapeType: InitialShape) => {
    const { width, height } = canvasSizeRef.current;
    const leftCx = width * 0.25;
    const rightCx = width * 0.65;
    const cy = height * 0.45;
    const scale = Math.min(width * 0.2, height * 0.3);

    willmoreCurveRef.current = generateShape(shapeType, leftCx, cy, scale);
    csfCurveRef.current = generateShape(shapeType, rightCx, cy, scale);
    energyHistoryRef.current = [computeWillmoreEnergy(willmoreCurveRef.current)];
    setIsPlaying(false);
    setTick(t => t + 1);
  }, []);

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.floor(rect.width);
        const h = Math.floor(Math.min(w * 0.625, 500));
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

  useEffect(() => {
    initCurves(initialShape);
  }, [initialShape, initCurves]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;
      const willmore = willmoreCurveRef.current;
      const csf = csfCurveRef.current;

      // Evolve
      if (isPlaying) {
        const stepsPerFrame = Math.ceil(speed * 0.5);
        for (let s = 0; s < stepsPerFrame; s++) {
          if (willmore.length > 3) {
            willmoreCurveRef.current = evolveWillmore(willmoreCurveRef.current, 0.08);
          }
          if (csf.length > 3) {
            csfCurveRef.current = evolveCSF(csfCurveRef.current, 0.15);
          }
        }
        const energy = computeWillmoreEnergy(willmoreCurveRef.current);
        energyHistoryRef.current.push(energy);
        if (energyHistoryRef.current.length > 300) {
          energyHistoryRef.current = energyHistoryRef.current.slice(-300);
        }
      }

      // Clear
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      const midX = width * 0.5;

      // Divider
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(midX, 0);
      ctx.lineTo(midX, height * 0.72);
      ctx.stroke();
      ctx.setLineDash([]);

      // Labels
      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Willmore Flow', width * 0.25, 22);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.fillText('minimizes \u222B\u03BA\u00B2 ds', width * 0.25, 38);

      ctx.fillStyle = '#3b82f6';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Curve Shortening Flow', width * 0.65, 22);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.fillText('\u2202\u03B3/\u2202t = \u03BAn', width * 0.65, 38);

      // Draw Willmore curve
      const wPts = willmoreCurveRef.current;
      if (wPts.length > 2) {
        ctx.beginPath();
        ctx.moveTo(wPts[0].x, wPts[0].y);
        for (let i = 1; i < wPts.length; i++) {
          ctx.lineTo(wPts[i].x, wPts[i].y);
        }
        ctx.closePath();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(249, 115, 22, 0.1)';
        ctx.fill();
      }

      // Draw CSF curve
      const cPts = csfCurveRef.current;
      if (cPts.length > 2) {
        ctx.beginPath();
        ctx.moveTo(cPts[0].x, cPts[0].y);
        for (let i = 1; i < cPts.length; i++) {
          ctx.lineTo(cPts[i].x, cPts[i].y);
        }
        ctx.closePath();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
        ctx.fill();
      }

      // Draw Willmore energy graph at bottom
      const graphTop = height * 0.75;
      const graphHeight = height * 0.22;
      const graphLeft = 40;
      const graphWidth = width - 60;

      // Graph background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(graphLeft, graphTop, graphWidth, graphHeight);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(graphLeft, graphTop, graphWidth, graphHeight);

      // Label
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Willmore Energy \u222B\u03BA\u00B2 ds over time', graphLeft, graphTop - 6);

      const history = energyHistoryRef.current;
      if (history.length > 1) {
        const maxE = Math.max(...history) * 1.1 || 1;
        const minE = 0;

        // Grid lines
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 0.5;
        for (let i = 0; i <= 3; i++) {
          const y = graphTop + (i / 3) * graphHeight;
          ctx.beginPath();
          ctx.moveTo(graphLeft, y);
          ctx.lineTo(graphLeft + graphWidth, y);
          ctx.stroke();
        }

        // Energy line
        ctx.beginPath();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        for (let i = 0; i < history.length; i++) {
          const x = graphLeft + (i / Math.max(history.length - 1, 1)) * graphWidth;
          const y = graphTop + graphHeight - ((history[i] - minE) / (maxE - minE)) * graphHeight;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Fill under curve
        const lastX = graphLeft + ((history.length - 1) / Math.max(history.length - 1, 1)) * graphWidth;
        ctx.lineTo(lastX, graphTop + graphHeight);
        ctx.lineTo(graphLeft, graphTop + graphHeight);
        ctx.closePath();
        ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
        ctx.fill();

        // Current value
        ctx.fillStyle = '#f97316';
        ctx.font = '12px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`W = ${history[history.length - 1].toFixed(2)}`, graphLeft + graphWidth - 4, graphTop + 16);
      }

      // Y-axis label
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      if (history.length > 0) {
        const maxE = Math.max(...history) * 1.1 || 1;
        ctx.fillText(maxE.toFixed(1), graphLeft - 4, graphTop + 10);
        ctx.fillText('0', graphLeft - 4, graphTop + graphHeight);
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
          height={500}
          className="w-full rounded"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        <ActionButton primary size="default" onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>

        <ActionButton onClick={() => initCurves(initialShape)} size="default">
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed:
          <RangeInput
            min={1}
            max={10}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-24"
          />
          <span className="w-6 text-right font-mono">{speed}</span>
        </label>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Shape:
          <select
            value={initialShape}
            onChange={(e) => setInitialShape(e.target.value as InitialShape)}
            className="px-2 py-1 rounded border border-border bg-white dark:bg-gray-700 text-foreground text-sm"
          >
            <option value="oval">Oval</option>
            <option value="peanut">Peanut</option>
            <option value="figure-eight">Figure-Eight</option>
            <option value="dented">Dented Circle</option>
          </select>
        </label>
      </div>
    </div>
  );
}
