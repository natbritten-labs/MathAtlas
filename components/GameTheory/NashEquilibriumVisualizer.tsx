'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CLASSIC_GAMES, rowBestResponse, colBestResponse, findNashEquilibria } from '@/lib/game-theory/payoff';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Visualizes best response functions and Nash equilibria on a p-q plot.
 * p = row player's probability of strategy 0
 * q = col player's probability of strategy 0
 */
export function NashEquilibriumVisualizer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedGame, setSelectedGame] = useState(0);

  const game = CLASSIC_GAMES[selectedGame];
  const equilibria = findNashEquilibria(game.payoffs);

  // Expected payoffs are linear in the opponent's mix, so a strategy is strictly
  // dominant exactly when it wins at both ends of the mix
  const dominant = (gap0: number, gap1: number, labels: [string, string]) =>
    gap0 > 0 && gap1 > 0 ? labels[0] : gap0 < 0 && gap1 < 0 ? labels[1] : null;
  const rowGap = (q: number) => {
    const [eu0, eu1] = rowBestResponse(game.payoffs, q);
    return eu0 - eu1;
  };
  const colGap = (p: number) => {
    const [eu0, eu1] = colBestResponse(game.payoffs, p);
    return eu0 - eu1;
  };
  const rowDominant = dominant(rowGap(0), rowGap(1), game.rowLabels);
  const colDominant = dominant(colGap(0), colGap(1), game.colLabels);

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

    // Grid
    ctx.strokeStyle = '#1a1a3a';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 10; i++) {
      const x = pad + (i / 10) * plotW;
      const y = pad + (i / 10) * plotH;
      ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, pad + plotH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + plotW, y); ctx.stroke();
    }

    // Axes sit just outside the unit square so best responses along its edges stay visible
    const axisGap = 12;
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad - axisGap, pad);
    ctx.lineTo(pad - axisGap, pad + plotH + axisGap);
    ctx.lineTo(pad + plotW, pad + plotH + axisGap);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#888';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('q (Col plays ' + game.colLabels[0] + ')', pad + plotW / 2, h - 8);
    ctx.save();
    ctx.translate(14, pad + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('p (Row plays ' + game.rowLabels[0] + ')', 0, 0);
    ctx.restore();

    ctx.fillText('0', pad, pad + plotH + axisGap + 16);
    ctx.fillText('1', pad + plotW, pad + plotH + axisGap + 16);
    ctx.textAlign = 'right';
    ctx.fillText('0', pad - axisGap - 6, pad + plotH + 4);
    ctx.fillText('1', pad - axisGap - 6, pad + 4);

    // Row player's best response (as function of q)
    // For each q, find p that is BR
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let qi = 0; qi <= 200; qi++) {
      const q = qi / 200;
      const [eu0, eu1] = rowBestResponse(game.payoffs, q);
      if (Math.abs(eu0 - eu1) < 0.001) {
        // Indifferent — draw vertical line
        if (started) ctx.stroke();
        ctx.beginPath();
        const x = pad + q * plotW;
        ctx.moveTo(x, pad);
        ctx.lineTo(x, pad + plotH);
        ctx.stroke();
        ctx.beginPath();
        started = false;
        continue;
      }
      const p = eu0 > eu1 ? 1 : 0;
      const x = pad + q * plotW;
      const y = pad + (1 - p) * plotH;
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
    }
    if (started) ctx.stroke();

    // Col player's best response (as function of p)
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    started = false;
    for (let pi = 0; pi <= 200; pi++) {
      const p = pi / 200;
      const [eu0, eu1] = colBestResponse(game.payoffs, p);
      if (Math.abs(eu0 - eu1) < 0.001) {
        if (started) ctx.stroke();
        ctx.beginPath();
        const y = pad + (1 - p) * plotH;
        ctx.moveTo(pad, y);
        ctx.lineTo(pad + plotW, y);
        ctx.stroke();
        ctx.beginPath();
        started = false;
        continue;
      }
      const q = eu0 > eu1 ? 1 : 0;
      const x = pad + q * plotW;
      const y = pad + (1 - p) * plotH;
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
    }
    if (started) ctx.stroke();

    // Nash equilibria
    for (const eq of equilibria) {
      const x = pad + eq.q * plotW;
      const y = pad + (1 - eq.p) * plotH;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = eq.type === 'pure' ? '#fbbf24' : '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      if (eq.type === 'mixed') {
        ctx.fillText(`(${eq.q.toFixed(2)}, ${eq.p.toFixed(2)})`, x + 10, y - 4);
      }
    }

    // Legend
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#10b981';
    ctx.fillRect(pad + 8, pad + 8, 14, 3);
    ctx.fillText('Row BR', pad + 28, pad + 14);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(pad + 8, pad + 24, 14, 3);
    ctx.fillText('Col BR', pad + 28, pad + 30);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(pad + 15, pad + 43, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText('Nash eq.', pad + 28, pad + 47);
  }, [game, equilibria]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = 400;
      draw();
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {CLASSIC_GAMES.map((g, i) => (
          <ToggleButton
            pressed={selectedGame === i}
            onPressedChange={() => setSelectedGame(i)}
            key={g.name}
          >
            {g.name}
          </ToggleButton>
        ))}
      </div>
      <canvas
        ref={canvasRef}
        className="w-full rounded-lg border border-gray-700"
        style={{ height: 400 }}
      />
      <p className="text-xs text-gray-500">
        Best response curves for each player. Nash equilibria occur where the curves intersect.
      </p>
      {(rowDominant || colDominant) && (
        <p className="text-xs text-gray-400">
          {rowDominant && <>Row&apos;s best response never changes: {rowDominant} is a dominant strategy, so the green curve is a single edge of the square. </>}
          {colDominant && <>Col&apos;s best response never changes: {colDominant} is a dominant strategy, so the blue curve is a single edge of the square.</>}
        </p>
      )}
    </div>
  );
}
