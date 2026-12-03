'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Region {
  id: string;
  path: string;
  color: string;
  center: { x: number; y: number };
  neighbors: string[];
}

interface DualEdge {
  from: string;
  to: string;
}

type PresetName = 'simple' | 'southwest' | 'hexagonal';

const SIMPLE_REGIONS: Region[] = [
  {
    id: 'A',
    path: 'M 50 50 L 200 50 L 200 150 L 50 150 Z',
    color: '#fde68a',
    center: { x: 125, y: 100 },
    neighbors: ['B', 'C', 'D'],
  },
  {
    id: 'B',
    path: 'M 200 50 L 350 50 L 350 150 L 200 150 Z',
    color: '#bbf7d0',
    center: { x: 275, y: 100 },
    neighbors: ['A', 'D', 'E'],
  },
  {
    id: 'C',
    path: 'M 50 150 L 200 150 L 150 270 L 50 270 Z',
    color: '#bfdbfe',
    center: { x: 112, y: 210 },
    neighbors: ['A', 'D', 'F'],
  },
  {
    id: 'D',
    path: 'M 200 150 L 350 150 L 300 270 L 150 270 Z',
    color: '#fecaca',
    center: { x: 250, y: 210 },
    neighbors: ['A', 'B', 'C', 'E', 'F'],
  },
  {
    id: 'E',
    path: 'M 350 50 L 450 50 L 450 270 L 300 270 L 350 150 Z',
    color: '#e9d5ff',
    center: { x: 400, y: 160 },
    neighbors: ['B', 'D', 'F'],
  },
  {
    id: 'F',
    path: 'M 50 270 L 150 270 L 300 270 L 450 270 L 450 370 L 50 370 Z',
    color: '#fed7aa',
    center: { x: 250, y: 320 },
    neighbors: ['C', 'D', 'E'],
  },
];

const SOUTHWEST_REGIONS: Region[] = [
  {
    id: 'CA',
    path: 'M 50 50 L 130 50 L 130 200 L 100 280 L 50 280 Z',
    color: '#fde68a',
    center: { x: 90, y: 165 },
    neighbors: ['NV', 'AZ'],
  },
  {
    id: 'NV',
    path: 'M 130 50 L 230 50 L 210 200 L 130 200 Z',
    color: '#bbf7d0',
    center: { x: 175, y: 125 },
    neighbors: ['CA', 'AZ', 'UT'],
  },
  {
    id: 'UT',
    path: 'M 230 50 L 340 50 L 340 170 L 210 170 L 210 200 Z',
    color: '#bfdbfe',
    center: { x: 275, y: 110 },
    neighbors: ['NV', 'AZ', 'CO', 'NM'],
  },
  {
    id: 'CO',
    path: 'M 340 50 L 460 50 L 460 170 L 340 170 Z',
    color: '#fecaca',
    center: { x: 400, y: 110 },
    neighbors: ['UT', 'NM'],
  },
  {
    id: 'AZ',
    path: 'M 100 280 L 130 200 L 210 200 L 210 170 L 270 170 L 270 370 L 100 370 Z',
    color: '#e9d5ff',
    center: { x: 180, y: 280 },
    neighbors: ['CA', 'NV', 'UT', 'NM'],
  },
  {
    id: 'NM',
    path: 'M 270 170 L 340 170 L 460 170 L 460 370 L 270 370 Z',
    color: '#fed7aa',
    center: { x: 365, y: 270 },
    neighbors: ['UT', 'CO', 'AZ'],
  },
];

const HEX_SIZE = 52;
const HEX_CX = 250;
const HEX_CY = 200;

function hexCorner(cx: number, cy: number, size: number, i: number) {
  const angle = (Math.PI / 180) * (60 * i - 30);
  return { x: cx + size * Math.cos(angle), y: cy + size * Math.sin(angle) };
}

function hexPath(cx: number, cy: number, size: number) {
  const points = Array.from({ length: 6 }, (_, i) => hexCorner(cx, cy, size, i));
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
}

const hexOffsets: { dx: number; dy: number }[] = [
  { dx: 0, dy: 0 },
  { dx: 1.5 * HEX_SIZE, dy: -HEX_SIZE * Math.sqrt(3) / 2 },
  { dx: 1.5 * HEX_SIZE, dy: HEX_SIZE * Math.sqrt(3) / 2 },
  { dx: 0, dy: HEX_SIZE * Math.sqrt(3) },
  { dx: -1.5 * HEX_SIZE, dy: HEX_SIZE * Math.sqrt(3) / 2 },
  { dx: -1.5 * HEX_SIZE, dy: -HEX_SIZE * Math.sqrt(3) / 2 },
  { dx: 0, dy: -HEX_SIZE * Math.sqrt(3) },
];

const hexColors = ['#fde68a', '#bbf7d0', '#bfdbfe', '#fecaca', '#e9d5ff', '#fed7aa', '#fbcfe8'];
const hexIds = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7'];
const hexNeighborMap: Record<string, string[]> = {
  H1: ['H2', 'H3', 'H4', 'H5', 'H6', 'H7'],
  H2: ['H1', 'H3', 'H7'],
  H3: ['H1', 'H2', 'H4'],
  H4: ['H1', 'H3', 'H5'],
  H5: ['H1', 'H4', 'H6'],
  H6: ['H1', 'H5', 'H7'],
  H7: ['H1', 'H6', 'H2'],
};

const HEXAGONAL_REGIONS: Region[] = hexOffsets.map((offset, i) => ({
  id: hexIds[i],
  path: hexPath(HEX_CX + offset.dx, HEX_CY + offset.dy, HEX_SIZE * 0.96),
  color: hexColors[i],
  center: { x: HEX_CX + offset.dx, y: HEX_CY + offset.dy },
  neighbors: hexNeighborMap[hexIds[i]],
}));

const PRESETS: Record<PresetName, { label: string; regions: Region[] }> = {
  simple: { label: 'Simple', regions: SIMPLE_REGIONS },
  southwest: { label: 'US Southwest', regions: SOUTHWEST_REGIONS },
  hexagonal: { label: 'Hexagonal', regions: HEXAGONAL_REGIONS },
};

function getEdges(regions: Region[]): DualEdge[] {
  const edges: DualEdge[] = [];
  const seen = new Set<string>();
  for (const region of regions) {
    for (const neighbor of region.neighbors) {
      const key = [region.id, neighbor].sort().join('-');
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ from: region.id, to: neighbor });
      }
    }
  }
  return edges;
}

type BuildPhase = 'idle' | 'vertices' | 'edges' | 'done';

export function DualGraphBuilder() {
  const [preset, setPreset] = useState<PresetName>('simple');
  const [phase, setPhase] = useState<BuildPhase>('idle');
  const [visibleVertices, setVisibleVertices] = useState<Set<string>>(new Set());
  const [visibleEdges, setVisibleEdges] = useState<Set<string>>(new Set());
  const animRef = useRef<number | null>(null);

  const regions = PRESETS[preset].regions;
  const edges = getEdges(regions);

  const reset = useCallback(() => {
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    setPhase('idle');
    setVisibleVertices(new Set());
    setVisibleEdges(new Set());
  }, []);

  useEffect(() => {
    reset();
  }, [preset, reset]);

  const buildDualGraph = useCallback(() => {
    reset();
    setPhase('vertices');

    let vertexIdx = 0;
    const vertexIds = regions.map((r) => r.id);
    const edgeKeys = edges.map((e) => [e.from, e.to].sort().join('-'));

    function animateVertices() {
      if (vertexIdx < vertexIds.length) {
        setVisibleVertices((prev) => new Set([...prev, vertexIds[vertexIdx]]));
        vertexIdx++;
        animRef.current = requestAnimationFrame(() => {
          setTimeout(animateVertices, 300);
        });
      } else {
        setPhase('edges');
        let edgeIdx = 0;
        function animateEdges() {
          if (edgeIdx < edgeKeys.length) {
            setVisibleEdges((prev) => new Set([...prev, edgeKeys[edgeIdx]]));
            edgeIdx++;
            animRef.current = requestAnimationFrame(() => {
              setTimeout(animateEdges, 200);
            });
          } else {
            setPhase('done');
          }
        }
        animateEdges();
      }
    }
    setTimeout(animateVertices, 100);
  }, [regions, edges, reset]);

  const regionMap = new Map(regions.map((r) => [r.id, r]));

  return (
    <div className="bg-card rounded-lg border border-border p-4 sm:p-6">
      {/* Preset Selector */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-sm font-medium text-foreground/80">Map:</span>
        {(Object.keys(PRESETS) as PresetName[]).map((key) => (
          <ToggleButton
            pressed={preset === key}
            onPressedChange={() => setPreset(key)}
            size="default"
            key={key}
          >
            {PRESETS[key].label}
          </ToggleButton>
        ))}
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full overflow-hidden rounded-lg border border-border bg-muted/50">
        <svg
          viewBox="0 0 500 400"
          className="w-full h-auto"
          style={{ maxHeight: '420px' }}
        >
          {/* Map regions */}
          {regions.map((region) => (
            <path
              key={region.id}
              d={region.path}
              fill={region.color}
              stroke="#6b7280"
              strokeWidth="1.5"
              opacity="0.7"
            />
          ))}

          {/* Region labels */}
          {regions.map((region) => (
            <text
              key={`label-${region.id}`}
              x={region.center.x}
              y={region.center.y + 4}
              textAnchor="middle"
              className="text-xs font-medium fill-gray-500 dark:fill-gray-400 select-none"
              style={{ fontSize: '11px' }}
            >
              {region.id}
            </text>
          ))}

          {/* Dual graph edges */}
          {edges.map((edge) => {
            const key = [edge.from, edge.to].sort().join('-');
            const fromRegion = regionMap.get(edge.from);
            const toRegion = regionMap.get(edge.to);
            if (!fromRegion || !toRegion || !visibleEdges.has(key)) return null;
            return (
              <line
                key={`edge-${key}`}
                x1={fromRegion.center.x}
                y1={fromRegion.center.y}
                x2={toRegion.center.x}
                y2={toRegion.center.y}
                stroke="#2563eb"
                strokeWidth="2"
                opacity="0.8"
                style={{
                  transition: 'opacity 0.3s ease-in',
                }}
              />
            );
          })}

          {/* Dual graph vertices */}
          {regions.map((region) => {
            if (!visibleVertices.has(region.id)) return null;
            return (
              <g key={`vertex-${region.id}`}>
                <circle
                  cx={region.center.x}
                  cy={region.center.y}
                  r="8"
                  fill="#2563eb"
                  stroke="white"
                  strokeWidth="2"
                  style={{
                    transition: 'r 0.3s ease-out, opacity 0.3s ease-in',
                  }}
                />
                <text
                  x={region.center.x}
                  y={region.center.y + 3.5}
                  textAnchor="middle"
                  className="fill-white select-none"
                  style={{ fontSize: '8px', fontWeight: 600 }}
                >
                  {region.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mt-4">
        <ActionButton primary size="default" onClick={buildDualGraph} disabled={phase !== 'idle'}>
          Build Dual Graph
        </ActionButton>
        <ActionButton onClick={reset} size="default" className="gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
        <span className="text-sm text-muted-foreground">
          {phase === 'idle' && 'Click "Build Dual Graph" to begin'}
          {phase === 'vertices' && 'Placing vertices at region centers...'}
          {phase === 'edges' && 'Drawing edges between adjacent regions...'}
          {phase === 'done' && `Done -- ${regions.length} vertices, ${edges.length} edges`}
        </span>
      </div>
    </div>
  );
}
