'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 2: Free ⊣ Forgetful Adjunction
 * Set → free group animation, "Forget!" strips structure
 */
export function FreeForgetfulAdjunction() {
  const [mode, setMode] = useState<'free' | 'forget'>('free');
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!animating) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) { setAnimating(false); return 100; }
        return prev + 2;
      });
    }, 25);
    return () => clearInterval(interval);
  }, [animating]);

  const runAnimation = () => {
    setProgress(0);
    setAnimating(true);
  };

  const reset = () => {
    setProgress(0);
    setAnimating(false);
  };

  const setElements = ['a', 'b'];
  const freeGroupElements = ['e', 'a', 'b', 'a\u207B\u00B9', 'b\u207B\u00B9', 'ab', 'ba', '\u2026'];
  const groupElements = ['e', 'r', 'r\u00B2', 's', 'sr', 'sr\u00B2'];
  const forgottenElements = ['\u2022', '\u2022', '\u2022', '\u2022', '\u2022', '\u2022'];

  const done = progress >= 100;
  const fadeIn = Math.min(progress / 60, 1);
  const fadeStructure = done ? 1 : Math.max(0, (progress - 40) / 60);

  return (
    <>
      <div className="flex gap-2 mb-4 flex-wrap">
        <ToggleButton
          pressed={mode === 'free'}
          onPressedChange={() => { setMode('free'); reset(); }}
          size="default"
        >
          Free Construction (F)
        </ToggleButton>
        <ToggleButton
          pressed={mode === 'forget'}
          onPressedChange={() => { setMode('forget'); reset(); }}
          tone="violet"
          size="default"
        >
          Forget Structure (U)
        </ToggleButton>
        <ActionButton
          primary
          tone="amber"
          size="default"
          onClick={runAnimation}
          className="gap-1.5"
        >
          <Play className="w-4 h-4" /> Animate
        </ActionButton>
        <ActionButton onClick={reset} size="default" className="gap-1.5">
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      <div className="grid md:grid-cols-[1fr,auto,1fr] gap-4 items-center mb-4">
        {mode === 'free' ? (
          <>
            {/* Set side */}
            <div className="bg-violet-50 dark:bg-violet-950 rounded-lg p-4 border border-violet-300 dark:border-violet-700">
              <div className="text-center font-bold text-sm mb-3 text-violet-700 dark:text-violet-300">
                Set S = {'{'}{setElements.join(', ')}{'}'}
              </div>
              <div className="flex items-center justify-center gap-3 py-4">
                {setElements.map(e => (
                  <div key={e}
                    className="w-12 h-12 rounded-full bg-violet-500 flex items-center justify-center text-white font-bold text-sm">
                    {e}
                  </div>
                ))}
              </div>
              <div className="text-center text-xs text-violet-600 dark:text-violet-400">
                Just elements, no structure
              </div>
            </div>

            {/* Arrow */}
            <div className="text-center">
              <div className={`text-3xl transition-all duration-300 ${done ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'}`}>
                &#10233;
              </div>
              <div className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-1">
                F (Free)
              </div>
            </div>

            {/* Free group side */}
            <div className={`rounded-lg p-4 border transition-all duration-500 ${
              done
                ? 'bg-primary/10 border-primary/30'
                : 'bg-muted/50 border-border'
            }`}>
              <div className="text-center font-bold text-sm mb-3 text-module">
                F(S) = Free Group on {'{'}{setElements.join(', ')}{'}'}
              </div>
              <div className="flex items-center justify-center gap-2 py-2 flex-wrap">
                {freeGroupElements.map((e, i) => (
                  <div key={i}
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-mono font-bold text-xs transition-all duration-500 ${
                      done
                        ? 'bg-primary text-primary-foreground scale-100'
                        : 'bg-muted text-gray-400 scale-75'
                    }`}
                    style={{ opacity: fadeIn, transitionDelay: `${i * 60}ms` }}>
                    {e}
                  </div>
                ))}
              </div>
              {/* Operation table preview */}
              <div className={`mt-3 text-center transition-all duration-500`}
                style={{ opacity: fadeStructure }}>
                <div className="text-[10px] text-module font-mono">
                  Multiplication: ab &middot; b⁻&sup1; = a
                </div>
                <div className="text-[10px] text-module font-mono">
                  Inverses: a &middot; a⁻&sup1; = e
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Group side */}
            <div className={`rounded-lg p-4 border transition-all duration-500 ${
              done
                ? 'bg-muted/50 border-border opacity-60'
                : 'bg-primary/10 border-primary/30'
            }`}>
              <div className="text-center font-bold text-sm mb-3 text-module">
                Group G = S&#8323; (symmetric group)
              </div>
              <div className="flex items-center justify-center gap-2 py-2 flex-wrap">
                {groupElements.map((e, i) => (
                  <div key={i}
                    className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-mono font-bold text-xs">
                    {e}
                  </div>
                ))}
              </div>
              {/* Operation fading out */}
              <div className={`mt-3 text-center transition-all duration-500`}
                style={{ opacity: 1 - fadeStructure }}>
                <div className="text-[10px] text-module font-mono">
                  r &middot; r &middot; r = e (rotation)
                </div>
                <div className="text-[10px] text-module font-mono">
                  s &middot; s = e (reflection)
                </div>
              </div>
              {done && (
                <div className="mt-2 text-center text-xs text-red-500 dark:text-red-400 font-bold">
                  Structure dissolved!
                </div>
              )}
            </div>

            {/* Arrow */}
            <div className="text-center">
              <div className={`text-3xl transition-all duration-300 ${done ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'}`}>
                &#10233;
              </div>
              <div className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-1">
                U (Forget)
              </div>
            </div>

            {/* Set side */}
            <div className={`rounded-lg p-4 border transition-all duration-500 ${
              done
                ? 'bg-violet-50 dark:bg-violet-950 border-violet-300 dark:border-violet-700'
                : 'bg-muted/50 border-border'
            }`}>
              <div className="text-center font-bold text-sm mb-3 text-violet-700 dark:text-violet-300">
                U(G) = Underlying Set
              </div>
              <div className="flex items-center justify-center gap-2 py-2 flex-wrap">
                {forgottenElements.map((e, i) => (
                  <div key={i}
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-500 ${
                      done
                        ? 'bg-violet-500 text-white scale-110'
                        : 'bg-muted text-gray-400 scale-90'
                    }`}
                    style={{ opacity: fadeIn, transitionDelay: `${i * 80}ms` }}>
                    {done ? groupElements[i] : e}
                  </div>
                ))}
              </div>
              <div className={`text-center text-xs transition-all duration-500 ${
                done ? 'text-violet-600 dark:text-violet-400' : 'text-gray-400'
              }`}>
                {done ? `{${groupElements.join(', ')}} — 6 elements, no operation` : 'Waiting...'}
              </div>
            </div>
          </>
        )}
      </div>

      {done && (
        <div className="text-center p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800 mb-4">
          <span className="text-amber-700 dark:text-amber-300 font-semibold text-sm">
            {mode === 'free'
              ? 'F builds the "freest possible" group: include all products, inverses, with no extra relations!'
              : 'U forgets the multiplication table — only the bare set of elements remains.'}
          </span>
        </div>
      )}

    </>
  );
}
