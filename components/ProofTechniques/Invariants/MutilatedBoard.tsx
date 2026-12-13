'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { colourCounts, findTiling, fullBoard, isDark, toggleSquare, type Board, MAX_BOARD } from '@/lib/proofs/dominoTiling';
import { seededRandom } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

/**
 * Dominoes on a board the reader cuts. The colour count is the invariant every domino respects
 * (one dark, one light); the tiling search is a bipartite matching, and when it fails it shows
 * squares that cannot all be covered (Hall's condition), even when the colours balance.
 */

const VIEW = 300;

function cut(rows: number, cols: number, squares: [number, number][]): Board {
  return squares.reduce((b, [r, c]) => toggleSquare(b, r, c), fullBoard(rows, cols));
}

export function MutilatedBoard() {
  const [board, setBoard] = useState<Board>(() => cut(8, 8, [[0, 0], [7, 7]]));
  const [seed, setSeed] = useState(1);
  const [showTiling, setShowTiling] = useState(true);
  const { rows, cols } = board;
  const counts = colourCounts(board);
  const result = useMemo(() => findTiling(board), [board]);
  const cell = VIEW / Math.max(rows, cols);
  const removedCount = board.removed.filter(Boolean).length;
  const gomory = rows === 8 && cols === 8 && removedCount === 2 && counts.dark === counts.light;

  const blocked = new Set(result.hall?.blocked ?? []);
  const nbrs = new Set(result.hall?.neighbours ?? []);
  const resize = (r: number, c: number) => setBoard(fullBoard(r, c));
  const centre = (i: number) => [(i % cols) * cell + cell / 2, Math.floor(i / cols) * cell + cell / 2] as const;

  return (
    <DemoFrame>
      <div className="flex justify-center p-2" style={{ background: INK.background }}>
        <svg viewBox={`-2 -2 ${cols * cell + 4} ${rows * cell + 4}`} width="100%" style={{ maxWidth: 380 }} role="img" aria-label={`A ${rows} by ${cols} board with ${removedCount} squares removed.`}>
          {Array.from({ length: rows * cols }, (_, i) => {
            const r = Math.floor(i / cols);
            const c = i % cols;
            const gone = board.removed[i];
            return (
              <g key={i} onClick={() => setBoard(toggleSquare(board, r, c))} style={{ cursor: 'pointer' }} role="button" aria-label={`Square row ${r + 1} column ${c + 1}, ${isDark(r, c) ? 'dark' : 'light'}${gone ? ', removed' : ''}`}>
                <rect x={c * cell} y={r * cell} width={cell} height={cell} fill={gone ? INK.background : isDark(r, c) ? '#3b3b5c' : '#8b8ba7'} stroke={INK.background} strokeWidth={0.5} />
                {gone && (
                  <path d={`M${c * cell + cell * 0.3},${r * cell + cell * 0.3} L${c * cell + cell * 0.7},${r * cell + cell * 0.7} M${c * cell + cell * 0.7},${r * cell + cell * 0.3} L${c * cell + cell * 0.3},${r * cell + cell * 0.7}`} stroke={INK.muted} strokeWidth={1.5} />
                )}
                {(blocked.has(i) || nbrs.has(i)) && <rect x={c * cell + 2} y={r * cell + 2} width={cell - 4} height={cell - 4} fill="none" stroke={blocked.has(i) ? INK.fails : INK.second} strokeWidth={2.5} pointerEvents="none" />}
              </g>
            );
          })}
          {showTiling &&
            result.tiling?.map(([a, b], k) => {
              const [x1, y1] = centre(a);
              const [x2, y2] = centre(b);
              return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.object} strokeWidth={cell * 0.55} strokeLinecap="round" strokeOpacity={0.85} pointerEvents="none" />;
            })}
        </svg>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Rows" value={rows} min={1} max={MAX_BOARD} onValueChange={(v) => resize(v, cols)} />
          <LabeledSlider label="Columns" value={cols} min={1} max={MAX_BOARD} onValueChange={(v) => resize(rows, v)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setBoard(cut(8, 8, [[0, 0], [7, 7]]))}>
            Opposite corners
          </ActionButton>
          <ActionButton
            onClick={() => {
              const rand = seededRandom(seed);
              setSeed(seed + 1);
              const dark: [number, number][] = [];
              const light: [number, number][] = [];
              for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) (isDark(r, c) ? dark : light).push([r, c]);
              setBoard(cut(8, 8, [dark[Math.floor(rand() * 32)], light[Math.floor(rand() * 32)]]));
            }}
          >
            One dark, one light
          </ActionButton>
          <ActionButton onClick={() => setBoard(cut(8, 8, [[0, 1], [1, 0], [5, 5], [7, 7]]))}>Balanced but stuck</ActionButton>
          <ActionButton onClick={() => setBoard(fullBoard(rows, cols))} disabled={removedCount === 0}>
            Restore every square
          </ActionButton>
          <ActionButton onClick={() => setShowTiling(!showTiling)} disabled={!result.tiling}>
            {showTiling ? 'Hide the dominoes' : 'Show the dominoes'}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={counts.dark} label="Dark squares left" />
          <DemoStat value={counts.light} label="Light squares left" />
          <DemoStat value={result.maxDominoes} label="Most dominoes that fit" />
          <DemoStat value={result.tiling ? 'yes' : 'no'} label="A tiling exists" alarming={!result.tiling} tone="emerald" />
        </div>
        <DemoCallout tone={result.tiling ? 'emerald' : 'rose'}>
          {counts.dark !== counts.light ? (
            <>
              {counts.dark} dark and {counts.light} light squares. Every domino covers one of each, so any tiling covers equally many of each: impossible here. That is the whole
              proof, with no search. The search agrees: at most {result.maxDominoes} dominoes fit, leaving {counts.dark + counts.light - 2 * result.maxDominoes} squares bare.
            </>
          ) : result.tiling ? (
            <>
              Balanced, {counts.dark} and {counts.light}, and the search found a tiling with {result.tiling.length} dominoes.{' '}
              {gomory ? 'Gomory’s theorem says this always happens when one dark and one light square are removed from an 8 × 8 board; try other pairs.' : 'Click squares to cut the board further.'}
            </>
          ) : (
            <>
              The colours balance, {counts.dark} each, yet there is no tiling. The {blocked.size} squares ringed in rose can only be covered by dominoes that also cover one of the{' '}
              {nbrs.size} squares ringed in amber, and {nbrs.size} &lt; {blocked.size}. The colour count is an invariant, so it can prove impossibility, but balance alone does
              not make a tiling possible.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Click any square to remove it or put it back. The search is a maximum matching between dark and light squares by augmenting paths; when it fails, the rose and amber
          rings are the obstruction it finds (Hall’s condition).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
