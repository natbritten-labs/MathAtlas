'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { classify, image, type PartialFunction } from '@/lib/set-theory/functions';
import { freshSeed, seededRng, randomInt } from '@/lib/crypto/random';
import { ArrowDiagram, defaultNames } from '../shared/ArrowDiagram';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { numberWord, verdicts } from './verdicts';
import { VerdictBadge } from './VerdictBadge';

/**
 * Demo 1, "Draw a function": the reader draws arrows from A to B and three badges (injective,
 * surjective, bijective) update from `classify`, with the witness lit up in the diagram: the two
 * colliding arrows in rose, the missed targets ringed in orange. A line of counting facts says what
 * the sizes alone already decide (the pigeonhole principle).
 */

interface Preset {
  id: string;
  label: string;
  n: number;
  m: number;
  f: number[];
}

const PRESETS: Preset[] = [
  { id: 'bijection', label: 'A bijection', n: 4, m: 4, f: [2, 0, 3, 1] },
  { id: 'collapse', label: 'Collapse to one point', n: 4, m: 3, f: [1, 1, 1, 1] },
  { id: 'injection', label: 'Injection into a bigger set', n: 3, m: 5, f: [1, 4, 2] },
  { id: 'surjection', label: 'Surjection from a bigger set', n: 5, m: 3, f: [0, 2, 1, 2, 0] },
  { id: 'empty', label: 'The empty function', n: 0, m: 3, f: [] },
];

/** First paint: one collision and one missed target, so every badge has something to say. */
const START: PartialFunction = [1, 3, 1, 0];

export function DrawAFunction() {
  const [n, setN] = useState(4);
  const [m, setM] = useState(4);
  const [f, setF] = useState<PartialFunction>(START);

  const resize = (nn: number, mm: number) => {
    setF((old) => Array.from({ length: nn }, (_, i) => {
      const t = old[i];
      return t !== null && t !== undefined && t < mm ? t : null;
    }));
    setN(nn);
    setM(mm);
  };

  const shuffle = () => {
    if (m === 0) return;
    const rng = seededRng(freshSeed());
    setF(Array.from({ length: n }, () => randomInt(rng, m)));
  };

  const cls = useMemo(() => classify(f, m), [f, m]);
  const dNames = useMemo(() => defaultNames(0, n), [n]);
  const cNames = useMemo(() => defaultNames(1, m), [m]);
  const v = useMemo(() => verdicts(f, m, dNames, cNames), [f, m, dNames, cNames]);
  const img = image(f);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:p-4">
        <ArrowDiagram
          n={n}
          m={m}
          value={f}
          onChange={setF}
          highlight="auto"
          ariaLabel="Draw a function from A to B"
        />
        <div className="space-y-3">
          <div className="grid gap-2" aria-live="polite">
            <VerdictBadge name="Injective" alias="one-to-one" v={v.injective} />
            <VerdictBadge name="Surjective" alias="onto" v={v.surjective} />
            <VerdictBadge name="Bijective" alias="both" v={v.bijective} />
          </div>
          <div className="rounded-lg border bg-muted/30 p-3 text-sm">
            <div className="mb-1 text-xs text-muted-foreground">The same function in symbols</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono">
              {n === 0 ? (
                <span>f = ∅ (no arrows)</span>
              ) : (
                f.map((t, i) => (
                  <span key={i} style={{ color: t === null ? INK.muted : undefined }}>
                    <span style={{ color: INK.a }}>{dNames[i]}</span> ↦ {t === null ? '?' : <span style={{ color: INK.b }}>{cNames[t]}</span>}
                  </span>
                ))
              )}
            </div>
            <div className="mt-2 font-mono">
              image f(A) = <span style={{ color: INK.result }}>{img.length ? `{${img.map((t) => cNames[t]).join(', ')}}` : '∅'}</span>
              {cls.total && <span className="text-muted-foreground"> ({img.length} of {m})</span>}
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size of A" value={n} min={0} max={7} onValueChange={(x) => resize(x, m)} tone="cyan" />
          <LabeledSlider label="Size of B" value={m} min={0} max={7} onValueChange={(x) => resize(n, x)} tone="amber" />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              onClick={() => {
                setN(p.n);
                setM(p.m);
                setF(p.f);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
          <ActionButton onClick={shuffle} disabled={m === 0 && n > 0} primary>
            Shuffle
          </ActionButton>
          <ActionButton onClick={() => setF(new Array(n).fill(null))} disabled={f.every((t) => t === null)}>
            Remove all arrows
          </ActionButton>
        </div>
        <DemoCallout>{countingFact(n, m)}</DemoCallout>
        <Legend>
          <Key colour={INK.a}>domain A</Key>
          <Key colour={INK.b}>codomain B</Key>
          <Key colour={INK.bad}>two arrows on one target</Key>
          <Key colour={INK.missed} dashed>
            target nothing reaches
          </Key>
          <Key colour={INK.handle}>picked</Key>
        </Legend>
        <DemoNote>
          Drag from an element of A to an element of B, or tap one and then the other (keyboard: Tab, Enter, then Tab or arrow keys to a target, Enter). Drawing again
          from the same element moves its arrow; tapping a picked element a second time removes its arrow. Shuffle picks a random function of the current sizes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** What the sizes alone decide, before any arrow is drawn. */
function countingFact(n: number, m: number): string {
  const N = numberWord(n);
  const M = numberWord(m);
  if (n === 0) {
    return m === 0
      ? 'With A = B = ∅ there is exactly one function, the empty one, and it is a bijection: nothing to clash, nothing to miss.'
      : `With A = ∅ there is exactly one function, the empty function. It is injective (no two inputs can clash), but not surjective: with no arrows at all, none of the ${M} targets is reached.`;
  }
  if (m === 0) return `With |A| = ${n} and B = ∅ there is no function at all: the inputs have nowhere to go.`;
  if (n > m)
    return `With |A| = ${n} and |B| = ${m} no function can be injective: ${N} arrows, ${M} target${m === 1 ? '' : 's'} (the pigeonhole principle). Surjections are possible.`;
  if (n < m)
    return `With |A| = ${n} and |B| = ${m} no function can be surjective: ${N} arrow${n === 1 ? '' : 's'} can reach at most ${N} of the ${M} targets. Injections are possible.`;
  return `With |A| = |B| = ${n}, injective, surjective and bijective are the same thing: ${N} arrows on ${N} different targets must reach every target, and ${N} arrows reaching every target cannot share one.`;
}
