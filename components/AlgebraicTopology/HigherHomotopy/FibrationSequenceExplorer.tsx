'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface FibrationPreset {
  name: string;
  fiber: string;
  total: string;
  base: string;
  description: string;
  sequence: SequenceEntry[];
}

interface SequenceEntry {
  n: number;
  groupF: string;
  groupE: string;
  groupB: string;
  mapFE: string;
  mapEB: string;
  mapBF: string;
  explanation: string;
  highlight: 'F' | 'E' | 'B' | 'mapFE' | 'mapEB' | 'mapBF';
}

const PRESETS: Record<string, FibrationPreset> = {
  hopf: {
    name: 'Hopf Fibration',
    fiber: 'S\u00B9',
    total: 'S\u00B3',
    base: 'S\u00B2',
    description:
      'The Hopf fibration S\u00B9 \u2192 S\u00B3 \u2192 S\u00B2 is the most important fibration in topology. Its long exact sequence reveals \u03C0\u2083(S\u00B2) = \u2124.',
    sequence: [
      {
        n: 3,
        groupF: '\u03C0\u2083(S\u00B9) = 0',
        groupE: '\u03C0\u2083(S\u00B3) = \u2124',
        groupB: '\u03C0\u2083(S\u00B2)',
        mapFE: 'i*',
        mapEB: 'p*',
        mapBF: '\u2202',
        explanation:
          'Since \u03C0\u2083(S\u00B9) = 0, exactness forces p*: \u03C0\u2083(S\u00B3) \u2192 \u03C0\u2083(S\u00B2) to be injective. So \u03C0\u2083(S\u00B2) contains at least \u2124.',
        highlight: 'mapEB',
      },
      {
        n: 2,
        groupF: '\u03C0\u2082(S\u00B9) = 0',
        groupE: '\u03C0\u2082(S\u00B3) = 0',
        groupB: '\u03C0\u2082(S\u00B2) = \u2124',
        mapFE: 'i*',
        mapEB: 'p*',
        mapBF: '\u2202',
        explanation:
          'The connecting homomorphism \u2202: \u03C0\u2082(S\u00B2) \u2192 \u03C0\u2081(S\u00B9) is an isomorphism! Both sides are \u2124. This is the key computation of the Hopf fibration.',
        highlight: 'mapBF',
      },
      {
        n: 1,
        groupF: '\u03C0\u2081(S\u00B9) = \u2124',
        groupE: '\u03C0\u2081(S\u00B3) = 0',
        groupB: '\u03C0\u2081(S\u00B2) = 0',
        mapFE: 'i*',
        mapEB: 'p*',
        mapBF: '\u2202',
        explanation:
          'The fiber S\u00B9 has fundamental group \u2124, but it maps to the trivial group in S\u00B3 (which is simply connected). Exactness forces \u2202 at n=2 to be surjective.',
        highlight: 'F',
      },
    ],
  },
  covering: {
    name: 'Universal Covering',
    fiber: '\u2124 (discrete)',
    total: '\u211D',
    base: 'S\u00B9',
    description:
      'The universal covering \u2124 \u2192 \u211D \u2192 S\u00B9 (via t \u21A6 e^{2\u03C0it}) shows that \u03C0\u2081(S\u00B9) = \u2124 from the long exact sequence.',
    sequence: [
      {
        n: 1,
        groupF: '\u03C0\u2081(\u2124) = 0',
        groupE: '\u03C0\u2081(\u211D) = 0',
        groupB: '\u03C0\u2081(S\u00B9)',
        mapFE: 'i*',
        mapEB: 'p*',
        mapBF: '\u2202',
        explanation:
          'Both \u2124 (discrete) and \u211D (contractible) have trivial \u03C0\u2081. The connecting map \u2202: \u03C0\u2081(S\u00B9) \u2192 \u03C0\u2080(\u2124) will be key.',
        highlight: 'mapBF',
      },
      {
        n: 0,
        groupF: '\u03C0\u2080(\u2124) = \u2124',
        groupE: '\u03C0\u2080(\u211D) = 0',
        groupB: '\u03C0\u2080(S\u00B9) = 0',
        mapFE: 'i*',
        mapEB: 'p*',
        mapBF: '\u2202',
        explanation:
          'Exactness at \u03C0\u2080(\u2124): ker(i*) = im(\u2202). Since i* maps \u2124 \u2192 0, the kernel is all of \u2124. So \u2202 is surjective onto \u2124. Combined with injectivity, \u2202: \u03C0\u2081(S\u00B9) \u2245 \u2124.',
        highlight: 'F',
      },
    ],
  },
  loopspace: {
    name: 'Path-Loop Fibration',
    fiber: '\u03A9X',
    total: 'PX',
    base: 'X',
    description:
      'The path-loop fibration \u03A9X \u2192 PX \u2192 X shows that \u03C0\u2099(X) \u2245 \u03C0\u2099\u208B\u2081(\u03A9X). The path space PX is contractible, so the connecting map is an isomorphism.',
    sequence: [
      {
        n: 2,
        groupF: '\u03C0\u2082(\u03A9X) = \u03C0\u2083(X)',
        groupE: '\u03C0\u2082(PX) = 0',
        groupB: '\u03C0\u2082(X)',
        mapFE: 'i*',
        mapEB: 'p*',
        mapBF: '\u2202',
        explanation:
          'PX is contractible, so \u03C0\u2099(PX) = 0 for all n. The connecting map \u2202: \u03C0\u2082(X) \u2192 \u03C0\u2081(\u03A9X) is an isomorphism. In general, \u03C0\u2099(X) \u2245 \u03C0\u2099\u208B\u2081(\u03A9X).',
        highlight: 'mapBF',
      },
      {
        n: 1,
        groupF: '\u03C0\u2081(\u03A9X) = \u03C0\u2082(X)',
        groupE: '\u03C0\u2081(PX) = 0',
        groupB: '\u03C0\u2081(X)',
        mapFE: 'i*',
        mapEB: 'p*',
        mapBF: '\u2202',
        explanation:
          'Again PX contractible gives \u2202: \u03C0\u2081(X) \u2245 \u03C0\u2080(\u03A9X). The loop space "shifts dimensions down by one" \u2014 this is the foundation of stable homotopy theory.',
        highlight: 'mapBF',
      },
    ],
  },
};

/**
 * Demo 2: Fibration Long Exact Sequence Explorer
 * Step through the long exact sequence of homotopy groups from a fibration.
 */
export function FibrationSequenceExplorer() {
  const [presetKey, setPresetKey] = useState<string>('hopf');
  const [step, setStep] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const preset = PRESETS[presetKey];
  const entry = preset.sequence[step];

  const handlePresetChange = (key: string) => {
    setPresetKey(key);
    setStep(0);
  };

  const handlePrev = () => {
    setStep((s) => Math.max(0, s - 1));
  };

  const handleNext = () => {
    setStep((s) => Math.min(preset.sequence.length - 1, s + 1));
  };

  // Scroll active step into view
  useEffect(() => {
    if (scrollRef.current) {
      const active = scrollRef.current.querySelector('[data-active="true"]');
      if (active) {
        active.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [step]);

  const groupBoxClass = (which: 'F' | 'E' | 'B', active: boolean) => {
    const base =
      'px-3 py-2 rounded-lg text-center min-w-[120px] transition-all duration-300 border-2';
    if (active && entry.highlight === which) {
      return `${base} border-rose-500 bg-primary/10 shadow-lg shadow-rose-200 dark:shadow-rose-900/30`;
    }
    if (active) {
      return `${base} border-primary/30 bg-card`;
    }
    return `${base} border-border bg-muted/50 opacity-50`;
  };

  const arrowClass = (which: 'mapFE' | 'mapEB' | 'mapBF', active: boolean) => {
    if (active && entry.highlight === which) {
      return 'text-module font-bold';
    }
    if (active) {
      return 'text-muted-foreground';
    }
    return 'text-gray-300 dark:text-gray-600';
  };

  return (
    <div>
      {/* Preset selector */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {Object.entries(PRESETS).map(([key, p]) => (
          <ToggleButton
            pressed={presetKey === key}
            onPressedChange={() => handlePresetChange(key)}
            key={key}
          >
            <MathText>{p.name}</MathText>
          </ToggleButton>
        ))}
        <ActionButton onClick={() => { setStep(0); }} aria-label="Reset">
          <RotateCcw className="w-4 h-4" />
        </ActionButton>
      </div>

      {/* Fibration summary */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-center gap-3 mb-3">
          <span className="bg-card px-3 py-1 rounded-lg text-sm font-mono font-medium text-foreground shadow-sm">
            <MathText>{preset.fiber}</MathText>
          </span>
          <span className="text-rose-400">&rarr;</span>
          <span className="bg-card px-3 py-1 rounded-lg text-sm font-mono font-medium text-foreground shadow-sm">
            <MathText>{preset.total}</MathText>
          </span>
          <span className="text-rose-400">&rarr;</span>
          <span className="bg-card px-3 py-1 rounded-lg text-sm font-mono font-medium text-foreground shadow-sm">
            <MathText>{preset.base}</MathText>
          </span>
        </div>
        <p className="text-xs text-foreground/80 text-center">
          <MathText>{preset.description}</MathText>
        </p>
      </div>

      {/* Long exact sequence display */}
      <div
        ref={scrollRef}
        className="overflow-x-auto pb-2 mb-4"
      >
        <div className="flex items-center gap-1 min-w-max px-2">
          <span className="text-gray-400 text-sm">&hellip;</span>
          {preset.sequence.map((seq, i) => {
            const active = i === step;
            return (
              <React.Fragment key={i}>
                {/* → πₙ(F) */}
                <span className={arrowClass('mapBF', active)}>&nbsp;⟶&nbsp;</span>
                <div
                  data-active={active}
                  className={groupBoxClass('F', active)}
                >
                  <div className="text-[10px] text-muted-foreground mb-0.5">
                    Fiber
                  </div>
                  <div className="text-xs font-mono font-medium text-foreground">
                    <MathText>{seq.groupF}</MathText>
                  </div>
                </div>

                {/* → πₙ(E) */}
                <span className={arrowClass('mapFE', active)}>
                  &nbsp;<span className="text-[10px]"><MathText>{seq.mapFE}</MathText></span>&nbsp;&rarr;&nbsp;
                </span>
                <div className={groupBoxClass('E', active)}>
                  <div className="text-[10px] text-muted-foreground mb-0.5">
                    Total
                  </div>
                  <div className="text-xs font-mono font-medium text-foreground">
                    <MathText>{seq.groupE}</MathText>
                  </div>
                </div>

                {/* → πₙ(B) */}
                <span className={arrowClass('mapEB', active)}>
                  &nbsp;<span className="text-[10px]"><MathText>{seq.mapEB}</MathText></span>&nbsp;&rarr;&nbsp;
                </span>
                <div className={groupBoxClass('B', active)}>
                  <div className="text-[10px] text-muted-foreground mb-0.5">
                    Base
                  </div>
                  <div className="text-xs font-mono font-medium text-foreground">
                    <MathText>{seq.groupB}</MathText>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
          <span className="text-gray-400 text-sm">&nbsp;&rarr;&nbsp;&hellip;</span>
        </div>
      </div>

      {/* Step navigation & explanation */}
      <div className="flex items-center gap-2 mb-3">
        <ActionButton onClick={handlePrev} disabled={step === 0} aria-label="Previous step">
          <ChevronLeft className="w-4 h-4" />
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          Step {step + 1} of {preset.sequence.length} &mdash; n = {entry.n}
        </span>
        <ActionButton
          onClick={handleNext}
          disabled={step === preset.sequence.length - 1}
          aria-label="Next step"
        >
          <ChevronRight className="w-4 h-4" />
        </ActionButton>
      </div>

      {/* Explanation box */}
      <div className="bg-card border border-primary/30 rounded-lg p-4">
        <p className="text-sm text-foreground/80">
          <MathText>{entry.explanation}</MathText>
        </p>
        <div className="mt-2 flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-rose-500" />
          <span className="text-xs text-muted-foreground">
            Exactness: ker = im at each node &mdash; highlighted box shows the key group or map at this step
          </span>
        </div>
      </div>
    </div>
  );
}
