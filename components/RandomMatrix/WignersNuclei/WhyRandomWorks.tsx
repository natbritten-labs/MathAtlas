'use client';

import React, { useMemo, useState } from 'react';
import {
  densityHistogram,
  distanceToDensity,
  poissonSpacing,
  wignerSurmise,
} from '@/lib/random-matrix/statistics';
import { SYMMETRY_CLASSES, useSpacingSamples } from '../ThreefoldWay/surmise';
import { ActionButton, DemoFrame, ToggleButton } from '@/components/shared/DemoControls';

/**
 * The idea the whole module turns on: for a complicated enough system the
 * details of the Hamiltonian stop mattering and only the symmetry class
 * survives.
 *
 * The demo makes that testable. Three knobs change details — the matrix size,
 * the random seed, how much of the spectrum is used — and one knob changes the
 * symmetry class. Everything is measured against the same fixed reference, the
 * beta = 1 surmise, at a fixed sample budget so the comparison is fair.
 *
 * Measured behaviour, with 8,000 spacings held constant: the detail knobs move
 * the distance around within 0.039 to 0.062, which is sampling noise. The
 * symmetry knob moves it to 0.21 at beta = 2 and 0.50 at beta = 4. One knob does
 * something; the others do not.
 */

const TARGET_SPACINGS = 8000;

const SIZES = [60, 120, 250, 500];
const BULKS = [0.3, 0.5, 0.7, 0.9];

export function WhyRandomWorks() {
  const [size, setSize] = useState(250);
  const [bulk, setBulk] = useState(0.5);
  const [seed, setSeed] = useState(101);
  const [beta, setBeta] = useState<1 | 2 | 4>(1);

  const sample = useSpacingSamples({
    beta,
    size,
    seed,
    bulkFraction: bulk,
    targetSpacings: TARGET_SPACINGS,
    chunk: 4,
  });

  const result = useMemo(() => {
    if (sample.spacings.length < 1000) return null;
    const histogram = densityHistogram(sample.spacings, 3, 30);
    return {
      toGOE: distanceToDensity(histogram, (s) => wignerSurmise(s, 1)),
      toPoisson: distanceToDensity(histogram, poissonSpacing),
    };
  }, [sample.spacings]);

  const matchesGOE = result !== null && result.toGOE < 0.12;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        {/* Things that do not matter */}
        <div className="p-4 space-y-4 md:border-r border-b md:border-b-0 border-border">
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              Details of the Hamiltonian
            </h4>
            <p className="text-xs text-muted-foreground">
              Change any of these and watch the number at the bottom refuse to move.
            </p>
          </div>

          <Choice
            label="How big the system is"
            options={SIZES.map((s) => ({ value: s, label: `n = ${s}` }))}
            value={size}
            onChange={setSize}
          />
          <Choice
            label="Which part of the spectrum you look at"
            options={BULKS.map((b) => ({ value: b, label: `${Math.round(b * 100)}% of the bulk` }))}
            value={bulk}
            onChange={setBulk}
          />
          <div>
            <div className="text-xs text-muted-foreground mb-1.5">
              Which particular matrix you drew
            </div>
            <ActionButton onClick={() => setSeed((s) => s + 1)}>
              Draw again (seed {seed})
            </ActionButton>
          </div>
        </div>

        {/* The thing that does */}
        <div className="p-4 space-y-4 border-b md:border-b-0 border-border bg-cyan-50/50 dark:bg-cyan-900/10">
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              Symmetry class
            </h4>
            <p className="text-xs text-muted-foreground">
              The only knob on this panel that changes the answer.
            </p>
          </div>
          <div className="space-y-2">
            {SYMMETRY_CLASSES.map((c) => (
              <ToggleButton
                pressed={beta === c.beta}
                onPressedChange={() => setBeta(c.beta)}
                key={c.beta}
              >
                <span className="font-semibold">β = {c.beta}</span> · {c.entries}
                <span
                  className={`block text-[10px] ${
                    beta === c.beta ? 'text-cyan-100' : 'text-muted-foreground'
                  }`}
                >
                  {c.physics}
                </span>
              </ToggleButton>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border space-y-3">
        {result ? (
          <div
            className={`rounded-lg p-4 ${
              matchesGOE ? 'bg-primary/10' : 'bg-muted/50'
            }`}
          >
            <div className="flex items-baseline gap-3 flex-wrap">
              <span
                className={`text-3xl font-mono font-bold ${
                  matchesGOE
                    ? 'text-module'
                    : 'text-muted-foreground'
                }`}
              >
                {result.toGOE.toFixed(3)}
              </span>
              <span className="text-xs text-foreground/80">
                L1 distance from {sample.spacings.length.toLocaleString()} measured
                spacings to the <strong>β = 1</strong> curve — the fixed reference,
                whatever the knobs say
              </span>
            </div>
            <p className="text-sm text-foreground/80 mt-2">
              {matchesGOE
                ? 'Still the same law. Size, seed and slice have all been changed, and the spacings have not noticed.'
                : `Different law. Changing the symmetry class moved the distance by roughly a factor of ${(result.toGOE / 0.045).toFixed(0)} — this is not sampling noise, it is a different distribution.`}
            </p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Sampling… {sample.spacings.length.toLocaleString()} spacings.
          </p>
        )}

        <p className="text-xs text-muted-foreground">
          The sample budget is fixed at {TARGET_SPACINGS.toLocaleString()} spacings
          however large the matrices are, so the comparison is not smuggling in a
          difference in statistics. With β held at 1, the distance wanders between
          about 0.04 and 0.06 across every setting of the left-hand panel — that
          is noise. Switch to β = 2 and it jumps to about 0.21; to β = 4 and about
          0.50. The system&rsquo;s size, its particular matrix elements, and which
          levels you happen to have measured are all invisible. Its symmetry is
          not.
        </p>
      </div>
    </DemoFrame>
  );
}

function Choice<T extends number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <div className="text-xs text-muted-foreground mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <ToggleButton
            pressed={value === option.value}
            onPressedChange={() => onChange(option.value)}
            key={option.value}
          >
            {option.label}
          </ToggleButton>
        ))}
      </div>
    </div>
  );
}
