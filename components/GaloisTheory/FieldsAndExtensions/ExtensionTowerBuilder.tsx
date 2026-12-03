'use client';

import React, { useState, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface AdjoinOption {
  id: string;
  label: string;
  /** Degree of extension this element introduces */
  degree: number;
}

const ADJOIN_OPTIONS: AdjoinOption[] = [
  { id: 'sqrt2', label: '√2', degree: 2 },
  { id: 'sqrt3', label: '√3', degree: 2 },
  { id: 'cbrt2', label: '∛2', degree: 3 },
  { id: 'i', label: 'i', degree: 2 },
];

interface TowerLevel {
  fieldLabel: string;
  adjoined: string[];
  degreeOverPrev: number;
  totalDegree: number;
}

function computeTower(adjoinedIds: string[]): TowerLevel[] {
  const levels: TowerLevel[] = [
    { fieldLabel: 'Q', adjoined: [], degreeOverPrev: 1, totalDegree: 1 },
  ];

  let totalDeg = 1;
  const currentAdjoined: string[] = [];

  for (const id of adjoinedIds) {
    const option = ADJOIN_OPTIONS.find((o) => o.id === id);
    if (!option) continue;

    // Compute the actual degree of this extension step
    let stepDeg = option.degree;

    // Handle dependencies: sqrt(2) is in Q(cbrt(2))? No, but handle if
    // the element is already in the current field.
    // sqrt(2) from cbrt(2)? No -- they are independent.
    // But if sqrt(2) is already adjoined, adjoining it again gives degree 1.
    if (currentAdjoined.includes(id)) {
      stepDeg = 1;
    }

    // Special case: if we have cbrt(2) and adjoin sqrt(2), or vice versa,
    // they are algebraically independent so full degree applies.
    // If we already have sqrt(2) and sqrt(3), adjoining sqrt(6) would be trivial,
    // but we don't have sqrt(6) as an option, so no special handling needed.

    currentAdjoined.push(id);
    totalDeg *= stepDeg;

    const fieldParts = currentAdjoined.map(
      (aid) => ADJOIN_OPTIONS.find((o) => o.id === aid)?.label ?? aid
    );
    const fieldLabel = `Q(${fieldParts.join(', ')})`;

    levels.push({
      fieldLabel,
      adjoined: [...currentAdjoined],
      degreeOverPrev: stepDeg,
      totalDegree: totalDeg,
    });
  }

  return levels;
}

export function ExtensionTowerBuilder() {
  const [adjoinedIds, setAdjoinedIds] = useState<string[]>([]);

  const tower = useMemo(() => computeTower(adjoinedIds), [adjoinedIds]);

  const adjoin = (id: string) => {
    if (adjoinedIds.includes(id)) return;
    setAdjoinedIds((prev) => [...prev, id]);
  };

  const reset = () => {
    setAdjoinedIds([]);
  };

  const removeLast = () => {
    setAdjoinedIds((prev) => prev.slice(0, -1));
  };

  // SVG dimensions
  const levelHeight = 80;
  const boxWidth = 200;
  const boxHeight = 40;
  const svgWidth = 340;
  const svgHeight = Math.max(200, tower.length * levelHeight + 40);

  // Tower drawn bottom-up: index 0 (Q) at bottom
  const getY = (levelIdx: number) =>
    svgHeight - 30 - levelIdx * levelHeight - boxHeight / 2;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <p className="text-xs text-muted-foreground mb-3">
          Build a tower of field extensions starting from Q. Click elements to adjoin them and watch the tower grow.
        </p>
        <div className="flex flex-wrap gap-2">
          {ADJOIN_OPTIONS.map((opt) => {
            const alreadyAdjoined = adjoinedIds.includes(opt.id);
            return (
              <ToggleButton
                pressed={alreadyAdjoined}
                onPressedChange={() => adjoin(opt.id)}
                key={opt.id}
                disabled={alreadyAdjoined}
              >
                Adjoin {opt.label}
              </ToggleButton>
            );
          })}
        </div>
      </div>

      <div className="p-4 flex justify-center overflow-x-auto">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="transition-all duration-500"
        >
          {/* Draw edges (bottom to top) */}
          {tower.map((level, idx) => {
            if (idx === 0) return null;
            const y1 = getY(idx - 1);
            const y2 = getY(idx) + boxHeight;
            const cx = svgWidth / 2;
            return (
              <g key={`edge-${idx}`}>
                <line
                  x1={cx}
                  y1={y1}
                  x2={cx}
                  y2={y2}
                  stroke="currentColor"
                  className="text-purple-400 dark:text-purple-500"
                  strokeWidth={2}
                  strokeDasharray={level.degreeOverPrev === 1 ? '4,4' : 'none'}
                />
                {/* Degree label */}
                <rect
                  x={cx + 20}
                  y={(y1 + y2) / 2 - 10}
                  width={60}
                  height={20}
                  rx={10}
                  className="fill-purple-100 dark:fill-purple-900/40 stroke-purple-300 dark:stroke-purple-700"
                  strokeWidth={1}
                />
                <text
                  x={cx + 50}
                  y={(y1 + y2) / 2 + 4}
                  textAnchor="middle"
                  className="fill-purple-700 dark:fill-purple-300 text-xs font-semibold"
                  style={{ fontSize: '11px' }}
                >
                  deg {level.degreeOverPrev}
                </text>
              </g>
            );
          })}

          {/* Draw field boxes (bottom to top) */}
          {tower.map((level, idx) => {
            const y = getY(idx);
            const x = svgWidth / 2 - boxWidth / 2;
            const isTop = idx === tower.length - 1 && idx > 0;
            const isBase = idx === 0;
            return (
              <g key={`level-${idx}`}>
                <rect
                  x={x}
                  y={y}
                  width={boxWidth}
                  height={boxHeight}
                  rx={8}
                  className={
                    isTop
                      ? 'fill-purple-100 dark:fill-purple-900/40 stroke-purple-400 dark:stroke-purple-600'
                      : isBase
                        ? 'fill-gray-100 dark:fill-gray-700 stroke-gray-300 dark:stroke-gray-600'
                        : 'fill-white dark:fill-gray-800 stroke-gray-300 dark:stroke-gray-600'
                  }
                  strokeWidth={isTop ? 2 : 1}
                />
                <text
                  x={svgWidth / 2}
                  y={y + boxHeight / 2 + 4}
                  textAnchor="middle"
                  className={`text-sm font-mono ${
                    isTop
                      ? 'fill-purple-800 dark:fill-purple-200 font-semibold'
                      : 'fill-gray-700 dark:fill-gray-300'
                  }`}
                  style={{ fontSize: '13px' }}
                >
                  {level.fieldLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="p-4 border-t border-border flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {tower.length > 1 ? (
            <span>
              <span className="text-muted-foreground">Total degree </span>
              <span className="font-mono font-semibold text-foreground/80">
                [{tower[tower.length - 1].fieldLabel} : Q]
              </span>
              <span className="text-muted-foreground"> = </span>
              {tower.length > 2 && (
                <span className="font-mono text-muted-foreground">
                  {tower
                    .slice(1)
                    .map((l) => l.degreeOverPrev)
                    .join(' * ')}{' '}
                  ={' '}
                </span>
              )}
              <span className="font-mono font-semibold text-module">
                {tower[tower.length - 1].totalDegree}
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">Click an element to start building</span>
          )}
        </div>
        <div className="flex gap-2">
          {adjoinedIds.length > 0 && (
            <ActionButton onClick={removeLast}>
              Undo
            </ActionButton>
          )}
          <ActionButton onClick={reset}>
            Reset
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
