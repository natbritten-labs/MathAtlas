'use client';

import React, { useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo 3: Yoneda Lemma Prover
 * Step-by-step bijection: Nat(Hom(A,-),F) ≅ F(A) with concrete examples
 */
export function YonedaLemmaProver() {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');

  const totalSteps = direction === 'forward' ? 5 : 5;

  // Concrete example: Category with objects {1, 2, 3}
  // Functor F: F(1) = {a, b}, F(2) = {x, y, z}, F(3) = {p}
  // Object A = 1
  // Hom(1,-): Hom(1,1) = {id}, Hom(1,2) = {f}, Hom(1,3) = {g∘f}
  // A natural transformation α: Hom(1,-) => F
  //   α₁: Hom(1,1) -> F(1), α₁(id₁) = a
  //   α₂: Hom(1,2) -> F(2), α₂(f) = x  (forced by naturality: F(f)(a))
  //   α₃: Hom(1,3) -> F(3), α₃(g∘f) = p  (forced by naturality: F(g∘f)(a))

  const forwardSteps = [
    {
      title: 'Setup',
      desc: 'We have a functor F and the representable functor Hom(A, –). We want to show that natural transformations Nat(Hom(A,–), F) correspond bijectively to elements of F(A).',
      highlight: 'setup',
    },
    {
      title: 'Start with a natural transformation',
      desc: 'Given a natural transformation α : Hom(A,–) ⇒ F, we have component maps α_X : Hom(A,X) → F(X) for every object X.',
      highlight: 'nat-trans',
    },
    {
      title: 'Evaluate at the identity',
      desc: 'The key move: evaluate α at the object A itself, on the identity morphism id_A in Hom(A,A). This gives α_A(id_A), which is an element of F(A).',
      highlight: 'evaluate',
    },
    {
      title: 'Naturality forces everything',
      desc: 'For any morphism f : A → X, naturality requires α_X(f) = F(f)(α_A(id_A)). So the ENTIRE natural transformation is determined by the single element α_A(id_A) in F(A)!',
      highlight: 'forced',
    },
    {
      title: 'Bijection established',
      desc: 'The map α ↦ α_A(id_A) is a bijection from Nat(Hom(A,–), F) to F(A). Every element of F(A) uniquely determines a natural transformation, and vice versa.',
      highlight: 'bijection',
    },
  ];

  const backwardSteps = [
    {
      title: 'Setup (Reverse Direction)',
      desc: 'Now start from the other side: given an element a in F(A), we want to construct a natural transformation α : Hom(A,–) ⇒ F.',
      highlight: 'setup-back',
    },
    {
      title: 'Pick an element of F(A)',
      desc: 'Choose a concrete element: a in F(A). In our example, pick a = "a" from F(1) = {a, b}.',
      highlight: 'pick-element',
    },
    {
      title: 'Define the components',
      desc: 'For each object X and each morphism f in Hom(A,X), define α_X(f) = F(f)(a). This uses the functorial action of F on morphisms.',
      highlight: 'define-components',
    },
    {
      title: 'Verify naturality',
      desc: 'For any h : X → Y, we need F(h) composed with α_X = α_Y composed with Hom(A,h). This follows from functoriality of F: F(h)(F(f)(a)) = F(h∘f)(a).',
      highlight: 'verify-nat',
    },
    {
      title: 'Round-trip check',
      desc: 'Evaluating our constructed α at id_A gives α_A(id_A) = F(id_A)(a) = a. We get back our original element! The bijection Nat(Hom(A,–), F) ↔ F(A) is complete.',
      highlight: 'round-trip',
    },
  ];

  const steps = direction === 'forward' ? forwardSteps : backwardSteps;
  const currentStep = steps[step];

  // SVG positions
  const homBoxes = [
    { obj: '1', x: 30, y: 40, hom: 'Hom(1,1)', elements: '{id₁}' },
    { obj: '2', x: 30, y: 110, hom: 'Hom(1,2)', elements: '{f}' },
    { obj: '3', x: 30, y: 180, hom: 'Hom(1,3)', elements: '{g∘f}' },
  ];

  const fBoxes = [
    { obj: '1', x: 280, y: 40, f: 'F(1)', elements: '{a, b}' },
    { obj: '2', x: 280, y: 110, f: 'F(2)', elements: '{x, y, z}' },
    { obj: '3', x: 280, y: 180, f: 'F(3)', elements: '{p}' },
  ];

  const getHighlightOpacity = (index: number) => {
    if (direction === 'forward') {
      if (step === 0) return 0.3;
      if (step === 1) return 0.6;
      if (step === 2 && index === 0) return 1;
      if (step === 2 && index !== 0) return 0.3;
      if (step >= 3) return 1;
    } else {
      if (step <= 1) return 0.3;
      if (step >= 2) return 1;
    }
    return 0.5;
  };

  const getArrowLabel = (index: number) => {
    if (direction === 'forward') {
      if (step >= 3) {
        if (index === 0) return 'a (chosen)';
        if (index === 1) return 'F(f)(a) = x';
        if (index === 2) return 'F(g∘f)(a) = p';
      }
      if (step === 2 && index === 0) return 'α₁(id₁) = a';
      return `α${'₁₂₃'[index]}`;
    } else {
      if (step >= 2) {
        if (index === 0) return 'F(id)(a) = a';
        if (index === 1) return 'F(f)(a) = x';
        if (index === 2) return 'F(g∘f)(a) = p';
      }
      return '?';
    }
  };

  return (
    <>
      {/* Direction toggle */}
      <div className="flex gap-2 mb-4">
        <ToggleButton
          pressed={direction === 'forward'}
          onPressedChange={() => { setDirection('forward'); setStep(0); }}
          size="default"
        >
          Forward: Nat &rarr; F(A)
        </ToggleButton>
        <ToggleButton
          pressed={direction === 'backward'}
          onPressedChange={() => { setDirection('backward'); setStep(0); }}
          size="default"
        >
          Backward: F(A) &rarr; Nat
        </ToggleButton>
      </div>

      {/* Step controls */}
      <div className="flex items-center gap-3 mb-4">
        <ActionButton
          onClick={() => setStep(Math.max(0, step - 1))}
          size="default"
          disabled={step === 0}
        >
          Prev
        </ActionButton>
        <div className="flex-1">
          <div className="flex gap-1">
            {steps.map((_, i) => (
              <div key={i}
                onClick={() => setStep(i)}
                className={`flex-1 h-2 rounded-full cursor-pointer transition-colors ${
                  i <= step ? 'bg-indigo-500' : 'bg-muted'
                }`} />
            ))}
          </div>
          <div className="text-xs text-muted-foreground text-center mt-1">
            Step {step + 1} of {totalSteps}
          </div>
        </div>
        <ActionButton
          onClick={() => setStep(Math.min(totalSteps - 1, step + 1))}
          size="default"
          disabled={step === totalSteps - 1}
        >
          Next
        </ActionButton>
      </div>

      {/* Current step explanation */}
      <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800 mb-4">
        <h4 className="font-semibold text-amber-900 dark:text-amber-200 text-sm mb-1">{currentStep.title}</h4>
        <p className="text-sm text-amber-800 dark:text-amber-300"><MathText>{currentStep.desc}</MathText></p>
      </div>

      {/* SVG diagram */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 420 240" className="w-full h-auto">
          <defs>
            <marker id="ylArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="ylArrowGreen" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="7" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-green-500" />
            </marker>
            <filter id="glowYL">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Column labels */}
          <text x={90} y={22} textAnchor="middle"
            className="fill-indigo-700 dark:fill-indigo-300 text-[10px] font-bold">Hom(A, &minus;)</text>
          <text x={330} y={22} textAnchor="middle"
            className="fill-violet-700 dark:fill-violet-300 text-[10px] font-bold">Functor F</text>

          {/* Hom-set boxes */}
          {homBoxes.map((box, i) => (
            <g key={`hom-${i}`}>
              <rect x={box.x} y={box.y} width={120} height={40} rx={8}
                className="fill-indigo-100 dark:fill-indigo-900 stroke-indigo-400" strokeWidth="1.5" />
              <text x={box.x + 60} y={box.y + 17} textAnchor="middle"
                className="fill-indigo-700 dark:fill-indigo-300 text-[10px] font-bold">{box.hom}</text>
              <text x={box.x + 60} y={box.y + 30} textAnchor="middle"
                className="fill-indigo-500 dark:fill-indigo-400 text-[9px] font-mono">{box.elements}</text>
            </g>
          ))}

          {/* F-value boxes */}
          {fBoxes.map((box, i) => {
            const isHighlighted = direction === 'forward' && step === 2 && i === 0;
            const isBackHighlighted = direction === 'backward' && step >= 1 && i === 0;
            return (
              <g key={`f-${i}`}>
                <rect x={box.x} y={box.y} width={120} height={40} rx={8}
                  className={(isHighlighted || isBackHighlighted)
                    ? 'fill-green-100 dark:fill-green-900 stroke-green-500'
                    : 'fill-violet-100 dark:fill-violet-900 stroke-violet-400'}
                  strokeWidth={(isHighlighted || isBackHighlighted) ? 2.5 : 1.5}
                  filter={(isHighlighted || isBackHighlighted) ? 'url(#glowYL)' : undefined} />
                <text x={box.x + 60} y={box.y + 17} textAnchor="middle"
                  className="fill-violet-700 dark:fill-violet-300 text-[10px] font-bold">{box.f}</text>
                <text x={box.x + 60} y={box.y + 30} textAnchor="middle"
                  className="fill-violet-500 dark:fill-violet-400 text-[9px] font-mono">{box.elements}</text>
              </g>
            );
          })}

          {/* Component arrows alpha_i */}
          {homBoxes.map((hBox, i) => {
            const fBox = fBoxes[i];
            const opacity = getHighlightOpacity(i);
            const label = getArrowLabel(i);
            const isForced = direction === 'forward' && step >= 3 && i > 0;
            const isConstructed = direction === 'backward' && step >= 2;
            return (
              <g key={`arrow-${i}`} opacity={opacity}>
                <line x1={hBox.x + 122} y1={hBox.y + 20} x2={fBox.x - 2} y2={fBox.y + 20}
                  className={(isForced || isConstructed) ? 'stroke-green-500' : 'stroke-amber-500'}
                  strokeWidth="2"
                  markerEnd={(isForced || isConstructed) ? 'url(#ylArrowGreen)' : 'url(#ylArrow)'}
                  strokeDasharray={(isForced || isConstructed) ? 'none' : '4,2'} />
                <text x={(hBox.x + 122 + fBox.x - 2) / 2} y={hBox.y + 14}
                  textAnchor="middle"
                  className={`text-[8px] font-mono ${(isForced || isConstructed)
                    ? 'fill-green-600 dark:fill-green-400 font-bold'
                    : 'fill-amber-600 dark:fill-amber-400'}`}>
                  {label}
                </text>
              </g>
            );
          })}

          {/* Bijection result */}
          {step >= 4 && (
            <g>
              <rect x={120} y={225} width={180} height={12} rx={4}
                className="fill-green-100 dark:fill-green-900 stroke-green-400" strokeWidth="1" />
              <text x={210} y={234} textAnchor="middle"
                className="fill-green-700 dark:fill-green-300 text-[9px] font-bold">
                Nat(Hom(A,&minus;), F) &cong; F(A)
              </text>
            </g>
          )}

          {/* Identity highlight for step 2 (forward) */}
          {direction === 'forward' && step === 2 && (
            <g>
              <circle cx={90} cy={60} r={12} className="fill-amber-400" filter="url(#glowYL)" />
              <text x={90} y={63} textAnchor="middle" className="fill-white text-[8px] font-bold">id₁</text>
              <line x1={103} y1={60} x2={278} y2={60}
                className="stroke-amber-500" strokeWidth="2.5" markerEnd="url(#ylArrow)" />
              <circle cx={340} cy={60} r={12} className="fill-green-500" filter="url(#glowYL)" />
              <text x={340} y={63} textAnchor="middle" className="fill-white text-[8px] font-bold">a</text>
            </g>
          )}

          {/* Element highlight for step 1 (backward) */}
          {direction === 'backward' && step === 1 && (
            <g>
              <circle cx={340} cy={60} r={14} className="fill-green-500" filter="url(#glowYL)" />
              <text x={340} y={64} textAnchor="middle" className="fill-white text-[9px] font-bold">a</text>
              <text x={340} y={82} textAnchor="middle"
                className="fill-green-600 dark:fill-green-400 text-[8px] font-bold">chosen!</text>
            </g>
          )}
        </svg>
      </div>

      {/* Formal statement */}
      <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border">
        <div className="text-center font-mono text-sm text-foreground">
          <span className="text-module">Nat</span>(
          <span className="text-module">Hom(A, &minus;)</span>,{' '}
          <span className="text-violet-600 dark:text-violet-400">F</span>){' '}
          <span className="text-green-600 dark:text-green-400 font-bold">&cong;</span>{' '}
          <span className="text-violet-600 dark:text-violet-400">F</span>(
          <span className="text-module">A</span>)
        </div>
        <div className="text-center text-xs text-muted-foreground mt-1">
          naturally in A and F
        </div>
      </div>

    </>
  );
}
