'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { cycles, identityFunction, inverse } from '@/lib/set-theory/functions';
import { cycleNotation, isIdentity, order, power, retarget, sign } from '@/lib/set-theory/composition';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { PermutationCircle, cycleColours } from './PermutationCircle';
import { TwoLine } from './TwoLine';

/**
 * Demo 3, first tab: a permutation of {1, …, n} on a circle and in two-line notation, both editable.
 * Its cycles are coloured and written in cycle notation; Play / Step moves every token along its
 * arrow, each cycle rotating on its own, until all are home after lcm(cycle lengths) steps.
 */

const SECONDS_PER_STEP = 0.8;

const names = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));

/** (1 3 5)(2 4): the example in the lesson text, order 6. */
const START = [2, 3, 4, 1, 0];

export function CyclesPanel() {
  const [p, setPRaw] = useState<number[]>(START);
  const [showInverse, setShowInverse] = useState(false);
  const [k, setK] = useState(0);
  const [t, setT] = useState(0);
  const [moving, setMoving] = useState(false);
  const [autoplay, setAutoplay] = useState(false);

  const n = p.length;
  const nm = useMemo(() => names(n), [n]);
  // The map on screen: p, or its inverse with every arrow reversed.
  const q = useMemo(() => (showInverse ? (inverse(p, n) ?? p) : p), [p, n, showInverse]);
  const ord = useMemo(() => order(q), [q]);
  const cs = useMemo(() => cycles(q) ?? [], [q]);
  const at = useMemo(() => power(q, k % Math.max(1, ord)), [q, k, ord]);
  const home = k > 0 && k % ord === 0;

  const stop = () => {
    setK(0);
    setT(0);
    setMoving(false);
    setAutoplay(false);
  };
  const setP = (next: number[]) => {
    stop();
    setPRaw(next);
  };
  const edit = (from: number, to: number) => {
    // Edit the arrows on screen; when the inverse is shown, store the inverse of the edited map.
    const next = retarget(q, from, to);
    setP(showInverse ? (inverse(next, n) ?? next) : next);
  };

  useAnimationLoop((dt) => {
    const nt = t + dt / SECONDS_PER_STEP;
    if (nt < 1) {
      setT(nt);
      return;
    }
    const nk = k + 1;
    setK(nk);
    setT(0);
    const back = nk % ord === 0;
    if (!autoplay || back) {
      setMoving(false);
      setAutoplay(false);
    }
  }, moving);

  const shuffle = () => {
    const rng = seededRng(freshSeed());
    const next = identityFunction(n);
    for (let i = n - 1; i > 0; i--) {
      const j = randomInt(rng, i + 1);
      [next[i], next[j]] = [next[j], next[i]];
    }
    setP(next);
  };

  const resize = (nn: number) => {
    // Keep the cycles among the first nn elements where possible: send anything leaving the set home.
    const next = identityFunction(nn);
    for (let i = 0; i < nn; i++) {
      let y = p[i] ?? i;
      while (y >= nn) y = p[y];
      next[i] = y;
    }
    setP(isPermutation(next) ? next : identityFunction(nn));
  };

  const lengths = cs.map((c) => c.length).filter((l) => l > 1);
  const name = showInverse ? 'p⁻¹' : 'p';
  const powerLabel = showInverse ? `(p⁻¹)^${k}` : `p^${k}`;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[340px]">
          <PermutationCircle
            p={q}
            names={nm}
            at={at}
            t={moving ? t : 0}
            onRetarget={moving ? undefined : edit}
            ariaLabel={`The permutation ${name} drawn on a circle; press an element and then its new target`}
          />
        </div>
        <div className="space-y-3">
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="mb-1 text-xs text-muted-foreground">Two-line notation: each element above, where it goes below (press two entries below to swap them)</div>
            <TwoLine p={q} names={nm} colours={cycleColours(q)} onSwap={moving ? undefined : (i, j) => edit(i, q[j])} label={name} />
            <div className="mt-3 text-xs text-muted-foreground">Cycle notation (fixed points left out)</div>
            <div className="flex flex-wrap gap-x-1 font-mono text-lg font-semibold">
              <span className="mr-1">
                <MathText>{name}</MathText> =
              </span>
              {cs.filter((c) => c.length > 1).length === 0 ? (
                <span>id</span>
              ) : (
                cs
                  .filter((c) => c.length > 1)
                  .map((c) => (
                    <span key={c[0]} style={{ color: cycleColours(q)[c[0]] }}>
                      ({c.map((x) => nm[x]).join(' ')})
                    </span>
                  ))
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 rounded-lg border bg-muted/30 p-3">
            <DemoStat value={lengths.length ? lengths.join(', ') : '—'} label="cycle lengths (2 or more)" />
            <DemoStat value={ord} label={lengths.length > 1 ? `order = lcm(${lengths.join(', ')})` : 'order'} tone="emerald" />
            <DemoStat value={k} label="steps taken" />
          </div>
          <DemoCallout tone={home ? 'emerald' : undefined}>
            {home
              ? `Every token is home after ${k} step${k === 1 ? '' : 's'}: ${powerLabel} = id. Each cycle of length L comes back every L steps, so all of them together first come back after the least common multiple, ${ord}.`
              : k === 0
                ? ord === 1
                  ? 'This is the identity: every element is a fixed point, so nothing moves.'
                  : `Press Play: each token follows its arrow, and each coloured cycle turns on its own. All are home again after ${ord} steps.`
                : `After ${k} step${k === 1 ? '' : 's'}: ${powerLabel} = ${cycleNotation(at, nm)}. ${lengths.length > 1 ? 'Some cycles may be home already; the rest are still turning.' : ''}`}
          </DemoCallout>
        </div>
      </div>
      <div className="space-y-4">
        <SimButtons
          running={autoplay}
          onToggle={() => {
            if (autoplay) setAutoplay(false);
            else if (ord > 1) {
              setAutoplay(true);
              setMoving(true);
            }
          }}
          onStep={() => ord > 1 && setMoving(true)}
          onReset={stop}
          resetLabel="Back to the start"
        />
        <LabeledSlider label="Number of elements n" value={n} min={2} max={9} onValueChange={resize} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setP(START)}>(1 3 5)(2 4)</ActionButton>
          <ActionButton onClick={() => setP(identityFunction(n).map((i) => (i + 1) % n))}>One long cycle</ActionButton>
          <ActionButton onClick={() => setP([1, 2, 3, 0, 5, 6, 7, 8, 4])}>A 4-cycle and a 5-cycle</ActionButton>
          <ActionButton onClick={() => setP(identityFunction(n))}>Identity</ActionButton>
          <ActionButton onClick={shuffle} primary>
            Shuffle
          </ActionButton>
          <ToggleButton
            pressed={showInverse}
            onPressedChange={(on) => {
              stop();
              setShowInverse(on);
            }}
          >
            Show the inverse p⁻¹ (arrows reversed)
          </ToggleButton>
        </div>
        <p className="text-xs text-muted-foreground">
          {showInverse
            ? `p⁻¹ = ${cycleNotation(q, nm)}: the same cycles, run backwards. p is ${cycleNotation(p, nm)}.`
            : `Parity: ${sign(p) === 1 ? 'even' : 'odd'} (n minus the number of cycles, counting fixed points, is ${n - cs.length}).${
                isIdentity(p) ? '' : ` The inverse p⁻¹ = ${cycleNotation(inverse(p, n) ?? p, nm)} undoes it.`
              }`}
        </p>
      </div>
    </div>
  );
}

function isPermutation(p: readonly number[]): boolean {
  return new Set(p).size === p.length && p.every((y) => y >= 0 && y < p.length);
}

