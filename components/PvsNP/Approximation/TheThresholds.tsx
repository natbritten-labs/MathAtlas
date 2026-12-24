'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { THRESHOLDS, type Threshold } from '@/lib/pnp/approximation';
import { INK } from '../shared/canvas';
import { GapTspPanel } from './GapTspPanel';
import { KnapsackPanel } from './KnapsackPanel';

/**
 * One bar per problem, from a trivial answer (left) to the exact optimum
 * (right). Sky from the left: what a known polynomial-time algorithm
 * guarantees. Rose from the right: what is proved NP-hard to guarantee.
 * Hatched: the gap nobody can explain. Below, two of the entries run live.
 */

const HATCH = `repeating-linear-gradient(135deg, ${INK.open} 0 2px, transparent 2px 7px)`;

const FAMILY: Record<Threshold['family'], string> = {
  scheme: 'Approximation scheme: any accuracy short of exact',
  constant: 'Constant factor',
  logarithmic: 'Logarithmic factor',
  polynomial: 'Polynomial factor: almost nothing',
  none: 'No guarantee at all',
};

type Panel = 'knapsack' | 'tsp';

function Bar({ entry, showLean }: { entry: Threshold; showLean: boolean }) {
  const easy = 100 * entry.algorithm.quality;
  const hard = 100 * entry.hardness.quality;
  const conditional = showLean && entry.leanChecked ? 100 * entry.leanChecked.quality : null;
  const hardFrom = conditional ?? hard;
  return (
    <div className="relative h-5 overflow-hidden rounded-sm" style={{ background: 'rgba(148, 163, 184, 0.1)' }}>
      <div className="absolute inset-y-0 left-0" style={{ width: `${easy}%`, background: INK.easy }} />
      <div className="absolute inset-y-0" style={{ left: `${easy}%`, width: `${Math.max(0, hardFrom - easy)}%`, background: HATCH }} />
      {conditional !== null && (
        <div
          className="absolute inset-y-0"
          style={{ left: `${conditional}%`, width: `${hard - conditional}%`, background: INK.hardSoft, borderLeft: `2px dashed ${INK.hard}` }}
        />
      )}
      {/* Even where an algorithm reaches the right-hand end, the exact optimum itself is NP-hard. */}
      <div className="absolute inset-y-0 right-0" style={{ width: `max(3px, ${100 - hard}%)`, background: INK.hard }} />
    </div>
  );
}

export function TheThresholds() {
  const [selected, setSelected] = useState('metric-tsp');
  const [showLean, setShowLean] = useState(false);
  const [panel, setPanel] = useState<Panel>('knapsack');
  const entry = THRESHOLDS.find((candidate) => candidate.id === selected) ?? THRESHOLDS[0];
  const tight = entry.algorithm.quality === entry.hardness.quality;

  return (
    <DemoFrame>
      <div className="space-y-1.5 p-4" style={{ background: INK.background }}>
        <div className="flex justify-between text-[11px]" style={{ color: INK.dim }}>
          <span>← a trivial answer</span>
          <span>the exact optimum →</span>
        </div>
        {THRESHOLDS.map((candidate) => {
          const active = candidate.id === entry.id;
          return (
            <button
              key={candidate.id}
              type="button"
              onClick={() => setSelected(candidate.id)}
              aria-pressed={active}
              className="block w-full rounded-md px-2 py-1.5 text-left"
              style={{ background: active ? INK.accentSoft : 'transparent', outline: active ? `1px solid ${INK.accent}` : undefined }}
            >
              <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
                <span className="font-medium" style={{ color: INK.text }}>
                  {candidate.name}
                </span>
                <span className="font-mono text-[11px]" style={{ color: INK.dim }}>
                  <span style={{ color: INK.easy }}>
                    <MathText>{candidate.algorithm.ratio}</MathText>
                  </span>
                  {' · '}
                  <span style={{ color: INK.hard }}>
                    <MathText>{candidate.hardness.ratio}</MathText>
                  </span>
                </span>
              </div>
              <Bar entry={candidate} showLean={showLean} />
            </button>
          );
        })}
      </div>

      <div className="space-y-2 border-t p-4 text-sm" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-semibold text-foreground">{entry.name}</h3>
          <span className="text-xs text-muted-foreground">
            {entry.goal === 'minimise' ? 'Minimisation' : 'Maximisation'} · {FAMILY[entry.family]}
          </span>
        </div>
        <p className="text-foreground">{entry.note}</p>
        <dl className="grid gap-2 text-xs sm:grid-cols-2">
          <div className="rounded-md border p-2" style={{ borderColor: 'rgba(56, 189, 248, 0.4)' }}>
            <dt className="font-semibold" style={{ color: INK.easy }}>
              Achieved in polynomial time: <MathText>{entry.algorithm.ratio}</MathText>
            </dt>
            <dd className="mt-1 text-muted-foreground">
              <MathText>{entry.algorithm.source}</MathText>
            </dd>
          </div>
          <div className="rounded-md border p-2" style={{ borderColor: 'rgba(251, 113, 133, 0.4)' }}>
            <dt className="font-semibold" style={{ color: INK.hard }}>
              NP-hard to do better than: <MathText>{entry.hardness.ratio}</MathText>
            </dt>
            <dd className="mt-1 text-muted-foreground">
              <MathText>{entry.hardness.source}</MathText>
            </dd>
          </div>
          {entry.leanChecked && (
            <div className="rounded-md border border-dashed p-2 sm:col-span-2" style={{ borderColor: INK.open }}>
              <dt className="font-semibold text-foreground">
                Lean proof, not yet refereed: NP-hard to beat <MathText>{entry.leanChecked.ratio}</MathText>
              </dt>
              <dd className="mt-1 text-muted-foreground">
                {entry.leanChecked.source} MathVet, an independent reviewer, has re-run the Lean proof.
              </dd>
            </div>
          )}
        </dl>
        <p className="text-xs text-muted-foreground">
          {tight
            ? 'Algorithm and hardness meet: the threshold is known exactly (unless P = NP, in which case every bar is sky to the end).'
            : showLean && entry.leanChecked
              ? 'If the 2026 proof stands, algorithm and hardness meet here: the threshold is exact, unless P = NP.'
              : `The hatched stretch is open${entry.leanChecked ? ' in the refereed literature' : ''}: no polynomial-time algorithm is known there, and no ${entry.leanChecked ? 'refereed ' : ''}proof that none exists.`}
          {entry.growsWithSize ? ' The ratio grows with the size of the input, so this bar is drawn schematically, near the trivial end.' : ''}
        </p>
      </div>

      <DemoControls>
        <ToggleButton pressed={showLean} onPressedChange={setShowLean}>
          Include the 2026 Unique Games proof
        </ToggleButton>
        <DemoNote>
          Tap a problem for its sources. Position along a bar is the guaranteed fraction of the optimum (for a
          minimisation problem, optimum ÷ guaranteed cost). Sky: reached by a known polynomial-time algorithm. Rose:
          proved NP-hard to reach, so out of reach unless P = NP. Hatched: unknown in the refereed literature. With the 2026 proof
          switched on, paler rose with a dashed edge shows what the Lean proof of the Unique Games Conjecture and its companions adds: it
          has been re-checked independently and is not yet refereed.
        </DemoNote>
      </DemoControls>

      <div className="border-t p-3">
        <OptionGroup
          aria-label="Which entry to run"
          options={[
            { value: 'knapsack', label: 'Run the top bar: knapsack' },
            { value: 'tsp', label: 'Run the all-rose bar: arbitrary distances' },
          ]}
          value={panel}
          onValueChange={setPanel}
        />
      </div>
      {panel === 'knapsack' ? <KnapsackPanel /> : <GapTspPanel />}
    </DemoFrame>
  );
}
