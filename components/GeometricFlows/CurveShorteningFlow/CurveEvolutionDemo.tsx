'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Point {
  x: number;
  y: number;
}

type CurvePreset = 'circle' | 'ellipse' | 'cardioid' | 'star' | 'random-convex' | 'figure-eight';

const CURVE_PRESETS: { key: CurvePreset; label: string }[] = [
  { key: 'circle', label: 'Circle' },
  { key: 'ellipse', label: 'Ellipse' },
  { key: 'cardioid', label: 'Cardioid' },
  { key: 'star', label: 'Star (5-pointed)' },
  { key: 'random-convex', label: 'Random Convex' },
  { key: 'figure-eight', label: 'Figure Eight' },
];

function generateCurve(preset: CurvePreset, cx: number, cy: number, scale: number): Point[] {
  const N = 200;
  const points: Point[] = [];

  for (let i = 0; i < N; i++) {
    const t = (2 * Math.PI * i) / N;
    let x = 0,
      y = 0;

    switch (preset) {
      case 'circle':
        x = Math.cos(t);
        y = Math.sin(t);
        break;
      case 'ellipse':
        x = 1.8 * Math.cos(t);
        y = 0.6 * Math.sin(t);
        break;
      case 'cardioid':
        {
          const r = 0.8 * (1 + 0.8 * Math.cos(t));
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
      case 'star':
        {
          const r = 0.7 + 0.4 * Math.cos(5 * t);
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
      case 'random-convex':
        {
          // Generate a random convex shape using harmonics with a fixed seed
          const r =
            0.8 +
            0.2 * Math.cos(2 * t + 1.3) +
            0.15 * Math.cos(3 * t + 0.7) +
            0.1 * Math.cos(5 * t + 2.1);
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
      case 'figure-eight':
        {
          // Lemniscate-like but as a simple closed curve with two lobes
          const r = 0.9 * Math.sqrt(Math.abs(Math.cos(2 * t)) + 0.3);
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
    }

    points.push({ x: cx + x * scale, y: cy + y * scale });
  }

  return points;
}

function computeDiscreteCSF(points: Point[], dt: number): Point[] {
  const N = points.length;
  const newPoints: Point[] = [];

  for (let i = 0; i < N; i++) {
    const prev = points[(i - 1 + N) % N];
    const curr = points[i];
    const next = points[(i + 1) % N];

    // Discrete Laplacian: approximation of kappa * N
    const dx = (prev.x + next.x) / 2 - curr.x;
    const dy = (prev.y + next.y) / 2 - curr.y;

    newPoints.push({
      x: curr.x + dx * dt,
      y: curr.y + dy * dt,
    });
  }

  return newPoints;
}

function computeDiscreteCurvature(points: Point[], i: number): number {
  const N = points.length;
  const prev = points[(i - 1 + N) % N];
  const curr = points[i];
  const next = points[(i + 1) % N];

  const v1x = curr.x - prev.x;
  const v1y = curr.y - prev.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;

  const cross = v1x * v2y - v1y * v2x;
  const l1 = Math.sqrt(v1x * v1x + v1y * v1y);
  const l2 = Math.sqrt(v2x * v2x + v2y * v2y);

  if (l1 < 1e-10 || l2 < 1e-10) return 0;

  return (2 * cross) / (l1 * l2 * (l1 + l2));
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

function curvatureToColor(kappa: number): string {
  // Map curvature to a blue->orange->red gradient
  const absK = Math.abs(kappa);
  const t = Math.min(absK / 0.05, 1);

  // Blue (low) -> orange (mid) -> red (high)
  if (t < 0.5) {
    const s = t * 2;
    const r = Math.round(59 + s * (249 - 59));
    const g = Math.round(130 + s * (115 - 130));
    const b = Math.round(246 + s * (22 - 246));
    return `rgb(${r},${g},${b})`;
  } else {
    const s = (t - 0.5) * 2;
    const r = Math.round(249 + s * (239 - 249));
    const g = Math.round(115 + s * (68 - 115));
    const b = Math.round(22 + s * (68 - 22));
    return `rgb(${r},${g},${b})`;
  }
}

interface CurveEvolutionDemoProps {
  className?: string;
}

export function CurveEvolutionDemo({ className = '' }: CurveEvolutionDemoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const pointsRef = useRef<Point[]>([]);
  const ghostsRef = useRef<Point[][]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [preset, setPreset] = useState<CurvePreset>('ellipse');
  const [speed, setSpeed] = useState(5);
  const [stats, setStats] = useState({ area: 0, perimeter: 0, ratio: 1 });
  const [collapsed, setCollapsed] = useState(false);
  const isPlayingRef = useRef(false);
  const speedRef = useRef(5);
  const presetRef = useRef<CurvePreset>('ellipse');
  const collapsedRef = useRef(false);
  const frameCountRef = useRef(0);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);
  useEffect(() => {
    collapsedRef.current = collapsed;
  }, [collapsed]);

  const initCurve = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const scale = Math.min(canvas.width, canvas.height) * 0.3;
    pointsRef.current = generateCurve(presetRef.current, cx, cy, scale);
    ghostsRef.current = [];
    frameCountRef.current = 0;
    setCollapsed(false);

    const area = computeArea(pointsRef.current);
    const perimeter = computePerimeter(pointsRef.current);
    setStats({
      area,
      perimeter,
      ratio: (perimeter * perimeter) / (4 * Math.PI * area),
    });
  }, []);

  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Draw ghosts (previous curve positions)
    const ghosts = ghostsRef.current;
    for (let g = 0; g < ghosts.length; g++) {
      const ghost = ghosts[g];
      const alpha = 0.03 + 0.07 * (g / Math.max(ghosts.length, 1));
      ctx.strokeStyle = `rgba(251, 146, 60, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= ghost.length; i++) {
        const p = ghost[i % ghost.length];
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Draw current curve colored by curvature
    const pts = pointsRef.current;
    if (pts.length < 3) return;

    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      const kappa = computeDiscreteCurvature(pts, i);
      ctx.strokeStyle = curvatureToColor(kappa);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[j].x, pts[j].y);
      ctx.stroke();
    }

    // Draw glow at centroid if collapsed
    if (collapsedRef.current) {
      let cx = 0,
        cy = 0;
      for (const p of pts) {
        cx += p.x;
        cy += p.y;
      }
      cx /= pts.length;
      cy /= pts.length;

      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40);
      gradient.addColorStop(0, 'rgba(251, 146, 60, 0.9)');
      gradient.addColorStop(0.5, 'rgba(251, 146, 60, 0.3)');
      gradient.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, 2 * Math.PI);
      ctx.fill();

      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fb923c';
      ctx.fillText('Round point!', cx, cy - 50);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const container = canvas.parentElement;
    if (!container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = rect.width * dpr;
      canvas.height = 420 * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = '420px';
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(dpr, dpr);
      // Re-scale is handled by using CSS-pixel coordinates
      // We need to re-initialize for the new canvas size
      canvas.width = rect.width;
      canvas.height = 420;
      initCurve();
    };

    resize();
    window.addEventListener('resize', resize);

    const animate = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (isPlayingRef.current && !collapsedRef.current) {
        const dt = speedRef.current * 0.4;
        const stepsPerFrame = 3;

        for (let s = 0; s < stepsPerFrame; s++) {
          pointsRef.current = computeDiscreteCSF(pointsRef.current, dt);
        }

        // Save ghost every N frames
        frameCountRef.current++;
        if (frameCountRef.current % 15 === 0) {
          ghostsRef.current.push([...pointsRef.current.map((p) => ({ ...p }))]);
          if (ghostsRef.current.length > 30) {
            ghostsRef.current.shift();
          }
        }

        const area = computeArea(pointsRef.current);
        const perimeter = computePerimeter(pointsRef.current);
        const ratio = area > 0.01 ? (perimeter * perimeter) / (4 * Math.PI * area) : 1;

        setStats({ area, perimeter, ratio });

        // Check for collapse
        if (area < 50) {
          setCollapsed(true);
          setIsPlaying(false);
          // Auto-reset after 2 seconds
          setTimeout(() => {
            initCurve();
          }, 2000);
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
  }, [initCurve, draw]);

  // Reset when preset changes
  useEffect(() => {
    initCurve();
  }, [preset, initCurve]);

  const handleReset = () => {
    setIsPlaying(false);
    initCurve();
  };

  return (
    <div
      className={`bg-card rounded-lg border border-border p-4 ${className}`}
    >
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end mb-4">
        <div className="flex-1 min-w-[160px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Initial Curve
          </label>
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as CurvePreset)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
          >
            {CURVE_PRESETS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[140px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Speed: {speed}x
          </label>
          <RangeInput
            min={1}
            max={15}
            step={1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-full"
          />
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

      {/* Canvas */}
      <div className="w-full rounded-lg overflow-hidden border border-border">
        <canvas ref={canvasRef} className="w-full block" />
      </div>

      {/* Stats panel */}
      <div className="mt-4 grid grid-cols-3 gap-4">
        <div className="bg-muted/50 rounded-md p-3 text-center">
          <div className="text-xs text-muted-foreground mb-1">Area</div>
          <div className="text-lg font-mono font-semibold text-module">
            {stats.area.toFixed(1)}
          </div>
        </div>
        <div className="bg-muted/50 rounded-md p-3 text-center">
          <div className="text-xs text-muted-foreground mb-1">Perimeter</div>
          <div className="text-lg font-mono font-semibold text-amber-600 dark:text-amber-400">
            {stats.perimeter.toFixed(1)}
          </div>
        </div>
        <div className="bg-muted/50 rounded-md p-3 text-center">
          <div className="text-xs text-muted-foreground mb-1">
            L&sup2;/(4&pi;A)
          </div>
          <div className="text-lg font-mono font-semibold text-red-600 dark:text-red-400">
            {stats.ratio.toFixed(4)}
          </div>
          <div className="text-[10px] text-muted-foreground">circle = 1.0000</div>
        </div>
      </div>

      {/* Curvature legend */}
      <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <span>Low &kappa;</span>
        <div
          className="w-24 h-3 rounded-full"
          style={{
            background: 'linear-gradient(to right, rgb(59,130,246), rgb(249,115,22), rgb(239,68,68))',
          }}
        />
        <span>High &kappa;</span>
      </div>
    </div>
  );
}
