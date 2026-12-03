'use client';

import React, { useState, useMemo } from 'react';
import {
  chopCorner,
  edgeSelfIntersections,
  normalFan,
  latticePoints,
  type LatticePolygon,
} from '@/lib/beautiful-varieties/toric';
import { ActionButton } from '@/components/shared/DemoControls';

const SIZE = 340;
const FAN_SIZE = 170;

/** The size-3 triangle: P² with enough room to chop three corners. */
const BASE: LatticePolygon = [
  { x: 0, y: 0 },
  { x: 3, y: 0 },
  { x: 0, y: 3 },
];

const STAGE_NAMES = [
  'P² — the projective plane',
  'F₁ = P² blown up at 1 point',
  'del Pezzo of degree 7 — P² blown up at 2 points',
  'del Pezzo of degree 6 — P² blown up at 3 points',
];

/**
 * Chopping a corner off the polygon is blowing up the corresponding fixed
 * point. The new edge is the exceptional curve, with self-intersection −1,
 * and the two edges beside it each drop by one.
 */
export function CornerChopBlowup({ className = '' }: { className?: string }) {
  // Which of the three original corners have been chopped, in order
  const [chops, setChops] = useState<number[]>([]);
  const [hoverEdge, setHoverEdge] = useState<number | null>(null);

  // Rebuild the polygon by replaying the chop list. Chopping changes indices,
  // so each corner is re-located by its original coordinates before chopping.
  const polygon = useMemo(() => {
    let poly: LatticePolygon = BASE;
    for (const cornerId of chops) {
      const target = BASE[cornerId];
      const idx = poly.findIndex((p) => p.x === target.x && p.y === target.y);
      if (idx >= 0) poly = chopCorner(poly, idx, 1);
    }
    return poly;
  }, [chops]);

  const selfInts = useMemo(() => edgeSelfIntersections(polygon), [polygon]);
  const fan = useMemo(() => normalFan(polygon), [polygon]);
  const points = useMemo(() => latticePoints(polygon), [polygon]);

  // Which original corners are still available to chop
  const available = [0, 1, 2].filter((i) => !chops.includes(i));

  const pad = 46;
  const scale = (SIZE - 2 * pad) / 3;
  const sx = (x: number) => pad + x * scale;
  const sy = (y: number) => SIZE - pad - y * scale;

  const fanScale = FAN_SIZE / 3.4;
  const fx = (x: number) => FAN_SIZE / 2 + x * fanScale;
  const fy = (y: number) => FAN_SIZE / 2 - y * fanScale;

  const n = polygon.length;
  const stage = chops.length;

  // The exceptional edges are exactly the ones with self-intersection −1 that
  // were introduced by chopping (the original triangle has none).
  const isExceptional = (i: number) => stage > 0 && selfInts[i] === -1;
  const minusOneCount = selfInts.filter((_, i) => isExceptional(i)).length;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-3 items-center">
        <span className="text-sm text-foreground/80">
          Chop a corner (= blow up that fixed point):
        </span>
        {available.map((i) => (
          <ActionButton primary size="default" onClick={() => setChops((c) => [...c, i])} key={i}>
            Corner ({BASE[i].x}, {BASE[i].y})
          </ActionButton>
        ))}
        {chops.length > 0 && (
          <ActionButton onClick={() => setChops((c) => c.slice(0, -1))} size="default">
            Undo
          </ActionButton>
        )}
        {available.length === 0 && (
          <span className="text-xs text-muted-foreground">
            all three corners chopped
          </span>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Polygon */}
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto">
          <svg width={SIZE} height={SIZE}>
            {Array.from({ length: 5 }, (_, i) => i).map((gx) =>
              Array.from({ length: 5 }, (_, j) => j).map((gy) => (
                <circle key={`${gx},${gy}`} cx={sx(gx)} cy={sy(gy)} r={1.3} fill="#1f2937" />
              ))
            )}

            <polygon
              points={polygon.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}
              fill="#d946ef"
              fillOpacity={0.12}
              stroke="none"
            />

            {polygon.map((v, i) => {
              const w = polygon[(i + 1) % n];
              const exc = isExceptional(i);
              const hot = hoverEdge === i;
              const si = Object.is(selfInts[i], -0) ? 0 : selfInts[i];
              const mx = (sx(v.x) + sx(w.x)) / 2;
              const my = (sy(v.y) + sy(w.y)) / 2;
              return (
                <g key={`e${i}`}>
                  <line
                    x1={sx(v.x)}
                    y1={sy(v.y)}
                    x2={sx(w.x)}
                    y2={sy(w.y)}
                    stroke={exc ? '#fbbf24' : hot ? '#f0abfc' : '#c026d3'}
                    strokeWidth={hot ? 6 : exc ? 4.5 : 3}
                    strokeLinecap="round"
                    onMouseEnter={() => setHoverEdge(i)}
                    onMouseLeave={() => setHoverEdge(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    {exc && (
                      <animate
                        attributeName="stroke-opacity"
                        values="1;0.55;1"
                        dur="2s"
                        repeatCount="indefinite"
                      />
                    )}
                  </line>
                  <text
                    x={mx - fan[i].x * 15}
                    y={my + fan[i].y * 15 + 4}
                    textAnchor="middle"
                    fontSize={12}
                    fill={exc ? '#fbbf24' : '#a855f7'}
                    className="font-mono"
                    style={{ pointerEvents: 'none' }}
                  >
                    {si}
                  </text>
                </g>
              );
            })}

            {polygon.map((v, i) => (
              <circle
                key={`v${i}`}
                cx={sx(v.x)}
                cy={sy(v.y)}
                r={6}
                fill="#f0abfc"
                stroke="#d946ef"
                strokeWidth={1.8}
              />
            ))}
          </svg>
          <div className="text-[11px] text-gray-500 px-2 pb-1 text-center">
            polygon (numbers = self-intersections; amber = exceptional curve)
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4">
            <div className="text-xs uppercase tracking-wide text-module mb-1">
              You have built
            </div>
            <div className="text-base font-semibold text-module mb-1">
              {STAGE_NAMES[stage]}
            </div>
            <p className="text-sm text-foreground/80">
              {stage === 0
                ? 'The unchopped triangle. All three edges have self-intersection +1 — the three coordinate lines of the projective plane, each meeting the others once.'
                : `Degree ${9 - stage}: every blow-up costs exactly one. ${minusOneCount} ${
                    minusOneCount === 1 ? 'curve has' : 'curves have'
                  } self-intersection −1, shown in amber — the blown-up points, plus the strict transforms of lines that used to join them.`}
            </p>
          </div>

          {/* Normal fan */}
          <div className="flex gap-4 items-start">
            <div className="rounded-lg border border-border bg-gray-950 p-1 shrink-0">
              <svg width={FAN_SIZE} height={FAN_SIZE}>
                <line
                  x1={0}
                  y1={FAN_SIZE / 2}
                  x2={FAN_SIZE}
                  y2={FAN_SIZE / 2}
                  stroke="#1f2937"
                  strokeWidth={1}
                />
                <line
                  x1={FAN_SIZE / 2}
                  y1={0}
                  x2={FAN_SIZE / 2}
                  y2={FAN_SIZE}
                  stroke="#1f2937"
                  strokeWidth={1}
                />
                {fan.map((r, i) => (
                  <line
                    key={i}
                    x1={fx(0)}
                    y1={fy(0)}
                    x2={fx(r.x * 1.5)}
                    y2={fy(r.y * 1.5)}
                    stroke={isExceptional(i) ? '#fbbf24' : hoverEdge === i ? '#f0abfc' : '#a855f7'}
                    strokeWidth={hoverEdge === i ? 3.5 : 2}
                    strokeLinecap="round"
                    onMouseEnter={() => setHoverEdge(i)}
                    onMouseLeave={() => setHoverEdge(null)}
                    style={{ cursor: 'pointer' }}
                  />
                ))}
                <circle cx={fx(0)} cy={fy(0)} r={3.5} fill="#f0abfc" />
              </svg>
              <div className="text-[10px] text-gray-500 px-1 pb-0.5 text-center">normal fan</div>
            </div>

            <div className="bg-muted/50 rounded-md p-3 text-xs text-foreground/80">
              Each edge of the polygon has an inward normal ray, and together those rays form the{' '}
              <strong>normal fan</strong>. The fan is what actually builds the surface — it says
              how to glue copies of the plane together — while the polygon adds the extra data of
              an embedding. Chopping a corner inserts a new ray exactly between two old ones,
              which is the fan-side signature of a blow-up.
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <div className="text-xl font-bold text-module">{n}</div>
              <div className="text-[11px] text-muted-foreground">boundary curves</div>
            </div>
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <div className="text-xl font-bold text-module">
                {9 - stage}
              </div>
              <div className="text-[11px] text-muted-foreground">degree K²</div>
            </div>
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <div className="text-xl font-bold text-module">
                {points.length}
              </div>
              <div className="text-[11px] text-muted-foreground">lattice points</div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        The self-intersection numbers are not decoration — they are forced. For a smooth toric
        surface the primitive normals obey u<sub>i&minus;1</sub> + u<sub>i+1</sub> = &minus;a
        <sub>i</sub>&#183;u<sub>i</sub>, and that equation determines every number on the picture.
        Chop all three corners of the triangle and every edge becomes a (&minus;1)-curve: six of
        them, on the most symmetric del Pezzo surface there is.
      </p>
    </div>
  );
}
