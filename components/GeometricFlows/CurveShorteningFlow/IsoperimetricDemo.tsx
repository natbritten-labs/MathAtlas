'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Point {
  x: number;
  y: number;
}

type ShapePreset = 'ellipse' | 'star' | 'cardioid' | 'dumbbell' | 'zigzag';

const SHAPE_PRESETS: { key: ShapePreset; label: string; startRatio: string }[] = [
  { key: 'ellipse', label: 'Ellipse (3:1)', startRatio: '~1.5' },
  { key: 'star', label: 'Star', startRatio: '~4.9' },
  { key: 'cardioid', label: 'Cardioid', startRatio: '~1.03' },
  { key: 'dumbbell', label: 'Dumbbell', startRatio: '~2.0' },
  { key: 'zigzag', label: 'Zigzag', startRatio: '~4.6' },
];

function generateShape(preset: ShapePreset, cx: number, cy: number, scale: number): Point[] {
  const N = 250;
  const points: Point[] = [];

  for (let i = 0; i < N; i++) {
    const t = (2 * Math.PI * i) / N;
    let x = 0,
      y = 0;

    switch (preset) {
      case 'ellipse':
        x = 1.8 * Math.cos(t);
        y = 0.6 * Math.sin(t);
        break;
      case 'star':
        {
          const r = 0.6 + 0.4 * Math.cos(5 * t);
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
      case 'cardioid':
        {
          const r = 0.7 * (1 + 0.8 * Math.cos(t));
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
      case 'dumbbell':
        {
          const r = 0.5 + 0.45 * Math.cos(2 * t) + 0.1 * Math.cos(4 * t);
          x = r * Math.cos(t);
          y = r * Math.sin(t) * (0.5 + 0.5 * Math.abs(Math.cos(t)));
        }
        break;
      case 'zigzag':
        {
          const base = 0.7;
          const bump = 0.3 * Math.cos(10 * t) * Math.cos(2 * t);
          const r = base + bump;
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
    }

    points.push({ x: cx + x * scale, y: cy + y * scale });
  }

  return points;
}

function computeCSFStep(points: Point[], dt: number): Point[] {
  const N = points.length;
  const newPoints: Point[] = [];

  for (let i = 0; i < N; i++) {
    const prev = points[(i - 1 + N) % N];
    const curr = points[i];
    const next = points[(i + 1) % N];

    const dx = (prev.x + next.x) / 2 - curr.x;
    const dy = (prev.y + next.y) / 2 - curr.y;

    newPoints.push({
      x: curr.x + dx * dt,
      y: curr.y + dy * dt,
    });
  }

  return newPoints;
}

function computeArea(points: Point[]): number {
  let area = 0;
  const N = points.length;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

function computePerimeter(points: Point[]): number {
  let perimeter = 0;
  const N = points.length;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const dx = points[j].x - points[i].x;
    const dy = points[j].y - points[i].y;
    perimeter += Math.sqrt(dx * dx + dy * dy);
  }
  return perimeter;
}

interface IsoperimetricDemoProps {
  className?: string;
}

export function IsoperimetricDemo({ className = '' }: IsoperimetricDemoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const pointsRef = useRef<Point[]>([]);
  const ratioHistoryRef = useRef<number[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [preset, setPreset] = useState<ShapePreset>('ellipse');
  const [currentRatio, setCurrentRatio] = useState(1);
  const [collapsed, setCollapsed] = useState(false);
  const isPlayingRef = useRef(false);
  const presetRef = useRef<ShapePreset>('ellipse');
  const collapsedRef = useRef(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);
  useEffect(() => {
    collapsedRef.current = collapsed;
  }, [collapsed]);

  const initShape = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const curveH = canvas.height * 0.55;
    const cx = canvas.width / 2;
    const cy = curveH / 2;
    const scale = Math.min(canvas.width, curveH) * 0.28;
    const pts = generateShape(presetRef.current, cx, cy, scale);
    pointsRef.current = pts;
    ratioHistoryRef.current = [];
    setCollapsed(false);

    const area = computeArea(pts);
    const perimeter = computePerimeter(pts);
    const ratio = (perimeter * perimeter) / (4 * Math.PI * area);
    ratioHistoryRef.current.push(ratio);
    setCurrentRatio(ratio);
  }, []);

  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const curveH = h * 0.55;
    const graphTop = curveH + 10;
    const graphH = h - graphTop - 20;
    const graphLeft = 60;
    const graphRight = w - 20;
    const graphW = graphRight - graphLeft;

    // --- Top half: evolving curve ---
    const pts = pointsRef.current;

    if (pts.length >= 3) {
      // Glow
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.25)';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= pts.length; i++) {
        const p = pts[i % pts.length];
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();

      // Main curve
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= pts.length; i++) {
        const p = pts[i % pts.length];
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    if (collapsedRef.current && pts.length > 0) {
      let cx = 0,
        cy = 0;
      for (const p of pts) {
        cx += p.x;
        cy += p.y;
      }
      cx /= pts.length;
      cy /= pts.length;

      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
      gradient.addColorStop(0, 'rgba(251, 146, 60, 0.9)');
      gradient.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, 2 * Math.PI);
      ctx.fill();
    }

    // --- Divider line ---
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, curveH);
    ctx.lineTo(w - 20, curveH);
    ctx.stroke();

    // --- Bottom half: ratio graph ---
    const history = ratioHistoryRef.current;
    if (history.length === 0) return;

    const maxRatio = Math.max(Math.max(...history) * 1.1, 2);
    const minRatio = 0.9;

    // Grid and axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
    ctx.lineWidth = 1;

    // Horizontal gridlines
    const gridValues = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
    for (const val of gridValues) {
      if (val > maxRatio) break;
      const gy = graphTop + graphH - ((val - minRatio) / (maxRatio - minRatio)) * graphH;
      ctx.beginPath();
      ctx.moveTo(graphLeft, gy);
      ctx.lineTo(graphRight, gy);
      ctx.stroke();

      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.fillText(val.toFixed(1), graphLeft - 6, gy + 3);
    }

    // Circle line (ratio = 1) highlighted
    const circleY = graphTop + graphH - ((1 - minRatio) / (maxRatio - minRatio)) * graphH;
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(graphLeft, circleY);
    ctx.lineTo(graphRight, circleY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#22c55e';
    ctx.fillText('circle = 1', graphRight - 60, circleY - 6);

    // Axes labels
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
    ctx.fillText('Time', graphLeft + graphW / 2, h - 4);

    ctx.save();
    ctx.translate(14, graphTop + graphH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('L\u00B2/(4\u03C0A)', 0, 0);
    ctx.restore();

    // Plot ratio history
    if (history.length > 1) {
      const step = graphW / Math.max(history.length - 1, 1);

      // Fill under curve
      ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
      ctx.beginPath();
      ctx.moveTo(graphLeft, circleY);
      for (let i = 0; i < history.length; i++) {
        const px = graphLeft + i * step;
        const py =
          graphTop + graphH - ((history[i] - minRatio) / (maxRatio - minRatio)) * graphH;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(graphLeft + (history.length - 1) * step, circleY);
      ctx.closePath();
      ctx.fill();

      // Line
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < history.length; i++) {
        const px = graphLeft + i * step;
        const py =
          graphTop + graphH - ((history[i] - minRatio) / (maxRatio - minRatio)) * graphH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Current value dot
      const lastIdx = history.length - 1;
      const lastX = graphLeft + lastIdx * step;
      const lastY =
        graphTop +
        graphH -
        ((history[lastIdx] - minRatio) / (maxRatio - minRatio)) * graphH;

      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(lastX, lastY, 4, 0, 2 * Math.PI);
      ctx.fill();

      // Current value label
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fb923c';
      ctx.fillText(history[lastIdx].toFixed(4), lastX + 8, lastY - 8);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const container = canvas.parentElement;
    if (!container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = 560;
      initShape();
    };

    resize();
    window.addEventListener('resize', resize);

    let frameCount = 0;

    const animate = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (isPlayingRef.current && !collapsedRef.current) {
        const dt = 0.4;
        const steps = 3;

        for (let s = 0; s < steps; s++) {
          pointsRef.current = computeCSFStep(pointsRef.current, dt);
        }

        frameCount++;

        // Record ratio every few frames
        if (frameCount % 3 === 0) {
          const area = computeArea(pointsRef.current);
          const perimeter = computePerimeter(pointsRef.current);

          if (area > 1) {
            const ratio = (perimeter * perimeter) / (4 * Math.PI * area);
            ratioHistoryRef.current.push(ratio);
            setCurrentRatio(ratio);

            // Keep history manageable
            if (ratioHistoryRef.current.length > 500) {
              ratioHistoryRef.current = ratioHistoryRef.current.slice(-400);
            }
          }

          if (area < 50) {
            setCollapsed(true);
            setIsPlaying(false);
            setTimeout(() => {
              initShape();
            }, 2500);
          }
        }
      }

      draw(ctx, canvas.width, canvas.height);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [initShape, draw]);

  useEffect(() => {
    initShape();
  }, [preset, initShape]);

  const handleReset = () => {
    setIsPlaying(false);
    initShape();
  };

  return (
    <div
      className={`bg-card rounded-lg border border-border p-4 ${className}`}
    >
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end mb-4">
        <div className="flex-1 min-w-[160px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Initial Shape
          </label>
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as ShapePreset)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
          >
            {SHAPE_PRESETS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label} (starts at {p.startRatio})
              </option>
            ))}
          </select>
        </div>

        <div className="text-center px-3">
          <div className="text-xs text-muted-foreground">Current Ratio</div>
          <div className="text-xl font-mono font-bold text-module">
            {currentRatio.toFixed(4)}
          </div>
        </div>

        <ToggleButton
          pressed={isPlaying}
          onPressedChange={() => setIsPlaying(!isPlaying)}
          size="default"
        >
          {isPlaying ? 'Pause' : 'Play'}
        </ToggleButton>

        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
      </div>

      {/* Canvas: top = curve, bottom = graph */}
      <div className="w-full rounded-lg overflow-hidden border border-border">
        <canvas ref={canvasRef} className="w-full block" />
      </div>

      <p className="mt-3 text-xs text-center text-muted-foreground">
        Top: evolving curve under CSF. Bottom: isoperimetric ratio L&sup2;/(4&pi;A),
        which tends to 1 as the curve becomes round.
      </p>
    </div>
  );
}
