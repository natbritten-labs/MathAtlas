'use client';

/**
 * The grid the hat is cut from.
 *
 * Hexagons, then the three cuts through opposite edge midpoints that turn each
 * hexagon into six kites, then the eight kites that are the hat. Nothing here is
 * drawn from a stored picture: the hexagons come from `hexCentres`, the kites
 * from `kiteCorners`, and the hat's eight from `hatKites()`, which finds them by
 * asking which kites `hatOutline()` contains.
 */

import React, { useMemo, useState } from 'react';

import {
  hatKites,
  hexCentres,
  kiteCorners,
  kiteKey,
  kitePolygon,
  kiteToCartesian,
  outlineToPolygons,
  polykiteOutline,
  type KPoint,
  type Kite,
} from '@/lib/aperiodic/kitegrid';
import { pathD, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const RADIUS = 2;

type Layer = 'hexagons' | 'kites' | 'hat';

const LAYER_LABELS: Record<Layer, string> = {
  hexagons: 'Hexagons',
  kites: 'Cut into kites',
  hat: 'Eight of them',
};

/**
 * The hexagon's own outline: the six hexagon vertices, skipping the edge
 * midpoints. Corner 2 of kite `k` is the vertex that kite points at.
 */
function hexagonPolygon(centre: KPoint) {
  return Array.from({ length: 6 }, (_, k) => kiteToCartesian(kiteCorners({ centre, index: k })[2]));
}

export function KiteGridDemo() {
  const [layer, setLayer] = useState<Layer>('hexagons');
  const [hovered, setHovered] = useState<string | null>(null);

  const centres = useMemo(() => hexCentres(RADIUS), []);
  const kites = useMemo(
    () => centres.flatMap((centre) => Array.from({ length: 6 }, (_, index) => ({ centre, index }))),
    [centres],
  );
  const hexagons = useMemo(() => centres.map(hexagonPolygon), [centres]);
  const hat = useMemo(() => new Set(hatKites().map(kiteKey)), []);
  const hatOutlinePath = useMemo(
    () => outlineToPolygons(polykiteOutline(hatKites())).map(pathD),
    [],
  );
  const viewBox = useMemo(() => viewBoxFor(hexagons, 0.6), [hexagons]);

  const showKites = layer !== 'hexagons';
  const showHat = layer === 'hat';

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 420 }}>
          {kites.map((kite: Kite) => {
            const key = kiteKey(kite);
            const inHat = hat.has(key);
            const fill = showHat && inHat ? '#f59e0b' : hovered === key && showKites ? '#7c5a1a' : '#241703';
            return (
              <path
                key={key}
                d={pathD(kitePolygon(kite))}
                fill={fill}
                stroke={showKites ? 'rgba(245, 158, 11, 0.35)' : 'none'}
                strokeWidth={0.035}
                onMouseEnter={() => setHovered(key)}
                onMouseLeave={() => setHovered((h) => (h === key ? null : h))}
                style={{ cursor: showKites ? 'pointer' : 'default' }}
              />
            );
          })}
          {hexagons.map((polygon, i) => (
            <path
              key={i}
              d={pathD(polygon)}
              fill="none"
              stroke="rgba(255, 251, 235, 0.55)"
              strokeWidth={0.07}
              pointerEvents="none"
            />
          ))}
          {showHat &&
            hatOutlinePath.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke="#fffbeb"
                strokeWidth={0.11}
                strokeLinejoin="round"
                pointerEvents="none"
              />
            ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(LAYER_LABELS) as Layer[]).map((name) => (
            <ToggleButton
              pressed={layer === name}
              onPressedChange={() => setLayer(name)}
              key={name}
            >
              {LAYER_LABELS[name]}
            </ToggleButton>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <Stat value={String(centres.length)} label="hexagons drawn" />
          <Stat value={String(kites.length)} label="kites, six per hexagon" />
          <Stat value="60-90-120-90" label="the kite's angles" />
          <Stat value="8" label="kites in the hat" />
        </div>
        <p className="text-xs text-muted-foreground">
          {layer === 'hexagons' &&
            'A hexagonal tiling. Every hexagon here has edge length 2, so the distance from its centre to an edge midpoint is the square root of 3.'}
          {layer === 'kites' &&
            'Three lines through opposite edge midpoints cut each hexagon into six kites. This is the Laves tiling [3.4.6.4]. Hover a kite to pick it out.'}
          {layer === 'hat' &&
            'Eight of those kites, and this particular eight is the hat. The kites are not chosen here — they are the ones whose centres fall inside the outline in lib/aperiodic/hat.ts.'}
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
