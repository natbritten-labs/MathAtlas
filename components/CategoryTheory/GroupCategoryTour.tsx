'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 2: Group Category Tour
 * Groups as objects with homomorphisms animated
 */
export function GroupCategoryTour() {
  const [selected, setSelected] = useState(0);

  const examples = [
    {
      name: 'Z₂ → Z₄',
      source: { label: 'Z₂', elements: ['0', '1'], op: '+mod 2' },
      target: { label: 'Z₄', elements: ['0', '1', '2', '3'], op: '+mod 4' },
      mapping: { '0': '0', '1': '2' },
      description: 'The inclusion Z₂ → Z₄ sends 0↦0 and 1↦2. This preserves the group operation: φ(a+b) = φ(a)+φ(b).',
    },
    {
      name: 'Z₄ → Z₂',
      source: { label: 'Z₄', elements: ['0', '1', '2', '3'], op: '+mod 4' },
      target: { label: 'Z₂', elements: ['0', '1'], op: '+mod 2' },
      mapping: { '0': '0', '1': '1', '2': '0', '3': '1' },
      description: 'The quotient map Z₄ → Z₂ sends even↦0, odd↦1. The kernel {0, 2} is the "forgotten" structure.',
    },
    {
      name: 'S₃ → Z₂',
      source: { label: 'S₃', elements: ['e', 'r', 'r²', 's', 'sr', 'sr²'], op: 'compose' },
      target: { label: 'Z₂', elements: ['0', '1'], op: '+mod 2' },
      mapping: { 'e': '0', 'r': '0', 'r²': '0', 's': '1', 'sr': '1', 'sr²': '1' },
      description: 'The sign homomorphism: rotations map to 0 (even), reflections map to 1 (odd). Kernel = rotations subgroup.',
    },
  ];

  const ex = examples[selected];

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {examples.map((e, i) => (
          <ToggleButton
            pressed={selected === i}
            onPressedChange={() => setSelected(i)}
            size="default"
            key={i}
          >
            {e.name}
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-[1fr,auto,1fr] gap-4 items-start">
          {/* Source Group */}
          <div className="text-center">
            <div className="font-bold text-module mb-2">{ex.source.label}</div>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {ex.source.elements.map(el => (
                <div key={el} className="w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
                  {el}
                </div>
              ))}
            </div>
            <div className="text-[10px] text-muted-foreground mt-1">{ex.source.op}</div>
          </div>

          {/* Arrow */}
          <div className="flex flex-col items-center justify-center pt-6">
            <div className="text-xl text-indigo-500">→</div>
            <div className="text-[10px] text-muted-foreground italic">φ</div>
          </div>

          {/* Target Group */}
          <div className="text-center">
            <div className="font-bold text-violet-700 dark:text-violet-300 mb-2">{ex.target.label}</div>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {ex.target.elements.map(el => {
                const isMapped = Object.values(ex.mapping).includes(el);
                return (
                  <div key={el} className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold ${
                    isMapped ? 'bg-violet-500 text-white' : 'bg-violet-200 dark:bg-violet-800 text-violet-700 dark:text-violet-300'
                  }`}>
                    {el}
                  </div>
                );
              })}
            </div>
            <div className="text-[10px] text-muted-foreground mt-1">{ex.target.op}</div>
          </div>
        </div>

        {/* Mapping Table */}
        <div className="mt-4 flex flex-wrap gap-2 justify-center">
          {Object.entries(ex.mapping).map(([from, to]) => (
            <div key={from} className="px-2.5 py-1 bg-card rounded-md text-xs font-mono border border-border">
              <span className="text-module">{from}</span>
              <span className="text-gray-400 mx-1">↦</span>
              <span className="text-violet-600 dark:text-violet-400">{to}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-3 bg-muted/50 rounded-lg border border-border mb-4">
        <p className="text-sm text-foreground/80">{ex.description}</p>
      </div>

    </div>
  );
}
