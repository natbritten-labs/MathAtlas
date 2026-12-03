'use client';

/**
 * De Bruijn's pentagrid: the same idea, two dimensions out of five.
 *
 * Five families of parallel lines, at 72 degrees to one another. Every crossing
 * of a line from one family with a line from another becomes a rhomb, and the
 * result is a Penrose tiling. De Bruijn showed the pentagrid tilings are exactly
 * the ones the five-dimensional cut and project produces.
 *
 * That is not taken on faith here. Every rhomb carries the integer 5-vector its
 * corner came from, and the panel reports how far those vectors stray in
 * perpendicular space. A cut-and-project set is precisely one whose perpendicular
 * images stay inside a bounded window — so that radius staying put while the
 * patch grows is the statement itself, measured.
 */

import React, { useMemo, useState } from 'react';

import {
  DEFAULT_PENTA_OFFSETS,
  PENTA_DIRECTIONS,
  pentagridTiling,
  perpendicularSpread,
  withinRadius,
} from '@/lib/aperiodic/cutandproject';
import { countRhombi, rhombRatio } from '@/lib/aperiodic/penrose';
import { pathD, svgNum } from '../shared/svg';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const RHOMB_COLOURS = { fat: '#f59e0b', thin: '#38bdf8' };

export function PentagridDemo() {
  const [lines, setLines] = useState(5);
  const [showGrid, setShowGrid] = useState(true);

  const data = useMemo(() => {
    const all = pentagridTiling(lines);
    const radius = lines * 1.1;
    const rhombi = withinRadius(all, radius);
    return {
      rhombi,
      counts: countRhombi(rhombi),
      spread: perpendicularSpread(rhombi),
      radius,
    };
  }, [lines]);

  const extent = data.radius * 1.05;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg
          viewBox={`${-extent} ${-extent} ${2 * extent} ${2 * extent}`}
          className="w-full"
          style={{ maxHeight: 420 }}
        >
          {showGrid &&
            PENTA_DIRECTIONS.map((e, family) =>
              Array.from({ length: 2 * lines + 1 }, (_, k) => {
                const r = k - lines;
                // Points z with z . e = r - offset, drawn as a long segment.
                const c = r - DEFAULT_PENTA_OFFSETS[family];
                const px = c * e.x;
                const py = c * e.y;
                const dx = -e.y * extent * 2;
                const dy = e.x * extent * 2;
                return (
                  <line
                    key={`${family}-${k}`}
                    x1={svgNum(px - dx)}
                    y1={svgNum(-(py - dy))}
                    x2={svgNum(px + dx)}
                    y2={svgNum(-(py + dy))}
                    stroke="rgba(245, 158, 11, 0.18)"
                    strokeWidth={svgNum(extent * 0.004)}
                  />
                );
              }),
            )}
          {data.rhombi.map((rhomb, i) => (
            <path
              key={i}
              d={pathD(rhomb.vertices)}
              fill={RHOMB_COLOURS[rhomb.kind]}
              fillOpacity={0.7}
              stroke="#140d02"
              strokeWidth={svgNum(extent * 0.005)}
            />
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            lines per family
            <RangeInput
              min={2}
              max={9}
              value={lines}
              onChange={(event) => setLines(Number(event.target.value))}
              className="w-28"
            />
            <span className="w-3 font-mono text-foreground">{lines}</span>
          </label>
          <ToggleButton pressed={showGrid} onPressedChange={() => setShowGrid((v) => !v)}>
            The grid itself
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={data.rhombi.length.toLocaleString()} label="rhombi drawn" />
          <Stat
            value={
              data.counts.thin > 0 ? rhombRatio(data.counts).toFixed(4) : '—'
            }
            label="fat ÷ thin"
          />
          <Stat
            value={data.spread.maxRadius.toFixed(3)}
            label="widest perpendicular image"
          />
          <Stat
            value={data.spread.sums.join(', ')}
            label="values the 5-vector coordinates sum to"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Family k is the set of lines where <span className="font-mono">z · e<sub>k</sub></span> plus an
          offset is a whole number, with the five offsets summing to zero. A crossing of family j
          with family k becomes a rhomb spanned by <span className="font-mono">e<sub>j</sub></span> and{' '}
          <span className="font-mono">e<sub>k</sub></span>, so |j − k| of 1 or 4 gives the fat rhomb and 2 or
          3 the thin one. Grow the patch and the perpendicular radius stays bounded while the tile
          count does not — which is the definition of a cut-and-project set, arrived at from a
          construction that never mentions five dimensions.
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
