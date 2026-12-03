'use client';

/**
 * Matching rules at their simplest: squares with coloured sides.
 *
 * The three sets here are small enough that their behaviour can be settled by
 * exhaustive search rather than asserted, and the tests do settle it: one set
 * has exactly two tilings of any box, one has two to the power of the height,
 * and one cannot fill a three by three box at all.
 *
 * None of them is aperiodic. A genuinely aperiodic Wang set has at least eleven
 * tiles and its aperiodicity is a theorem, not something a search on a page can
 * show — but the mechanism is the one on display: colours on the sides turn
 * "can these shapes tile" into a constraint problem, and constraint problems can
 * have answers that no amount of local tidiness will reach.
 */

import React, { useMemo, useState } from 'react';

import {
  WANG_SETS,
  countWangFillings,
  fillWangBox,
  type WangTile,
} from '@/lib/aperiodic/matching';
import { ToggleButton } from '@/components/shared/DemoControls';

const COLOURS = ['#f59e0b', '#38bdf8', '#a3e635', '#fb7185'];
const SIZE = 5;

function TileSquare({ tile, size = 44 }: { tile: WangTile; size?: number }) {
  const h = size / 2;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="shrink-0">
      <polygon points="0,0 100,0 50,50" fill={COLOURS[tile.north % COLOURS.length]} />
      <polygon points="100,0 100,100 50,50" fill={COLOURS[tile.east % COLOURS.length]} />
      <polygon points="100,100 0,100 50,50" fill={COLOURS[tile.south % COLOURS.length]} />
      <polygon points="0,100 0,0 50,50" fill={COLOURS[tile.west % COLOURS.length]} />
      <rect x="0" y="0" width="100" height="100" fill="none" stroke="#140d02" strokeWidth="6" />
      <title>{`N${tile.north} E${tile.east} S${tile.south} W${tile.west} (${h})`}</title>
    </svg>
  );
}

export function WangTileDemo() {
  const [which, setWhich] = useState<keyof typeof WANG_SETS>('stripes');

  const set = WANG_SETS[which];
  const result = useMemo(() => fillWangBox(set.tiles, SIZE, SIZE), [set]);
  const fillings = useMemo(
    () => countWangFillings(set.tiles, SIZE, SIZE, 100000),
    [set],
  );

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-start gap-6 bg-[#140d02] p-4">
        <div>
          <div className="mb-2 text-[10px] uppercase tracking-wide text-amber-200/60">
            the tiles
          </div>
          <div className="flex flex-wrap gap-2">
            {set.tiles.map((tile, i) => (
              <TileSquare key={i} tile={tile} />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-[10px] uppercase tracking-wide text-amber-200/60">
            filling a {SIZE} by {SIZE} box
          </div>
          <div
            className="grid gap-0"
            style={{ gridTemplateColumns: `repeat(${SIZE}, 34px)` }}
          >
            {result.grid.map((index, cell) => (
              <div key={cell} className="h-[34px] w-[34px]">
                {index >= 0 ? (
                  <TileSquare tile={set.tiles[index]} size={34} />
                ) : (
                  <div className="h-full w-full border-2 border-dashed border-rose-500/60" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(WANG_SETS) as (keyof typeof WANG_SETS)[]).map((name) => (
            <ToggleButton
              pressed={which === name}
              onPressedChange={() => setWhich(name)}
              key={name}
            >
              {WANG_SETS[name].name}
            </ToggleButton>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={String(set.tiles.length)} label="tiles in the set" />
          <Stat value={result.complete ? 'yes' : 'no'} label={`fills a ${SIZE} by ${SIZE} box`} />
          <Stat value={String(result.backtracks)} label="times the search backtracked" />
          <Stat
            value={fillings >= 100000 ? '100,000+' : fillings.toLocaleString()}
            label="distinct fillings of the box"
          />
        </div>

        <p className="text-xs text-muted-foreground">{set.note}</p>

        <p className="text-xs text-muted-foreground">
          Wang tiles may not be rotated or reflected — that restriction is the whole point, since it
          is what lets the side colours encode a rule. Hao Wang asked in 1961 whether a set that
          tiles the plane must also tile it periodically. Robert Berger answered no in 1964, with a
          set of 20,426 tiles; Emmanuel Jeandel and Michaël Rao brought the record to 11 in 2015 and
          proved that 10 is impossible.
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
