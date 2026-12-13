'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { tileBoard } from '@/lib/proofs/tromino';
import { INK, colourOf } from '../shared/palette';

/**
 * Golomb's tromino tiling of a 2ⁿ × 2ⁿ board with one square missing. Click a square to remove
 * it, then run the proof level by level: each board is split into quarters, and one tromino at
 * the centre turns the three quarters without a hole into smaller boards with a hole, which is
 * exactly the induction hypothesis.
 */

const VIEW = 320;
const MAX_ORDER = 5;

export function TrominoTiling() {
  const [order, setOrder] = useState(3);
  const [hole, setHole] = useState<[number, number]>([2, 5]);
  const [level, setLevel] = useState(0);
  const size = 2 ** order;
  const r = Math.min(hole[0], size - 1);
  const c = Math.min(hole[1], size - 1);
  const { trominoes, quarters } = useMemo(() => tileBoard(order, [r, c]), [order, r, c]);
  const cell = VIEW / size;
  const placed = trominoes.filter((t) => t.depth < level);
  const total = trominoes.length;
  const boardsLeft = 4 ** level;
  const sideLeft = 2 ** (order - level);

  const pick = (row: number, col: number) => {
    setHole([row, col]);
    setLevel(0);
  };
  const resize = (v: number) => {
    setOrder(v);
    setLevel(0);
  };

  const inset = Math.min(1.5, cell * 0.12);

  return (
    <DemoFrame>
      <div className="flex justify-center p-2" style={{ background: INK.background }}>
        <svg viewBox={`-4 -4 ${VIEW + 8} ${VIEW + 8}`} width="100%" style={{ maxWidth: 440 }} role="img" aria-label={`A ${size} by ${size} board missing the square in row ${r + 1}, column ${c + 1}. ${placed.length} of ${total} trominoes placed.`}>
          {Array.from({ length: size * size }, (_, i) => {
            const row = Math.floor(i / size);
            const col = i % size;
            return (
              <rect
                key={i}
                x={col * cell}
                y={row * cell}
                width={cell}
                height={cell}
                fill={(row + col) % 2 ? INK.panel : '#16163a'}
                stroke={INK.grid}
                strokeWidth={0.5}
                onClick={() => pick(row, col)}
                style={{ cursor: 'pointer' }}
              />
            );
          })}
          {placed.map((t, i) => (
            <g key={i} pointerEvents="none">
              {t.cells.map(([a, b], k) => (
                <rect key={k} x={b * cell + inset} y={a * cell + inset} width={cell - 2 * inset} height={cell - 2 * inset} rx={Math.min(3, cell / 6)} fill={colourOf(t.depth)} fillOpacity={0.85} />
              ))}
              {/* Join the three squares so each tromino reads as one piece. */}
              {t.cells.map(([a, b], k) =>
                t.cells.slice(k + 1).map(([a2, b2], m) =>
                  Math.abs(a - a2) + Math.abs(b - b2) === 1 ? (
                    <rect
                      key={`${k}-${m}`}
                      x={a === a2 ? Math.min(b, b2) * cell + cell / 2 : b * cell + inset}
                      y={a === a2 ? a * cell + inset : Math.min(a, a2) * cell + cell / 2}
                      width={a === a2 ? cell : cell - 2 * inset}
                      height={a === a2 ? cell - 2 * inset : cell}
                      fill={colourOf(t.depth)}
                      fillOpacity={0.85}
                    />
                  ) : null,
                ),
              )}
            </g>
          ))}
          {level > 0 && level < order + 1
            ? quarters
                .filter((q) => q.depth === level - 1)
                .map((q, i) => <rect key={i} x={q.col * cell} y={q.row * cell} width={q.size * cell} height={q.size * cell} fill="none" stroke={INK.step} strokeWidth={level === 1 ? 2.5 : 1.5} strokeDasharray="5 3" pointerEvents="none" />)
            : null}
          <rect x={c * cell + 1} y={r * cell + 1} width={cell - 2} height={cell - 2} fill={INK.highlight} pointerEvents="none" />
          <rect x={0} y={0} width={VIEW} height={VIEW} fill="none" stroke={INK.object} strokeWidth={2} pointerEvents="none" />
        </svg>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Board side 2ⁿ" value={order} min={1} max={MAX_ORDER} displayValue={`${size} × ${size}`} onValueChange={resize} />
          <LabeledSlider label="Missing square: row" value={r + 1} min={1} max={size} onValueChange={(v) => pick(v - 1, c)} />
          <LabeledSlider label="Missing square: column" value={c + 1} min={1} max={size} onValueChange={(v) => pick(r, v - 1)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setLevel(Math.min(order, level + 1))} disabled={level >= order}>
            Next level of the proof
          </ActionButton>
          <ActionButton onClick={() => setLevel(order)} disabled={level >= order}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={() => setLevel(0)} disabled={level === 0}>
            Clear
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${placed.length} / ${total}`} label="Trominoes placed, of (4ⁿ − 1)/3" />
          <DemoStat value={`${level} / ${order}`} label="Levels of the recursion" />
          <DemoStat value={level < order ? `${boardsLeft} of side ${sideLeft}` : 'none'} label="Boards with one square missing, still to tile" />
        </div>
        <DemoCallout tone={level === order ? 'emerald' : undefined}>
          {level === 0 ? (
            <>
              Claim P(n): every 2ⁿ × 2ⁿ board with one square removed can be tiled by L-trominoes. The yellow square is missing; click any square to move it. Press Next
              level to run the inductive step on this board.
            </>
          ) : level < order ? (
            <>
              Level {level}: each board of side {2 * sideLeft} was split into four quarters (dashed blue). The quarter holding the yellow square, or a square already
              covered, is a smaller board with one square missing. One tromino at the centre, in the colour of this level, covers one square of each of the other three, so
              they become boards with one square missing too. That leaves {boardsLeft} boards of side {sideLeft}, each of which P({order - level}) says can be tiled.
            </>
          ) : (
            <>
              Tiled with {total} trominoes. The recursion bottomed out at 2 × 2 boards missing one square, each exactly one tromino: that is the base case, P(1). Every
              level above it was one application of the step P(n − 1) ⇒ P(n). The program and the proof are the same thing, read two ways.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Colours mark the level of the recursion: the first tromino placed is teal, then the four of the next level, and so on. Counting squares gives a quick check:
          4ⁿ − 1 is always divisible by 3, so the number of trominoes, (4ⁿ − 1)/3, is a whole number.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
