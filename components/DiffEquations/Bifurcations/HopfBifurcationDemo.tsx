'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Trajectory {
  x: number;
  y: number;
  trail: { x: number; y: number }[];
}

export function HopfBifurcationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const trajRef = useRef<Trajectory[]>([]);
  const [mu, setMu] = useState(0.5);
  const initializedMu = useRef<number | null>(null);

  const PW = 500;
  const PH = 500;
  const BH = 200;
  const W = PW;
  const H = PH + BH;
  const omega = 1;

  const initTrajectories = useCallback((muVal: number) => {
    const trajs: Trajectory[] = [];
    // Inner trajectories
    const rInner = muVal > 0 ? Math.sqrt(muVal) * 0.3 : 0.3;
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      trajs.push({
        x: rInner * Math.cos(angle),
        y: rInner * Math.sin(angle),
        trail: [],
      });
    }
    // Outer trajectories
    const rOuter = muVal > 0 ? Math.sqrt(muVal) * 1.8 : 1.5;
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      trajs.push({
        x: rOuter * Math.cos(angle),
        y: rOuter * Math.sin(angle),
        trail: [],
      });
    }
    trajRef.current = trajs;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const pad = 40;
    const viewR = 2.5;

    const toX = (x: number) => pad + ((x + viewR) / (2 * viewR)) * (PW - 2 * pad);
    const toY = (y: number) => pad + ((viewR - y) / (2 * viewR)) * (PH - 2 * pad);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Hopf Bifurcation: Phase Portrait', W / 2, 18);

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let v = -2; v <= 2; v++) {
      ctx.beginPath();
      ctx.moveTo(toX(v), pad);
      ctx.lineTo(toX(v), PH - pad);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad, toY(v));
      ctx.lineTo(PW - pad, toY(v));
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toX(0), pad);
    ctx.lineTo(toX(0), PH - pad);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pad, toY(0));
    ctx.lineTo(PW - pad, toY(0));
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x', PW - pad + 15, toY(0) + 4);
    ctx.fillText('y', toX(0) + 4, pad - 8);

    // Limit cycle
    if (mu > 0) {
      const lcR = Math.sqrt(mu);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), (lcR / (2 * viewR)) * (PW - 2 * pad), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#22d3ee';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`r = ${lcR.toFixed(2)}`, toX(0) + (lcR / (2 * viewR)) * (PW - 2 * pad) + 5, toY(0) - 5);
    }

    // Origin marker
    if (mu <= 0) {
      // Stable (filled)
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Unstable (hollow)
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Update and draw trajectories
    const dt = 0.016;
    const substeps = 4;
    const sdt = dt / substeps;
    const maxTrail = 120;

    for (const traj of trajRef.current) {
      for (let s = 0; s < substeps; s++) {
        const x = traj.x;
        const y = traj.y;
        const rr = Math.sqrt(x * x + y * y);

        // dx/dt = mu*x - omega*y - x*(x^2+y^2)
        // dy/dt = omega*x + mu*y - y*(x^2+y^2)
        let dxdt: number, dydt: number;
        if (rr < 1e-8) {
          dxdt = 0;
          dydt = 0;
        } else {
          dxdt = mu * x - omega * y - x * (x * x + y * y);
          dydt = omega * x + mu * y - y * (x * x + y * y);
        }

        traj.x += dxdt * sdt;
        traj.y += dydt * sdt;
      }

      traj.trail.push({ x: traj.x, y: traj.y });
      if (traj.trail.length > maxTrail) {
        traj.trail.shift();
      }

      // Draw trail
      if (traj.trail.length > 1) {
        for (let i = 1; i < traj.trail.length; i++) {
          const alpha = (i / traj.trail.length) * 0.7;
          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(toX(traj.trail[i - 1].x), toY(traj.trail[i - 1].y));
          ctx.lineTo(toX(traj.trail[i].x), toY(traj.trail[i].y));
          ctx.stroke();
        }
      }

      // Draw head
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(toX(traj.x), toY(traj.y), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Status text
    ctx.fillStyle = mu <= 0 ? '#22d3ee' : '#f87171';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    const statusText = mu <= 0 ? 'Stable spiral (origin is attractor)' : 'Limit cycle (origin unstable)';
    ctx.fillText(statusText, PW - pad, pad - 5);

    // --- Bifurcation diagram below ---
    const bY0 = PH + 10;
    const bPad = { left: 60, right: 30, top: 30, bottom: 25 };
    const muMin = -1, muMax = 2;
    const ampMax = 1.8;

    const toMu = (mv: number) =>
      bPad.left + ((mv - muMin) / (muMax - muMin)) * (W - bPad.left - bPad.right);
    const toAmp = (av: number) =>
      bY0 + bPad.top + ((ampMax - av) / ampMax) * (BH - bPad.top - bPad.bottom);

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, PH);
    ctx.lineTo(W, PH);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Bifurcation Diagram: amplitude vs \u03BC', W / 2, bY0 + 15);

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bPad.left, toAmp(0));
    ctx.lineTo(W - bPad.right, toAmp(0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toMu(0), bY0 + bPad.top);
    ctx.lineTo(toMu(0), bY0 + BH - bPad.bottom);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u03BC', W - bPad.right + 12, toAmp(0) + 4);
    ctx.textAlign = 'right';
    ctx.fillText('r*', bPad.left - 8, bY0 + bPad.top + 10);

    // Tick marks
    for (let mv = -1; mv <= 2; mv += 0.5) {
      const cx = toMu(mv);
      ctx.fillStyle = '#6b7280';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(mv.toFixed(1), cx, toAmp(0) + 14);
    }

    // mu < 0: amplitude = 0 (stable origin) -- solid cyan on x-axis
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(toMu(muMin), toAmp(0));
    ctx.lineTo(toMu(0), toAmp(0));
    ctx.stroke();

    // mu > 0: amplitude = sqrt(mu) -- solid cyan
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 200; i++) {
      const mv = (i / 200) * muMax;
      const av = Math.sqrt(mv);
      const cx = toMu(mv);
      const cy = toAmp(av);
      if (!started) { ctx.moveTo(cx, cy); started = true; } else { ctx.lineTo(cx, cy); }
    }
    ctx.stroke();

    // mu > 0: unstable origin on x-axis (dashed red)
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(toMu(0), toAmp(0));
    ctx.lineTo(toMu(muMax), toAmp(0));
    ctx.stroke();
    ctx.setLineDash([]);

    // Bifurcation point
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(toMu(0), toAmp(0), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Current mu indicator
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(toMu(mu), bY0 + bPad.top);
    ctx.lineTo(toMu(mu), bY0 + BH - bPad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Current amplitude dot
    const currentAmp = mu > 0 ? Math.sqrt(mu) : 0;
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(toMu(mu), toAmp(currentAmp), 5, 0, Math.PI * 2);
    ctx.fill();

    animRef.current = requestAnimationFrame(draw);
  }, [mu]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
  }, []);

  // Re-init trajectories when mu changes significantly
  useEffect(() => {
    if (initializedMu.current === null || Math.abs(mu - initializedMu.current) > 0.3) {
      initTrajectories(mu);
      initializedMu.current = mu;
    }
  }, [mu, initTrajectories]);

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
              Parameter {'\u03BC'} = {mu.toFixed(2)}
            </label>
            <RangeInput
              min={-1}
              max={2}
              step={0.01}
              value={mu}
              onChange={(e) => setMu(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
              <span>-1</span>
              <span>0</span>
              <span>2</span>
            </div>
          </div>
          <ActionButton primary tone="blue" size="default" onClick={() => initTrajectories(mu)}>
            Reset Trajectories
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          For {'\u03BC'} &lt; 0 the origin is a stable spiral. At {'\u03BC'} = 0 a Hopf bifurcation occurs:
          the origin becomes unstable and a stable limit cycle of radius {'\u221A\u03BC'} is born.
          Trajectories inside and outside the cycle converge onto it.
        </p>
      </div>
    </div>
  );
}
