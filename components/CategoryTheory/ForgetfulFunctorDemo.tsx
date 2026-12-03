'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Demo 3: Forgetful Functor Demo
 * Grp -> Set: group operation table fades away, leaving just elements
 */
export function ForgetfulFunctorDemo() {
  const [forgotten, setForgotten] = useState(false);

  const elements = ['e', 'a', 'b', 'ab'];
  const opTable = [
    ['e', 'a', 'b', 'ab'],
    ['a', 'e', 'ab', 'b'],
    ['b', 'ab', 'e', 'a'],
    ['ab', 'b', 'a', 'e'],
  ];

  return (
    <>
      <ActionButton
        primary
        tone={forgotten ? 'amber' : undefined}
        size="default"
        onClick={() => setForgotten(!forgotten)}
        className="font-semibold mb-4"
      >
        {forgotten ? 'Remember Structure' : 'Forget! (Apply U)'}
      </ActionButton>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        {/* Group view */}
        <div className={`rounded-lg p-4 border transition-all duration-500 ${
          forgotten
            ? 'bg-muted/50 border-border opacity-50'
            : 'bg-primary/10 border-primary/30'
        }`}>
          <div className="text-center font-bold text-sm mb-3 text-module">
            The Klein Four-Group (V₄)
          </div>

          {/* Operation table */}
          <div className={`transition-all duration-500 ${forgotten ? 'opacity-20 scale-95' : 'opacity-100'}`}>
            <table className="w-full text-xs text-center border-collapse">
              <thead>
                <tr>
                  <th className="p-1.5 border border-primary/30 bg-indigo-100 dark:bg-indigo-800">·</th>
                  {elements.map(e => (
                    <th key={e} className="p-1.5 border border-primary/30 bg-indigo-100 dark:bg-indigo-800 font-mono">{e}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {elements.map((row, i) => (
                  <tr key={row}>
                    <td className="p-1.5 border border-primary/30 bg-indigo-100 dark:bg-indigo-800 font-mono font-bold">{row}</td>
                    {opTable[i].map((cell, j) => (
                      <td key={j} className="p-1.5 border border-primary/30 font-mono text-foreground/80">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Set view */}
        <div className={`rounded-lg p-4 border transition-all duration-500 ${
          forgotten
            ? 'bg-violet-50 dark:bg-violet-950 border-violet-300 dark:border-violet-700'
            : 'bg-muted/50 border-border'
        }`}>
          <div className="text-center font-bold text-sm mb-3 text-violet-700 dark:text-violet-300">
            U(V₄) = Just a Set
          </div>

          <div className="flex items-center justify-center gap-3 py-6">
            {elements.map(e => (
              <div key={e}
                className={`w-14 h-14 rounded-full flex items-center justify-center font-mono font-bold text-sm transition-all duration-500 ${
                  forgotten
                    ? 'bg-violet-500 text-white scale-110'
                    : 'bg-muted text-muted-foreground'
                }`}>
                {e}
              </div>
            ))}
          </div>

          <div className={`text-center text-xs transition-all duration-500 ${
            forgotten ? 'text-violet-600 dark:text-violet-400' : 'text-gray-400'
          }`}>
            {'{'}e, a, b, ab{'}'} — just 4 elements, no operation
          </div>
        </div>
      </div>

    </>
  );
}
