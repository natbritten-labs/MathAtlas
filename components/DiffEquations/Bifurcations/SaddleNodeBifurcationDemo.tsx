'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

interface Particle {
  x: number;
  age: number;
}

export function SaddleNodeBifurcationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const [r, setR] = useState(-1);

  const W = 700;
  const H = 500;
  const diagH = 280;
  const phaseY0 = 310;
  const phaseH = 170;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const pad = { left: 60, right: 30, top: 30, bottom: 20 };
    const rMin = -2, rMax = 2;
    const xMin = -2.5, xMax = 2.5;

    const toR = (rv: number) =>
      pad.left + ((rv - rMin) / (rMax - rMin)) * (W - pad.left - pad.right);
    const toX = (xv: number) =>
      pad.top + ((xMax - xv) / (xMax - xMin)) * (diagH - pad.top - pad.bottom);

    // --- Bifurcation Diagram ---
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Saddle-Node Bifurcation: dx/dt = r + x\u00B2', W / 2, 18);

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, toX(0));
    ctx.lineTo(W - pad.right, toX(0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toR(0), pad.top);
    ctx.lineTo(toR(0), diagH - pad.bottom);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('r', W - pad.right + 15, toX(0) + 4);
    ctx.save();
    ctx.translate(15, (pad.top + diagH - pad.bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('x*', 0, 0);
    ctx.restore();

    // Grid lines
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let rv = -2; rv <= 2; rv += 1) {
      const cx = toR(rv);
      ctx.beginPath();
      ctx.moveTo(cx, pad.top);
      ctx.lineTo(cx, diagH - pad.bottom);
      ctx.stroke();
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(rv), cx, diagH - pad.bottom + 14);
    }
    for (let xv = -2; xv <= 2; xv += 1) {
      if (xv === 0) continue;
      const cy = toX(xv);
      ctx.beginPath();
      ctx.moveTo(pad.left, cy);
      ctx.lineTo(W - pad.right, cy);
      ctx.stroke();
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(xv), pad.left - 6, cy + 3);
    }

    // Draw bifurcation curves: for r < 0, x* = +/- sqrt(-r)
    // Stable branch: x* = -sqrt(-r) (lower), Unstable: x* = +sqrt(-r) (upper)
    // f'(x*) = 2x*, stable if 2x* < 0 i.e. x* < 0
    const steps = 400;
    // Stable branch (solid)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= steps; i++) {
      const rv = rMin + (i / steps) * (0 - rMin);
      const xv = -Math.sqrt(Math.max(0, -rv));
      const cx = toR(rv);
      const cy = toX(xv);
      if (!started) { ctx.moveTo(cx, cy); started = true; } else { ctx.lineTo(cx, cy); }
    }
    ctx.stroke();

    // Unstable branch (dashed)
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    started = false;
    for (let i = 0; i <= steps; i++) {
      const rv = rMin + (i / steps) * (0 - rMin);
      const xv = Math.sqrt(Math.max(0, -rv));
      const cx = toR(rv);
      const cy = toX(xv);
      if (!started) { ctx.moveTo(cx, cy); started = true; } else { ctx.lineTo(cx, cy); }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Bifurcation point
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(toR(0), toX(0), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('bifurcation point', toR(0) + 10, toX(0) - 8);

    // Legend
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(W - pad.right - 130, pad.top + 5, 14, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('stable', W - pad.right - 112, pad.top + 10);

    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(W - pad.right - 130, pad.top + 22);
    ctx.lineTo(W - pad.right - 116, pad.top + 22);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('unstable', W - pad.right - 112, pad.top + 26);

    // Current r indicator line
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(toR(r), pad.top);
    ctx.lineTo(toR(r), diagH - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Current equilibria dots on diagram
    if (r < 0) {
      const sq = Math.sqrt(-r);
      // stable
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(toR(r), toX(-sq), 5, 0, Math.PI * 2);
      ctx.fill();
      // unstable
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(toR(r), toX(sq), 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (Math.abs(r) < 0.05) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(toR(r), toX(0), 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- Phase Line / f(x) plot ---
    const plLeft = pad.left;
    const plRight = W - pad.right;
    const plXmin = -2.5, plXmax = 2.5;
    const fMax = 4;

    const toPLx = (xv: number) =>
      plLeft + ((xv - plXmin) / (plXmax - plXmin)) * (plRight - plLeft);
    const toPLy = (fv: number) =>
      phaseY0 + phaseH / 2 - (fv / fMax) * (phaseH / 2 - 10);

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, phaseY0 - 15);
    ctx.lineTo(W, phaseY0 - 15);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Phase line: f(x) = ${r.toFixed(2)} + x\u00B2`, W / 2, phaseY0 + 2);

    // Axes for phase line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    const zeroFy = toPLy(0);
    ctx.beginPath();
    ctx.moveTo(plLeft, zeroFy);
    ctx.lineTo(plRight, zeroFy);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('f(x)', plLeft - 5, phaseY0 + 20);
    ctx.textAlign = 'center';
    ctx.fillText('x', plRight + 12, zeroFy + 4);

    // f(x) curve
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    started = false;
    for (let i = 0; i <= 300; i++) {
      const xv = plXmin + (i / 300) * (plXmax - plXmin);
      const fv = r + xv * xv;
      const cx = toPLx(xv);
      const cy = toPLy(fv);
      if (cy < phaseY0 + 8 || cy > phaseY0 + phaseH - 5) {
        if (started) { ctx.stroke(); ctx.beginPath(); started = false; }
        continue;
      }
      if (!started) { ctx.moveTo(cx, cy); started = true; } else { ctx.lineTo(cx, cy); }
    }
    ctx.stroke();

    // Equilibria on phase line
    if (r < 0) {
      const sq = Math.sqrt(-r);
      // Stable (filled)
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(toPLx(-sq), zeroFy, 6, 0, Math.PI * 2);
      ctx.fill();
      // Unstable (hollow)
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toPLx(sq), zeroFy, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (Math.abs(r) < 0.05) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(toPLx(0), zeroFy, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flow arrows on phase line
    const arrowPositions: number[] = [];
    for (let xv = plXmin + 0.3; xv < plXmax; xv += 0.5) {
      arrowPositions.push(xv);
    }

    for (const xv of arrowPositions) {
      const fv = r + xv * xv;
      if (Math.abs(fv) < 0.05) continue;
      const dir = fv > 0 ? 1 : -1;
      const cx = toPLx(xv);
      const arrLen = 8;
      ctx.strokeStyle = fv > 0 ? 'rgba(34,211,238,0.6)' : 'rgba(248,113,113,0.6)';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - dir * arrLen, zeroFy);
      ctx.lineTo(cx + dir * arrLen, zeroFy);
      ctx.stroke();
      // arrowhead
      ctx.beginPath();
      ctx.moveTo(cx + dir * arrLen, zeroFy);
      ctx.lineTo(cx + dir * (arrLen - 4), zeroFy - 3);
      ctx.lineTo(cx + dir * (arrLen - 4), zeroFy + 3);
      ctx.closePath();
      ctx.fill();
    }

    // Animate particles
    const dt = 0.02;
    const particles = particlesRef.current;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      const fv = r + p.x * p.x;
      p.x += fv * dt;
      p.age += 1;
      if (p.x < plXmin - 0.5 || p.x > plXmax + 0.5 || p.age > 400) {
        particles.splice(i, 1);
        continue;
      }
      const cx = toPLx(p.x);
      const alpha = Math.max(0, 1 - p.age / 400);
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
      ctx.beginPath();
      ctx.arc(cx, zeroFy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spawn new particles periodically
    if (Math.random() < 0.15) {
      const xv = plXmin + Math.random() * (plXmax - plXmin);
      particles.push({ x: xv, age: 0 });
    }

    animRef.current = requestAnimationFrame(draw);
  }, [r]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
  }, []);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Parameter r = {r.toFixed(2)}
            </label>
            <RangeInput
              min={-2}
              max={2}
              step={0.01}
              value={r}
              onChange={(e) => setR(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
              <span>-2</span>
              <span>0</span>
              <span>2</span>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          For r &lt; 0, two equilibria exist (one stable, one unstable). At r = 0 they collide
          in a saddle-node bifurcation. For r &gt; 0, no equilibria remain and all solutions escape.
        </p>
      </div>
    </div>
  );
}
