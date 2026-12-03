'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function GamblersRuinDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [winProb, setWinProb] = useState(0.5);
  const [startingMoney, setStartingMoney] = useState(50);
  const [target, setTarget] = useState(100);
  const [paths, setPaths] = useState<number[][]>([]);
  const animRef = useRef<number>(0);
  const [isRunning, setIsRunning] = useState(false);
  const pathsRef = useRef<number[][]>([]);
  const stepsRef = useRef(0);

  const W = 700;
  const H = 420;
  const pad = { top: 35, bottom: 40, left: 60, right: 30 };

  const draw = useCallback((currentPaths: number[][]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    if (currentPaths.length === 0) {
      ctx.fillStyle = '#6b7280';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click "Run" to simulate gamblers', W / 2, H / 2);
      return;
    }

    const maxLen = Math.max(...currentPaths.map((p) => p.length), 10);
    const toX = (i: number) => pad.left + (i / maxLen) * plotW;
    const toY = (y: number) => pad.top + ((target - y) / target) * plotH;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let y = 0; y <= target; y += target > 200 ? 50 : target > 100 ? 20 : 10) {
      const cy = toY(y);
      ctx.beginPath();
      ctx.moveTo(pad.left, cy);
      ctx.lineTo(W - pad.right, cy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, H - pad.bottom);
    ctx.lineTo(W - pad.right, H - pad.bottom);
    ctx.stroke();

    // Y labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    for (let y = 0; y <= target; y += target > 200 ? 50 : target > 100 ? 20 : 10) {
      ctx.fillText(`$${y}`, pad.left - 6, toY(y) + 3);
    }

    // Target line
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, toY(target));
    ctx.lineTo(W - pad.right, toY(target));
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Win!', W - pad.right + 4, toY(target) + 3);

    // Ruin line
    ctx.strokeStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(pad.left, toY(0));
    ctx.lineTo(W - pad.right, toY(0));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ef4444';
    ctx.fillText('Ruin', W - pad.right + 4, toY(0) + 3);

    // Paths
    const colors = ['#22d3ee', '#a78bfa', '#f472b6', '#fbbf24', '#fb923c', '#34d399', '#818cf8', '#f87171', '#38bdf8', '#c084fc'];
    let wins = 0, ruins = 0;
    for (let p = 0; p < currentPaths.length; p++) {
      const path = currentPaths[p];
      const finalVal = path[path.length - 1];
      const won = finalVal >= target;
      const lost = finalVal <= 0;
      if (won) wins++;
      if (lost) ruins++;

      ctx.strokeStyle = won ? '#34d399' : lost ? '#ef4444' : colors[p % colors.length];
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      for (let i = 0; i < path.length; i++) {
        const x = toX(i);
        const y = toY(path[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Stats
    const active = currentPaths.length - wins - ruins;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Gamblers: ${currentPaths.length} | Won: ${wins} | Ruined: ${ruins} | Active: ${active} | P(win) = ${winProb.toFixed(2)}`,
      W / 2, 22,
    );
  }, [target, winProb]);

  useEffect(() => { draw(paths); }, [draw, paths]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw(paths);
  }, [draw, paths]);

  const startSimulation = useCallback(() => {
    if (isRunning) return;
    setIsRunning(true);

    // Create 10 gamblers
    const initialPaths: number[][] = [];
    for (let i = 0; i < 10; i++) {
      initialPaths.push([startingMoney]);
    }
    pathsRef.current = initialPaths;
    stepsRef.current = 0;

    const animate = () => {
      stepsRef.current++;
      let allDone = true;
      const updated = pathsRef.current.map((path) => {
        const last = path[path.length - 1];
        if (last <= 0 || last >= target) return path;
        allDone = false;
        const step = Math.random() < winProb ? 1 : -1;
        return [...path, last + step];
      });
      pathsRef.current = updated;
      setPaths([...updated]);

      if (!allDone && stepsRef.current < 50000) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        setIsRunning(false);
      }
    };
    animRef.current = requestAnimationFrame(animate);
  }, [isRunning, startingMoney, target, winProb]);

  const stopSimulation = useCallback(() => {
    setIsRunning(false);
    cancelAnimationFrame(animRef.current);
  }, []);

  useEffect(() => {
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              P(win each bet): {winProb.toFixed(2)}
            </label>
            <RangeInput
              min={0.3}
              max={0.7}
              step={0.01}
              value={winProb}
              onChange={(e) => setWinProb(Number(e.target.value))}
              className="w-32"
              disabled={isRunning}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Start: ${startingMoney}
            </label>
            <RangeInput
              min={10}
              max={90}
              step={10}
              value={startingMoney}
              onChange={(e) => setStartingMoney(Number(e.target.value))}
              className="w-24"
              disabled={isRunning}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Target: ${target}
            </label>
            <RangeInput
              min={50}
              max={200}
              step={10}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-24"
              disabled={isRunning}
            />
          </div>
          {!isRunning ? (
            <ActionButton primary size="default" onClick={startSimulation}>
              Run
            </ActionButton>
          ) : (
            <ActionButton primary tone="rose" size="default" onClick={stopSimulation}>
              Stop
            </ActionButton>
          )}
          <ActionButton
            onClick={() => { stopSimulation(); setPaths([]); pathsRef.current = []; }}
            size="default"
          >
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          10 gamblers each start with ${startingMoney} and bet $1 per round.
          They win each bet with probability p and stop when they hit ${target} (win) or $0 (ruin).
          At p=0.5, ruin probability = 1 - start/target.
        </p>
      </div>
    </div>
  );
}
