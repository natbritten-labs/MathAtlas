'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

function bumpyLandscape(x: number): number {
  return 2.0 + Math.sin(2.5 * x) * 1.2 + Math.sin(5.8 * x) * 0.6 + Math.cos(1.3 * x) * 0.8
    + 0.04 * (x - 1) * (x - 1) - Math.cos(8 * x) * 0.3;
}

function landscapeGrad(x: number): number {
  const h = 0.001;
  return (bumpyLandscape(x + h) - bumpyLandscape(x - h)) / (2 * h);
}

export function SimulatedAnnealingDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [temp, setTemp] = useState(2.0);
  const [autoCool, setAutoCool] = useState(true);
  const stateRef = useRef({
    gdX: -3.5, saX: -3.5, saTemp: 2.0,
    gdTrail: [] as number[], saTrail: [] as number[],
    step: 0, gdDone: false,
  });
  const animRef = useRef<number>(0);
  const W = 700, H = 400;
  const xMin = -5, xMax = 5;
  const yMin = -0.5, yMax = 6;

  const toCanvasX = useCallback((x: number) => ((x - xMin) / (xMax - xMin)) * W, []);
  const toCanvasY = useCallback((y: number) => ((yMax - y) / (yMax - yMin)) * H, []);

  const globalMin = useMemo(() => {
    let bestX = xMin, bestY = bumpyLandscape(xMin);
    for (let x = xMin; x <= xMax; x += 0.01) {
      const y = bumpyLandscape(x);
      if (y < bestY) { bestX = x; bestY = y; }
    }
    return { x: bestX, y: bestY };
  }, []);

  const reset = useCallback(() => {
    stateRef.current = {
      gdX: -3.5, saX: -3.5, saTemp: 2.0,
      gdTrail: [-3.5], saTrail: [-3.5],
      step: 0, gdDone: false,
    };
    setTemp(2.0);
    setRunning(false);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Draw landscape
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = 0; px < W; px++) {
      const x = xMin + (px / W) * (xMax - xMin);
      const y = bumpyLandscape(x);
      const cy = toCanvasY(y);
      if (px === 0) ctx.moveTo(px, cy); else ctx.lineTo(px, cy);
    }
    ctx.stroke();

    // Fill under curve
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.05)';
    ctx.fill();

    // Global minimum marker
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(toCanvasX(globalMin.x), toCanvasY(globalMin.y), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('global min', toCanvasX(globalMin.x), toCanvasY(globalMin.y) + 16);

    const s = stateRef.current;

    // GD trail
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < s.gdTrail.length; i++) {
      const px = toCanvasX(s.gdTrail[i]);
      const py = toCanvasY(bumpyLandscape(s.gdTrail[i]));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // SA trail
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < s.saTrail.length; i++) {
      const px = toCanvasX(s.saTrail[i]);
      const py = toCanvasY(bumpyLandscape(s.saTrail[i]));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // GD ball
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(toCanvasX(s.gdX), toCanvasY(bumpyLandscape(s.gdX)), 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GD', toCanvasX(s.gdX), toCanvasY(bumpyLandscape(s.gdX)) - 14);

    // SA ball
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.arc(toCanvasX(s.saX), toCanvasY(bumpyLandscape(s.saX)), 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a5b4fc';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SA', toCanvasX(s.saX), toCanvasY(bumpyLandscape(s.saX)) - 14);

    // Info
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Simulated Annealing vs Gradient Descent', W / 2, 20);
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText(`T = ${s.saTemp.toFixed(3)}   Step: ${s.step}`, 12, 40);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`GD: f = ${bumpyLandscape(s.gdX).toFixed(3)}`, 12, 56);
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText(`SA: f = ${bumpyLandscape(s.saX).toFixed(3)}`, 12, 72);
  }, [toCanvasX, toCanvasY, globalMin]);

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
    if (!running) { draw(); return; }
    const tick = () => {
      const s = stateRef.current;
      // GD step
      if (!s.gdDone) {
        const grad = landscapeGrad(s.gdX);
        s.gdX -= 0.05 * grad;
        s.gdX = Math.max(xMin, Math.min(xMax, s.gdX));
        s.gdTrail.push(s.gdX);
        if (Math.abs(grad) < 0.001) s.gdDone = true;
      }
      // SA step
      const proposal = s.saX + (Math.random() - 0.5) * 2 * Math.max(0.3, s.saTemp);
      const clampedProposal = Math.max(xMin, Math.min(xMax, proposal));
      const currentE = bumpyLandscape(s.saX);
      const proposalE = bumpyLandscape(clampedProposal);
      const deltaE = proposalE - currentE;
      if (deltaE < 0 || Math.random() < Math.exp(-deltaE / Math.max(s.saTemp, 0.001))) {
        s.saX = clampedProposal;
      }
      s.saTrail.push(s.saX);
      if (autoCool) {
        s.saTemp *= 0.995;
      }
      s.step++;
      setTemp(s.saTemp);
      draw();
      if (s.step < 800) {
        animRef.current = requestAnimationFrame(tick);
      } else {
        setRunning(false);
      }
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [running, autoCool, draw]);

  const handleTempChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setTemp(val);
    stateRef.current.saTemp = val;
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <ActionButton primary size="default" onClick={() => setRunning(true)} disabled={running}>
            {running ? 'Running...' : 'Start'}
          </ActionButton>
          <ActionButton onClick={reset} size="default">Reset</ActionButton>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input type="checkbox" checked={autoCool} onChange={e => setAutoCool(e.target.checked)} className="rounded" />
            Auto-cool
          </label>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm text-foreground/80 whitespace-nowrap">Temperature</label>
          <RangeInput
            min={0.001}
            max={3}
            step={0.01}
            value={temp}
            onChange={handleTempChange}
            className="flex-1"
          />
          <span className="text-xs text-muted-foreground w-14 text-right">{temp.toFixed(3)}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Gradient descent (gray) gets stuck in the nearest local minimum. Simulated annealing (indigo) accepts uphill moves with decreasing probability, often finding the global minimum.
        </p>
      </div>
    </div>
  );
}
