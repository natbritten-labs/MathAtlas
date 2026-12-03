'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Preset {
  id: string;
  name: string;
  domain: number[];
  labels: string[];
  operation: (a: number, b: number) => number;
  opSymbol: string;
  description: string;
}

const PRESETS: Preset[] = [
  {
    id: 'z6',
    name: '(Z/6Z, +)',
    domain: [0, 1, 2, 3, 4, 5],
    labels: ['0', '1', '2', '3', '4', '5'],
    operation: (a, b) => (a + b) % 6,
    opSymbol: '+',
    description: 'Integers modulo 6 under addition',
  },
  {
    id: 'z8',
    name: '(Z/8Z, +)',
    domain: [0, 1, 2, 3, 4, 5, 6, 7],
    labels: ['0', '1', '2', '3', '4', '5', '6', '7'],
    operation: (a, b) => (a + b) % 8,
    opSymbol: '+',
    description: 'Integers modulo 8 under addition',
  },
  {
    id: 'z12',
    name: '(Z/12Z, +)',
    domain: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    labels: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
    operation: (a, b) => (a + b) % 12,
    opSymbol: '+',
    description: 'Integers modulo 12 under addition',
  },
];

const CIRCLE_COLORS = {
  unselected: '#d1d5db',
  selected: '#059669',
  violated: '#ef4444',
  witness: '#f59e0b',
};

export function SubstructureExplorer() {
  const [presetId, setPresetId] = useState('z6');
  const [selectedElements, setSelectedElements] = useState<Set<number>>(new Set([0, 2, 4]));
  const [highlightedPair, setHighlightedPair] = useState<[number, number] | null>(null);

  const preset = PRESETS.find((p) => p.id === presetId)!;

  const handleReset = () => {
    setPresetId('z6');
    setSelectedElements(new Set([0, 2, 4]));
    setHighlightedPair(null);
  };

  const toggleElement = (el: number) => {
    const next = new Set(selectedElements);
    if (next.has(el)) {
      next.delete(el);
    } else {
      next.add(el);
    }
    setSelectedElements(next);
    setHighlightedPair(null);
  };

  const switchPreset = (id: string) => {
    setPresetId(id);
    setSelectedElements(new Set([0]));
    setHighlightedPair(null);
  };

  // Check closure: for every pair (a, b) in subset, is op(a, b) in subset?
  const selectedArr = [...selectedElements].sort((a, b) => a - b);
  const violations: { a: number; b: number; result: number }[] = [];
  for (const a of selectedArr) {
    for (const b of selectedArr) {
      const result = preset.operation(a, b);
      if (!selectedElements.has(result)) {
        violations.push({ a, b, result });
      }
    }
  }

  const isClosed = violations.length === 0 && selectedArr.length > 0;
  const containsIdentity = selectedElements.has(0);

  // Check if every element has an inverse in the subset
  let allInversesPresent = true;
  const missingInverses: { el: number; inv: number }[] = [];
  for (const a of selectedArr) {
    const inv = preset.domain.find((b) => preset.operation(a, b) === 0);
    if (inv !== undefined && !selectedElements.has(inv)) {
      allInversesPresent = false;
      missingInverses.push({ el: a, inv });
    }
  }

  const isSubstructure = isClosed && containsIdentity && allInversesPresent;

  // SVG layout
  const svgW = 340;
  const svgH = 340;
  const cx = svgW / 2;
  const cy = svgH / 2;
  const radius = 130;

  function getPos(index: number) {
    const angle = (2 * Math.PI * index) / preset.domain.length - Math.PI / 2;
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  }

  // Determine which elements are "witnesses" of a violation
  const witnessElements = new Set<number>();
  violations.forEach((v) => witnessElements.add(v.result));

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Substructure Explorer
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Select a subset of elements by clicking on them. The explorer checks whether your
        subset is closed under the group operation and thus forms a substructure (subgroup).
      </p>

      {/* Preset selector */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-1">
          Parent Structure
        </label>
        <div className="flex gap-2">
          {PRESETS.map((p) => (
            <ToggleButton
              pressed={presetId === p.id}
              onPressedChange={() => switchPreset(p.id)}
              size="default"
              key={p.id}
            >
              {p.name}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* SVG visualization */}
      <div className="flex justify-center mb-4">
        <svg width={svgW} height={svgH} className="bg-muted/50 rounded-lg">
          {/* Draw closure violation edges */}
          {highlightedPair && (
            <>
              {(() => {
                const [a, b] = highlightedPair;
                const result = preset.operation(a, b);
                const posA = getPos(a);
                const posB = getPos(b);
                const posR = getPos(result);
                return (
                  <g>
                    <line
                      x1={posA.x} y1={posA.y}
                      x2={posB.x} y2={posB.y}
                      stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 3"
                    />
                    <line
                      x1={(posA.x + posB.x) / 2} y1={(posA.y + posB.y) / 2}
                      x2={posR.x} y2={posR.y}
                      stroke="#ef4444" strokeWidth={2}
                      markerEnd="url(#violation-arrow)"
                    />
                    <defs>
                      <marker id="violation-arrow" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                        <polygon points="0 0, 8 3, 0 6" fill="#ef4444" />
                      </marker>
                    </defs>
                    <text
                      x={(posA.x + posB.x) / 2}
                      y={(posA.y + posB.y) / 2 - 8}
                      textAnchor="middle"
                      className="text-[10px] fill-amber-600 font-semibold"
                    >
                      {preset.labels[a]} {preset.opSymbol} {preset.labels[b]} = {preset.labels[result]}
                    </text>
                  </g>
                );
              })()}
            </>
          )}

          {/* Draw elements */}
          {preset.domain.map((el) => {
            const pos = getPos(el);
            const isSelected = selectedElements.has(el);
            const isWitness = witnessElements.has(el) && !isSelected;

            let fillColor = CIRCLE_COLORS.unselected;
            if (isSelected) fillColor = CIRCLE_COLORS.selected;
            if (isWitness) fillColor = CIRCLE_COLORS.witness;

            return (
              <g
                key={el}
                onClick={() => toggleElement(el)}
                className="cursor-pointer"
              >
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={preset.domain.length > 8 ? 18 : 22}
                  fill={fillColor}
                  opacity={isSelected ? 0.9 : 0.5}
                  stroke={isSelected ? '#047857' : isWitness ? '#d97706' : '#9ca3af'}
                  strokeWidth={isSelected ? 3 : 1.5}
                  className="transition-all duration-200"
                />
                <text
                  x={pos.x}
                  y={pos.y + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`font-bold pointer-events-none ${
                    preset.domain.length > 8 ? 'text-xs' : 'text-sm'
                  } ${isSelected ? 'fill-white' : 'fill-gray-600 dark:fill-gray-300'}`}
                >
                  {preset.labels[el]}
                </text>
              </g>
            );
          })}

          {/* Legend */}
          <g>
            <circle cx={20} cy={svgH - 40} r={6} fill={CIRCLE_COLORS.selected} />
            <text x={32} y={svgH - 37} className="text-[10px] fill-gray-500">Selected</text>
            <circle cx={20} cy={svgH - 22} r={6} fill={CIRCLE_COLORS.unselected} opacity={0.5} />
            <text x={32} y={svgH - 19} className="text-[10px] fill-gray-500">Not selected</text>
            {violations.length > 0 && (
              <>
                <circle cx={120} cy={svgH - 40} r={6} fill={CIRCLE_COLORS.witness} />
                <text x={132} y={svgH - 37} className="text-[10px] fill-gray-500">Missing result</text>
              </>
            )}
          </g>
        </svg>
      </div>

      {/* Selected subset info */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-1">
          Selected Subset S
        </label>
        <div className="font-mono text-sm text-foreground/80">
          {'{'}
          {selectedArr.map((el) => preset.labels[el]).join(', ')}
          {'}'}
          <span className="text-gray-400 ml-2">|S| = {selectedArr.length}</span>
        </div>
      </div>

      {/* Closure check results */}
      <div className={`rounded-lg p-4 ${
        selectedArr.length === 0
          ? 'bg-gray-50 dark:bg-gray-700/50'
          : isSubstructure
            ? 'bg-primary/10 border border-primary/30'
            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
      }`}>
        {selectedArr.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            Click elements above to select a subset.
          </p>
        ) : isSubstructure ? (
          <div>
            <p className="text-sm font-semibold text-module mb-1">
              This IS a substructure (subgroup).
            </p>
            <p className="text-xs text-muted-foreground">
              The subset {'{'}
              {selectedArr.map((el) => preset.labels[el]).join(', ')}
              {'}'} contains the identity, is closed under {preset.opSymbol}, and every
              element has its inverse in the subset.
            </p>
          </div>
        ) : (
          <div>
            <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">
              This is NOT a substructure because:
            </p>
            <ul className="space-y-1 text-xs text-muted-foreground">
              {!containsIdentity && (
                <li>
                  -- The identity element {preset.labels[0]} is not in the subset.
                </li>
              )}
              {violations.length > 0 && (
                <li>
                  -- Not closed under {preset.opSymbol}: found {violations.length} violation{violations.length > 1 ? 's' : ''}.
                  {violations.length <= 4 && (
                    <span className="block mt-0.5 ml-3">
                      {violations.slice(0, 4).map((v, i) => (
                        <button
                          key={i}
                          onClick={() => setHighlightedPair([v.a, v.b])}
                          className="font-mono text-red-600 dark:text-red-400 hover:underline mr-2"
                        >
                          {preset.labels[v.a]} {preset.opSymbol} {preset.labels[v.b]} = {preset.labels[v.result]}
                        </button>
                      ))}
                    </span>
                  )}
                </li>
              )}
              {missingInverses.length > 0 && containsIdentity && (
                <li>
                  -- Missing inverses:{' '}
                  {missingInverses.slice(0, 3).map((m, i) => (
                    <span key={i} className="font-mono">
                      {i > 0 && ', '}
                      {preset.labels[m.el]}&apos;s inverse {preset.labels[m.inv]} is not in S
                    </span>
                  ))}
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {/* Hint */}
      <div className="mt-3 text-xs text-muted-foreground">
        <strong>Hint:</strong> In Z/{preset.domain.length}Z, the subgroups are exactly the
        cyclic subgroups generated by the divisors of {preset.domain.length}. Try selecting{' '}
        {'{'}0, {preset.domain.length / 2}{'}'}
        {preset.domain.length % 3 === 0 && ` or {0, ${preset.domain.length / 3}, ${(2 * preset.domain.length) / 3}}`}.
      </div>
    </div>
  );
}
