'use client';

/**
 * Cut your own shape out of the kite grid.
 *
 * Click kites and the demo says what you have made: how many kites, whether it
 * is one piece, whether it encloses a hole, how many sides its boundary has, and
 * whether it is the hat — the last one decided by `matchesHat`, which compares
 * exact integer edge lengths and directions rather than pixels.
 *
 * The point of the demo is the difficulty. There are 871 eight-kite shapes, and
 * one of them tiles the plane and never repeats.
 */

import React, { useCallback, useMemo, useState } from 'react';

import {
  HEX_VERTICES,
  POLYKITE_CENSUS,
  describePolykite,
  hatKites,
  hexCentres,
  kiteFromKey,
  kiteKey,
  kitePolygon,
  kiteToCartesian,
  matchesHat,
  outlineToPolygons,
  type KPoint,
  type Kite,
} from '@/lib/aperiodic/kitegrid';
import { pathD, viewBoxFor } from '../shared/svg';
import { ActionButton } from '@/components/shared/DemoControls';

const RADIUS = 2;

/** Eight kites in a ring around one hexagon vertex — a plausible wrong guess. */
const NEAR_MISS: readonly string[] = [
  '0,0,0',
  '0,0,1',
  '0,0,2',
  '0,0,3',
  '0,0,4',
  '0,0,5',
  '6,2,2',
  '6,2,3',
];

export function PolykiteBuilder() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(hatKites().map(kiteKey)),
  );

  const centres = useMemo(() => hexCentres(RADIUS), []);
  const kites = useMemo(
    () => centres.flatMap((centre) => Array.from({ length: 6 }, (_, index) => ({ centre, index }))),
    [centres],
  );
  // Only needed to size the viewBox, so the hexagon vertices are enough.
  const hexagons = useMemo(
    () =>
      centres.map((centre: KPoint) =>
        HEX_VERTICES.map((v) => kiteToCartesian([centre[0] + v[0], centre[1] + v[1]])),
      ),
    [centres],
  );
  const viewBox = useMemo(() => viewBoxFor(hexagons, 0.6), [hexagons]);

  const chosen = useMemo<Kite[]>(
    () => Array.from(selected).map(kiteFromKey),
    [selected],
  );
  const shape = useMemo(() => describePolykite(chosen), [chosen]);
  const verdict = useMemo(() => matchesHat(chosen), [chosen]);
  const outlines = useMemo(() => outlineToPolygons(shape.loops).map(pathD), [shape.loops]);

  const toggle = useCallback((key: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const eightKiteShapes = POLYKITE_CENSUS[7];

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 420 }}>
          {kites.map((kite) => {
            const key = kiteKey(kite);
            const on = selected.has(key);
            return (
              <path
                key={key}
                d={pathD(kitePolygon(kite))}
                fill={on ? '#f59e0b' : '#241703'}
                stroke="rgba(245, 158, 11, 0.3)"
                strokeWidth={0.035}
                onClick={() => toggle(key)}
                style={{ cursor: 'pointer' }}
              />
            );
          })}
          {outlines.map((d, i) => (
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
          <ActionButton onClick={() => setSelected(new Set(hatKites().map(kiteKey)))}>
            Show me the hat
          </ActionButton>
          <ActionButton onClick={() => setSelected(new Set(NEAR_MISS))}>
            A shape that is not
          </ActionButton>
          <ActionButton onClick={() => setSelected(new Set())}>
            Clear
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={String(shape.kites)} label="kites chosen" />
          <Stat value={shape.kites > 0 ? String(shape.area) : '—'} label="area, in kites" />
          <Stat
            value={shape.kites === 0 ? '—' : shape.outline ? String(shape.sides) : 'n/a'}
            label="sides of the boundary"
          />
          <Stat
            value={
              shape.kites === 0
                ? '—'
                : !shape.connected
                  ? 'in pieces'
                  : shape.holes > 0
                    ? `${shape.holes} hole${shape.holes > 1 ? 's' : ''}`
                    : 'one piece'
            }
            label="shape"
          />
        </div>

        <div
          className={`rounded-lg p-3 text-sm ${
            verdict.isHat
              ? 'bg-primary/10 text-amber-800 dark:text-amber-200'
              : 'bg-muted/50 text-foreground/80'
          }`}
        >
          {verdict.isHat ? (
            <>
              <strong>That is the hat</strong>
              {verdict.reflected
                ? ' — the mirror-image copy, which a hat tiling also needs.'
                : '. Eight kites, thirteen sides, and the only one of these shapes that tiles the plane without ever repeating.'}
            </>
          ) : shape.kites === 0 ? (
            'Click kites to build a shape.'
          ) : !shape.outline ? (
            'Not a tile yet: a shape has to be one piece with no holes before it can be anything else.'
          ) : shape.kites !== 8 ? (
            `A ${shape.sides}-sided shape of ${shape.kites} kites. The hat has eight.`
          ) : (
            `Eight kites and ${shape.sides} sides, but not the hat. There are ${eightKiteShapes.toLocaleString()} shapes of eight kites; this is one of the other ${(eightKiteShapes - 1).toLocaleString()}.`
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Counted up to rotation, reflection and position, there are{' '}
          {POLYKITE_CENSUS.map((n, i) => `${n} of ${i + 1}`).join(', ')} kites. David Smith found the
          hat among the {eightKiteShapes.toLocaleString()}, by hand, in November 2022.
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
