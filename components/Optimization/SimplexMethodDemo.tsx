'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Vertex { x: number; y: number; label: string }
interface Edge { from: number; to: number }
interface Problem { label: string; vertices: Vertex[]; edges: Edge[]; obj: (v: Vertex) => number; objLabel: string }

const PROBLEMS: Problem[] = [
  {
    label: 'max 3x + 2y',
    objLabel: '3x + 2y',
    obj: v => 3 * v.x + 2 * v.y,
    vertices: [
      { x: 0, y: 0, label: 'O' }, { x: 6, y: 0, label: 'A' },
      { x: 4, y: 4, label: 'B' }, { x: 2, y: 5, label: 'C' }, { x: 0, y: 4, label: 'D' },
    ],
    edges: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4 }, { from: 4, to: 0 }],
  },
  {
    label: 'max 2x + 5y',
    objLabel: '2x + 5y',
    obj: v => 2 * v.x + 5 * v.y,
    vertices: [
      { x: 0, y: 0, label: 'O' }, { x: 5, y: 0, label: 'A' },
      { x: 5, y: 3, label: 'B' }, { x: 3, y: 6, label: 'C' }, { x: 0, y: 7, label: 'D' },
    ],
    edges: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4 }, { from: 4, to: 0 }],
  },
  {
    label: 'max x + 4y',
    objLabel: 'x + 4y',
    obj: v => v.x + 4 * v.y,
    vertices: [
      { x: 0, y: 0, label: 'O' }, { x: 8, y: 0, label: 'A' },
      { x: 6, y: 2, label: 'B' }, { x: 4, y: 4, label: 'C' }, { x: 0, y: 5, label: 'D' },
    ],
    edges: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4 }, { from: 4, to: 0 }],
  },
];

function adjacentVertices(vertIdx: number, edges: Edge[]): number[] {
  const adj: number[] = [];
  for (const e of edges) {
    if (e.from === vertIdx) adj.push(e.to);
    else if (e.to === vertIdx) adj.push(e.from);
  }
  return adj;
}

const pad = { top: 40, bottom: 40, left: 50, right: 30 };

export function SimplexMethodDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [problemIdx, setProblemIdx] = useState(0);
  const [path, setPath] = useState<number[]>([0]);
  const [done, setDone] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const W = 700, H = 450;

  const problem = PROBLEMS[problemIdx];
  const scale = useMemo(() => {
    const maxX = Math.max(...problem.vertices.map(v => v.x));
    const maxY = Math.max(...problem.vertices.map(v => v.y));
    return { xMax: maxX + 1, yMax: maxY + 1 };
  }, [problem]);

  const toX = useCallback((x: number) => pad.left + (x / scale.xMax) * (W - pad.left - pad.right), [scale.xMax]);
  const toY = useCallback((y: number) => H - pad.bottom - (y / scale.yMax) * (H - pad.top - pad.bottom), [scale.yMax]);

  const pivot = useCallback(() => {
    if (done) return;
    const current = path[path.length - 1];
    const adj = adjacentVertices(current, problem.edges);
    const currentVal = problem.obj(problem.vertices[current]);
    let bestIdx = -1, bestVal = currentVal;
    for (const a of adj) {
      const val = problem.obj(problem.vertices[a]);
      if (val > bestVal) { bestVal = val; bestIdx = a; }
    }
    if (bestIdx === -1) {
      setDone(true);
    } else {
      setPath(prev => [...prev, bestIdx]);
    }
  }, [path, done, problem]);

  const reset = useCallback((pIdx?: number) => {
    if (pIdx !== undefined) setProblemIdx(pIdx);
    setPath([0]); setDone(false); setAutoPlay(false);
  }, []);

  useEffect(() => {
    if (!autoPlay || done) return;
    const timer = setTimeout(pivot, 700);
    return () => clearTimeout(timer);
  }, [autoPlay, done, pivot, path]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = '#1a1a2e'; ctx.lineWidth = 0.5;
    for (let x = 0; x <= scale.xMax; x++) {
      ctx.beginPath(); ctx.moveTo(toX(x), pad.top); ctx.lineTo(toX(x), H - pad.bottom); ctx.stroke();
    }
    for (let y = 0; y <= scale.yMax; y++) {
      ctx.beginPath(); ctx.moveTo(pad.left, toY(y)); ctx.lineTo(W - pad.right, toY(y)); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.left, pad.top); ctx.lineTo(pad.left, H - pad.bottom); ctx.lineTo(W - pad.right, H - pad.bottom); ctx.stroke();
    ctx.fillStyle = '#6b7280'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    for (let x = 0; x <= scale.xMax; x++) ctx.fillText(String(x), toX(x), H - pad.bottom + 14);
    ctx.textAlign = 'right';
    for (let y = 0; y <= scale.yMax; y++) ctx.fillText(String(y), pad.left - 6, toY(y) + 3);

    // Polytope fill
    ctx.fillStyle = 'rgba(99, 102, 241, 0.12)'; ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    problem.vertices.forEach((v, i) => i === 0 ? ctx.moveTo(toX(v.x), toY(v.y)) : ctx.lineTo(toX(v.x), toY(v.y)));
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Edges
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)'; ctx.lineWidth = 1;
    for (const e of problem.edges) {
      const a = problem.vertices[e.from], b = problem.vertices[e.to];
      ctx.beginPath(); ctx.moveTo(toX(a.x), toY(a.y)); ctx.lineTo(toX(b.x), toY(b.y)); ctx.stroke();
    }

    // Simplex path
    if (path.length >= 2) {
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
      ctx.beginPath();
      path.forEach((p, i) => {
        const v = problem.vertices[p];
        if (i === 0) ctx.moveTo(toX(v.x), toY(v.y));
        else ctx.lineTo(toX(v.x), toY(v.y));
      });
      ctx.stroke();
      // Arrow heads along path
      for (let i = 1; i < path.length; i++) {
        const prev = problem.vertices[path[i - 1]], curr = problem.vertices[path[i]];
        const mx = (toX(prev.x) + toX(curr.x)) / 2, my = (toY(prev.y) + toY(curr.y)) / 2;
        const angle = Math.atan2(toY(curr.y) - toY(prev.y), toX(curr.x) - toX(prev.x));
        ctx.fillStyle = '#f59e0b'; ctx.beginPath();
        ctx.moveTo(mx + Math.cos(angle) * 6, my + Math.sin(angle) * 6);
        ctx.lineTo(mx + Math.cos(angle + 2.5) * 6, my + Math.sin(angle + 2.5) * 6);
        ctx.lineTo(mx + Math.cos(angle - 2.5) * 6, my + Math.sin(angle - 2.5) * 6);
        ctx.closePath(); ctx.fill();
      }
    }

    // Vertices with obj values
    problem.vertices.forEach((v, i) => {
      const isOnPath = path.includes(i);
      const isCurrent = path[path.length - 1] === i;
      const r = isCurrent ? 8 : isOnPath ? 6 : 4;
      ctx.fillStyle = isCurrent ? '#f59e0b' : isOnPath ? '#fbbf24' : '#c7d2fe';
      ctx.beginPath(); ctx.arc(toX(v.x), toY(v.y), r, 0, Math.PI * 2); ctx.fill();
      if (isCurrent) { ctx.strokeStyle = '#0a0a1a'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = '#e2e8f0'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${v.label}`, toX(v.x), toY(v.y) - r - 4);
      ctx.fillStyle = '#94a3b8'; ctx.font = '10px monospace';
      ctx.fillText(`${problem.obj(v).toFixed(0)}`, toX(v.x), toY(v.y) + r + 12);
    });

    // Title
    ctx.fillStyle = '#e2e8f0'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Simplex Method: ${problem.label}`, W / 2, 20);

    // Status
    const current = problem.vertices[path[path.length - 1]];
    ctx.fillStyle = done ? '#22c55e' : '#f59e0b'; ctx.font = '12px sans-serif'; ctx.textAlign = 'right';
    const statusText = done
      ? `Optimal found in ${path.length - 1} pivot${path.length - 1 !== 1 ? 's' : ''}: ${problem.objLabel} = ${problem.obj(current).toFixed(0)}`
      : `Current: ${current.label} \u2014 ${problem.objLabel} = ${problem.obj(current).toFixed(0)}`;
    ctx.fillText(statusText, W - 16, 20);
  }, [problem, path, done, toX, toY, scale]);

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
          {PROBLEMS.map((p, i) => (
            <ToggleButton
              pressed={i === problemIdx}
              onPressedChange={() => reset(i)}
              size="default"
              key={p.label}
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <ActionButton primary size="default" onClick={pivot} disabled={done}>
            Next Pivot
          </ActionButton>
          <ActionButton
            primary
            tone="amber"
            size="default"
            onClick={() => setAutoPlay(prev => !prev)}
            disabled={done}
          >
            {autoPlay ? 'Pause' : 'Auto-Play'}
          </ActionButton>
          <ActionButton onClick={() => reset()} size="default">
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Starting at vertex O, the simplex method pivots to adjacent vertices with higher objective values until no improvement is possible.
        </p>
      </div>
    </div>
  );
}
