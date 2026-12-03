'use client';

/**
 * The correction this module was built around.
 *
 * The obvious mental picture of a substitution — inflate the tile by a fixed
 * factor and cut the enlarged copy into tiles of the original size — is not what
 * happens here. The supertiles are *combinatorially* equivalent to the
 * metatiles: same number of corners, same sequence of edge labels, different
 * shape. They are never similar to them, and the shape keeps changing from one
 * level to the next.
 *
 * The picture below normalises each level's corner polygon to the same size and
 * lays them on top of one another. If they were similar they would coincide.
 * They do not, and the amount by which they fail shrinks level by level as the
 * shapes converge on a limit that is not the level-0 tile.
 */

import React, { useMemo, useState } from 'react';

import {
  METATILES,
  placePoints,
  toCartesian,
  type Metatile,
} from '@/lib/aperiodic/metatiles';
import {
  GOLDEN_RATIO,
  SUPERTILE_EDGE_LABELS,
  buildGeometry,
  generationAreas,
} from '@/lib/aperiodic/substitution';
import type { Point } from '@/lib/aperiodic/hat';
import { pathD } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const LEVELS = 5;

const LEVEL_COLOURS = ['#fffbeb', '#fbbf24', '#fb7185', '#38bdf8', '#a3e635'];

/** Centre a polygon on its centroid and scale it to unit mean radius. */
function normalise(points: readonly Point[]): Point[] {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  const centred = points.map((p) => ({ x: p.x - cx, y: p.y - cy }));
  const radius =
    centred.reduce((s, p) => s + Math.hypot(p.x, p.y), 0) / Math.max(1, centred.length);
  return centred.map((p) => ({ x: p.x / radius, y: p.y / radius }));
}

export function NotSimilar() {
  const [type, setType] = useState<Metatile>('H');

  const geometry = useMemo(() => buildGeometry(LEVELS), []);
  const shapes = useMemo(
    () =>
      Array.from({ length: LEVELS + 1 }, (_, level) =>
        normalise(placePoints(geometry.corners[level][type], 0, 0, 0).map(toCartesian)),
      ),
    [geometry, type],
  );
  const areas = useMemo(() => generationAreas(LEVELS), []);

  const cornerCount = geometry.corners[0][type].length;
  // The supertile's label sequence is the tile's, read from a different
  // starting edge. Same multiset, same cyclic order, same length.
  const labelSequence = SUPERTILE_EDGE_LABELS[type].join('');

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox="-1.8 -1.8 3.6 3.6" className="w-full" style={{ maxHeight: 320 }}>
          {shapes.map((shape, level) => (
            <path
              key={level}
              d={pathD(shape)}
              fill="none"
              stroke={LEVEL_COLOURS[level % LEVEL_COLOURS.length]}
              strokeOpacity={level === 0 ? 1 : 0.85}
              strokeWidth={level === 0 ? 0.035 : 0.022}
              strokeDasharray={level === 0 ? undefined : '0.07 0.05'}
            />
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            tile
          </span>
          {METATILES.map((name) => (
            <ToggleButton
              pressed={type === name}
              onPressedChange={() => setType(name)}
              key={name}
              className="font-mono"
            >
              {name}
            </ToggleButton>
          ))}
          <div className="ml-2 flex flex-wrap gap-2">
            {shapes.map((_, level) => (
              <span key={level} className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <span
                  className="h-2 w-2 rounded-sm"
                  style={{ backgroundColor: LEVEL_COLOURS[level % LEVEL_COLOURS.length] }}
                />
                level {level}
              </span>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left uppercase tracking-wide text-muted-foreground">
                <th className="py-1 pr-3">level</th>
                <th className="py-1 pr-3">corners</th>
                <th className="py-1 pr-3">area, unit triangles</th>
                <th className="py-1 pr-3">area ÷ previous</th>
                <th className="py-1">T : H</th>
              </tr>
            </thead>
            <tbody className="font-mono text-foreground">
              {areas.map((row, level) => (
                <tr key={level} className="border-t border-gray-100 dark:border-gray-700">
                  <td className="py-1 pr-3">{level}</td>
                  <td className="py-1 pr-3">{cornerCount}</td>
                  <td className="py-1 pr-3">
                    {row[type].toLocaleString(undefined, { maximumFractionDigits: 1 })}
                  </td>
                  <td className="py-1 pr-3">
                    {level === 0 ? '—' : (row[type] / areas[level - 1][type]).toFixed(4)}
                  </td>
                  <td className="py-1">{(row.T / row.H).toFixed(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted-foreground">
          The corner count never changes — {cornerCount} at every level — and the edge labels round
          the supertile read <span className="font-mono">{labelSequence}</span>, the same cyclic
          sequence as round the tile itself. That is what &ldquo;combinatorially equivalent&rdquo;
          means. The <em>shape</em> changes: the outlines
          above do not lie on top of one another. And the area ratio starts nowhere near φ⁴ and only
          settles on {(GOLDEN_RATIO ** 4).toFixed(4)} as the levels go up. So &ldquo;inflate by φ²
          and cut it up&rdquo; is the asymptotic behaviour, not a description of any single step.
        </p>
      </div>
    </div>
  );
}
