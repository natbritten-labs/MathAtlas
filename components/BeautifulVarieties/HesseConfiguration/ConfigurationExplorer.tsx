'use client';

import React, { useState, useMemo } from 'react';
import {
  HESSE_CONFIG_POINTS,
  HESSE_CONFIG_LINES,
  hesseLinesThroughPoint,
} from '@/lib/beautiful-varieties/hesse';

const SIZE = 380;
const MARGIN = 62;
const STEP = (SIZE - 2 * MARGIN) / 2;

/** Grid position of the point with F₃² coordinates (fx, fy). */
function pos(fx: number, fy: number): { x: number; y: number } {
  return { x: MARGIN + fx * STEP, y: SIZE - MARGIN - fy * STEP };
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';

/**
 * The (9₄, 12₃) Hesse configuration as an abstract incidence diagram: nine
 * points, twelve lines, three points on every line and four lines through
 * every point. Eight of the twelve can be drawn straight on the 3×3 grid;
 * the other four must bend — and Sylvester–Gallai says no redrawing can fix
 * that over the reals.
 */
export function ConfigurationExplorer({ className = '' }: { className?: string }) {
  const [hoveredLine, setHoveredLine] = useState<number | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);
  const [straighten, setStraighten] = useState(false);
  const [showFieldLabels, setShowFieldLabels] = useState(false);

  // Which points/lines are lit by the current hover
  const { litPoints, litLines } = useMemo(() => {
    if (hoveredLine !== null) {
      return {
        litPoints: new Set(HESSE_CONFIG_LINES[hoveredLine].pointIds),
        litLines: new Set([hoveredLine]),
      };
    }
    if (hoveredPoint !== null) {
      return {
        litPoints: new Set([hoveredPoint]),
        litLines: new Set(hesseLinesThroughPoint(hoveredPoint)),
      };
    }
    return { litPoints: new Set<number>(), litLines: new Set<number>() };
  }, [hoveredLine, hoveredPoint]);

  const anyHover = hoveredLine !== null || hoveredPoint !== null;
  const bentCount = HESSE_CONFIG_LINES.filter((l) => !l.straight).length;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={straighten}
            onChange={(e) => setStraighten(e.target.checked)}
            className="rounded border-gray-300 text-fuchsia-600 focus:ring-fuchsia-500"
          />
          Try to straighten every line
        </label>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox"
            checked={showFieldLabels}
            onChange={(e) => setShowFieldLabels(e.target.checked)}
            className="rounded border-gray-300 text-fuchsia-600 focus:ring-fuchsia-500"
          />
          Label points by F₃² coordinates
        </label>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* The diagram */}
        <div className="rounded-lg border border-border bg-gray-950 p-2 shrink-0 mx-auto">
          <svg width={SIZE} height={SIZE} className="touch-none">
            {/* Lines */}
            {HESSE_CONFIG_LINES.map((line) => {
              const pts = line.pointIds.map((id) => {
                const p = HESSE_CONFIG_POINTS[id];
                return pos(p.fx, p.fy);
              });
              const lit = litLines.has(line.id);
              const dim = anyHover && !lit;
              const stroke = lit ? '#f0abfc' : '#7e2a86';
              const strokeWidth = lit ? 3.4 : 1.8;
              const opacity = dim ? 0.16 : 1;

              // Straight lines, and bent ones while "straighten" is forced on,
              // are drawn as plain segments through the outer two points.
              const drawStraight = line.straight || straighten;
              const d = drawStraight
                ? `M ${pts[0].x} ${pts[0].y} L ${pts[2].x} ${pts[2].y}`
                : // Quadratic Bézier hitting the middle point exactly at t = 0.5
                  `M ${pts[0].x} ${pts[0].y} Q ${2 * pts[1].x - (pts[0].x + pts[2].x) / 2} ${
                    2 * pts[1].y - (pts[0].y + pts[2].y) / 2
                  } ${pts[2].x} ${pts[2].y}`;

              return (
                <path
                  key={line.id}
                  d={d}
                  fill="none"
                  stroke={straighten && !line.straight ? '#fb923c' : stroke}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={straighten && !line.straight ? '6 4' : undefined}
                  opacity={opacity}
                  onMouseEnter={() => {
                    setHoveredLine(line.id);
                    setHoveredPoint(null);
                  }}
                  onMouseLeave={() => setHoveredLine(null)}
                  style={{ cursor: 'pointer' }}
                />
              );
            })}

            {/* Points */}
            {HESSE_CONFIG_POINTS.map((p) => {
              const { x, y } = pos(p.fx, p.fy);
              const lit = litPoints.has(p.id);
              const dim = anyHover && !lit;

              // In "straighten" mode, a bent line's middle point is visibly
              // missed by the straight segment drawn through its neighbours.
              const missed =
                straighten &&
                HESSE_CONFIG_LINES.some(
                  (l) => !l.straight && l.pointIds[1] === p.id && litLines.has(l.id)
                );

              return (
                <g key={p.id}>
                  {lit && (
                    <circle cx={x} cy={y} r={13} fill="#d946ef" opacity={0.25}>
                      <animate
                        attributeName="r"
                        values="11;15;11"
                        dur="1.6s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={lit ? 8.5 : 6.5}
                    fill={missed ? '#fb923c' : lit ? '#f5d0fe' : '#d946ef'}
                    stroke={missed ? '#fb923c' : '#f0abfc'}
                    strokeWidth={missed ? 2.5 : 1}
                    opacity={dim ? 0.3 : 1}
                    onMouseEnter={() => {
                      setHoveredPoint(p.id);
                      setHoveredLine(null);
                    }}
                    onMouseLeave={() => setHoveredPoint(null)}
                    style={{ cursor: 'pointer' }}
                  />
                  {showFieldLabels && (
                    <text
                      x={x}
                      y={y - 15}
                      textAnchor="middle"
                      className="font-mono"
                      fontSize={11}
                      fill={dim ? '#4b5563' : '#e9d5ff'}
                    >
                      ({p.fx},{p.fy})
                    </text>
                  )}
                  {!showFieldLabels && (
                    <text
                      x={x}
                      y={y - 15}
                      textAnchor="middle"
                      fontSize={11}
                      fill={dim ? '#4b5563' : '#e9d5ff'}
                    >
                      P{SUBS[p.id + 1]}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Side panel */}
        <div className="flex-1 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <div className="text-2xl font-bold text-module">9</div>
              <div className="text-xs text-muted-foreground">
                points, each on 4 lines
              </div>
            </div>
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <div className="text-2xl font-bold text-module">12</div>
              <div className="text-xs text-muted-foreground">
                lines, each through 3 points
              </div>
            </div>
          </div>

          <div className="bg-muted/50 rounded-md p-4 min-h-[104px]">
            {hoveredLine !== null ? (
              <>
                <div className="text-sm font-semibold text-module mb-1">
                  Line {hoveredLine + 1}: {HESSE_CONFIG_LINES[hoveredLine].label} (mod 3)
                </div>
                <p className="text-xs text-foreground/80">
                  Passes through points{' '}
                  {HESSE_CONFIG_LINES[hoveredLine].pointIds.map((i) => i + 1).join(', ')}.{' '}
                  {HESSE_CONFIG_LINES[hoveredLine].straight
                    ? 'This one happens to be straight in the grid drawing.'
                    : 'This one has to bend — no drawing of the grid makes it straight.'}
                </p>
              </>
            ) : hoveredPoint !== null ? (
              <>
                <div className="text-sm font-semibold text-module mb-1">
                  Point {hoveredPoint + 1} = ({HESSE_CONFIG_POINTS[hoveredPoint].fx},{' '}
                  {HESSE_CONFIG_POINTS[hoveredPoint].fy}) in F₃²
                </div>
                <p className="text-xs text-foreground/80">
                  Exactly 4 lines pass through it — one for each slope in F₃: vertical, slope 0,
                  slope 1, slope 2. Every inflection point of a cubic sits on exactly four of the
                  twelve lines.
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Hover a point to see its four lines, or a line to see its three points. Every
                line through two inflection points automatically contains a third — that is the
                whole miracle in one sentence.
              </p>
            )}
          </div>

          {straighten && (
            <div className="bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900 rounded-md p-4">
              <div className="text-sm font-semibold text-orange-700 dark:text-orange-300 mb-1">
                It cannot be done
              </div>
              <p className="text-xs text-foreground/80">
                {bentCount} of the 12 lines are now drawn straight (dashed orange) — and they
                miss their middle point. This is not a failure of the drawing.{' '}
                <strong>Sylvester&ndash;Gallai</strong>: any finite set of real points, not all on
                one line, must have an <em>ordinary line</em> — one containing exactly two of
                them. The Hesse configuration has no ordinary line at all; every line through two
                of its points contains a third. So it cannot be realised by real points and real
                straight lines. Over the complex numbers it exists perfectly.
              </p>
            </div>
          )}

          <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4">
            <div className="text-sm font-semibold text-module mb-1">
              It is the affine plane over F₃
            </div>
            <p className="text-xs text-foreground/80">
              Label the nine points by pairs of numbers mod 3 and the configuration becomes
              AG(2, 3): the points are F₃², and the 12 lines are the 12 affine lines of that tiny
              plane — 3 vertical, 3 horizontal, and 3 for each of the two remaining slopes. The 9
              inflection points of a cubic form a group isomorphic to Z/3 × Z/3, and three of them
              are collinear exactly when they sum to zero.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
