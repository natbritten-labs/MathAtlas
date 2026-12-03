'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface FnPreset {
  label: string;
  fn: (x: number) => number;
  d2: (x: number) => number | null;
  classification: 'convex' | 'concave' | 'neither';
}

const PRESETS: FnPreset[] = [
  { label: 'x\u00B2', fn: x => x * x, d2: () => 2, classification: 'convex' },
  { label: '|x|', fn: x => Math.abs(x), d2: () => null, classification: 'convex' },
  { label: 'e\u02E3', fn: x => Math.exp(x), d2: x => Math.exp(x), classification: 'convex' },
  { label: 'x\u00B3', fn: x => x * x * x, d2: x => 6 * x, classification: 'neither' },
  { label: '-x\u00B2', fn: x => -(x * x), d2: () => -2, classification: 'concave' },
  { label: 'sin(x)', fn: x => Math.sin(x), d2: x => -Math.sin(x), classification: 'neither' },
];

export function ConvexFunctionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const [a, setA] = useState(-2);
  const [b, setB] = useState(2);
  const W = 700, H = 400;
  const pad = { top: 30, bottom: 30, left: 50, right: 20 };
  const xMin = -4, xMax = 4;

  const preset = PRESETS[presetIdx];

  const yBounds = useMemo(() => {
    let lo = Infinity, hi = -Infinity;
    for (let x = xMin; x <= xMax; x += 0.05) {
      const y = preset.fn(x);
      if (isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
    }
    const margin = (hi - lo) * 0.15 || 1;
    return { yMin: lo - margin, yMax: hi + margin };
  }, [preset]);

  const toX = useCallback((x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * (W - pad.left - pad.right), []);
  const toY = useCallback((y: number) => pad.top + ((yBounds.yMax - y) / (yBounds.yMax - yBounds.yMin)) * (H - pad.top - pad.bottom), [yBounds]);

  const chordAbove = useMemo(() => {
    const fa = preset.fn(a), fb = preset.fn(b);
    const lo = Math.min(a, b), hi = Math.max(a, b);
    let above = true, below = true;
    for (let t = 0; t <= 1; t += 0.01) {
      const x = lo + (hi - lo) * t;
      const chordY = fa + ((fb - fa) / (b - a)) * (x - a);
      const fY = preset.fn(x);
      if (chordY < fY - 0.001) above = false;
      if (chordY > fY + 0.001) below = false;
    }
    return { above, below };
  }, [preset, a, b]);

  const localLabel = useMemo(() => {
    if (chordAbove.above && !chordAbove.below) return 'Convex \u2713';
    if (chordAbove.below && !chordAbove.above) return 'Concave';
    return 'Neither';
  }, [chordAbove]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = '#1a1a2e'; ctx.lineWidth = 0.5;
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      ctx.beginPath(); ctx.moveTo(toX(x), pad.top); ctx.lineTo(toX(x), H - pad.bottom); ctx.stroke();
    }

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

    // Axis labels
    ctx.fillStyle = '#6b7280'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      if (x === 0) continue;
      ctx.fillText(String(x), toX(x), H - pad.bottom + 14);
    }

    // Function curve
    ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 2.5; ctx.beginPath();
    let started = false;
    for (let px = pad.left; px <= W - pad.right; px += 1) {
      const x = xMin + ((px - pad.left) / (W - pad.left - pad.right)) * (xMax - xMin);
      const y = preset.fn(x);
      if (!isFinite(y)) { started = false; continue; }
      const cy = toY(y);
      if (cy < pad.top - 50 || cy > H - pad.bottom + 50) { started = false; continue; }
      if (!started) { ctx.moveTo(px, cy); started = true; } else ctx.lineTo(px, cy);
    }
    ctx.stroke();

    // Chord
    const fa = preset.fn(a), fb = preset.fn(b);
    const chordColor = chordAbove.above && !chordAbove.below ? '#818cf8' : chordAbove.below && !chordAbove.above ? '#ef4444' : '#f59e0b';
    ctx.strokeStyle = chordColor; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(toX(a), toY(fa)); ctx.lineTo(toX(b), toY(fb)); ctx.stroke();
    ctx.setLineDash([]);

    // Points a, b
    for (const [px, py, label] of [[a, fa, 'a'], [b, fb, 'b']] as [number, number, string][]) {
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(toX(px), toY(py), 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a5b4fc'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, toX(px), toY(py) - 10);
    }

    // Title & classification
    ctx.fillStyle = '#e2e8f0'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`f(x) = ${preset.label}`, W / 2, 18);
    ctx.fillStyle = chordColor; ctx.textAlign = 'right'; ctx.font = '13px sans-serif';
    ctx.fillText(localLabel, W - 16, 20);

    // Second derivative
    const d2a = preset.d2((a + b) / 2);
    if (d2a !== null) {
      ctx.fillStyle = '#64748b'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(`f''(${((a + b) / 2).toFixed(1)}) = ${d2a.toFixed(2)}`, W - 16, 38);
    }
  }, [preset, a, b, toX, toY, yBounds, chordAbove, localLabel]);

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
              onPressedChange={() => { setPresetIdx(i); setA(-2); setB(2); }}
              size="default"
              key={p.label}
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm text-foreground/80">
            a = {a.toFixed(1)}
            <RangeInput
              min={xMin}
              max={xMax}
              step={0.1}
              value={a}
              onChange={e => setA(Number(e.target.value))}
              className="w-full mt-1"
            />
          </label>
          <label className="block text-sm text-foreground/80">
            b = {b.toFixed(1)}
            <RangeInput
              min={xMin}
              max={xMax}
              step={0.1}
              value={b}
              onChange={e => setB(Number(e.target.value))}
              className="w-full mt-1"
            />
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          The dashed chord connects f(a) and f(b). If the chord lies above the graph, the function is convex on that interval.
        </p>
      </div>
    </div>
  );
}
