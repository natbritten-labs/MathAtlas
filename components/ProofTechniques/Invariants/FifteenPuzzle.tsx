'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  EIGHT_TOTAL,
  blankDistance,
  eightExplorationRunning,
  invariant,
  movableSquares,
  permutationParity,
  scramble,
  slide,
  solvedPosition,
  startEightExploration,
  stepEightExploration,
  swappedPosition,
} from '@/lib/proofs/fifteenPuzzle';
import { useChunkedRun } from '../shared/useChunkedRun';
import { INK } from '../shared/palette';

/**
 * The 15-puzzle (and the 8-puzzle) with its invariant computed live. Each slide is one swap of
 * two squares and one step of the blank, so the parity of the permutation and the parity of the
 * blank's distance from home flip together, and their sum never changes. The 3 × 3 board can
 * also be explored completely: exactly half of the 9! arrangements are reachable.
 */

type Size = 3 | 4;
type Event = { kind: 'slide'; tile: number } | { kind: 'swap' } | { kind: 'scramble' } | { kind: 'reset' } | null;

const VIEW = 240;

export function FifteenPuzzle() {
  const [size, setSize] = useState<Size>(4);
  const [pos, setPos] = useState<number[]>(() => scramble(4, 40, 3));
  const [moves, setMoves] = useState(0);
  const [seed, setSeed] = useState(4);
  const [event, setEvent] = useState<Event>(null);
  const [exploreRun, setExploreRun] = useState(0);

  const start = useMemo(() => (exploreRun > 0 ? startEightExploration() : null), [exploreRun]);
  const explored = useChunkedRun(start, stepEightExploration, eightExplorationRunning);

  const cell = VIEW / size;
  const movable = new Set(movableSquares(pos, size));
  const parity = permutationParity(pos);
  const dist = blankDistance(pos, size);
  const inv = invariant(pos, size);
  const solved = pos.every((t, i) => t === solvedPosition(size)[i]);
  const last = size * size - 1;

  const choose = (s: Size) => {
    setSize(s);
    setPos(solvedPosition(s));
    setMoves(0);
    setEvent({ kind: 'reset' });
  };
  const click = (square: number) => {
    if (!movable.has(square)) return;
    setEvent({ kind: 'slide', tile: pos[square] });
    setPos(slide(pos, size, square));
    setMoves(moves + 1);
  };

  return (
    <DemoFrame>
      <div className="flex justify-center p-3" style={{ background: INK.background }}>
        <svg viewBox={`-3 -3 ${VIEW + 6} ${VIEW + 6}`} width="100%" style={{ maxWidth: 300 }} role="img" aria-label={`A ${size} by ${size} sliding puzzle.`}>
          <rect x={-3} y={-3} width={VIEW + 6} height={VIEW + 6} rx={6} fill={INK.panel} stroke={inv ? INK.fails : INK.object} strokeWidth={2} />
          {pos.map((tile, i) => {
            if (tile === 0) return null;
            const r = Math.floor(i / size);
            const c = i % size;
            const home = tile - 1 === i;
            const swapped = tile === last || tile === last - 1;
            return (
              <g key={tile} onClick={() => click(i)} style={{ cursor: movable.has(i) ? 'pointer' : 'default' }} role="button" aria-label={`Tile ${tile}${movable.has(i) ? ', can slide' : ''}`}>
                <rect x={c * cell + 3} y={r * cell + 3} width={cell - 6} height={cell - 6} rx={6} fill={movable.has(i) ? '#1d1d4a' : '#16163a'} stroke={home ? INK.object : swapped && inv ? INK.fails : INK.grid} strokeWidth={home ? 1.5 : 1} />
                <text x={c * cell + cell / 2} y={r * cell + cell / 2 + 7} textAnchor="middle" fontSize={size === 4 ? 20 : 26} fill={home ? INK.object : INK.text} pointerEvents="none">
                  {tile}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Board size"
          options={[
            { value: 4, label: '4 × 4: the 15-puzzle' },
            { value: 3, label: '3 × 3: the 8-puzzle' },
          ]}
          value={size}
          onValueChange={choose}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setPos(scramble(size, 200, seed));
              setSeed(seed + 1);
              setMoves(0);
              setEvent({ kind: 'scramble' });
            }}
          >
            Scramble by sliding
          </ActionButton>
          <ActionButton
            onClick={() => {
              const p = [...pos];
              const a = p.indexOf(last);
              const b = p.indexOf(last - 1);
              [p[a], p[b]] = [p[b], p[a]];
              setPos(p);
              setEvent({ kind: 'swap' });
            }}
          >
            Lift out and swap {last - 1} and {last}
          </ActionButton>
          <ActionButton onClick={() => choose(size)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setPos(swappedPosition(size));
              setMoves(0);
              setEvent(null);
            }}
          >
            Solved but for {last - 1} and {last}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={parity ? 'odd' : 'even'} label="Permutation of the squares" />
          <DemoStat value={dist} label="Blank’s steps from bottom right" />
          <DemoStat value={inv ? 'odd' : 'even'} label="Sum of the two parities: the invariant" alarming={inv === 1} tone="emerald" />
          <DemoStat value={moves} label="Slides made" />
        </div>
        <DemoCallout tone={inv ? 'rose' : 'emerald'}>
          {solved ? (
            <>Solved. The squares are in order (an even permutation, the identity) and the blank is home, so the invariant is even + 0 = even. Scramble, then slide tiles next to the blank.</>
          ) : event?.kind === 'slide' ? (
            <>
              Sliding {event.tile} swapped two squares, so the permutation’s parity flipped (now {parity ? 'odd' : 'even'}), and moved the blank one step, so its distance flipped
              parity too (now {dist}). Both flipped, so the sum is still {inv ? 'odd' : 'even'}.{' '}
              {inv ? 'It was odd before the slide and no slide can change it: this position can never be solved.' : 'Every slide keeps it even, and this position may still be solved.'}
            </>
          ) : event?.kind === 'swap' ? (
            <>
              Lifting out two tiles and swapping them is one transposition with no move of the blank: the permutation’s parity flipped and the distance did not, so the invariant
              is now {inv ? 'odd' : 'even'}. {inv ? 'Solved is even, and slides never change the invariant, so no sequence of slides will ever solve this.' : 'Swapping back restored it.'}
            </>
          ) : inv ? (
            <>
              The invariant is odd here and even for the solved puzzle. Every slide preserves it, so this position cannot be solved however long you try. That is what Johnson
              proved in 1879, and why the {last - 1}–{last} position can never be won.
            </>
          ) : (
            <>Even invariant, the same as the solved puzzle. Slide tiles next to the blank: each slide flips both parities at once.</>
          )}
        </DemoCallout>
        {size === 3 && (
          <div className="space-y-2">
            <ActionButton onClick={() => setExploreRun(exploreRun + 1)} disabled={explored !== null && eightExplorationRunning(explored)}>
              Explore every 8-puzzle position from solved
            </ActionButton>
            {explored && (
              <DemoCallout tone={eightExplorationRunning(explored) ? undefined : 'emerald'}>
                {eightExplorationRunning(explored) ? (
                  <>
                    Breadth-first search: {explored.reached.toLocaleString('en-US')} positions reached so far, up to {explored.depth} slides from solved…
                  </>
                ) : (
                  <>
                    Every reachable position found: {explored.reached.toLocaleString('en-US')}, exactly half of the 9! = {EIGHT_TOTAL.toLocaleString('en-US')} arrangements, and
                    all {explored.evenInvariant.toLocaleString('en-US')} have an even invariant. The farthest are {explored.depth} slides away. So the invariant is the whole
                    story: even positions are all solvable, odd ones none (Story’s half of the 1879 paper).
                  </>
                )}
              </DemoCallout>
            )}
          </div>
        )}
        <DemoNote>Tiles in their home square are outlined in teal. The frame turns rose when the invariant is odd. The 8-puzzle search runs in chunks between frames.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
