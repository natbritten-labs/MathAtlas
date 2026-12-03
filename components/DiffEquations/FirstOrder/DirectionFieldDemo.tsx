'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Preset {
  label: string;
  fn: (x: number, y: number) => number;
  formula: string;
}

const PRESETS: Preset[] = [
  { label: 'dy/dx = y', fn: (_x, y) => y, formula: 'dy/dx = y' },
  {
    label: 'dy/dx = -x/y',
    fn: (x, y) => (Math.abs(y) < 0.01 ? NaN : -x / y),
    formula: 'dy/dx = -x/y',
  },
  { label: 'dy/dx = x - y', fn: (x, y) => x - y, formula: 'dy/dx = x - y' },
  {
    label: 'dy/dx = sin(x)*y',
    fn: (x, y) => Math.sin(x) * y,
    formula: 'dy/dx = sin(x) \u00B7 y',
  },
];

interface InitialCondition {
  x: number;
  y: number;
}

export function DirectionFieldDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIndex, setPresetIndex] = useState(0);
  const [initialConditions, setInitialConditions] = useState<InitialCondition[]>([]);

  const W = 700;
  const H = 500;
  const pad = { top: 30, bottom: 30, left: 40, right: 20 };
  const xRange = [-5, 5] as const;
  const yRange = [-5, 5] as const;

  const toCanvasX = useCallback(
    (x: number) =>
      pad.left + ((x - xRange[0]) / (xRange[1] - xRange[0])) * (W - pad.left - pad.right),
    [],
  );
  const toCanvasY = useCallback(
    (y: number) =>
      pad.top + ((yRange[1] - y) / (yRange[1] - yRange[0])) * (H - pad.top - pad.bottom),
    [],
  );
  const fromCanvasX = useCallback(
    (cx: number) =>
      xRange[0] + ((cx - pad.left) / (W - pad.left - pad.right)) * (xRange[1] - xRange[0]),
    [],
  );
  const fromCanvasY = useCallback(
    (cy: number) =>
      yRange[1] - ((cy - pad.top) / (H - pad.top - pad.bottom)) * (yRange[1] - yRange[0]),
    [],
  );

  const eulerSolve = useCallback(
    (
      fn: (x: number, y: number) => number,
      x0: number,
      y0: number,
      dt: number,
      steps: number,
    ): { x: number; y: number }[] => {
      const pts: { x: number; y: number }[] = [{ x: x0, y: y0 }];
      let x = x0;
      let y = y0;
      for (let i = 0; i < steps; i++) {
        const slope = fn(x, y);
        if (!isFinite(slope)) break;
        y = y + slope * dt;
        x = x + dt;
        if (Math.abs(y) > 20 || Math.abs(x) > 20) break;
        pts.push({ x, y });
      }
      return pts;
    },
    [],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const preset = PRESETS[presetIndex];

    // Grid lines
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let x = Math.ceil(xRange[0]); x <= xRange[1]; x++) {
      const cx = toCanvasX(x);
      ctx.beginPath();
      ctx.moveTo(cx, pad.top);
      ctx.lineTo(cx, H - pad.bottom);
      ctx.stroke();
    }
    for (let y = Math.ceil(yRange[0]); y <= yRange[1]; y++) {
      const cy = toCanvasY(y);
      ctx.beginPath();
      ctx.moveTo(pad.left, cy);
      ctx.lineTo(W - pad.right, cy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    const zeroX = toCanvasX(0);
    const zeroY = toCanvasY(0);
    ctx.beginPath();
    ctx.moveTo(zeroX, pad.top);
    ctx.lineTo(zeroX, H - pad.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pad.left, zeroY);
    ctx.lineTo(W - pad.right, zeroY);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let x = Math.ceil(xRange[0]); x <= xRange[1]; x++) {
      if (x === 0) continue;
      ctx.fillText(String(x), toCanvasX(x), H - pad.bottom + 14);
    }
    ctx.textAlign = 'right';
    for (let y = Math.ceil(yRange[0]); y <= yRange[1]; y++) {
      if (y === 0) continue;
      ctx.fillText(String(y), pad.left - 6, toCanvasY(y) + 3);
    }

    // Direction field segments
    const spacing = 0.4;
    const segLen = 12;
    for (let x = xRange[0] + spacing / 2; x <= xRange[1]; x += spacing) {
      for (let y = yRange[0] + spacing / 2; y <= yRange[1]; y += spacing) {
        const slope = preset.fn(x, y);
        if (!isFinite(slope)) continue;
        const angle = Math.atan(slope);
        const dx = Math.cos(angle) * segLen;
        const dy = Math.sin(angle) * segLen;
        const cx = toCanvasX(x);
        const cy = toCanvasY(y);

        const mag = Math.min(Math.abs(slope), 5) / 5;
        const r = Math.floor(56 + mag * 80);
        const g = Math.floor(189 + mag * 30);
        const b = Math.floor(248 - mag * 40);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.6)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - dx / 2, cy + dy / 2);
        ctx.lineTo(cx + dx / 2, cy - dy / 2);
        ctx.stroke();
      }
    }

    // Solution curves from initial conditions
    const colors = ['#22d3ee', '#f472b6', '#a78bfa', '#34d399', '#fbbf24', '#fb923c'];
    initialConditions.forEach((ic, idx) => {
      const color = colors[idx % colors.length];

      // Forward
      const fwd = eulerSolve(preset.fn, ic.x, ic.y, 0.01, 2000);
      // Backward
      const bwd = eulerSolve(preset.fn, ic.x, ic.y, -0.01, 2000);

      const drawCurve = (pts: { x: number; y: number }[]) => {
        if (pts.length < 2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let started = false;
        for (const pt of pts) {
          if (pt.x < xRange[0] || pt.x > xRange[1] || pt.y < yRange[0] || pt.y > yRange[1]) {
            if (started) {
              ctx.stroke();
              ctx.beginPath();
              started = false;
            }
            continue;
          }
          const cx = toCanvasX(pt.x);
          const cy = toCanvasY(pt.y);
          if (!started) {
            ctx.moveTo(cx, cy);
            started = true;
          } else {
            ctx.lineTo(cx, cy);
          }
        }
        ctx.stroke();
      };

      drawCurve(bwd.reverse());
      drawCurve(fwd);

      // Draw IC dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(toCanvasX(ic.x), toCanvasY(ic.y), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Direction Field: ${preset.formula}`, W / 2, 18);

    // Instruction
    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Click to place initial conditions', W - pad.right - 4, 18);
  }, [presetIndex, initialConditions, toCanvasX, toCanvasY, eulerSolve]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Canvas sizing with DPR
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

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const scaleY = H / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      const x = fromCanvasX(cx);
      const y = fromCanvasY(cy);
      if (x >= xRange[0] && x <= xRange[1] && y >= yRange[0] && y <= yRange[1]) {
        setInitialConditions((prev) => [...prev, { x, y }]);
      }
    },
    [fromCanvasX, fromCanvasY],
  );

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-crosshair"
        onClick={handleCanvasClick}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Equation
            </label>
            <select
              value={presetIndex}
              onChange={(e) => {
                setPresetIndex(Number(e.target.value));
                setInitialConditions([]);
              }}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {PRESETS.map((p, i) => (
                <option key={i} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <ActionButton primary tone="blue" size="default" onClick={() => setInitialConditions([])}>
            Clear Curves
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          Click anywhere on the field to place an initial condition. The solution curve is traced
          using Euler&apos;s method in both forward and backward time.
        </p>
      </div>
    </div>
  );
}
