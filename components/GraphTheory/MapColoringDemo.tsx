'use client';

import React, { useState, useRef, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';

interface Region {
  id: string;
  name: string;
  path: string; // SVG path data
  color: number | null;
  cx: number; // Center x for label
  cy: number; // Center y for label
}

interface Adjacency {
  region1: string;
  region2: string;
}

const COLORS = ['#EF4444', '#3B82F6', '#22C55E', '#F59E0B'];
const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Amber'];

/**
 * Demo 3: Map Coloring (Four Color Theorem)
 * Interactive map coloring demonstration
 */
export function MapColoringDemo() {
  const svgRef = useRef<SVGSVGElement>(null);

  // Simplified abstract map regions
  const [regions, setRegions] = useState<Region[]>([
    {
      id: 'a',
      name: 'Region A',
      path: 'M 50 50 L 150 30 L 180 100 L 120 150 L 40 120 Z',
      color: null,
      cx: 100,
      cy: 90,
    },
    {
      id: 'b',
      name: 'Region B',
      path: 'M 150 30 L 280 20 L 300 90 L 250 120 L 180 100 Z',
      color: null,
      cx: 220,
      cy: 70,
    },
    {
      id: 'c',
      name: 'Region C',
      path: 'M 280 20 L 380 40 L 370 130 L 300 90 Z',
      color: null,
      cx: 330,
      cy: 70,
    },
    {
      id: 'd',
      name: 'Region D',
      path: 'M 180 100 L 250 120 L 280 200 L 200 220 L 120 150 Z',
      color: null,
      cx: 200,
      cy: 160,
    },
    {
      id: 'e',
      name: 'Region E',
      path: 'M 250 120 L 300 90 L 370 130 L 350 220 L 280 200 Z',
      color: null,
      cx: 310,
      cy: 160,
    },
    {
      id: 'f',
      name: 'Region F',
      path: 'M 40 120 L 120 150 L 200 220 L 150 280 L 30 250 Z',
      color: null,
      cx: 110,
      cy: 200,
    },
    {
      id: 'g',
      name: 'Region G',
      path: 'M 200 220 L 280 200 L 350 220 L 320 290 L 220 300 L 150 280 Z',
      color: null,
      cx: 250,
      cy: 250,
    },
  ]);

  // Define which regions are adjacent
  const [adjacencies] = useState<Adjacency[]>([
    { region1: 'a', region2: 'b' },
    { region1: 'a', region2: 'd' },
    { region1: 'a', region2: 'f' },
    { region1: 'b', region2: 'c' },
    { region1: 'b', region2: 'd' },
    { region1: 'b', region2: 'e' },
    { region1: 'c', region2: 'e' },
    { region1: 'd', region2: 'e' },
    { region1: 'd', region2: 'f' },
    { region1: 'd', region2: 'g' },
    { region1: 'e', region2: 'g' },
    { region1: 'f', region2: 'g' },
  ]);

  const [selectedColor, setSelectedColor] = useState(0);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  // Check if two regions are adjacent
  const areAdjacent = useCallback(
    (r1: string, r2: string): boolean => {
      return adjacencies.some(
        (a) =>
          (a.region1 === r1 && a.region2 === r2) ||
          (a.region1 === r2 && a.region2 === r1)
      );
    },
    [adjacencies]
  );

  // Get conflicts
  const getConflicts = useCallback((): Adjacency[] => {
    return adjacencies.filter((a) => {
      const r1 = regions.find((r) => r.id === a.region1);
      const r2 = regions.find((r) => r.id === a.region2);
      return (
        r1?.color !== null &&
        r2?.color !== null &&
        r1?.color === r2?.color
      );
    });
  }, [regions, adjacencies]);

  // Get colors used
  const getColorsUsed = useCallback((): number => {
    const used = new Set(
      regions.filter((r) => r.color !== null).map((r) => r.color)
    );
    return used.size;
  }, [regions]);

  // Check if complete
  const isComplete = useCallback((): boolean => {
    return regions.every((r) => r.color !== null);
  }, [regions]);

  // Color a region
  const colorRegion = (regionId: string) => {
    setRegions(
      regions.map((r) =>
        r.id === regionId ? { ...r, color: selectedColor } : r
      )
    );
  };

  // Clear all colors
  const handleReset = () => {
    setRegions(regions.map((r) => ({ ...r, color: null })));
  };

  const conflicts = getConflicts();
  const colorsUsed = getColorsUsed();
  const complete = isComplete();
  const isValid = conflicts.length === 0;

  return (
    <div>
      {/* Color Palette */}
      <div className="flex items-center justify-center gap-3 mb-6">
        <span className="text-sm text-muted-foreground">Select color:</span>
        {COLORS.map((color, i) => (
          <button
            key={i}
            onClick={() => setSelectedColor(i)}
            className={`w-10 h-10 rounded-lg transition-transform border-2 ${
              selectedColor === i
                ? 'ring-4 ring-offset-2 ring-gray-400 scale-110 border-gray-800'
                : 'border-transparent'
            }`}
            style={{ backgroundColor: color }}
            title={COLOR_NAMES[i]}
          />
        ))}
      </div>

      {/* Map */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950 rounded-lg p-3 border-2 border-violet-200 dark:border-violet-800">
          <svg
            ref={svgRef}
            viewBox="0 0 420 320"
            className="w-full h-auto bg-card rounded cursor-pointer"
          >
            {/* Draw regions */}
            {regions.map((region) => {
              const isHovered = hoveredRegion === region.id;
              const hasConflict = conflicts.some(
                (c) => c.region1 === region.id || c.region2 === region.id
              );
              const isAdjToHovered =
                hoveredRegion && areAdjacent(region.id, hoveredRegion);

              return (
                <g key={region.id}>
                  <path
                    d={region.path}
                    fill={region.color !== null ? COLORS[region.color] : '#E2E8F0'}
                    stroke={
                      hasConflict
                        ? '#EF4444'
                        : isHovered
                          ? '#8B5CF6'
                          : isAdjToHovered
                            ? '#A78BFA'
                            : '#64748B'
                    }
                    strokeWidth={hasConflict ? 4 : isHovered ? 3 : 2}
                    onClick={() => colorRegion(region.id)}
                    onMouseEnter={() => setHoveredRegion(region.id)}
                    onMouseLeave={() => setHoveredRegion(null)}
                    className="cursor-pointer transition-all hover:opacity-90"
                  />
                  <text
                    x={region.cx}
                    y={region.cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={region.color !== null ? '#FFFFFF' : '#374151'}
                    fontSize="14"
                    fontWeight="bold"
                    pointerEvents="none"
                    className="select-none"
                  >
                    {region.name.split(' ')[1]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click a region to color it. Hover to see adjacent regions highlighted.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">
            {regions.filter((r) => r.color !== null).length} / {regions.length}
          </div>
          <div className="text-xs text-muted-foreground">Regions Colored</div>
        </div>
        <div className="p-3 bg-violet-50 dark:bg-violet-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-violet-600 dark:text-violet-400">
            {colorsUsed} / 4
          </div>
          <div className="text-xs text-violet-700 dark:text-violet-300">Colors Used</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            isValid
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-xl font-bold ${
              isValid
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {conflicts.length}
          </div>
          <div className="text-xs text-muted-foreground">Conflicts</div>
        </div>
      </div>

      {/* Result */}
      {complete && isValid && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6 text-center">
          <div className="font-bold text-lg text-emerald-700 dark:text-emerald-300">
            Map successfully colored!
          </div>
          <div className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
            You used {colorsUsed} color{colorsUsed !== 1 ? 's' : ''} with no conflicts
          </div>
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="p-4 bg-red-50 dark:bg-red-900/30 rounded-lg border border-red-200 dark:border-red-800 mb-6 text-center">
          <div className="font-bold text-red-700 dark:text-red-300">
            Conflict detected!
          </div>
          <div className="text-sm text-red-600 dark:text-red-400">
            Adjacent regions have the same color
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex justify-center">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Clear Map
        </button>
      </div>
    </div>
  );
}
