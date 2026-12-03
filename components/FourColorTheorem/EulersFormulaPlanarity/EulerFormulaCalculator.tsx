'use client';

import React, { useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Vertex {
  x: number;
  y: number;
  label: string;
}

interface Edge {
  from: number;
  to: number;
}

interface Face {
  color: string;
  path: string;
  label: string;
}

interface PresetGraph {
  name: string;
  description: string;
  vertices: Vertex[];
  edges: Edge[];
  faces: Face[];
}

const FACE_COLORS = [
  'rgba(59, 130, 246, 0.15)',
  'rgba(234, 179, 8, 0.15)',
  'rgba(239, 68, 68, 0.15)',
  'rgba(34, 197, 94, 0.15)',
  'rgba(168, 85, 247, 0.15)',
  'rgba(249, 115, 22, 0.15)',
  'rgba(236, 72, 153, 0.15)',
  'rgba(20, 184, 166, 0.15)',
];

const PRESETS: PresetGraph[] = [
  {
    name: 'Triangle (K3)',
    description: '3 vertices, 3 edges, 2 faces',
    vertices: [
      { x: 250, y: 60, label: 'A' },
      { x: 120, y: 280, label: 'B' },
      { x: 380, y: 280, label: 'C' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 0, to: 2 },
    ],
    faces: [
      {
        color: FACE_COLORS[0],
        path: 'M250,60 L120,280 L380,280 Z',
        label: 'F1',
      },
      {
        color: FACE_COLORS[1],
        path: 'M0,0 L500,0 L500,340 L0,340 Z M250,60 L380,280 L120,280 Z',
        label: 'F2 (outer)',
      },
    ],
  },
  {
    name: 'Square (C4)',
    description: '4 vertices, 4 edges, 2 faces',
    vertices: [
      { x: 140, y: 80, label: 'A' },
      { x: 360, y: 80, label: 'B' },
      { x: 360, y: 260, label: 'C' },
      { x: 140, y: 260, label: 'D' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 0 },
    ],
    faces: [
      {
        color: FACE_COLORS[0],
        path: 'M140,80 L360,80 L360,260 L140,260 Z',
        label: 'F1',
      },
      {
        color: FACE_COLORS[1],
        path: 'M0,0 L500,0 L500,340 L0,340 Z M140,80 L140,260 L360,260 L360,80 Z',
        label: 'F2 (outer)',
      },
    ],
  },
  {
    name: 'Complete Graph K4',
    description: '4 vertices, 6 edges, 4 faces',
    vertices: [
      { x: 250, y: 50, label: 'A' },
      { x: 100, y: 280, label: 'B' },
      { x: 400, y: 280, label: 'C' },
      { x: 250, y: 180, label: 'D' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 2, to: 3 },
    ],
    faces: [
      {
        color: FACE_COLORS[0],
        path: 'M250,50 L100,280 L250,180 Z',
        label: 'F1',
      },
      {
        color: FACE_COLORS[1],
        path: 'M250,50 L250,180 L400,280 Z',
        label: 'F2',
      },
      {
        color: FACE_COLORS[2],
        path: 'M100,280 L400,280 L250,180 Z',
        label: 'F3',
      },
      {
        color: FACE_COLORS[3],
        path: 'M0,0 L500,0 L500,340 L0,340 Z M250,50 L400,280 L100,280 Z',
        label: 'F4 (outer)',
      },
    ],
  },
  {
    name: 'Cube Graph (Q3)',
    description: '8 vertices, 12 edges, 6 faces',
    vertices: [
      { x: 180, y: 60, label: '1' },
      { x: 320, y: 60, label: '2' },
      { x: 380, y: 140, label: '3' },
      { x: 380, y: 240, label: '4' },
      { x: 320, y: 300, label: '5' },
      { x: 180, y: 300, label: '6' },
      { x: 120, y: 240, label: '7' },
      { x: 120, y: 140, label: '8' },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 5, to: 6 },
      { from: 6, to: 7 },
      { from: 7, to: 0 },
      { from: 0, to: 5 },
      { from: 1, to: 4 },
      { from: 2, to: 7 },
      { from: 3, to: 6 },
    ],
    faces: [
      {
        color: FACE_COLORS[0],
        path: 'M180,60 L320,60 L320,300 L180,300 Z',
        label: 'F1',
      },
      {
        color: FACE_COLORS[1],
        path: 'M320,60 L380,140 L380,240 L320,300 Z',
        label: 'F2',
      },
      {
        color: FACE_COLORS[2],
        path: 'M180,60 L180,300 L120,240 L120,140 Z',
        label: 'F3',
      },
      {
        color: FACE_COLORS[3],
        path: 'M180,60 L320,60 L380,140 L120,140 Z',
        label: 'F4',
      },
      {
        color: FACE_COLORS[4],
        path: 'M120,240 L180,300 L320,300 L380,240 Z',
        label: 'F5',
      },
      {
        color: FACE_COLORS[5],
        path: 'M0,0 L500,0 L500,340 L0,340 Z M180,60 L120,140 L120,240 L180,300 L320,300 L380,240 L380,140 L320,60 Z',
        label: 'F6 (outer)',
      },
    ],
  },
];

export function EulerFormulaCalculator() {
  const [presetIndex, setPresetIndex] = useState(0);
  const [showFaces, setShowFaces] = useState(true);

  const preset = PRESETS[presetIndex];
  const V = preset.vertices.length;
  const E = preset.edges.length;
  const F = preset.faces.length;
  const eulerValue = V - E + F;

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Preset selector */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span className="text-sm font-medium text-foreground/80">
          Graph:
        </span>
        {PRESETS.map((p, idx) => (
          <ToggleButton
            pressed={presetIndex === idx}
            onPressedChange={() => setPresetIndex(idx)}
            size="default"
            key={p.name}
          >
            {p.name}
          </ToggleButton>
        ))}
        <ActionButton onClick={() => setShowFaces(!showFaces)} size="default" className="ml-auto">
          {showFaces ? 'Hide Faces' : 'Show Faces'}
        </ActionButton>
      </div>

      {/* Euler formula display */}
      <div className="mb-4 p-4 bg-primary/10 border border-primary/30 rounded-lg text-center">
        <div className="text-sm text-muted-foreground mb-1">
          {preset.description}
        </div>
        <div className="text-2xl md:text-3xl font-mono font-bold text-module">
          V - E + F = {V} - {E} + {F} ={' '}
          <span
            className={
              eulerValue === 2
                ? 'text-green-600 dark:text-green-400'
                : 'text-red-600 dark:text-red-400'
            }
          >
            {eulerValue}
          </span>
        </div>
        {eulerValue === 2 && (
          <div className="text-sm text-green-600 dark:text-green-400 mt-1 font-medium">
            Euler&apos;s formula confirmed!
          </div>
        )}
      </div>

      {/* Counters */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-2xl font-bold text-module">
            {V}
          </div>
          <div className="text-xs text-muted-foreground">
            Vertices (V)
          </div>
        </div>
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-2xl font-bold text-module">
            {E}
          </div>
          <div className="text-xs text-muted-foreground">
            Edges (E)
          </div>
        </div>
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-2xl font-bold text-module">
            {F}
          </div>
          <div className="text-xs text-muted-foreground">
            Faces (F)
          </div>
        </div>
      </div>

      {/* SVG Graph */}
      <div className="w-full overflow-hidden rounded-lg border border-border">
        <svg viewBox="0 0 500 340" className="w-full h-auto bg-card">
          {/* Faces */}
          {showFaces &&
            preset.faces.map((face, idx) => (
              <path
                key={`face-${idx}`}
                d={face.path}
                fill={face.color}
                fillRule="evenodd"
                stroke="none"
              />
            ))}

          {/* Edges */}
          {preset.edges.map((edge, idx) => (
            <line
              key={`edge-${idx}`}
              x1={preset.vertices[edge.from].x}
              y1={preset.vertices[edge.from].y}
              x2={preset.vertices[edge.to].x}
              y2={preset.vertices[edge.to].y}
              stroke="#6b7280"
              strokeWidth={2}
              className="dark:stroke-gray-400"
            />
          ))}

          {/* Vertices */}
          {preset.vertices.map((v, idx) => (
            <g key={`vertex-${idx}`}>
              <circle
                cx={v.x}
                cy={v.y}
                r={16}
                fill="#3b82f6"
                stroke="#1d4ed8"
                strokeWidth={2}
              />
              <text
                x={v.x}
                y={v.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="text-xs font-bold pointer-events-none select-none"
                fill="white"
              >
                {v.label}
              </text>
            </g>
          ))}

          {/* Face labels */}
          {showFaces &&
            preset.faces.map((face, idx) => {
              const isOuter = face.label.includes('outer');
              const lx = isOuter ? 30 : getFaceLabelPosition(face, preset, idx).x;
              const ly = isOuter ? 25 : getFaceLabelPosition(face, preset, idx).y;
              return (
                <text
                  key={`flabel-${idx}`}
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-[10px] font-medium pointer-events-none select-none"
                  fill="#6b7280"
                >
                  {face.label}
                </text>
              );
            })}
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Cycle through the preset graphs to see Euler&apos;s formula V - E + F = 2 hold
        for each connected planar graph. Toggle face highlighting to see how the edges
        divide the plane into regions.
      </p>
    </div>
  );
}

function getFaceLabelPosition(
  face: Face,
  _preset: PresetGraph,
  _idx: number
): { x: number; y: number } {
  // Parse the path to find a centroid for non-outer faces
  const coords: { x: number; y: number }[] = [];
  const matches = face.path.matchAll(/([ML])\s*([\d.]+),([\d.]+)/g);
  for (const m of matches) {
    coords.push({ x: parseFloat(m[2]), y: parseFloat(m[3]) });
  }
  if (coords.length === 0) {
    return { x: 250, y: 170 };
  }
  const cx = coords.reduce((s, c) => s + c.x, 0) / coords.length;
  const cy = coords.reduce((s, c) => s + c.y, 0) / coords.length;
  return { x: cx, y: cy };
}
