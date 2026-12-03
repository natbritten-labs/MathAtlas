'use client';

import React, { useEffect, useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Seg {
  t: string;
  /** true = this is the redex, the part the next computation rule will rewrite */
  hot?: boolean;
}

interface Frame {
  segs: Seg[];
  /** which computation rule produced this frame from the previous one */
  rule?: string;
}

interface Preset {
  id: string;
  name: string;
  definition: string[];
  frames: Frame[];
  /** shown when the final frame is reached */
  finale?: string;
  danger?: boolean;
}

const PRESETS: Preset[] = [
  {
    id: 'double',
    name: 'double(2)',
    definition: [
      'double(0)       :≡ 0',
      'double(succ(n)) :≡ succ(succ(double(n)))',
    ],
    frames: [
      { segs: [{ t: 'double(succ(succ(0)))', hot: true }] },
      {
        segs: [{ t: 'succ(succ(' }, { t: 'double(succ(0))', hot: true }, { t: '))' }],
        rule: 'double(succ(n)) ≡ succ(succ(double(n)))',
      },
      {
        segs: [{ t: 'succ(succ(succ(succ(' }, { t: 'double(0)', hot: true }, { t: '))))' }],
        rule: 'double(succ(n)) ≡ succ(succ(double(n)))',
      },
      {
        segs: [{ t: 'succ(succ(succ(succ(0))))' }],
        rule: 'double(0) ≡ 0',
      },
    ],
    finale:
      'double(2) ≡ 4 — a judgmental equality. No proof was needed: the definition simply computes, gear by gear.',
  },
  {
    id: 'add',
    name: 'add(2, 2)',
    definition: [
      'add(0, m)       :≡ m',
      'add(succ(n), m) :≡ succ(add(n, m))',
      '— writing 2 for succ(succ(0))',
    ],
    frames: [
      { segs: [{ t: 'add(succ(succ(0)), 2)', hot: true }] },
      {
        segs: [{ t: 'succ(' }, { t: 'add(succ(0), 2)', hot: true }, { t: ')' }],
        rule: 'add(succ(n), m) ≡ succ(add(n, m))',
      },
      {
        segs: [{ t: 'succ(succ(' }, { t: 'add(0, 2)', hot: true }, { t: '))' }],
        rule: 'add(succ(n), m) ≡ succ(add(n, m))',
      },
      {
        segs: [{ t: 'succ(succ(2))' }],
        rule: 'add(0, m) ≡ m',
      },
    ],
    finale:
      'succ(succ(2)) is succ(succ(succ(succ(0)))), which is 4. Note the recursor only ever peeled succ off the FIRST argument — that asymmetry is why 2 + 2 ≡ 4 is free but n + 1 = 1 + n needs a proof.',
  },
  {
    id: 'bool',
    name: 'if-then-else',
    definition: [
      'isZero(0)       :≡ true',
      'isZero(succ(n)) :≡ false',
      'if true  then c₁ else c₂ ≡ c₁      (the Bool recursor)',
      'if false then c₁ else c₂ ≡ c₂',
    ],
    frames: [
      {
        segs: [{ t: 'if ' }, { t: 'isZero(succ(0))', hot: true }, { t: ' then 1 else 0' }],
      },
      {
        segs: [{ t: 'if false then 1 else 0', hot: true }],
        rule: 'isZero(succ(n)) ≡ false',
      },
      {
        segs: [{ t: '0' }],
        rule: 'if false then c₁ else c₂ ≡ c₂',
      },
    ],
    finale:
      'if-then-else is not a primitive: it is the eliminator of the two-constructor type Bool, and its computation rules are just the eliminator meeting each constructor.',
  },
  {
    id: 'danger',
    name: 'danger: runaway f',
    definition: [
      'f(succ(n)) :≡ f(succ(succ(n)))   — NOT built from the recursor',
      '— writing k for succᵏ(0)',
    ],
    frames: [
      { segs: [{ t: 'f(1)', hot: true }] },
      ...Array.from({ length: 8 }, (_, i) => ({
        segs: [{ t: `f(${i + 2})`, hot: true }],
        rule: 'f(succ(n)) ≡ f(succ(succ(n)))  — the argument grew',
      })),
    ],
    danger: true,
    finale:
      'Never terminates — not a valid definition. The recursor only hands you the value at n while defining the value at succ(n), so every legal definition must compute. Type theory refuses this equation outright.',
  },
];

/**
 * A step-through reducer: watch the natural-number and boolean recursors
 * compute, one rule application at a time, with the redex highlighted.
 */
export function RecursionMachine({ className = '' }: { className?: string }) {
  const [presetId, setPresetId] = useState(PRESETS[0].id);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const atEnd = step >= preset.frames.length - 1;
  const frame = preset.frames[step];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        const last = preset.frames.length - 1;
        if (s >= last) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 850);
    return () => window.clearInterval(id);
  }, [playing, preset]);

  const selectPreset = (id: string) => {
    setPresetId(id);
    setStep(0);
    setPlaying(false);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => selectPreset(p.id)}
            className={`px-3 py-2 rounded-md text-sm font-medium font-mono transition-colors ${
              presetId === p.id
                ? p.danger
                  ? 'bg-red-600 text-white'
                  : 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground/80 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* definition */}
      <div className="rounded-md border border-border bg-muted/50 px-4 py-3">
        <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
          Definition
        </div>
        <pre className="font-mono text-xs leading-relaxed text-foreground/80 whitespace-pre-wrap">
          {preset.definition.join('\n')}
        </pre>
      </div>

      {/* machine */}
      <div className="rounded-lg border border-border bg-gray-950 p-4">
        {/* trace of earlier frames */}
        {step > 0 && (
          <div className="mb-3 space-y-1 border-b border-gray-800 pb-3">
            {preset.frames.slice(0, step).map((f, i) => (
              <div key={i} className="font-mono text-xs text-gray-600 flex gap-3">
                <span className="text-gray-700 select-none">{i === 0 ? ' ' : '≡'}</span>
                <span>{f.segs.map((s) => s.t).join('')}</span>
              </div>
            ))}
          </div>
        )}

        {/* current expression, redex highlighted */}
        <div className="font-mono text-base sm:text-lg leading-relaxed break-all">
          {frame.segs.map((seg, i) => (
            <span
              key={`${step}-${i}`}
              className={
                seg.hot
                  ? preset.danger
                    ? 'text-red-300 bg-red-500/20 rounded-sm px-0.5'
                    : 'text-violet-300 bg-violet-500/20 rounded-sm px-0.5'
                  : 'text-gray-300'
              }
            >
              {seg.t}
            </span>
          ))}
        </div>
        <div className="mt-2 text-xs text-gray-500 min-h-[1rem]">
          {frame.rule
            ? `applied: ${frame.rule}`
            : 'highlighted: the redex — the part a computation rule can rewrite'}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton
          primary
          size="default"
          onClick={() => setStep((s) => Math.min(s + 1, preset.frames.length - 1))}
          disabled={atEnd}
        >
          Step
        </ActionButton>
        <ActionButton onClick={() => setPlaying((p) => !p)} size="default" disabled={atEnd}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            setStep(0);
            setPlaying(false);
          }}
          size="default"
          disabled={step === 0}
        >
          Reset
        </ActionButton>
        <span className="text-xs text-muted-foreground font-mono">
          step {step} / {preset.frames.length - 1}
        </span>
      </div>

      {atEnd && preset.finale && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            preset.danger
              ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300'
              : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          {preset.danger && <span className="font-semibold">Cut off after 8 steps. </span>}
          {preset.finale}
        </div>
      )}
    </div>
  );
}
