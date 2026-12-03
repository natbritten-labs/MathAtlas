'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Shape {
  label: string;
  convex: boolean;
  points: (cx: number, cy: number, r: number) => { x: number; y: number }[];
  contains: (px: number, py: number, cx: number, cy: number, r: number) => boolean;
}

function pointInPolygon(px: number, py: number, poly: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function starPoints(cx: number, cy: number, r: number): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 2) + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.38;
    pts.push({ x: cx + Math.cos(angle) * rad, y: cy - Math.sin(angle) * rad });
  }
  return pts;
}

function lShapePoints(cx: number, cy: number, r: number): { x: number; y: number }[] {
  const s = r * 0.9;
  return [
    { x: cx - s, y: cy - s }, { x: cx - s + s * 0.5, y: cy - s },
    { x: cx - s + s * 0.5, y: cy }, { x: cx + s, y: cy },
    { x: cx + s, y: cy + s }, { x: cx - s, y: cy + s },
  ];
}

function crescentContains(px: number, py: number, cx: number, cy: number, r: number): boolean {
  const d1 = Math.hypot(px - cx, py - cy);
  const d2 = Math.hypot(px - (cx + r * 0.4), py - cy);
  return d1 <= r && d2 > r * 0.75;
}

const SHAPES: Shape[] = [
  {
    label: 'Circle', convex: true,
    points: (cx, cy, r) => {
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      return pts;
    },
    contains: (px, py, cx, cy, r) => Math.hypot(px - cx, py - cy) <= r,
  },
  {
    label: 'Square', convex: true,
    points: (cx, cy, r) => [
      { x: cx - r, y: cy - r }, { x: cx + r, y: cy - r },
      { x: cx + r, y: cy + r }, { x: cx - r, y: cy + r },
    ],
    contains: (px, py, cx, cy, r) => px >= cx - r && px <= cx + r && py >= cy - r && py <= cy + r,
  },
  {
    label: 'Star', convex: false,
    points: starPoints,
    contains: (px, py, cx, cy, r) => pointInPolygon(px, py, starPoints(cx, cy, r)),
  },
  {
    label: 'L-shape', convex: false,
    points: lShapePoints,
    contains: (px, py, cx, cy, r) => pointInPolygon(px, py, lShapePoints(cx, cy, r)),
  },
  {
    label: 'Crescent', convex: false,
    points: (cx, cy, r) => {
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      for (let i = 63; i >= 0; i--) {
        const a = (i / 64) * Math.PI * 2;
        pts.push({ x: cx + r * 0.4 + Math.cos(a) * r * 0.75, y: cy + Math.sin(a) * r * 0.75 });
      }
      return pts;
    },
    contains: (px, py, cx, cy, r) => crescentContains(px, py, cx, cy, r),
  },
];

interface TestResult { ax: number; ay: number; bx: number; by: number; passed: boolean; exitX?: number; exitY?: number }

export function ConvexSetTesterDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shapeIdx, setShapeIdx] = useState(0);
  const [tests, setTests] = useState<TestResult[]>([]);
  const W = 700, H = 400;
  const cx = W / 2, cy = H / 2, radius = 120;

  const shape = SHAPES[shapeIdx];

  const runTest = useCallback(() => {
    const s = SHAPES[shapeIdx];
    let ax: number, ay: number, bx: number, by: number;
    let attempts = 0;
    do { ax = cx + (Math.random() - 0.5) * radius * 2; ay = cy + (Math.random() - 0.5) * radius * 2; attempts++; }
    while (!s.contains(ax, ay, cx, cy, radius) && attempts < 500);
    attempts = 0;
    do { bx = cx + (Math.random() - 0.5) * radius * 2; by = cy + (Math.random() - 0.5) * radius * 2; attempts++; }
    while (!s.contains(bx, by, cx, cy, radius) && attempts < 500);
    let passed = true;
    let exitX: number | undefined, exitY: number | undefined;
    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      if (!s.contains(px, py, cx, cy, radius)) { passed = false; exitX = px; exitY = py; break; }
    }
    setTests(prev => [...prev, { ax, ay, bx, by, passed, exitX, exitY }]);
  }, [shapeIdx, cx, cy, radius]);

  const passCount = useMemo(() => tests.filter(t => t.passed).length, [tests]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, W, H);

    const pts = shape.points(cx, cy, radius);
    ctx.fillStyle = 'rgba(99, 102, 241, 0.15)';
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (shape.label === 'Crescent') {
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const px = cx + Math.cos(a) * radius, py = cy + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0a0a1a'; ctx.strokeStyle = 'rgba(99, 102, 241, 0.6)';
      ctx.beginPath();
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const px = cx + radius * 0.4 + Math.cos(a) * radius * 0.75;
        const py = cy + Math.sin(a) * radius * 0.75;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    for (const t of tests) {
      ctx.strokeStyle = t.passed ? '#22c55e' : '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.setLineDash(t.passed ? [] : [4, 4]);
      ctx.beginPath(); ctx.moveTo(t.ax, t.ay); ctx.lineTo(t.bx, t.by); ctx.stroke();
      ctx.setLineDash([]);
      for (const [px, py] of [[t.ax, t.ay], [t.bx, t.by]] as [number, number][]) {
        ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
      }
      if (!t.passed && t.exitX !== undefined && t.exitY !== undefined) {
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(t.exitX, t.exitY, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1; ctx.stroke();
      }
    }

    ctx.fillStyle = '#e2e8f0'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${shape.label} — ${shape.convex ? 'Convex' : 'Not Convex'}`, W / 2, 20);
    if (tests.length > 0) {
      ctx.fillStyle = passCount === tests.length ? '#22c55e' : '#f59e0b';
      ctx.font = '12px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(`${passCount}/${tests.length} tests passed`, W - 16, 20);
    }
  }, [shape, tests, passCount, cx, cy, radius]);

  useEffect(() => { draw(); }, [draw]);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext('2d'); if (ctx) ctx.scale(dpr, dpr); draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          {SHAPES.map((s, i) => (
            <ToggleButton
              pressed={i === shapeIdx}
              onPressedChange={() => { setShapeIdx(i); setTests([]); }}
              size="default"
              key={s.label}
            >
              {s.label}
            </ToggleButton>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <ActionButton primary size="default" onClick={runTest}>Test Again</ActionButton>
          <ActionButton onClick={() => setTests([])} size="default">Clear</ActionButton>
          <span className="text-xs text-muted-foreground">Pick two random interior points and check if the segment stays inside.</span>
        </div>
      </div>
    </div>
  );
}
