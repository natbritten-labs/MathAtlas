'use client';

/**
 * The four rules, drawn from the same data the tiling is built from.
 *
 * `buildGeometry(1)` returns, for each metatile type, the placements of the
 * children that make up its supertile. Those placements are not the offsets
 * printed in the paper's figures — they are re-derived from the edges the
 * children share, which is what makes them usable at every level rather than
 * only at level 0. Drawing them here is therefore a check as well as a picture:
 * if the derivation were wrong the children would not fit together.
 */

import React, { useMemo, useState } from 'react';

import {
  METATILES,
  metatilePolygon,
  placePoints,
  toCartesian,
  type Metatile,
} from '@/lib/aperiodic/metatiles';
import { buildGeometry } from '@/lib/aperiodic/substitution';
import { pathD, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const TYPE_COLOURS: Record<Metatile, string> = {
  H: '#f59e0b',
  T: '#fb7185',
  P: '#38bdf8',
  F: '#a3e635',
};

export function SubstitutionRules() {
  const [parent, setParent] = useState<Metatile>('H');
  const [showCorners, setShowCorners] = useState(true);

  const geometry = useMemo(() => buildGeometry(1), []);

  const rule = useMemo(() => {
    const children = geometry.transforms[0][parent];
    const polygons = children.map((child) => ({
      polygon: metatilePolygon(child),
      type: child.type,
      half: child.half ?? 'full',
    }));
    const corners = placePoints(geometry.corners[1][parent], 0, 0, 0).map(toCartesian);
    const counts = METATILES.map((type) => ({
      type,
      whole: children.filter((c) => c.type === type && (c.half ?? 'full') === 'full').length,
      halves: children.filter((c) => c.type === type && (c.half ?? 'full') !== 'full').length,
    }));
    return { polygons, corners, counts, total: children.length };
  }, [geometry, parent]);

  const metatile = useMemo(
    () => metatilePolygon({ type: parent, rotation: 0, a: 0, b: 0 }),
    [parent],
  );

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid gap-2 bg-[#140d02] p-2 sm:grid-cols-[1fr_2fr]">
        <div className="flex flex-col items-center justify-center">
          <svg viewBox={viewBoxFor([metatile], 0.6)} className="w-full" style={{ maxHeight: 180 }}>
            <path
              d={pathD(metatile)}
              fill={TYPE_COLOURS[parent]}
              fillOpacity={0.8}
              stroke="#fffbeb"
              strokeWidth={0.08}
            />
          </svg>
          <div className="mt-1 font-mono text-xs text-amber-200/70">the {parent} metatile</div>
        </div>
        <div className="flex flex-col items-center justify-center">
          <svg
            viewBox={viewBoxFor(rule.polygons.map((p) => p.polygon), 0.8)}
            className="w-full"
            style={{ maxHeight: 300 }}
          >
            {rule.polygons.map((child, i) => (
              <path
                key={i}
                d={pathD(child.polygon)}
                fill={TYPE_COLOURS[child.type]}
                fillOpacity={child.half === 'full' ? 0.85 : 0.35}
                stroke="rgba(20, 13, 2, 0.8)"
                strokeWidth={0.08}
              />
            ))}
            {showCorners &&
              rule.corners.map((p, i) => (
                <circle key={i} cx={p.x} cy={-p.y} r={0.28} fill="#fffbeb" />
              ))}
            {showCorners && (
              <path
                d={pathD(rule.corners)}
                fill="none"
                stroke="#fffbeb"
                strokeWidth={0.12}
                strokeDasharray="0.5 0.4"
              />
            )}
          </svg>
          <div className="mt-1 font-mono text-xs text-amber-200/70">
            the {parent}&prime; supertile, from {rule.total} pieces
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            rule for
          </span>
          {METATILES.map((type) => (
            <ToggleButton
              pressed={parent === type}
              onPressedChange={() => setParent(type)}
              key={type}
              className="font-mono"
            >
              {type}&prime;
            </ToggleButton>
          ))}
          <ToggleButton pressed={showCorners} onPressedChange={() => setShowCorners((v) => !v)}>
            Marked corners
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {rule.counts.map((entry) => (
            <div key={entry.type}>
              <div
                className="font-mono text-sm font-bold"
                style={{ color: TYPE_COLOURS[entry.type] }}
              >
                {entry.whole > 0 ? entry.whole : '—'}
                {entry.halves > 0 && (
                  <span className="text-xs font-normal"> + {entry.halves} halves</span>
                )}
              </div>
              <div className="text-[10px] text-muted-foreground">{entry.type} pieces</div>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          Solid pieces are whole tiles the supertile owns outright; the faded ones are tiles it owns
          half of, the other half belonging to a neighbouring supertile. The dashed outline through
          the white dots is the supertile&rsquo;s <em>marked corners</em>, and there are exactly as
          many of them as the {parent} metatile has vertices — which is the correspondence that lets
          a supertile stand in for a tile at the next level up.
        </p>
      </div>
    </div>
  );
}
