'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface MarkovPreset {
  label: string;
  states: string[];
  matrix: number[][];
}

const PRESETS: MarkovPreset[] = [
  {
    label: 'Weather (Sunny/Rainy/Cloudy)',
    states: ['Sunny', 'Rainy', 'Cloudy'],
    matrix: [
      [0.6, 0.2, 0.2],
      [0.3, 0.4, 0.3],
      [0.3, 0.3, 0.4],
    ],
  },
  {
    label: 'PageRank (4 pages)',
    states: ['A', 'B', 'C', 'D'],
    matrix: [
      [0.0, 0.5, 0.5, 0.0],
      [0.33, 0.0, 0.34, 0.33],
      [0.5, 0.0, 0.0, 0.5],
      [0.0, 1.0, 0.0, 0.0],
    ],
  },
  {
    label: "Gambler's Ruin (5 states)",
    states: ['$0', '$1', '$2', '$3', '$4'],
    matrix: [
      [1.0, 0.0, 0.0, 0.0, 0.0],
      [0.4, 0.0, 0.6, 0.0, 0.0],
      [0.0, 0.4, 0.0, 0.6, 0.0],
      [0.0, 0.0, 0.4, 0.0, 0.6],
      [0.0, 0.0, 0.0, 0.0, 1.0],
    ],
  },
];

function sampleNext(matrix: number[][], current: number): number {
  const row = matrix[current];
  let r = Math.random();
  for (let j = 0; j < row.length; j++) {
    r -= row[j];
    if (r <= 0) return j;
  }
  return row.length - 1;
}

export function MarkovChainDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef({
    currentState: 0,
    trail: [0] as number[],
    visitCounts: [] as number[],
    running: false,
    stepTimer: 0,
  });

  const [presetIndex, setPresetIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(3);
  const [resetKey, setResetKey] = useState(0);
  const [stepCount, setStepCount] = useState(0);

  const W = 700;
  const H = 500;

  const preset = PRESETS[presetIndex];
  const n = preset.states.length;

  // Initialize visit counts
  useEffect(() => {
    const counts = new Array(n).fill(0);
    counts[0] = 1;
    stateRef.current = {
      currentState: 0,
      trail: [0],
      visitCounts: counts,
      running: false,
      stepTimer: 0,
    };
    setStepCount(0);
    setRunning(false);
  }, [presetIndex, resetKey, n]);

  const doStep = useCallback(() => {
    const s = stateRef.current;
    const next = sampleNext(preset.matrix, s.currentState);
    s.currentState = next;
    s.trail.push(next);
    if (s.trail.length > 50) s.trail = s.trail.slice(-50);
    s.visitCounts[next] = (s.visitCounts[next] || 0) + 1;
    setStepCount((c) => c + 1);
  }, [preset.matrix]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const s = stateRef.current;
    const cx = W / 2;
    const chainCy = 180;
    const radius = Math.min(130, 50 + n * 20);
    const nodeR = 28;

    // Node positions in a circle
    const positions: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      positions.push({
        x: cx + radius * Math.cos(angle),
        y: chainCy + radius * Math.sin(angle),
      });
    }

    // Draw transition arrows
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const prob = preset.matrix[i][j];
        if (prob < 0.001) continue;

        if (i === j) {
          // Self-loop
          const p = positions[i];
          const loopAngle = -Math.PI / 2 + (2 * Math.PI * i) / n;
          const loopCx = p.x + Math.cos(loopAngle) * (nodeR + 18);
          const loopCy = p.y + Math.sin(loopAngle) * (nodeR + 18);
          ctx.strokeStyle = `rgba(251, 191, 36, ${0.3 + prob * 0.5})`;
          ctx.lineWidth = 1 + prob * 2;
          ctx.beginPath();
          ctx.arc(loopCx, loopCy, 12, 0, Math.PI * 2);
          ctx.stroke();
          // Label
          ctx.fillStyle = '#fbbf24';
          ctx.font = '9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(prob.toFixed(2), loopCx, loopCy - 16);
        } else {
          const from = positions[i];
          const to = positions[j];
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const ux = dx / dist;
          const uy = dy / dist;

          // Start and end points offset by node radius
          const sx = from.x + ux * nodeR;
          const sy = from.y + uy * nodeR;
          const ex = to.x - ux * nodeR;
          const ey = to.y - uy * nodeR;

          // Curve control point (perpendicular offset for curved arrows)
          const perpX = -uy * 20;
          const perpY = ux * 20;
          const cpx = (sx + ex) / 2 + perpX;
          const cpy = (sy + ey) / 2 + perpY;

          ctx.strokeStyle = `rgba(251, 191, 36, ${0.2 + prob * 0.6})`;
          ctx.lineWidth = 1 + prob * 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(cpx, cpy, ex, ey);
          ctx.stroke();

          // Arrowhead
          const t = 0.95;
          const tangentX = 2 * (1 - t) * (cpx - sx) + 2 * t * (ex - cpx);
          const tangentY = 2 * (1 - t) * (cpy - sy) + 2 * t * (ey - cpy);
          const tAngle = Math.atan2(tangentY, tangentX);
          const aSize = 8;
          ctx.fillStyle = `rgba(251, 191, 36, ${0.3 + prob * 0.6})`;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(
            ex - aSize * Math.cos(tAngle - 0.4),
            ey - aSize * Math.sin(tAngle - 0.4)
          );
          ctx.lineTo(
            ex - aSize * Math.cos(tAngle + 0.4),
            ey - aSize * Math.sin(tAngle + 0.4)
          );
          ctx.closePath();
          ctx.fill();

          // Probability label
          const labelX = cpx;
          const labelY = cpy - 6;
          ctx.fillStyle = '#d97706';
          ctx.font = '9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(prob.toFixed(2), labelX, labelY);
        }
      }
    }

    // Trail as fading dots
    const trail = s.trail;
    for (let i = 0; i < trail.length - 1; i++) {
      const alpha = (i + 1) / trail.length;
      const p = positions[trail[i]];
      const offsetAngle = (i * 0.3) % (Math.PI * 2);
      const offsetR = 3 + (i % 5) * 2;
      ctx.beginPath();
      ctx.arc(
        p.x + Math.cos(offsetAngle) * offsetR,
        p.y + Math.sin(offsetAngle) * offsetR,
        2,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = `rgba(251, 191, 36, ${alpha * 0.4})`;
      ctx.fill();
    }

    // Draw state nodes
    for (let i = 0; i < n; i++) {
      const p = positions[i];
      const isCurrent = i === s.currentState;

      // Node circle
      ctx.beginPath();
      ctx.arc(p.x, p.y, nodeR, 0, Math.PI * 2);
      if (isCurrent) {
        ctx.fillStyle = '#d97706';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 20;
      } else {
        ctx.fillStyle = '#1e293b';
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isCurrent ? '#fbbf24' : '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // State label
      ctx.fillStyle = isCurrent ? '#fff' : '#94a3b8';
      ctx.font = isCurrent ? 'bold 12px sans-serif' : '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(preset.states[i], p.x, p.y);
    }

    ctx.textBaseline = 'alphabetic';

    // Visit frequency histogram
    const histTop = 340;
    const histBottom = H - 20;
    const histLeft = 60;
    const histRight = W - 60;
    const histW = histRight - histLeft;
    const histH = histBottom - histTop;
    const totalVisits = s.visitCounts.reduce((a, b) => a + b, 0) || 1;

    // Histogram background
    ctx.fillStyle = '#0d0d22';
    ctx.fillRect(histLeft - 5, histTop - 5, histW + 10, histH + 10);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Visit Frequency', (histLeft + histRight) / 2, histTop - 10);

    const barW = (histW - (n - 1) * 6) / n;
    for (let i = 0; i < n; i++) {
      const freq = s.visitCounts[i] / totalVisits;
      const barH = freq * histH * 0.9;
      const x = histLeft + i * (barW + 6);
      const y = histBottom - barH;

      // Bar
      ctx.fillStyle = i === s.currentState ? '#fbbf24' : '#d97706';
      ctx.fillRect(x, y, barW, barH);

      // State label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(preset.states[i], x + barW / 2, histBottom + 14);

      // Frequency label
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px monospace';
      ctx.fillText((freq * 100).toFixed(1) + '%', x + barW / 2, y - 4);
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Markov Chain: ${preset.label}`, W / 2, 18);

    // Step count
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Steps: ${s.trail.length - 1}`, W - 20, 18);
  }, [preset, n, W, H]);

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
  }, [draw, doStep, speed, resetKey, presetIndex]);

  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  const handleStep = () => {
    doStep();
    draw();
  };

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
              Preset
            </label>
            <select
              value={presetIndex}
              onChange={(e) => setPresetIndex(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {PRESETS.map((p, i) => (
                <option key={i} value={i}>
                  {p.label}
                </option>
              ))}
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
          <ActionButton primary size="default" onClick={handleStep}>
            Step
          </ActionButton>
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
          <span className="ml-auto text-xs text-muted-foreground font-mono">
            {stepCount} steps
          </span>
        </div>
      </div>
    </div>
  );
}
