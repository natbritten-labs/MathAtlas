'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type CurvatureProfile = 'oneBump' | 'twoBumps' | 'oscillating' | 'step';

const PROFILES: { key: CurvatureProfile; label: string }[] = [
  { key: 'oneBump', label: 'One Bump' },
  { key: 'twoBumps', label: 'Two Bumps' },
  { key: 'oscillating', label: 'Oscillating' },
  { key: 'step', label: 'Step Function' },
];

const N_POINTS = 200;
const HIST_BINS = 30;

function createProfile(profile: CurvatureProfile): Float64Array {
  const R = new Float64Array(N_POINTS);

  switch (profile) {
    case 'oneBump': {
      for (let i = 0; i < N_POINTS; i++) {
        const x = i / N_POINTS;
        R[i] = 0.3 + 1.5 * Math.exp(-((x - 0.5) ** 2) / 0.01);
      }
      break;
    }
    case 'twoBumps': {
      for (let i = 0; i < N_POINTS; i++) {
        const x = i / N_POINTS;
        R[i] =
          0.2 +
          1.2 * Math.exp(-((x - 0.3) ** 2) / 0.008) +
          -0.8 * Math.exp(-((x - 0.7) ** 2) / 0.01) +
          0.5;
      }
      break;
    }
    case 'oscillating': {
      for (let i = 0; i < N_POINTS; i++) {
        const x = i / N_POINTS;
        R[i] = 0.5 + 0.8 * Math.sin(6 * Math.PI * x) + 0.3 * Math.sin(14 * Math.PI * x);
      }
      break;
    }
    case 'step': {
      for (let i = 0; i < N_POINTS; i++) {
        const x = i / N_POINTS;
        if (x < 0.25) R[i] = 1.5;
        else if (x < 0.5) R[i] = 0.2;
        else if (x < 0.75) R[i] = 1.0;
        else R[i] = -0.3;
      }
      break;
    }
  }

  return R;
}

function computeAverage(R: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < R.length; i++) sum += R[i];
  return sum / R.length;
}

function computeHistogram(
  R: Float64Array,
  minVal: number,
  maxVal: number
): Float64Array {
  const hist = new Float64Array(HIST_BINS);
  const range = maxVal - minVal || 1;

  for (let i = 0; i < R.length; i++) {
    const bin = Math.min(HIST_BINS - 1, Math.floor(((R[i] - minVal) / range) * HIST_BINS));
    hist[bin]++;
  }

  return hist;
}

export function CurvatureEvolutionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<Float64Array>(createProfile('oneBump'));
  const initialFieldRef = useRef<Float64Array>(createProfile('oneBump'));
  const animRef = useRef<number>(0);
  const playingRef = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [profile, setProfile] = useState<CurvatureProfile>('oneBump');
  const [time, setTime] = useState(0);

  playingRef.current = playing;

  const isDark = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  }, []);

  const stepEvolution = useCallback(() => {
    const R = fieldRef.current;
    const avg = computeAverage(R);
    const dt = 0.003;
    const h = 1 / N_POINTS;
    const next = new Float64Array(N_POINTS);

    // Normalized Ricci flow on scalar curvature: dR/dt = laplacian(R) + R(R - avg)
    // Simplified reaction-diffusion that drives R -> avg
    for (let i = 1; i < N_POINTS - 1; i++) {
      const laplacian = (R[i - 1] + R[i + 1] - 2 * R[i]) / (h * h);
      next[i] = R[i] + dt * (0.0001 * laplacian - 0.8 * (R[i] - avg));
    }
    // Periodic boundary
    const lap0 = (R[N_POINTS - 1] + R[1] - 2 * R[0]) / (h * h);
    next[0] = R[0] + dt * (0.0001 * lap0 - 0.8 * (R[0] - avg));
    const lapN = (R[N_POINTS - 2] + R[0] - 2 * R[N_POINTS - 1]) / (h * h);
    next[N_POINTS - 1] = R[N_POINTS - 1] + dt * (0.0001 * lapN - 0.8 * (R[N_POINTS - 1] - avg));

    fieldRef.current = next;
  }, []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const dark = isDark();
      const R = fieldRef.current;
      const initialR = initialFieldRef.current;
      const avg = computeAverage(R);

      ctx.fillStyle = dark ? '#1f2937' : '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Layout: left 65% = curvature plot, right 35% = histogram
      const plotW = Math.floor(width * 0.62);
      const histX = plotW + 30;
      const histW = width - histX - 20;

      const plotTop = 40;
      const plotBottom = height - 50;
      const plotH = plotBottom - plotTop;
      const plotLeft = 50;
      const plotRight = plotW - 10;
      const plotDataW = plotRight - plotLeft;

      // Determine value range from initial data for stable scaling
      let minVal = Infinity;
      let maxVal = -Infinity;
      for (let i = 0; i < initialR.length; i++) {
        if (initialR[i] < minVal) minVal = initialR[i];
        if (initialR[i] > maxVal) maxVal = initialR[i];
      }
      const margin = (maxVal - minVal) * 0.15 || 0.5;
      minVal -= margin;
      maxVal += margin;
      const valRange = maxVal - minVal;

      const valToY = (v: number) => plotBottom - ((v - minVal) / valRange) * plotH;

      // Draw axes
      ctx.strokeStyle = dark ? '#6b7280' : '#9ca3af';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotLeft, plotTop);
      ctx.lineTo(plotLeft, plotBottom);
      ctx.lineTo(plotRight, plotBottom);
      ctx.stroke();

      // Y axis labels
      ctx.fillStyle = dark ? '#9ca3af' : '#6b7280';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      const ySteps = 5;
      for (let i = 0; i <= ySteps; i++) {
        const v = minVal + (valRange * i) / ySteps;
        const y = valToY(v);
        ctx.fillText(v.toFixed(1), plotLeft - 5, y + 3);
        ctx.strokeStyle = dark ? 'rgba(107,114,128,0.3)' : 'rgba(156,163,175,0.3)';
        ctx.beginPath();
        ctx.moveTo(plotLeft, y);
        ctx.lineTo(plotRight, y);
        ctx.stroke();
      }

      // Labels
      ctx.fillStyle = dark ? '#d1d5db' : '#374151';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Scalar Curvature R(x)', (plotLeft + plotRight) / 2, 25);
      ctx.fillText('Position x', (plotLeft + plotRight) / 2, height - 10);

      // Draw initial profile (faded)
      ctx.strokeStyle = dark ? 'rgba(156,163,175,0.3)' : 'rgba(107,114,128,0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i < N_POINTS; i++) {
        const x = plotLeft + (i / N_POINTS) * plotDataW;
        const y = valToY(initialR[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw average line
      ctx.strokeStyle = dark ? '#f59e0b' : '#d97706';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      const avgY = valToY(avg);
      ctx.beginPath();
      ctx.moveTo(plotLeft, avgY);
      ctx.lineTo(plotRight, avgY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = dark ? '#f59e0b' : '#d97706';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`avg = ${avg.toFixed(3)}`, plotRight - 80, avgY - 6);

      // Draw current curvature profile
      ctx.strokeStyle = dark ? '#fb923c' : '#ea580c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < N_POINTS; i++) {
        const x = plotLeft + (i / N_POINTS) * plotDataW;
        const y = valToY(R[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Fill under curve
      ctx.fillStyle = dark ? 'rgba(251,146,60,0.1)' : 'rgba(234,88,12,0.08)';
      ctx.beginPath();
      for (let i = 0; i < N_POINTS; i++) {
        const x = plotLeft + (i / N_POINTS) * plotDataW;
        const y = valToY(R[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(plotRight, plotBottom);
      ctx.lineTo(plotLeft, plotBottom);
      ctx.closePath();
      ctx.fill();

      // --- Histogram ---
      const hist = computeHistogram(R, minVal, maxVal);
      let histMax = 0;
      for (let b = 0; b < HIST_BINS; b++) {
        if (hist[b] > histMax) histMax = hist[b];
      }
      histMax = Math.max(histMax, 1);

      ctx.fillStyle = dark ? '#d1d5db' : '#374151';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Distribution', histX + histW / 2, 25);

      const histTop = plotTop;
      const histBottom = plotBottom;
      const histH = histBottom - histTop;
      const barW = histW / HIST_BINS;

      // Histogram axes
      ctx.strokeStyle = dark ? '#6b7280' : '#9ca3af';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(histX, histTop);
      ctx.lineTo(histX, histBottom);
      ctx.lineTo(histX + histW, histBottom);
      ctx.stroke();

      // Bars
      for (let b = 0; b < HIST_BINS; b++) {
        const barH = (hist[b] / histMax) * histH * 0.9;
        const x = histX + b * barW;
        const y = histBottom - barH;

        ctx.fillStyle = dark ? 'rgba(251,146,60,0.6)' : 'rgba(234,88,12,0.5)';
        ctx.fillRect(x + 1, y, barW - 2, barH);
        ctx.strokeStyle = dark ? '#fb923c' : '#ea580c';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x + 1, y, barW - 2, barH);
      }

      // Average line on histogram
      const avgBinX = histX + ((avg - minVal) / valRange) * histW;
      ctx.strokeStyle = dark ? '#f59e0b' : '#d97706';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(avgBinX, histTop);
      ctx.lineTo(avgBinX, histBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Y-axis label for histogram
      ctx.fillStyle = dark ? '#9ca3af' : '#6b7280';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('R value', histX + histW / 2, height - 10);
    },
    [isDark]
  );

  const resetProfile = useCallback(
    (p: CurvatureProfile) => {
      const initial = createProfile(p);
      fieldRef.current = new Float64Array(initial);
      initialFieldRef.current = initial;
      setTime(0);
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const container = canvas.parentElement;
    if (!container) return;

    const resize = () => {
      const w = container.clientWidth;
      const h = Math.min(400, Math.floor(w * 0.55));
      canvas.width = w;
      canvas.height = h;
    };

    resize();
    window.addEventListener('resize', resize);

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);

      if (playingRef.current) {
        for (let s = 0; s < 3; s++) {
          stepEvolution();
        }
        setTime((t) => t + 0.009);
      }

      draw(ctx, canvas.width, canvas.height);
    };

    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [draw, stepEvolution]);

  useEffect(() => {
    resetProfile(profile);
  }, [profile, resetProfile]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div className="relative w-full" style={{ minHeight: 220 }}>
        <canvas ref={canvasRef} className="w-full rounded" />
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <ActionButton primary size="default" onClick={() => setPlaying(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            resetProfile(profile);
            setPlaying(false);
          }}
          size="default"
        >
          Reset
        </ActionButton>
        <span className="text-sm text-muted-foreground font-mono">
          t = {time.toFixed(2)}
        </span>
      </div>

      {/* Profile selector */}
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="text-sm text-muted-foreground self-center">Profile:</span>
        {PROFILES.map((p) => (
          <ToggleButton
            pressed={p.key === profile}
            onPressedChange={() => {
              setProfile(p.key);
              setPlaying(false);
            }}
            size="default"
            key={p.key}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div className="w-5 h-0.5 bg-orange-500" />
          <span>Current R(x)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-5 h-0.5 border-t border-dashed border-gray-400" />
          <span>Initial R(x)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-5 h-0.5 border-t border-dashed border-amber-500" />
          <span>Average (target)</span>
        </div>
      </div>
    </div>
  );
}
