'use client';

import { useState, useMemo, useCallback, useRef } from 'react';
import { gcd } from '@/lib/number-theory/divisibility';
import { RangeInput } from '@/components/shared/DemoControls';
import { useHoldTouch } from '@/hooks/useTouchDrag';

export function GCDGridVisualization() {
  const [a, setA] = useState(12);
  const [b, setB] = useState(8);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const maxVal = 20;
  const g = useMemo(() => gcd(a, b), [a, b]);
  const latticeCount = g + 1; // points (0,0), (a/g, b/g), ..., (a, b)

  // Lattice points on the segment from (0,0) to (a,b)
  const latticePoints = useMemo(() => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let k = 0; k <= g; k++) {
      pts.push({ x: (a / g) * k, y: (b / g) * k });
    }
    return pts;
  }, [a, b, g]);

  const padding = 30;
  const cellSize = 28;
  const svgW = maxVal * cellSize + padding * 2;
  const svgH = maxVal * cellSize + padding * 2;

  const toSvgX = (x: number) => padding + x * cellSize;
  const toSvgY = (y: number) => svgH - padding - y * cellSize;

  useHoldTouch(svgRef, () => dragging);

  const handlePointerMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const gx = Math.round((px - padding) / cellSize);
    const gy = Math.round((svgH - padding - py) / cellSize);
    const newA = Math.max(1, Math.min(maxVal, gx));
    const newB = Math.max(1, Math.min(maxVal, gy));
    setA(newA);
    setB(newB);
  }, [dragging, svgH]);

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-800">
      <h3 className="mb-4 text-lg font-semibold text-foreground">
        GCD &amp; Lattice Points
      </h3>

      {/* Sliders */}
      <div className="mb-4 space-y-2">
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="w-16 font-medium">a = {a}</span>
          <RangeInput
            min={1}
            max={maxVal}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="flex-1"
          />
        </label>
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="w-16 font-medium">b = {b}</span>
          <RangeInput
            min={1}
            max={maxVal}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
            className="flex-1"
          />
        </label>
      </div>

      {/* Info */}
      <div className="mb-3 flex flex-wrap items-center gap-4 text-sm">
        <div className="rounded bg-purple-50 px-3 py-1.5 font-semibold text-purple-700 dark:bg-purple-900/20 dark:text-purple-300">
          gcd({a}, {b}) = {g}
        </div>
        <div className="rounded bg-amber-50 px-3 py-1.5 font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
          Lattice points on line = {latticeCount}
        </div>
      </div>

      <p className="mb-2 text-xs text-muted-foreground">
        The number of lattice points on the segment from (0,0) to (a,b), including endpoints, equals gcd(a,b) + 1.
        Drag the orange endpoint to move it.
      </p>

      {/* SVG grid */}
      <div className="overflow-x-auto rounded border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900">
        <svg ref={svgRef} width={svgW} height={svgH}
          className="select-none"
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onPointerLeave={() => setDragging(false)}>

          {/* Grid lines */}
          {Array.from({ length: maxVal + 1 }, (_, i) => (
            <g key={`grid-${i}`}>
              <line x1={toSvgX(i)} y1={toSvgY(0)} x2={toSvgX(i)} y2={toSvgY(maxVal)}
                stroke="#e5e7eb" strokeWidth={0.5} className="dark:stroke-gray-700" />
              <line x1={toSvgX(0)} y1={toSvgY(i)} x2={toSvgX(maxVal)} y2={toSvgY(i)}
                stroke="#e5e7eb" strokeWidth={0.5} className="dark:stroke-gray-700" />
            </g>
          ))}

          {/* Axis labels */}
          {Array.from({ length: maxVal + 1 }, (_, i) => (
            <g key={`label-${i}`}>
              {i % 5 === 0 && (
                <>
                  <text x={toSvgX(i)} y={svgH - 8} textAnchor="middle"
                    className="fill-gray-400 text-[9px] dark:fill-gray-500">{i}</text>
                  <text x={10} y={toSvgY(i) + 3} textAnchor="middle"
                    className="fill-gray-400 text-[9px] dark:fill-gray-500">{i}</text>
                </>
              )}
            </g>
          ))}

          {/* All lattice dots (faint) */}
          {Array.from({ length: maxVal + 1 }, (_, ix) =>
            Array.from({ length: maxVal + 1 }, (_, iy) => (
              <circle key={`${ix}-${iy}`} cx={toSvgX(ix)} cy={toSvgY(iy)} r={1.5}
                className="fill-gray-300 dark:fill-gray-600" />
            ))
          )}

          {/* Line from origin to (a, b) */}
          <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(a)} y2={toSvgY(b)}
            stroke="#3b82f6" strokeWidth={2} strokeLinecap="round" />

          {/* Lattice points on the line */}
          {latticePoints.map((pt, i) => (
            <circle key={`lp-${i}`} cx={toSvgX(pt.x)} cy={toSvgY(pt.y)} r={5}
              fill={i === 0 || i === latticePoints.length - 1 ? '#f59e0b' : '#8b5cf6'}
              stroke="white" strokeWidth={1.5} />
          ))}

          {/* Origin label */}
          <text x={toSvgX(0) - 6} y={toSvgY(0) + 14}
            className="fill-gray-500 text-[10px] font-medium dark:fill-gray-400">
            (0,0)
          </text>

          {/* Endpoint label */}
          <text x={toSvgX(a) + 6} y={toSvgY(b) - 6}
            className="fill-amber-600 text-[10px] font-bold dark:fill-amber-400">
            ({a},{b})
          </text>

          {/* Draggable handle */}
          <circle cx={toSvgX(a)} cy={toSvgY(b)} r={9}
            fill="transparent" stroke="#f59e0b" strokeWidth={2} strokeDasharray="3 2"
            className="cursor-grab"
            onPointerDown={(e) => { e.preventDefault(); setDragging(true); }} />
        </svg>
      </div>
    </div>
  );
}
