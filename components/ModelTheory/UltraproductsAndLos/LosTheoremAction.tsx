'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Sentence {
  id: string;
  formula: string;
  description: string;
  trueIn: boolean[]; // true/false for each factor
}

const FACTOR_LABELS = ['Z/2Z', 'Z/3Z', 'Z/5Z', 'Z/7Z', 'Z/11Z'];

const SENTENCES: Sentence[] = [
  { id: 'inverses', formula: '\u2200x\u2203y(x + y = 0)', description: 'Every element has an additive inverse', trueIn: [true, true, true, true, true] },
  { id: 'idempotents', formula: '\u2200x(x \u00b7 x = x \u2192 x = 0 \u2228 x = 1)', description: 'The only idempotents are 0 and 1', trueIn: [true, true, true, true, true] },
  { id: 'char2', formula: '\u2200x(x + x = 0)', description: 'Characteristic 2', trueIn: [true, false, false, false, false] },
  { id: 'exists-sqrt2', formula: '\u2203x(x \u00b7 x = 1 + 1)', description: 'Square root of 2 exists', trueIn: [true, false, false, true, false] },
  { id: 'three-elts', formula: '\u2203x\u2203y\u2203z(x \u2260 y \u2227 y \u2260 z \u2227 x \u2260 z)', description: 'At least 3 elements', trueIn: [false, true, true, true, true] },
];

// On a finite index set every ultrafilter is principal, so those are the only choices
type UltrafilterChoice = { type: 'principal'; index: number };

export function LosTheoremAction() {
  const [sentenceId, setSentenceId] = useState(SENTENCES[0].id);
  const [ultrafilter, setUltrafilter] = useState<UltrafilterChoice>({
    type: 'principal',
    index: 0,
  });
  const [showResult, setShowResult] = useState(false);

  const handleReset = () => {
    setSentenceId(SENTENCES[0].id);
    setUltrafilter({ type: 'principal', index: 0 });
    setShowResult(false);
  };

  const sentence = SENTENCES.find((s) => s.id === sentenceId)!;

  // Compute the set of indices where the sentence is true
  const trueIndices = sentence.trueIn
    .map((t, i) => (t ? i : -1))
    .filter((i) => i >= 0);

  // Check if the true-set is in the ultrafilter
  const isInUltrafilter = (): boolean => {
    return trueIndices.includes(ultrafilter.index);
  };

  const inU = isInUltrafilter();

  const handleCheck = () => {
    setShowResult(true);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          &#x141;o&#x15B;&apos;s Theorem in Action
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      {/* Sentence selector */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-2">
          First-Order Sentence
        </label>
        <div className="space-y-1.5">
          {SENTENCES.map((s) => (
            <ToggleButton
              pressed={sentenceId === s.id}
              onPressedChange={() => {
                setSentenceId(s.id);
                setShowResult(false);
              }}
              size="default"
              key={s.id}
              className="w-full text-left"
            >
              <span className="font-mono">{s.formula}</span>
              <span className="ml-2 text-xs opacity-80">({s.description})</span>
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Factor truth values */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-2">
          Truth in Each Factor
        </label>
        <div className="flex flex-wrap gap-2">
          {FACTOR_LABELS.map((label, i) => {
            const isTrue = sentence.trueIn[i];
            return (
              <div
                key={i}
                className={`px-3 py-2 rounded-lg border text-center text-sm ${
                  isTrue
                    ? 'bg-primary/10 border-primary/30 text-module'
                    : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700 text-red-600 dark:text-red-400'
                }`}
              >
                <div className="font-semibold">{label}</div>
                <div className="text-xs mt-0.5">
                  {isTrue ? '\u2713 True' : '\u2717 False'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* True indices set */}
      <div className="mb-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
        <span className="text-xs text-muted-foreground">
          Set of true indices:{' '}
        </span>
        <span className="font-mono text-sm text-foreground/80">
          {'{'}
          {trueIndices.map((i) => i + 1).join(', ')}
          {'}'}
        </span>
      </div>

      {/* Ultrafilter choice */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-2">
          Ultrafilter
        </label>
        <div className="flex flex-wrap gap-2">
          {FACTOR_LABELS.map((_, i) => (
            <ToggleButton
              pressed={ultrafilter.type === 'principal' &&
                ultrafilter.index === i}
              onPressedChange={() => {
                setUltrafilter({ type: 'principal', index: i });
                setShowResult(false);
              }}
              key={i}
            >
              Principal at {i + 1}
            </ToggleButton>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          With finitely many factors, every ultrafilter is principal — non-principal
          ultrafilters only exist over infinite index sets.
        </p>
      </div>

      {/* Check button */}
      <div className="flex justify-center mb-4">
        <ActionButton primary size="default" onClick={handleCheck}>
          Apply &#x141;o&#x15B;&apos;s Theorem
        </ActionButton>
      </div>

      {/* Result */}
      {showResult && (
        <div
          className={`rounded-lg p-4 border ${
            inU
              ? 'bg-primary/10 border-primary/30'
              : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
          }`}
        >
          <div className="text-sm font-semibold mb-2">
            {inU ? (
              <span className="text-module">
                True in the ultraproduct
              </span>
            ) : (
              <span className="text-red-600 dark:text-red-400">
                False in the ultraproduct
              </span>
            )}
          </div>
          <div className="text-xs text-foreground/80 space-y-1">
            <p>
              The set of indices where the sentence holds is{' '}
              <span className="font-mono">
                {'{'}
                {trueIndices.map((i) => i + 1).join(', ')}
                {'}'}
              </span>.
            </p>
            <p>
              The principal ultrafilter at index {ultrafilter.index + 1}{' '}
              {trueIndices.includes(ultrafilter.index)
                ? 'contains this set (since it contains ' +
                  (ultrafilter.index + 1) +
                  ').'
                : 'does not contain this set (since it does not contain ' +
                  (ultrafilter.index + 1) +
                  ').'}
            </p>
            <p className="font-medium mt-1">
              By &#x141;o&#x15B;&apos;s Theorem: the sentence is{' '}
              {inU ? 'true' : 'false'} in the ultraproduct.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
