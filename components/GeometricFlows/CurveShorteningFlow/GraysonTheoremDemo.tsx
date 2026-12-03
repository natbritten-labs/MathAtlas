'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Point {
  x: number;
  y: number;
}

type ShapePreset = 'star-deep' | 'zigzag' | 'spiral-arm' | 'dumbbell' | 'trefoil';

const SHAPE_PRESETS: { key: ShapePreset; label: string; description: string }[] = [
  { key: 'star-deep', label: 'Deep Star', description: 'Star with narrow indentations' },
  { key: 'zigzag', label: 'Zigzag Loop', description: 'Highly jagged closed curve' },
  { key: 'spiral-arm', label: 'Spiral Arms', description: 'Curve with spiral protrusions' },
  { key: 'dumbbell', label: 'Dumbbell', description: 'Two lobes connected by narrow neck' },
  { key: 'trefoil', label: 'Trefoil', description: 'Three-lobed clover shape' },
];

function generateShape(preset: ShapePreset, cx: number, cy: number, scale: number): Point[] {
  const N = 300;
  const points: Point[] = [];

  for (let i = 0; i < N; i++) {
    const t = (2 * Math.PI * i) / N;
    let x = 0,
      y = 0;

    switch (preset) {
      case 'star-deep':
        {
          const r = 0.5 + 0.5 * Math.cos(6 * t);
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
      case 'zigzag':
        {
          const base = 0.8;
          const bump = 0.3 * Math.cos(12 * t) * Math.cos(3 * t);
          const r = base + bump;
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
      case 'spiral-arm':
        {
          const r = 0.7 + 0.35 * Math.cos(4 * t) + 0.15 * Math.cos(8 * t + 0.5);
          x = r * Math.cos(t);
          y = r * Math.sin(t);
        }
        break;
      case 'dumbbell':
        {
          // Two large circles connected by a narrow waist
          const r = 0.5 + 0.45 * Math.cos(2 * t) + 0.1 * Math.cos(4 * t);
          x = r * Math.cos(t);
          y = r * Math.sin(t) * (0.5 + 0.5 * Math.abs(Math.cos(t)));
        }
        break;
      case 'trefoil':
        {
          const r = 0.5 + 0.45 * Math.cos(3 * t);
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

function isConvex(points: Point[]): boolean {
  const N = points.length;
  let sign = 0;

  for (let i = 0; i < N; i++) {
    const prev = points[(i - 1 + N) % N];
    const curr = points[i];
    const next = points[(i + 1) % N];

    const cross = (curr.x - prev.x) * (next.y - curr.y) - (curr.y - prev.y) * (next.x - curr.x);

    if (Math.abs(cross) < 1e-6) continue;

    if (sign === 0) {
      sign = cross > 0 ? 1 : -1;
    } else if ((cross > 0 ? 1 : -1) !== sign) {
      return false;
    }
  }

  return true;
}

interface GraysonTheoremDemoProps {
  className?: string;
}

export function GraysonTheoremDemo({ className = '' }: GraysonTheoremDemoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const pointsRef = useRef<Point[]>([]);
  const initialPointsRef = useRef<Point[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [preset, setPreset] = useState<ShapePreset>('star-deep');
  const [convexStatus, setConvexStatus] = useState<'non-convex' | 'just-convex' | 'convex'>(
    'non-convex'
  );
  const [showOverlay, setShowOverlay] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const isPlayingRef = useRef(false);
  const presetRef = useRef<ShapePreset>('star-deep');
  const convexStatusRef = useRef<'non-convex' | 'just-convex' | 'convex'>('non-convex');
  const justBecameConvexRef = useRef(0);
  const showOverlayRef = useRef(false);
  const collapsedRef = useRef(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);
  useEffect(() => {
    showOverlayRef.current = showOverlay;
  }, [showOverlay]);
  useEffect(() => {
    collapsedRef.current = collapsed;
  }, [collapsed]);

  const initShape = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const scale = Math.min(canvas.width, canvas.height) * 0.3;
    const pts = generateShape(presetRef.current, cx, cy, scale);
    pointsRef.current = pts;
    initialPointsRef.current = pts.map((p) => ({ ...p }));
    setConvexStatus('non-convex');
    convexStatusRef.current = 'non-convex';
    justBecameConvexRef.current = 0;
    setCollapsed(false);
  }, []);

  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const pts = pointsRef.current;
    const initPts = initialPointsRef.current;

    // Draw initial shape as overlay if enabled
    if (showOverlayRef.current && initPts.length > 2) {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i <= initPts.length; i++) {
        const p = initPts[i % initPts.length];
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (pts.length < 3) return;

    // Flash effect when just became convex
    const flashAlpha = justBecameConvexRef.current;
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(251, 191, 36, ${flashAlpha * 0.15})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Draw current curve
    const isConvexNow = convexStatusRef.current !== 'non-convex';
    const lineColor = isConvexNow ? '#f59e0b' : '#fb923c';
    const glowColor = isConvexNow ? 'rgba(245, 158, 11, 0.4)' : 'rgba(251, 146, 60, 0.2)';

    // Glow
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 8;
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
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= pts.length; i++) {
      const p = pts[i % pts.length];
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.stroke();

    // Collapsed state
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
      gradient.addColorStop(0, 'rgba(245, 158, 11, 0.9)');
      gradient.addColorStop(0.5, 'rgba(245, 158, 11, 0.3)');
      gradient.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, 2 * Math.PI);
      ctx.fill();

      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f59e0b';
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
      canvas.width = rect.width;
      canvas.height = 420;
      initShape();
    };

    resize();
    window.addEventListener('resize', resize);

    const animate = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (isPlayingRef.current && !collapsedRef.current) {
        const dt = 0.35;
        const steps = 5;

        for (let s = 0; s < steps; s++) {
          pointsRef.current = computeCSFStep(pointsRef.current, dt);
        }

        // Fade flash
        if (justBecameConvexRef.current > 0) {
          justBecameConvexRef.current -= 0.02;
          if (justBecameConvexRef.current < 0) justBecameConvexRef.current = 0;
        }

        // Check convexity
        if (convexStatusRef.current === 'non-convex') {
          if (isConvex(pointsRef.current)) {
            convexStatusRef.current = 'just-convex';
            justBecameConvexRef.current = 1;
            setConvexStatus('just-convex');
            // After flash, set to convex
            setTimeout(() => {
              convexStatusRef.current = 'convex';
              setConvexStatus('convex');
            }, 1500);
          }
        }

        // Check collapse
        const area = computeArea(pointsRef.current);
        if (area < 50) {
          setCollapsed(true);
          setIsPlaying(false);
          setTimeout(() => {
            initShape();
          }, 2500);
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
            Non-Convex Shape
          </label>
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as ShapePreset)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
          >
            {SHAPE_PRESETS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label} — {p.description}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={showOverlay}
            onChange={(e) => setShowOverlay(e.target.checked)}
            className="rounded accent-primary"
          />
          Show initial shape
        </label>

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

      {/* Status indicator */}
      <div className="mt-4 flex items-center justify-center gap-3">
        <div
          className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-500 ${
            convexStatus === 'non-convex'
              ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-700'
              : convexStatus === 'just-convex'
                ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700 animate-pulse'
                : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-300 dark:border-green-700'
          }`}
        >
          {convexStatus === 'non-convex'
            ? 'Non-convex'
            : convexStatus === 'just-convex'
              ? 'Became convex!'
              : 'Convex — shrinking to round point'}
        </div>
        {collapsed && (
          <div className="px-4 py-2 rounded-full text-sm font-semibold bg-primary/10 text-module border border-primary/30">
            Collapsed to a point
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-center text-muted-foreground">
        Grayson&apos;s Theorem: every simple closed curve becomes convex under CSF, then shrinks to
        a round point.
      </p>
    </div>
  );
}
