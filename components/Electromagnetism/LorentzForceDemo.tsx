'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface ParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function LorentzForceDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particleRef = useRef<ParticleState>({ x: 0, y: 0, vx: 0, vy: 0 });
  const trailRef = useRef<{ x: number; y: number }[]>([]);
  const timeRef = useRef(0);

  const [chargeSign, setChargeSign] = useState<1 | -1>(1);
  const [speed, setSpeed] = useState(3);
  const [fieldB, setFieldB] = useState(2);
  const [eFieldOn, setEFieldOn] = useState(false);
  const [running, setRunning] = useState(false);

  const W = 700;
  const H = 500;
  const centerY = H / 2;
  const mass = 1;

  const resetParticle = useCallback(() => {
    particleRef.current = { x: 100, y: centerY, vx: speed * 30, vy: 0 };
    trailRef.current = [];
    timeRef.current = 0;
  }, [speed, centerY]);

  useEffect(() => { resetParticle(); }, [resetParticle]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const p = particleRef.current;
    const trail = trailRef.current;
    const q = chargeSign;
    const B = fieldB;
    const dt = 0.15;

    // Physics update
    if (running) {
      // F = qv x B with B into the page, in canvas coords (x right, y down,
      // z into screen): F_x = q*vy*B, F_y = -q*vx*B
      const Fx = q * p.vy * B + (eFieldOn ? q * 20 : 0);
      const Fy = -q * p.vx * B;

      p.vx += (Fx / mass) * dt;
      p.vy += (Fy / mass) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      timeRef.current += dt;

      trail.push({ x: p.x, y: p.y });
      if (trail.length > 800) trail.shift();

      // Wrap around if particle goes far off screen
      if (p.x < -100 || p.x > W + 100 || p.y < -100 || p.y > H + 100) {
        resetParticle();
        setRunning(true);
      }
    }

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Draw B-field indicators (crosses for into page)
    ctx.fillStyle = 'rgba(100, 116, 139, 0.3)';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let gx = 40; gx < W; gx += 50) {
      for (let gy = 40; gy < H; gy += 50) {
        ctx.fillText('\u00D7', gx, gy);
      }
    }

    // B-field label
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('B into page (\u2297)', W - 20, 10);

    // E-field arrows if enabled
    if (eFieldOn) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
      ctx.lineWidth = 1;
      for (let gy = 60; gy < H; gy += 60) {
        ctx.beginPath();
        ctx.moveTo(30, gy);
        ctx.lineTo(80, gy);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(80, gy);
        ctx.lineTo(72, gy - 4);
        ctx.moveTo(80, gy);
        ctx.lineTo(72, gy + 4);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('E \u2192', 10, 30);
    }

    // Draw trail
    if (trail.length > 1) {
      ctx.strokeStyle = chargeSign > 0 ? 'rgba(168, 85, 247, 0.5)' : 'rgba(59, 130, 246, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(trail[0].x, trail[0].y);
      for (let i = 1; i < trail.length; i++) {
        ctx.lineTo(trail[i].x, trail[i].y);
      }
      ctx.stroke();
    }

    // Draw particle
    const pColor = chargeSign > 0 ? '#a855f7' : '#3b82f6';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = pColor;
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(chargeSign > 0 ? '+' : '\u2212', p.x, p.y);

    // Draw velocity vector
    const vMag = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (vMag > 0.1 && running) {
      const vScale = 2;
      const vEndX = p.x + (p.vx / vMag) * 25 * vScale;
      const vEndY = p.y + (p.vy / vMag) * 25 * vScale;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(vEndX, vEndY);
      ctx.stroke();
      // Arrowhead
      const vnx = p.vx / vMag;
      const vny = p.vy / vMag;
      ctx.beginPath();
      ctx.moveTo(vEndX, vEndY);
      ctx.lineTo(vEndX - vnx * 8 - vny * 4, vEndY - vny * 8 + vnx * 4);
      ctx.moveTo(vEndX, vEndY);
      ctx.lineTo(vEndX - vnx * 8 + vny * 4, vEndY - vny * 8 - vnx * 4);
      ctx.stroke();

      // Force vector F = qv x B
      const Fx = q * p.vy * B + (eFieldOn ? q * 20 : 0);
      const Fy = -q * p.vx * B;
      const fMag = Math.sqrt(Fx * Fx + Fy * Fy);
      if (fMag > 0.1) {
        const fScale = 1.5;
        const fEndX = p.x + (Fx / fMag) * 20 * fScale;
        const fEndY = p.y + (Fy / fMag) * 20 * fScale;
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(fEndX, fEndY);
        ctx.stroke();
        const fnx = Fx / fMag;
        const fny = Fy / fMag;
        ctx.beginPath();
        ctx.moveTo(fEndX, fEndY);
        ctx.lineTo(fEndX - fnx * 8 - fny * 4, fEndY - fny * 8 + fnx * 4);
        ctx.moveTo(fEndX, fEndY);
        ctx.lineTo(fEndX - fnx * 8 + fny * 4, fEndY - fny * 8 - fnx * 4);
        ctx.stroke();
      }
    }

    // Legend
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('\u2014 v (velocity)', 20, H - 55);
    ctx.fillStyle = '#f97316';
    ctx.fillText('\u2014 F (Lorentz force)', 20, H - 38);

    // Cyclotron radius
    const rCyclotron = vMag > 0.1 && B > 0.01 ? (mass * vMag) / (Math.abs(q) * B) : 0;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('F = qv \u00D7 B', W / 2, 15);
    if (rCyclotron > 0) {
      ctx.fillStyle = '#a78bfa';
      ctx.font = '11px monospace';
      ctx.fillText(`r = mv/(qB) = ${rCyclotron.toFixed(1)} px`, W / 2, 34);
    }
  }, [chargeSign, speed, fieldB, eFieldOn, running, resetParticle]);

  // Animation loop
  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} width={W} height={H} style={{ maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <ActionButton
            primary
            size="default"
            onClick={() => { resetParticle(); setRunning(true); }}
          >
            {running ? 'Restart' : 'Launch'}
          </ActionButton>
          <ActionButton onClick={() => setRunning(r => !r)} size="default">
            {running ? 'Pause' : 'Resume'}
          </ActionButton>
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm text-muted-foreground">Charge:</span>
            <ToggleButton
              pressed={chargeSign === 1}
              onPressedChange={() => setChargeSign(1)}
              size="default"
              className="font-bold"
            >+</ToggleButton>
            <ToggleButton
              pressed={chargeSign === -1}
              onPressedChange={() => setChargeSign(-1)}
              tone="blue"
              size="default"
              className="font-bold"
            >&minus;</ToggleButton>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={eFieldOn} onChange={e => setEFieldOn(e.target.checked)}
              className="accent-primary" />
            E-field (E&times;B drift)
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Speed v: {speed.toFixed(1)}
            </label>
            <RangeInput
              min={1}
              max={5}
              step={0.5}
              value={speed}
              onChange={e => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Field B: {fieldB.toFixed(1)}
            </label>
            <RangeInput
              min={0.5}
              max={5}
              step={0.5}
              value={fieldB}
              onChange={e => setFieldB(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          A charged particle in a perpendicular magnetic field follows a circular orbit (Lorentz force).
          Enable the E-field to see E&times;B drift: the particle drifts sideways while circling.
        </p>
      </div>
    </div>
  );
}
