'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * CHSH Inequality game simulator.
 * Alice and Bob each choose a measurement setting (0 or 1).
 * Classical strategy wins at most 75%. Quantum strategy wins ~85% (cos²(π/8)).
 * This proves entanglement is NOT just hidden classical correlation.
 */

interface Round {
  x: 0 | 1; // Alice's input
  y: 0 | 1; // Bob's input
  a: 0 | 1; // Alice's output
  b: 0 | 1; // Bob's output
  win: boolean;
}

export function CHSHGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [mode, setMode] = useState<'classical' | 'quantum'>('quantum');
  const [rounds, setRounds] = useState<Round[]>([]);
  const [autoRun, setAutoRun] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 320;

  // Play one round
  const playRound = useCallback(() => {
    const x: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    const y: 0 | 1 = Math.random() < 0.5 ? 0 : 1;

    let a: 0 | 1;
    let b: 0 | 1;

    if (mode === 'classical') {
      // Best classical strategy: both always output 0
      // Wins when x AND y = a XOR b, i.e., when x·y = 0 (75% of the time)
      a = 0;
      b = 0;
    } else {
      // Quantum strategy using entangled pairs
      // Alice measures at angle 0 (x=0) or π/4 (x=1)
      // Bob measures at angle π/8 (y=0) or -π/8 (y=1)
      // Win probability ≈ cos²(π/8) ≈ 85.4%

      const aliceAngle = x === 0 ? 0 : Math.PI / 4;
      const bobAngle = y === 0 ? Math.PI / 8 : -Math.PI / 8;
      const angleDiff = aliceAngle - bobAngle;

      // Probability of same outcome = cos²(angleDiff) for these measurement bases
      const pSame = Math.cos(angleDiff) ** 2;

      const aliceResult: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
      const bobResult: 0 | 1 = Math.random() < pSame
        ? aliceResult
        : (aliceResult === 0 ? 1 : 0);

      a = aliceResult;
      b = bobResult;
    }

    // Win condition: a XOR b = x AND y
    const win = (a ^ b) === (x & y);

    setRounds((prev) => [...prev, { x, y, a, b, win }]);
  }, [mode]);

  // Auto-run
  useEffect(() => {
    if (!autoRun) return;
    const interval = setInterval(() => {
      playRound();
    }, 80);
    return () => clearInterval(interval);
  }, [autoRun, playRound]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const wins = rounds.filter((r) => r.win).length;
    const total = rounds.length;
    const winRate = total > 0 ? wins / total : 0;

    // ---- Header ----
    ctx.fillStyle = mode === 'quantum' ? '#22d3ee' : '#f59e0b';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      mode === 'quantum' ? 'QUANTUM STRATEGY (Entangled Pairs)' : 'BEST CLASSICAL STRATEGY',
      WIDTH / 2,
      25
    );

    // ---- Win rate display ----
    const meterX = 50;
    const meterW = WIDTH - 100;
    const meterY = 50;
    const meterH = 40;

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(meterX, meterY, meterW, meterH);

    // 75% classical limit line
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(meterX + meterW * 0.75, meterY);
    ctx.lineTo(meterX + meterW * 0.75, meterY + meterH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('75% classical limit', meterX + meterW * 0.75, meterY - 5);

    // ~85.4% quantum limit
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(meterX + meterW * 0.854, meterY);
    ctx.lineTo(meterX + meterW * 0.854, meterY + meterH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#22d3ee';
    ctx.fillText('85.4% quantum limit', meterX + meterW * 0.854, meterY - 5);

    // Win rate bar
    if (total > 0) {
      const barColor = winRate > 0.75 ? '#4ade80' : '#f59e0b';
      ctx.fillStyle = barColor;
      ctx.fillRect(meterX, meterY, meterW * winRate, meterH);

      // Win rate text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${(winRate * 100).toFixed(1)}%`, meterX + meterW / 2, meterY + 26);
    } else {
      ctx.fillStyle = '#475569';
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Play rounds to see win rate', meterX + meterW / 2, meterY + 26);
    }

    // Scale
    ctx.fillStyle = '#475569';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('0%', meterX, meterY + meterH + 12);
    ctx.fillText('50%', meterX + meterW * 0.5, meterY + meterH + 12);
    ctx.fillText('100%', meterX + meterW, meterY + meterH + 12);

    // ---- Game explanation ----
    const explY = 120;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';

    ctx.fillText('Game Rules:', 40, explY);
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText('1. Referee sends random bits: x to Alice, y to Bob', 40, explY + 18);
    ctx.fillText('2. Alice outputs a, Bob outputs b (no communication!)', 40, explY + 33);
    ctx.fillText('3. They WIN if: a ⊕ b = x · y', 40, explY + 48);
    ctx.fillText(`   (outputs XOR = inputs AND)`, 40, explY + 63);

    // ---- Recent rounds ----
    const tableY = explY + 85;
    const maxShow = 12;
    const showRounds = rounds.slice(-maxShow);

    if (showRounds.length > 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';

      // Headers
      const cols = [40, 110, 180, 250, 340, 430, 530];
      ctx.fillText('Round', cols[0], tableY);
      ctx.fillText('x(Alice)', cols[1], tableY);
      ctx.fillText('y(Bob)', cols[2], tableY);
      ctx.fillText('a', cols[3], tableY);
      ctx.fillText('b', cols[4] - 60, tableY);
      ctx.fillText('a⊕b = x·y?', cols[5] - 80, tableY);
      ctx.fillText('Result', cols[6] - 80, tableY);

      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(40, tableY + 5);
      ctx.lineTo(WIDTH - 40, tableY + 5);
      ctx.stroke();

      for (let i = 0; i < showRounds.length; i++) {
        const r = showRounds[i];
        const ry = tableY + 18 + i * 14;
        const roundNum = rounds.length - showRounds.length + i + 1;

        ctx.fillStyle = '#64748b';
        ctx.fillText(`${roundNum}`, cols[0], ry);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`${r.x}`, cols[1] + 20, ry);
        ctx.fillText(`${r.y}`, cols[2] + 15, ry);
        ctx.fillText(`${r.a}`, cols[3], ry);
        ctx.fillText(`${r.b}`, cols[4] - 60, ry);

        const xor = r.a ^ r.b;
        const and = r.x & r.y;
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`${xor} = ${and}`, cols[5] - 80, ry);

        ctx.fillStyle = r.win ? '#4ade80' : '#f87171';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(r.win ? 'WIN' : 'LOSE', cols[6] - 80, ry);
        ctx.font = '10px monospace';
      }
    }

    // Stats
    if (total > 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${wins}/${total} wins`, WIDTH - 40, tableY);
    }
  }, [rounds, mode]);

  useEffect(() => {
    draw();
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
          <ActionButton primary size="default" onClick={playRound}>
            Play Round
          </ActionButton>
          <ToggleButton
            pressed={autoRun}
            onPressedChange={() => setAutoRun(!autoRun)}
            tone="rose"
            size="default"
          >
            {autoRun ? 'Stop' : 'Auto-Play'}
          </ToggleButton>
          <ActionButton onClick={() => setRounds([])} size="default">
            Reset
          </ActionButton>

          {/* Strategy toggle */}
          <div className="flex items-center gap-2 ml-auto">
            <ToggleButton
              pressed={mode === 'classical'}
              onPressedChange={() => { setMode('classical'); setRounds([]); setAutoRun(false); }}
              tone="amber"
              size="default"
            >
              Classical
            </ToggleButton>
            <ToggleButton
              pressed={mode === 'quantum'}
              onPressedChange={() => { setMode('quantum'); setRounds([]); setAutoRun(false); }}
              size="default"
            >
              Quantum
            </ToggleButton>
          </div>
        </div>
      </div>
    </div>
  );
}
