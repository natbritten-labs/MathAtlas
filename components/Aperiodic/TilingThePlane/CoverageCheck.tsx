'use client';

/**
 * No gaps and no overlaps, checked rather than eyeballed.
 *
 * Two independent numbers have to agree. Add up the areas of the tiles, one at a
 * time. Separately, trace the boundary of the whole patch by cancelling every
 * lattice segment that two tiles walk in opposite directions, and take the area
 * that boundary encloses. Overlapping tiles would make the first number the
 * larger; a gap would too. They come out equal, as exact integers — every
 * metatile edge runs along a lattice direction, so every area here is a shoelace
 * sum over integer coordinates with nothing to round.
 *
 * The count of boundary loops is the third number: one loop means the patch is a
 * single piece with no hole in it.
 */

import React, { useMemo, useState } from 'react';

import {
  buildPatch,
  loopsToPolygons,
  signedLoopArea,
  supertileOutline,
  tileRunArea,
} from '@/lib/aperiodic/hierarchy';
import { UNIT_TRIANGLE_AREA, metatilePolygon, type Metatile } from '@/lib/aperiodic/metatiles';
import { METATILES } from '@/lib/aperiodic/metatiles';
import { TYPE_BY_INDEX } from '@/lib/aperiodic/hierarchy';
import { pathD, viewBoxFor } from '../shared/svg';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const MAX_GENERATION = 3;

const TYPE_COLOURS: Record<Metatile, string> = {
  H: '#f59e0b',
  T: '#fb7185',
  P: '#38bdf8',
  F: '#a3e635',
};

export function CoverageCheck() {
  const [generation, setGeneration] = useState(2);
  const [seed, setSeed] = useState<Metatile>('H');

  const result = useMemo(() => {
    const patch = buildPatch(seed, generation);
    const data = patch.levels[0];
    const tiles = Array.from({ length: data.count }, (_, i) => ({
      polygon: metatilePolygon({
        type: TYPE_BY_INDEX[data.type[i]],
        rotation: data.rotation[i] as 0 | 1 | 2 | 3 | 4 | 5,
        a: data.a[i],
        b: data.b[i],
      }),
      type: TYPE_BY_INDEX[data.type[i]],
    }));
    const loops = supertileOutline(patch, generation, 0);
    return {
      tiles,
      count: data.count,
      areaFromTiles: tileRunArea(patch, 0, data.count),
      areaFromBoundary: signedLoopArea(loops),
      loops: loops.length,
      boundary: loopsToPolygons(loops),
    };
  }, [seed, generation]);

  const agree = result.areaFromTiles === result.areaFromBoundary;
  const viewBox = useMemo(() => viewBoxFor(result.boundary, 1), [result.boundary]);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 380 }}>
          {result.tiles.map((tile, i) => (
            <path
              key={i}
              d={pathD(tile.polygon)}
              fill={TYPE_COLOURS[tile.type]}
              fillOpacity={0.75}
              stroke="rgba(20, 13, 2, 0.8)"
              strokeWidth={0.06}
            />
          ))}
          {result.boundary.map((polygon, i) => (
            <path
              key={i}
              d={pathD(polygon)}
              fill="none"
              stroke="#fffbeb"
              strokeWidth={0.16}
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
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
            size
            <RangeInput
              min={0}
              max={MAX_GENERATION}
              value={generation}
              onChange={(event) => setGeneration(Number(event.target.value))}
              className="w-24"
            />
            <span className="w-3 font-mono text-foreground">{generation}</span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={result.count.toLocaleString()} label="tiles" />
          <Stat
            value={result.areaFromTiles.toLocaleString()}
            label="area by adding up tiles"
          />
          <Stat
            value={result.areaFromBoundary.toLocaleString()}
            label="area inside the traced boundary"
          />
          <Stat value={String(result.loops)} label="boundary loops" />
        </div>

        <div
          className={`rounded-lg p-3 text-sm ${
            agree && result.loops === 1
              ? 'bg-lime-50 dark:bg-lime-900/20 text-lime-800 dark:text-lime-200'
              : 'bg-rose-50 dark:bg-rose-900/20 text-rose-800 dark:text-rose-200'
          }`}
        >
          {agree && result.loops === 1 ? (
            <>
              <strong>A tiling.</strong> The two areas agree exactly, so nothing is covered twice
              and nothing is left uncovered, and the single loop means no hole. In Cartesian units
              that area is {(result.areaFromTiles * UNIT_TRIANGLE_AREA).toFixed(3)}.
            </>
          ) : (
            <>
              <strong>Not a tiling.</strong> The two areas differ by{' '}
              {Math.abs(result.areaFromTiles - result.areaFromBoundary)} unit triangles.
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Areas are counted in unit lattice triangles, which is what makes the comparison exact: a
          tiling is defined by covering everything and overlapping nothing, and both halves of that
          definition are integer arithmetic here rather than a judgement about pixels.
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
