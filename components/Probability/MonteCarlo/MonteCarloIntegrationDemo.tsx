'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

interface SamplePoint {
  x: number;
  y: number;
  below: boolean;
}

interface AreaEstimate {
  n: number;
  estimate: number;
}

interface PresetFunction {
  label: string;
  fn: (x: number) => number;
  exact: number;
  xRange: [number, number];
  yMax: number;
  formula: string;
}

const PRESETS: PresetFunction[] = [
  {
    label: 'sin(x) on [0, pi]',
    fn: (x) => Math.sin(x),
    exact: 2.0,
    xRange: [0, Math.PI],
    yMax: 1.2,
    formula: '\u222B sin(x) dx = 2.0',
  },
  {
    label: 'x^2 on [0, 1]',
    fn: (x) => x * x,
    exact: 1 / 3,
    xRange: [0, 1],
    yMax: 1.2,
    formula: '\u222B x\u00B2 dx = 1/3',
  },
  {
    label: '√x on [0, 1]',
    fn: (x) => Math.sqrt(x),
    exact: 2 / 3,
    xRange: [0, 1],
    yMax: 1.2,
    formula: '\u222B \u221Ax dx = 2/3',
  },
  {
    label: 'e^(-x^2) on [0, 2]',
    fn: (x) => Math.exp(-x * x),
    exact: 0.8820813908,
    xRange: [0, 2],
    yMax: 1.2,
    formula: '\u222B e^(-x\u00B2) dx \u2248 0.8821',
  },
];

export function MonteCarloIntegrationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    samples: [] as SamplePoint[],
    belowCount: 0,
    estimates: [] as AreaEstimate[],
    running: false,
  });

  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(10);
  const [presetIndex, setPresetIndex] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [displayCount, setDisplayCount] = useState(0);
  const [displayEstimate, setDisplayEstimate] = useState(0);

  const W = 700;
  const H = 500;

  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    stateRef.current.samples = [];
    stateRef.current.belowCount = 0;
    stateRef.current.estimates = [];
    setDisplayCount(0);
    setDisplayEstimate(0);

    const preset = PRESETS[presetIndex];
    const { fn, xRange, yMax, exact } = preset;
    const [xMin, xMax] = xRange;
    const boxArea = (xMax - xMin) * yMax;

    const PLOT_LEFT = 50;
    const PLOT_RIGHT = 380;
    const PLOT_TOP = 50;
    const PLOT_BOTTOM = H - 60;
    const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
    const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

    const CONV_LEFT = 420;
    const CONV_RIGHT = W - 20;
    const CONV_TOP = 60;
    const CONV_BOTTOM = H - 60;
    const CONV_WIDTH = CONV_RIGHT - CONV_LEFT;
    const CONV_HEIGHT = CONV_BOTTOM - CONV_TOP;

    const draw = () => {
      const state = stateRef.current;

      if (state.running) {
        for (let i = 0; i < speed; i++) {
          const x = xMin + Math.random() * (xMax - xMin);
          const y = Math.random() * yMax;
          const below = y <= fn(x);
          state.samples.push({ x, y, below });
          if (below) state.belowCount++;

          const total = state.samples.length;
          const estimate = (state.belowCount / total) * boxArea;

          if (
            total <= 100 ||
            total % 10 === 0 ||
            (total > 1000 && total % 50 === 0)
          ) {
            state.estimates.push({ n: total, estimate });
            if (state.estimates.length > 2000) {
              state.estimates = state.estimates.filter(
                (_, idx) => idx % 2 === 0 || idx > state.estimates.length - 500
              );
            }
          }
        }
        const total = state.samples.length;
        setDisplayCount(total);
        setDisplayEstimate((state.belowCount / total) * boxArea);
      }

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      // === LEFT: Function plot with sample points ===

      // Title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      fillMathText(ctx, preset.formula, PLOT_LEFT + PLOT_WIDTH / 2, 30);

      // Plot background (bounding box)
      ctx.fillStyle = '#0d0d22';
      ctx.fillRect(PLOT_LEFT, PLOT_TOP, PLOT_WIDTH, PLOT_HEIGHT);

      // Grid
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 5; i++) {
        const yy = PLOT_TOP + (PLOT_HEIGHT / 5) * i;
        ctx.beginPath();
        ctx.moveTo(PLOT_LEFT, yy);
        ctx.lineTo(PLOT_RIGHT, yy);
        ctx.stroke();
      }
      for (let i = 0; i <= 5; i++) {
        const xx = PLOT_LEFT + (PLOT_WIDTH / 5) * i;
        ctx.beginPath();
        ctx.moveTo(xx, PLOT_TOP);
        ctx.lineTo(xx, PLOT_BOTTOM);
        ctx.stroke();
      }

      // Draw sample points
      const samples = state.samples;
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const px = PLOT_LEFT + ((s.x - xMin) / (xMax - xMin)) * PLOT_WIDTH;
        const py = PLOT_BOTTOM - (s.y / yMax) * PLOT_HEIGHT;
        ctx.fillStyle = s.below
          ? 'rgba(245, 158, 11, 0.6)'
          : 'rgba(59, 130, 246, 0.4)';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }

      // Draw function curve
      ctx.beginPath();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      for (let px = 0; px <= PLOT_WIDTH; px++) {
        const x = xMin + (px / PLOT_WIDTH) * (xMax - xMin);
        const y = fn(x);
        const cy = PLOT_BOTTOM - (y / yMax) * PLOT_HEIGHT;
        if (px === 0) ctx.moveTo(PLOT_LEFT + px, cy);
        else ctx.lineTo(PLOT_LEFT + px, cy);
      }
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(xMin.toFixed(1), PLOT_LEFT, PLOT_BOTTOM + 14);
      ctx.fillText(xMax.toFixed(2), PLOT_RIGHT, PLOT_BOTTOM + 14);
      ctx.textAlign = 'right';
      ctx.fillText('0', PLOT_LEFT - 4, PLOT_BOTTOM + 3);
      ctx.fillText(yMax.toFixed(1), PLOT_LEFT - 4, PLOT_TOP + 4);

      // Estimated area text
      const total = state.samples.length;
      const est = total > 0 ? (state.belowCount / total) * boxArea : 0;
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, total > 0 ? `Area \u2248 ${est.toFixed(4)}` : 'Area \u2248 ?',
        PLOT_LEFT + PLOT_WIDTH / 2,
        PLOT_BOTTOM + 35
      );
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      fillMathText(ctx, `Exact: ${exact.toFixed(4)}`, PLOT_LEFT + PLOT_WIDTH / 2, PLOT_BOTTOM + 52);

      // === Separator ===
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(400, 10);
      ctx.lineTo(400, H - 10);
      ctx.stroke();

      // === RIGHT: Convergence / error chart ===

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Error vs Samples', CONV_LEFT + CONV_WIDTH / 2, CONV_TOP - 25);

      // Plot background
      ctx.fillStyle = '#0d0d22';
      ctx.fillRect(CONV_LEFT, CONV_TOP, CONV_WIDTH, CONV_HEIGHT);

      // Grid
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const yy = CONV_TOP + (CONV_HEIGHT / 4) * i;
        ctx.beginPath();
        ctx.moveTo(CONV_LEFT, yy);
        ctx.lineTo(CONV_RIGHT, yy);
        ctx.stroke();
      }

      // Error scale: 0 to max error
      const maxError = 1.0;

      // Zero line
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CONV_LEFT, CONV_BOTTOM);
      ctx.lineTo(CONV_RIGHT, CONV_BOTTOM);
      ctx.stroke();

      // Draw 1/sqrt(N) reference curve
      const estimates = state.estimates;
      if (estimates.length > 1) {
        const nMax = Math.max(estimates[estimates.length - 1].n, 100);

        // 1/sqrt(N) reference
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        for (let px = 0; px <= CONV_WIDTH; px += 2) {
          const logN = (px / CONV_WIDTH) * Math.log(nMax);
          const n = Math.exp(logN);
          if (n < 1) continue;
          const refError = Math.min(1.0 / Math.sqrt(n), maxError);
          const cy = CONV_BOTTOM - (refError / maxError) * CONV_HEIGHT;
          if (px === 0) ctx.moveTo(CONV_LEFT + px, cy);
          else ctx.lineTo(CONV_LEFT + px, cy);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Actual error
        ctx.beginPath();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.5;
        let started = false;
        for (const est of estimates) {
          const px =
            CONV_LEFT + (Math.log(est.n) / Math.log(nMax)) * CONV_WIDTH;
          const error = Math.min(Math.abs(est.estimate - exact), maxError);
          const py = CONV_BOTTOM - (error / maxError) * CONV_HEIGHT;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }

      // Y-axis labels for error
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('0', CONV_LEFT - 4, CONV_BOTTOM + 3);
      ctx.fillText(maxError.toFixed(1), CONV_LEFT - 4, CONV_TOP + 4);

      // Legend
      ctx.fillStyle = '#22d3ee';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('\u2014 actual error', CONV_LEFT + 4, CONV_BOTTOM + 20);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
      ctx.fillText('--- 1/\u221AN rate', CONV_LEFT + 100, CONV_BOTTOM + 20);

      // X-axis label
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('samples (log scale)', CONV_LEFT + CONV_WIDTH / 2, CONV_BOTTOM + 35);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [resetKey, speed, presetIndex]);

  const handleReset = () => {
    setRunning(false);
    setResetKey((k) => k + 1);
  };

  const handlePresetChange = (idx: number) => {
    setPresetIndex(idx);
    setRunning(false);
    setResetKey((k) => k + 1);
  };

  const preset = PRESETS[presetIndex];
  const errorPct =
    displayCount > 0
      ? Math.abs(((displayEstimate - preset.exact) / preset.exact) * 100).toFixed(3)
      : '--';

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Function
            </label>
            <select
              value={presetIndex}
              onChange={(e) => handlePresetChange(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {PRESETS.map((p, i) => (
                <option key={i} value={i}>
                  <MathText>{p.label}</MathText>
                </option>
              ))}
            </select>
          </div>

          <ActionButton
            primary
            size="default"
            onClick={running ? () => setRunning(false) : () => setRunning(true)}
            className="gap-1.5"
          >
            {running ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            {running ? 'Pause' : 'Start'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </ActionButton>

          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <span>Speed: {speed}</span>
            <RangeInput
              min={1}
              max={100}
              step={1}
              value={speed}
              onChange={(e) => setSpeed(parseInt(e.target.value))}
              className="w-28"
            />
          </label>
        </div>

        <div className="flex items-center gap-6 text-sm text-muted-foreground">
          <span>
            Samples: <strong className="text-foreground">{displayCount.toLocaleString()}</strong>
          </span>
          <span>
            Estimated: <strong className="text-module">
              {displayCount > 0 ? displayEstimate.toFixed(4) : '--'}
            </strong>
          </span>
          <span>
            Exact: <strong className="text-foreground">{preset.exact.toFixed(4)}</strong>
          </span>
          <span>
            Error: <strong className="text-foreground"><MathText>{errorPct}</MathText>%</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
