'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Point {
  x: number;
  y: number;
  inside: boolean;
}

interface PiEstimate {
  n: number;
  estimate: number;
}

export function EstimatePiDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    points: [] as Point[],
    insideCount: 0,
    estimates: [] as PiEstimate[],
    running: false,
  });

  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(10);
  const [resetKey, setResetKey] = useState(0);
  const [displayCount, setDisplayCount] = useState(0);
  const [displayPi, setDisplayPi] = useState(0);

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

    stateRef.current.points = [];
    stateRef.current.insideCount = 0;
    stateRef.current.estimates = [];
    setDisplayCount(0);
    setDisplayPi(0);

    const SQUARE_LEFT = 30;
    const SQUARE_TOP = 40;
    const SQUARE_SIZE = 300;
    const PLOT_LEFT = 380;
    const PLOT_RIGHT = W - 20;
    const PLOT_TOP = 60;
    const PLOT_BOTTOM = H - 50;
    const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
    const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

    const draw = () => {
      const state = stateRef.current;

      // Add new points if running
      if (state.running) {
        for (let i = 0; i < speed; i++) {
          const x = Math.random() * 2 - 1;
          const y = Math.random() * 2 - 1;
          const inside = x * x + y * y <= 1;
          state.points.push({ x, y, inside });
          if (inside) state.insideCount++;

          const total = state.points.length;
          const estimate = (4 * state.insideCount) / total;

          // Record estimates at logarithmic intervals
          if (
            total <= 100 ||
            total % 10 === 0 ||
            (total > 1000 && total % 50 === 0)
          ) {
            state.estimates.push({ n: total, estimate });
            // Keep estimates manageable
            if (state.estimates.length > 2000) {
              state.estimates = state.estimates.filter(
                (_, idx) => idx % 2 === 0 || idx > state.estimates.length - 500
              );
            }
          }
        }
        setDisplayCount(state.points.length);
        setDisplayPi((4 * state.insideCount) / state.points.length);
      }

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      // === LEFT: Square with inscribed circle ===

      // Square border
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(SQUARE_LEFT, SQUARE_TOP, SQUARE_SIZE, SQUARE_SIZE);

      // Inscribed circle
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(
        SQUARE_LEFT + SQUARE_SIZE / 2,
        SQUARE_TOP + SQUARE_SIZE / 2,
        SQUARE_SIZE / 2,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      // Draw points
      const pts = state.points;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const px = SQUARE_LEFT + ((pt.x + 1) / 2) * SQUARE_SIZE;
        const py = SQUARE_TOP + ((1 - pt.y) / 2) * SQUARE_SIZE;
        ctx.fillStyle = pt.inside ? 'rgba(245, 158, 11, 0.7)' : 'rgba(59, 130, 246, 0.5)';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }

      // Labels for square area
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('(-1, 1)', SQUARE_LEFT, SQUARE_TOP - 6);
      ctx.fillText('(1, -1)', SQUARE_LEFT + SQUARE_SIZE, SQUARE_TOP + SQUARE_SIZE + 14);

      // Pi estimate large text
      const total = state.points.length;
      const piEst = total > 0 ? (4 * state.insideCount) / total : 0;
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        total > 0 ? `\u03C0 \u2248 ${piEst.toFixed(4)}` : '\u03C0 \u2248 ?',
        SQUARE_LEFT + SQUARE_SIZE / 2,
        SQUARE_TOP + SQUARE_SIZE + 40
      );

      // Ratio text
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText(
        `Inside: ${state.insideCount} / Total: ${total}`,
        SQUARE_LEFT + SQUARE_SIZE / 2,
        SQUARE_TOP + SQUARE_SIZE + 60
      );

      // === Separator ===
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(355, 10);
      ctx.lineTo(355, H - 10);
      ctx.stroke();

      // === RIGHT: Convergence chart ===

      // Title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Convergence to \u03C0', PLOT_LEFT + PLOT_WIDTH / 2, PLOT_TOP - 25);

      // Plot background
      ctx.fillStyle = '#0d0d22';
      ctx.fillRect(PLOT_LEFT, PLOT_TOP, PLOT_WIDTH, PLOT_HEIGHT);

      // Grid lines
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const yy = PLOT_TOP + (PLOT_HEIGHT / 4) * i;
        ctx.beginPath();
        ctx.moveTo(PLOT_LEFT, yy);
        ctx.lineTo(PLOT_RIGHT, yy);
        ctx.stroke();
      }

      // Pi reference line
      const piY =
        PLOT_TOP + PLOT_HEIGHT - ((Math.PI - 2.5) / (3.8 - 2.5)) * PLOT_HEIGHT;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(PLOT_LEFT, piY);
      ctx.lineTo(PLOT_RIGHT, piY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('\u03C0 = 3.1416', PLOT_LEFT + 4, piY - 4);

      // Y-axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      const yMin = 2.5;
      const yMax = 3.8;
      for (let v = 2.6; v <= 3.8; v += 0.2) {
        const yy = PLOT_TOP + PLOT_HEIGHT - ((v - yMin) / (yMax - yMin)) * PLOT_HEIGHT;
        ctx.fillText(v.toFixed(1), PLOT_LEFT - 4, yy + 3);
      }

      // X-axis label
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('samples (n)', PLOT_LEFT + PLOT_WIDTH / 2, PLOT_BOTTOM + 18);

      // Draw estimates
      const estimates = state.estimates;
      if (estimates.length > 1) {
        const nMax = Math.max(estimates[estimates.length - 1].n, 100);
        ctx.beginPath();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.5;
        let started = false;
        for (const est of estimates) {
          const px =
            PLOT_LEFT + (Math.log(est.n) / Math.log(nMax)) * PLOT_WIDTH;
          const val = Math.max(yMin, Math.min(yMax, est.estimate));
          const py =
            PLOT_TOP + PLOT_HEIGHT - ((val - yMin) / (yMax - yMin)) * PLOT_HEIGHT;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [resetKey, speed]);

  const handleStart = () => setRunning(true);
  const handlePause = () => setRunning(false);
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
          <ActionButton
            primary
            size="default"
            onClick={running ? handlePause : handleStart}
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

          <label className="flex items-center gap-2 text-sm text-foreground/80 ml-auto">
            <span>Speed: {speed} pts/frame</span>
            <RangeInput
              min={1}
              max={100}
              step={1}
              value={speed}
              onChange={(e) => setSpeed(parseInt(e.target.value))}
              className="w-32"
            />
          </label>
        </div>

        <div className="flex items-center gap-6 text-sm text-muted-foreground">
          <span>
            Total points: <strong className="text-foreground">{displayCount.toLocaleString()}</strong>
          </span>
          <span>
            Estimate: <strong className="text-module">
              {displayCount > 0 ? displayPi.toFixed(6) : '--'}
            </strong>
          </span>
          <span>
            Error: <strong className="text-foreground">
              {displayCount > 0
                ? `${Math.abs(((displayPi - Math.PI) / Math.PI) * 100).toFixed(3)}%`
                : '--'}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}
