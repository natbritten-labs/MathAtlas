'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type AdjunctionView = 'endofunctor' | 'unit' | 'multiplication' | 'all';

/**
 * Demo 1: Monad from Adjunction
 * Shows how an adjunction F ⊣ G gives rise to a monad T = G∘F
 * with unit η and multiplication μ derived from the adjunction data.
 */
export function MonadFromAdjunction() {
  const [view, setView] = useState<AdjunctionView>('endofunctor');
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!animating) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) { setAnimating(false); return 100; }
        return prev + 2;
      });
    }, 30);
    return () => clearInterval(interval);
  }, [animating]);

  const views: { key: AdjunctionView; label: string }[] = [
    { key: 'endofunctor', label: 'T = G\u2218F' },
    { key: 'unit', label: '\u03B7 : Id \u2192 GF' },
    { key: 'multiplication', label: '\u03BC : GFGF \u2192 GF' },
    { key: 'all', label: 'Full Monad' },
  ];

  return (
    <>
      {/* View Selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {views.map(v => (
          <ToggleButton
            pressed={view === v.key}
            onPressedChange={() => setView(v.key)}
            size="default"
            key={v.key}
          >
            {v.label}
          </ToggleButton>
        ))}
      </div>

      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => { setProgress(0); setAnimating(true); }}
          className="gap-1.5"
        >
          <Play className="w-4 h-4" /> Animate
        </ActionButton>
        <ActionButton
          onClick={() => { setProgress(0); setAnimating(false); }}
          size="default"
          className="gap-1.5"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 500 300" className="w-full h-auto">
          <defs>
            <marker id="maArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="maArrowV" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-violet-500" />
            </marker>
            <marker id="maArrowA" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
          </defs>

          {/* Category C */}
          <rect x={20} y={40} width={120} height={220} rx={12}
            className="fill-indigo-100 dark:fill-indigo-900/40 stroke-indigo-400" strokeWidth="1.5" strokeDasharray="4,3" />
          <text x={80} y={30} textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-sm font-bold">C</text>

          {/* Category D */}
          <rect x={220} y={40} width={120} height={220} rx={12}
            className="fill-violet-100 dark:fill-violet-900/40 stroke-violet-400" strokeWidth="1.5" strokeDasharray="4,3" />
          <text x={280} y={30} textAnchor="middle" className="fill-violet-700 dark:fill-violet-300 text-sm font-bold">D</text>

          {/* Object in C */}
          <circle cx={80} cy={110} r={18} className="fill-indigo-500" />
          <text x={80} y={115} textAnchor="middle" className="fill-white text-xs font-bold">A</text>

          {/* F arrow: C -> D */}
          <path d={`M 142,100 C 170,70 210,70 218,100`} fill="none"
            className="stroke-violet-500" strokeWidth="2" markerEnd="url(#maArrowV)"
            opacity={Math.min(1, progress / 30)} />
          <text x={180} y={70} textAnchor="middle"
            className="fill-violet-600 dark:fill-violet-400 text-xs font-bold"
            opacity={Math.min(1, progress / 30)}>F</text>

          {/* Object F(A) in D */}
          {progress > 15 && (
            <g opacity={Math.min(1, (progress - 15) / 25)}>
              <circle cx={280} cy={110} r={18} className="fill-violet-500" />
              <text x={280} y={115} textAnchor="middle" className="fill-white text-[9px] font-bold">F(A)</text>
            </g>
          )}

          {/* G arrow: D -> C */}
          <path d={`M 218,160 C 210,190 170,190 142,160`} fill="none"
            className="stroke-indigo-500" strokeWidth="2" markerEnd="url(#maArrow)"
            opacity={Math.min(1, Math.max(0, (progress - 30) / 30))} />
          <text x={180} y={210} textAnchor="middle"
            className="fill-indigo-600 dark:fill-indigo-400 text-xs font-bold"
            opacity={Math.min(1, Math.max(0, (progress - 30) / 30))}>G</text>

          {/* Object GF(A) in C */}
          {progress > 45 && (
            <g opacity={Math.min(1, (progress - 45) / 25)}>
              <circle cx={80} cy={200} r={18} className="fill-indigo-600" />
              <text x={80} y={205} textAnchor="middle" className="fill-white text-[7px] font-bold">GF(A)</text>
            </g>
          )}

          {/* T = GF endofunctor label */}
          {(view === 'endofunctor' || view === 'all') && progress > 60 && (
            <g opacity={Math.min(1, (progress - 60) / 20)}>
              <rect x={30} y={135} width={100} height={28} rx={6}
                className="fill-amber-100 dark:fill-amber-900/50 stroke-amber-500" strokeWidth="1.5" />
              <text x={80} y={154} textAnchor="middle"
                className="fill-amber-700 dark:fill-amber-300 text-[10px] font-bold">T = G&#8728;F</text>
            </g>
          )}

          {/* Unit eta: Id -> GF */}
          {(view === 'unit' || view === 'all') && progress > 50 && (
            <g opacity={Math.min(1, (progress - 50) / 25)}>
              <path d="M 80,128 L 80,180" fill="none"
                className="stroke-amber-500" strokeWidth="2.5" markerEnd="url(#maArrowA)" />
              <text x={62} y={158} textAnchor="middle"
                className="fill-amber-600 dark:fill-amber-400 text-[10px] font-bold italic">&#951;</text>
              <text x={105} y={158} textAnchor="start"
                className="fill-gray-500 dark:fill-gray-400 text-[8px]">Id &#8594; GF</text>
            </g>
          )}

          {/* Right side: GFGF -> GF (multiplication) */}
          {(view === 'multiplication' || view === 'all') && (
            <g opacity={Math.min(1, Math.max(0, (progress - 40) / 30))}>
              {/* GFGF box */}
              <rect x={370} y={50} width={110} height={50} rx={8}
                className="fill-indigo-200 dark:fill-indigo-800/50 stroke-indigo-500" strokeWidth="1.5" />
              <text x={425} y={72} textAnchor="middle"
                className="fill-indigo-700 dark:fill-indigo-300 text-[10px] font-bold">G F G F (A)</text>
              <text x={425} y={86} textAnchor="middle"
                className="fill-indigo-500 text-[8px]">= T(T(A))</text>

              {/* mu arrow */}
              <path d="M 425,102 L 425,155" fill="none"
                className="stroke-amber-500" strokeWidth="2.5" markerEnd="url(#maArrowA)" />
              <text x={410} y={133} textAnchor="middle"
                className="fill-amber-600 dark:fill-amber-400 text-[11px] font-bold italic">&#956;</text>

              {/* GF box */}
              <rect x={380} y={158} width={90} height={45} rx={8}
                className="fill-violet-200 dark:fill-violet-800/50 stroke-violet-500" strokeWidth="1.5" />
              <text x={425} y={178} textAnchor="middle"
                className="fill-violet-700 dark:fill-violet-300 text-[10px] font-bold">G F (A)</text>
              <text x={425} y={192} textAnchor="middle"
                className="fill-violet-500 text-[8px]">= T(A)</text>

              {/* Explanation */}
              <text x={425} y={225} textAnchor="middle"
                className="fill-gray-500 dark:fill-gray-400 text-[8px]">&#956; = G&#949;F</text>
              <text x={425} y={238} textAnchor="middle"
                className="fill-gray-500 dark:fill-gray-400 text-[7px]">(uses counit &#949; : FG &#8594; Id)</text>
            </g>
          )}

          {/* Adjunction symbol */}
          {progress > 20 && (
            <text x={180} y={140} textAnchor="middle"
              className="fill-gray-600 dark:fill-gray-300 text-lg font-bold"
              opacity={Math.min(1, (progress - 20) / 20)}>&#8867;</text>
          )}
        </svg>
      </div>

      {/* View-specific explanation */}
      <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border">
        {view === 'endofunctor' && (
          <p className="text-sm text-foreground/80">
            <strong>Endofunctor T = G&#8728;F:</strong> Starting in category C, F takes us to D,
            then G brings us back to C. The round-trip T = GF is an endofunctor on C.
          </p>
        )}
        {view === 'unit' && (
          <p className="text-sm text-foreground/80">
            <strong>Unit &#951; : Id &#8658; GF:</strong> The adjunction unit provides a canonical way
            to &quot;embed&quot; any object A into GF(A) = T(A). This is the monad&apos;s unit (return/pure).
          </p>
        )}
        {view === 'multiplication' && (
          <p className="text-sm text-foreground/80">
            <strong>Multiplication &#956; : GFGF &#8658; GF:</strong> Given T(T(A)) = GF(GF(A)),
            we apply G then the counit &#949; : FG &#8594; Id in the middle, then F. This
            &quot;collapses&quot; two layers of T into one: &#956; = G&#949;F. This is the monad&apos;s join/flatten.
          </p>
        )}
        {view === 'all' && (
          <p className="text-sm text-foreground/80">
            <strong>Full Monad (T, &#951;, &#956;):</strong> Together, T = GF, &#951; (from the adjunction unit),
            and &#956; = G&#949;F (from the counit) satisfy the monad laws. The triangle identities
            of the adjunction guarantee this!
          </p>
        )}
      </div>

    </>
  );
}
