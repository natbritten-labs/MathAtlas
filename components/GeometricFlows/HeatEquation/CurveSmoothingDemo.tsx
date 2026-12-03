'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type PresetName = 'square' | 'star' | 'blob' | 'figure-eight';

interface Point {
  x: number;
  y: number;
}

function generatePreset(name: PresetName, cx: number, cy: number, radius: number): Point[] {
  const points: Point[] = [];
  const n = 120;

  switch (name) {
    case 'square': {
      const sides = 4;
      const ptsPerSide = n / sides;
      const corners: Point[] = [
        { x: cx - radius, y: cy - radius },
        { x: cx + radius, y: cy - radius },
        { x: cx + radius, y: cy + radius },
        { x: cx - radius, y: cy + radius },
      ];
      for (let s = 0; s < sides; s++) {
        const c1 = corners[s];
        const c2 = corners[(s + 1) % sides];
        for (let i = 0; i < ptsPerSide; i++) {
          const t = i / ptsPerSide;
          points.push({
            x: c1.x + (c2.x - c1.x) * t,
            y: c1.y + (c2.y - c1.y) * t,
          });
        }
      }
      return points;
    }
    case 'star': {
      for (let i = 0; i < n; i++) {
        const angle = (2 * Math.PI * i) / n;
        const spikes = 5;
        const r = radius * (0.5 + 0.5 * Math.abs(Math.cos((spikes * angle) / 2)));
        points.push({
          x: cx + r * Math.cos(angle),
          y: cy + r * Math.sin(angle),
        });
      }
      return points;
    }
    case 'blob': {
      // Random bumpy blob
      const harmonics = 8;
      const amps: number[] = [];
      const phases: number[] = [];
      for (let h = 0; h < harmonics; h++) {
        amps.push((Math.random() - 0.5) * 0.3 / (h + 1));
        phases.push(Math.random() * 2 * Math.PI);
      }
      for (let i = 0; i < n; i++) {
        const angle = (2 * Math.PI * i) / n;
        let r = radius * 0.7;
        for (let h = 0; h < harmonics; h++) {
          r += radius * amps[h] * Math.cos((h + 2) * angle + phases[h]);
        }
        points.push({
          x: cx + r * Math.cos(angle),
          y: cy + r * Math.sin(angle),
        });
      }
      return points;
    }
    case 'figure-eight': {
      for (let i = 0; i < n; i++) {
        const t = (2 * Math.PI * i) / n;
        const scale = radius * 0.8;
        points.push({
          x: cx + scale * Math.sin(t),
          y: cy + scale * Math.sin(t) * Math.cos(t),
        });
      }
      return points;
    }
  }
}

function computeCurvature(points: Point[], i: number): number {
  const n = points.length;
  const prev = points[(i - 1 + n) % n];
  const curr = points[i];
  const next = points[(i + 1) % n];

  const dx1 = curr.x - prev.x;
  const dy1 = curr.y - prev.y;
  const dx2 = next.x - curr.x;
  const dy2 = next.y - curr.y;

  const cross = dx1 * dy2 - dy1 * dx2;
  const l1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
  const l2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
  const lAvg = (l1 + l2) / 2;

  if (lAvg < 1e-10) return 0;
  return cross / (lAvg * lAvg);
}

function curvatureColor(k: number): string {
  const absK = Math.min(Math.abs(k) * 8, 1);
  // High curvature = bright orange/yellow, low = dim blue
  const r = Math.round(30 + absK * 225);
  const g = Math.round(40 + absK * 175);
  const b = Math.round(120 + (1 - absK) * 100);
  return `rgb(${r},${g},${b})`;
}

export function CurveSmoothingDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const pointsRef = useRef<Point[]>([]);
  const originalRef = useRef<Point[]>([]);
  const canvasSizeRef = useRef({ width: 700, height: 500 });
  const stepCountRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(3);
  const [preset, setPreset] = useState<PresetName>('star');
  const [showCurvature, setShowCurvature] = useState(true);
  const [, setTick] = useState(0);

  const initCurve = useCallback(
    (shape: PresetName) => {
      const { width, height } = canvasSizeRef.current;
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.3;
      const pts = generatePreset(shape, cx, cy, radius);
      pointsRef.current = pts;
      originalRef.current = pts.map((p) => ({ ...p }));
      stepCountRef.current = 0;
      setIsPlaying(false);
      setTick((t) => t + 1);
    },
    []
  );

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.floor(rect.width);
        const h = 500;
        canvasSizeRef.current = { width: w, height: h };
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = w;
          canvas.height = h;
        }
        initCurve(preset);
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [preset, initCurve]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;
      const points = pointsRef.current;
      const original = originalRef.current;
      const n = points.length;

      // Smoothing step: move each vertex toward its neighbors' average
      if (isPlaying && n > 2) {
        const stepsPerFrame = speed;
        for (let s = 0; s < stepsPerFrame; s++) {
          const newPoints: Point[] = new Array(n);
          const alpha = 0.3; // smoothing strength
          for (let i = 0; i < n; i++) {
            const prev = points[(i - 1 + n) % n];
            const curr = points[i];
            const next = points[(i + 1) % n];
            newPoints[i] = {
              x: curr.x + alpha * ((prev.x + next.x) / 2 - curr.x),
              y: curr.y + alpha * ((prev.y + next.y) / 2 - curr.y),
            };
          }
          pointsRef.current = newPoints;
          stepCountRef.current++;
        }
      }

      // Clear
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      // Draw original curve (ghost)
      if (original.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(107, 114, 128, 0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.moveTo(original[0].x, original[0].y);
        for (let i = 1; i < original.length; i++) {
          ctx.lineTo(original[i].x, original[i].y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw smoothed curve
      const pts = pointsRef.current;
      if (pts.length > 2) {
        if (showCurvature) {
          // Draw segments colored by curvature
          for (let i = 0; i < n; i++) {
            const k = computeCurvature(pts, i);
            const nextIdx = (i + 1) % n;
            ctx.beginPath();
            ctx.strokeStyle = curvatureColor(k);
            ctx.lineWidth = 3;
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[nextIdx].x, pts[nextIdx].y);
            ctx.stroke();
          }

          // Vertex dots at high-curvature points
          for (let i = 0; i < n; i++) {
            const k = Math.abs(computeCurvature(pts, i));
            if (k > 0.02) {
              const dotSize = Math.min(4, 1.5 + k * 20);
              ctx.beginPath();
              ctx.fillStyle = curvatureColor(computeCurvature(pts, i));
              ctx.arc(pts[i].x, pts[i].y, dotSize, 0, 2 * Math.PI);
              ctx.fill();
            }
          }
        } else {
          // Solid orange curve
          ctx.beginPath();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 3;
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < n; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }

      // Info overlay
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Steps: ${stepCountRef.current}`, 12, 20);

      // Compute perimeter
      let perimeter = 0;
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const dx = pts[next].x - pts[i].x;
        const dy = pts[next].y - pts[i].y;
        perimeter += Math.sqrt(dx * dx + dy * dy);
      }
      ctx.fillText(`Perimeter: ${perimeter.toFixed(1)} px`, 12, 38);

      // Curvature legend
      if (showCurvature) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#9ca3af';
        ctx.fillText('Curvature:', width - 120, 20);
        // Draw gradient bar
        for (let i = 0; i < 100; i++) {
          ctx.fillStyle = curvatureColor(i / 100 / 8);
          ctx.fillRect(width - 110 + i, 8, 1, 12);
        }
        ctx.fillStyle = '#6b7280';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('low', width - 110, 32);
        ctx.textAlign = 'right';
        ctx.fillText('high', width - 10, 32);
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [isPlaying, speed, showCurvature]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          width={700}
          height={500}
          className="w-full rounded"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        <ActionButton primary size="default" onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>

        <ActionButton onClick={() => initCurve(preset)} size="default">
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
            value={preset}
            onChange={(e) => {
              const v = e.target.value as PresetName;
              setPreset(v);
              initCurve(v);
            }}
            className="px-2 py-1 rounded-md bg-secondary text-foreground text-sm border border-border"
          >
            <option value="square">Square</option>
            <option value="star">Star</option>
            <option value="blob">Random Blob</option>
            <option value="figure-eight">Figure-Eight</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={showCurvature}
            onChange={(e) => setShowCurvature(e.target.checked)}
            className="accent-primary"
          />
          Color by curvature
        </label>
      </div>
    </div>
  );
}
