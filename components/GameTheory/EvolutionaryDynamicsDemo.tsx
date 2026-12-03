'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { simulateReplicator, EVOLUTIONARY_GAMES, spatialGameStep, randomGrid } from '@/lib/game-theory/evolutionary';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const STRATEGY_COLORS = ['#10b981', '#f59e0b', '#a78bfa'];

export function EvolutionaryDynamicsDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedGame, setSelectedGame] = useState<keyof typeof EVOLUTIONARY_GAMES>('hawkDove');
  const [x0, setX0] = useState(0.3);

  const game = EVOLUTIONARY_GAMES[selectedGame];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const pad = 50;
    const plotW = w - 2 * pad;
    const plotH = h - 2 * pad;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const A = game.A.map(row => [...row]) as number[][];
    const n = A.length;
    const x0Vec = [x0, ...Array(n - 1).fill((1 - x0) / (n - 1))];
    const trajectory = simulateReplicator(A, x0Vec);
    const tMax = trajectory[trajectory.length - 1].t;

    // Grid
    ctx.strokeStyle = '#1a1a3a';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 10; i++) {
      const x = pad + (i / 10) * plotW;
      const y = pad + (i / 10) * plotH;
      ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, pad + plotH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + plotW, y); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, pad); ctx.lineTo(pad, pad + plotH); ctx.lineTo(pad + plotW, pad + plotH);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#888';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Time', pad + plotW / 2, h - 8);
    ctx.save();
    ctx.translate(14, pad + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(n === 2 ? 'Fraction playing ' + game.labels[0] : 'Strategy frequency', 0, 0);
    ctx.restore();

    ctx.fillText('0', pad, pad + plotH + 16);
    ctx.textAlign = 'right';
    ctx.fillText('0', pad - 8, pad + plotH + 4);
    ctx.fillText('1', pad - 8, pad + 4);

    // Trajectories: one curve per strategy (only strategy 0 when n = 2,
    // since the second curve would be its mirror image)
    const plotted = n === 2 ? [0] : Array.from({ length: n }, (_, s) => s);
    for (const s of plotted) {
      ctx.strokeStyle = STRATEGY_COLORS[s % STRATEGY_COLORS.length];
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < trajectory.length; i++) {
        const px = pad + (trajectory[i].t / tMax) * plotW;
        const py = pad + (1 - trajectory[i].x[s]) * plotH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Legend for multi-strategy games
    if (n > 2) {
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      for (let s = 0; s < n; s++) {
        ctx.fillStyle = STRATEGY_COLORS[s % STRATEGY_COLORS.length];
        ctx.fillText(game.labels[s], pad + plotW - 70, pad + 16 + 16 * s);
      }
    }

    // Starting point
    ctx.beginPath();
    ctx.arc(pad, pad + (1 - x0) * plotH, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();

    // Annotation: only 2-strategy games converge to a limit here — the RPS
    // trajectories cycle forever, so no x(∞) is shown for them
    ctx.fillStyle = '#888';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`x(0) = ${x0.toFixed(2)}`, pad + 8, pad + 16);
    if (n === 2) {
      const finalX = trajectory[trajectory.length - 1].x[0];
      ctx.beginPath();
      ctx.arc(pad + plotW, pad + (1 - finalX) * plotH, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.fillStyle = '#888';
      ctx.fillText(`x(∞) → ${finalX.toFixed(3)}`, pad + 8, pad + 32);
    }
  }, [game, x0]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = 380;
      draw();
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {(Object.entries(EVOLUTIONARY_GAMES) as [keyof typeof EVOLUTIONARY_GAMES, typeof EVOLUTIONARY_GAMES[keyof typeof EVOLUTIONARY_GAMES]][]).map(([key, g]) => (
          <ToggleButton
            pressed={selectedGame === key}
            onPressedChange={() => setSelectedGame(key)}
            key={key}
          >
            {g.name}
          </ToggleButton>
        ))}
      </div>
      <p className="text-xs text-gray-500">{game.description}</p>
      <canvas
        ref={canvasRef}
        className="w-full rounded-lg border border-gray-700"
        style={{ height: 380 }}
      />
      <div>
        <label className="block text-sm text-gray-300 mb-1">
          Initial fraction of {game.labels[0]}: {x0.toFixed(2)}
        </label>
        <RangeInput
          min={0.01}
          max={0.99}
          step={0.01}
          value={x0}
          onChange={(e) => setX0(Number(e.target.value))}
          className="w-full"
        />
      </div>
    </div>
  );
}

/**
 * Spatial evolutionary game on a grid — strategies compete locally.
 */
export function SpatialGameDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const gridRef = useRef<number[][]>(randomGrid(60, 60, 2));
  const animRef = useRef<number | null>(null);
  const [generation, setGeneration] = useState(0);

  const COLORS = ['#10b981', '#ef4444', '#3b82f6'];
  const SIZE = 60;
  const A = [
    [3, 0],
    [5, 1],
  ]; // Prisoner's Dilemma

  const drawGrid = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellW = canvas.width / SIZE;
    const cellH = canvas.height / SIZE;

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        ctx.fillStyle = COLORS[gridRef.current[r][c]];
        ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const size = Math.min(parent.clientWidth, 400);
    canvas.width = size;
    canvas.height = size;
    drawGrid();
  }, [drawGrid]);

  useEffect(() => {
    if (!running) {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      return;
    }

    let lastTime = 0;
    const step = (time: number) => {
      if (time - lastTime > 100) {
        gridRef.current = spatialGameStep(gridRef.current, A, 2);
        setGeneration(g => g + 1);
        drawGrid();
        lastTime = time;
      }
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, drawGrid]);

  const reset = () => {
    setRunning(false);
    gridRef.current = randomGrid(SIZE, SIZE, 2);
    setGeneration(0);
    drawGrid();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <canvas
        ref={canvasRef}
        className="rounded-lg border border-gray-700 mx-auto block"
        style={{ maxWidth: 400, maxHeight: 400 }}
      />
      <div className="flex items-center justify-center gap-4">
        <ActionButton
          primary
          tone={running ? 'rose' : undefined}
          size="default"
          onClick={() => setRunning(!running)}
        >
          {running ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <span className="text-xs text-gray-500 font-mono">Gen: {generation}</span>
      </div>
      <div className="flex items-center justify-center gap-4 text-xs text-gray-500">
        <span><span className="inline-block w-3 h-3 bg-emerald-500 rounded-sm mr-1" />Cooperate</span>
        <span><span className="inline-block w-3 h-3 bg-red-500 rounded-sm mr-1" />Defect</span>
      </div>
    </div>
  );
}
