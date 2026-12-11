'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  type Family, type Failure, allTopologies, canonical, closeUp, discrete, familyOf, firstFailure, full, has, indiscrete, isT0, nested, popcount, setName, setsOf, subsetsBySize, toggleSet,
  topologyClasses,
} from '@/lib/topology/finiteSpaces';
import { INK } from '../shared/palette';
import { SubsetChip } from './SubsetChip';

/**
 * Build a topology on up to four points by clicking subsets in and out. The axioms are checked on
 * every click and the first failure is shown with its witness; "Close it up" adds what is missing.
 */

function failureText(f: Failure, n: number): string {
  switch (f.kind) {
    case 'empty':
      return 'The empty set must be open.';
    case 'whole':
      return `The whole space ${setName(full(n), n)} must be open.`;
    case 'union':
      return `${setName(f.a, n)} and ${setName(f.b, n)} are open, but their union ${setName(f.result, n)} is not.`;
    case 'intersection':
      return `${setName(f.a, n)} and ${setName(f.b, n)} are open, but their intersection ${setName(f.result, n)} is not.`;
  }
}

const PRESETS = ['discrete', 'indiscrete', 'nested'] as const;

export function BuildTopology() {
  const [n, setN] = useState(3);
  const [family, setFamily] = useState<Family>(() => familyOf([0, 0b001, 0b010, 0b111]));
  const [lastAction, setLastAction] = useState<'click' | 'close' | 'preset' | 'start'>('start');
  const failure = firstFailure(family, n);
  const subsets = subsetsBySize(n);
  const witness = new Set<number>();
  let missing: number | null = null;
  if (failure && (failure.kind === 'union' || failure.kind === 'intersection')) {
    witness.add(failure.a).add(failure.b);
    missing = failure.result;
  } else if (failure?.kind === 'empty') missing = 0;
  else if (failure?.kind === 'whole') missing = full(n);

  const classes = useMemo(() => topologyClasses(n), [n]);
  const total = useMemo(() => allTopologies(n).length, [n]);
  const classIndex = failure ? -1 : classes.findIndex((c) => c.representative === canonical(family, n));
  const closed = closeUp(family, n);
  const added = setsOf(closed & ~family, n);

  const changeN = (m: number) => {
    setN(m);
    setFamily(nested(m));
    setLastAction('preset');
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        {Array.from({ length: n + 1 }, (_, size) => (
          <div key={size} className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 shrink-0 text-[10px]" style={{ color: INK.muted }}>
              {size === 0 ? 'empty' : size === n ? 'everything' : `${size} point${size > 1 ? 's' : ''}`}
            </span>
            {subsets
              .filter((m) => popcount(m) === size)
              .map((m) => (
                <SubsetChip
                  key={m}
                  set={m}
                  n={n}
                  on={has(family, m)}
                  tone={witness.has(m) ? 'witness' : missing === m ? 'missing' : undefined}
                  onClick={() => {
                    setFamily((f) => toggleSet(f, m));
                    setLastAction('click');
                  }}
                />
              ))}
          </div>
        ))}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Number of points"
            options={[1, 2, 3, 4].map((k) => ({ value: k, label: `${k} point${k > 1 ? 's' : ''}` }))}
            value={n}
            onValueChange={changeN}
          />
          <ActionButton
            primary
            disabled={!failure}
            onClick={() => {
              setFamily(closed);
              setLastAction('close');
            }}
          >
            Close it up
          </ActionButton>
          <ActionButton
            onClick={() => {
              setFamily(0);
              setLastAction('click');
            }}
          >
            Clear
          </ActionButton>
          {PRESETS.map((p) => (
            <ActionButton
              key={p}
              onClick={() => {
                setFamily(p === 'discrete' ? discrete(n) : p === 'indiscrete' ? indiscrete(n) : nested(n));
                setLastAction('preset');
              }}
            >
              {p === 'discrete' ? 'Discrete' : p === 'indiscrete' ? 'Indiscrete' : 'Nested'}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={setsOf(family, n).length} label="Sets chosen as open" />
          <DemoStat value={failure ? 'no' : 'yes'} label="A topology?" alarming={!!failure} tone={failure ? undefined : 'emerald'} />
          <DemoStat value={failure ? '–' : isT0(family, n) ? 'yes' : 'no'} label="T₀: points told apart" />
          <DemoStat value={failure ? `+${added.length}` : `${classIndex + 1} of ${classes.length}`} label={failure ? 'Sets closing up would add' : 'Type, up to relabelling'} />
        </div>
        <DemoCallout tone={failure ? 'rose' : 'emerald'}>
          {failure ? (
            <>
              {failureText(failure, n)} {missing !== null ? 'The missing set is dashed in yellow' : ''}
              {witness.size ? ' and the two sets that need it are ringed in rose.' : '.'} Click it in, or close the family up: that adds{' '}
              {added.map((m) => setName(m, n)).join(', ')}, the least that makes a topology containing your sets.
            </>
          ) : lastAction === 'close' ? (
            <>
              Closed up. This is the smallest topology containing the sets you chose: every open set here is forced by the axioms. It is one of the {total} topologies on {n}{' '}
              labelled point{n > 1 ? 's' : ''}.
            </>
          ) : (
            <>
              A topology: ∅ and the whole set are open, and unions and intersections of open sets stay open. It is one of the {total} topologies on {n} labelled point
              {n > 1 ? 's' : ''}, and of the {classes.length} kinds once the points are relabelled.{' '}
              {isT0(family, n) ? 'Any two points are told apart by some open set.' : 'Some points cannot be told apart: every open set holding one holds the other.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          On a finite set it is enough to check unions and intersections of two sets at a time. Green sets are open; click any set, including ∅ and the whole space, to
          switch it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
