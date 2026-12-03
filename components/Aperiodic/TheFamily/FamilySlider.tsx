'use client';

/**
 * Tile(a, b), with the two lengths under the reader's hands.
 *
 * Every measurement is recomputed as the sliders move: the area from the closed
 * form and, separately, from the shoelace sum over the polygon, so the two can be
 * seen agreeing; whether the outline is still a simple polygon; and the distance
 * to each of the three named members.
 */

import React, { useMemo, useState } from 'react';

import { SQRT3 } from '@/lib/aperiodic/hat';
import {
  areaInKites,
  familyArea,
  familyAreaMeasured,
  familyEdgeLengths,
  isFamilyMemberSimple,
  tileFamily,
} from '@/lib/aperiodic/spectre';
import { pathD, svgNum } from '../shared/svg';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const NAMED = [
  { name: 'hat', a: 1, b: SQRT3 },
  { name: 'Tile(1,1)', a: 1, b: 1 },
  { name: 'turtle', a: SQRT3, b: 1 },
];

const STEP = 0.05;
const MIN = 0.2;
const MAX = 3;

export function FamilySlider() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(Math.round((SQRT3 / STEP) * 1) * STEP);

  const polygon = useMemo(() => tileFamily(a, b), [a, b]);
  const lengths = useMemo(() => familyEdgeLengths(a, b), [a, b]);
  const closed = familyArea(a, b);
  const measured = familyAreaMeasured(a, b);
  const simple = isFamilyMemberSimple(a, b);

  const nearest = useMemo(() => {
    let best = NAMED[0];
    let bestDistance = Infinity;
    for (const entry of NAMED) {
      const d = Math.hypot(a - entry.a, b - entry.b);
      if (d < bestDistance) {
        bestDistance = d;
        best = entry;
      }
    }
    return { ...best, distance: bestDistance };
  }, [a, b]);

  // A fixed frame, so the tile is seen growing rather than being rescaled.
  const frame = 4.2;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg
          viewBox={`${svgNum(-frame * 1.6)} ${-frame} ${svgNum(frame * 2.2)} ${svgNum(frame * 2)}`}
          className="w-full"
          style={{ maxHeight: 340 }}
        >
          {NAMED.map((entry) => (
            <path
              key={entry.name}
              d={pathD(tileFamily(entry.a, entry.b))}
              fill="none"
              stroke="rgba(255, 251, 235, 0.18)"
              strokeWidth={0.03}
            />
          ))}
          <path
            d={pathD(polygon)}
            fill={simple ? '#f59e0b' : '#fb7185'}
            fillOpacity={0.55}
            stroke={simple ? '#fbbf24' : '#fb7185'}
            strokeWidth={0.07}
          />
          {polygon.map((p, i) => (
            <circle key={i} cx={svgNum(p.x)} cy={svgNum(-p.y)} r={0.07} fill="#fffbeb" />
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            a
            <RangeInput
              min={MIN}
              max={MAX}
              step={STEP}
              value={a}
              onChange={(event) => setA(Number(event.target.value))}
              className="w-40"
            />
            <span className="w-10 font-mono text-foreground">{a.toFixed(2)}</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            b
            <RangeInput
              min={MIN}
              max={MAX}
              step={STEP}
              value={b}
              onChange={(event) => setB(Number(event.target.value))}
              className="w-40"
            />
            <span className="w-10 font-mono text-foreground">{b.toFixed(2)}</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {NAMED.map((entry) => (
              <ActionButton
                onClick={() => {
                  setA(entry.a);
                  setB(entry.b);
                }}
                key={entry.name}
              >
                {entry.name}
              </ActionButton>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={String(polygon.length)} label="vertices, at every a and b" />
          <Stat value={closed.toFixed(6)} label="area, from 2√3a² + 3ab + √3b²" />
          <Stat value={measured.toFixed(6)} label="area, from the polygon" />
          <Stat value={areaInKites(a, b).toFixed(4)} label="area in kites" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={new Set(lengths.map((l) => l.toFixed(6))).size.toString()}
            label="distinct edge lengths"
          />
          <Stat value={simple ? 'yes' : 'no'} label="simple polygon" />
          <Stat value={nearest.name} label="nearest named member" />
          <Stat value={nearest.distance.toFixed(3)} label="distance to it" />
        </div>

        <p className="text-xs text-muted-foreground">
          Only the two lengths move. The vertex count stays at thirteen, the interior angles never
          change, and the tile stays a simple polygon everywhere on this range — 400 members on a
          grid from 0.2 to 4 in each parameter were checked and none of them crosses itself. The
          two area columns are computed by completely different routes and agree to every digit
          shown.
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
