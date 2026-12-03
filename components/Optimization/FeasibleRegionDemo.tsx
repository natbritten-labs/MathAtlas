'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Constraint { a: number; b: number; c: number; label: string }
interface Preset { label: string; constraints: Constraint[]; xMax: number; yMax: number }

const PRESETS: Preset[] = [
  {
    label: 'Standard', xMax: 10, yMax: 10,
    constraints: [
      { a: 1, b: 1, c: 8, label: 'x + y \u2264 8' },
      { a: 2, b: 1, c: 12, label: '2x + y \u2264 12' },
      { a: 1, b: 2, c: 10, label: 'x + 2y \u2264 10' },
    ],
  },
  {
    label: 'Tight', xMax: 8, yMax: 8,
    constraints: [
      { a: 1, b: 0, c: 5, label: 'x \u2264 5' },
      { a: 0, b: 1, c: 6, label: 'y \u2264 6' },
      { a: 1, b: 1, c: 7, label: 'x + y \u2264 7' },
      { a: 3, b: 2, c: 18, label: '3x + 2y \u2264 18' },
    ],
  },
  {
    label: 'Triangular', xMax: 8, yMax: 8,
    constraints: [
      { a: 1, b: 1, c: 6, label: 'x + y \u2264 6' },
      { a: 1, b: 0, c: 5, label: 'x \u2264 5' },
      { a: 0, b: 1, c: 4, label: 'y \u2264 4' },
    ],
  },
];

function computeVertices(constraints: Constraint[], xMax: number, yMax: number): { x: number; y: number }[] {
  const allConstraints = [
    ...constraints,
    { a: 1, b: 0, c: xMax, label: '' },
    { a: 0, b: 1, c: yMax, label: '' },
    { a: -1, b: 0, c: 0, label: '' },
    { a: 0, b: -1, c: 0, label: '' },
  ];
  const verts: { x: number; y: number }[] = [];
  for (let i = 0; i < allConstraints.length; i++) {
    for (let j = i + 1; j < allConstraints.length; j++) {
      const { a: a1, b: b1, c: c1 } = allConstraints[i];
      const { a: a2, b: b2, c: c2 } = allConstraints[j];
      const det = a1 * b2 - a2 * b1;
      if (Math.abs(det) < 1e-10) continue;
      const x = (c1 * b2 - c2 * b1) / det;
      const y = (a1 * c2 - a2 * c1) / det;
      if (x < -1e-9 || y < -1e-9) continue;
      const feasible = allConstraints.every(c => c.a * x + c.b * y <= c.c + 1e-9);
      if (feasible) verts.push({ x, y });
    }
  }
  // Remove duplicates
  const unique: { x: number; y: number }[] = [];
  for (const v of verts) {
    if (!unique.some(u => Math.abs(u.x - v.x) < 1e-6 && Math.abs(u.y - v.y) < 1e-6)) unique.push(v);
  }
  // Sort by angle from centroid
  const cx = unique.reduce((s, v) => s + v.x, 0) / unique.length;
  const cy = unique.reduce((s, v) => s + v.y, 0) / unique.length;
  unique.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  return unique;
}

export function FeasibleRegionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const [objAngle, setObjAngle] = useState(45);
  const W = 700, H = 450;
  const pad = { top: 30, bottom: 40, left: 50, right: 30 };

  const preset = PRESETS[presetIdx];
  const { xMax, yMax } = preset;

  const toX = useCallback((x: number) => pad.left + (x / xMax) * (W - pad.left - pad.right), [xMax]);
  const toY = useCallback((y: number) => H - pad.bottom - (y / yMax) * (H - pad.top - pad.bottom), [yMax]);

  const vertices = useMemo(() => computeVertices(preset.constraints, xMax, yMax), [preset, xMax, yMax]);

  const objDir = useMemo(() => {
    const rad = (objAngle * Math.PI) / 180;
    return { cx: Math.cos(rad), cy: Math.sin(rad) };
  }, [objAngle]);

  const optimum = useMemo(() => {
    if (vertices.length === 0) return null;
    let best = vertices[0], bestVal = -Infinity;
    for (const v of vertices) {
      const val = objDir.cx * v.x + objDir.cy * v.y;
      if (val > bestVal) { bestVal = val; best = v; }
    }
    return { ...best, value: bestVal };
  }, [vertices, objDir]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = '#1a1a2e'; ctx.lineWidth = 0.5;
    for (let x = 0; x <= xMax; x++) {
      ctx.beginPath(); ctx.moveTo(toX(x), pad.top); ctx.lineTo(toX(x), H - pad.bottom); ctx.stroke();
    }
    for (let y = 0; y <= yMax; y++) {
      ctx.beginPath(); ctx.moveTo(pad.left, toY(y)); ctx.lineTo(W - pad.right, toY(y)); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.left, pad.top); ctx.lineTo(pad.left, H - pad.bottom); ctx.lineTo(W - pad.right, H - pad.bottom); ctx.stroke();
    ctx.fillStyle = '#6b7280'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    for (let x = 0; x <= xMax; x += 2) ctx.fillText(String(x), toX(x), H - pad.bottom + 14);
    ctx.textAlign = 'right';
    for (let y = 0; y <= yMax; y += 2) ctx.fillText(String(y), pad.left - 6, toY(y) + 3);

    // Constraint lines
    const lineColors = ['#f472b6', '#34d399', '#fbbf24', '#22d3ee'];
    preset.constraints.forEach((c, i) => {
      ctx.strokeStyle = lineColors[i % lineColors.length]; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      const pts: { x: number; y: number }[] = [];
      if (Math.abs(c.b) > 1e-10) { pts.push({ x: 0, y: c.c / c.b }); pts.push({ x: xMax, y: (c.c - c.a * xMax) / c.b }); }
      else { pts.push({ x: c.c / c.a, y: 0 }); pts.push({ x: c.c / c.a, y: yMax }); }
      ctx.beginPath(); ctx.moveTo(toX(pts[0].x), toY(pts[0].y)); ctx.lineTo(toX(pts[1].x), toY(pts[1].y)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = lineColors[i % lineColors.length]; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      ctx.fillText(c.label, toX(mid.x) + 4, toY(mid.y) - 6);
    });

    // Feasible polytope
    if (vertices.length >= 3) {
      ctx.fillStyle = 'rgba(99, 102, 241, 0.2)'; ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 2;
      ctx.beginPath();
      vertices.forEach((v, i) => i === 0 ? ctx.moveTo(toX(v.x), toY(v.y)) : ctx.lineTo(toX(v.x), toY(v.y)));
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Vertices
    for (const v of vertices) {
      ctx.fillStyle = '#c7d2fe'; ctx.beginPath(); ctx.arc(toX(v.x), toY(v.y), 3, 0, Math.PI * 2); ctx.fill();
    }

    // Objective direction arrow from center
    const cxP = vertices.reduce((s, v) => s + v.x, 0) / (vertices.length || 1);
    const cyP = vertices.reduce((s, v) => s + v.y, 0) / (vertices.length || 1);
    const arrowLen = 1.5;
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(toX(cxP), toY(cyP));
    ctx.lineTo(toX(cxP + objDir.cx * arrowLen), toY(cyP + objDir.cy * arrowLen)); ctx.stroke();
    // Arrowhead
    const ax = toX(cxP + objDir.cx * arrowLen), ay = toY(cyP + objDir.cy * arrowLen);
    const headAngle = Math.atan2(toY(cyP) - ay, toX(cxP) - ax);
    ctx.fillStyle = '#f59e0b'; ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(headAngle + 0.4) * 10, ay + Math.sin(headAngle + 0.4) * 10);
    ctx.lineTo(ax + Math.cos(headAngle - 0.4) * 10, ay + Math.sin(headAngle - 0.4) * 10);
    ctx.closePath(); ctx.fill();

    // Optimal vertex
    if (optimum) {
      ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(toX(optimum.x), toY(optimum.y), 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0a0a1a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fde68a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`Optimal: (${optimum.x.toFixed(1)}, ${optimum.y.toFixed(1)}) = ${optimum.value.toFixed(2)}`, toX(optimum.x) + 12, toY(optimum.y));
    }

    // Title
    ctx.fillStyle = '#e2e8f0'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Feasible Region & Linear Objective', W / 2, 18);
  }, [preset, vertices, objDir, optimum, toX, toY, xMax, yMax]);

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
          {PRESETS.map((p, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => setPresetIdx(i)}
              size="default"
              key={p.label}
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
        <label className="block text-sm text-foreground/80">
          Objective direction: {objAngle}° (c = [{Math.cos((objAngle * Math.PI) / 180).toFixed(2)}, {Math.sin((objAngle * Math.PI) / 180).toFixed(2)}])
          <RangeInput
            min={0}
            max={360}
            step={1}
            value={objAngle}
            onChange={e => setObjAngle(Number(e.target.value))}
            className="w-full mt-1"
          />
        </label>
        <p className="text-xs text-muted-foreground">
          Drag the objective direction to see how the optimal vertex changes. The yellow arrow shows the direction that maximizes the objective function.
        </p>
      </div>
    </div>
  );
}
