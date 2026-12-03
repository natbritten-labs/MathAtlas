'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const W = 700;
const H = 500;
const LOOP_X = 460;
const LOOP_RY = 50;
const LOOP_RX = 30;
const MAGNET_W = 80;
const MAGNET_H = 36;
const HISTORY_LEN = 200;

export function FaradayInductionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);
  const [speed, setSpeed] = useState(1);
  const timeRef = useRef(0);
  const fluxHistory = useRef<number[]>([]);
  const emfHistory = useRef<number[]>([]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    timeRef.current += 0.016 * speed;
    const t = timeRef.current;

    // Magnet oscillates along x
    const magnetX = 180 + 180 * Math.sin(t * 1.2);
    const magnetY = 200;

    // Compute flux: simplified as proportional to 1/(distance^2)
    const dist = Math.max(Math.abs(LOOP_X - magnetX), 30);
    const flux = 8000 / (dist * dist) * (magnetX < LOOP_X ? 1 : -0.3);

    // Store history
    fluxHistory.current.push(flux);
    if (fluxHistory.current.length > HISTORY_LEN) fluxHistory.current.shift();

    // EMF = -dFlux/dt (finite difference)
    const fh = fluxHistory.current;
    const emf = fh.length > 1 ? -(fh[fh.length - 1] - fh[fh.length - 2]) / 0.016 : 0;
    emfHistory.current.push(emf);
    if (emfHistory.current.length > HISTORY_LEN) emfHistory.current.shift();

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("Faraday's Law of Induction", W / 2, 22);

    // Draw field lines from magnet
    ctx.strokeStyle = 'rgba(168,130,255,0.25)';
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      const yOff = i * 14;
      ctx.beginPath();
      ctx.moveTo(magnetX + MAGNET_W / 2, magnetY + yOff);
      const cpx = magnetX + MAGNET_W / 2 + 120;
      const endX = magnetX - MAGNET_W / 2;
      ctx.bezierCurveTo(
        cpx, magnetY + yOff - 60 * Math.sign(i || 0.5),
        cpx, magnetY + yOff + 60 * Math.sign(i || 0.5) * 2,
        endX, magnetY + yOff
      );
      ctx.stroke();
    }

    // Straight field lines through loop area
    ctx.strokeStyle = 'rgba(168,130,255,0.15)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(magnetX + MAGNET_W / 2, magnetY + i * 18);
      ctx.lineTo(LOOP_X + 80, magnetY + i * 18);
      ctx.stroke();
    }

    // Draw bar magnet
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(magnetX - MAGNET_W / 2, magnetY - MAGNET_H / 2, MAGNET_W / 2, MAGNET_H);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(magnetX, magnetY - MAGNET_H / 2, MAGNET_W / 2, MAGNET_H);
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1;
    ctx.strokeRect(magnetX - MAGNET_W / 2, magnetY - MAGNET_H / 2, MAGNET_W, MAGNET_H);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('S', magnetX - MAGNET_W / 4, magnetY + 5);
    ctx.fillText('N', magnetX + MAGNET_W / 4, magnetY + 5);

    // Draw conducting loop (ellipse)
    ctx.beginPath();
    ctx.ellipse(LOOP_X, magnetY, LOOP_RX, LOOP_RY, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Animated current dots on loop
    const dotCount = 8;
    const currentDir = emf > 0 ? 1 : -1;
    const dotSpeed = Math.min(Math.abs(emf) * 0.3, 4);
    for (let i = 0; i < dotCount; i++) {
      const angle = ((i / dotCount) * Math.PI * 2 + t * dotSpeed * currentDir) % (Math.PI * 2);
      const dx = LOOP_X + LOOP_RX * Math.cos(angle);
      const dy = magnetY + LOOP_RY * Math.sin(angle);
      const brightness = Math.min(255, 120 + Math.abs(emf) * 30);
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${brightness}, ${Math.floor(brightness * 0.6)}, 255)`;
      ctx.fill();
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Loop', LOOP_X, magnetY + LOOP_RY + 18);

    // Graphs
    const graphY1 = 290;
    const graphY2 = 390;
    const graphW = 500;
    const graphH = 70;
    const graphX = 100;

    const drawGraph = (
      data: number[],
      gy: number,
      label: string,
      color: string,
      maxVal: number
    ) => {
      if (!ctx) return;
      // Background
      ctx.fillStyle = 'rgba(15,10,40,0.5)';
      ctx.fillRect(graphX, gy, graphW, graphH);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(graphX, gy, graphW, graphH);

      // Zero line
      ctx.strokeStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(graphX, gy + graphH / 2);
      ctx.lineTo(graphX + graphW, gy + graphH / 2);
      ctx.stroke();

      // Data
      if (data.length > 1) {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < data.length; i++) {
          const px = graphX + (i / HISTORY_LEN) * graphW;
          const clamped = Math.max(-maxVal, Math.min(maxVal, data[i]));
          const py = gy + graphH / 2 - (clamped / maxVal) * (graphH / 2 - 4);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Label
      ctx.fillStyle = color;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, graphX + 6, gy + 14);
    };

    drawGraph(fluxHistory.current, graphY1, '\u03A6(t) — Magnetic Flux', '#a78bfa', 12);
    drawGraph(emfHistory.current, graphY2, 'EMF = -d\u03A6/dt', '#f472b6', 80);

    // Current value display
    ctx.fillStyle = '#c4b5fd';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`\u03A6 = ${flux.toFixed(2)}`, graphX + graphW - 8, graphY1 + 14);
    ctx.fillStyle = '#f9a8d4';
    ctx.fillText(`EMF = ${emf.toFixed(2)}`, graphX + graphW - 8, graphY2 + 14);

    animRef.current = requestAnimationFrame(draw);
  }, [speed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);

    fluxHistory.current = [];
    emfHistory.current = [];
    timeRef.current = 0;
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
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-foreground/80">
            Magnet speed:
          </label>
          <RangeInput
            min={0.2}
            max={3}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="flex-1"
          />
          <span className="text-sm font-mono text-purple-400 w-12 text-right">
            {speed.toFixed(1)}x
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          A bar magnet oscillates near a conducting loop. Faster motion produces larger change in
          flux, resulting in greater induced EMF (Faraday&apos;s Law: EMF = -d&Phi;/dt).
        </p>
      </div>
    </div>
  );
}
