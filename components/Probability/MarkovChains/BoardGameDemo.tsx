'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { BOARD, boardFinishDistribution, boardMatrix, boardMove, expectedStepsToAbsorb, playBoard, type Board } from '@/lib/probability/markov';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * A board game with shortcuts and slips is a Markov chain: where you go next depends only on the
 * square you are on and the roll. The transition matrix gives the exact distribution of the game's
 * length and its expected number of turns, set against thousands of simulated games.
 */

const GAMES = 5000;
const MAX_T = 40;
const COLS = 6;

export function BoardGameDemo() {
  const [exactFinish, setExactFinish] = useState(false);
  const [seed, setSeed] = useState(1);
  const board: Board = useMemo(() => ({ ...BOARD, exact: exactFinish }), [exactFinish]);
  const [pos, setPos] = useState(0);
  const [turns, setTurns] = useState(0);
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const rng = useRef(mulberry32(30));

  const P = useMemo(() => boardMatrix(board), [board]);
  const expected = useMemo(() => expectedStepsToAbsorb(P, P.map((_, i) => i === board.size)), [P, board.size]);
  const finish = useMemo(() => boardFinishDistribution(board, MAX_T), [board]);
  const sim = useMemo(() => {
    const r = mulberry32(seed * 271 + (exactFinish ? 1 : 0));
    const counts = new Array(MAX_T + 1).fill(0);
    let total = 0;
    for (let g = 0; g < GAMES; g++) {
      const t = playBoard(r, board).length - 1;
      total += t;
      counts[Math.min(MAX_T, t)]++;
    }
    return { shares: counts.map((c) => c / GAMES), mean: total / GAMES };
  }, [seed, board, exactFinish]);

  const roll = () => {
    if (pos === board.size) {
      setPos(0);
      setTurns(0);
      setLastRoll(null);
      return;
    }
    const r = 1 + Math.floor(rng.current() * 6);
    setLastRoll(r);
    setPos(boardMove(board, pos, r));
    setTurns((t) => t + 1);
  };

  const tail = 1 - finish.slice(0, MAX_T).reduce((a, b) => a + b, 0);
  const exactShares = finish.map((v, t) => (t === MAX_T ? tail : v));
  const within10 = finish.slice(0, 11).reduce((a, b) => a + b, 0);

  let callout = `From the start, a game takes ${fix(expected[0], 2)} turns on average, computed from the transition matrix as (I − Q)⁻¹ applied to a column of ones. ${int(GAMES)} simulated games averaged ${fix(sim.mean, 2)}. The chance of finishing within 10 turns is ${pct(within10, 1)}.`;
  callout += exactFinish
    ? ' Needing an exact roll to land on 30 makes the end of the game drag: a counter close to the finish often has to wait.'
    : ' Any roll that reaches or passes 30 finishes. Turn on the exact-roll rule and see how much longer games get.';
  if (turns > 0) callout += ` Your counter is on square ${pos} after ${turns} turn${turns === 1 ? '' : 's'}${pos === board.size ? ': finished' : `, with ${fix(expected[pos], 1)} turns expected from here`}.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={(w) => Math.min(260, Math.max(190, w * 0.55))} label="A board of thirty squares with three shortcuts and three slips, and your counter.">
          {(w, h) => {
            const rows = Math.ceil(board.size / COLS);
            const cw = (w - 16) / COLS;
            const ch = (h - 16) / rows;
            const centre = (sq: number) => {
              if (sq === 0) return [8 + cw * 0.15, h - 8 - ch * 0.15] as const;
              const i = sq - 1;
              const r = Math.floor(i / COLS);
              const c = r % 2 === 0 ? i % COLS : COLS - 1 - (i % COLS);
              return [8 + (c + 0.5) * cw, h - 8 - (r + 0.5) * ch] as const;
            };
            const cells: React.ReactNode[] = [];
            for (let sq = 1; sq <= board.size; sq++) {
              const [cx, cy] = centre(sq);
              cells.push(
                <g key={sq}>
                  <rect x={cx - cw / 2 + 1} y={cy - ch / 2 + 1} width={cw - 2} height={ch - 2} rx={3} fill={sq === board.size ? 'rgba(52,211,153,0.18)' : INK.panel} />
                  <text x={cx - cw / 2 + 5} y={cy - ch / 2 + 13} fontSize={10} fill={INK.dim}>
                    {sq}
                  </text>
                </g>,
              );
            }
            const arrows = Object.entries(board.jumps).map(([from, to]) => {
              const [x1, y1] = centre(Number(from));
              const [x2, y2] = centre(to);
              const up = to > Number(from);
              return (
                <g key={from}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={up ? INK.event : INK.fail} strokeWidth={3} strokeOpacity={0.75} strokeLinecap="round" />
                  <circle cx={x2} cy={y2} r={4} fill={up ? INK.event : INK.fail} />
                </g>
              );
            });
            const [px, py] = centre(pos);
            return (
              <>
                {cells}
                {arrows}
                <circle cx={px} cy={py} r={Math.min(cw, ch) * 0.22} fill={INK.pick} stroke={INK.background} strokeWidth={2} />
              </>
            );
          }}
        </PixelSvg>
        <BarChart
          labels={finish.map((_, t) => (t === MAX_T ? `${MAX_T}+` : String(t)))}
          observed={sim.shares}
          exact={exactShares}
          xLabel="turns to finish"
          yLabel="probability"
          label="Distribution of the number of turns a game takes: exact from the matrix, and simulated."
        />
        <Legend
          items={[
            { colour: INK.event, label: 'shortcut' },
            { colour: INK.fail, label: 'slip' },
            { colour: INK.sim, label: `${int(GAMES)} games` },
            { colour: INK.exact, label: 'exact', outline: true },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={roll}>
            {pos === board.size ? 'Start again' : 'Roll the die'}
          </ActionButton>
          <ToggleButton pressed={exactFinish} onPressedChange={setExactFinish}>
            Exact roll to finish
          </ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New simulated games</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(expected[0], 2)} label="expected turns, exact" tone="cyan" />
          <DemoStat value={fix(sim.mean, 2)} label="simulated mean" />
          <DemoStat value={lastRoll === null ? '—' : `${lastRoll} → ${pos}`} label="your last roll" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          An original board: shortcuts 3→12, 9→17 and 20→27; slips 14→5, 24→16 and 29→19. The last bar of the chart collects games of {MAX_T} turns or more.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
