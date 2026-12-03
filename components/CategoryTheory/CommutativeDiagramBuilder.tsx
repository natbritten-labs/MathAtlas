'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface DiagramPreset {
  name: string;
  objects: { id: string; x: number; y: number }[];
  arrows: { from: string; to: string; label: string }[];
  paths: { route: string[]; label: string }[];
  commutes: boolean;
}

const PRESETS: DiagramPreset[] = [
  {
    name: 'Triangle (Commutes)',
    objects: [
      { id: 'A', x: 60, y: 40 },
      { id: 'B', x: 300, y: 40 },
      { id: 'C', x: 180, y: 200 },
    ],
    arrows: [
      { from: 'A', to: 'B', label: 'f' },
      { from: 'B', to: 'C', label: 'g' },
      { from: 'A', to: 'C', label: 'h' },
    ],
    paths: [
      { route: ['A', 'B', 'C'], label: 'g ∘ f' },
      { route: ['A', 'C'], label: 'h' },
    ],
    commutes: true,
  },
  {
    name: 'Square (Commutes)',
    objects: [
      { id: 'A', x: 60, y: 40 },
      { id: 'B', x: 300, y: 40 },
      { id: 'C', x: 60, y: 200 },
      { id: 'D', x: 300, y: 200 },
    ],
    arrows: [
      { from: 'A', to: 'B', label: 'f' },
      { from: 'A', to: 'C', label: 'g' },
      { from: 'B', to: 'D', label: 'h' },
      { from: 'C', to: 'D', label: 'k' },
    ],
    paths: [
      { route: ['A', 'B', 'D'], label: 'h ∘ f' },
      { route: ['A', 'C', 'D'], label: 'k ∘ g' },
    ],
    commutes: true,
  },
  {
    name: 'Triangle (Non-commuting)',
    objects: [
      { id: 'X', x: 60, y: 40 },
      { id: 'Y', x: 300, y: 40 },
      { id: 'Z', x: 180, y: 200 },
    ],
    arrows: [
      { from: 'X', to: 'Y', label: 'f' },
      { from: 'Y', to: 'Z', label: 'g' },
      { from: 'X', to: 'Z', label: 'h' },
    ],
    paths: [
      { route: ['X', 'Y', 'Z'], label: 'g ∘ f' },
      { route: ['X', 'Z'], label: 'h' },
    ],
    commutes: false,
  },
];

/**
 * Demo 4: Commutative Diagram Builder
 * Build diagrams, check if two paths compose to the same morphism
 */
export function CommutativeDiagramBuilder() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [selectedPath, setSelectedPath] = useState(0);
  const preset = PRESETS[presetIdx];

  const getObj = (id: string) => preset.objects.find(o => o.id === id);

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={presetIdx === i}
            onPressedChange={() => { setPresetIdx(i); setSelectedPath(0); }}
            size="default"
            key={i}
          >
            {p.name}
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 380 250" className="w-full h-auto">
          <defs>
            <marker id="cdArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="cdArrowHL" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
          </defs>

          {/* Arrows */}
          {preset.arrows.map((a, i) => {
            const from = getObj(a.from);
            const to = getObj(a.to);
            if (!from || !to) return null;
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.hypot(dx, dy);
            const nx = dx / len;
            const ny = dy / len;
            const x1 = from.x + nx * 22;
            const y1 = from.y + ny * 22;
            const x2 = to.x - nx * 22;
            const y2 = to.y - ny * 22;

            // Check if this arrow is in the selected path
            const path = preset.paths[selectedPath];
            const isInPath = path && path.route.some((r, ri) =>
              ri < path.route.length - 1 && r === a.from && path.route[ri + 1] === a.to
            );

            return (
              <g key={i}>
                <line x1={x1} y1={y1} x2={x2} y2={y2}
                  className={isInPath ? 'stroke-amber-500' : 'stroke-indigo-400'}
                  strokeWidth={isInPath ? 3 : 2}
                  markerEnd={isInPath ? 'url(#cdArrowHL)' : 'url(#cdArrow)'} />
                <text x={(x1 + x2) / 2 - ny * 12} y={(y1 + y2) / 2 + nx * 12}
                  textAnchor="middle"
                  className={`text-[11px] font-semibold italic ${isInPath ? 'fill-amber-600 dark:fill-amber-400' : 'fill-indigo-600 dark:fill-indigo-300'}`}>
                  {a.label}
                </text>
              </g>
            );
          })}

          {/* Objects */}
          {preset.objects.map(o => (
            <g key={o.id}>
              <circle cx={o.x} cy={o.y} r={20} className="fill-indigo-500 stroke-indigo-700" strokeWidth="2" />
              <text x={o.x} y={o.y + 6} textAnchor="middle" className="fill-white text-sm font-bold">{o.id}</text>
            </g>
          ))}
        </svg>
      </div>

      {/* Path Selector */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <span className="text-sm font-medium text-foreground/80 py-2">Paths:</span>
        {preset.paths.map((p, i) => (
          <ToggleButton
            pressed={selectedPath === i}
            onPressedChange={() => setSelectedPath(i)}
            tone="amber"
            size="default"
            key={i}
            className="font-mono"
          >
            {p.route.join(' → ')} = {p.label}
          </ToggleButton>
        ))}
      </div>

      {/* Commutativity Check */}
      <div className={`text-center p-3 rounded-lg border mb-4 ${
        preset.commutes
          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
          : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      }`}>
        <span className={`font-semibold ${
          preset.commutes
            ? 'text-green-700 dark:text-green-300'
            : 'text-red-700 dark:text-red-300'
        }`}>
          {preset.commutes
            ? `Diagram commutes! ${preset.paths.map(p => p.label).join(' = ')}`
            : `Does NOT commute: ${preset.paths.map(p => p.label).join(' ≠ ')}`}
        </span>
      </div>

    </div>
  );
}
