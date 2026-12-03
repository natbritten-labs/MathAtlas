'use client';

/**
 * Why the accounting uses halves.
 *
 * A P or an F is cut corner to corner and the two pieces are handed to different
 * supertiles. That is not a modelling convenience — it is the paper's own
 * allocation, and getting it wrong is one of the ways this substitution silently
 * stops working. Because the cut runs corner to corner, a half is not a new
 * shape: it is the whole tile plus a note about which of its corners are kept,
 * which is exactly what `HALF_CORNERS` records.
 */

import React, { useState } from 'react';

import {
  HALF_CORNERS,
  METATILE_OUTLINES,
  halfCornerIndices,
  toCartesian,
  type Half,
  type Metatile,
} from '@/lib/aperiodic/metatiles';
import { latticeArea2 } from '@/lib/aperiodic/metatiles';
import { pathD, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const BISECTED: Metatile[] = ['P', 'F'];

const HALF_COLOURS: Record<Exclude<Half, 'full'>, string> = {
  upper: '#38bdf8',
  lower: '#f59e0b',
};

export function HalfTiles() {
  const [type, setType] = useState<Metatile>('P');

  const outline = METATILE_OUTLINES[type];
  const whole = outline.map(toCartesian);
  const upper = halfCornerIndices(type, 'upper').map((k) => toCartesian(outline[k]));
  const lower = halfCornerIndices(type, 'lower').map((k) => toCartesian(outline[k]));

  const wholeArea = latticeArea2(outline);
  const upperArea = latticeArea2(halfCornerIndices(type, 'upper').map((k) => outline[k]));
  const lowerArea = latticeArea2(halfCornerIndices(type, 'lower').map((k) => outline[k]));

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBoxFor([whole], 0.7)} className="w-full" style={{ maxHeight: 260 }}>
          <path d={pathD(lower)} fill={HALF_COLOURS.lower} fillOpacity={0.85} />
          <path d={pathD(upper)} fill={HALF_COLOURS.upper} fillOpacity={0.85} />
          <path d={pathD(whole)} fill="none" stroke="#fffbeb" strokeWidth={0.09} />
          {whole.map((p, i) => (
            <circle key={i} cx={p.x} cy={-p.y} r={0.09} fill="#fffbeb" />
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            bisected tile
          </span>
          {BISECTED.map((name) => (
            <ToggleButton
              pressed={type === name}
              onPressedChange={() => setType(name)}
              key={name}
              className="font-mono"
            >
              {name}
            </ToggleButton>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={String(outline.length)} label={`corners of the whole ${type}`} />
          <Stat
            value={String(HALF_CORNERS[type].upper.length)}
            label="corners the upper half keeps"
            colour={HALF_COLOURS.upper}
          />
          <Stat
            value={String(HALF_CORNERS[type].lower.length)}
            label="corners the lower half keeps"
            colour={HALF_COLOURS.lower}
          />
          <Stat
            value={`${upperArea} + ${lowerArea} = ${wholeArea}`}
            label="areas, in unit triangles"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          The two halves share the cut and nothing else, and their areas add to the whole tile&rsquo;s
          exactly — {upperArea} plus {lowerArea} is {wholeArea}. Each half&rsquo;s corner list is a
          subsequence of the whole tile&rsquo;s, so a supertile that owns a half still knows where
          the whole tile sits. That is what lets two neighbouring supertiles agree that they are
          talking about the same {type} rather than each drawing their own.
        </p>
      </div>
    </div>
  );
}

function Stat({ value, label, colour }: { value: string; label: string; colour?: string }) {
  return (
    <div>
      <div
        className="font-mono text-sm font-bold text-module"
        style={colour ? { color: colour } : undefined}
      >
        {value}
      </div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
