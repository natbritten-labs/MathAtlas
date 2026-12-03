'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Preset {
  label: string;
  f: (x: number, y: number) => number;
  gfx: (x: number, y: number) => number;
  gfy: (x: number, y: number) => number;
  constraint: (t: number) => { x: number; y: number };
  ggx: (x: number, y: number) => number;
  ggy: (x: number, y: number) => number;
  constraintLabel: string;
  optAngle: number;
}

const PRESETS: Preset[] = [
  {
    label: 'f=x+y, x\u00B2+y\u00B2=1',
    f: (x, y) => x + y,
    gfx: () => 1,
    gfy: () => 1,
    constraint: (t) => ({ x: Math.cos(t), y: Math.sin(t) }),
    ggx: (x) => 2 * x,
    ggy: (_x, y) => 2 * y,
    constraintLabel: 'x\u00B2+y\u00B2=1',
    optAngle: Math.PI / 4,
  },
  {
    label: 'f=x\u00B2+y\u00B2, x+y=1',
    f: (x, y) => x * x + y * y,
    gfx: (x) => 2 * x,
    gfy: (_x, y) => 2 * y,
    constraint: (t) => ({ x: t, y: 1 - t }),
    ggx: () => 1,
    ggy: () => 1,
    constraintLabel: 'x+y=1',
    // slider t maps to constraint(-1.5 + t*3/(2π)); t = 4π/3 lands on
    // constraint(0.5) = (0.5, 0.5), the constrained minimum
    optAngle: (4 * Math.PI) / 3,
  },
  {
    label: 'f=xy, x\u00B2+y\u00B2=1',
    f: (x, y) => x * y,
    gfx: (_x, y) => y,
    gfy: (x) => x,
    constraint: (t) => ({ x: Math.cos(t), y: Math.sin(t) }),
    ggx: (x) => 2 * x,
    ggy: (_x, y) => 2 * y,
    constraintLabel: 'x\u00B2+y\u00B2=1',
    optAngle: Math.PI / 4,
  },
];

export function LagrangeMultipliers2DDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [presetIndex, setPresetIndex] = useState(0);
  const [paramT, setParamT] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const W = 700;
  const H = 500;
  const pad = { top: 30, bottom: 30, left: 40, right: 20 };
  const range = 2;

  const preset = PRESETS[presetIndex];

  const toX = useCallback((x: number) => pad.left + ((x + range) / (2 * range)) * (W - pad.left - pad.right), []);
  const toY = useCallback((y: number) => pad.top + ((range - y) / (2 * range)) * (H - pad.top - pad.bottom), []);

  const isCircleConstraint = useMemo(() => presetIndex !== 1, [presetIndex]);

  const getConstraintPoint = useCallback(
    (t: number) => {
      if (isCircleConstraint) {
        return preset.constraint(t);
      }
      return preset.constraint(-1.5 + t * 3 / (2 * Math.PI));
    },
    [preset, isCircleConstraint],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== W * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const pw = W - pad.left - pad.right;
    const ph = H - pad.top - pad.bottom;

    // Contour fill for f
    const step = 4;
    let minF = Infinity;
    let maxF = -Infinity;
    for (let px = 0; px < pw; px += step) {
      for (let py = 0; py < ph; py += step) {
        const x = -range + (px / pw) * 2 * range;
        const y = range - (py / ph) * 2 * range;
        const v = preset.f(x, y);
        if (isFinite(v)) {
          if (v < minF) minF = v;
          if (v > maxF) maxF = v;
        }
      }
    }
    const fRange = maxF - minF || 1;

    for (let px = 0; px < pw; px += step) {
      for (let py = 0; py < ph; py += step) {
        const x = -range + (px / pw) * 2 * range;
        const y = range - (py / ph) * 2 * range;
        const v = preset.f(x, y);
        const t = (v - minF) / fRange;
        ctx.fillStyle = `rgb(${Math.floor(10 + t * 50)},${Math.floor(10 + t * 30)},${Math.floor(26 + t * 80)})`;
        ctx.fillRect(pad.left + px, pad.top + py, step, step);
      }
    }

    // Level curves of f
    const numLevels = 14;
    for (let l = 0; l <= numLevels; l++) {
      const threshold = minF + (l / numLevels) * fRange;
      ctx.strokeStyle = `rgba(99, 102, 241, ${0.2 + (l / numLevels) * 0.3})`;
      ctx.lineWidth = 0.7;
      for (let px = 0; px < pw - step; px += step) {
        for (let py = 0; py < ph - step; py += step) {
          const x0 = -range + (px / pw) * 2 * range;
          const y0 = range - (py / ph) * 2 * range;
          const x1 = -range + ((px + step) / pw) * 2 * range;
          const y1 = range - ((py + step) / ph) * 2 * range;
          if ((preset.f(x0, y0) < threshold) !== (preset.f(x1, y0) < threshold) ||
              (preset.f(x0, y0) < threshold) !== (preset.f(x0, y1) < threshold)) {
            ctx.beginPath();
            ctx.arc(pad.left + px + step / 2, pad.top + py + step / 2, 0.7, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    // Constraint curve in white
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const nPts = 200;
    for (let i = 0; i <= nPts; i++) {
      const t = (i / nPts) * 2 * Math.PI;
      const pt = getConstraintPoint(t);
      if (Math.abs(pt.x) > range || Math.abs(pt.y) > range) continue;
      if (i === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
      else ctx.lineTo(toX(pt.x), toY(pt.y));
    }
    ctx.stroke();

    // Current point on constraint
    const pt = getConstraintPoint(paramT);
    const gfx = preset.gfx(pt.x, pt.y);
    const gfy = preset.gfy(pt.x, pt.y);
    const ggx = preset.ggx(pt.x, pt.y);
    const ggy = preset.ggy(pt.x, pt.y);

    // Normalize and draw gradient vectors
    const scale = 0.6;
    const drawArrow = (fromX: number, fromY: number, dx: number, dy: number, color: string, label: string) => {
      if (!ctx) return;
      const mag = Math.sqrt(dx * dx + dy * dy);
      if (mag < 0.001) return;
      const ndx = (dx / mag) * scale;
      const ndy = (dy / mag) * scale;
      const sx = toX(fromX);
      const sy = toY(fromY);
      const ex = toX(fromX + ndx);
      const ey = toY(fromY + ndy);

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrowhead
      const angle = Math.atan2(ey - sy, ex - sx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 10 * Math.cos(angle - 0.3), ey - 10 * Math.sin(angle - 0.3));
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 10 * Math.cos(angle + 0.3), ey - 10 * Math.sin(angle + 0.3));
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, ex + 6, ey - 4);
    };

    drawArrow(pt.x, pt.y, gfx, gfy, '#22d3ee', '\u2207f');
    drawArrow(pt.x, pt.y, ggx, ggy, '#f472b6', '\u2207g');

    // Dot on constraint
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(toX(pt.x), toY(pt.y), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Optimum marker
    const optPt = getConstraintPoint(preset.optAngle);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(toX(optPt.x), toY(optPt.y), 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('optimum', toX(optPt.x) + 12, toY(optPt.y) + 4);

    // Check parallelism
    const cross = Math.abs(gfx * ggy - gfy * ggx);
    const parallel = cross < 0.15;

    // Title and info
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Lagrange Multipliers: ${preset.label}`, W / 2, 18);

    if (parallel) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('\u2207f \u2225 \u2207g  (gradients parallel at optimum!)', W / 2, H - 10);
    }
  }, [preset, paramT, toX, toY, getConstraintPoint]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (!autoPlay) return;
    const animate = () => {
      setParamT((t) => (t + 0.02) % (2 * Math.PI));
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [autoPlay]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex gap-2">
            {PRESETS.map((p, i) => (
              <ToggleButton
                pressed={i === presetIndex}
                onPressedChange={() => { setPresetIndex(i); setParamT(0); }}
                size="default"
                key={p.label}
              >
                {p.label}
              </ToggleButton>
            ))}
          </div>
          <ActionButton primary size="default" onClick={() => setAutoPlay((p) => !p)}>
            {autoPlay ? 'Pause' : 'Auto-play'}
          </ActionButton>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Point along constraint
          </label>
          <RangeInput
            min={0}
            max={6.28}
            step={0.02}
            value={paramT}
            onChange={(e) => setParamT(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Slide a point along the constraint (white curve). At the constrained optimum, the gradients
          of f (<span className="text-cyan-400">{'\u2207f'}</span>) and g (<span className="text-pink-400">{'\u2207g'}</span>) become
          parallel, satisfying {'\u2207f = \u03BB\u2207g'}.
        </p>
      </div>
    </div>
  );
}
