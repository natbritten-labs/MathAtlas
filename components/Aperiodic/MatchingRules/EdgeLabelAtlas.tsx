'use client';

/**
 * The five edge classes the hat paper draws on the four metatiles.
 *
 * A, B, X, F and L, one colour each. The labels are not decoration: the
 * sequence round a tile is what identifies which corner of a supertile plays the
 * part of which vertex of the tile it stands for, and the derivation of that
 * correspondence in `substitution.ts` reads these sequences rather than guessing
 * at them.
 */

import React, { useState } from 'react';

import {
  METATILES,
  METATILE_EDGE_LABELS,
  METATILE_OUTLINES,
  toCartesian,
  type EdgeLabel,
  type Metatile,
} from '@/lib/aperiodic/metatiles';
import { pathD, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const LABEL_COLOURS: Record<EdgeLabel, string> = {
  A: '#ef4444',
  B: '#3b82f6',
  X: '#22c55e',
  F: '#ec4899',
  L: '#cbd5e1',
};

const LABEL_NOTES: Record<EdgeLabel, string> = {
  A: 'the edge that carries the opposite sign on H, the only cluster holding a reflected hat',
  B: 'the other signed class',
  X: 'much the commonest class, and the one most interior edges belong to',
  F: 'appears only on F, which is what distinguishes it from P',
  L: 'the long class, on the two clusters that get bisected',
};

export function EdgeLabelAtlas() {
  const [type, setType] = useState<Metatile>('H');
  const [highlight, setHighlight] = useState<EdgeLabel | null>(null);

  const outline = METATILE_OUTLINES[type];
  const points = outline.map(toCartesian);
  const labels = METATILE_EDGE_LABELS[type];

  const counts = (Object.keys(LABEL_COLOURS) as EdgeLabel[]).map((label) => ({
    label,
    count: labels.filter((l) => l === label).length,
  }));

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBoxFor([points], 0.8)} className="w-full" style={{ maxHeight: 320 }}>
          <path d={pathD(points)} fill="rgba(245, 158, 11, 0.14)" />
          {points.map((p, i) => {
            const q = points[(i + 1) % points.length];
            const label = labels[i];
            const dim = highlight !== null && highlight !== label;
            return (
              <g key={i}>
                <line
                  x1={p.x}
                  y1={-p.y}
                  x2={q.x}
                  y2={-q.y}
                  stroke={LABEL_COLOURS[label]}
                  strokeOpacity={dim ? 0.2 : 1}
                  strokeWidth={dim ? 0.1 : 0.19}
                  strokeLinecap="round"
                />
                <text
                  x={(p.x + q.x) / 2}
                  y={-(p.y + q.y) / 2}
                  fontSize={0.42}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#fffbeb"
                  fillOpacity={dim ? 0.25 : 1}
                  stroke="#140d02"
                  strokeWidth={0.12}
                  paintOrder="stroke"
                >
                  {label}
                </text>
              </g>
            );
          })}
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={-p.y} r={0.1} fill="#fffbeb" />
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
        </div>

        <div className="flex flex-wrap gap-2">
          {counts.map(({ label, count }) => (
            <button
              key={label}
              type="button"
              onMouseEnter={() => setHighlight(label)}
              onMouseLeave={() => setHighlight(null)}
              onClick={() => setHighlight((h) => (h === label ? null : label))}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-opacity ${
                count === 0 ? 'opacity-35' : ''
              } ${highlight === label ? 'bg-secondary' : ''}`}
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: LABEL_COLOURS[label] }}
              />
              <span className="font-mono text-foreground">{label}</span>
              <span className="text-muted-foreground">×{count}</span>
            </button>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          The {type} tile reads{' '}
          <span className="font-mono text-foreground">{labels.join(' ')}</span>{' '}
          round its {outline.length} edges.{' '}
          {highlight
            ? `${highlight} is ${LABEL_NOTES[highlight]}.`
            : 'Hover a class to pick it out.'}{' '}
          Some outlines have vertices in the middle of what looks like one straight side, because the
          paper splits a geometric side into several labelled edges and the split is where the rule
          lives.
        </p>
      </div>
    </div>
  );
}
