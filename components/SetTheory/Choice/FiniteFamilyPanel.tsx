'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { choiceFunctionCount, choiceIndex } from '@/lib/set-theory/choice';
import { formatBig } from '@/lib/set-theory/counting';
import { INK } from '../shared/canvas';

/**
 * Demo 1, first tab: a finite family of sets S₁, …, Sₖ drawn as rows of boxes. Tap one box in each row
 * to choose it; the choice function is written out beneath, with how many choice functions there are
 * (the product of the sizes) and which one in the list is yours. Rows and boxes can be added and removed,
 * down to an empty set, which leaves nothing to choose.
 */

const LETTERS = 'abcdefgh';
const MAX_SETS = 8;
const MAX_SIZE = 6;
const START_SIZES = [3, 2, 4, 1];

const elementName = (row: number, j: number) => `${LETTERS[row]}_${j + 1}`;

export function FiniteFamilyPanel() {
  const [sizes, setSizes] = useState<number[]>(START_SIZES);
  const [picks, setPicks] = useState<(number | null)[]>([1, 0, 2, 0]);

  const k = sizes.length;
  const count = choiceFunctionCount(sizes);
  const emptyRow = sizes.findIndex((s) => s === 0);
  const made = picks.filter((p) => p !== null).length;
  const complete = k > 0 && made === k;
  const index = complete ? choiceIndex(sizes, picks as number[]) : null;

  const setSize = (row: number, delta: number) => {
    const next = Math.max(0, Math.min(MAX_SIZE, sizes[row] + delta));
    setSizes(sizes.map((s, i) => (i === row ? next : s)));
    setPicks(picks.map((p, i) => (i === row && p !== null && p >= next ? null : p)));
  };

  const addSet = () => {
    if (k >= MAX_SETS) return;
    setSizes([...sizes, 3]);
    setPicks([...picks, null]);
  };
  const removeSet = () => {
    if (k === 0) return;
    setSizes(sizes.slice(0, -1));
    setPicks(picks.slice(0, -1));
  };
  const firstOfEach = () => setPicks(sizes.map((s) => (s > 0 ? 0 : null)));
  const randomChoice = () => {
    const rng = seededRng(freshSeed());
    setPicks(sizes.map((s) => (s > 0 ? randomInt(rng, s) : null)));
  };

  const product = k === 0 ? '1 (the empty family has one choice function, the empty one)' : `${sizes.join(' × ')} = ${formatBig(count)}`;

  const callout =
    k === 0
      ? 'No sets at all: there is nothing to choose, and exactly one choice function, the empty function.'
      : emptyRow >= 0
        ? `S${subscript(emptyRow + 1)} is empty, so nothing can be chosen from it and there is no choice function at all: the product of the sizes is 0. The axiom of choice only speaks about families of non-empty sets.`
        : complete
          ? `Your choice function is number ${formatBig(index! + BigInt(1))} of ${formatBig(count)}. For a finite family no axiom is needed: choose from S₁, then from S₂, and so on. After finitely many steps you are done, and induction on the number of sets turns that into a proof.`
          : `Tap one element in each row. You have chosen from ${made} of ${k} sets; each set you choose from multiplies the possibilities, ${product}.`;

  return (
    <>
      <div className="space-y-2 overflow-x-auto p-3" style={{ background: INK.background }}>
        {sizes.map((size, row) => (
          <div key={row} className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-right font-mono text-sm" style={{ color: INK.a }}>
              S<sub>{row + 1}</sub> =
            </span>
            <div
              className="flex min-h-[44px] flex-1 flex-wrap items-center gap-1.5 rounded-xl border px-2 py-1.5"
              style={{ borderColor: INK.a, background: INK.aSoft }}
              role="group"
              aria-label={`Set S${row + 1}`}
            >
              {size === 0 && (
                <span className="px-1 text-sm" style={{ color: INK.bad }}>
                  ∅, nothing to choose
                </span>
              )}
              {Array.from({ length: size }, (_, j) => {
                const chosen = picks[row] === j;
                return (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setPicks(picks.map((p, i) => (i === row ? (p === j ? null : j) : p)))}
                    aria-pressed={chosen}
                    aria-label={`Element ${LETTERS[row]} ${j + 1} of S${row + 1}${chosen ? ', chosen' : ''}`}
                    className="h-9 min-w-[2.6rem] rounded-lg border-2 px-2 font-mono text-sm transition-colors"
                    style={{
                      borderColor: chosen ? INK.result : 'rgba(148, 163, 184, 0.35)',
                      background: chosen ? INK.result : 'rgba(15, 23, 42, 0.6)',
                      color: chosen ? INK.background : INK.text,
                      fontWeight: chosen ? 700 : 400,
                    }}
                  >
                    <MathText>{elementName(row, j)}</MathText>
                  </button>
                );
              })}
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => setSize(row, -1)}
                disabled={size === 0}
                aria-label={`Remove an element from S${row + 1}`}
                className="h-8 w-8 rounded-md border text-sm disabled:opacity-30"
                style={{ color: INK.text, borderColor: 'rgba(148, 163, 184, 0.4)' }}
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setSize(row, 1)}
                disabled={size >= MAX_SIZE}
                aria-label={`Add an element to S${row + 1}`}
                className="h-8 w-8 rounded-md border text-sm disabled:opacity-30"
                style={{ color: INK.text, borderColor: 'rgba(148, 163, 184, 0.4)' }}
              >
                +
              </button>
            </div>
          </div>
        ))}
        {k === 0 && <p className="py-4 text-center text-sm" style={{ color: INK.muted }}>The family is empty. Add a set.</p>}

        {/* The choice function written out. */}
        <div className="mt-3 rounded-lg border px-3 py-2 font-mono text-sm" style={{ borderColor: 'rgba(148, 163, 184, 0.25)', color: INK.text }}>
          {k === 0 ? (
            <span>f = ∅ (the empty function)</span>
          ) : (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {sizes.map((size, row) => (
                <span key={row}>
                  f(S<sub>{row + 1}</sub>) ={' '}
                  {picks[row] !== null ? (
                    <span style={{ color: INK.result, fontWeight: 700 }}>
                      <MathText>{elementName(row, picks[row]!)}</MathText>
                    </span>
                  ) : (
                    <span style={{ color: size === 0 ? INK.bad : INK.dim }}>{size === 0 ? 'impossible' : '?'}</span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={firstOfEach} disabled={k === 0}>
            Rule: the first of each
          </ActionButton>
          <ActionButton onClick={randomChoice} disabled={k === 0}>
            Choose at random
          </ActionButton>
          <ActionButton onClick={() => setPicks(sizes.map(() => null))} disabled={made === 0}>
            Clear choices
          </ActionButton>
          <ActionButton onClick={addSet} disabled={k >= MAX_SETS}>
            Add a set
          </ActionButton>
          <ActionButton onClick={removeSet} disabled={k === 0}>
            Remove the last set
          </ActionButton>
        </div>
        <DemoCallout tone={emptyRow >= 0 ? 'rose' : complete ? 'emerald' : undefined}>{callout}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={k} label="sets in the family" />
          <DemoStat value={`${made} of ${k}`} label="sets you have chosen from" />
          <DemoStat value={formatBig(count)} label="choice functions (product of the sizes)" alarming={count === BigInt(0) && k > 0} />
        </div>
        <DemoNote>
          A choice function f picks one element f(S) from each set S of the family. The sets are blue regions, your choices are filled blue. Choice functions are
          counted in order: first by the choice from S₁, then from S₂, and so on.
        </DemoNote>
      </DemoControls>
    </>
  );
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const subscript = (n: number) =>
  String(n)
    .split('')
    .map((d) => SUBS[Number(d)])
    .join('');
