'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { COSMOLOGY_PRESETS, integrateFriedmann } from '@/lib/relativity/cosmology';
import type { ScaleFactorPoint } from '@/lib/relativity/types';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const COLORS = [
  '#f59e0b', // amber-500
  '#06b6d4', // cyan-500
  '#a78bfa', // violet-400
  '#34d399', // emerald-400
  '#f472b6', // pink-400
  '#fb923c', // orange-400
];

interface CurveData {
  name: string;
  points: ScaleFactorPoint[];
  color: string;
}

export function FriedmannExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeCurves, setActiveCurves] = useState<CurveData[]>([]);
  const [, setSelectedPreset] = useState<number>(0);

  const addPreset = useCallback((index: number) => {
    const preset = COSMOLOGY_PRESETS[index];
    if (!preset) return;
    // Don't add duplicates
    if (activeCurves.some((c) => c.name === preset.name)) return;
    const points = integrateFriedmann(preset.params, -0.99, 2.0, 600);
    const color = COLORS[activeCurves.length % COLORS.length];
    setActiveCurves((prev) => [...prev, { name: preset.name, points, color }]);
  }, [activeCurves]);

  const clearCurves = useCallback(() => {
    setActiveCurves([]);
  }, []);

  // Initialize with "Our Universe"
  useEffect(() => {
    const points = integrateFriedmann(COSMOLOGY_PRESETS[0].params, -0.99, 2.0, 600);
    setActiveCurves([{ name: COSMOLOGY_PRESETS[0].name, points, color: COLORS[0] }]);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    let animId: number;
    let time = 0;

    const draw = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = W / dpr;
      const h = H / dpr;

      // Background
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h);

      // Plot area
      const padLeft = 60;
      const padRight = 20;
      const padTop = 40;
      const padBottom = 50;
      const plotW = w - padLeft - padRight;
      const plotH = h - padTop - padBottom;

      // Axis ranges
      const tMin = -14;
      const tMax = 30;
      const aMin = 0;
      const aMax = 4;

      const toX = (t: number) => padLeft + ((t - tMin) / (tMax - tMin)) * plotW;
      const toY = (a: number) => padTop + plotH - ((a - aMin) / (aMax - aMin)) * plotH;

      // Grid
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let t = -10; t <= 30; t += 5) {
        const x = toX(t);
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();
      }
      for (let a = 0; a <= 4; a += 0.5) {
        const y = toY(a);
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, padTop);
      ctx.lineTo(padLeft, padTop + plotH);
      ctx.lineTo(padLeft + plotW, padTop + plotH);
      ctx.stroke();

      // Current epoch marker (t=0, a=1)
      const nowX = toX(0);
      const nowY = toY(1);
      ctx.strokeStyle = 'rgba(245,158,11,0.3)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(nowX, padTop);
      ctx.lineTo(nowX, padTop + plotH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(padLeft, nowY);
      ctx.lineTo(padLeft + plotW, nowY);
      ctx.stroke();
      ctx.setLineDash([]);

      // "Now" label
      ctx.fillStyle = '#f59e0b';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Now', nowX, padTop - 6);

      // a=1 label
      ctx.fillStyle = 'rgba(245,158,11,0.6)';
      ctx.textAlign = 'right';
      ctx.fillText('a=1', padLeft - 6, nowY + 4);

      // Pulsing dot at current epoch
      const pulse = 0.5 + 0.5 * Math.sin(time * 3);
      ctx.beginPath();
      ctx.arc(nowX, nowY, 4 + pulse * 2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245,158,11,${0.6 + pulse * 0.4})`;
      ctx.fill();

      // Draw curves
      for (const curve of activeCurves) {
        ctx.strokeStyle = curve.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        let started = false;
        for (const pt of curve.points) {
          const x = toX(pt.t);
          const y = toY(pt.a);
          if (y < padTop || y > padTop + plotH) {
            started = false;
            continue;
          }
          if (x < padLeft || x > padLeft + plotW) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      // Axis labels
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      for (let t = -10; t <= 30; t += 10) {
        ctx.fillText(`${t}`, toX(t), padTop + plotH + 20);
      }
      ctx.textAlign = 'right';
      for (let a = 0; a <= 4; a += 1) {
        ctx.fillText(`${a}`, padLeft - 8, toY(a) + 4);
      }

      // Axis titles
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Time (Gyr)', padLeft + plotW / 2, h - 4);
      ctx.save();
      ctx.translate(14, padTop + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('Scale Factor a(t)', 0, 0);
      ctx.restore();

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Friedmann Equation: Scale Factor a(t)', padLeft, 20);

      // Legend
      const legendX = padLeft + plotW - 10;
      let legendY = padTop + 16;
      ctx.textAlign = 'right';
      ctx.font = '11px sans-serif';
      for (const curve of activeCurves) {
        ctx.fillStyle = curve.color;
        ctx.fillRect(legendX - 8, legendY - 6, 8, 3);
        ctx.fillText(curve.name, legendX - 14, legendY);
        legendY += 16;
      }

      time += 1 / 60;
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [activeCurves]);

  return (
    <div className="w-full space-y-3">
      <div ref={containerRef} className="relative w-full h-[420px] bg-gray-900 rounded-lg overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>
      <div className="flex flex-wrap gap-2">
        {COSMOLOGY_PRESETS.map((preset, i) => {
          const isActive = activeCurves.some((c) => c.name === preset.name);
          return (
            <ToggleButton
              pressed={isActive}
              onPressedChange={() => {
                setSelectedPreset(i);
                addPreset(i);
              }}
              key={preset.name}
              title={preset.description}
            >
              {preset.name}
            </ToggleButton>
          );
        })}
        <ActionButton onClick={clearCurves}>
          Clear All
        </ActionButton>
      </div>
      <p className="text-xs text-gray-500">
        Click presets to overlay cosmological models. The amber dot marks the present epoch (a=1, t=0).
      </p>
    </div>
  );
}
