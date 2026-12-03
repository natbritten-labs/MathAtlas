'use client';

/**
 * One tile is the easy half.
 *
 * Every quadrilateral tiles the plane, and the construction does not have to be
 * told anything about the shape: rotate it half a turn about the midpoint of a
 * side, and the pair tiles by translations along the two diagonals. Convexity is
 * not needed, symmetry is not needed, and the result is aggressively periodic.
 *
 * The coverage is verified rather than assumed — the tests sample points inside
 * the patch and require each to be covered exactly once.
 */

import React, { useMemo, useState } from 'react';

import {
  QUAD_PRESETS,
  halfTurnAboutAB,
  latticeDeterminant,
  quadArea,
  quadCorners,
  quadLattice,
  quadTiling,
} from '@/lib/aperiodic/monotiles';
import { pathD, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const RANGE = 3;

export function OneTileIsEasy() {
  const [which, setWhich] = useState<keyof typeof QUAD_PRESETS>('scalene');

  const preset = QUAD_PRESETS[which];
  const quad = preset.quad;

  const tiles = useMemo(() => quadTiling(quad, RANGE), [quad]);
  const base = quadCorners(quad);
  const flipped = halfTurnAboutAB(quad);
  const [u, v] = quadLattice(quad);

  const viewBox = useMemo(() => {
    const inner = tiles.filter((tile) =>
      tile.every((p) => Math.abs(p.x) < 6 && Math.abs(p.y) < 6),
    );
    return viewBoxFor(inner.length ? inner : tiles, 0.2);
  }, [tiles]);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 380 }}>
          {tiles.map((tile, i) => (
            <path
              key={i}
              d={pathD(tile)}
              fill={i % 2 === 0 ? '#f59e0b' : '#8a5a12'}
              fillOpacity={0.72}
              stroke="#140d02"
              strokeWidth={0.02}
            />
          ))}
          <path d={pathD(base)} fill="#fffbeb" fillOpacity={0.9} stroke="#fffbeb" strokeWidth={0.03} />
          <path
            d={pathD(flipped)}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={0.045}
            strokeDasharray="0.09 0.07"
          />
          <line x1={0} y1={0} x2={u.x} y2={-u.y} stroke="#a3e635" strokeWidth={0.035} />
          <line x1={0} y1={0} x2={v.x} y2={-v.y} stroke="#a3e635" strokeWidth={0.035} />
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(QUAD_PRESETS) as (keyof typeof QUAD_PRESETS)[]).map((name) => (
            <ToggleButton
              pressed={which === name}
              onPressedChange={() => setWhich(name)}
              key={name}
            >
              {QUAD_PRESETS[name].name}
            </ToggleButton>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value="1" label="distinct tile" />
          <Stat value="2" label="orientations used" />
          <Stat value={quadArea(quad).toFixed(4)} label="area of the tile" />
          <Stat
            value={(latticeDeterminant(quad) / quadArea(quad)).toFixed(6)}
            label="tiles per lattice cell"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          {preset.note} The white shape is the tile; the dashed blue outline is the same tile turned
          a half turn about the midpoint of its first side; the two green arrows are the
          translations that carry the pair over the whole plane. Those arrows are the
          quadrilateral&rsquo;s own diagonals, which is why the lattice cell has room for exactly
          two tiles — the area of any quadrilateral is half the cross product of its diagonals.
        </p>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
