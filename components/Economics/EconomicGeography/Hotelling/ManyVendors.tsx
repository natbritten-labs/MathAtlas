'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { averageWalk, bestResponse, marketShares, optimalPositions } from '@/lib/economics/economic-geography/hotelling';
import { seededRandom } from '@/lib/economics/economic-geography/zipf';
import { SMALL_FONT, TINY_FONT, VENDOR, withAlpha } from '../shared/map';
import { drawBeach, drawCart } from './beach';

/**
 * More vendors on the same beach. Each takes its turn to move to its best
 * spot given everyone else. Beneath the beach, time runs downward: every
 * vendor leaves a coloured trail, so the history of the location game is
 * drawn as a braid. Two vendors settle in the middle; four pair up at the
 * quarter marks; three never settle at all, because whoever is squeezed in
 * the middle always does better by jumping outside a neighbour.
 */

const BEACH_HEIGHT = 170;
const TRAIL_HEIGHT = 260;
const MOVE = 0.16;
const HISTORY = 160;

function startPositions(n: number, seed: number): number[] {
  const rand = seededRandom(seed);
  return Array.from({ length: n }, () => Math.round(rand() * 100) / 100);
}

export function ManyVendors() {
  const [n, setN] = useState(3);
  const [seed, setSeed] = useState(7);
  const [pos, setPos] = useState(() => startPositions(3, 7));
  const [history, setHistory] = useState<number[][]>(() => [startPositions(3, 7)]);
  const [running, setRunning] = useState(true);
  const [settled, setSettled] = useState(false);
  const turn = useRef(0);
  const idle = useRef(0);
  const clock = useRef(0);
  const time = useRef(0);

  const restart = (count: number, s: number) => {
    const p = startPositions(count, s);
    setN(count);
    setSeed(s);
    setPos(p);
    setHistory([p]);
    setSettled(false);
    setRunning(true);
    turn.current = 0;
    idle.current = 0;
  };

  useAnimationFrame((dt) => {
    time.current += dt;
    clock.current += dt;
    if (clock.current < MOVE) return;
    clock.current = 0;
    const i = turn.current % n;
    turn.current++;
    const next = bestResponse(pos, i, 100);
    if (Math.abs(next - pos[i]) < 1e-9) {
      idle.current++;
      if (idle.current >= n) {
        setRunning(false);
        setSettled(true);
      }
      return;
    }
    idle.current = 0;
    const p = pos.map((x, k) => (k === i ? next : x));
    setPos(p);
    setHistory((h) => [...h.slice(-HISTORY + 1), p]);
  }, running);

  const shares = marketShares(pos);
  const walk = averageWalk(pos);
  const best = averageWalk(optimalPositions(n));

  const { canvasRef: beachRef } = useCanvas(
    (ctx, width, height) => {
      const layout = drawBeach(ctx, width, height, time.current, 34);
      const X = (u: number) => layout.x0 + u * (layout.x1 - layout.x0);
      // the sand coloured by which vendor each stretch buys from
      const strip = 120;
      for (let k = 0; k < strip; k++) {
        const u = (k + 0.5) / strip;
        let owner = 0;
        pos.forEach((p, i) => {
          if (Math.abs(u - p) < Math.abs(u - pos[owner])) owner = i;
        });
        ctx.fillStyle = withAlpha(VENDOR[owner], 0.5);
        ctx.fillRect(X(k / strip) + 0.5, layout.sand0 + 14, (layout.x1 - layout.x0) / strip - 1, 22);
      }
      const order = pos.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      order.forEach(([p, i]) => {
        const twin = order.filter(([q]) => Math.abs(q - p) < 0.012);
        const offset = twin.length > 1 ? (twin.findIndex(([, j]) => j === i) - (twin.length - 1) / 2) * 18 : 0;
        drawCart(ctx, X(p) + offset, layout.sand1 - 34, VENDOR[i], `${Math.round(shares[i] * 100)}%`);
      });
    },
    [pos, n]
  );

  const { canvasRef: trailRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const x0 = 18;
      const x1 = width - 18;
      const X = (u: number) => x0 + u * (x1 - x0);
      const rowH = (height - 24) / HISTORY;
      for (const q of optimalPositions(n)) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(X(q), 0);
        ctx.lineTo(X(q), height - 20);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // newest move at the top, older moves sliding down
      for (let i = 0; i < n; i++) {
        ctx.strokeStyle = withAlpha(VENDOR[i], 0.9);
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let k = history.length - 1; k >= 0; k--) {
          const age = history.length - 1 - k;
          const y = 8 + age * rowH;
          const x = X(history[k][i] ?? 0.5);
          if (age === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        const now = history[history.length - 1][i];
        if (now !== undefined) {
          ctx.beginPath();
          ctx.arc(X(now), 8, 4, 0, 2 * Math.PI);
          ctx.fillStyle = VENDOR[i];
          ctx.fill();
        }
      }
      drawScreenText(ctx, 'now', 4, 2, { color: ECON.muted, font: TINY_FONT });
      drawScreenText(ctx, 'earlier moves ↓', 4, height - 16, { color: ECON.muted, font: TINY_FONT });
      drawScreenText(ctx, 'dotted: spacing that minimises walking', width - 8, height - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, `${history.length - 1} moves so far`, width - 8, 2, { color: ECON.text, align: 'right', font: SMALL_FONT });
    },
    [history, n]
  );

  const message =
    settled
      ? n === 2
        ? 'Settled: both vendors back to back in the middle.'
        : `Settled: no vendor can win more customers by moving. ${n === 4 ? 'They have paired up at the quarter marks.' : 'Outer vendors pair up, hugging their neighbours.'}`
      : n === 3
        ? 'Three vendors never settle. The one squeezed in the middle has only the strip between its neighbours, so it jumps outside one of them, which squeezes someone else. The game has no stable layout, so the trails braid forever.'
        : n >= 5
          ? 'Stable layouts exist on paper (with five: pairs at ⅙ and ⅚ and one vendor alone in the middle), but vendors moving one at a time keep chasing each other in clumps of three, and may never find them.'
          : 'Each move one vendor jumps to its best spot. Watch whether the trails settle into straight lines.';

  return (
    <DemoFrame>
      <canvas ref={beachRef} className="block w-full" style={{ height: BEACH_HEIGHT }} role="img" aria-label={`${n} vendors on the beach at ${pos.map((p) => `${Math.round(p * 1000)} m`).join(', ')}.`} />
      <canvas ref={trailRef} className="block w-full border-t" style={{ height: TRAIL_HEIGHT }} role="img" aria-label={`Trails of each vendor's position over the last ${history.length - 1} moves.`} />
      <DemoControls>
        <OptionGroup
          aria-label="Number of vendors"
          options={[2, 3, 4, 5, 6].map((k) => ({ value: k, label: `${k} vendors` }))}
          value={n}
          onValueChange={(k) => restart(k, seed)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${Math.round(walk * 1000)} m`} label="average walk now" />
          <DemoStat value={`${Math.round(best * 1000)} m`} label={`average walk with ${n} carts evenly spread`} tone="teal" />
          <DemoStat value={settled ? 'yes' : 'not yet'} label="settled?" tone={settled ? 'emerald' : 'amber'} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (settled ? restart(n, seed + 1) : setRunning((r) => !r))}>
            {settled ? 'New random start' : running ? 'Pause' : 'Resume'}
          </ActionButton>
          <ActionButton onClick={() => restart(n, seed + 1)}>New random start</ActionButton>
        </div>
        <DemoNote>
          Vendors move one at a time, each to the spot on a 10 m grid that wins it the most customers (staying put on ties).
          Equilibria with fixed prices (Eaton and Lipsey, 1975): two vendors meet in the middle; four pair up at ¼ and ¾; five
          sit in pairs at ⅙ and ⅚ with one alone at ½; three have none. Having an equilibrium is not the same as reaching it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
