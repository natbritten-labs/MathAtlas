'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { type Connectivity, type Grid, backgroundComponents, components, gridFromRows, pathBetween } from '@/lib/topology/connectedness';
import { INK, colourOf } from '../shared/palette';

/**
 * Paint a region on a grid and count its components by flood fill, with squares joined along
 * edges (4) or also at corners (8). The background is counted with the other rule.
 */

const W = 24;
const H = 14;
const CELL = 20;

function blank(): Grid {
  return { width: W, height: H, cells: new Array(W * H).fill(false) };
}

function fromPattern(rows: string[]): Grid {
  const g = blank();
  const p = gridFromRows(rows);
  const ox = Math.floor((W - p.width) / 2);
  const oy = Math.floor((H - p.height) / 2);
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) g.cells[(y + oy) * W + x + ox] = p.cells[y * p.width + x];
  return g;
}

const PRESETS: Record<string, string[]> = {
  ring: ['....#....', '...#.#...', '..#...#..', '.#.....#.', '#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....'],
  diagonal: ['#.......', '.#......', '..#.....', '...#....', '....#...', '.....#..', '......#.', '.......#'],
  blobs: ['###.......###', '####.....####', '###.......###', '.............', '...#######...', '...#.....#...', '...#######...'],
  checks: ['#.#.#.', '.#.#.#', '#.#.#.', '.#.#.#'],
};

export function PaintComponents() {
  const [grid, setGrid] = useState<Grid>(() => fromPattern(PRESETS.ring));
  const [conn, setConn] = useState<Connectivity>(8);
  const [pathMode, setPathMode] = useState(false);
  const [ends, setEnds] = useState<number[]>([]);
  const painting = useRef<boolean | null>(null);

  const comps = useMemo(() => components(grid, conn), [grid, conn]);
  const other = useMemo(() => components(grid, conn === 4 ? 8 : 4).count, [grid, conn]);
  const background = useMemo(() => backgroundComponents(grid, conn), [grid, conn]);
  const path = ends.length === 2 ? pathBetween(grid, conn, ends[0], ends[1]) : null;
  const onPath = new Set(path ?? []);
  const painted = grid.cells.filter(Boolean).length;

  const cellAt = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return -1;
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * W);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * H);
    return x >= 0 && y >= 0 && x < W && y < H ? y * W + x : -1;
  };
  const apply = (k: number, value: boolean) => {
    if (k < 0) return;
    setGrid((g) => {
      if (g.cells[k] === value) return g;
      const cells = g.cells.slice();
      cells[k] = value;
      return { ...g, cells };
    });
  };
  const toggleCell = (k: number) => {
    if (pathMode) {
      if (!grid.cells[k]) return;
      setEnds((e) => (e.length >= 2 ? [k] : [...e, k]));
      return;
    }
    apply(k, !grid.cells[k]);
  };

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${W * CELL} ${H * CELL}`}
          width="100%"
          className="touch-none select-none"
          role="img"
          aria-label={`A painted region of ${painted} squares in ${comps.count} pieces under ${conn}-connectivity.`}
          onPointerDown={(e) => {
            const k = cellAt(e);
            if (k < 0 || pathMode) return;
            painting.current = !grid.cells[k];
            apply(k, painting.current);
          }}
          onPointerMove={(e) => {
            if (painting.current !== null) apply(cellAt(e), painting.current);
          }}
          onPointerUp={() => (painting.current = null)}
          onPointerLeave={() => (painting.current = null)}
        >
          {grid.cells.map((on, k) => {
            const x = k % W;
            const y = (k - x) / W;
            return (
              <rect
                key={k}
                x={x * CELL + 1}
                y={y * CELL + 1}
                width={CELL - 2}
                height={CELL - 2}
                rx={2}
                fill={on ? colourOf(comps.labels[k]) : INK.panel}
                stroke={onPath.has(k) ? INK.highlight : ends.includes(k) ? INK.highlight : 'none'}
                strokeWidth={onPath.has(k) || ends.includes(k) ? 2.5 : 0}
                role="button"
                aria-label={`Square ${x + 1}, ${y + 1}${on ? `, piece ${comps.labels[k] + 1}` : ''}`}
                onClick={pathMode ? () => toggleCell(k) : undefined}
              />
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Connectivity"
            options={[
              { value: 4, label: 'Join along edges (4)' },
              { value: 8, label: 'Also at corners (8)' },
            ]}
            value={conn}
            onValueChange={setConn}
          />
          <ToggleButton
            pressed={pathMode}
            onPressedChange={(v) => {
              setPathMode(v);
              setEnds([]);
            }}
            tone="amber"
          >
            Pick two squares for a path
          </ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.keys(PRESETS).map((name) => (
            <ActionButton
              key={name}
              onClick={() => {
                setGrid(fromPattern(PRESETS[name]));
                setEnds([]);
              }}
            >
              {name === 'ring' ? 'Diamond ring' : name === 'diagonal' ? 'Diagonal' : name === 'blobs' ? 'Blobs' : 'Checkerboard'}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setGrid(blank());
              setEnds([]);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={comps.count} label={`Pieces, joining ${conn === 4 ? 'along edges' : 'also at corners'}`} />
          <DemoStat value={other} label={`Pieces with the other rule (${conn === 4 ? 8 : 4})`} />
          <DemoStat value={background} label={`Background pieces (counted with ${conn === 4 ? 8 : 4})`} />
          <DemoStat value={ends.length < 2 ? '–' : path ? `${path.length} squares` : 'none'} label="Path between the picked squares" alarming={ends.length === 2 && !path} />
        </div>
        <DemoCallout>
          {ends.length === 2 ? (
            path ? (
              <>
                A path of {path.length} squares joins the two picks (outlined in yellow), so they lie in one piece. In a grid, being in one connected piece and being
                joined by a path are the same thing.
              </>
            ) : (
              <>No path joins the two picks: they are in different pieces. Paint a bridge, or switch to joining at corners.</>
            )
          ) : background === 2 && comps.count === 1 ? (
            <>
              One piece that encloses a hole: the background splits into an inside and an outside. Counting the region with one rule and the background with the other
              is what makes a ring of squares behave like a closed curve.{' '}
              {comps.count !== other ? `With the other rule the same squares make ${other} pieces.` : ''}
            </>
          ) : comps.count !== other ? (
            <>
              The rule matters here: {comps.count} piece{comps.count === 1 ? '' : 's'} with {conn}-connectivity, {other} with {conn === 4 ? 8 : 4}. Squares touching only
              at a corner are joined if you think of them as closed squares, which share the corner point, and separate if you think of them as open squares, which share
              nothing.
            </>
          ) : (
            <>
              {comps.count} piece{comps.count === 1 ? '' : 's'}, each in its own colour, and the background in {background} piece{background === 1 ? '' : 's'}. Drag to paint
              or erase, and watch the count change.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Pieces are found by flood fill. Try the diagonal: as closed squares it is one connected line and does not separate the background; as open squares it is eight
          separate dots. Using the same rule for both region and background gives contradictions (a diagonal ring that both does and does not enclose its inside), which
          is why digital pictures pair 8 with 4.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
