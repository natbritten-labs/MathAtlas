'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  hyperbolicCirclePoints,
  hyperbolicCircleCircumference,
  hyperbolicCircleArea,
  drawDiskBoundary,
  diskToCanvas,
} from '@/lib/hyperbolic-geometry';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const DISK_W = 450;
const DISK_H = 450;
const DISK_CX = DISK_W / 2;
const DISK_CY = DISK_H / 2;
const DISK_R = 180;

const GRAPH_W = 450;
const GRAPH_H = 450;
const GRAPH_PAD_L = 60;
const GRAPH_PAD_R = 20;
const GRAPH_PAD_T = 30;
const GRAPH_PAD_B = 50;

const MAX_RADIUS = 5;
const ANIM_DURATION_MS = 6000;

export function HyperbolicCircleGrowth() {
  const diskRef = useRef<HTMLCanvasElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const [radius, setRadius] = useState(1);
  const [isAnimating, setIsAnimating] = useState(false);
  const animFrameRef = useRef<number>(0);
  const animStartRef = useRef<number>(0);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    const handler = () => {
      setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    };
    mql.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  // ----------------------------------------------------------------
  // Draw the disk canvas
  // ----------------------------------------------------------------
  const drawDisk = useCallback(() => {
    const canvas = diskRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, DISK_W, DISK_H);

    // Disk interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, DISK_R, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();
    drawDiskBoundary(ctx, DISK_CX, DISK_CY, DISK_R, isDark ? '#6366f1' : '#4f46e5');

    // Draw concentric circles at r = 0.5, 1.0, ..., up to current radius
    const step = 0.5;
    const maxCircles = Math.floor(radius / step);
    for (let i = 1; i <= maxCircles; i++) {
      const r = i * step;
      const alpha = 0.15 + 0.3 * (i / maxCircles);
      const pts = hyperbolicCirclePoints({ x: 0, y: 0 }, r, 120);
      ctx.strokeStyle = isDark
        ? `rgba(129, 140, 248, ${alpha})`
        : `rgba(99, 102, 241, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const cp = diskToCanvas(pt, DISK_CX, DISK_CY, DISK_R);
        if (idx === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      });
      ctx.closePath();
      ctx.stroke();
    }

    // Draw the current circle prominently
    if (radius > 0.01) {
      const pts = hyperbolicCirclePoints({ x: 0, y: 0 }, radius, 200);
      ctx.strokeStyle = isDark ? '#818cf8' : '#4f46e5';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const cp = diskToCanvas(pt, DISK_CX, DISK_CY, DISK_R);
        if (idx === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      });
      ctx.closePath();
      ctx.stroke();

      // Fill with translucent
      ctx.fillStyle = isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.08)';
      ctx.fill();
    }

    // Center dot
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, 3, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#f472b6' : '#ec4899';
    ctx.fill();

    // Labels
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.fillText(`r = ${radius.toFixed(2)}`, 10, DISK_H - 10);
    ctx.fillText(
      `Euclidean radius = ${Math.tanh(radius / 2).toFixed(4)}`,
      10,
      DISK_H - 28
    );
  }, [radius, isDark]);

  // ----------------------------------------------------------------
  // Draw the graph canvas
  // ----------------------------------------------------------------
  const drawGraph = useCallback(() => {
    const canvas = graphRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, GRAPH_W, GRAPH_H);

    const plotW = GRAPH_W - GRAPH_PAD_L - GRAPH_PAD_R;
    const plotH = GRAPH_H - GRAPH_PAD_T - GRAPH_PAD_B;

    const xMax = MAX_RADIUS;
    const yMaxCirc = 2 * Math.PI * Math.sinh(MAX_RADIUS);
    const yMaxArea = 2 * Math.PI * (Math.cosh(MAX_RADIUS) - 1);
    const yMax = Math.max(yMaxCirc, yMaxArea) * 1.05;

    const toX = (r: number) => GRAPH_PAD_L + (r / xMax) * plotW;
    const toY = (v: number) => GRAPH_PAD_T + plotH - (v / yMax) * plotH;

    // Grid
    ctx.strokeStyle = isDark ? '#1f2937' : '#e5e7eb';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const x = toX((i / 5) * xMax);
      ctx.beginPath();
      ctx.moveTo(x, GRAPH_PAD_T);
      ctx.lineTo(x, GRAPH_PAD_T + plotH);
      ctx.stroke();
    }
    for (let i = 0; i <= 5; i++) {
      const y = toY((i / 5) * yMax);
      ctx.beginPath();
      ctx.moveTo(GRAPH_PAD_L, y);
      ctx.lineTo(GRAPH_PAD_L + plotW, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = isDark ? '#6b7280' : '#374151';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(GRAPH_PAD_L, GRAPH_PAD_T);
    ctx.lineTo(GRAPH_PAD_L, GRAPH_PAD_T + plotH);
    ctx.lineTo(GRAPH_PAD_L + plotW, GRAPH_PAD_T + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('radius r', GRAPH_PAD_L + plotW / 2, GRAPH_H - 8);
    ctx.save();
    ctx.translate(14, GRAPH_PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('value', 0, 0);
    ctx.restore();
    ctx.textAlign = 'start';

    // Tick labels on x-axis
    for (let i = 0; i <= 5; i++) {
      const v = (i / 5) * xMax;
      ctx.fillText(v.toFixed(1), toX(v) - 8, GRAPH_PAD_T + plotH + 16);
    }
    // Tick labels on y-axis
    for (let i = 0; i <= 5; i++) {
      const v = (i / 5) * yMax;
      ctx.fillText(v.toFixed(0), 4, toY(v) + 4);
    }

    const nSteps = 300;

    // Helper to draw a curve
    const drawCurve = (
      fn: (r: number) => number,
      color: string,
      lineWidth: number,
      dashed: boolean
    ) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i <= nSteps; i++) {
        const r = (i / nSteps) * xMax;
        const v = fn(r);
        const x = toX(r);
        const y = toY(v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    // Euclidean dashed lines
    drawCurve((r) => 2 * Math.PI * r, isDark ? '#4b5563' : '#9ca3af', 1.5, true);
    drawCurve((r) => Math.PI * r * r, isDark ? '#6b7280' : '#d1d5db', 1.5, true);

    // Hyperbolic solid lines
    drawCurve(
      (r) => hyperbolicCircleCircumference(r),
      isDark ? '#818cf8' : '#4f46e5',
      2,
      false
    );
    drawCurve(
      (r) => hyperbolicCircleArea(r),
      isDark ? '#f472b6' : '#ec4899',
      2,
      false
    );

    // Current radius marker
    if (radius > 0.01) {
      const cx = toX(radius);
      ctx.strokeStyle = isDark ? '#fbbf24' : '#f59e0b';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, GRAPH_PAD_T);
      ctx.lineTo(cx, GRAPH_PAD_T + plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dots at current values
      const cVal = hyperbolicCircleCircumference(radius);
      const aVal = hyperbolicCircleArea(radius);
      drawGraphDot(ctx, cx, toY(cVal), isDark ? '#818cf8' : '#4f46e5');
      drawGraphDot(ctx, cx, toY(aVal), isDark ? '#f472b6' : '#ec4899');

      // Value readouts
      ctx.fillStyle = isDark ? '#e2e8f0' : '#1f2937';
      ctx.font = '11px monospace';
      ctx.fillText(`C = ${cVal.toFixed(2)}`, cx + 6, toY(cVal) - 6);
      ctx.fillText(`A = ${aVal.toFixed(2)}`, cx + 6, toY(aVal) + 14);
    }

    // Legend
    const lx = GRAPH_PAD_L + 8;
    const ly = GRAPH_PAD_T + 12;
    ctx.font = '10px sans-serif';

    ctx.fillStyle = isDark ? '#818cf8' : '#4f46e5';
    ctx.fillRect(lx, ly, 16, 3);
    ctx.fillStyle = isDark ? '#c7d2fe' : '#4338ca';
    ctx.fillText('C = 2\u03C0 sinh(r)', lx + 22, ly + 5);

    ctx.fillStyle = isDark ? '#f472b6' : '#ec4899';
    ctx.fillRect(lx, ly + 16, 16, 3);
    ctx.fillStyle = isDark ? '#fbcfe8' : '#be185d';
    ctx.fillText('A = 2\u03C0(cosh(r)\u22121)', lx + 22, ly + 21);

    ctx.strokeStyle = isDark ? '#6b7280' : '#9ca3af';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(lx, ly + 34);
    ctx.lineTo(lx + 16, ly + 34);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.fillText('Euclidean C = 2\u03C0r,  A = \u03C0r\u00B2', lx + 22, ly + 37);
  }, [radius, isDark]);

  // ----------------------------------------------------------------
  // Animation loop
  // ----------------------------------------------------------------
  useEffect(() => {
    if (!isAnimating) return;
    animStartRef.current = performance.now();

    const loop = (now: number) => {
      const elapsed = now - animStartRef.current;
      const t = Math.min(1, elapsed / ANIM_DURATION_MS);
      // Ease-in-out
      const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setRadius(easedT * MAX_RADIUS);
      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(loop);
      } else {
        setIsAnimating(false);
      }
    };
    animFrameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [isAnimating]);

  // ----------------------------------------------------------------
  // Redraw on state changes
  // ----------------------------------------------------------------
  useEffect(() => {
    drawDisk();
  }, [drawDisk]);

  useEffect(() => {
    drawGraph();
  }, [drawGraph]);

  const handleSlider = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setIsAnimating(false);
    setRadius(parseFloat(e.target.value));
  }, []);

  const handleAnimate = useCallback(() => {
    setRadius(0);
    setIsAnimating(true);
  }, []);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 overflow-hidden rounded-lg border border-border">
          <canvas
            ref={diskRef}
            width={DISK_W}
            height={DISK_H}
            className="w-full"
            style={{ imageRendering: 'auto' }}
          />
        </div>
        <div className="flex-1 overflow-hidden rounded-lg border border-border">
          <canvas
            ref={graphRef}
            width={GRAPH_W}
            height={GRAPH_H}
            className="w-full"
            style={{ imageRendering: 'auto' }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="text-xs text-muted-foreground font-medium">
          Radius
        </label>
        <RangeInput
          min={0}
          max={MAX_RADIUS}
          step={0.01}
          value={radius}
          onChange={handleSlider}
          className="flex-1 min-w-[140px]"
        />
        <span className="text-xs text-foreground/80 font-mono w-14 text-right">
          {radius.toFixed(2)}
        </span>
        <ActionButton onClick={handleAnimate}>
          {isAnimating ? 'Animating...' : 'Animate'}
        </ActionButton>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-muted/50 rounded p-2">
          <div className="text-muted-foreground">Hyp. circumference</div>
          <div className="font-mono text-foreground">
            {hyperbolicCircleCircumference(radius).toFixed(3)}
          </div>
        </div>
        <div className="bg-muted/50 rounded p-2">
          <div className="text-muted-foreground">Hyp. area</div>
          <div className="font-mono text-foreground">
            {hyperbolicCircleArea(radius).toFixed(3)}
          </div>
        </div>
        <div className="bg-muted/50 rounded p-2">
          <div className="text-muted-foreground">Eucl. circumference</div>
          <div className="font-mono text-foreground">
            {(2 * Math.PI * radius).toFixed(3)}
          </div>
        </div>
        <div className="bg-muted/50 rounded p-2">
          <div className="text-muted-foreground">Eucl. area</div>
          <div className="font-mono text-foreground">
            {(Math.PI * radius * radius).toFixed(3)}
          </div>
        </div>
      </div>
    </div>
  );
}

function drawGraphDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string
) {
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
}
