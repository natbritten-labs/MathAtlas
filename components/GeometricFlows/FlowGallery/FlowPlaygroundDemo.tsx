'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type FlowType = 'csf' | 'area-preserving' | 'willmore';
type Mode = 'drawing' | 'running' | 'paused';

interface Point {
  x: number;
  y: number;
}

const MIN_POINTS = 8;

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

function computePerimeter(pts: Point[]): number {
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

function computeArea(pts: Point[]): number {
  let area = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const next = pts[(i + 1) % n];
    area += pts[i].x * next.y - next.x * pts[i].y;
  }
  return Math.abs(area) / 2;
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

function evolveWillmore(pts: Point[], dt: number): Point[] {
  const n = pts.length;
  const kappas = computeCurvature(pts);
  const normals = computeNormals(pts);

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

/** Chaikin subdivision for smoothing user-drawn curves */
function chaikinSmooth(pts: Point[], iterations: number): Point[] {
  let result = [...pts];
  for (let iter = 0; iter < iterations; iter++) {
    const n = result.length;
    const smoothed: Point[] = [];
    for (let i = 0; i < n; i++) {
      const curr = result[i];
      const next = result[(i + 1) % n];
      smoothed.push({
        x: 0.75 * curr.x + 0.25 * next.x,
        y: 0.75 * curr.y + 0.25 * next.y,
      });
      smoothed.push({
        x: 0.25 * curr.x + 0.75 * next.x,
        y: 0.25 * curr.y + 0.75 * next.y,
      });
    }
    result = smoothed;
  }
  return result;
}

/** Resample curve to have a target number of evenly spaced points */
function resampleCurve(pts: Point[], targetCount: number): Point[] {
  if (pts.length < 2) return pts;
  const n = pts.length;

  // Compute cumulative arc length
  const cumLen: number[] = [0];
  for (let i = 1; i <= n; i++) {
    const prev = pts[(i - 1) % n];
    const curr = pts[i % n];
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    cumLen.push(cumLen[i - 1] + Math.sqrt(dx * dx + dy * dy));
  }
  const totalLen = cumLen[n];
  if (totalLen < 1e-6) return pts;

  const result: Point[] = [];
  for (let j = 0; j < targetCount; j++) {
    const targetArc = (j / targetCount) * totalLen;
    // Find segment
    let seg = 0;
    for (let i = 1; i <= n; i++) {
      if (cumLen[i] >= targetArc) { seg = i - 1; break; }
    }
    const segLen = cumLen[seg + 1] - cumLen[seg];
    const t = segLen > 1e-10 ? (targetArc - cumLen[seg]) / segLen : 0;
    const p1 = pts[seg % n];
    const p2 = pts[(seg + 1) % n];
    result.push({
      x: p1.x + t * (p2.x - p1.x),
      y: p1.y + t * (p2.y - p1.y),
    });
  }
  return result;
}

const FLOW_EVOLVERS = {
  csf: evolveCSF,
  'area-preserving': evolveAreaPreserving,
  willmore: evolveWillmore,
};

const FLOW_DT = {
  csf: 0.2,
  'area-preserving': 0.2,
  willmore: 0.06,
};

const FLOW_NAMES: Record<FlowType, string> = {
  csf: 'Curve Shortening Flow',
  'area-preserving': 'Area-Preserving CSF',
  willmore: 'Willmore Flow',
};

export function FlowPlaygroundDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const canvasSizeRef = useRef({ width: 800, height: 550 });

  const drawnPointsRef = useRef<Point[]>([]);
  const evolvedCurveRef = useRef<Point[]>([]);
  const stepCountRef = useRef(0);

  const [mode, setMode] = useState<Mode>('drawing');
  const [flow, setFlow] = useState<FlowType>('csf');
  const [speed, setSpeed] = useState(5);
  const [stats, setStats] = useState({ perimeter: 0, area: 0, maxK: 0, minK: 0, isoRatio: 0 });
  const [pointCount, setPointCount] = useState(0);
  const [, setTick] = useState(0);

  const updateStats = useCallback((pts: Point[]) => {
    if (pts.length < 3) return;
    const perimeter = computePerimeter(pts);
    const area = computeArea(pts);
    const kappas = computeCurvature(pts);
    const maxK = Math.max(...kappas);
    const minK = Math.min(...kappas);
    const isoRatio = perimeter > 0 ? (perimeter * perimeter) / (4 * Math.PI * area) : 0;
    setStats({ perimeter, area, maxK, minK, isoRatio });
  }, []);

  const clearDrawing = useCallback(() => {
    drawnPointsRef.current = [];
    evolvedCurveRef.current = [];
    stepCountRef.current = 0;
    setMode('drawing');
    setPointCount(0);
    setStats({ perimeter: 0, area: 0, maxK: 0, minK: 0, isoRatio: 0 });
    setTick(t => t + 1);
  }, []);

  const undoLastPoint = useCallback(() => {
    if (mode !== 'drawing') return;
    drawnPointsRef.current.pop();
    setPointCount(drawnPointsRef.current.length);
    setTick(t => t + 1);
  }, [mode]);

  const closeCurve = useCallback(() => {
    if (drawnPointsRef.current.length < MIN_POINTS) return;
    // Smooth and resample
    const smoothed = chaikinSmooth(drawnPointsRef.current, 3);
    const resampled = resampleCurve(smoothed, 128);
    evolvedCurveRef.current = resampled;
    stepCountRef.current = 0;
    updateStats(resampled);
    setMode('paused');
    setTick(t => t + 1);
  }, [updateStats]);

  const startFlow = useCallback(() => {
    if (evolvedCurveRef.current.length < 3) return;
    setMode('running');
  }, []);

  const pauseFlow = useCallback(() => {
    setMode('paused');
  }, []);

  const stepFlow = useCallback(() => {
    if (evolvedCurveRef.current.length < 3) return;
    const evolver = FLOW_EVOLVERS[flow];
    const dt = FLOW_DT[flow];
    evolvedCurveRef.current = evolver(evolvedCurveRef.current, dt);
    stepCountRef.current++;
    updateStats(evolvedCurveRef.current);
    setTick(t => t + 1);
  }, [flow, updateStats]);

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.floor(rect.width);
        const h = Math.floor(Math.min(w * 0.7, 550));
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

  // Keyboard handler
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && mode === 'drawing') {
        closeCurve();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, closeCurve]);

  // Canvas click handler
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== 'drawing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const pts = drawnPointsRef.current;

    // Check if closing the curve (clicking near first point)
    if (pts.length >= MIN_POINTS) {
      const dx = x - pts[0].x;
      const dy = y - pts[0].y;
      if (Math.sqrt(dx * dx + dy * dy) < 20) {
        closeCurve();
        return;
      }
    }

    pts.push({ x, y });
    setPointCount(pts.length);
    setTick(t => t + 1);
  }, [mode, closeCurve]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;

      // Evolve if running
      if (mode === 'running' && evolvedCurveRef.current.length > 3) {
        const stepsPerFrame = Math.ceil(speed * 0.5);
        const evolver = FLOW_EVOLVERS[flow];
        const dt = FLOW_DT[flow];
        for (let s = 0; s < stepsPerFrame; s++) {
          evolvedCurveRef.current = evolver(evolvedCurveRef.current, dt);
          stepCountRef.current++;
        }
        updateStats(evolvedCurveRef.current);
      }

      // Clear
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      if (mode === 'drawing') {
        // Draw instructions
        ctx.fillStyle = '#9ca3af';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        if (drawnPointsRef.current.length === 0) {
          ctx.fillText('Click to place points for your curve (minimum 8 points)', width / 2, height / 2 - 10);
          ctx.fillText('Close by clicking near the first point, or press Enter', width / 2, height / 2 + 14);
        } else if (drawnPointsRef.current.length < MIN_POINTS) {
          ctx.fillText(`${MIN_POINTS - drawnPointsRef.current.length} more points needed (minimum ${MIN_POINTS})`, width / 2, 24);
        } else {
          ctx.fillText('Click near the first point to close, or press Enter', width / 2, 24);
        }

        // Draw placed points and lines
        const pts = drawnPointsRef.current;
        if (pts.length > 0) {
          // Lines
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Points
          for (let i = 0; i < pts.length; i++) {
            ctx.beginPath();
            ctx.arc(pts[i].x, pts[i].y, i === 0 ? 6 : 4, 0, Math.PI * 2);
            ctx.fillStyle = i === 0 ? '#22c55e' : '#f97316';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          // First point highlight
          if (pts.length >= MIN_POINTS) {
            ctx.beginPath();
            ctx.arc(pts[0].x, pts[0].y, 18, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      } else {
        // Draw evolved curve
        const pts = evolvedCurveRef.current;
        if (pts.length > 2) {
          const kappas = computeCurvature(pts);
          const maxAbsK = Math.max(...kappas.map(Math.abs), 0.01);

          // Draw curve with curvature coloring
          for (let i = 0; i < pts.length; i++) {
            const next = pts[(i + 1) % pts.length];
            const k = Math.abs(kappas[i]) / maxAbsK;
            // Color gradient: orange (low curvature) -> red (high curvature)
            const r = 255;
            const g = Math.round(150 * (1 - k));
            const b = Math.round(50 * (1 - k));
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(next.x, next.y);
            ctx.strokeStyle = `rgb(${r},${g},${b})`;
            ctx.lineWidth = 3;
            ctx.stroke();
          }

          // Fill
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.closePath();
          ctx.fillStyle = 'rgba(249, 115, 22, 0.08)';
          ctx.fill();
        }

        // Flow name and step counter
        ctx.fillStyle = '#f97316';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(FLOW_NAMES[flow], 12, 24);
        ctx.fillStyle = '#9ca3af';
        ctx.font = '12px monospace';
        ctx.fillText(`Step: ${stepCountRef.current}`, 12, 42);

        // Stats display
        const statsX = width - 12;
        ctx.textAlign = 'right';
        ctx.fillStyle = '#9ca3af';
        ctx.font = '12px monospace';
        ctx.fillText(`Perimeter: ${stats.perimeter.toFixed(1)}`, statsX, 24);
        ctx.fillText(`Area: ${stats.area.toFixed(1)}`, statsX, 42);
        ctx.fillText(`\u03BA max: ${stats.maxK.toFixed(3)}`, statsX, 60);
        ctx.fillText(`\u03BA min: ${stats.minK.toFixed(3)}`, statsX, 78);
        ctx.fillStyle = '#f97316';
        ctx.fillText(`Iso ratio: ${stats.isoRatio.toFixed(4)}`, statsX, 96);
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [mode, flow, speed, stats, updateStats]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          width={800}
          height={550}
          className="w-full rounded cursor-crosshair"
          onClick={handleCanvasClick}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        {mode === 'drawing' ? (
          <>
            <ActionButton
              primary
              size="default"
              onClick={closeCurve}
              disabled={pointCount < MIN_POINTS}
            >
              Close Curve ({pointCount}/{MIN_POINTS})
            </ActionButton>
            <ActionButton onClick={undoLastPoint} size="default" disabled={pointCount === 0}>
              Undo
            </ActionButton>
          </>
        ) : (
          <>
            {mode === 'running' ? (
              <ActionButton primary size="default" onClick={pauseFlow}>
                Pause
              </ActionButton>
            ) : (
              <ActionButton primary size="default" onClick={startFlow}>
                Run
              </ActionButton>
            )}
            <ActionButton
              primary
              tone="amber"
              size="default"
              onClick={stepFlow}
              disabled={mode === 'running'}
            >
              Step
            </ActionButton>
          </>
        )}

        <ActionButton onClick={clearDrawing} size="default">
          Clear
        </ActionButton>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Flow:
          <select
            value={flow}
            onChange={(e) => setFlow(e.target.value as FlowType)}
            className="px-2 py-1 rounded border border-border bg-white dark:bg-gray-700 text-foreground text-sm"
          >
            <option value="csf">Curve Shortening</option>
            <option value="area-preserving">Area-Preserving CSF</option>
            <option value="willmore">Willmore Flow</option>
          </select>
        </label>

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
      </div>
    </div>
  );
}
