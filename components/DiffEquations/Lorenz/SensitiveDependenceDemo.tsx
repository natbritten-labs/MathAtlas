'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

interface Point3D {
  x: number;
  y: number;
  z: number;
}

const SIGMA = 10;
const RHO = 28;
const BETA = 8 / 3;
const DT = 0.005;

function lorenzStep(p: Point3D): Point3D {
  const dx = SIGMA * (p.y - p.x);
  const dy = p.x * (RHO - p.z) - p.y;
  const dz = p.x * p.y - BETA * p.z;
  return {
    x: p.x + dx * DT,
    y: p.y + dy * DT,
    z: p.z + dz * DT,
  };
}

function dist(a: Point3D, b: Point3D): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}

export function SensitiveDependenceDemo() {
  const canvas3DRef = useRef<HTMLCanvasElement>(null);
  const canvasDistRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const trail1Ref = useRef<Point3D[]>([]);
  const trail2Ref = useRef<Point3D[]>([]);
  const distancesRef = useRef<number[]>([]);
  const angleRef = useRef(0);

  const [perturbation, setPerturbation] = useState(-3); // log10
  const [, setTick] = useState(0);

  const W = 700;
  const H3D = 400;
  const HDist = 200;

  const reset = useCallback(() => {
    const eps = Math.pow(10, perturbation);
    trail1Ref.current = [{ x: 1, y: 1, z: 1 }];
    trail2Ref.current = [{ x: 1 + eps, y: 1, z: 1 }];
    distancesRef.current = [eps];
    angleRef.current = 0;
    setTick((t) => t + 1);
  }, [perturbation]);

  useEffect(() => {
    reset();
  }, [reset]);

  const project = useCallback(
    (p: Point3D, ay: number): [number, number] => {
      const cosY = Math.cos(ay);
      const sinY = Math.sin(ay);
      const ax = -0.3;
      const cosX = Math.cos(ax);
      const sinX = Math.sin(ax);
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      const y2 = p.y * cosX - z1 * sinX;
      const scale = 7;
      return [W / 2 + x1 * scale, H3D / 2 - y2 * scale];
    },
    [],
  );

  const draw = useCallback(() => {
    // 3D view
    const c3d = canvas3DRef.current;
    const cDist = canvasDistRef.current;
    if (!c3d || !cDist) return;
    const ctx3d = c3d.getContext('2d');
    const ctxDist = cDist.getContext('2d');
    if (!ctx3d || !ctxDist) return;

    // Integrate
    const stepsPerFrame = 6;
    for (let s = 0; s < stepsPerFrame; s++) {
      const t1 = trail1Ref.current;
      const t2 = trail2Ref.current;
      const next1 = lorenzStep(t1[t1.length - 1]);
      const next2 = lorenzStep(t2[t2.length - 1]);
      t1.push(next1);
      t2.push(next2);
      distancesRef.current.push(dist(next1, next2));
      // Keep reasonable length
      if (t1.length > 6000) {
        t1.shift();
        t2.shift();
      }
    }

    angleRef.current += 0.002;
    const ay = 0.8 + angleRef.current * 0.3;

    // --- Draw 3D canvas ---
    const dpr = window.devicePixelRatio || 1;
    if (c3d.width !== W * dpr) {
      c3d.width = W * dpr;
      c3d.height = H3D * dpr;
      ctx3d.scale(dpr, dpr);
    }

    ctx3d.fillStyle = '#0a0a1a';
    ctx3d.fillRect(0, 0, W, H3D);

    // Draw trail 1 (cyan)
    const t1 = trail1Ref.current;
    const t2 = trail2Ref.current;

    const drawTrail = (trail: Point3D[], color: string) => {
      if (trail.length < 2) return;
      const startI = Math.max(0, trail.length - 3000);
      for (let i = startI + 1; i < trail.length; i++) {
        const alpha = ((i - startI) / (trail.length - startI)) * 0.8 + 0.1;
        ctx3d.strokeStyle = color.replace('A)', `${alpha})`);
        ctx3d.lineWidth = 1 + alpha;
        ctx3d.beginPath();
        const [x1, y1] = project(trail[i - 1], ay);
        const [x2, y2] = project(trail[i], ay);
        ctx3d.moveTo(x1, y1);
        ctx3d.lineTo(x2, y2);
        ctx3d.stroke();
      }
    };

    drawTrail(t1, 'rgba(34, 211, 238, A)');
    drawTrail(t2, 'rgba(251, 146, 60, A)');

    // Heads
    if (t1.length > 0) {
      const [hx, hy] = project(t1[t1.length - 1], ay);
      ctx3d.fillStyle = '#22d3ee';
      ctx3d.beginPath();
      ctx3d.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx3d.fill();
    }
    if (t2.length > 0) {
      const [hx, hy] = project(t2[t2.length - 1], ay);
      ctx3d.fillStyle = '#fb923c';
      ctx3d.beginPath();
      ctx3d.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx3d.fill();
    }

    // Labels
    ctx3d.fillStyle = '#e2e8f0';
    ctx3d.font = '13px sans-serif';
    ctx3d.textAlign = 'center';
    ctx3d.fillText('Sensitive Dependence on Initial Conditions', W / 2, 20);

    ctx3d.font = '11px monospace';
    ctx3d.textAlign = 'left';
    ctx3d.fillStyle = '#22d3ee';
    ctx3d.fillText('IC1: (1, 1, 1)', 12, H3D - 28);
    ctx3d.fillStyle = '#fb923c';
    const eps = Math.pow(10, perturbation);
    ctx3d.fillText(`IC2: (${(1 + eps).toFixed(6)}, 1, 1)`, 12, H3D - 12);

    // --- Draw distance plot ---
    if (cDist.width !== W * dpr) {
      cDist.width = W * dpr;
      cDist.height = HDist * dpr;
      ctxDist.scale(dpr, dpr);
    }

    ctxDist.fillStyle = '#0a0a1a';
    ctxDist.fillRect(0, 0, W, HDist);

    const dists = distancesRef.current;
    const pad = { left: 60, right: 20, top: 24, bottom: 28 };
    const plotW = W - pad.left - pad.right;
    const plotH = HDist - pad.top - pad.bottom;

    // Axes
    ctxDist.strokeStyle = '#334155';
    ctxDist.lineWidth = 1;
    ctxDist.beginPath();
    ctxDist.moveTo(pad.left, pad.top);
    ctxDist.lineTo(pad.left, HDist - pad.bottom);
    ctxDist.lineTo(W - pad.right, HDist - pad.bottom);
    ctxDist.stroke();

    // Labels
    ctxDist.fillStyle = '#64748b';
    ctxDist.font = '10px monospace';
    ctxDist.textAlign = 'center';
    ctxDist.fillText('time steps', W / 2, HDist - 4);
    ctxDist.save();
    ctxDist.translate(14, HDist / 2);
    ctxDist.rotate(-Math.PI / 2);
    ctxDist.fillText('|X\u2081 - X\u2082|', 0, 0);
    ctxDist.restore();

    ctxDist.fillStyle = '#e2e8f0';
    ctxDist.font = '11px sans-serif';
    ctxDist.textAlign = 'center';
    ctxDist.fillText('Trajectory Divergence (log scale)', W / 2, 16);

    if (dists.length > 1) {
      // Use log scale for distance
      const logDists = dists.map((d) => Math.log10(Math.max(d, 1e-12)));
      const minLog = Math.min(-6, Math.min(...logDists.slice(0, 100)));
      const maxLog = Math.max(2, Math.max(...logDists));
      const range = maxLog - minLog || 1;

      // Grid lines
      ctxDist.strokeStyle = '#1a1a2e';
      ctxDist.lineWidth = 0.5;
      for (let l = Math.ceil(minLog); l <= Math.floor(maxLog); l++) {
        const gy = pad.top + plotH * (1 - (l - minLog) / range);
        ctxDist.beginPath();
        ctxDist.moveTo(pad.left, gy);
        ctxDist.lineTo(W - pad.right, gy);
        ctxDist.stroke();
        ctxDist.fillStyle = '#64748b';
        ctxDist.font = '9px monospace';
        ctxDist.textAlign = 'right';
        fillMathText(ctxDist, `10^${l}`, pad.left - 4, gy + 3);
      }

      // Plot
      ctxDist.strokeStyle = '#f472b6';
      ctxDist.lineWidth = 1.5;
      ctxDist.beginPath();
      for (let i = 0; i < dists.length; i++) {
        const px = pad.left + (i / (dists.length - 1)) * plotW;
        const py = pad.top + plotH * (1 - (logDists[i] - minLog) / range);
        if (i === 0) ctxDist.moveTo(px, py);
        else ctxDist.lineTo(px, py);
      }
      ctxDist.stroke();
    }
  }, [perturbation, project]);

  useEffect(() => {
    let running = true;
    const animate = () => {
      if (!running) return;
      draw();
      animRef.current = requestAnimationFrame(animate);
    };
    animate();
    return () => {
      running = false;
      cancelAnimationFrame(animRef.current);
    };
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvas3DRef}
        style={{ width: W, height: H3D, maxWidth: '100%' }}
        className="w-full"
      />
      <canvas
        ref={canvasDistRef}
        style={{ width: W, height: HDist, maxWidth: '100%' }}
        className="w-full border-t border-border"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Initial perturbation: 10<sup>{perturbation.toFixed(1)}</sup>
            </label>
            <RangeInput
              min={-6}
              max={-1}
              step={0.5}
              value={perturbation}
              onChange={(e) => setPerturbation(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <ActionButton primary tone="blue" size="default" onClick={reset}>
            Reset
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          Two trajectories start from nearly identical points (differing by 10<sup>{perturbation.toFixed(1)}</sup> in x).
          They track each other initially, then diverge exponentially -- the hallmark of chaos.
          The pink curve below shows the distance between the two trajectories on a log scale.
        </p>
      </div>
    </div>
  );
}
