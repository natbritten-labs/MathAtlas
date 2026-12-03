'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type Preset = 'bumpy' | 'onePeak' | 'random' | 'twoPeaks';

const PRESETS: { key: Preset; label: string }[] = [
  { key: 'bumpy', label: 'Bumpy' },
  { key: 'onePeak', label: 'One Peak' },
  { key: 'random', label: 'Random' },
  { key: 'twoPeaks', label: 'Two Peaks' },
];

const GRID_N = 80;

function createInitialField(preset: Preset): Float64Array {
  const field = new Float64Array(GRID_N * GRID_N);

  switch (preset) {
    case 'bumpy': {
      for (let j = 0; j < GRID_N; j++) {
        for (let i = 0; i < GRID_N; i++) {
          const x = (i / GRID_N) * 2 - 1;
          const y = (j / GRID_N) * 2 - 1;
          field[j * GRID_N + i] =
            0.8 * Math.exp(-((x - 0.3) ** 2 + (y - 0.2) ** 2) / 0.04) +
            0.5 * Math.exp(-((x + 0.4) ** 2 + (y + 0.3) ** 2) / 0.06) +
            0.6 * Math.exp(-((x + 0.1) ** 2 + (y - 0.5) ** 2) / 0.03) +
            -0.4 * Math.exp(-((x - 0.5) ** 2 + (y + 0.4) ** 2) / 0.05) +
            0.3 * Math.exp(-((x - 0.1) ** 2 + (y + 0.1) ** 2) / 0.08);
        }
      }
      break;
    }
    case 'onePeak': {
      for (let j = 0; j < GRID_N; j++) {
        for (let i = 0; i < GRID_N; i++) {
          const x = (i / GRID_N) * 2 - 1;
          const y = (j / GRID_N) * 2 - 1;
          field[j * GRID_N + i] = 1.2 * Math.exp(-(x * x + y * y) / 0.05);
        }
      }
      break;
    }
    case 'random': {
      const seeds: { cx: number; cy: number; amp: number; sig: number }[] = [];
      for (let k = 0; k < 12; k++) {
        seeds.push({
          cx: Math.random() * 2 - 1,
          cy: Math.random() * 2 - 1,
          amp: (Math.random() - 0.3) * 1.0,
          sig: 0.02 + Math.random() * 0.06,
        });
      }
      for (let j = 0; j < GRID_N; j++) {
        for (let i = 0; i < GRID_N; i++) {
          const x = (i / GRID_N) * 2 - 1;
          const y = (j / GRID_N) * 2 - 1;
          let val = 0;
          for (const s of seeds) {
            val += s.amp * Math.exp(-((x - s.cx) ** 2 + (y - s.cy) ** 2) / s.sig);
          }
          field[j * GRID_N + i] = val;
        }
      }
      break;
    }
    case 'twoPeaks': {
      for (let j = 0; j < GRID_N; j++) {
        for (let i = 0; i < GRID_N; i++) {
          const x = (i / GRID_N) * 2 - 1;
          const y = (j / GRID_N) * 2 - 1;
          field[j * GRID_N + i] =
            1.0 * Math.exp(-((x - 0.4) ** 2 + (y - 0.3) ** 2) / 0.04) +
            -0.8 * Math.exp(-((x + 0.4) ** 2 + (y + 0.3) ** 2) / 0.04);
        }
      }
      break;
    }
  }

  return field;
}

function computeCurvatureStats(field: Float64Array): { min: number; max: number; avg: number } {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  const h = 2 / GRID_N;

  for (let j = 1; j < GRID_N - 1; j++) {
    for (let i = 1; i < GRID_N - 1; i++) {
      const idx = j * GRID_N + i;
      const u = field[idx];
      const laplacian =
        (field[idx - 1] + field[idx + 1] + field[idx - GRID_N] + field[idx + GRID_N] - 4 * u) /
        (h * h);
      const R = -2 * Math.exp(-2 * u) * laplacian;
      if (R < min) min = R;
      if (R > max) max = R;
      sum += R;
    }
  }

  const count = (GRID_N - 2) * (GRID_N - 2);
  return { min, max, avg: sum / count };
}

function heatmapColor(val: number, minVal: number, maxVal: number, isDark: boolean): [number, number, number] {
  const range = maxVal - minVal || 1;
  const t = Math.max(0, Math.min(1, (val - minVal) / range));

  if (t < 0.25) {
    const s = t / 0.25;
    return isDark
      ? [Math.floor(20 + 40 * s), Math.floor(40 + 80 * s), Math.floor(180 + 60 * s)]
      : [Math.floor(40 + 60 * s), Math.floor(60 + 100 * s), Math.floor(200 + 55 * s)];
  } else if (t < 0.5) {
    const s = (t - 0.25) / 0.25;
    return isDark
      ? [Math.floor(60 + 60 * s), Math.floor(120 + 80 * s), Math.floor(240 - 120 * s)]
      : [Math.floor(100 + 80 * s), Math.floor(160 + 60 * s), Math.floor(255 - 155 * s)];
  } else if (t < 0.75) {
    const s = (t - 0.5) / 0.25;
    return isDark
      ? [Math.floor(120 + 100 * s), Math.floor(200 - 60 * s), Math.floor(120 - 80 * s)]
      : [Math.floor(180 + 55 * s), Math.floor(220 - 80 * s), Math.floor(100 - 60 * s)];
  } else {
    const s = (t - 0.75) / 0.25;
    return isDark
      ? [Math.floor(220 + 35 * s), Math.floor(140 - 50 * s), Math.floor(40 + 20 * s)]
      : [Math.floor(235 + 20 * s), Math.floor(140 - 60 * s), Math.floor(40 + 10 * s)];
  }
}

export function SurfaceRicciFlowDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<Float64Array>(createInitialField('bumpy'));
  const animRef = useRef<number>(0);
  const playingRef = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [preset, setPreset] = useState<Preset>('bumpy');
  const [speed, setSpeed] = useState(1);
  const [stats, setStats] = useState({ min: 0, max: 0, avg: 0 });
  const [stepCount, setStepCount] = useState(0);

  playingRef.current = playing;

  const isDark = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  }, []);

  const drawField = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const field = fieldRef.current;
      let minVal = Infinity;
      let maxVal = -Infinity;
      for (let k = 0; k < field.length; k++) {
        if (field[k] < minVal) minVal = field[k];
        if (field[k] > maxVal) maxVal = field[k];
      }

      const dark = isDark();
      const cellW = width / GRID_N;
      const cellH = height / GRID_N;
      const imageData = ctx.createImageData(width, height);

      for (let j = 0; j < GRID_N; j++) {
        for (let i = 0; i < GRID_N; i++) {
          const val = field[j * GRID_N + i];
          const [r, g, b] = heatmapColor(val, minVal, maxVal, dark);

          const x0 = Math.floor(i * cellW);
          const x1 = Math.floor((i + 1) * cellW);
          const y0 = Math.floor(j * cellH);
          const y1 = Math.floor((j + 1) * cellH);

          for (let py = y0; py < y1 && py < height; py++) {
            for (let px = x0; px < x1 && px < width; px++) {
              const idx = (py * width + px) * 4;
              imageData.data[idx] = r;
              imageData.data[idx + 1] = g;
              imageData.data[idx + 2] = b;
              imageData.data[idx + 3] = 255;
            }
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // Grid overlay
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 0.5;
      const gridStep = 10;
      for (let i = 0; i <= GRID_N; i += gridStep) {
        const x = (i / GRID_N) * width;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let j = 0; j <= GRID_N; j += gridStep) {
        const y = (j / GRID_N) * height;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Distorted grid to show metric stretching
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1;
      const metricStep = GRID_N / 8;
      for (let gj = 0; gj < 8; gj++) {
        ctx.beginPath();
        for (let gi = 0; gi <= 8; gi++) {
          const ci = Math.floor(gi * metricStep);
          const cj = Math.floor(gj * metricStep);
          const idx = Math.min(cj, GRID_N - 1) * GRID_N + Math.min(ci, GRID_N - 1);
          const scale = Math.exp(field[idx]);
          const baseX = (ci / GRID_N) * width;
          const baseY = (cj / GRID_N) * height;
          const offsetX = (scale - 1) * 2;
          const offsetY = (scale - 1) * 2;
          if (gi === 0) {
            ctx.moveTo(baseX + offsetX, baseY + offsetY);
          } else {
            ctx.lineTo(baseX + offsetX, baseY + offsetY);
          }
        }
        ctx.stroke();
      }
    },
    [isDark]
  );

  const stepFlow = useCallback(
    (stepsPerFrame: number) => {
      const field = fieldRef.current;
      const h = 2 / GRID_N;
      const dt = 0.0002 * stepsPerFrame;
      const next = new Float64Array(field.length);

      // Copy boundary
      for (let i = 0; i < GRID_N; i++) {
        next[i] = field[i];
        next[(GRID_N - 1) * GRID_N + i] = field[(GRID_N - 1) * GRID_N + i];
        next[i * GRID_N] = field[i * GRID_N];
        next[i * GRID_N + GRID_N - 1] = field[i * GRID_N + GRID_N - 1];
      }

      // Ricci flow on conformal factor: du/dt = e^(-2u) * laplacian(u)
      // With normalization term to prevent collapse
      let totalU = 0;
      let count = 0;
      for (let j = 1; j < GRID_N - 1; j++) {
        for (let i = 1; i < GRID_N - 1; i++) {
          totalU += field[j * GRID_N + i];
          count++;
        }
      }
      const avgU = totalU / count;

      for (let j = 1; j < GRID_N - 1; j++) {
        for (let i = 1; i < GRID_N - 1; i++) {
          const idx = j * GRID_N + i;
          const u = field[idx];
          const laplacian =
            (field[idx - 1] + field[idx + 1] + field[idx - GRID_N] + field[idx + GRID_N] - 4 * u) /
            (h * h);
          const expFactor = Math.exp(-2 * Math.max(-3, Math.min(3, u)));
          // Normalized flow: add term to preserve average
          next[idx] = u + dt * (expFactor * laplacian - 0.5 * (u - avgU));
        }
      }

      // Neumann boundary conditions (zero flux)
      for (let i = 1; i < GRID_N - 1; i++) {
        next[i] = next[GRID_N + i];
        next[(GRID_N - 1) * GRID_N + i] = next[(GRID_N - 2) * GRID_N + i];
        next[i * GRID_N] = next[i * GRID_N + 1];
        next[i * GRID_N + GRID_N - 1] = next[i * GRID_N + GRID_N - 2];
      }

      fieldRef.current = next;
    },
    []
  );

  const resetField = useCallback(
    (p: Preset) => {
      fieldRef.current = createInitialField(p);
      setStepCount(0);
      setStats(computeCurvatureStats(fieldRef.current));
    },
    []
  );

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const container = canvas.parentElement;
    if (!container) return;

    const resize = () => {
      const w = container.clientWidth;
      const h = Math.min(400, Math.floor(w * 0.6));
      canvas.width = w;
      canvas.height = h;
    };

    resize();
    window.addEventListener('resize', resize);

    let frameCount = 0;

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);

      if (playingRef.current) {
        const stepsPerFrame = Math.max(1, Math.round(speed * 3));
        stepFlow(stepsPerFrame);
        setStepCount((c) => c + stepsPerFrame);
      }

      frameCount++;
      if (frameCount % 5 === 0) {
        setStats(computeCurvatureStats(fieldRef.current));
      }

      drawField(ctx, canvas.width, canvas.height);
    };

    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [drawField, stepFlow, speed]);

  // Reset on preset change
  useEffect(() => {
    resetField(preset);
  }, [preset, resetField]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div className="relative w-full" style={{ minHeight: 240 }}>
        <canvas ref={canvasRef} className="w-full rounded" />
      </div>

      {/* Curvature stats */}
      <div className="mt-3 grid grid-cols-3 gap-3 text-center">
        <div className="bg-muted/50 rounded-md p-2">
          <div className="text-xs text-muted-foreground">Min R</div>
          <div className="text-sm font-mono font-semibold text-blue-600 dark:text-blue-400">
            {stats.min.toFixed(3)}
          </div>
        </div>
        <div className="bg-muted/50 rounded-md p-2">
          <div className="text-xs text-muted-foreground">Avg R</div>
          <div className="text-sm font-mono font-semibold text-module">
            {stats.avg.toFixed(3)}
          </div>
        </div>
        <div className="bg-muted/50 rounded-md p-2">
          <div className="text-xs text-muted-foreground">Max R</div>
          <div className="text-sm font-mono font-semibold text-red-600 dark:text-red-400">
            {stats.max.toFixed(3)}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <ActionButton primary size="default" onClick={() => setPlaying(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={() => resetField(preset)} size="default">
          Reset
        </ActionButton>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <label htmlFor="ricci-speed">Speed:</label>
          <RangeInput
            id="ricci-speed"
            min={0.2}
            max={5}
            step={0.2}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-24"
          />
          <span className="font-mono w-10">{speed.toFixed(1)}x</span>
        </div>
        <span className="text-xs text-muted-foreground font-mono">
          step {stepCount}
        </span>
      </div>

      {/* Preset selector */}
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="text-sm text-muted-foreground self-center">Initial:</span>
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={p.key === preset}
            onPressedChange={() => {
              setPreset(p.key);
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
      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded" style={{ background: 'rgb(235, 100, 40)' }} />
          <span>High u (hills)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded" style={{ background: 'rgb(60, 160, 240)' }} />
          <span>Low u (valleys)</span>
        </div>
        <span className="ml-auto">Grid lines show metric distortion</span>
      </div>
    </div>
  );
}
