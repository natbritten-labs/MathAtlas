'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

/**
 * Demo 3: Unit/Counit Visualizer
 * Shows η: Id → GF and ε: FG → Id, with triangle identity animations
 */
export function UnitCounitVisualizer() {
  const [view, setView] = useState<'unit' | 'counit' | 'triangle'>('unit');
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!animating) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 200) { setAnimating(false); return 200; }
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

  const finished = progress >= 200;

  // Triangle identity path positions
  const getTriPath1 = (t: number) => {
    // Path: F(A) → FGF(A) → F(A) via εF
    if (t <= 100) {
      const frac = t / 100;
      return { x: 80 + 120 * frac, y: 160 - 100 * frac };
    }
    const frac = (t - 100) / 100;
    return { x: 200 + 120 * frac, y: 60 + 100 * frac };
  };

  const getTriPath2 = (t: number) => {
    // Path: F(A) → F(A) via identity (straight line)
    const frac = t / 200;
    return { x: 80 + 240 * frac, y: 160 };
  };

  const p1 = getTriPath1(progress);
  const p2 = getTriPath2(progress);

  return (
    <>
      <div className="flex gap-2 mb-4 flex-wrap">
        <ToggleButton
          pressed={view === 'unit'}
          onPressedChange={() => { setView('unit'); reset(); }}
          size="default"
        >
          Unit (&#951;)
        </ToggleButton>
        <ToggleButton
          pressed={view === 'counit'}
          onPressedChange={() => { setView('counit'); reset(); }}
          tone="violet"
          size="default"
        >
          Counit (&#949;)
        </ToggleButton>
        <ToggleButton
          pressed={view === 'triangle'}
          onPressedChange={() => { setView('triangle'); reset(); }}
          tone="amber"
          size="default"
        >
          Triangle Identity
        </ToggleButton>
        {view === 'triangle' && (
          <>
            <ActionButton primary size="default" onClick={runAnimation} className="gap-1.5">
              <Play className="w-4 h-4" /> Animate
            </ActionButton>
            <ActionButton onClick={reset} size="default" className="gap-1.5">
              <RotateCcw className="w-4 h-4" /> Reset
            </ActionButton>
          </>
        )}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        {view === 'unit' && (
          <svg viewBox="0 0 420 220" className="w-full h-auto">
            <defs>
              <marker id="ucArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
                markerWidth="7" markerHeight="5" orient="auto-start-reverse">
                <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
              </marker>
              <marker id="ucArrowEta" viewBox="0 0 10 7" refX="10" refY="3.5"
                markerWidth="7" markerHeight="5" orient="auto-start-reverse">
                <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
              </marker>
            </defs>

            {/* Category C label */}
            <text x={100} y={25} textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-300 text-xs font-bold">
              Category C
            </text>
            {/* Category D label */}
            <text x={320} y={25} textAnchor="middle" className="fill-violet-600 dark:fill-violet-300 text-xs font-bold">
              Category D
            </text>

            {/* Object A in C */}
            <circle cx={100} cy={100} r={22} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
            <text x={100} y={105} textAnchor="middle" className="fill-white text-sm font-bold">A</text>

            {/* GF(A) in C */}
            <circle cx={100} cy={170} r={22} className="fill-indigo-400 stroke-indigo-600" strokeWidth="1.5" />
            <text x={100} y={175} textAnchor="middle" className="fill-white text-[9px] font-bold">GF(A)</text>

            {/* eta arrow: A → GF(A) */}
            <line x1={100} y1={122} x2={100} y2={146}
              className="stroke-amber-500" strokeWidth="2.5" markerEnd="url(#ucArrowEta)" />
            <text x={80} y={138} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-xs font-bold italic">
              <SvgMathText>η_A</SvgMathText>
            </text>

            {/* F(A) in D */}
            <circle cx={320} cy={100} r={22} className="fill-violet-500 stroke-violet-700" strokeWidth="1.5" />
            <text x={320} y={105} textAnchor="middle" className="fill-white text-[10px] font-bold">F(A)</text>

            {/* Functor arrows */}
            <path d="M 130 90 C 200 60, 260 60, 290 90" fill="none"
              className="stroke-indigo-400" strokeWidth="1.5" strokeDasharray="4,3" markerEnd="url(#ucArrow)" />
            <text x={210} y={68} textAnchor="middle" className="fill-indigo-500 dark:fill-indigo-400 text-[10px] italic">F</text>

            <path d="M 290 110 C 260 140, 200 140, 130 110" fill="none"
              className="stroke-violet-400" strokeWidth="1.5" strokeDasharray="4,3" markerEnd="url(#ucArrow)" />
            <text x={210} y={140} textAnchor="middle" className="fill-violet-500 dark:fill-violet-400 text-[10px] italic">G</text>

            {/* Explanation text */}
            <text x={210} y={211} textAnchor="middle" className="fill-gray-500 dark:fill-gray-400 text-[10px]">
              <SvgMathText>{'η_A : A → G(F(A)) — "embed into the round trip"'}</SvgMathText>
            </text>
          </svg>
        )}

        {view === 'counit' && (
          <svg viewBox="0 0 420 220" className="w-full h-auto">
            <defs>
              <marker id="ucArrow2" viewBox="0 0 10 7" refX="10" refY="3.5"
                markerWidth="7" markerHeight="5" orient="auto-start-reverse">
                <polygon points="0 0, 10 3.5, 0 7" className="fill-violet-500" />
              </marker>
              <marker id="ucArrowEps" viewBox="0 0 10 7" refX="10" refY="3.5"
                markerWidth="7" markerHeight="5" orient="auto-start-reverse">
                <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
              </marker>
            </defs>

            {/* Category C label */}
            <text x={100} y={25} textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-300 text-xs font-bold">
              Category C
            </text>
            {/* Category D label */}
            <text x={320} y={25} textAnchor="middle" className="fill-violet-600 dark:fill-violet-300 text-xs font-bold">
              Category D
            </text>

            {/* G(B) in C */}
            <circle cx={100} cy={100} r={22} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
            <text x={100} y={105} textAnchor="middle" className="fill-white text-[10px] font-bold">G(B)</text>

            {/* FG(B) in D */}
            <circle cx={320} cy={100} r={22} className="fill-violet-400 stroke-violet-600" strokeWidth="1.5" />
            <text x={320} y={105} textAnchor="middle" className="fill-white text-[9px] font-bold">FG(B)</text>

            {/* B in D */}
            <circle cx={320} cy={170} r={22} className="fill-violet-500 stroke-violet-700" strokeWidth="1.5" />
            <text x={320} y={175} textAnchor="middle" className="fill-white text-sm font-bold">B</text>

            {/* epsilon arrow: FG(B) → B */}
            <line x1={320} y1={122} x2={320} y2={146}
              className="stroke-amber-500" strokeWidth="2.5" markerEnd="url(#ucArrowEps)" />
            <text x={345} y={138} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-xs font-bold italic">
              <SvgMathText>ε_B</SvgMathText>
            </text>

            {/* Functor arrows */}
            <path d="M 130 90 C 200 60, 260 60, 290 90" fill="none"
              className="stroke-indigo-400" strokeWidth="1.5" strokeDasharray="4,3" markerEnd="url(#ucArrow2)" />
            <text x={210} y={68} textAnchor="middle" className="fill-indigo-500 dark:fill-indigo-400 text-[10px] italic">F</text>

            <path d="M 290 110 C 260 140, 200 140, 130 110" fill="none"
              className="stroke-violet-400" strokeWidth="1.5" strokeDasharray="4,3" markerEnd="url(#ucArrow2)" />
            <text x={210} y={140} textAnchor="middle" className="fill-violet-500 dark:fill-violet-400 text-[10px] italic">G</text>

            {/* Explanation text */}
            <text x={210} y={211} textAnchor="middle" className="fill-gray-500 dark:fill-gray-400 text-[10px]">
              <SvgMathText>{'ε_B : F(G(B)) → B — "collapse back from the round trip"'}</SvgMathText>
            </text>
          </svg>
        )}

        {view === 'triangle' && (
          <svg viewBox="0 0 420 210" className="w-full h-auto">
            <defs>
              <marker id="triArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
                markerWidth="7" markerHeight="5" orient="auto-start-reverse">
                <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
              </marker>
              <marker id="triArrowA" viewBox="0 0 10 7" refX="10" refY="3.5"
                markerWidth="7" markerHeight="5" orient="auto-start-reverse">
                <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
              </marker>
              <filter id="triGlow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>

            {/* Title */}
            <text x={210} y={25} textAnchor="middle" className="fill-gray-700 dark:fill-gray-300 text-xs font-bold">
              <SvgMathText>Triangle Identity: εF ∘ Fη = id_F</SvgMathText>
            </text>

            {/* Triangle nodes */}
            {/* F(A) left */}
            <circle cx={80} cy={160} r={22} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
            <text x={80} y={165} textAnchor="middle" className="fill-white text-[9px] font-bold">F(A)</text>

            {/* FGF(A) top */}
            <circle cx={200} cy={60} r={22} className="fill-violet-500 stroke-violet-700" strokeWidth="1.5" />
            <text x={200} y={64} textAnchor="middle" className="fill-white text-[8px] font-bold">FGF(A)</text>

            {/* F(A) right */}
            <circle cx={320} cy={160} r={22} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
            <text x={320} y={165} textAnchor="middle" className="fill-white text-[9px] font-bold">F(A)</text>

            {/* Arrow: F(A) → FGF(A) via Fη */}
            <line x1={98} y1={145} x2={182} y2={76}
              className="stroke-indigo-400" strokeWidth="2" markerEnd="url(#triArrow)" />
            <text x={125} y={100} textAnchor="middle" className="fill-indigo-600 dark:fill-indigo-300 text-[10px] font-bold italic">
              F&#951;
            </text>

            {/* Arrow: FGF(A) → F(A) via εF */}
            <line x1={218} y1={76} x2={302} y2={145}
              className="stroke-violet-400" strokeWidth="2" markerEnd="url(#triArrow)" />
            <text x={280} y={100} textAnchor="middle" className="fill-violet-600 dark:fill-violet-300 text-[10px] font-bold italic">
              &#949;F
            </text>

            {/* Arrow: F(A) → F(A) via id (bottom) */}
            <line x1={104} y1={164} x2={296} y2={164}
              className="stroke-amber-500" strokeWidth="2" markerEnd="url(#triArrowA)"
              strokeDasharray="5,3" />
            <text x={200} y={185} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[10px] font-bold italic">
              <SvgMathText>{'id_{F(A)}'}</SvgMathText>
            </text>

            {/* Animated particles */}
            {progress > 0 && !finished && (
              <>
                <circle cx={p1.x} cy={p1.y} r={7} className="fill-green-400" filter="url(#triGlow)" />
                <circle cx={p2.x} cy={p2.y} r={7} className="fill-amber-400" filter="url(#triGlow)" />
              </>
            )}

            {/* Commutes check */}
            {finished && (
              <text x={200} y={130} textAnchor="middle" className="fill-green-600 dark:fill-green-400 text-sm font-bold">
                Commutes! &#949;F &#8728; F&#951; = id
              </text>
            )}
          </svg>
        )}
      </div>

      {view === 'triangle' && (
        <div className="text-center text-sm mb-4">
          <span className="inline-block px-2 py-1 bg-green-100 dark:bg-green-900/30 rounded text-green-700 dark:text-green-300 mr-2">
            Path 1: F&#951; then &#949;F (up and down)
          </span>
          <span className="inline-block px-2 py-1 bg-amber-100 dark:bg-amber-900/30 rounded text-amber-700 dark:text-amber-300">
            Path 2: id (straight across)
          </span>
        </div>
      )}

    </>
  );
}
