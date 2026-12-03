'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { moments } from '@/lib/random-matrix/statistics';
import {
  DEMO_SHELL,
  HistogramChart,
  Stat,
} from '../TracyWidom/chart';
import { TRACY_WIDOM_MOMENTS } from '../TracyWidom/edge';
import { useAccumulator } from '../TracyWidom/useAccumulator';
import { lisScale, longestIncreasingLength, randomPermutation } from './lis';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * The closing idea: these distributions are attractors.
 *
 * A limit law is not a description of a particular problem, it is a fixed point
 * that whole families of problems fall into. Which one you land in is decided by
 * the structure of the problem — whether the pieces are independent, whether
 * they are competing for room — and not by the details.
 *
 * The demo makes that concrete with the one statistic that separates the three
 * cleanly: skewness. Standardise everything to mean 0 and variance 1 and the
 * skewness survives, and it is different for each class. Crucially, the
 * Gaussian's skewness *goes to zero* as the problem grows, while Tracy-Widom's
 * does not: it stays near 0.22 forever, which is what makes it a destination
 * rather than a stop along the way.
 */

const TW2 = TRACY_WIDOM_MOMENTS[2];
const BATCH = 60;

type Class = 'gaussian' | 'tracywidom' | 'exponential';

const SIZES: Record<Class, number[]> = {
  gaussian: [4, 25, 100, 400],
  tracywidom: [400, 1600, 6400],
  exponential: [1],
};

interface Panel {
  id: Class;
  name: string;
  subtitle: string;
  sizeLabel: string;
  /** The skewness the class settles on, as a function of the size knob. */
  limitSkewness: (size: number) => number;
  limitLabel: (size: number) => string;
  colour: string;
  structure: string;
}

const PANELS: Panel[] = [
  {
    id: 'gaussian',
    name: 'Gaussian',
    subtitle: 'sums of independent pieces',
    sizeLabel: 'terms in the sum',
    limitSkewness: (k) => 2 / Math.sqrt(k),
    limitLabel: (k) => `2/√${k} = ${(2 / Math.sqrt(k)).toFixed(3)} → 0`,
    colour: '#94a3b8',
    structure:
      'Add up many independent contributions, none of them dominant. Nothing competes for anything; each piece is free to be what it is.',
  },
  {
    id: 'tracywidom',
    name: 'Tracy–Widom',
    subtitle: 'extremes under pressure',
    sizeLabel: 'cards in the deck',
    limitSkewness: () => TW2.skewness,
    limitLabel: () => `${TW2.skewness} — and it stays there`,
    colour: '#22d3ee',
    structure:
      'Take the largest of many quantities that are pushing against each other. The competition is the whole mechanism, and it never washes out however large the problem gets.',
  },
  {
    id: 'exponential',
    name: 'Exponential',
    subtitle: 'gaps between indifferent points',
    sizeLabel: '',
    limitSkewness: () => 2,
    limitLabel: () => '2 — exactly, at every size',
    colour: '#fb7185',
    structure:
      'Scatter points independently and measure the gaps. Nothing keeps them apart, so the most likely gap is no gap at all.',
  },
];

/** Standardise to mean 0 and variance 1, so only the shape is left. */
function standardise(values: readonly number[]): number[] {
  const { mean, variance } = moments(values);
  const sd = Math.sqrt(variance);
  if (!(sd > 0)) return values.map(() => 0);
  return values.map((x) => (x - mean) / sd);
}

export function UniversalityClasses() {
  const [active, setActive] = useState<Class>('tracywidom');
  const [size, setSize] = useState(1600);
  const seedRef = useRef(9);

  useEffect(() => {
    setSize(SIZES[active][SIZES[active].length - 1]);
  }, [active]);

  const batch = useCallback(
    (index: number) => {
      const random = makeSeededRandom(seedRef.current + index * 7561 + size + active.length);
      const out: number[] = [];
      for (let i = 0; i < BATCH; i++) {
        if (active === 'gaussian') {
          // A sum of `size` independent exponentials. Skewed for small size,
          // and its skewness falls like 2/sqrt(size) — the Gaussian pulling.
          let total = 0;
          for (let k = 0; k < size; k++) {
            let u = random();
            while (u <= 0) u = random();
            total += -Math.log(u);
          }
          out.push(total);
        } else if (active === 'tracywidom') {
          out.push(lisScale(longestIncreasingLength(randomPermutation(size, random)), size));
        } else {
          // The gap between neighbouring points of a uniform scatter.
          let u = random();
          while (u <= 0) u = random();
          out.push(-Math.log(u));
        }
      }
      return out;
    },
    [active, size],
  );

  const { samples, running, run, reset } = useAccumulator<number>(batch);

  useEffect(() => {
    reset();
  }, [active, size, reset]);

  const shaped = useMemo(() => standardise(samples), [samples]);
  const measured = useMemo(() => moments(shaped), [shaped]);
  const enough = samples.length >= 400;

  const panel = PANELS.find((p) => p.id === active) ?? PANELS[1];
  const target = panel.limitSkewness(size);

  return (
    <div className={DEMO_SHELL}>
      <HistogramChart
        samples={shaped}
        min={-4}
        max={5}
        bins={44}
        height={240}
        barColour={panel.colour}
        markers={enough ? [{ at: 0, label: 'mean', colour: '#94a3b8' }] : []}
        note={`${samples.length.toLocaleString()} samples, standardised`}
        xLabel="standard deviations from the mean"
      />

      <div className="space-y-4 border-t p-4">
        <div className="grid sm:grid-cols-3 gap-2">
          {PANELS.map((option) => (
            <ToggleButton
              pressed={active === option.id}
              onPressedChange={() => setActive(option.id)}
              key={option.id}
            >
              <div className="text-xs font-semibold">{option.name}</div>
              <div
                className={`text-[10px] leading-tight ${
                  active === option.id ? 'text-cyan-100' : 'text-muted-foreground'
                }`}
              >
                {option.subtitle}
              </div>
            </ToggleButton>
          ))}
        </div>

        {SIZES[active].length > 1 && (
          <div>
            <span className="block text-xs text-muted-foreground mb-1">
              {panel.sizeLabel}
            </span>
            <div className="flex gap-1">
              {SIZES[active].map((option) => (
                <ToggleButton
                  pressed={size === option}
                  onPressedChange={() => setSize(option)}
                  key={option}
                >
                  {option.toLocaleString()}
                </ToggleButton>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(8)} disabled={running}>
            {running ? 'Sampling…' : `Add ${BATCH * 8} samples`}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 1000003;
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={enough ? measured.skewness.toFixed(3) : '—'}
            label="measured skewness, after standardising"
          />
          <Stat value={target.toFixed(3)} label={panel.limitLabel(size)} tone="amber" />
          <Stat value="0.000" label="what a Gaussian gives, always" tone="muted" />
          <Stat value="2.000" label="what an exponential gives, always" tone="muted" />
        </div>

        <div className="rounded-lg bg-muted/50 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
            What puts a problem in this class
          </div>
          <p className="text-sm text-foreground/80">{panel.structure}</p>
        </div>

        <p className="text-xs text-muted-foreground">
          Everything is standardised to mean 0 and variance 1 before plotting, so
          location and scale are gone and only shape is left. Watch what happens
          when you grow the problem. The sum of independent pieces starts skewed
          and straightens out — its skewness falls like 2/√k, and at 400 terms it
          is down to 0.1 and still falling. The longest increasing subsequence
          does not straighten out: its skewness sits near 0.22 at every deck size
          and stays there. That is the difference between a distribution that is
          on its way somewhere and one that has arrived.
        </p>
      </div>
    </div>
  );
}
