'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Speedup Comparison.
 * Side-by-side classical O(N) vs quantum O(√N) search.
 * Animated race showing how Grover's algorithm provides quadratic speedup.
 */

export function SpeedupComparison() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [numItems, setNumItems] = useState(64);
  const [running, setRunning] = useState(false);
  const [classicalSteps, setClassicalSteps] = useState(0);
  const [quantumSteps, setQuantumSteps] = useState(0);
  const [classicalFound, setClassicalFound] = useState(false);
  const [quantumFound, setQuantumFound] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 400;

  const quantumOptimal = Math.round(Math.PI / 4 * Math.sqrt(numItems));
  // Classical expected: N/2 on average
  const classicalExpected = Math.round(numItems / 2);

  const reset = useCallback(() => {
    setRunning(false);
    setClassicalSteps(0);
    setQuantumSteps(0);
    setClassicalFound(false);
    setQuantumFound(false);
    timeRef.current = 0;
  }, []);

  const startRace = useCallback(() => {
    reset();
    setRunning(true);
  }, [reset]);

  // Simulation tick
  useEffect(() => {
    if (!running) return;

    const interval = setInterval(() => {
      // Classical: check one item per step
      if (!classicalFound) {
        setClassicalSteps((s) => {
          const next = s + 1;
          // Random chance of finding at each step (simulated sequential search)
          if (next >= numItems || Math.random() < 1 / (numItems - s)) {
            setClassicalFound(true);
          }
          return next;
        });
      }

      // Quantum: one Grover iteration per step
      if (!quantumFound) {
        setQuantumSteps((s) => {
          const next = s + 1;
          if (next >= quantumOptimal) {
            setQuantumFound(true);
          }
          return next;
        });
      }
    }, 80);

    if (classicalFound && quantumFound) {
      setRunning(false);
    }

    return () => clearInterval(interval);
  }, [running, classicalFound, quantumFound, numItems, quantumOptimal]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    timeRef.current += 0.03;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Classical vs Quantum Search', 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(`Database size: N = ${numItems} items. Find one marked item.`, 30, 45);

    // ---- Race visualization ----
    const raceY = 65;
    const laneH = 55;
    const laneW = WIDTH - 100;
    const laneX = 70;

    // Classical lane
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('Classical', laneX - 8, raceY + laneH / 2 + 4);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(laneX, raceY, laneW, laneH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(laneX, raceY, laneW, laneH);

    // Classical progress
    const classicalProgress = Math.min(1, classicalSteps / numItems);
    ctx.fillStyle = classicalFound ? '#4ade8033' : '#f8717122';
    ctx.fillRect(laneX, raceY, laneW * classicalProgress, laneH);

    // Classical runner
    const classRunnerX = laneX + laneW * classicalProgress;
    ctx.fillStyle = classicalFound ? '#4ade80' : '#f87171';
    ctx.beginPath();
    ctx.arc(classRunnerX, raceY + laneH / 2, 10, 0, Math.PI * 2);
    ctx.fill();

    if (classicalFound) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('✓', classRunnerX, raceY + laneH / 2 + 4);
    }

    // Classical step counter
    ctx.fillStyle = '#f87171';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      classicalFound ? `Found in ${classicalSteps} steps` : `${classicalSteps} steps...`,
      laneX + 5,
      raceY + laneH - 6
    );

    // Quantum lane
    const qLaneY = raceY + laneH + 15;
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('Quantum', laneX - 8, qLaneY + laneH / 2 + 4);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(laneX, qLaneY, laneW, laneH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(laneX, qLaneY, laneW, laneH);

    // Quantum progress
    const quantumProgress = Math.min(1, quantumSteps / quantumOptimal);
    ctx.fillStyle = quantumFound ? '#4ade8033' : '#22d3ee22';
    ctx.fillRect(laneX, qLaneY, laneW * quantumProgress, laneH);

    // Quantum runner
    const qRunnerX = laneX + laneW * quantumProgress;
    ctx.fillStyle = quantumFound ? '#4ade80' : '#22d3ee';
    ctx.beginPath();
    ctx.arc(qRunnerX, qLaneY + laneH / 2, 10, 0, Math.PI * 2);
    ctx.fill();

    if (quantumFound) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('✓', qRunnerX, qLaneY + laneH / 2 + 4);
    }

    ctx.fillStyle = '#22d3ee';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      quantumFound ? `Found in ${quantumSteps} steps` : `${quantumSteps} steps...`,
      laneX + 5,
      qLaneY + laneH - 6
    );

    // Finish line
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(laneX + laneW, raceY - 5);
    ctx.lineTo(laneX + laneW, qLaneY + laneH + 5);
    ctx.stroke();
    ctx.setLineDash([]);

    // ---- Scaling chart ----
    const chartY = qLaneY + laneH + 35;
    const chartW = WIDTH - 100;
    const chartH = 120;
    const chartX = 70;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Scaling: Steps Required vs Database Size', 30, chartY);

    // Chart area
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(chartX, chartY + 12, chartW, chartH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(chartX, chartY + 12, chartW, chartH);

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(chartX, chartY + 12 + chartH);
    ctx.lineTo(chartX + chartW, chartY + 12 + chartH);
    ctx.stroke();

    // Data points
    const maxN = 1024;
    const maxSteps = maxN; // Classical scales as N

    // Classical: O(N/2)
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let n = 1; n <= maxN; n += 4) {
      const x = chartX + (n / maxN) * chartW;
      const steps = n / 2;
      const y = chartY + 12 + chartH - (steps / maxSteps) * chartH;
      if (n === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Quantum: O(√N)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let n = 1; n <= maxN; n += 4) {
      const x = chartX + (n / maxN) * chartW;
      const steps = Math.PI / 4 * Math.sqrt(n);
      const y = chartY + 12 + chartH - (steps / maxSteps) * chartH;
      if (n === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Current N marker
    const markerX = chartX + (numItems / maxN) * chartW;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(markerX, chartY + 12);
    ctx.lineTo(markerX, chartY + 12 + chartH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`N=${numItems}`, markerX, chartY + 12 + chartH + 12);

    // Legend
    ctx.fillStyle = '#f87171';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('— Classical O(N)', chartX + chartW - 200, chartY + 28);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('— Quantum O(√N)', chartX + chartW - 200, chartY + 42);

    // Axis labels
    ctx.fillStyle = '#475569';
    ctx.font = '8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Database size N', chartX + chartW / 2, chartY + 12 + chartH + 12);
    ctx.save();
    ctx.translate(chartX - 12, chartY + 12 + chartH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Steps', 0, 0);
    ctx.restore();

    // ---- Speedup summary ----
    if (classicalFound && quantumFound) {
      const speedup = classicalSteps / quantumSteps;
      const summaryY = HEIGHT - 15;
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Quantum speedup: ${speedup.toFixed(1)}× fewer steps! (theoretical: √${numItems} = ${Math.sqrt(numItems).toFixed(1)}×)`,
        WIDTH / 2,
        summaryY
      );
    } else if (!running && classicalSteps === 0) {
      ctx.fillStyle = '#475569';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Expected: Classical ~${classicalExpected} steps vs Quantum ~${quantumOptimal} steps (${(classicalExpected / quantumOptimal).toFixed(1)}× speedup)`,
        WIDTH / 2,
        HEIGHT - 15
      );
    }
  }, [numItems, classicalSteps, quantumSteps, classicalFound, quantumFound, running, quantumOptimal, classicalExpected]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">Database:</span>
          {[16, 64, 256, 512].map((n) => (
            <ToggleButton
              pressed={numItems === n}
              onPressedChange={() => { setNumItems(n); reset(); }}
              key={n}
              className="font-mono"
            >
              N={n}
            </ToggleButton>
          ))}

          <ActionButton
            primary
            size="default"
            onClick={startRace}
            disabled={running}
            className="ml-auto"
          >
            {running ? 'Racing...' : 'Start Race!'}
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
