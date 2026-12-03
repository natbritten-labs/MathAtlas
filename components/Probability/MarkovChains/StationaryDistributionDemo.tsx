'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const TRANSITION_MATRIX = [
  [0.5, 0.3, 0.2],
  [0.2, 0.5, 0.3],
  [0.3, 0.2, 0.5],
];

const STATE_LABELS = ['State 1', 'State 2', 'State 3'];
const N_STATES = 3;

// Compute stationary distribution by repeated matrix multiplication
function computeStationary(matrix: number[][]): number[] {
  const n = matrix.length;
  let dist = new Array(n).fill(1 / n);
  for (let iter = 0; iter < 200; iter++) {
    const next = new Array(n).fill(0);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        next[j] += dist[i] * matrix[i][j];
      }
    }
    dist = next;
  }
  return dist;
}

type StartingDist = 'all-state-1' | 'uniform' | 'custom';

function getInitialCounts(mode: StartingDist, total: number): number[] {
  if (mode === 'all-state-1') {
    return [total, 0, 0];
  } else if (mode === 'uniform') {
    const base = Math.floor(total / N_STATES);
    const counts = new Array(N_STATES).fill(base);
    counts[0] += total - base * N_STATES;
    return counts;
  } else {
    // custom: weighted toward state 3
    return [
      Math.round(total * 0.1),
      Math.round(total * 0.2),
      total - Math.round(total * 0.1) - Math.round(total * 0.2),
    ];
  }
}

export function StationaryDistributionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const TOTAL_PARTICLES = 200;
  const stationary = computeStationary(TRANSITION_MATRIX);

  const stateRef = useRef({
    counts: getInitialCounts('all-state-1', TOTAL_PARTICLES),
    history: [] as number[][],
    running: false,
    step: 0,
  });

  const [startDist, setStartDist] = useState<StartingDist>('all-state-1');
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(3);
  const [resetKey, setResetKey] = useState(0);

  const W = 700;
  const H = 500;

  useEffect(() => {
    const counts = getInitialCounts(startDist, TOTAL_PARTICLES);
    stateRef.current = {
      counts,
      history: [counts.slice()],
      running: false,
      step: 0,
    };
    setRunning(false);
  }, [startDist, resetKey]);

  const doStep = useCallback(() => {
    const s = stateRef.current;
    const newCounts = new Array(N_STATES).fill(0);

    // For each state, distribute its particles according to transition probabilities
    for (let i = 0; i < N_STATES; i++) {
      let remaining = s.counts[i];
      for (let j = 0; j < N_STATES - 1; j++) {
        // Binomial-like distribution of particles
        let moved = 0;
        for (let p = 0; p < remaining; p++) {
          if (Math.random() < TRANSITION_MATRIX[i][j] / (1 - TRANSITION_MATRIX[i].slice(0, j).reduce((a, b) => a + b, 0))) {
            moved++;
          }
        }
        moved = Math.min(moved, remaining);
        newCounts[j] += moved;
        remaining -= moved;
      }
      newCounts[N_STATES - 1] += remaining;
    }

    s.counts = newCounts;
    s.step++;
    s.history.push(newCounts.slice());
    if (s.history.length > 300) {
      s.history = s.history.slice(-200);
    }
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const s = stateRef.current;
    const colors = ['#fbbf24', '#f59e0b', '#d97706'];

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Convergence to Stationary Distribution', W / 2, 18);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Step: ${s.step}`, W - 20, 18);

    // === Bar chart: current distribution vs stationary ===
    const barTop = 50;
    const barBottom = 230;
    const barLeft = 80;
    const barRight = W - 80;
    const barH = barBottom - barTop;
    const barW = (barRight - barLeft - (N_STATES - 1) * 30) / N_STATES;

    // Background
    ctx.fillStyle = '#0d0d22';
    ctx.fillRect(barLeft - 10, barTop - 10, barRight - barLeft + 20, barH + 30);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Population Fraction per State', (barLeft + barRight) / 2, barTop - 16);

    for (let i = 0; i < N_STATES; i++) {
      const x = barLeft + i * (barW + 30);
      const frac = s.counts[i] / TOTAL_PARTICLES;
      const h = frac * barH * 0.9;

      // Current distribution bar
      ctx.fillStyle = colors[i];
      ctx.fillRect(x, barBottom - h, barW * 0.6, h);

      // Stationary target line (dashed)
      const targetH = stationary[i] * barH * 0.9;
      const targetY = barBottom - targetH;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(x - 5, targetY);
      ctx.lineTo(x + barW + 5, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Labels
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(STATE_LABELS[i], x + barW * 0.3, barBottom + 14);

      // Current fraction
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px monospace';
      ctx.fillText((frac * 100).toFixed(1) + '%', x + barW * 0.3, barBottom - h - 6);

      // Target fraction
      ctx.fillStyle = '#64748b';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('target: ' + (stationary[i] * 100).toFixed(1) + '%', x + barW * 0.7, targetY + 4);
    }

    // === History plot: fraction over time ===
    const plotTop = 270;
    const plotBottom = H - 40;
    const plotLeft = 80;
    const plotRight = W - 40;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    ctx.fillStyle = '#0d0d22';
    ctx.fillRect(plotLeft - 10, plotTop - 10, plotW + 20, plotH + 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Distribution Over Time', (plotLeft + plotRight) / 2, plotTop - 16);

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let y = 0; y <= 4; y++) {
      const yy = plotTop + (plotH / 4) * y;
      ctx.beginPath();
      ctx.moveTo(plotLeft, yy);
      ctx.lineTo(plotRight, yy);
      ctx.stroke();
    }

    // Y-axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('100%', plotLeft - 4, plotTop + 4);
    ctx.fillText('50%', plotLeft - 4, plotTop + plotH / 2 + 4);
    ctx.fillText('0%', plotLeft - 4, plotBottom + 4);

    // Draw history lines
    const hist = s.history;
    if (hist.length > 1) {
      const xMax = Math.max(hist.length, 50);
      for (let si = 0; si < N_STATES; si++) {
        ctx.beginPath();
        ctx.strokeStyle = colors[si];
        ctx.lineWidth = 2;
        for (let t = 0; t < hist.length; t++) {
          const px = plotLeft + (t / xMax) * plotW;
          const frac = hist[t][si] / TOTAL_PARTICLES;
          const py = plotBottom - frac * plotH;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Stationary target dashed line
        ctx.strokeStyle = colors[si];
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.globalAlpha = 0.4;
        const targetY = plotBottom - stationary[si] * plotH;
        ctx.beginPath();
        ctx.moveTo(plotLeft, targetY);
        ctx.lineTo(plotRight, targetY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
    }

    // === Transition matrix display ===
    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Transition Matrix P:', 20, plotTop);

    ctx.font = '9px monospace';
    ctx.fillStyle = '#94a3b8';
    for (let i = 0; i < N_STATES; i++) {
      const row = TRANSITION_MATRIX[i].map((v) => v.toFixed(1)).join('  ');
      ctx.fillText(`[ ${row} ]`, 20, plotTop + 16 + i * 14);
    }

    ctx.fillText('Stationary:', 20, plotTop + 16 + N_STATES * 14 + 10);
    ctx.fillStyle = '#fbbf24';
    const piStr = stationary.map((v) => v.toFixed(3)).join(', ');
    ctx.fillText(`[ ${piStr} ]`, 20, plotTop + 16 + N_STATES * 14 + 24);
  }, [W, H, stationary]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);

    let frameCount = 0;
    const loop = () => {
      frameCount++;
      const interval = Math.max(1, 12 - speed * 2);
      if (stateRef.current.running && frameCount % interval === 0) {
        doStep();
      }
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, doStep, speed, resetKey, startDist]);

  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  const handleReset = () => {
    setRunning(false);
    setResetKey((k) => k + 1);
  };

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
              Starting Distribution
            </label>
            <select
              value={startDist}
              onChange={(e) => setStartDist(e.target.value as StartingDist)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              <option value="all-state-1">All in State 1</option>
              <option value="uniform">Uniform</option>
              <option value="custom">Weighted toward State 3</option>
            </select>
          </div>
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>Speed: {speed}</span>
            <RangeInput
              min={1}
              max={5}
              step={1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-28"
            />
          </label>
        </div>
        <div className="flex items-center gap-3">
          <ActionButton
            primary
            size="default"
            onClick={() => setRunning(!running)}
            className="gap-1.5"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          {TOTAL_PARTICLES} particles transition simultaneously at each step. Dashed lines
          show the theoretical stationary distribution. Regardless of the starting distribution,
          the population fractions converge to the same stationary values.
        </p>
      </div>
    </div>
  );
}
