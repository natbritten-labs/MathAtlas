'use client';

import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type TargetCardinality = 'aleph1' | 'aleph2';

const TARGET_LABELS: Record<TargetCardinality, string> = {
  aleph1: '\u2135\u2081',
  aleph2: '\u2135\u2082',
};

const TARGET_COUNTS: Record<TargetCardinality, number> = {
  aleph1: 12,
  aleph2: 20,
};

interface ModelElement {
  id: string;
  label: string;
  isOriginal: boolean;
  isConstant: boolean;
  opacity: number;
}

export function UpwardLS() {
  const [target, setTarget] = useState<TargetCardinality>('aleph1');
  const [phase, setPhase] = useState<'start' | 'constants' | 'finite' | 'compactness' | 'done'>('start');
  const [elements, setElements] = useState<ModelElement[]>([]);
  const [constantPairs, setConstantPairs] = useState<string[]>([]);
  const [finiteSubsetIdx, setFiniteSubsetIdx] = useState(-1);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const originalElements: ModelElement[] = Array.from({ length: 6 }, (_, i) => ({
    id: `orig-${i}`,
    label: `${i}`,
    isOriginal: true,
    isConstant: false,
    opacity: 1,
  }));

  useEffect(() => {
    setElements(originalElements);
  }, []);

  const handleReset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPhase('start');
    setElements(originalElements);
    setConstantPairs([]);
    setFiniteSubsetIdx(-1);
  };

  const newConstantCount = TARGET_COUNTS[target];
  const greekLetters = [
    '\u03B1', '\u03B2', '\u03B3', '\u03B4', '\u03B5', '\u03B6', '\u03B7', '\u03B8',
    '\u03B9', '\u03BA', '\u03BB', '\u03BC', '\u03BD', '\u03BE', '\u03BF', '\u03C0',
    '\u03C1', '\u03C3', '\u03C4', '\u03C5',
  ];

  const addConstants = () => {
    setPhase('constants');
    const pairs: string[] = [];
    for (let i = 0; i < Math.min(newConstantCount, greekLetters.length); i++) {
      for (let j = i + 1; j < Math.min(newConstantCount, greekLetters.length); j++) {
        pairs.push(`c_${greekLetters[i]} \u2260 c_${greekLetters[j]}`);
      }
    }
    setConstantPairs(pairs.slice(0, 15));
    setTimeout(() => showFiniteSatisfiability(), 1200);
  };

  const showFiniteSatisfiability = () => {
    setPhase('finite');
    let idx = 0;
    const step = () => {
      setFiniteSubsetIdx(idx);
      idx++;
      if (idx < 3) {
        timerRef.current = setTimeout(step, 1000);
      } else {
        timerRef.current = setTimeout(applyCompactness, 1200);
      }
    };
    step();
  };

  const applyCompactness = () => {
    setPhase('compactness');
    let added = 0;
    const addOne = () => {
      if (added >= newConstantCount) {
        setPhase('done');
        return;
      }
      const newEl: ModelElement = {
        id: `new-${added}`,
        label: `c_${greekLetters[added]}`,
        isOriginal: false,
        isConstant: true,
        opacity: 0,
      };
      setElements((prev) => [...prev, newEl]);
      setTimeout(() => {
        setElements((prev) =>
          prev.map((e) => (e.id === newEl.id ? { ...e, opacity: 1 } : e))
        );
      }, 50);
      added++;
      timerRef.current = setTimeout(addOne, 300);
    };
    addOne();
  };

  const finiteExamples = [
    `{c_${greekLetters[0]} \u2260 c_${greekLetters[1]}} -- satisfied by mapping c_${greekLetters[0]} \u21A6 0, c_${greekLetters[1]} \u21A6 1`,
    `{c_${greekLetters[0]} \u2260 c_${greekLetters[1]}, c_${greekLetters[1]} \u2260 c_${greekLetters[2]}} -- map to 0, 1, 2`,
    `Any finite subset uses finitely many c's -- always satisfiable in our countable model`,
  ];

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Upward Löwenheim-Skolem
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
        Start with a countable model, add new constant symbols with distinctness axioms,
        verify every finite subset is satisfiable, and apply compactness to obtain a larger model.
      </p>

      <div className="flex gap-3 mb-4 flex-wrap">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Target cardinality
          </label>
          <div className="flex gap-2">
            {(['aleph1', 'aleph2'] as TargetCardinality[]).map((t) => (
              <ToggleButton
                pressed={target === t}
                onPressedChange={() => {
                  if (phase === 'start') setTarget(t);
                }}
                size="default"
                key={t}
              >
                <MathText>{TARGET_LABELS[t]}</MathText>
              </ToggleButton>
            ))}
          </div>
        </div>
        <ActionButton
          primary
          size="default"
          onClick={addConstants}
          disabled={phase !== 'start'}
          className="self-end"
        >
          Expand Model
        </ActionButton>
      </div>

      {/* Model display */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4">
        <p className="text-xs font-medium text-muted-foreground mb-3">
          Model elements ({elements.length}):
        </p>
        <div className="flex flex-wrap gap-2">
          {elements.map((el) => (
            <div
              key={el.id}
              className={`px-3 py-1.5 rounded-lg text-sm font-mono font-bold border transition-all duration-500 ${
                el.isOriginal
                  ? 'bg-gray-100 dark:bg-gray-600 border-gray-300 dark:border-gray-500 text-foreground/80'
                  : 'bg-primary/10 border-emerald-400 dark:border-emerald-600 text-module'
              }`}
              style={{ opacity: el.opacity }}
            >
              <MathText>{el.label}</MathText>
            </div>
          ))}
        </div>
      </div>

      {/* Constants phase */}
      {phase !== 'start' && (
        <div className="bg-primary/10 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium text-module mb-2">
            Step 1: Add new constant symbols with distinctness sentences
          </p>
          <div className="flex flex-wrap gap-1.5">
            {constantPairs.map((pair, i) => (
              <span
                key={i}
                className="text-xs font-mono bg-card px-2 py-1 rounded border border-primary/30 text-foreground/80"
              >
                <MathText>{pair}</MathText>
              </span>
            ))}
            <span className="text-xs text-muted-foreground self-center">...</span>
          </div>
        </div>
      )}

      {/* Finite satisfiability */}
      {(phase === 'finite' || phase === 'compactness' || phase === 'done') && (
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">
            Step 2: Every finite subset is satisfiable
          </p>
          {finiteExamples.slice(0, finiteSubsetIdx + 1).map((ex, i) => (
            <p key={i} className="text-xs text-foreground/80 mb-1 font-mono">
              <MathText>{ex}</MathText>
            </p>
          ))}
        </div>
      )}

      {/* Compactness */}
      {(phase === 'compactness' || phase === 'done') && (
        <div className="bg-primary/10 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium text-module">
            Step 3: By the Compactness Theorem, the whole theory has a model -- and it must
            interpret all the c&apos;s as distinct elements, giving cardinality {'\u2265'} <MathText>{TARGET_LABELS[target]}</MathText>.
          </p>
        </div>
      )}

      {phase === 'done' && (
        <div className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-lg p-4">
          <p className="text-sm text-module font-medium">
            The expanded model now has {elements.length} elements, representing a model of
            cardinality <MathText>{TARGET_LABELS[target]}</MathText>. Every first-order property of the original
            countable model is preserved.
          </p>
        </div>
      )}
    </div>
  );
}
