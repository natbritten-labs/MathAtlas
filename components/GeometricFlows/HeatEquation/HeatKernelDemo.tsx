'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function HeatKernelDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const timeValRef = useRef(0.005);
  const canvasSizeRef = useRef({ width: 700, height: 420 });

  const [time, setTime] = useState(0.005);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showArea, setShowArea] = useState(true);

  // Heat kernel: G(x,t) = 1/sqrt(4*pi*t) * exp(-x^2 / (4*t))
  const heatKernel = useCallback((x: number, t: number): number => {
    if (t <= 0.001) t = 0.001;
    return (1 / Math.sqrt(4 * Math.PI * t)) * Math.exp(-(x * x) / (4 * t));
  }, []);

  // Handle resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.floor(rect.width);
        canvasSizeRef.current = { width: w, height: 420 };
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = w;
          canvas.height = 420;
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Sync time ref
  useEffect(() => {
    timeValRef.current = time;
  }, [time]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const draw = () => {
      const { width, height } = canvasSizeRef.current;
      const t = timeValRef.current;

      // Auto-play: slowly increase time
      if (autoPlay) {
        const newT = t + 0.003;
        if (newT > 5) {
          timeValRef.current = 0.005;
          setTime(0.005);
        } else {
          timeValRef.current = newT;
          setTime(newT);
        }
      }

      // Clear
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, width, height);

      const margin = { left: 50, right: 30, top: 60, bottom: 60 };
      const plotW = width - margin.left - margin.right;
      const plotH = height - margin.top - margin.bottom;
      const xRange = 6; // -6 to 6

      // Grid
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.5;
      for (let gx = -6; gx <= 6; gx += 2) {
        const px = margin.left + ((gx + xRange) / (2 * xRange)) * plotW;
        ctx.beginPath();
        ctx.moveTo(px, margin.top);
        ctx.lineTo(px, margin.top + plotH);
        ctx.stroke();
      }

      // Peak value for scaling
      const peakVal = heatKernel(0, t);
      const yMax = Math.max(peakVal * 1.2, 0.5);

      // Y grid lines
      const yStep = yMax > 2 ? 1 : yMax > 1 ? 0.5 : 0.25;
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      for (let gy = 0; gy <= yMax; gy += yStep) {
        const py = margin.top + plotH - (gy / yMax) * plotH;
        ctx.strokeStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(margin.left, py);
        ctx.lineTo(margin.left + plotW, py);
        ctx.stroke();
        ctx.fillText(gy.toFixed(2), margin.left - 5, py + 4);
      }

      // X-axis labels
      ctx.textAlign = 'center';
      ctx.fillStyle = '#6b7280';
      for (let gx = -6; gx <= 6; gx += 2) {
        const px = margin.left + ((gx + xRange) / (2 * xRange)) * plotW;
        ctx.fillText(gx.toString(), px, margin.top + plotH + 18);
      }

      // Compute kernel values
      const numPoints = 400;
      const points: { x: number; y: number; val: number }[] = [];
      for (let i = 0; i <= numPoints; i++) {
        const xVal = -xRange + (2 * xRange * i) / numPoints;
        const yVal = heatKernel(xVal, t);
        const px = margin.left + (i / numPoints) * plotW;
        const py = margin.top + plotH - (yVal / yMax) * plotH;
        points.push({ x: px, y: Math.max(margin.top, py), val: yVal });
      }

      // Filled area under curve with heat gradient
      if (showArea) {
        for (let i = 0; i < points.length - 1; i++) {
          const p1 = points[i];
          const p2 = points[i + 1];
          const baseY = margin.top + plotH;

          // Color based on kernel value — orange gradient
          const intensity = Math.min(1, (p1.val + p2.val) / (2 * peakVal));
          const r = Math.round(249 * intensity + 30 * (1 - intensity));
          const g = Math.round(115 * intensity + 41 * (1 - intensity));
          const b = Math.round(22 * intensity + 55 * (1 - intensity));

          ctx.fillStyle = `rgba(${r},${g},${b},0.4)`;
          ctx.beginPath();
          ctx.moveTo(p1.x, baseY);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p2.x, baseY);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Kernel curve
      ctx.beginPath();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      for (let i = 0; i < points.length; i++) {
        if (i === 0) ctx.moveTo(points[i].x, points[i].y);
        else ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();

      // Glow effect on peak
      const peakPx = margin.left + plotW / 2;
      const peakPy = points[Math.floor(numPoints / 2)].y;
      const gradient = ctx.createRadialGradient(peakPx, peakPy, 0, peakPx, peakPy, 30);
      gradient.addColorStop(0, 'rgba(249, 115, 22, 0.4)');
      gradient.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(peakPx - 30, peakPy - 30, 60, 60);

      // Axes
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 2;
      // X-axis
      ctx.beginPath();
      ctx.moveTo(margin.left, margin.top + plotH);
      ctx.lineTo(margin.left + plotW, margin.top + plotH);
      ctx.stroke();
      // Y-axis
      ctx.beginPath();
      ctx.moveTo(margin.left, margin.top);
      ctx.lineTo(margin.left, margin.top + plotH);
      ctx.stroke();

      // Title and formula
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Heat Kernel G(x,t)', margin.left, margin.top - 30);

      ctx.fillStyle = '#f97316';
      ctx.font = '13px monospace';
      ctx.fillText(
        `G(x,t) = (1/\u221A(4\u03C0t)) \u00B7 exp(-x\u00B2/4t)`,
        margin.left,
        margin.top - 10
      );

      // Parameter display
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`t = ${t.toFixed(3)}`, width - margin.right, margin.top - 30);
      ctx.fillText(`Peak = ${peakVal.toFixed(3)}`, width - margin.right, margin.top - 12);

      // Numerical area (should be ~1)
      let area = 0;
      const dx = (2 * xRange) / numPoints;
      for (const p of points) area += p.val * dx;
      ctx.fillStyle = area > 0.99 && area < 1.01 ? '#22c55e' : '#eab308';
      ctx.fillText(`\u222B G dx \u2248 ${area.toFixed(4)}`, width - margin.right, margin.top + 6);

      // Axis labels
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('x', margin.left + plotW / 2, height - 10);
      ctx.save();
      ctx.translate(14, margin.top + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('G(x,t)', 0, 0);
      ctx.restore();

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [autoPlay, showArea, heatKernel]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          width={700}
          height={420}
          className="w-full rounded"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-4">
        <ActionButton primary size="default" onClick={() => setAutoPlay(!autoPlay)}>
          {autoPlay ? 'Pause Auto-play' : 'Auto-play'}
        </ActionButton>

        <ActionButton
          onClick={() => {
            setTime(0.005);
            timeValRef.current = 0.005;
            setAutoPlay(false);
          }}
          size="default"
        >
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Time t:
          <RangeInput
            min={0.005}
            max={5}
            step={0.005}
            value={time}
            onChange={(e) => {
              const v = Number(e.target.value);
              setTime(v);
              timeValRef.current = v;
            }}
            className="w-36"
          />
          <span className="w-14 text-right font-mono">{time.toFixed(3)}</span>
        </label>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={showArea}
            onChange={(e) => setShowArea(e.target.checked)}
            className="accent-primary"
          />
          Show filled area
        </label>
      </div>
    </div>
  );
}
