'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface FnPreset { label: string; fn: (x: number) => number; convex: boolean }

const PRESETS: FnPreset[] = [
  { label: 'x\u00B2', fn: x => x * x, convex: true },
  { label: 'e\u02E3', fn: x => Math.exp(x), convex: true },
  { label: '-x\u00B2 (concave)', fn: x => -(x * x), convex: false },
  // concave on the whole slider range [-4, 5] (extending \u221Ax by 0 for x < 0 would not be)
  { label: 'ln(x+5) (concave)', fn: x => Math.log(x + 5), convex: false },
];

export function JensensInequalityDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const [x1, setX1] = useState(-2);
  const [x2, setX2] = useState(1);
  const [x3, setX3] = useState(3);
  const [w1, setW1] = useState(0.33);
  const [w2, setW2] = useState(0.34);
  const W = 700, H = 400;
  const pad = { top: 30, bottom: 40, left: 50, right: 20 };
  const xMin = -4, xMax = 5;

  const preset = PRESETS[presetIdx];
  const w3 = Math.max(0, 1 - w1 - w2);

  const yBounds = useMemo(() => {
    let lo = Infinity, hi = -Infinity;
    for (let x = xMin; x <= xMax; x += 0.05) {
      const y = preset.fn(x);
      if (isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
    }
    const m = (hi - lo) * 0.15 || 1;
    return { yMin: lo - m, yMax: hi + m };
  }, [preset]);

  const toX = useCallback((x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * (W - pad.left - pad.right), []);
  const toY = useCallback((y: number) => pad.top + ((yBounds.yMax - y) / (yBounds.yMax - yBounds.yMin)) * (H - pad.top - pad.bottom), [yBounds]);

  const eX = useMemo(() => w1 * x1 + w2 * x2 + w3 * x3, [w1, w2, w3, x1, x2, x3]);
  const fEX = useMemo(() => preset.fn(eX), [preset, eX]);
  const eFX = useMemo(() => w1 * preset.fn(x1) + w2 * preset.fn(x2) + w3 * preset.fn(x3), [preset, w1, w2, w3, x1, x2, x3]);
  const gap = useMemo(() => eFX - fEX, [eFX, fEX]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, W, H);

    // Axes
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
    if (yBounds.yMin <= 0 && yBounds.yMax >= 0) {
      const zy = toY(0);
      ctx.beginPath(); ctx.moveTo(pad.left, zy); ctx.lineTo(W - pad.right, zy); ctx.stroke();
    }
    const zx = toX(0);
    if (zx >= pad.left && zx <= W - pad.right) {
      ctx.beginPath(); ctx.moveTo(zx, pad.top); ctx.lineTo(zx, H - pad.bottom); ctx.stroke();
    }

    // Function curve
    ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 2.5; ctx.beginPath();
    let started = false;
    for (let px = pad.left; px <= W - pad.right; px++) {
      const x = xMin + ((px - pad.left) / (W - pad.left - pad.right)) * (xMax - xMin);
      const y = preset.fn(x);
      if (!isFinite(y)) { started = false; continue; }
      const cy = toY(y);
      if (cy < -100 || cy > H + 100) { started = false; continue; }
      if (!started) { ctx.moveTo(px, cy); started = true; } else ctx.lineTo(px, cy);
    }
    ctx.stroke();

    // Draw x_i points on curve
    const xs = [x1, x2, x3];
    const ws = [w1, w2, w3];
    const colors = ['#f472b6', '#34d399', '#fbbf24'];
    for (let i = 0; i < 3; i++) {
      const fy = preset.fn(xs[i]);
      ctx.fillStyle = colors[i]; ctx.beginPath(); ctx.arc(toX(xs[i]), toY(fy), 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors[i]; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`x\u2080${i + 1} (w=${ws[i].toFixed(2)})`, toX(xs[i]), toY(fy) - 10);
    }

    // f(E[X]) point
    ctx.fillStyle = '#818cf8'; ctx.beginPath(); ctx.arc(toX(eX), toY(fEX), 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0a0a1a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#c7d2fe'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`f(E[X]) = ${fEX.toFixed(2)}`, toX(eX) + 12, toY(fEX) + 4);

    // E[f(X)] point
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(toX(eX), toY(eFX), 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0a0a1a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fde68a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`E[f(X)] = ${eFX.toFixed(2)}`, toX(eX) + 12, toY(eFX) + 4);

    // Gap line
    if (Math.abs(gap) > 0.01) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(toX(eX), toY(fEX)); ctx.lineTo(toX(eX), toY(eFX)); ctx.stroke();
      ctx.setLineDash([]);
    }

    // E[X] vertical dashed
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(toX(eX), H - pad.bottom); ctx.lineTo(toX(eX), toY(Math.max(fEX, eFX))); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#a5b4fc'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`E[X]=${eX.toFixed(2)}`, toX(eX), H - pad.bottom + 14);

    // Title
    ctx.fillStyle = '#e2e8f0'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Jensen\u2019s Inequality: f(x) = ${preset.label}`, W / 2, 18);

    // Inequality result
    const ineqStr = preset.convex
      ? `f(E[X]) \u2264 E[f(X)] \u2014 gap = ${Math.abs(gap).toFixed(3)}`
      : `f(E[X]) \u2265 E[f(X)] \u2014 gap = ${Math.abs(gap).toFixed(3)}`;
    ctx.fillStyle = Math.abs(gap) < 0.01 ? '#f59e0b' : (preset.convex ? (gap >= -0.01 ? '#22c55e' : '#ef4444') : (gap <= 0.01 ? '#22c55e' : '#ef4444'));
    ctx.font = '12px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(ineqStr, W - 16, 18);
  }, [preset, x1, x2, x3, w1, w2, w3, eX, fEX, eFX, gap, toX, toY, yBounds]);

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
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm text-foreground/80">
            x<sub>1</sub> = {x1.toFixed(1)}
            <RangeInput min={xMin} max={xMax} step={0.1} value={x1} onChange={e => setX1(Number(e.target.value))} className="w-full mt-1" />
          </label>
          <label className="block text-sm text-foreground/80">
            x<sub>2</sub> = {x2.toFixed(1)}
            <RangeInput min={xMin} max={xMax} step={0.1} value={x2} onChange={e => setX2(Number(e.target.value))} className="w-full mt-1" />
          </label>
          <label className="block text-sm text-foreground/80">
            x<sub>3</sub> = {x3.toFixed(1)}
            <RangeInput min={xMin} max={xMax} step={0.1} value={x3} onChange={e => setX3(Number(e.target.value))} className="w-full mt-1" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-foreground/80">
            w<sub>1</sub> = {w1.toFixed(2)}
            <RangeInput min={0} max={1} step={0.01} value={w1} onChange={e => { const v = Number(e.target.value); setW1(Math.min(v, 1 - w2)); }} className="w-full mt-1" />
          </label>
          <label className="block text-sm text-foreground/80">
            w<sub>2</sub> = {w2.toFixed(2)} (w<sub>3</sub> = {w3.toFixed(2)})
            <RangeInput min={0} max={1} step={0.01} value={w2} onChange={e => { const v = Number(e.target.value); setW2(Math.min(v, 1 - w1)); }} className="w-full mt-1" />
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          For convex f: f(E[X]) &le; E[f(X)]. For concave f the inequality reverses. The gap between the two points shows the strength of the inequality.
        </p>
      </div>
    </div>
  );
}
