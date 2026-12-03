'use client';

import React, { useState, useEffect } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

type MonadLaw = 'left-unit' | 'right-unit' | 'associativity';

/**
 * Demo 3: Monad Laws as String Diagrams
 * Shows monad laws (unit laws, associativity) as topological
 * deformations of string diagrams with side-by-side comparison.
 */
export function MonadLawsStringDiagrams() {
  const [law, setLaw] = useState<MonadLaw>('left-unit');
  const [animating, setAnimating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!animating) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) { setAnimating(false); return 100; }
        return prev + 1.5;
      });
    }, 30);
    return () => clearInterval(interval);
  }, [animating]);

  const laws: { key: MonadLaw; label: string; equation: string }[] = [
    { key: 'left-unit', label: 'Left Unit', equation: '\u03BC \u2218 (\u03B7T) = id' },
    { key: 'right-unit', label: 'Right Unit', equation: '\u03BC \u2218 (T\u03B7) = id' },
    { key: 'associativity', label: 'Associativity', equation: '\u03BC \u2218 (\u03BCT) = \u03BC \u2218 (T\u03BC)' },
  ];

  // Interpolation helper for animation
  const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
  const t = progress / 100;

  return (
    <>
      {/* Law Selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {laws.map(l => (
          <ToggleButton
            pressed={law === l.key}
            onPressedChange={() => { setLaw(l.key); setProgress(0); setAnimating(false); }}
            size="default"
            key={l.key}
          >
            {l.label}
          </ToggleButton>
        ))}
      </div>

      {/* Equation display */}
      <div className="mb-4 p-2 bg-muted/50 rounded-lg border border-border text-center">
        <span className="text-sm font-mono text-violet-600 dark:text-violet-400 font-bold">
          {laws.find(l => l.key === law)?.equation}
        </span>
      </div>

      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => { setProgress(0); setAnimating(true); }}
          className="gap-1.5"
        >
          <Play className="w-4 h-4" /> Deform
        </ActionButton>
        <ActionButton
          onClick={() => { setProgress(0); setAnimating(false); }}
          size="default"
          className="gap-1.5"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      {/* Side-by-side diagrams */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Left diagram (LHS) */}
        <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden">
          <div className="text-center text-xs font-bold text-muted-foreground pt-2">LHS</div>
          <svg viewBox="0 0 200 250" className="w-full h-auto">
            {law === 'left-unit' && (
              <g>
                {/* String coming in from top */}
                <line x1={100} y1={20} x2={100} y2={lerp(60, 220, t)}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* eta cap node - fades out during animation */}
                {t < 0.8 && (
                  <g opacity={lerp(1, 0, t * 1.3)}>
                    <line x1={60} y1={20} x2={60} y2={lerp(80, 50, t)}
                      className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                    {/* eta node */}
                    <circle cx={60} cy={lerp(80, 50, t)} r={12}
                      className="fill-amber-400 stroke-amber-600" strokeWidth="1.5" />
                    <text x={60} y={lerp(84, 54, t)} textAnchor="middle"
                      className="fill-amber-900 text-[10px] font-bold">&#951;</text>
                    {/* Wire from eta down to mu */}
                    <line x1={60} y1={lerp(92, 62, t)} x2={lerp(60, 80, t)} y2={lerp(130, 100, t)}
                      className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                  </g>
                )}

                {/* mu merge node - fades out during animation */}
                {t < 0.8 && (
                  <g opacity={lerp(1, 0, t * 1.3)}>
                    <circle cx={lerp(80, 100, t)} cy={lerp(140, 120, t)} r={14}
                      className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
                    <text x={lerp(80, 100, t)} y={lerp(144, 124, t)} textAnchor="middle"
                      className="fill-white text-[10px] font-bold">&#956;</text>
                    {/* Wire from mu node going from 100 y=60 to mu */}
                    <line x1={100} y1={lerp(60, 50, t)} x2={lerp(95, 100, t)} y2={lerp(130, 120, t)}
                      className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                    {/* Wire from mu down */}
                    <line x1={lerp(80, 100, t)} y1={lerp(154, 134, t)} x2={100} y2={220}
                      className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                  </g>
                )}

                {/* Labels */}
                <text x={45} y={45} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
                <text x={110} y={45} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
              </g>
            )}

            {law === 'right-unit' && (
              <g>
                {/* Main string */}
                <line x1={100} y1={20} x2={100} y2={lerp(60, 220, t)}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* eta on the right side - fades out */}
                {t < 0.8 && (
                  <g opacity={lerp(1, 0, t * 1.3)}>
                    <line x1={140} y1={20} x2={140} y2={lerp(80, 50, t)}
                      className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                    <circle cx={140} cy={lerp(80, 50, t)} r={12}
                      className="fill-amber-400 stroke-amber-600" strokeWidth="1.5" />
                    <text x={140} y={lerp(84, 54, t)} textAnchor="middle"
                      className="fill-amber-900 text-[10px] font-bold">&#951;</text>
                    <line x1={140} y1={lerp(92, 62, t)} x2={lerp(140, 120, t)} y2={lerp(130, 100, t)}
                      className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                  </g>
                )}

                {/* mu merge node - fades out */}
                {t < 0.8 && (
                  <g opacity={lerp(1, 0, t * 1.3)}>
                    <circle cx={lerp(120, 100, t)} cy={lerp(140, 120, t)} r={14}
                      className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
                    <text x={lerp(120, 100, t)} y={lerp(144, 124, t)} textAnchor="middle"
                      className="fill-white text-[10px] font-bold">&#956;</text>
                    <line x1={100} y1={lerp(60, 50, t)} x2={lerp(105, 100, t)} y2={lerp(130, 120, t)}
                      className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                    <line x1={lerp(120, 100, t)} y1={lerp(154, 134, t)} x2={100} y2={220}
                      className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                  </g>
                )}

                <text x={88} y={45} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
                <text x={150} y={45} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
              </g>
            )}

            {law === 'associativity' && (
              <g>
                {/* Three input strings at top */}
                <line x1={60} y1={20} x2={60} y2={80}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={100} y1={20} x2={100} y2={80}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={140} y1={20} x2={140} y2={80}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* First mu: merge left two (mu applied to first two) */}
                <circle cx={80} cy={95} r={14}
                  className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
                <text x={80} y={99} textAnchor="middle"
                  className="fill-white text-[10px] font-bold">&#956;</text>

                {/* Wires into first mu */}
                <line x1={60} y1={80} x2={72} y2={83}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={100} y1={80} x2={88} y2={83}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* Wire from first mu down, and third string down */}
                <line x1={80} y1={109} x2={80} y2={150}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={140} y1={80} x2={140} y2={150}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* Second mu: merge result with third */}
                <circle cx={110} cy={165} r={14}
                  className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
                <text x={110} y={169} textAnchor="middle"
                  className="fill-white text-[10px] font-bold">&#956;</text>

                <line x1={80} y1={150} x2={98} y2={155}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={140} y1={150} x2={122} y2={155}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* Output */}
                <line x1={110} y1={179} x2={110} y2={230}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* Labels */}
                <text x={48} y={15} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
                <text x={88} y={15} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
                <text x={128} y={15} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
                <text x={56} y={115} className="fill-gray-500 text-[7px]">&#956;T</text>
              </g>
            )}
          </svg>
        </div>

        {/* Equals sign / deformation arrow */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 hidden" />

        {/* Right diagram (RHS) */}
        <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden">
          <div className="text-center text-xs font-bold text-muted-foreground pt-2">RHS</div>
          <svg viewBox="0 0 200 250" className="w-full h-auto">
            {(law === 'left-unit' || law === 'right-unit') && (
              <g>
                {/* Simple straight string - the identity */}
                <line x1={100} y1={20} x2={100} y2={220}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <text x={110} y={125} className="fill-violet-600 dark:fill-violet-400 text-xs italic font-bold">T</text>
                <text x={100} y={240} textAnchor="middle"
                  className="fill-gray-500 dark:fill-gray-400 text-[9px]"><SvgMathText>= id_T</SvgMathText></text>
              </g>
            )}

            {law === 'associativity' && (
              <g>
                {/* Three input strings at top */}
                <line x1={60} y1={20} x2={60} y2={150}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={100} y1={20} x2={100} y2={80}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={140} y1={20} x2={140} y2={80}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* First mu: merge right two (T applied then mu) */}
                <circle cx={120} cy={95} r={14}
                  className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
                <text x={120} y={99} textAnchor="middle"
                  className="fill-white text-[10px] font-bold">&#956;</text>

                <line x1={100} y1={80} x2={108} y2={83}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={140} y1={80} x2={132} y2={83}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* Wire from first mu down */}
                <line x1={120} y1={109} x2={120} y2={150}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* Second mu: merge first string with result */}
                <circle cx={90} cy={165} r={14}
                  className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
                <text x={90} y={169} textAnchor="middle"
                  className="fill-white text-[10px] font-bold">&#956;</text>

                <line x1={60} y1={150} x2={78} y2={155}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />
                <line x1={120} y1={150} x2={102} y2={155}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* Output */}
                <line x1={90} y1={179} x2={90} y2={230}
                  className="stroke-violet-500" strokeWidth="3" strokeLinecap="round" />

                {/* Labels */}
                <text x={48} y={15} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
                <text x={88} y={15} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
                <text x={128} y={15} className="fill-violet-600 dark:fill-violet-400 text-[9px] italic">T</text>
                <text x={140} y={115} className="fill-gray-500 text-[7px]">T&#956;</text>
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Equals sign between diagrams */}
      <div className="text-center mb-4">
        <span className="text-2xl font-bold text-muted-foreground">=</span>
        <span className="ml-3 text-sm text-muted-foreground">
          {law === 'left-unit' && 'Applying \u03B7 then \u03BC on the left is the same as doing nothing'}
          {law === 'right-unit' && 'Applying \u03B7 then \u03BC on the right is the same as doing nothing'}
          {law === 'associativity' && 'Merging order does not matter: both groupings give the same result'}
        </span>
      </div>

      {/* Law explanation */}
      <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border">
        {law === 'left-unit' && (
          <p className="text-sm text-foreground/80">
            <strong>Left unit law:</strong> &#956; &#8728; (&#951;T) = id. If we first apply the unit
            &#951; on the left strand (creating a &quot;bump&quot;), then merge with &#956;, we get
            back the identity. In string diagrams, the bump &quot;straightens out.&quot;
          </p>
        )}
        {law === 'right-unit' && (
          <p className="text-sm text-foreground/80">
            <strong>Right unit law:</strong> &#956; &#8728; (T&#951;) = id. Symmetrically, applying
            &#951; on the right strand and then merging also gives the identity. The bump on the
            other side also straightens.
          </p>
        )}
        {law === 'associativity' && (
          <p className="text-sm text-foreground/80">
            <strong>Associativity law:</strong> &#956; &#8728; (&#956;T) = &#956; &#8728; (T&#956;).
            With three strands, merging the first two then the third (left) gives the same result
            as merging the last two then the first (right). The merge nodes can slide past each other.
          </p>
        )}
      </div>

    </>
  );
}
