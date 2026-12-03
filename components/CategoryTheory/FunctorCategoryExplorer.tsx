'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo 3: Functor Category Explorer
 * Functor nodes with miniature mappings inside, natural transformations as arrows between
 */
export function FunctorCategoryExplorer() {
  const [selectedNatTrans, setSelectedNatTrans] = useState(0);

  const functors = [
    { id: 'F', x: 60, y: 120, color: 'indigo', mapping: 'A↦X, B↦Y' },
    { id: 'G', x: 200, y: 120, color: 'violet', mapping: 'A↦Y, B↦Z' },
    { id: 'H', x: 340, y: 120, color: 'purple', mapping: 'A↦Z, B↦Z' },
  ];

  const natTrans = [
    { from: 'F', to: 'G', label: 'α', desc: 'α_A : F(A)→G(A) = X→Y, α_B : F(B)→G(B) = Y→Z' },
    { from: 'G', to: 'H', label: 'β', desc: 'β_A : G(A)→H(A) = Y→Z, β_B : G(B)→H(B) = Z→Z' },
    { from: 'F', to: 'H', label: 'β∘α', desc: 'Composite: (β∘α)_A = β_A ∘ α_A, (β∘α)_B = β_B ∘ α_B' },
  ];

  const selected = natTrans[selectedNatTrans];

  return (
    <>
      <div className="flex gap-2 mb-4 flex-wrap">
        {natTrans.map((nt, i) => (
          <ToggleButton
            pressed={selectedNatTrans === i}
            onPressedChange={() => setSelectedNatTrans(i)}
            size="default"
            key={i}
          >
            {nt.label} : {nt.from} ⇒ {nt.to}
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 200" className="w-full h-auto">
          <defs>
            <marker id="fcArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
          </defs>

          {/* Nat trans arrows */}
          {natTrans.map((nt, i) => {
            const from = functors.find(f => f.id === nt.from)!;
            const to = functors.find(f => f.id === nt.to)!;
            const isSelected = selectedNatTrans === i;
            const yOffset = i === 2 ? 50 : 0; // Arc the composite
            return (
              <g key={i} opacity={isSelected ? 1 : 0.3}>
                <path
                  d={`M${from.x + 30},${from.y + yOffset} Q${(from.x + to.x) / 2},${from.y + yOffset + (i === 2 ? 30 : -30)} ${to.x - 30},${to.y + yOffset}`}
                  fill="none" className="stroke-amber-500" strokeWidth={isSelected ? 2.5 : 1.5}
                  markerEnd="url(#fcArrow)"
                  strokeDasharray={i === 2 ? '5,3' : 'none'}
                />
                <text
                  x={(from.x + to.x) / 2}
                  y={from.y + yOffset + (i === 2 ? 45 : -20)}
                  textAnchor="middle"
                  className="fill-amber-600 dark:fill-amber-400 text-xs font-bold italic"
                >
                  {nt.label}
                </text>
              </g>
            );
          })}

          {/* Functor nodes */}
          {functors.map(f => (
            <g key={f.id}>
              <rect x={f.x - 28} y={f.y - 28} width={56} height={56} rx={10}
                className={`fill-${f.color}-100 dark:fill-${f.color}-900 stroke-${f.color}-500`} strokeWidth="2" />
              <text x={f.x} y={f.y - 8} textAnchor="middle"
                className={`fill-${f.color}-700 dark:fill-${f.color}-300 text-base font-bold`}>{f.id}</text>
              <text x={f.x} y={f.y + 12} textAnchor="middle"
                className="fill-gray-500 dark:fill-gray-400 text-[7px]">{f.mapping}</text>
            </g>
          ))}
        </svg>
      </div>

      <div className="p-3 bg-muted/50 rounded-lg border border-border mb-4 text-sm text-foreground/80">
        <strong>{selected.label}:</strong> <MathText>{selected.desc}</MathText>
      </div>

    </>
  );
}
