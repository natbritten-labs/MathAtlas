'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Needle {
  cx: number;
  cy: number;
  angle: number;
  crossing: boolean;
}

export function BuffonsNeedleDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    needles: [] as Needle[],
    crossingCount: 0,
    estimates: [] as { n: number; estimate: number }[],
    running: false,
  });

  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [lengthRatio, setLengthRatio] = useState(0.8);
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

    stateRef.current.needles = [];
    stateRef.current.crossingCount = 0;
    stateRef.current.estimates = [];
    setDisplayCount(0);
    setDisplayPi(0);

    // Layout
    const FIELD_LEFT = 20;
    const FIELD_RIGHT = 420;
    const FIELD_TOP = 40;
    const FIELD_BOTTOM = H - 80;
    const FIELD_WIDTH = FIELD_RIGHT - FIELD_LEFT;
    const FIELD_HEIGHT = FIELD_BOTTOM - FIELD_TOP;

    const PLOT_LEFT = 450;
    const PLOT_RIGHT = W - 20;
    const PLOT_TOP = 60;
    const PLOT_BOTTOM = H - 60;
    const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
    const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

    // Line spacing in pixels
    const LINE_SPACING = 50;
    const needleLength = lengthRatio * LINE_SPACING;
    const halfLen = needleLength / 2;

    // Number of full line-spacing periods that fit; lines bound each period
    const lineCount = Math.floor(FIELD_HEIGHT / LINE_SPACING);
    const lineStartY = FIELD_TOP + (FIELD_HEIGHT - lineCount * LINE_SPACING) / 2;

    const draw = () => {
      const state = stateRef.current;

      if (state.running) {
        for (let i = 0; i < speed; i++) {
          // Random center. cy must be sampled over whole line-spacing
          // periods so the distance to the nearest line is uniform on
          // [0, t/2]; sampling a band misaligned with the line grid biases
          // the crossing probability and the pi estimate.
          const cx = FIELD_LEFT + Math.random() * FIELD_WIDTH;
          const cy = lineStartY + Math.random() * (lineCount * LINE_SPACING);
          const angle = Math.random() * Math.PI; // 0 to pi

          // Check if needle crosses any horizontal line
          // Needle endpoints
          const y1 = cy - halfLen * Math.sin(angle);
          const y2 = cy + halfLen * Math.sin(angle);
          const yTop = Math.min(y1, y2);
          const yBot = Math.max(y1, y2);

          let crossing = false;
          for (let li = 0; li <= lineCount; li++) {
            const lineY = lineStartY + li * LINE_SPACING;
            if (yTop <= lineY && yBot >= lineY) {
              crossing = true;
              break;
            }
          }

          state.needles.push({ cx, cy, angle, crossing });
          if (crossing) state.crossingCount++;

          const total = state.needles.length;
          const P = state.crossingCount / total;
          // pi = 2L / (t * P), where L = needle length, t = line spacing
          const piEst = P > 0 ? (2 * lengthRatio) / P : 0;

          if (
            total <= 100 ||
            total % 5 === 0 ||
            (total > 500 && total % 20 === 0)
          ) {
            state.estimates.push({ n: total, estimate: piEst });
            if (state.estimates.length > 2000) {
              state.estimates = state.estimates.filter(
                (_, idx) => idx % 2 === 0 || idx > state.estimates.length - 500
              );
            }
          }
        }

        const total = state.needles.length;
        const P = state.crossingCount / total;
        setDisplayCount(total);
        setDisplayPi(P > 0 ? (2 * lengthRatio) / P : 0);
      }

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      // === LEFT: Needle field ===

      // Title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("Buffon's Needle", FIELD_LEFT + FIELD_WIDTH / 2, 25);

      // Field background
      ctx.fillStyle = '#0d0d22';
      ctx.fillRect(FIELD_LEFT, FIELD_TOP, FIELD_WIDTH, FIELD_HEIGHT);

      // Horizontal parallel lines
      ctx.strokeStyle = '#2a2a4e';
      ctx.lineWidth = 1;
      for (let li = 0; li <= lineCount; li++) {
        const lineY = lineStartY + li * LINE_SPACING;
        ctx.beginPath();
        ctx.moveTo(FIELD_LEFT, lineY);
        ctx.lineTo(FIELD_RIGHT, lineY);
        ctx.stroke();
      }

      // Draw needles
      const needles = state.needles;
      for (let i = 0; i < needles.length; i++) {
        const n = needles[i];
        const dx = halfLen * Math.cos(n.angle);
        const dy = halfLen * Math.sin(n.angle);
        ctx.strokeStyle = n.crossing
          ? 'rgba(245, 158, 11, 0.8)'
          : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = n.crossing ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(n.cx - dx, n.cy - dy);
        ctx.lineTo(n.cx + dx, n.cy + dy);
        ctx.stroke();
      }

      // Pi estimate large text
      const total = state.needles.length;
      const P = total > 0 ? state.crossingCount / total : 0;
      const piEst = P > 0 ? (2 * lengthRatio) / P : 0;
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        total > 0 && P > 0 ? `\u03C0 \u2248 ${piEst.toFixed(4)}` : '\u03C0 \u2248 ?',
        FIELD_LEFT + FIELD_WIDTH / 2,
        FIELD_BOTTOM + 30
      );

      // Stats
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.fillText(
        `Crossing: ${state.crossingCount} / Total: ${total}`,
        FIELD_LEFT + FIELD_WIDTH / 2,
        FIELD_BOTTOM + 50
      );

      // === Separator ===
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(435, 10);
      ctx.lineTo(435, H - 10);
      ctx.stroke();

      // === RIGHT: Convergence chart ===

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Convergence to \u03C0', PLOT_LEFT + PLOT_WIDTH / 2, PLOT_TOP - 25);

      ctx.fillStyle = '#0d0d22';
      ctx.fillRect(PLOT_LEFT, PLOT_TOP, PLOT_WIDTH, PLOT_HEIGHT);

      // Grid
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const yy = PLOT_TOP + (PLOT_HEIGHT / 4) * i;
        ctx.beginPath();
        ctx.moveTo(PLOT_LEFT, yy);
        ctx.lineTo(PLOT_RIGHT, yy);
        ctx.stroke();
      }

      // Y range for plot
      const yMin = 2.0;
      const yMax = 4.5;

      // Pi reference line
      const piRefY =
        PLOT_TOP + PLOT_HEIGHT - ((Math.PI - yMin) / (yMax - yMin)) * PLOT_HEIGHT;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(PLOT_LEFT, piRefY);
      ctx.lineTo(PLOT_RIGHT, piRefY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('\u03C0 = 3.1416', PLOT_LEFT + 4, piRefY - 4);

      // Y-axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      for (let v = 2.0; v <= 4.5; v += 0.5) {
        const yy = PLOT_TOP + PLOT_HEIGHT - ((v - yMin) / (yMax - yMin)) * PLOT_HEIGHT;
        ctx.fillText(v.toFixed(1), PLOT_LEFT - 4, yy + 3);
      }

      // Draw estimates
      const estimates = state.estimates;
      if (estimates.length > 1) {
        const nMax = Math.max(estimates[estimates.length - 1].n, 100);
        ctx.beginPath();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.5;
        let started = false;
        for (const est of estimates) {
          if (est.estimate <= 0 || !isFinite(est.estimate)) continue;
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

      // X-axis label
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('needles (log scale)', PLOT_LEFT + PLOT_WIDTH / 2, PLOT_BOTTOM + 18);

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [resetKey, speed, lengthRatio]);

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
            <span>L/t ratio: {lengthRatio.toFixed(2)}</span>
            <RangeInput
              min={0.2}
              max={1.0}
              step={0.05}
              value={lengthRatio}
              onChange={(e) => {
                setLengthRatio(parseFloat(e.target.value));
                handleReset();
              }}
              className="w-28"
            />
          </label>

          <label className="flex items-center gap-2 text-sm text-foreground/80 ml-auto">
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
            Needles: <strong className="text-foreground">{displayCount.toLocaleString()}</strong>
          </span>
          <span>
            Estimate: <strong className="text-module">
              {displayCount > 0 && displayPi > 0 ? displayPi.toFixed(6) : '--'}
            </strong>
          </span>
          <span>
            Error: <strong className="text-foreground">
              {displayCount > 0 && displayPi > 0
                ? `${Math.abs(((displayPi - Math.PI) / Math.PI) * 100).toFixed(3)}%`
                : '--'}
            </strong>
          </span>
        </div>

        <p className="text-xs text-muted-foreground">
          Formula: <strong>π ≈ 2L / (t · P)</strong> where L = needle length,
          t = line spacing, P = proportion of needles crossing a line.
        </p>
      </div>
    </div>
  );
}
