'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const W = 600;
const H = 450;
const PAD = 50;

// Feasible polytope vertices (convex polygon)
const POLYTOPE = [
  { x: 80, y: 380 },
  { x: 520, y: 360 },
  { x: 530, y: 120 },
  { x: 350, y: 60 },
  { x: 100, y: 100 },
];

// Optimal vertex (top-right area)
const OPTIMAL = POLYTOPE[3];

// Simplex path: walks along edges from start vertex to optimal
const SIMPLEX_PATH = [
  { x: 80, y: 380 },
  { x: 520, y: 360 },
  { x: 530, y: 120 },
  { x: 350, y: 60 },
];

// Interior point path: smooth curve through the interior
function generateInteriorPath(): { x: number; y: number }[] {
  const start = { x: 280, y: 260 };
  const pts: { x: number; y: number }[] = [];
  const controlPts = [
    start,
    { x: 300, y: 220 },
    { x: 330, y: 170 },
    { x: 345, y: 120 },
    { x: 350, y: 80 },
    { x: 350, y: 60 },
  ];
  // Interpolate with cubic Bezier-like smoothing
  for (let t = 0; t <= 1; t += 0.02) {
    const n = controlPts.length - 1;
    let px = 0;
    let py = 0;
    for (let i = 0; i <= n; i++) {
      const basis = bernstein(n, i, t);
      px += basis * controlPts[i].x;
      py += basis * controlPts[i].y;
    }
    pts.push({ x: px, y: py });
  }
  return pts;
}

function bernstein(n: number, k: number, t: number): number {
  return comb(n, k) * Math.pow(t, k) * Math.pow(1 - t, n - k);
}

function comb(n: number, k: number): number {
  if (k === 0 || k === n) return 1;
  let result = 1;
  for (let i = 0; i < k; i++) {
    result = (result * (n - i)) / (i + 1);
  }
  return result;
}

const INTERIOR_PATH = generateInteriorPath();

const MU_VALUES = [10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.01, 0.001];

export function InteriorPointDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSteps = INTERIOR_PATH.length - 1;
  const simplexTotalSteps = SIMPLEX_PATH.length - 1;

  const simplexStep = useMemo(
    () => Math.min(Math.floor((stepIndex / totalSteps) * simplexTotalSteps), simplexTotalSteps),
    [stepIndex, totalSteps, simplexTotalSteps],
  );

  const muIndex = useMemo(
    () => Math.min(Math.floor((stepIndex / totalSteps) * MU_VALUES.length), MU_VALUES.length - 1),
    [stepIndex, totalSteps],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Feasible polytope fill
    ctx.beginPath();
    ctx.moveTo(POLYTOPE[0].x, POLYTOPE[0].y);
    for (let i = 1; i < POLYTOPE.length; i++) {
      ctx.lineTo(POLYTOPE[i].x, POLYTOPE[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(99, 102, 241, 0.08)';
    ctx.fill();
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Polytope vertices
    for (const v of POLYTOPE) {
      ctx.beginPath();
      ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#818cf8';
      ctx.fill();
    }

    // Simplex path (gray dashed, up to current simplex step)
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(SIMPLEX_PATH[0].x, SIMPLEX_PATH[0].y);
    for (let i = 1; i <= simplexStep; i++) {
      ctx.lineTo(SIMPLEX_PATH[i].x, SIMPLEX_PATH[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Simplex current position
    if (simplexStep > 0) {
      const sp = SIMPLEX_PATH[simplexStep];
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#9ca3af';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Interior point path (indigo solid, up to current step)
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(INTERIOR_PATH[0].x, INTERIOR_PATH[0].y);
    for (let i = 1; i <= stepIndex; i++) {
      ctx.lineTo(INTERIOR_PATH[i].x, INTERIOR_PATH[i].y);
    }
    ctx.stroke();

    // Interior point start marker
    ctx.beginPath();
    ctx.arc(INTERIOR_PATH[0].x, INTERIOR_PATH[0].y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#a5b4fc';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Interior point current position
    const cur = INTERIOR_PATH[stepIndex];
    ctx.beginPath();
    ctx.arc(cur.x, cur.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#6366f1';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Optimal vertex marker
    ctx.beginPath();
    ctx.arc(OPTIMAL.x, OPTIMAL.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('OPT', OPTIMAL.x, OPTIMAL.y - 15);

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText(`Barrier \u03BC = ${MU_VALUES[muIndex]}`, PAD - 30, 28);

    // Legend
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(W - 200, 16, 20, 3);
    ctx.fillStyle = '#c7d2fe';
    ctx.font = '11px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('Interior Point', W - 175, 22);

    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W - 200, 38);
    ctx.lineTo(W - 180, 38);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('Simplex (edges)', W - 175, 42);
  }, [stepIndex, simplexStep, muIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  useEffect(() => {
    if (autoPlay) {
      timerRef.current = setInterval(() => {
        setStepIndex((prev) => {
          if (prev >= totalSteps) {
            setAutoPlay(false);
            return prev;
          }
          return prev + 1;
        });
      }, 80);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [autoPlay, totalSteps]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <ActionButton primary size="default" onClick={() => setAutoPlay(!autoPlay)}>
            {autoPlay ? 'Pause' : stepIndex >= totalSteps ? 'Replay' : 'Auto-Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setStepIndex((prev) => Math.min(prev + 3, totalSteps));
              setAutoPlay(false);
            }}
            size="default"
            disabled={stepIndex >= totalSteps}
          >
            Next Step
          </ActionButton>
          <ActionButton onClick={() => { setStepIndex(0); setAutoPlay(false); }} size="default">
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          The interior point method (solid indigo) curves smoothly through the polytope interior as the barrier parameter decreases. The simplex method (dashed gray) walks along edges. Both converge to the same optimum.
        </p>
      </div>
    </div>
  );
}
