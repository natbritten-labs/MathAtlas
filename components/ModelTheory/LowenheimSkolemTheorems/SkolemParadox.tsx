'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type ViewMode = 'internal' | 'external';

interface SetElement {
  id: number;
  name: string;
  internalDesc: string;
  externalDesc: string;
  internalType: string;
  members: number[];
}

const MODEL_ELEMENTS: SetElement[] = [
  {
    id: 0,
    name: '\u2205',
    internalDesc: 'The empty set',
    externalDesc: 'Element #0 of the countable model',
    internalType: 'finite set',
    members: [],
  },
  {
    id: 1,
    name: '\u03C9',
    internalDesc: 'The set of natural numbers (countably infinite)',
    externalDesc: 'Element #1 -- the model\'s version of \u03C9',
    internalType: 'countably infinite',
    members: [0, 3, 4, 5],
  },
  {
    id: 2,
    name: 'P(\u03C9)',
    internalDesc: 'The power set of \u03C9 -- uncountably many subsets',
    externalDesc: 'Element #2 -- but only countably many elements are "\u2208" it',
    internalType: 'uncountable',
    members: [0, 1, 6, 7, 8],
  },
  {
    id: 3,
    name: '0',
    internalDesc: 'The natural number zero (\u2205)',
    externalDesc: 'Element #3 of the countable model',
    internalType: 'finite ordinal',
    members: [],
  },
  {
    id: 4,
    name: '1',
    internalDesc: 'The natural number one ({0})',
    externalDesc: 'Element #4 of the countable model',
    internalType: 'finite ordinal',
    members: [3],
  },
  {
    id: 5,
    name: '2',
    internalDesc: 'The natural number two ({0,1})',
    externalDesc: 'Element #5 of the countable model',
    internalType: 'finite ordinal',
    members: [3, 4],
  },
  {
    id: 6,
    name: 'A',
    internalDesc: 'A subset of \u03C9 (the even numbers)',
    externalDesc: 'Element #6 -- one of countably many "subsets of \u03C9"',
    internalType: 'countably infinite subset',
    members: [3, 5],
  },
  {
    id: 7,
    name: 'B',
    internalDesc: 'A subset of \u03C9 (the primes)',
    externalDesc: 'Element #7 -- another "subset of \u03C9"',
    internalType: 'countably infinite subset',
    members: [5],
  },
  {
    id: 8,
    name: '\u211D',
    internalDesc: 'The real numbers -- uncountable, of cardinality 2^{\u2135\u2080}',
    externalDesc: 'Element #8 -- the model "thinks" this is uncountable, but it is just one element',
    internalType: 'uncountable',
    members: [],
  },
];

export function SkolemParadox() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('internal');

  const handleReset = () => {
    setSelectedId(null);
    setViewMode('internal');
  };

  const selected = selectedId !== null ? MODEL_ELEMENTS.find((e) => e.id === selectedId) : null;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Skolem&apos;s Paradox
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
        A countable model of ZFC &quot;thinks&quot; uncountable sets exist. Click elements to
        explore the gap between the model&apos;s internal perspective and the external reality.
        Toggle between views to see the paradox.
      </p>

      {/* View toggle */}
      <div className="flex gap-2 mb-4">
        <ToggleButton
          pressed={viewMode === 'internal'}
          onPressedChange={() => setViewMode('internal')}
          size="default"
        >
          Internal View
        </ToggleButton>
        <ToggleButton
          pressed={viewMode === 'external'}
          onPressedChange={() => setViewMode('external')}
          size="default"
        >
          External View
        </ToggleButton>
      </div>

      {/* Model elements grid */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {MODEL_ELEMENTS.map((el) => {
          const isSelected = selectedId === el.id;
          const isUncountable = el.internalType === 'uncountable';
          return (
            <button
              key={el.id}
              onClick={() => setSelectedId(el.id)}
              className={`p-3 rounded-lg border text-left transition-all ${
                isSelected
                  ? 'border-emerald-500 bg-primary/10 shadow-md'
                  : 'border-border bg-gray-50 dark:bg-gray-700/50 hover:border-emerald-300 dark:hover:border-emerald-600'
              }`}
            >
              <div className="font-mono font-bold text-sm text-foreground">
                <MathText>{viewMode === 'internal' ? el.name : `#${el.id}`}</MathText>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                <MathText>{viewMode === 'internal' ? el.internalType : 'element'}</MathText>
              </div>
              {viewMode === 'internal' && isUncountable && (
                <span className="inline-block mt-1 text-xs px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                  uncountable
                </span>
              )}
              {viewMode === 'external' && (
                <span className="inline-block mt-1 text-xs px-1.5 py-0.5 rounded bg-primary/10 text-module">
                  countable
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected element detail */}
      {selected && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-3 mb-2">
            <span className="font-mono font-bold text-lg text-module">
              <MathText>{selected.name}</MathText>
            </span>
            <span className="text-sm text-muted-foreground">
              (element #{selected.id})
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className={`p-3 rounded-lg border ${
              viewMode === 'internal'
                ? 'border-emerald-300 dark:border-emerald-600 bg-primary/10'
                : 'border-border bg-card'
            }`}>
              <p className="text-xs font-medium text-muted-foreground mb-1">
                Internal (what the model thinks):
              </p>
              <p className="text-sm text-foreground/80">
                <MathText>{selected.internalDesc}</MathText>
              </p>
            </div>
            <div className={`p-3 rounded-lg border ${
              viewMode === 'external'
                ? 'border-emerald-300 dark:border-emerald-600 bg-primary/10'
                : 'border-border bg-card'
            }`}>
              <p className="text-xs font-medium text-muted-foreground mb-1">
                External (what we see):
              </p>
              <p className="text-sm text-foreground/80">
                <MathText>{selected.externalDesc}</MathText>
              </p>
            </div>
          </div>
          {selected.members.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-muted-foreground mb-1">
                Elements the model says are &quot;in&quot; this set:
              </p>
              <div className="flex gap-1.5 flex-wrap">
                {selected.members.map((mId) => {
                  const mem = MODEL_ELEMENTS.find((e) => e.id === mId);
                  return (
                    <ActionButton
                      onClick={() => setSelectedId(mId)}
                      key={mId}
                      className="font-mono"
                    >
                      <MathText>{mem?.name ?? `#${mId}`}</MathText>
                    </ActionButton>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Paradox explanation */}
      <div className="bg-primary/10 rounded-lg p-4">
        <p className="text-sm text-foreground/80">
          <strong>The resolution:</strong> &quot;uncountable&quot; is defined internally by the
          non-existence of a bijection with {'\u03C9'} -- but the model is missing most
          bijections. From outside, we see that P({'\u03C9'}) has only countably many elements
          in the model, but the model lacks any internal bijection between {'\u03C9'} and
          P({'\u03C9'}), so it correctly satisfies the ZFC theorem (Cantor&apos;s theorem) that P({'\u03C9'}) is
          uncountable. The concept of cardinality is relative to the model.
        </p>
      </div>
    </div>
  );
}
