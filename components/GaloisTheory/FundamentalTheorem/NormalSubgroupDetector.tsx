'use client';

import React, { useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface SubgroupInfo {
  id: string;
  name: string;
  elements: string[];
  isNormal: boolean;
  conjugationResults: {
    g: string;
    gHgInv: string[];
    equalsH: boolean;
  }[];
  correspondingExtension: string;
  isGaloisExtension: boolean;
}

interface NormalityExample {
  id: string;
  title: string;
  groupName: string;
  subgroups: SubgroupInfo[];
}

const EXAMPLES: NormalityExample[] = [
  {
    id: 'v4',
    title: 'V₄ = Gal(Q(√2,√3)/Q)',
    groupName: 'V₄',
    subgroups: [
      {
        id: 'σ',
        name: '<σ>',
        elements: ['e', 'σ'],
        isNormal: true,
        conjugationResults: [
          { g: 'e', gHgInv: ['e', 'σ'], equalsH: true },
          { g: 'σ', gHgInv: ['e', 'σ'], equalsH: true },
          { g: 'τ', gHgInv: ['e', 'σ'], equalsH: true },
          { g: 'σ·τ', gHgInv: ['e', 'σ'], equalsH: true },
        ],
        correspondingExtension: 'Q(√3)/Q',
        isGaloisExtension: true,
      },
      {
        id: 'τ',
        name: '<τ>',
        elements: ['e', 'τ'],
        isNormal: true,
        conjugationResults: [
          { g: 'e', gHgInv: ['e', 'τ'], equalsH: true },
          { g: 'σ', gHgInv: ['e', 'τ'], equalsH: true },
          { g: 'τ', gHgInv: ['e', 'τ'], equalsH: true },
          { g: 'σ·τ', gHgInv: ['e', 'τ'], equalsH: true },
        ],
        correspondingExtension: 'Q(√2)/Q',
        isGaloisExtension: true,
      },
    ],
  },
  {
    id: 's3',
    title: 'S₃ = Gal(splitting field of x³-2)',
    groupName: 'S₃',
    subgroups: [
      {
        id: 'a3',
        name: 'A₃ = <r>',
        elements: ['e', 'r', 'r²'],
        isNormal: true,
        conjugationResults: [
          { g: 'e', gHgInv: ['e', 'r', 'r²'], equalsH: true },
          { g: 'r', gHgInv: ['e', 'r', 'r²'], equalsH: true },
          { g: 's', gHgInv: ['e', 'r²', 'r'], equalsH: true },
        ],
        correspondingExtension: 'Q(ω)/Q',
        isGaloisExtension: true,
      },
      {
        id: 'hs',
        name: '<s>',
        elements: ['e', 's'],
        isNormal: false,
        conjugationResults: [
          { g: 'e', gHgInv: ['e', 's'], equalsH: true },
          { g: 'r', gHgInv: ['e', 'r²s'], equalsH: false },
          { g: 's', gHgInv: ['e', 's'], equalsH: true },
        ],
        correspondingExtension: 'Q(∛2)/Q',
        isGaloisExtension: false,
      },
    ],
  },
];

export function NormalSubgroupDetector() {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [selectedSg, setSelectedSg] = useState(0);
  const [showConjugations, setShowConjugations] = useState(false);

  const example = EXAMPLES[exampleIdx];
  const subgroup = example.subgroups[selectedSg];

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-3">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => { setExampleIdx(i); setSelectedSg(0); setShowConjugations(false); }}
              key={ex.id}
            >
              {ex.title}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {example.subgroups.map((sg, i) => (
            <ToggleButton
              pressed={i === selectedSg}
              onPressedChange={() => { setSelectedSg(i); setShowConjugations(false); }}
              key={sg.id}
            >
              H = {sg.name}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="p-4">
        <div className="mb-4">
          <p className="text-sm text-foreground/80 mb-2">
            <strong>H = {subgroup.name}</strong> = {'{'}{subgroup.elements.join(', ')}{'}'}
          </p>
          <p className="text-xs text-muted-foreground">
            Testing normality: is gHg<sup>-1</sup> = H for all g in {example.groupName}?
          </p>
        </div>

        <ActionButton onClick={() => setShowConjugations(true)} size="default" className="mb-4">
          Test Conjugations
        </ActionButton>

        {showConjugations && (
          <div className="space-y-2 mb-4">
            {subgroup.conjugationResults.map((result, i) => (
              <div
                key={i}
                className={`flex items-center gap-3 p-2 rounded-lg text-sm ${
                  result.equalsH
                    ? 'bg-emerald-50 dark:bg-emerald-900/20'
                    : 'bg-red-50 dark:bg-red-900/20'
                }`}
              >
                <span className="font-mono text-foreground/80 w-24 shrink-0">
                  g = {result.g}
                </span>
                <span className="text-gray-400">:</span>
                <span className="font-mono text-xs text-foreground/80">
                  gHg<sup>-1</sup> = {'{'}{result.gHgInv.join(', ')}{'}'}
                </span>
                <span className={`ml-auto font-bold text-sm ${
                  result.equalsH
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-500 dark:text-red-400'
                }`}>
                  {result.equalsH ? '= H' : '!= H'}
                </span>
              </div>
            ))}
          </div>
        )}

        {showConjugations && (
          <div className={`rounded-lg p-4 ${
            subgroup.isNormal
              ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800'
              : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
          }`}>
            <p className={`font-semibold text-sm mb-1 ${
              subgroup.isNormal
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-red-700 dark:text-red-300'
            }`}>
              {subgroup.name} is {subgroup.isNormal ? 'normal' : 'NOT normal'} in {example.groupName}
            </p>
            <p className="text-xs text-muted-foreground">
              Corresponding extension {subgroup.correspondingExtension} is{' '}
              <strong>{subgroup.isGaloisExtension ? 'Galois' : 'not Galois'}</strong> over Q
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
