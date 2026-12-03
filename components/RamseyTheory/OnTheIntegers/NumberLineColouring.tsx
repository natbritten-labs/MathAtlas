'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RAMSEY_TIMELINE } from '@/lib/ramsey/constants';
import {
  buildPatterns,
  CELL_CLASSES,
  escapeThreshold,
  solveColouring,
  UNCOLOURED,
  type PatternFamily,
} from './patterns';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * One shape, three families: how far can you get before the pattern wins?
 *
 * The search is bounded twice, by a cap on n and by a step budget, and it says
 * so when it stops early. That honesty is the point of the demo. The
 * two-colour Pythagorean answer is 7824, and no browser is going to find it —
 * establishing it consumed a SAT solver and produced a proof file of 200
 * terabytes.
 */

const BUDGET = 12_000_000;

interface Family {
  id: string;
  family: PatternFamily;
  length: number;
  label: string;
  rule: string;
  cap: number;
}

const FAMILIES: Family[] = [
  {
    id: 'ap3',
    family: 'ap',
    length: 3,
    label: 'Progressions of length 3',
    rule: 'a, a + d, a + 2d',
    cap: 200,
  },
  {
    id: 'ap4',
    family: 'ap',
    length: 4,
    label: 'Progressions of length 4',
    rule: 'a, a + d, a + 2d, a + 3d',
    cap: 200,
  },
  {
    id: 'ap5',
    family: 'ap',
    length: 5,
    label: 'Progressions of length 5',
    rule: 'a, a + d, …, a + 4d',
    cap: 200,
  },
  { id: 'sum', family: 'sum', length: 0, label: 'Sum triples', rule: 'x + y = z', cap: 60 },
  {
    id: 'pyth',
    family: 'pythagorean',
    length: 0,
    label: 'Pythagorean triples',
    rule: 'x² + y² = z²',
    cap: 200,
  },
];

/**
 * What the literature says, for comparison with whatever the search returns.
 * `open` marks a case that is genuinely undetermined; a missing key means only
 * that this demo makes no claim, and the result panel then says nothing.
 */
const ESTABLISHED: Record<string, string> = {
  'ap3-2': '8',
  'ap3-3': '26',
  'ap3-4': '75',
  'ap4-2': '34',
  'ap4-3': '292',
  'ap5-2': '177',
  'sum-2': '4',
  'sum-3': '13',
  'sum-4': '44',
  'pyth-2': '7,824',
  'pyth-3': 'open',
  'pyth-4': 'open',
};

interface Outcome {
  value: number | null;
  status: 'exact' | 'capped' | 'budget';
  stoppedAt: number;
  steps: number;
  colours: Int8Array | null;
  familyId: string;
  colourCount: number;
}

export function NumberLineColouring() {
  const [familyId, setFamilyId] = useState('ap3');
  const [colourCount, setColourCount] = useState(2);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const family = useMemo(
    () => FAMILIES.find((f) => f.id === familyId) ?? FAMILIES[0],
    [familyId],
  );

  const established = ESTABLISHED[`${familyId}-${colourCount}`];

  const run = () => {
    setBusy(true);
    setOutcome(null);
    window.setTimeout(() => {
      const result = escapeThreshold(
        family.family,
        family.length,
        colourCount,
        family.cap,
        BUDGET,
      );
      if (!alive.current) return;

      // Re-derive the escaping colouring itself, so there is something to look at.
      let colours: Int8Array | null = null;
      if (result.value !== null && result.value >= 1) {
        const shown = Math.min(result.value, 120);
        const found = solveColouring(
          buildPatterns(shown, family.family, family.length),
          colourCount,
          BUDGET,
        );
        colours = found.colours;
      }

      setOutcome({ ...result, colours, familyId, colourCount });
      setBusy(false);
    }, 20);
  };

  const pythagoreanEvent = RAMSEY_TIMELINE.find(
    (event) => event.year === 2016 && event.kind === 'machine',
  );

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div>
        <span className="block text-xs text-muted-foreground mb-1">
          Pattern to avoid
        </span>
        <div className="flex flex-wrap gap-2">
          {FAMILIES.map((option) => (
            <ToggleButton
              pressed={familyId === option.id}
              onPressedChange={() => {
                setFamilyId(option.id);
                setOutcome(null);
              }}
              key={option.id}
            >
              <MathText>{option.label}</MathText>
              <span className="ml-1.5 font-mono opacity-70"><MathText>{option.rule}</MathText></span>
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-end">
        <div>
          <span className="block text-xs text-muted-foreground mb-1">Colours</span>
          <div className="flex gap-2">
            {[2, 3, 4].map((count) => (
              <ToggleButton
                pressed={colourCount === count}
                onPressedChange={() => {
                  setColourCount(count);
                  setOutcome(null);
                }}
                tone="blue"
                key={count}
              >
                {count}
              </ToggleButton>
            ))}
          </div>
        </div>
        <ActionButton primary onClick={run} disabled={busy}>
          {busy ? 'Searching…' : 'Find the largest escapable n'}
        </ActionButton>
      </div>

      {/* Result */}
      <div className="rounded-lg bg-muted/50 p-4">
        {busy ? (
          <p className="text-sm text-foreground/80">
            Colouring 1, 2, 3, … in turn and backtracking whenever a pattern goes
            monochromatic.
          </p>
        ) : outcome ? (
          <div className="space-y-2">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-bold font-mono text-module">
                {outcome.status === 'exact'
                  ? outcome.value?.toLocaleString()
                  : `> ${outcome.value?.toLocaleString()}`}
              </span>
              <span className="text-xs text-muted-foreground">
                <MathText>{outcome.status === 'exact'
                  ? `largest n that can be ${outcome.colourCount}-coloured with no monochromatic pattern`
                  : 'and the search stopped before finding the wall'}</MathText>
              </span>
            </div>

            <p className="text-xs text-foreground/80">
              {outcome.status === 'exact' && (
                <>
                  Proved exhaustively in <MathText>{outcome.steps.toLocaleString()}</MathText> search
                  steps: {(outcome.value ?? 0) + 1} cannot be done.
                </>
              )}
              {outcome.status === 'capped' && (
                <>
                  Still colourable at n = {outcome.stoppedAt}, where this demo
                  stops looking.
                </>
              )}
              {outcome.status === 'budget' && (
                <>
                  The search used its <MathText>{BUDGET.toLocaleString()}</MathText>-step budget at n ={' '}
                  {outcome.stoppedAt} without deciding that case, so all it
                  establishes is that {outcome.value?.toLocaleString()} works.
                </>
              )}
              {established === 'open' && ' No value is known for this case.'}
              {established &&
                established !== 'open' &&
                ` The established value is ${established}.`}
            </p>

            {outcome.colours && (
              <div className="flex flex-wrap gap-1 pt-1">
                {Array.from({ length: Math.min(outcome.value ?? 0, 120) }, (_, i) => i + 1).map(
                  (value) => {
                    const colour = outcome.colours?.[value] ?? UNCOLOURED;
                    return (
                      <span
                        key={value}
                        title={String(value)}
                        className={`w-5 h-5 rounded text-[9px] font-mono flex items-center justify-center border ${
                          colour === UNCOLOURED
                            ? 'bg-muted border-transparent'
                            : CELL_CLASSES[colour]
                        }`}
                      >
                        {value}
                      </span>
                    );
                  },
                )}
                {(outcome.value ?? 0) > 120 && (
                  <span className="text-[10px] text-muted-foreground self-center ml-1">
                    first 120 shown
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-foreground/80">
            Pick a pattern and a number of colours, then let the search walk up
            the number line until it cannot go further.
          </p>
        )}
      </div>

      {/* The one nobody could do by hand. */}
      <div className="rounded-lg bg-primary/10 p-4">
        <h4 className="text-sm font-semibold text-foreground mb-1">
          7,824 and 7,825
        </h4>
        <p className="text-xs text-foreground/80">
          The integers 1 to <strong>7,824</strong> can be two-coloured so that no
          Pythagorean triple is monochromatic. At <strong>7,825</strong> it
          becomes impossible. There is no argument for this, no structure, no
          proof a person could read: in 2016{' '}
          <MathText>{pythagoreanEvent ? pythagoreanEvent.who : 'Heule, Kullmann and Marek'}</MathText>{' '}
          settled it with a SAT solver, and the certificate it produced runs to{' '}
          <strong>200 terabytes</strong> — the largest mathematical proof ever
          produced at the time. Set this demo to Pythagorean triples and two
          colours and it will
          cheerfully colour every n it is allowed to try, because failure does not
          begin until roughly forty times further out than it can see.
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        The searches here are exhaustive, not heuristic: when the result says a
        value is exact, every colouring of the next size up has been ruled out.
        Notice how differently the three families behave. Sum triples fall apart
        almost at once — four integers with two colours. Progressions last a
        little longer. Pythagorean triples are so sparse that they hold out for
        thousands of steps, which is precisely why nobody could settle them
        without a machine.
      </p>
    </div>
  );
}
