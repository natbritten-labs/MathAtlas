'use client';

import React, { useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Why five points always contain a convex quadrilateral
// ---------------------------------------------------------------------------
// The whole proof of ES(4) = 5 is a case split on the size of the convex hull,
// which for five points in general position is 5, 4 or 3. Two of the cases are
// immediate. The third — hull a triangle, two points inside — is the one worth
// drawing, because the line through the two interior points does all the work.
// ---------------------------------------------------------------------------

const W = 360;
const H = 280;

interface Vec {
  x: number;
  y: number;
}

interface Case {
  id: string;
  hullSize: number;
  label: string;
  headline: string;
  body: string;
  points: Vec[];
  /** Indices, in convex order, of a quadrilateral guaranteed by this case. */
  quad: number[];
  /** Indices forming the hull, in order. */
  hull: number[];
  /** For the triangle case, the two interior points whose line splits it. */
  splitLine?: [number, number];
}

const CASES: Case[] = [
  {
    id: 'pentagon',
    hullSize: 5,
    label: 'Hull is a pentagon',
    headline: 'All five on the hull — throw one away',
    body:
      'If every point is a vertex of the hull, the five of them already form a convex pentagon. Delete any one and the remaining four are still in convex position. There is nothing to prove and five choices of quadrilateral.',
    points: [
      { x: 180, y: 40 },
      { x: 288, y: 118 },
      { x: 247, y: 245 },
      { x: 113, y: 245 },
      { x: 72, y: 118 },
    ],
    hull: [0, 1, 2, 3, 4],
    quad: [0, 1, 2, 3],
  },
  {
    id: 'quadrilateral',
    hullSize: 4,
    label: 'Hull is a quadrilateral',
    headline: 'Four on the hull — you are already done',
    body:
      'One point sits inside, four sit on the boundary. Those four are by definition in convex position, so the convex quadrilateral is the hull itself. The interior point is irrelevant.',
    points: [
      { x: 78, y: 56 },
      { x: 286, y: 74 },
      { x: 262, y: 232 },
      { x: 66, y: 214 },
      { x: 172, y: 142 },
    ],
    hull: [0, 1, 2, 3],
    quad: [0, 1, 2, 3],
  },
  {
    id: 'triangle',
    hullSize: 3,
    label: 'Hull is a triangle',
    headline: 'Three on the hull — draw the line through the other two',
    body:
      'Two points lie inside a triangle. Extend the line through them: it cuts the plane in two, and it meets the triangle in exactly two edges, so it separates one vertex from the other two. Take the two vertices on the same side together with the two interior points — those four are in convex position.',
    points: [
      { x: 180, y: 34 },
      { x: 318, y: 236 },
      { x: 42, y: 236 },
      { x: 148, y: 162 },
      { x: 227, y: 178 },
    ],
    hull: [0, 1, 2],
    quad: [2, 3, 4, 1],
    splitLine: [3, 4],
  },
];

const LABELS = ['A', 'B', 'C', 'D', 'E'];

function polygonPath(points: Vec[], idx: number[]): string {
  return (
    idx.map((i, k) => `${k === 0 ? 'M' : 'L'}${points[i].x},${points[i].y}`).join(' ') +
    ' Z'
  );
}

/** The chord of the drawing box cut by the line through two points. */
function extendedLine(a: Vec, b: Vec): [Vec, Vec] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const scale = 600 / Math.hypot(dx, dy);
  return [
    { x: a.x - dx * scale, y: a.y - dy * scale },
    { x: b.x + dx * scale, y: b.y + dy * scale },
  ];
}

export function FiveGivesAQuadrilateral() {
  const [active, setActive] = useState(0);
  const current = CASES[active];
  const inQuad = new Set(current.quad);
  const chord = current.splitLine
    ? extendedLine(
        current.points[current.splitLine[0]],
        current.points[current.splitLine[1]],
      )
    : null;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          ES(4) = 5, in three cases
        </span>
        <span className="font-mono text-sm text-module">
          hull size {current.hullSize}
        </span>
      </div>

      <div className="grid md:grid-cols-2">
        <div className="bg-[#12070c]">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="block w-full"
            role="img"
            aria-label={`Five points whose convex hull has ${current.hullSize} vertices, with a convex quadrilateral highlighted`}
          >
            {/* the hull */}
            <path
              d={polygonPath(current.points, current.hull)}
              fill="rgba(148,163,184,0.08)"
              stroke="rgba(148,163,184,0.5)"
              strokeWidth={1.25}
              strokeDasharray="4 5"
            />

            {/* the separating line, triangle case only */}
            {chord && (
              <line
                x1={chord[0].x}
                y1={chord[0].y}
                x2={chord[1].x}
                y2={chord[1].y}
                stroke="#fbbf24"
                strokeWidth={1.5}
                strokeDasharray="6 4"
                opacity={0.85}
              />
            )}

            {/* the guaranteed quadrilateral */}
            <path
              d={polygonPath(current.points, current.quad)}
              fill="rgba(244,63,94,0.18)"
              stroke="#fb7185"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />

            {/* the points */}
            {current.points.map((p, i) => (
              <g key={i}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={inQuad.has(i) ? 7 : 5}
                  fill={inQuad.has(i) ? '#fda4af' : '#64748b'}
                  stroke={inQuad.has(i) ? '#fb7185' : 'none'}
                  strokeWidth={2}
                />
                <text
                  x={p.x + 12}
                  y={p.y - 9}
                  fontSize="11"
                  fontFamily="ui-monospace, monospace"
                  fill={inQuad.has(i) ? '#fecdd3' : '#94a3b8'}
                >
                  {LABELS[i]}
                </text>
              </g>
            ))}

            {current.splitLine && (
              <text x={14} y={H - 14} fontSize="10" fill="#fbbf24" opacity={0.9}>
                the line through D and E separates A from B and C
              </text>
            )}
          </svg>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CASES.map((c, i) => (
              <ToggleButton pressed={i === active} onPressedChange={() => setActive(i)} key={c.id}>
                {c.label}
              </ToggleButton>
            ))}
          </div>

          <h3 className="text-base font-semibold text-foreground">
            {current.headline}
          </h3>
          <p className="text-sm text-foreground/80">{current.body}</p>

          <div className="mt-auto pt-2 flex items-center gap-2">
            <ActionButton onClick={() => setActive((a) => (a + CASES.length - 1) % CASES.length)}>
              ← Previous case
            </ActionButton>
            <ActionButton primary onClick={() => setActive((a) => (a + 1) % CASES.length)}>
              Next case →
            </ActionButton>
            <span className="ml-auto font-mono text-xs text-muted-foreground">
              {active + 1} / {CASES.length}
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-border bg-muted/50">
        <p className="text-xs text-gray-500">
          Those are all the cases: the convex hull of five points in general
          position has 5, 4 or 3 vertices, and each one produces a convex
          quadrilateral. Four points do not suffice — put one inside the triangle
          of the other three and no convex quadrilateral exists — so ES(4) is
          exactly 5.
        </p>
      </div>
    </div>
  );
}
