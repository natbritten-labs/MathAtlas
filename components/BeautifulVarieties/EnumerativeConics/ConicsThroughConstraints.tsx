'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  solveCharacteristic,
  sampleConic,
  lineThrough,
  linePoints,
  CHARACTERISTIC_NUMBERS,
  type Point2,
} from '@/lib/beautiful-varieties/conics';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const SIZE = 460;
const EXTENT = 2.6;

/** Default draggable geometry — five points and five lines (as handle pairs). */
const DEFAULT_POINTS: Point2[] = [
  { x: -1, y: -0.6 },
  { x: 1, y: -0.5 },
  { x: 0.1, y: 1.1 },
  { x: -0.5, y: 0.35 },
  { x: 0.72, y: 0.42 },
];

const DEFAULT_LINE_HANDLES: [Point2, Point2][] = [
  [{ x: -2, y: 1.8 }, { x: 2, y: 1.62 }],
  [{ x: -1.9, y: -1.7 }, { x: 2, y: -1.86 }],
  [{ x: -2.1, y: -1.2 }, { x: -1.6, y: 2.0 }],
  [{ x: 2.0, y: -1.4 }, { x: 1.55, y: 2.1 }],
  [{ x: -2.2, y: 0.15 }, { x: 2.2, y: 0.62 }],
];

type Drag =
  | { kind: 'point'; index: number }
  | { kind: 'line'; index: number; end: 0 | 1 }
  | null;

/**
 * The characteristic numbers of conics: 1, 2, 4, 4, 2, 1. Every case is solved
 * live — the line-heavy ones by working in the dual plane — and the counts
 * shown are the number of *real* solutions found, next to the classical count
 * over the complex numbers.
 */
export function ConicsThroughConstraints({ className = '' }: { className?: string }) {
  const [caseIndex, setCaseIndex] = useState(1);
  const [points, setPoints] = useState<Point2[]>(DEFAULT_POINTS);
  const [handles, setHandles] = useState<[Point2, Point2][]>(DEFAULT_LINE_HANDLES);
  const [drag, setDrag] = useState<Drag>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const spec = CHARACTERISTIC_NUMBERS[caseIndex];
  const activePoints = points.slice(0, spec.points);
  const activeHandles = handles.slice(0, spec.lines);
  const activeLines = useMemo(
    () => activeHandles.map(([a, b]) => lineThrough(a, b)),
    [activeHandles]
  );

  const solutions = useMemo(() => {
    try {
      return solveCharacteristic(activePoints, activeLines);
    } catch {
      return [];
    }
  }, [activePoints, activeLines]);

  const curves = useMemo(
    () => solutions.map((k) => sampleConic(k, EXTENT, 200)),
    [solutions]
  );

  const px = (x: number) => ((x + EXTENT) / (2 * EXTENT)) * SIZE;
  const py = (y: number) => SIZE - ((y + EXTENT) / (2 * EXTENT)) * SIZE;
  const ux = (sx: number) => (sx / SIZE) * 2 * EXTENT - EXTENT;
  const uy = (sy: number) => EXTENT - (sy / SIZE) * 2 * EXTENT;

  const onMove = (e: React.PointerEvent) => {
    if (!drag || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const p = { x: ux(e.clientX - rect.left), y: uy(e.clientY - rect.top) };
    if (drag.kind === 'point') {
      setPoints((prev) => prev.map((q, i) => (i === drag.index ? p : q)));
    } else {
      setHandles((prev) =>
        prev.map((pair, i) =>
          i === drag.index
            ? ((drag.end === 0 ? [p, pair[1]] : [pair[0], p]) as [Point2, Point2])
            : pair
        )
      );
    }
  };

  const CONIC_COLORS = ['#e879f9', '#67e8f9', '#fbbf24', '#4ade80'];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {CHARACTERISTIC_NUMBERS.map((c, i) => (
          <ToggleButton
            pressed={caseIndex === i}
            onPressedChange={() => setCaseIndex(i)}
            size="default"
            key={`${c.points}-${c.lines}`}
          >
            {c.points}p + {c.lines}ℓ
          </ToggleButton>
        ))}
        <ActionButton
          onClick={() => {
            setPoints(DEFAULT_POINTS);
            setHandles(DEFAULT_LINE_HANDLES);
          }}
          size="default"
        >
          Reset
        </ActionButton>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto shrink-0">
          <svg
            ref={svgRef}
            width={SIZE}
            height={SIZE}
            onPointerMove={onMove}
            onPointerUp={() => setDrag(null)}
            onPointerLeave={() => setDrag(null)}
            style={{ touchAction: 'none' }}
          >
            <line x1={0} y1={py(0)} x2={SIZE} y2={py(0)} stroke="#1f2937" strokeWidth={1} />
            <line x1={px(0)} y1={0} x2={px(0)} y2={SIZE} stroke="#1f2937" strokeWidth={1} />

            {/* the solved conics */}
            {curves.map((segs, ci) => (
              <g key={ci}>
                {segs.map(([a, b], si) => (
                  <line
                    key={si}
                    x1={px(a.x)}
                    y1={py(a.y)}
                    x2={px(b.x)}
                    y2={py(b.y)}
                    stroke={CONIC_COLORS[ci % CONIC_COLORS.length]}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                ))}
              </g>
            ))}

            {/* the constraint lines */}
            {activeHandles.map((pair, i) => {
              const [a, b] = linePoints(lineThrough(pair[0], pair[1]), EXTENT * 2);
              return (
                <g key={`l${i}`}>
                  <line
                    x1={px(a.x)}
                    y1={py(a.y)}
                    x2={px(b.x)}
                    y2={py(b.y)}
                    stroke="#94a3b8"
                    strokeWidth={1.8}
                  />
                  {[0, 1].map((end) => (
                    <rect
                      key={end}
                      x={px(pair[end].x) - 5}
                      y={py(pair[end].y) - 5}
                      width={10}
                      height={10}
                      fill="#cbd5e1"
                      stroke="#0a0a1a"
                      strokeWidth={1.5}
                      onPointerDown={() =>
                        setDrag({ kind: 'line', index: i, end: end as 0 | 1 })
                      }
                      style={{ cursor: 'grab' }}
                    />
                  ))}
                </g>
              );
            })}

            {/* the constraint points */}
            {activePoints.map((p, i) => (
              <circle
                key={`p${i}`}
                cx={px(p.x)}
                cy={py(p.y)}
                r={7}
                fill="#fef08a"
                stroke="#0a0a1a"
                strokeWidth={1.8}
                onPointerDown={() => setDrag({ kind: 'point', index: i })}
                style={{ cursor: 'grab' }}
              />
            ))}
          </svg>
          <div className="text-[11px] text-gray-500 px-2 pb-1 text-center">
            drag the yellow points and the grey line handles
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4 text-center">
            <div className="text-4xl font-bold text-module">
              {solutions.length}
            </div>
            <div className="text-sm text-foreground/80 mt-1">
              real conics through {spec.points} point{spec.points === 1 ? '' : 's'} and tangent to{' '}
              {spec.lines} line{spec.lines === 1 ? '' : 's'}
            </div>
            <div className="text-xs text-muted-foreground mt-2">
              classical count over <strong>C</strong>: {spec.count}
              {solutions.length < spec.count && (
                <> — the other {spec.count - solutions.length} are complex for this arrangement</>
              )}
            </div>
          </div>

          <div className="bg-muted/50 rounded-md p-4">
            <div className="text-sm font-semibold text-module mb-1">
              How this one is solved
            </div>
            <p className="text-sm text-foreground/80">{spec.note}</p>
            {spec.method.startsWith('dual') && (
              <p className="text-xs text-muted-foreground mt-2">
                Computed in the <strong>dual plane</strong>, where points and lines swap roles, and
                then dualised back. That is why the sequence of counts reads the same forwards and
                backwards.
              </p>
            )}
          </div>

          <div className="bg-muted/50 rounded-md p-4">
            <div className="text-sm font-semibold text-module mb-2">
              The characteristic numbers
            </div>
            <div className="flex gap-1.5">
              {CHARACTERISTIC_NUMBERS.map((c, i) => (
                <button
                  key={i}
                  onClick={() => setCaseIndex(i)}
                  className={`flex-1 rounded py-2 text-center transition-colors ${
                    caseIndex === i
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card text-foreground/80 hover:bg-muted/50'
                  }`}
                >
                  <div className="text-lg font-bold">{c.count}</div>
                  <div className="text-[10px] opacity-75">
                    {c.points}p{c.lines}ℓ
                  </div>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              1, 2, 4, 4, 2, 1 — a palindrome, because duality reflects the list onto itself.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
