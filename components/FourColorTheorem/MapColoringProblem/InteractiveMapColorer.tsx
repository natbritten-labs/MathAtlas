'use client';

import React, { useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Region {
  id: number;
  name: string;
  path: string;
  labelX: number;
  labelY: number;
}

const COLORS = [
  { name: 'Red', value: '#ef4444' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Yellow', value: '#eab308' },
];

const REGIONS: Region[] = [
  { id: 0, name: 'A', path: 'M0,0 L150,0 L130,80 L60,100 L0,70 Z', labelX: 65, labelY: 45 },
  { id: 1, name: 'B', path: 'M150,0 L300,0 L280,60 L200,90 L130,80 Z', labelX: 210, labelY: 42 },
  { id: 2, name: 'C', path: 'M300,0 L450,0 L430,70 L350,85 L280,60 Z', labelX: 360, labelY: 40 },
  { id: 3, name: 'D', path: 'M450,0 L600,0 L600,80 L520,95 L430,70 Z', labelX: 515, labelY: 42 },
  { id: 4, name: 'E', path: 'M0,70 L60,100 L80,180 L0,160 Z', labelX: 35, labelY: 125 },
  { id: 5, name: 'F', path: 'M60,100 L130,80 L200,90 L210,170 L150,190 L80,180 Z', labelX: 140, labelY: 140 },
  { id: 6, name: 'G', path: 'M200,90 L280,60 L350,85 L340,170 L270,185 L210,170 Z', labelX: 275, labelY: 130 },
  { id: 7, name: 'H', path: 'M350,85 L430,70 L520,95 L500,175 L420,190 L340,170 Z', labelX: 425, labelY: 135 },
  { id: 8, name: 'I', path: 'M520,95 L600,80 L600,180 L560,190 L500,175 Z', labelX: 555, labelY: 140 },
  { id: 9, name: 'J', path: 'M0,160 L80,180 L150,190 L130,280 L60,300 L0,280 Z', labelX: 65, labelY: 230 },
  { id: 10, name: 'K', path: 'M150,190 L210,170 L270,185 L340,170 L320,270 L240,290 L130,280 Z', labelX: 230, labelY: 235 },
  { id: 11, name: 'L', path: 'M340,170 L420,190 L500,175 L560,190 L600,180 L600,300 L480,290 L380,280 L320,270 Z', labelX: 460, labelY: 240 },
];

// Adjacency list: which regions share a border segment
const ADJACENCY: number[][] = [
  [1, 4, 5],       // A borders B, E, F
  [0, 2, 5, 6],    // B borders A, C, F, G
  [1, 3, 6, 7],    // C borders B, D, G, H
  [2, 7, 8],       // D borders C, H, I
  [0, 5, 9],       // E borders A, F, J
  [0, 1, 4, 6, 9, 10], // F borders A, B, E, G, J, K
  [1, 2, 5, 7, 10, 11], // G borders B, C, F, H, K, L
  [2, 3, 6, 8, 11], // H borders C, D, G, I, L
  [3, 7, 11],      // I borders D, H, L
  [4, 5, 10],      // J borders E, F, K
  [5, 6, 9, 11],   // K borders F, G, J, L
  [6, 7, 8, 10],   // L borders G, H, I, K
];

export function InteractiveMapColorer() {
  const [regionColors, setRegionColors] = useState<(number | null)[]>(
    new Array(REGIONS.length).fill(null)
  );
  const [selectedColor, setSelectedColor] = useState<number>(0);

  const getConflicts = useCallback(
    (colors: (number | null)[]) => {
      const conflicts = new Set<string>();
      for (let i = 0; i < REGIONS.length; i++) {
        if (colors[i] === null) continue;
        for (const neighbor of ADJACENCY[i]) {
          if (colors[neighbor] !== null && colors[i] === colors[neighbor]) {
            const key = [Math.min(i, neighbor), Math.max(i, neighbor)].join('-');
            conflicts.add(key);
          }
        }
      }
      return conflicts;
    },
    []
  );

  const conflicts = getConflicts(regionColors);
  const conflictRegions = new Set<number>();
  conflicts.forEach((key) => {
    const [a, b] = key.split('-').map(Number);
    conflictRegions.add(a);
    conflictRegions.add(b);
  });

  const coloredCount = regionColors.filter((c) => c !== null).length;
  const totalRegions = REGIONS.length;
  const isComplete = coloredCount === totalRegions && conflicts.size === 0;

  const handleRegionClick = (regionId: number) => {
    setRegionColors((prev) => {
      const next = [...prev];
      next[regionId] = selectedColor;
      return next;
    });
  };

  const handleReset = () => {
    setRegionColors(new Array(REGIONS.length).fill(null));
  };

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Color palette */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span className="text-sm font-medium text-foreground/80">
          Pick a color:
        </span>
        {COLORS.map((color, idx) => (
          <button
            key={color.name}
            onClick={() => setSelectedColor(idx)}
            className={`w-8 h-8 rounded-full border-2 transition-transform ${
              selectedColor === idx
                ? 'border-gray-800 dark:border-white scale-110 ring-2 ring-offset-1 ring-gray-400'
                : 'border-border'
            }`}
            style={{ backgroundColor: color.value }}
            aria-label={`Select ${color.name}`}
          />
        ))}
        <ActionButton onClick={handleReset} size="default" className="ml-auto">
          Reset
        </ActionButton>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-6 mb-4 text-sm">
        <span className="text-muted-foreground">
          <strong>{coloredCount}</strong> of <strong>{totalRegions}</strong> regions colored
        </span>
        <span
          className={
            conflicts.size > 0
              ? 'text-red-600 dark:text-red-400 font-semibold'
              : 'text-muted-foreground'
          }
        >
          <strong>{conflicts.size}</strong> conflict{conflicts.size !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Success message */}
      {isComplete && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/30 border border-green-300 dark:border-green-700 rounded-lg text-green-800 dark:text-green-200 text-sm font-medium">
          All regions colored with no conflicts -- you have a valid 4-coloring!
        </div>
      )}

      {/* SVG Map */}
      <div className="w-full overflow-hidden rounded-lg border border-border">
        <svg
          viewBox="0 0 600 300"
          className="w-full h-auto"
          style={{ maxHeight: '400px' }}
        >
          <defs>
            <style>{`
              @keyframes pulse-border {
                0%, 100% { stroke-opacity: 1; }
                50% { stroke-opacity: 0.3; }
              }
              .conflict-region {
                animation: pulse-border 1s ease-in-out infinite;
              }
            `}</style>
          </defs>
          {REGIONS.map((region) => {
            const colorIdx = regionColors[region.id];
            const fillColor =
              colorIdx !== null ? COLORS[colorIdx].value : '#e5e7eb';
            const hasConflict = conflictRegions.has(region.id);

            return (
              <g key={region.id} onClick={() => handleRegionClick(region.id)} className="cursor-pointer">
                <path
                  d={region.path}
                  fill={fillColor}
                  className={`dark:fill-current transition-colors ${hasConflict ? 'conflict-region' : ''}`}
                  style={{
                    fill: fillColor,
                    stroke: hasConflict ? '#dc2626' : '#6b7280',
                    strokeWidth: hasConflict ? 3 : 1.5,
                  }}
                />
                <text
                  x={region.labelX}
                  y={region.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-xs font-bold pointer-events-none select-none"
                  fill={colorIdx !== null ? '#ffffff' : '#374151'}
                  stroke={colorIdx !== null ? 'rgba(0,0,0,0.3)' : 'none'}
                  strokeWidth={colorIdx !== null ? 0.5 : 0}
                >
                  {region.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Click a color above, then click regions on the map. Adjacent regions sharing a border
        will show a conflict (pulsing red border) if they have the same color.
      </p>
    </div>
  );
}
