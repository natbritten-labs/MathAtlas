'use client';

/**
 * Look for a period in a patch that has none.
 *
 * A translation is a symmetry when every tile lands on a tile of the same type
 * in the same orientation. On the integer lattice this is a set membership test
 * with no tolerance: shift each tile's anchor, and ask whether that exact type,
 * rotation and position is present.
 *
 * A finite patch cannot prove aperiodicity, and this demo does not pretend to.
 * What it shows is the shape of the difficulty: the best translation matches a
 * great many tiles, and the fraction it matches goes *up* with the size of the
 * patch, because every finite arrangement in this tiling recurs. It never
 * reaches all of them. Settling that properly is what the hierarchy is for.
 */

import React, { useCallback, useMemo, useState } from 'react';

import { TYPE_BY_INDEX, buildPatch } from '@/lib/aperiodic/hierarchy';
import { METATILES, metatilePolygon, type Metatile } from '@/lib/aperiodic/metatiles';
import { pathD, viewBoxFor } from '../shared/svg';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const GENERATION = 2;
const SEARCH_RADIUS = 24;

interface Tile {
  type: number;
  rotation: number;
  a: number;
  b: number;
  polygon: ReturnType<typeof metatilePolygon>;
}

function anchorKey(type: number, rotation: number, a: number, b: number): number {
  return ((a + 4096) * 8192 + (b + 4096)) * 24 + type * 6 + rotation;
}

export function PeriodHunt() {
  const [seed, setSeed] = useState<Metatile>('H');
  const [shift, setShift] = useState<[number, number]>([3, 0]);

  const { tiles, present } = useMemo(() => {
    const patch = buildPatch(seed, GENERATION);
    const data = patch.levels[0];
    const list: Tile[] = [];
    const set = new Set<number>();
    for (let i = 0; i < data.count; i++) {
      list.push({
        type: data.type[i],
        rotation: data.rotation[i],
        a: data.a[i],
        b: data.b[i],
        polygon: metatilePolygon({
          type: TYPE_BY_INDEX[data.type[i]],
          rotation: data.rotation[i] as 0 | 1 | 2 | 3 | 4 | 5,
          a: data.a[i],
          b: data.b[i],
        }),
      });
      set.add(anchorKey(data.type[i], data.rotation[i], data.a[i], data.b[i]));
    }
    return { tiles: list, present: set };
  }, [seed]);

  const matched = useMemo(() => {
    const [da, db] = shift;
    return tiles.map((tile) =>
      present.has(anchorKey(tile.type, tile.rotation, tile.a + da, tile.b + db)),
    );
  }, [tiles, present, shift]);

  const hits = matched.filter(Boolean).length;

  const findBest = useCallback(() => {
    let best = -1;
    let bestShift: [number, number] = [0, 0];
    for (let da = -SEARCH_RADIUS; da <= SEARCH_RADIUS; da++) {
      for (let db = -SEARCH_RADIUS; db <= SEARCH_RADIUS; db++) {
        if (da === 0 && db === 0) continue;
        let count = 0;
        for (const tile of tiles) {
          if (present.has(anchorKey(tile.type, tile.rotation, tile.a + da, tile.b + db))) count++;
        }
        if (count > best) {
          best = count;
          bestShift = [da, db];
        }
      }
    }
    setShift(bestShift);
  }, [tiles, present]);

  const viewBox = useMemo(
    () => viewBoxFor(tiles.map((t) => t.polygon), 1),
    [tiles],
  );

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 380 }}>
          {tiles.map((tile, i) => (
            <path
              key={i}
              d={pathD(tile.polygon)}
              fill={matched[i] ? '#a3e635' : '#7f1d1d'}
              fillOpacity={matched[i] ? 0.75 : 0.9}
              stroke="rgba(20, 13, 2, 0.8)"
              strokeWidth={0.06}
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
            shift a
            <RangeInput
              min={-SEARCH_RADIUS}
              max={SEARCH_RADIUS}
              value={shift[0]}
              onChange={(event) => setShift([Number(event.target.value), shift[1]])}
              className="w-28"
            />
            <span className="w-7 font-mono text-foreground">{shift[0]}</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            shift b
            <RangeInput
              min={-SEARCH_RADIUS}
              max={SEARCH_RADIUS}
              value={shift[1]}
              onChange={(event) => setShift([shift[0], Number(event.target.value)])}
              className="w-28"
            />
            <span className="w-7 font-mono text-foreground">{shift[1]}</span>
          </label>
          <ActionButton onClick={findBest}>
            Find the best one
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={tiles.length.toLocaleString()} label="tiles in the patch" />
          <Stat value={hits.toLocaleString()} label="landing on a tile" />
          <Stat value={(tiles.length - hits).toLocaleString()} label="landing on nothing" />
          <Stat
            value={`${((hits / tiles.length) * 100).toFixed(1)}%`}
            label="of the patch matched"
          />
        </div>

        <div className="rounded-lg bg-muted/50 p-3 text-sm text-foreground/80">
          {hits === tiles.length ? (
            <>
              <strong>Every tile matched.</strong> Only the zero shift does that here.
            </>
          ) : (
            <>
              <strong>{tiles.length - hits} tiles have nowhere to go.</strong> Green tiles land on a
              tile of the same type and orientation; red ones land on a different tile, or off the
              patch entirely.
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Search over all {(2 * SEARCH_RADIUS + 1) ** 2 - 1} non-zero lattice shifts within{' '}
          {SEARCH_RADIUS} steps and the best still leaves tiles stranded. It is worth being careful
          about what that does and does not show: a finite patch always has a boundary, so some
          failures are boundary effects, and enlarging the patch raises the best score rather than
          lowering it. The tiling really is full of repetition. What it has no room for is a single
          shift that works everywhere at once.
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
