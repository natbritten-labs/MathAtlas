'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Preset {
  label: string;
  fn: (x: number, y: number) => number;
  hessian: [number, number, number, number]; // [a, b, b, d] at origin
  eigenvalues: [number, number];
  eigenvectors: [[number, number], [number, number]];
  type: 'minimum' | 'maximum' | 'saddle';
}

const PRESETS: Preset[] = [
  {
    label: 'x\u00B2 \u2212 y\u00B2',
    fn: (x, y) => x * x - y * y,
    hessian: [2, 0, 0, -2],
    eigenvalues: [2, -2],
    eigenvectors: [[1, 0], [0, 1]],
    type: 'saddle',
  },
  {
    label: 'x\u00B2 + y\u00B2',
    fn: (x, y) => x * x + y * y,
    hessian: [2, 0, 0, 2],
    eigenvalues: [2, 2],
    eigenvectors: [[1, 0], [0, 1]],
    type: 'minimum',
  },
  {
    label: '\u2212x\u00B2 \u2212 y\u00B2',
    fn: (x, y) => -x * x - y * y,
    hessian: [-2, 0, 0, -2],
    eigenvalues: [-2, -2],
    eigenvectors: [[1, 0], [0, 1]],
    type: 'maximum',
  },
  {
    label: 'x\u00B2 \u2212 y\u2074',
    fn: (x, y) => x * x - y * y * y * y,
    hessian: [2, 0, 0, 0],
    eigenvalues: [2, 0],
    eigenvectors: [[1, 0], [0, 1]],
    type: 'saddle',
  },
  {
    label: '2xy',
    fn: (x, y) => 2 * x * y,
    hessian: [0, 2, 2, 0],
    eigenvalues: [2, -2],
    eigenvectors: [[0.707, 0.707], [0.707, -0.707]],
    type: 'saddle',
  },
];

export function SaddlePointDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const [animT, setAnimT] = useState(0);
  const animRef = useRef<number>(0);
  const W = 700, H = 450;
  const xMin = -2, xMax = 2, yMin = -2, yMax = 2;
  const preset = PRESETS[presetIdx];

  const toCanvasX = useCallback((x: number) => ((x - xMin) / (xMax - xMin)) * W, []);
  const toCanvasY = useCallback((y: number) => ((yMax - y) / (yMax - yMin)) * H, []);

  const typeColor = useMemo(() => {
    if (preset.type === 'minimum') return '#6366f1';
    if (preset.type === 'maximum') return '#ef4444';
    return '#eab308';
  }, [preset.type]);

  const typeLabel = useMemo(() => {
    if (preset.type === 'minimum') return 'Local Minimum';
    if (preset.type === 'maximum') return 'Local Maximum';
    return 'Saddle Point';
  }, [preset.type]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Contour fill
    const step = 3;
    for (let py = 0; py < H; py += step) {
      for (let px = 0; px < W; px += step) {
        const x = xMin + (px / W) * (xMax - xMin);
        const y = yMax - (py / H) * (yMax - yMin);
        const v = preset.fn(x, y);
        const t = Math.max(-1, Math.min(1, v / 4));
        const r = t > 0 ? Math.floor(30 + t * 70) : Math.floor(30);
        const g = Math.floor(20 + (1 - Math.abs(t)) * 50);
        const b = t < 0 ? Math.floor(60 + Math.abs(t) * 150) : Math.floor(60);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(px, py, step, step);
      }
    }

    // Contour lines
    const levels = [-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3];
    ctx.lineWidth = 0.6;
    for (const level of levels) {
      ctx.strokeStyle = level === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(200,200,255,0.15)';
      for (let py = 1; py < H - 1; py += 2) {
        for (let px = 1; px < W - 1; px += 2) {
          const x = xMin + (px / W) * (xMax - xMin);
          const y = yMax - (py / H) * (yMax - yMin);
          const v = preset.fn(x, y);
          const vr = preset.fn(x + (xMax - xMin) / W * 2, y);
          const vd = preset.fn(x, y - (yMax - yMin) / H * 2);
          if ((v - level) * (vr - level) < 0 || (v - level) * (vd - level) < 0) {
            ctx.fillStyle = ctx.strokeStyle;
            ctx.fillRect(px, py, 1, 1);
          }
        }
      }
    }

    // Eigenvector directions
    const centerX = toCanvasX(0), centerY = toCanvasY(0);
    for (let eIdx = 0; eIdx < 2; eIdx++) {
      const ev = preset.eigenvectors[eIdx];
      const eigenval = preset.eigenvalues[eIdx];
      const color = eigenval > 0 ? '#6366f1' : eigenval < 0 ? '#ef4444' : '#64748b';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      const len = 100;
      ctx.beginPath();
      ctx.moveTo(centerX - ev[0] * len, centerY + ev[1] * len);
      ctx.lineTo(centerX + ev[0] * len, centerY - ev[1] * len);
      ctx.stroke();
      ctx.setLineDash([]);
      // Label
      ctx.fillStyle = color;
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`\u03BB=${eigenval}`, centerX + ev[0] * len + 5, centerY - ev[1] * len);
    }

    // Animated ball at critical point (nudged along eigenvectors)
    const nudge = 0.3 * Math.sin(animT * 0.04);
    for (let eIdx = 0; eIdx < 2; eIdx++) {
      const ev = preset.eigenvectors[eIdx];
      const eigenval = preset.eigenvalues[eIdx];
      const displacement = eigenval !== 0 ? nudge : nudge * 0.3;
      const bx = displacement * ev[0];
      const by = displacement * ev[1];
      const fVal = preset.fn(bx, by);
      const goesUp = fVal > 0;
      ctx.fillStyle = goesUp ? 'rgba(239,68,68,0.7)' : 'rgba(99,102,241,0.7)';
      ctx.beginPath();
      ctx.arc(toCanvasX(bx), toCanvasY(by), 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Critical point marker
    ctx.fillStyle = typeColor;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hessian info
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    const h = preset.hessian;
    ctx.fillText(`H = [${h[0]}, ${h[1]}; ${h[2]}, ${h[3]}]`, 12, 24);
    ctx.fillText(`\u03BB\u2081=${preset.eigenvalues[0]}, \u03BB\u2082=${preset.eigenvalues[1]}`, 12, 42);
    ctx.fillStyle = typeColor;
    ctx.font = '13px sans-serif';
    ctx.fillText(typeLabel, 12, 62);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Saddle Point Detector: f(x,y) = ${preset.label}`, W / 2, H - 12);
  }, [preset, animT, typeColor, typeLabel, toCanvasX, toCanvasY]);

  useEffect(() => { draw(); }, [draw]);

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
    const tick = () => {
      setAnimT(prev => prev + 1);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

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
        <p className="text-xs text-muted-foreground">
          Eigenvalues of the Hessian determine the critical point type. Dashed lines show eigenvector directions. Balls oscillate to show stability vs instability.
        </p>
      </div>
    </div>
  );
}
