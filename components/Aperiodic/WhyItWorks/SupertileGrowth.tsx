'use client';

/**
 * Why a period vector cannot survive the hierarchy.
 *
 * Every tile lies in exactly one level-1 supertile, which lies in exactly one
 * level-2 supertile, and so on with no end. A translation that maps the tiling
 * onto itself has to map that decomposition onto itself at every level, so it
 * has to carry whole supertiles onto whole supertiles — and supertiles grow
 * without bound. A vector long enough to shift a level-20 supertile onto a
 * different one is not a fixed vector at all.
 *
 * The picture normalises each supertile to the same size on screen and scales
 * the candidate period arrow by the same factor, so the arrow is what shrinks.
 * The table alongside is exact: supertile areas are integers in unit lattice
 * triangles, obtained by applying the substitution matrix to the four measured
 * level-0 areas, and their ratio converges on φ⁴.
 */

import React, { useMemo, useState } from 'react';

import {
  buildPatch,
  loopsToPolygons,
  supertileOutline,
} from '@/lib/aperiodic/hierarchy';
import { METATILES, type Metatile } from '@/lib/aperiodic/metatiles';
import {
  GOLDEN_RATIO,
  INFLATION_EIGENVALUE,
  generationAreas,
} from '@/lib/aperiodic/substitution';
import { pathD, viewBoxFor } from '../shared/svg';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/** Tracing a level-5 outline walks 35,317 tiles; four is the last instant one. */
const MAX_DRAWN_LEVEL = 4;
const TABLE_LEVELS = 10;

export function SupertileGrowth() {
  const [seed, setSeed] = useState<Metatile>('H');
  const [level, setLevel] = useState(2);
  const [period, setPeriod] = useState(8);

  const drawing = useMemo(() => {
    const patch = buildPatch(seed, level);
    const polygons = loopsToPolygons(supertileOutline(patch, level, 0));
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const polygon of polygons) {
      for (const p of polygon) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }
    const span = Math.max(maxX - minX, maxY - minY, 1e-9);
    return { polygons, span, tiles: patch.tileCount };
  }, [seed, level]);

  const areas = useMemo(() => generationAreas(TABLE_LEVELS), []);

  // The arrow shares the drawing's units, so normalising the drawing to a fixed
  // box is what makes the arrow shrink.
  const arrowLength = (period / drawing.span) * 100;
  const viewBox = useMemo(() => viewBoxFor(drawing.polygons, drawing.span * 0.06), [drawing]);
  const scale = 100 / drawing.span;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid gap-2 bg-[#140d02] p-2 sm:grid-cols-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 300 }}>
          {drawing.polygons.map((polygon, i) => (
            <path
              key={i}
              d={pathD(polygon)}
              fill="rgba(245, 158, 11, 0.18)"
              stroke="#f59e0b"
              strokeWidth={drawing.span * 0.006}
              strokeLinejoin="round"
            />
          ))}
          <g>
            <line
              x1={0}
              y1={0}
              x2={period}
              y2={0}
              stroke="#38bdf8"
              strokeWidth={drawing.span * 0.008}
              strokeLinecap="round"
            />
            <circle cx={0} cy={0} r={drawing.span * 0.012} fill="#38bdf8" />
          </g>
        </svg>
        <div className="flex flex-col justify-center gap-2 p-3 text-xs text-amber-100">
          <div>
            <div className="font-mono text-2xl font-bold text-amber-300">
              {arrowLength < 0.05 ? '<0.05' : arrowLength.toFixed(2)}%
            </div>
            <div className="text-[10px] text-amber-200/60">
              of the supertile the candidate period spans
            </div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-amber-300">
              {drawing.tiles.toLocaleString()}
            </div>
            <div className="text-[10px] text-amber-200/60">tiles inside it</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-amber-300">
              {(drawing.span * scale).toFixed(0)} : {(period * scale).toFixed(1)}
            </div>
            <div className="text-[10px] text-amber-200/60">
              supertile to period, at the same scale
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              seed
            </span>
            {METATILES.map((type) => (
              <ToggleButton
                pressed={seed === type}
                onPressedChange={() => setSeed(type)}
                key={type}
                className="font-mono"
              >
                {type}
              </ToggleButton>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            level
            <RangeInput
              min={1}
              max={MAX_DRAWN_LEVEL}
              value={level}
              onChange={(event) => setLevel(Number(event.target.value))}
              className="w-24"
            />
            <span className="w-3 font-mono text-foreground">{level}</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            candidate period
            <RangeInput
              min={2}
              max={40}
              value={period}
              onChange={(event) => setPeriod(Number(event.target.value))}
              className="w-24"
            />
            <span className="w-6 font-mono text-foreground">{period}</span>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left uppercase tracking-wide text-muted-foreground">
                <th className="py-1 pr-3">level</th>
                <th className="py-1 pr-3">area of a {seed} supertile</th>
                <th className="py-1 pr-3">× previous</th>
                <th className="py-1">linear size, relative to level 0</th>
              </tr>
            </thead>
            <tbody className="font-mono text-foreground">
              {areas.map((row, i) => (
                <tr key={i} className="border-t border-gray-100 dark:border-gray-700">
                  <td className="py-1 pr-3">{i}</td>
                  <td className="py-1 pr-3">
                    {row[seed].toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </td>
                  <td className="py-1 pr-3">
                    {i === 0 ? '—' : (row[seed] / areas[i - 1][seed]).toFixed(6)}
                  </td>
                  <td className="py-1">{Math.sqrt(row[seed] / areas[0][seed]).toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted-foreground">
          The area column is exact: level-0 areas of {areas[0].H}, {areas[0].T}, {areas[0].P} and{' '}
          {areas[0].F} unit lattice triangles, multiplied by the substitution matrix. The ratio
          settles on φ⁴ = {INFLATION_EIGENVALUE.toFixed(6)}, so lengths grow by φ² ={' '}
          {(GOLDEN_RATIO ** 2).toFixed(6)} and the supertiles run away from any fixed vector you
          care to name. Levels above {MAX_DRAWN_LEVEL} are not drawn — tracing a level-5 outline
          means walking 35,317 tiles — but the arithmetic continues without them.
        </p>
      </div>
    </div>
  );
}
