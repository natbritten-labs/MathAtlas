'use client';

import React, { useState, useCallback } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const PRIMES = [2, 3, 5] as const;
type Prime = (typeof PRIMES)[number];

const MAX_LEVEL = 5;

/**
 * Amber gradient by depth: deeper levels get darker amber.
 */
function amberForDepth(depth: number, _maxDepth: number): string {
  const colors = ['#fef3c7', '#fde68a', '#fcd34d', '#fbbf24', '#f59e0b', '#d97706'];
  return colors[Math.min(depth, colors.length - 1)];
}

function amberStrokeForDepth(depth: number): string {
  const colors = ['#f59e0b', '#d97706', '#b45309', '#92400e', '#78350f', '#451a03'];
  return colors[Math.min(depth, colors.length - 1)];
}

interface Interval {
  start: number;
  end: number;
  digitPath: number[];
}

/**
 * Recursively subdivide [0, 1] into p parts at each level.
 * Returns the intervals at all levels up to `level`.
 */
function getIntervalsAtLevel(p: Prime, level: number): Interval[][] {
  const allLevels: Interval[][] = [];

  // Level 0: the full interval
  allLevels.push([{ start: 0, end: 1, digitPath: [] }]);

  for (let lvl = 1; lvl <= level; lvl++) {
    const parentIntervals = allLevels[lvl - 1];
    const newIntervals: Interval[] = [];
    for (const parent of parentIntervals) {
      const width = parent.end - parent.start;
      for (let d = 0; d < p; d++) {
        newIntervals.push({
          start: parent.start + (d * width) / p,
          end: parent.start + ((d + 1) * width) / p,
          digitPath: [...parent.digitPath, d],
        });
      }
    }
    allLevels.push(newIntervals);
  }

  return allLevels;
}

export function PAdicCantorSet() {
  const [prime, setPrime] = useState<Prime>(3);
  const [currentLevel, setCurrentLevel] = useState(0);
  // Zoom state: which interval path we're zoomed into
  const [zoomPath, setZoomPath] = useState<number[]>([]);
  // How many levels deep we're showing from the zoom point
  const [zoomDepth, setZoomDepth] = useState(3);

  const svgWidth = 600;
  const svgHeight = 340;
  const marginX = 30;
  const marginTop = 20;
  const rowHeight = 45;

  const allLevels = getIntervalsAtLevel(prime, Math.min(currentLevel, MAX_LEVEL));

  // When zoomed, filter to intervals that start with the zoomPath
  const isDescendant = (digitPath: number[]): boolean => {
    if (digitPath.length < zoomPath.length) return false;
    for (let i = 0; i < zoomPath.length; i++) {
      if (digitPath[i] !== zoomPath[i]) return false;
    }
    return true;
  };

  // Compute the zoomed range
  let zoomStart = 0;
  let zoomEnd = 1;
  if (zoomPath.length > 0) {
    // Find the interval corresponding to zoomPath
    let s = 0;
    let e = 1;
    for (let i = 0; i < zoomPath.length; i++) {
      const width = e - s;
      const d = zoomPath[i];
      e = s + ((d + 1) * width) / prime;
      s = s + (d * width) / prime;
    }
    zoomStart = s;
    zoomEnd = e;
  }

  const zoomRange = zoomEnd - zoomStart;

  // Map a value in [zoomStart, zoomEnd] to SVG x-coordinate
  const toSvgX = (val: number): number => {
    return marginX + ((val - zoomStart) / zoomRange) * (svgWidth - 2 * marginX);
  };

  const handleZoomIn = () => {
    if (currentLevel < MAX_LEVEL) {
      setCurrentLevel((prev) => Math.min(prev + 1, MAX_LEVEL));
    }
  };

  const handleZoomOut = () => {
    if (zoomPath.length > 0) {
      setZoomPath((prev) => prev.slice(0, -1));
    } else if (currentLevel > 0) {
      setCurrentLevel((prev) => Math.max(prev - 1, 0));
    }
  };

  const handleIntervalClick = useCallback(
    (interval: Interval) => {
      if (interval.digitPath.length > 0 && currentLevel < MAX_LEVEL) {
        setZoomPath(interval.digitPath);
        setCurrentLevel((prev) => Math.min(prev + 1, MAX_LEVEL));
      }
    },
    [currentLevel]
  );

  const handleReset = () => {
    setCurrentLevel(0);
    setZoomPath([]);
    setZoomDepth(3);
  };

  // Determine which levels to show
  const startShowLevel = zoomPath.length;
  const endShowLevel = Math.min(currentLevel, zoomPath.length + zoomDepth);

  return (
    <div className="bg-card rounded-xl shadow-md border border-border p-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">Prime p:</label>
          <div className="flex gap-1">
            {PRIMES.map((p) => (
              <ToggleButton
                pressed={prime === p}
                onPressedChange={() => {
                  setPrime(p);
                  setCurrentLevel(0);
                  setZoomPath([]);
                }}
                size="default"
                key={p}
                className="font-mono"
              >
                {p}
              </ToggleButton>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ActionButton
            onClick={handleZoomOut}
            size="default"
            disabled={currentLevel === 0 && zoomPath.length === 0}
            className="gap-1"
          >
            <ZoomOut className="w-3.5 h-3.5" />
            Zoom Out
          </ActionButton>
          <ActionButton
            onClick={handleZoomIn}
            size="default"
            disabled={currentLevel >= MAX_LEVEL}
            className="gap-1"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            Zoom In
          </ActionButton>
          <span className="text-sm text-muted-foreground font-mono">
            Level {currentLevel}/{MAX_LEVEL}
          </span>
        </div>

        <ActionButton onClick={handleReset} size="default" className="ml-auto gap-1">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
      </div>

      {/* Zoom path display */}
      {zoomPath.length > 0 && (
        <div className="mb-3 text-sm text-muted-foreground">
          <span className="font-medium">Zoom path (p-adic digits chosen):</span>{' '}
          <span className="font-mono">
            {zoomPath.map((d, i) => (
              <span key={i}>
                {i > 0 && ' . '}
                <span className="text-module font-bold">{d}</span>
              </span>
            ))}
          </span>
        </div>
      )}

      {/* SVG Visualization */}
      <div className="flex justify-center overflow-hidden">
        <svg
          width="100%"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="bg-muted/50 rounded-lg"
        >
          {/* Level labels and intervals */}
          {allLevels.map((intervals, lvl) => {
            if (lvl < startShowLevel || lvl > endShowLevel) return null;
            const rowIndex = lvl - startShowLevel;
            const y = marginTop + rowIndex * rowHeight;

            // Filter to descendants of zoomPath
            const visibleIntervals = intervals.filter((interval) => isDescendant(interval.digitPath));

            return (
              <g key={lvl}>
                {/* Level label */}
                <text
                  x={8}
                  y={y + 14}
                  className="text-[10px] fill-gray-400 dark:fill-gray-500 font-mono"
                >
                  L{lvl}
                </text>

                {/* Intervals */}
                {visibleIntervals.map((interval, idx) => {
                  const x1 = toSvgX(interval.start);
                  const x2 = toSvgX(interval.end);
                  const width = Math.max(x2 - x1, 1);
                  const isClickable = lvl === currentLevel && currentLevel < MAX_LEVEL;

                  return (
                    <g
                      key={idx}
                      onClick={isClickable ? () => handleIntervalClick(interval) : undefined}
                      className={isClickable ? 'cursor-pointer' : ''}
                    >
                      <rect
                        x={x1}
                        y={y}
                        width={width}
                        height={24}
                        rx={3}
                        fill={amberForDepth(lvl, MAX_LEVEL)}
                        stroke={amberStrokeForDepth(lvl)}
                        strokeWidth={1}
                        opacity={0.9}
                      />
                      {/* Show digit label if wide enough */}
                      {width > 14 && interval.digitPath.length > 0 && (
                        <text
                          x={x1 + width / 2}
                          y={y + 15}
                          textAnchor="middle"
                          className="text-[9px] fill-gray-700 dark:fill-gray-800 font-mono select-none pointer-events-none"
                        >
                          {interval.digitPath[interval.digitPath.length - 1]}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Gaps between intervals at this level (to show fractal structure) */}
                {lvl > 0 && visibleIntervals.length > 1 && (
                  <line
                    x1={marginX}
                    y1={y + 28}
                    x2={svgWidth - marginX}
                    y2={y + 28}
                    stroke="transparent"
                  />
                )}
              </g>
            );
          })}

          {/* Self-similarity arrows between consecutive levels */}
          {Array.from({ length: endShowLevel - startShowLevel }, (_, i) => {
            const rowIndex = i;
            const y1 = marginTop + rowIndex * rowHeight + 24;
            const y2 = marginTop + (rowIndex + 1) * rowHeight;
            const midX = svgWidth / 2;
            return (
              <g key={`arrow-${i}`}>
                <line
                  x1={midX}
                  y1={y1 + 2}
                  x2={midX}
                  y2={y2 - 2}
                  stroke="currentColor"
                  className="text-gray-300 dark:text-gray-600"
                  strokeWidth={1}
                  strokeDasharray="3,3"
                />
                <polygon
                  points={`${midX - 3},${y2 - 5} ${midX + 3},${y2 - 5} ${midX},${y2 - 1}`}
                  fill="currentColor"
                  className="text-gray-300 dark:text-gray-600"
                />
              </g>
            );
          })}

          {/* Bottom annotation */}
          <text
            x={svgWidth / 2}
            y={svgHeight - 10}
            textAnchor="middle"
            className="text-[11px] fill-gray-500 dark:fill-gray-400"
          >
            {prime === 2
              ? 'Binary Cantor-like subdivision: each interval splits into 2'
              : prime === 3
                ? 'Ternary subdivision: like the classic Cantor set, but keeping all 3 pieces'
                : 'Quinary subdivision: each interval splits into 5 equal parts'}
          </text>
        </svg>
      </div>

      {/* Info */}
      <div className="mt-4 text-sm text-muted-foreground">
        <span className="font-medium">Structure:</span> At each level, every interval splits into{' '}
        <span className="font-mono text-module">{prime}</span> equal parts.
        After infinitely many subdivisions, the limiting set is homeomorphic to the {prime}-adic
        integers <span className="font-mono">Z</span>
        <sub>{prime}</sub>.
      </div>

      <p className="mt-3 text-xs text-gray-500 dark:text-gray-500 italic">
        Click an interval at the deepest level to zoom into it, revealing self-similar structure.
        Use the Zoom In / Zoom Out buttons to add or remove levels.
      </p>
    </div>
  );
}
