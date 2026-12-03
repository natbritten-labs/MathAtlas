'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 4: Hom Functor Visualizer
 * Toggle Hom(A,-) covariant vs Hom(-,A) contravariant
 */
export function HomFunctorVisualizer() {
  const [mode, setMode] = useState<'covariant' | 'contravariant'>('covariant');

  const objects = ['X', 'Y', 'Z'];

  return (
    <>
      <div className="flex gap-2 mb-4">
        <ToggleButton
          pressed={mode === 'covariant'}
          onPressedChange={() => setMode('covariant')}
          size="default"
        >
          Hom(A, −) Covariant
        </ToggleButton>
        <ToggleButton
          pressed={mode === 'contravariant'}
          onPressedChange={() => setMode('contravariant')}
          size="default"
        >
          Hom(−, A) Contravariant
        </ToggleButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-[1fr,auto,1fr] gap-6 items-center">
          {/* Category side */}
          <div>
            <div className="text-center text-xs font-bold text-module mb-3">
              Category C
            </div>
            <div className="flex flex-col items-center gap-6">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-amber-500 flex items-center justify-center text-white font-bold mx-auto">A</div>
                <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-1">(fixed)</div>
              </div>
              {objects.map(o => (
                <div key={o} className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-sm">{o}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Functor arrow */}
          <div className="text-center">
            <div className="text-2xl text-amber-500">⟹</div>
            <div className="text-xs text-amber-600 dark:text-amber-400 font-bold mt-1">
              {mode === 'covariant' ? 'Hom(A,−)' : 'Hom(−,A)'}
            </div>
          </div>

          {/* Set side */}
          <div>
            <div className="text-center text-xs font-bold text-violet-700 dark:text-violet-300 mb-3">
              Category Set
            </div>
            <div className="flex flex-col items-center gap-3">
              {objects.map(o => {
                const homSet = mode === 'covariant' ? `Hom(A,${o})` : `Hom(${o},A)`;
                const arrows = mode === 'covariant'
                  ? { X: ['f₁'], Y: ['g₁', 'g₂'], Z: ['h₁', 'h₂', 'h₃'] }
                  : { X: ['f₁', 'f₂', 'f₃'], Y: ['g₁', 'g₂'], Z: ['h₁'] };
                return (
                  <div key={o} className="bg-card rounded-lg px-3 py-2 border border-violet-200 dark:border-violet-700 w-full">
                    <div className="text-xs font-mono text-violet-700 dark:text-violet-300 font-bold">{homSet}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {'{' + (arrows[o as keyof typeof arrows] || []).join(', ') + '}'}
                    </div>
                    <div className="text-[9px] text-gray-400">|{homSet}| = {(arrows[o as keyof typeof arrows] || []).length}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

    </>
  );
}
