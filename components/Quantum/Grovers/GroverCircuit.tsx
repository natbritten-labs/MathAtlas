'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Grover's Algorithm circuit visualization.
 * Shows the full circuit: initialization, oracle, diffusion operator.
 * Step through each phase and see the state evolve.
 */

type Phase = 'init' | 'oracle' | 'diffusion' | 'done';

export function GroverCircuit() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [numQubits] = useState(3);
  const [iterNum, setIterNum] = useState(0);
  const [phase, setPhase] = useState<Phase>('init');
  const [target] = useState(5); // |101⟩

  const WIDTH = 700;
  const HEIGHT = 400;

  const N = 1 << numQubits;
  const optimalIters = Math.round(Math.PI / 4 * Math.sqrt(N));

  // Compute amplitudes
  const computeState = useCallback(
    (iters: number, currentPhase: Phase): number[] => {
      const angle0 = Math.asin(1 / Math.sqrt(N));

      if (currentPhase === 'init' && iters === 0) {
        // Uniform superposition
        return Array(N).fill(1 / Math.sqrt(N));
      }

      let effectiveIters = iters;
      if (currentPhase === 'oracle') {
        // After oracle of current iteration: target flipped but not yet diffused
        const prevAngle = (2 * (iters - 1) + 1) * angle0;
        const amps = Array(N).fill(Math.cos(prevAngle) / Math.sqrt(N - 1));
        amps[target] = -Math.sin(prevAngle);
        return amps;
      } else if (currentPhase === 'init' && iters > 0) {
        effectiveIters = iters;
      }

      const angle = (2 * effectiveIters + 1) * angle0;
      const targetAmp = Math.sin(angle);
      const otherAmp = Math.cos(angle) / Math.sqrt(N - 1);
      const amps = Array(N).fill(otherAmp);
      amps[target] = targetAmp;
      return amps;
    },
    [N, target]
  );

  const nextPhase = useCallback(() => {
    if (phase === 'init') {
      setIterNum((n) => n + 1);
      setPhase('oracle');
    } else if (phase === 'oracle') {
      setPhase('diffusion');
    } else if (phase === 'diffusion') {
      if (iterNum >= optimalIters) {
        setPhase('done');
      } else {
        setPhase('init');
      }
    }
  }, [phase, iterNum, optimalIters]);

  const reset = useCallback(() => {
    setIterNum(0);
    setPhase('init');
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const amps = computeState(iterNum, phase);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText("Grover's Algorithm Circuit", 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(
      `${numQubits} qubits · Target: |${target.toString(2).padStart(numQubits, '0')}⟩ · Iteration ${iterNum}/${optimalIters}`,
      30, 45
    );

    // ---- Circuit diagram ----
    const circY = 65;
    const wireGap = 28;
    const startX = 55;
    const endX = WIDTH - 30;

    // Wire labels and lines
    for (let w = 0; w < numQubits; w++) {
      const wy = circY + w * wireGap;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`|0⟩`, startX - 5, wy + 3);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, wy);
      ctx.lineTo(endX, wy);
      ctx.stroke();
    }

    // Gate blocks
    const drawBlock = (x: number, w: number, label: string, color: string, active: boolean, sublabel?: string) => {
      const topY = circY - 8;
      const botY = circY + (numQubits - 1) * wireGap + 8;
      const h = botY - topY;

      ctx.fillStyle = active ? `${color}33` : `${color}11`;
      ctx.fillRect(x, topY, w, h);
      ctx.strokeStyle = active ? color : `${color}55`;
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(x, topY, w, h);

      ctx.fillStyle = active ? '#e2e8f0' : '#475569';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, label, x + w / 2, topY + h / 2 + (sublabel ? -3 : 4));

      if (sublabel) {
        ctx.fillStyle = active ? '#94a3b8' : '#334155';
        ctx.font = '8px monospace';
        ctx.fillText(sublabel, x + w / 2, topY + h / 2 + 11);
      }

      if (active) {
        const pulse = Math.sin(t * 4) * 0.3 + 0.5;
        ctx.strokeStyle = color;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 2, topY - 2, w + 4, h + 4);
        ctx.globalAlpha = 1;
      }
    };

    // H⊗n block
    drawBlock(startX + 10, 55, 'H^{⊗n}', '#fbbf24', phase === 'init' && iterNum === 0, 'superpose');

    // Grover iterations
    const iterStartX = startX + 80;
    const iterBlockW = 160;

    for (let iter = 0; iter < Math.min(iterNum + 1, optimalIters); iter++) {
      const ix = iterStartX + iter * (iterBlockW + 10);
      if (ix + iterBlockW > endX - 20) break;

      const isCurrentIter = iter + 1 === iterNum || (iter + 1 === iterNum && phase !== 'init');

      // Oracle block
      const oracleActive = isCurrentIter && phase === 'oracle';
      drawBlock(ix, iterBlockW / 2 - 5, 'U_f', '#f87171', oracleActive, 'oracle');

      // Diffusion block
      const showDiffusion = iter + 1 < iterNum || (iter + 1 === iterNum && (phase === 'diffusion' || phase === 'done'));
      if (showDiffusion || (isCurrentIter && phase === 'diffusion')) {
        const diffActive = isCurrentIter && phase === 'diffusion';
        drawBlock(
          ix + iterBlockW / 2 + 5,
          iterBlockW / 2 - 5,
          'D',
          '#22d3ee',
          diffActive,
          'diffusion'
        );
      }

      // Iteration label
      ctx.fillStyle = '#475569';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`iter ${iter + 1}`, ix + iterBlockW / 2, circY + numQubits * wireGap + 8);
    }

    // Measurement symbols at end
    if (phase === 'done') {
      for (let w = 0; w < numQubits; w++) {
        const mx = endX - 25;
        const my = circY + w * wireGap;

        ctx.fillStyle = '#4ade8033';
        ctx.fillRect(mx - 12, my - 12, 24, 24);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1;
        ctx.strokeRect(mx - 12, my - 12, 24, 24);

        // Meter
        ctx.beginPath();
        ctx.arc(mx, my + 2, 7, Math.PI, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mx, my + 2);
        ctx.lineTo(mx + 5, my - 6);
        ctx.stroke();
      }
    }

    // ---- Phase description ----
    const descY = circY + numQubits * wireGap + 28;

    const phaseDescs: Record<string, { label: string; color: string; desc: string }> = {
      init: {
        label: iterNum === 0 ? 'Initialization' : 'Ready for next iteration',
        color: '#fbbf24',
        desc: iterNum === 0
          ? 'Apply H to all qubits → uniform superposition 1/√N on every state'
          : `Completed ${iterNum} iteration${iterNum > 1 ? 's' : ''}. Target amplitude growing.`,
      },
      oracle: {
        label: `Oracle (iteration ${iterNum})`,
        color: '#f87171',
        desc: `Oracle U_f flips the sign of |${target.toString(2).padStart(numQubits, '0')}⟩. This marks the target but doesn't change probabilities.`,
      },
      diffusion: {
        label: `Diffusion (iteration ${iterNum})`,
        color: '#22d3ee',
        desc: 'Diffusion D = 2|s⟩⟨s|−I reflects about the mean amplitude. This amplifies the marked state.',
      },
      done: {
        label: 'Measurement',
        color: '#4ade80',
        desc: `After ${iterNum} iterations, measure all qubits. P(target) ≈ ${(Math.sin((2 * iterNum + 1) * Math.asin(1 / Math.sqrt(N))) ** 2 * 100).toFixed(1)}%`,
      },
    };

    const pd = phaseDescs[phase];
    ctx.fillStyle = pd.color;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(pd.label, 30, descY);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    fillMathText(ctx, pd.desc, 30, descY + 18);

    // ---- Amplitude bars ----
    const ampY = descY + 40;
    const barW = Math.min(35, (WIDTH - 80) / N - 2);
    const barMaxH = 70;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Amplitudes:', 30, ampY);

    const zeroLine = ampY + 12 + barMaxH;

    for (let i = 0; i < N; i++) {
      const bx = 30 + i * (barW + 3);
      const amp = amps[i];
      const h = barMaxH * Math.abs(amp);
      const isTarget = i === target;
      const positive = amp >= 0;

      if (positive) {
        ctx.fillStyle = isTarget ? '#fbbf2455' : '#818cf822';
        ctx.fillRect(bx, zeroLine - h, barW, h);
        ctx.strokeStyle = isTarget ? '#fbbf24' : '#818cf8';
        ctx.lineWidth = isTarget ? 2 : 1;
        ctx.strokeRect(bx, zeroLine - h, barW, h);
      } else {
        ctx.fillStyle = isTarget ? '#f8717144' : '#f8717122';
        ctx.fillRect(bx, zeroLine, barW, h);
        ctx.strokeStyle = isTarget ? '#f87171' : '#f8717188';
        ctx.lineWidth = isTarget ? 2 : 1;
        ctx.strokeRect(bx, zeroLine, barW, h);
      }

      // Labels
      ctx.fillStyle = isTarget ? '#fbbf24' : '#475569';
      ctx.font = '7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${i.toString(2).padStart(numQubits, '0')}`, bx + barW / 2, zeroLine + barMaxH + 10);
    }

    // Zero line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(25, zeroLine);
    ctx.lineTo(30 + N * (barW + 3), zeroLine);
    ctx.stroke();

    // Mean amplitude line
    const mean = amps.reduce((s, a) => s + a, 0) / N;
    const meanLineY = zeroLine - barMaxH * mean;
    if (Math.abs(mean) > 0.01) {
      ctx.strokeStyle = '#22d3ee55';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(25, meanLineY);
      ctx.lineTo(30 + N * (barW + 3), meanLineY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#22d3ee';
      ctx.font = '8px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('mean', 23, meanLineY + 3);
    }

    // Probability readout
    const targetProb = amps[target] ** 2;
    ctx.fillStyle = targetProb > 0.9 ? '#4ade80' : '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`P(target) = ${(targetProb * 100).toFixed(1)}%`, WIDTH - 30, ampY);
  }, [numQubits, iterNum, phase, target, N, optimalIters, computeState]);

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
        <div className="flex items-center gap-3">
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
          <ActionButton primary size="default" onClick={nextPhase} disabled={phase === 'done'}>
            {phase === 'init' && iterNum === 0
              ? 'Start → Oracle'
              : phase === 'oracle'
              ? 'Apply Diffusion →'
              : phase === 'diffusion'
              ? iterNum >= optimalIters
                ? 'Measure →'
                : 'Next Oracle →'
              : 'Done ✓'}
          </ActionButton>
          <span className="text-sm font-mono text-gray-500 ml-auto">
            Phase: {phase} · Iteration {iterNum}/{optimalIters}
          </span>
        </div>
      </div>
    </div>
  );
}
