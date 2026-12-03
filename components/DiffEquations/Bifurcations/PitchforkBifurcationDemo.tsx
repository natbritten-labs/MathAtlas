'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Particle {
  x: number;
  age: number;
}

export function PitchforkBifurcationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const [r, setR] = useState(0.5);
  const [isSupercritical, setIsSupercritical] = useState(true);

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

    const toRc = (rv: number) =>
      pad.left + ((rv - rMin) / (rMax - rMin)) * (W - pad.left - pad.right);
    const toXc = (xv: number) =>
      pad.top + ((xMax - xv) / (xMax - xMin)) * (diagH - pad.top - pad.bottom);

    const typeLabel = isSupercritical ? 'Supercritical' : 'Subcritical';
    const formula = isSupercritical ? 'dx/dt = rx - x\u00B3' : 'dx/dt = rx + x\u00B3';

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${typeLabel} Pitchfork Bifurcation: ${formula}`, W / 2, 18);

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let rv = -2; rv <= 2; rv += 1) {
      const cx = toRc(rv);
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
      const cy = toXc(xv);
      ctx.beginPath();
      ctx.moveTo(pad.left, cy);
      ctx.lineTo(W - pad.right, cy);
      ctx.stroke();
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(xv), pad.left - 6, cy + 3);
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, toXc(0));
    ctx.lineTo(W - pad.right, toXc(0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toRc(0), pad.top);
    ctx.lineTo(toRc(0), diagH - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('r', W - pad.right + 15, toXc(0) + 4);
    ctx.save();
    ctx.translate(15, (pad.top + diagH - pad.bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('x*', 0, 0);
    ctx.restore();

    const steps = 400;

    if (isSupercritical) {
      // x* = 0 for all r: stable for r < 0, unstable for r > 0
      // r < 0: x*=0 stable (solid cyan)
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(toRc(rMin), toXc(0));
      ctx.lineTo(toRc(0), toXc(0));
      ctx.stroke();

      // r > 0: x*=0 unstable (dashed red)
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toRc(0), toXc(0));
      ctx.lineTo(toRc(rMax), toXc(0));
      ctx.stroke();
      ctx.setLineDash([]);

      // Branches for r > 0: x* = +/- sqrt(r), both stable
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      for (const sgn of [1, -1]) {
        ctx.beginPath();
        let s = false;
        for (let i = 0; i <= steps; i++) {
          const rv = (i / steps) * rMax;
          const xv = sgn * Math.sqrt(rv);
          const cx = toRc(rv);
          const cy = toXc(xv);
          if (!s) { ctx.moveTo(cx, cy); s = true; } else { ctx.lineTo(cx, cy); }
        }
        ctx.stroke();
      }
    } else {
      // Subcritical: rx + x^3
      // x* = 0 for all r: stable for r < 0, unstable for r > 0
      // Wait -- subcritical pitchfork: f'(0) = r, so x*=0 unstable when r > 0
      // But branches x* = +/- sqrt(-r) exist for r < 0, and they are unstable
      // x*=0 stable for r < 0, unstable for r > 0

      // r < 0: x*=0 stable
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(toRc(rMin), toXc(0));
      ctx.lineTo(toRc(0), toXc(0));
      ctx.stroke();

      // r > 0: x*=0 unstable
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toRc(0), toXc(0));
      ctx.lineTo(toRc(rMax), toXc(0));
      ctx.stroke();
      ctx.setLineDash([]);

      // Branches for r < 0: x* = +/- sqrt(-r), both unstable
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      for (const sgn of [1, -1]) {
        ctx.beginPath();
        let s = false;
        for (let i = 0; i <= steps; i++) {
          const rv = rMin + (i / steps) * (0 - rMin);
          const xv = sgn * Math.sqrt(-rv);
          const cx = toRc(rv);
          const cy = toXc(xv);
          if (!s) { ctx.moveTo(cx, cy); s = true; } else { ctx.lineTo(cx, cy); }
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Bifurcation point
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(toRc(0), toXc(0), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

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

    // Current r line
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(toRc(r), pad.top);
    ctx.lineTo(toRc(r), diagH - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Current equilibria on diagram
    ctx.fillStyle = '#22d3ee';
    if (isSupercritical) {
      if (r <= 0) {
        ctx.beginPath();
        ctx.arc(toRc(r), toXc(0), 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // unstable origin
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(toRc(r), toXc(0), 5, 0, Math.PI * 2);
        ctx.stroke();
        // stable branches
        const sq = Math.sqrt(r);
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(toRc(r), toXc(sq), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(toRc(r), toXc(-sq), 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      if (r >= 0) {
        if (r === 0) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(toRc(r), toXc(0), 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(toRc(r), toXc(0), 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // stable origin
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(toRc(r), toXc(0), 5, 0, Math.PI * 2);
        ctx.fill();
        // unstable branches
        const sq = Math.sqrt(-r);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(toRc(r), toXc(sq), 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(toRc(r), toXc(-sq), 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // --- Phase Line ---
    const plLeft = pad.left;
    const plRight = W - pad.right;
    const plXmin = -2.5, plXmax = 2.5;
    const fMaxVal = 4;

    const toPLx = (xv: number) =>
      plLeft + ((xv - plXmin) / (plXmax - plXmin)) * (plRight - plLeft);
    const toPLy = (fv: number) =>
      phaseY0 + phaseH / 2 - (fv / fMaxVal) * (phaseH / 2 - 10);

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, phaseY0 - 15);
    ctx.lineTo(W, phaseY0 - 15);
    ctx.stroke();

    const fLabel = isSupercritical
      ? `f(x) = ${r.toFixed(2)}x - x\u00B3`
      : `f(x) = ${r.toFixed(2)}x + x\u00B3`;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Phase line: ${fLabel}`, W / 2, phaseY0 + 2);

    // Phase line axis
    const zeroFy = toPLy(0);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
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
    const fOfX = (xv: number) => isSupercritical ? r * xv - xv * xv * xv : r * xv + xv * xv * xv;

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 300; i++) {
      const xv = plXmin + (i / 300) * (plXmax - plXmin);
      const fv = fOfX(xv);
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
    const eqs: { x: number; stable: boolean }[] = [];
    if (isSupercritical) {
      if (r <= 0) {
        eqs.push({ x: 0, stable: true });
      } else {
        eqs.push({ x: 0, stable: false });
        eqs.push({ x: Math.sqrt(r), stable: true });
        eqs.push({ x: -Math.sqrt(r), stable: true });
      }
    } else {
      if (r >= 0) {
        eqs.push({ x: 0, stable: r < 0 });
      } else {
        eqs.push({ x: 0, stable: true });
        eqs.push({ x: Math.sqrt(-r), stable: false });
        eqs.push({ x: -Math.sqrt(-r), stable: false });
      }
    }

    for (const eq of eqs) {
      if (eq.stable) {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(toPLx(eq.x), zeroFy, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(toPLx(eq.x), zeroFy, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Flow arrows
    for (let xv = plXmin + 0.3; xv < plXmax; xv += 0.5) {
      const fv = fOfX(xv);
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
      const fv = fOfX(p.x);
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

    if (Math.random() < 0.15) {
      particles.push({ x: plXmin + Math.random() * (plXmax - plXmin), age: 0 });
    }

    animRef.current = requestAnimationFrame(draw);
  }, [r, isSupercritical]);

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
          <ActionButton
            primary
            tone="blue"
            size="default"
            onClick={() => setIsSupercritical(!isSupercritical)}
          >
            {isSupercritical ? 'Switch to Subcritical' : 'Switch to Supercritical'}
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          {isSupercritical
            ? 'Supercritical: for r < 0 the origin is stable. At r = 0 the origin loses stability and two new stable branches emerge.'
            : 'Subcritical: for r < 0 the origin is stable but two unstable branches exist. At r = 0 they collide with the origin, which becomes unstable.'}
        </p>
      </div>
    </div>
  );
}
