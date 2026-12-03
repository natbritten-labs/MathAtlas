'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function ExponentialGrowthDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const [k, setK] = useState(0.5);
  const [K, setKCap] = useState(5);
  const [isLogistic, setIsLogistic] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);

  const W = 700;
  const H = 400;

  const initialConditions = [0.5, 1, 2, 3, 4];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Layout: plot on left, population bar on right
    const plotW = W - 120;
    const plotH = H - 60;
    const plotX = 50;
    const plotY = 30;
    const barX = W - 80;
    const barW = 30;

    const tMax = 5;
    const yMax = isLogistic ? K * 1.5 : Math.max(10, Math.abs(k) > 1 ? 20 : 10);

    const toX = (tv: number) => plotX + (tv / tMax) * plotW;
    const toY = (y: number) => plotY + plotH - (y / yMax) * plotH;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let tv = 0; tv <= tMax; tv += 1) {
      const x = toX(tv);
      ctx.beginPath();
      ctx.moveTo(x, plotY);
      ctx.lineTo(x, plotY + plotH);
      ctx.stroke();
    }
    for (let y = 0; y <= yMax; y += Math.ceil(yMax / 8)) {
      const cy = toY(y);
      if (cy >= plotY && cy <= plotY + plotH) {
        ctx.beginPath();
        ctx.moveTo(plotX, cy);
        ctx.lineTo(plotX + plotW, cy);
        ctx.stroke();
      }
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, plotY);
    ctx.lineTo(plotX, plotY + plotH);
    ctx.lineTo(plotX + plotW, plotY + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    for (let tv = 0; tv <= tMax; tv += 1) {
      ctx.fillText(String(tv), toX(tv), plotY + plotH + 14);
    }
    ctx.textAlign = 'right';
    const yStep = Math.ceil(yMax / 8) || 1;
    for (let y = 0; y <= yMax; y += yStep) {
      const cy = toY(y);
      if (cy >= plotY && cy <= plotY + plotH) {
        ctx.fillText(String(y), plotX - 5, cy + 3);
      }
    }
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('t', plotX + plotW / 2, plotY + plotH + 28);
    ctx.save();
    ctx.translate(plotX - 35, plotY + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('y(t)', 0, 0);
    ctx.restore();

    // Carrying capacity line for logistic
    if (isLogistic) {
      const ky = toY(K);
      if (ky >= plotY && ky <= plotY + plotH) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(plotX, ky);
        ctx.lineTo(plotX + plotW, ky);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#f59e0b';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`K = ${K}`, plotX + plotW + 4, ky + 4);
      }
    }

    // Solution curves
    const colors = ['#22d3ee', '#38bdf8', '#7dd3fc', '#67e8f9', '#a5f3fc'];
    let barVal = 0;

    initialConditions.forEach((y0, idx) => {
      const color = colors[idx % colors.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      const dt = 0.02;
      for (let tv = 0; tv <= Math.min(t, tMax); tv += dt) {
        let y: number;
        if (isLogistic) {
          // Logistic solution: y(t) = K*y0 / (y0 + (K - y0)*e^(-kt))
          const denom = y0 + (K - y0) * Math.exp(-k * tv);
          y = denom === 0 ? NaN : (K * y0) / denom;
        } else {
          y = y0 * Math.exp(k * tv);
        }
        if (!isFinite(y) || y < -1 || y > yMax * 2) {
          if (started) {
            ctx.stroke();
            ctx.beginPath();
            started = false;
          }
          continue;
        }
        const cx = toX(tv);
        const cy = toY(y);
        if (cy < plotY - 10 || cy > plotY + plotH + 10) {
          if (started) {
            ctx.stroke();
            ctx.beginPath();
            started = false;
          }
          continue;
        }
        if (!started) {
          ctx.moveTo(cx, cy);
          started = true;
        } else {
          ctx.lineTo(cx, cy);
        }
      }
      ctx.stroke();

      // Compute current value for bar (use middle initial condition)
      if (idx === 2) {
        if (isLogistic) {
          const denom = y0 + (K - y0) * Math.exp(-k * Math.min(t, tMax));
          barVal = denom === 0 ? 0 : (K * y0) / denom;
        } else {
          barVal = y0 * Math.exp(k * Math.min(t, tMax));
        }
      }
    });

    // Time cursor
    if (t <= tMax) {
      const cursorX = toX(t);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cursorX, plotY);
      ctx.lineTo(cursorX, plotY + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Population bar
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, plotY, barW, plotH);

    // Bar fill
    const barFillH = Math.max(0, Math.min(plotH, (Math.max(0, barVal) / yMax) * plotH));
    const grad = ctx.createLinearGradient(barX, plotY + plotH, barX, plotY + plotH - barFillH);
    if (k > 0) {
      grad.addColorStop(0, '#0ea5e9');
      grad.addColorStop(1, '#22d3ee');
    } else if (k < 0) {
      grad.addColorStop(0, '#6366f1');
      grad.addColorStop(1, '#818cf8');
    } else {
      grad.addColorStop(0, '#6b7280');
      grad.addColorStop(1, '#9ca3af');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(barX + 1, plotY + plotH - barFillH, barW - 2, barFillH);

    // Bar label
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(barVal.toFixed(1), barX + barW / 2, plotY - 8);
    ctx.fillStyle = '#64748b';
    ctx.font = '9px sans-serif';
    ctx.fillText('Pop.', barX + barW / 2, plotY + plotH + 14);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    const title = isLogistic
      ? `Logistic: dy/dt = ${k.toFixed(1)}y(1 - y/${K})`
      : `Exponential: dy/dt = ${k.toFixed(1)}y`;
    ctx.fillText(title, plotX + plotW / 2, 18);

    // Mode label
    const modeLabel = k > 0 ? 'Growth' : k < 0 ? 'Decay' : 'Equilibrium';
    const modeColor = k > 0 ? '#22d3ee' : k < 0 ? '#818cf8' : '#9ca3af';
    ctx.fillStyle = modeColor;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(modeLabel, plotX + plotW, 18);
  }, [k, K, isLogistic]);

  // Animation loop
  useEffect(() => {
    if (!isPlaying) return;
    timeRef.current = 0;
    const animate = () => {
      timeRef.current += 0.02;
      if (timeRef.current > 6) timeRef.current = 0;
      draw();
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying, draw]);

  // Static draw when paused
  useEffect(() => {
    if (!isPlaying) draw();
  }, [isPlaying, draw]);

  // Canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          {/* k slider */}
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Growth rate k: {k.toFixed(1)}
            </label>
            <RangeInput
              min={-2}
              max={2}
              step={0.1}
              value={k}
              onChange={(e) => setK(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-0.5">
              <span>-2 (decay)</span>
              <span>0</span>
              <span>+2 (growth)</span>
            </div>
          </div>

          {/* Logistic toggle */}
          <div className="flex flex-col items-center gap-1">
            <label className="text-sm font-medium text-foreground/80">
              Logistic
            </label>
            <button
              onClick={() => setIsLogistic(!isLogistic)}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                isLogistic ? 'bg-sky-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                  isLogistic ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>

          {/* K slider (visible when logistic) */}
          {isLogistic && (
            <div className="flex-1 min-w-[140px]">
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                Carrying capacity K: {K}
              </label>
              <RangeInput
                min={2}
                max={15}
                step={1}
                value={K}
                onChange={(e) => setKCap(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-0.5">
                <span>2</span>
                <span>15</span>
              </div>
            </div>
          )}

          {/* Play/Pause */}
          <ActionButton primary tone="blue" size="default" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? 'Pause' : 'Play'}
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          <MathText>{isLogistic
            ? 'The logistic model adds a carrying capacity K, causing growth to slow as population approaches K. Solutions with y\u2080 > K decrease toward K.'
            : 'The exponential model dy/dt = ky has solution y(t) = y\u2080 e^(kt). Positive k gives exponential growth, negative k gives decay, and k = 0 gives equilibrium.'}</MathText>
        </p>
      </div>
    </div>
  );
}
