'use client';

/**
 * What a period is, on tilings that have one.
 *
 * Three tilings, each with its translation lattice written down as two vectors.
 * Drag the shift around and the demo reports the distance from where you are to
 * the nearest genuine period — zero exactly on the lattice, positive everywhere
 * else. That distance is computed by expressing the shift in the lattice basis
 * and rounding, so it is the honest answer and not a pixel comparison.
 */

import React, { useMemo, useState } from 'react';

import type { Point } from '@/lib/aperiodic/hat';
import { pathD } from '../shared/svg';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface TilingKind {
  name: string;
  /** The two generators of the translation lattice. */
  basis: [Point, Point];
  /** Prototiles inside one fundamental domain. */
  cell: Point[][];
  note: string;
}

const SQRT3 = Math.sqrt(3);

const TILINGS: Record<string, TilingKind> = {
  square: {
    name: 'Squares',
    basis: [
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ],
    cell: [
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ],
    ],
    note: 'One tile per cell, and the lattice is the obvious one.',
  },
  triangle: {
    name: 'Triangles',
    basis: [
      { x: 1, y: 0 },
      { x: 0.5, y: SQRT3 / 2 },
    ],
    cell: [
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0.5, y: SQRT3 / 2 },
      ],
      [
        { x: 1, y: 0 },
        { x: 1.5, y: SQRT3 / 2 },
        { x: 0.5, y: SQRT3 / 2 },
      ],
    ],
    note: 'Two triangles per cell, pointing opposite ways — related by a half turn, not by a translation.',
  },
  hexagon: {
    name: 'Hexagons',
    basis: [
      { x: 1.5, y: SQRT3 / 2 },
      { x: 1.5, y: -SQRT3 / 2 },
    ],
    cell: [
      Array.from({ length: 6 }, (_, k) => ({
        x: Math.cos((Math.PI / 3) * k),
        y: Math.sin((Math.PI / 3) * k),
      })),
    ],
    note: 'One hexagon per cell; the lattice generators are at 60 degrees to each other, not 90.',
  },
};

const RANGE = 3;

function tilesOf(kind: TilingKind): Point[][] {
  const out: Point[][] = [];
  for (let i = -RANGE; i <= RANGE; i++) {
    for (let j = -RANGE; j <= RANGE; j++) {
      const dx = i * kind.basis[0].x + j * kind.basis[1].x;
      const dy = i * kind.basis[0].y + j * kind.basis[1].y;
      for (const prototile of kind.cell) {
        out.push(prototile.map((p) => ({ x: p.x + dx, y: p.y + dy })));
      }
    }
  }
  return out;
}

/** How far this shift is from the nearest translation that is a symmetry. */
function distanceToNearestPeriod(kind: TilingKind, shift: Point): number {
  const [u, v] = kind.basis;
  const determinant = u.x * v.y - v.x * u.y;
  const alpha = (shift.x * v.y - shift.y * v.x) / determinant;
  const beta = (shift.y * u.x - shift.x * u.y) / determinant;
  const i = Math.round(alpha);
  const j = Math.round(beta);
  return Math.hypot(shift.x - (i * u.x + j * v.x), shift.y - (i * u.y + j * v.y));
}

export function PeriodicTilings() {
  const [which, setWhich] = useState<keyof typeof TILINGS>('square');
  const [dx, setDx] = useState(1);
  const [dy, setDy] = useState(0);

  const kind = TILINGS[which];
  const tiles = useMemo(() => tilesOf(kind), [kind]);
  const shift = { x: dx, y: dy };
  const gap = distanceToNearestPeriod(kind, shift);
  const isPeriod = gap < 1e-9;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox="-3 -3 6 6" className="w-full" style={{ maxHeight: 360 }}>
          {tiles.map((tile, i) => (
            <path
              key={i}
              d={pathD(tile)}
              fill="rgba(245, 158, 11, 0.16)"
              stroke="#f59e0b"
              strokeWidth={0.02}
            />
          ))}
          <g transform={`translate(${shift.x} ${-shift.y})`}>
            {tiles.map((tile, i) => (
              <path
                key={i}
                d={pathD(tile)}
                fill="none"
                stroke={isPeriod ? '#a3e635' : '#38bdf8'}
                strokeWidth={0.028}
              />
            ))}
          </g>
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(TILINGS) as (keyof typeof TILINGS)[]).map((name) => (
            <ToggleButton
              pressed={which === name}
              onPressedChange={() => setWhich(name)}
              key={name}
            >
              {TILINGS[name].name}
            </ToggleButton>
          ))}
          <ActionButton
            onClick={() => {
              setDx(Math.round(kind.basis[0].x * 100) / 100);
              setDy(Math.round(kind.basis[0].y * 100) / 100);
            }}
          >
            Snap to a period
          </ActionButton>
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            shift x
            <RangeInput
              min={-2}
              max={2}
              step={0.01}
              value={dx}
              onChange={(event) => setDx(Number(event.target.value))}
              className="w-36"
            />
            <span className="w-12 font-mono text-foreground">{dx.toFixed(2)}</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            shift y
            <RangeInput
              min={-2}
              max={2}
              step={0.01}
              value={dy}
              onChange={(event) => setDy(Number(event.target.value))}
              className="w-36"
            />
            <span className="w-12 font-mono text-foreground">{dy.toFixed(2)}</span>
          </label>
        </div>

        <div
          className={`rounded-lg p-3 text-sm ${
            isPeriod
              ? 'bg-lime-50 dark:bg-lime-900/20 text-lime-800 dark:text-lime-200'
              : 'bg-muted/50 text-foreground/80'
          }`}
        >
          {isPeriod ? (
            <>
              <strong>That is a period.</strong> The outlined copy sits exactly on the original;
              every tile has landed on a tile.
            </>
          ) : (
            <>
              <strong>Not a period.</strong> The nearest translation that is one lies{' '}
              <span className="font-mono">{gap.toFixed(3)}</span> away.
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {kind.note} The translations that work form a lattice: all the integer combinations of{' '}
          <span className="font-mono">
            ({kind.basis[0].x.toFixed(2)}, {kind.basis[0].y.toFixed(2)})
          </span>{' '}
          and{' '}
          <span className="font-mono">
            ({kind.basis[1].x.toFixed(2)}, {kind.basis[1].y.toFixed(2)})
          </span>
          . A tiling with even one non-zero period is called <em>periodic</em>, and every tiling most
          people can draw from memory is.
        </p>
      </div>
    </div>
  );
}
