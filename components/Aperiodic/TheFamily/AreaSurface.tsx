'use client';

/**
 * The area over the whole family, and the closed form that predicts it.
 *
 * Every vertex of Tile(a, b) is linear in a and b, so the shoelace sum is a
 * quadratic form: 2√3·a² + 3ab + √3·b². The three coefficients were read off by
 * evaluating at (1,0), (0,1) and (1,1). This panel plots the form as a heatmap
 * and, at every cell, compares it against the area measured from the polygon —
 * the largest disagreement anywhere on the grid is reported, and it is at the
 * level of floating-point noise.
 */

import React, { useMemo, useState } from 'react';

import { SQRT3 } from '@/lib/aperiodic/hat';
import {
  FAMILY_AREA_COEFFICIENTS,
  areaInKites,
  familyArea,
  familyAreaMeasured,
  isFamilyMemberSimple,
} from '@/lib/aperiodic/spectre';

const CELLS = 24;
const MIN = 0.2;
const MAX = 3.0;

const NAMED = [
  { name: 'hat', a: 1, b: SQRT3 },
  { name: 'Tile(1,1)', a: 1, b: 1 },
  { name: 'turtle', a: SQRT3, b: 1 },
];

export function AreaSurface() {
  const [hover, setHover] = useState<{ a: number; b: number } | null>(null);

  const grid = useMemo(() => {
    const rows: { a: number; b: number; area: number; simple: boolean; error: number }[][] = [];
    let worstError = 0;
    let allSimple = true;
    for (let j = 0; j < CELLS; j++) {
      const row: { a: number; b: number; area: number; simple: boolean; error: number }[] = [];
      for (let i = 0; i < CELLS; i++) {
        const a = MIN + ((MAX - MIN) * i) / (CELLS - 1);
        const b = MIN + ((MAX - MIN) * j) / (CELLS - 1);
        const area = familyArea(a, b);
        const error = Math.abs(area - familyAreaMeasured(a, b));
        const simple = isFamilyMemberSimple(a, b);
        if (error > worstError) worstError = error;
        if (!simple) allSimple = false;
        row.push({ a, b, area, simple, error });
      }
      rows.push(row);
    }
    const areas = rows.flat().map((cell) => cell.area);
    return {
      rows,
      worstError,
      allSimple,
      min: Math.min(...areas),
      max: Math.max(...areas),
      checked: CELLS * CELLS,
    };
  }, []);

  const shade = (area: number) => {
    const t = (area - grid.min) / (grid.max - grid.min);
    const light = 20 + t * 55;
    return `hsl(38 85% ${light.toFixed(3)}%)`;
  };

  const active = hover;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-3">
        <svg viewBox={`-0.6 -0.6 ${CELLS + 1.2} ${CELLS + 1.2}`} className="w-full" style={{ maxHeight: 360 }}>
          {grid.rows.map((row, j) =>
            row.map((cell, i) => (
              <rect
                key={`${i}-${j}`}
                x={i}
                y={CELLS - 1 - j}
                width={1.02}
                height={1.02}
                fill={shade(cell.area)}
                onMouseEnter={() => setHover({ a: cell.a, b: cell.b })}
                onMouseLeave={() => setHover(null)}
              />
            )),
          )}
          {NAMED.map((entry) => {
            const x = ((entry.a - MIN) / (MAX - MIN)) * (CELLS - 1) + 0.5;
            const y = CELLS - 0.5 - ((entry.b - MIN) / (MAX - MIN)) * (CELLS - 1);
            return (
              <g key={entry.name}>
                <circle cx={x} cy={y} r={0.45} fill="none" stroke="#fffbeb" strokeWidth={0.18} />
                <text
                  x={x + 0.8}
                  y={y + 0.3}
                  fontSize={0.95}
                  fill="#fffbeb"
                  stroke="#140d02"
                  strokeWidth={0.25}
                  paintOrder="stroke"
                >
                  {entry.name}
                </text>
              </g>
            );
          })}
          <text x={CELLS / 2} y={CELLS + 1} fontSize={1} textAnchor="middle" fill="rgba(255,251,235,0.6)">
            a →
          </text>
          <text
            x={-0.2}
            y={CELLS / 2}
            fontSize={1}
            textAnchor="middle"
            fill="rgba(255,251,235,0.6)"
            transform={`rotate(-90 -0.2 ${CELLS / 2})`}
          >
            b →
          </text>
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={active ? familyArea(active.a, active.b).toFixed(4) : `${grid.min.toFixed(2)}–${grid.max.toFixed(2)}`}
            label={active ? `area at a = ${active.a.toFixed(2)}, b = ${active.b.toFixed(2)}` : 'area across the grid'}
          />
          <Stat
            value={active ? areaInKites(active.a, active.b).toFixed(3) : '8 / 10'}
            label={active ? 'in kites' : 'kites for the hat / the turtle'}
          />
          <Stat value={grid.worstError.toExponential(1)} label="worst closed-form disagreement" />
          <Stat value={grid.allSimple ? 'all simple' : 'some cross' } label={`over ${grid.checked} members`} />
        </div>

        <p className="text-xs text-muted-foreground">
          The area is{' '}
          <span className="font-mono">
            {FAMILY_AREA_COEFFICIENTS.aa.toFixed(4)}a² + {FAMILY_AREA_COEFFICIENTS.ab}ab +{' '}
            {FAMILY_AREA_COEFFICIENTS.bb.toFixed(4)}b²
          </span>{' '}
          — that is 2√3, 3 and √3. Every coefficient is positive, so the area is positive everywhere
          in the quadrant and no member of the family degenerates: the tile grows and shrinks
          continuously and never collapses. Hover a cell to read its area. The three circles are the
          named members; everything between them is a tile nobody has bothered to name.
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
