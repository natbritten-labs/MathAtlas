'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  greedySetCover,
  greedyTrapSystem,
  harmonic,
  largestSetSize,
  minSetCover,
  randomSetSystem,
  type SetSystem,
} from '@/lib/pnp/approximation';
import { INK } from '../shared/canvas';
import { times } from './shared';

/**
 * Set cover as a membership grid: a row per set, a column per element. Greedy
 * takes the row with the most uncovered columns, again and again; the optimum
 * comes from trying every family of rows.
 */

const UNIVERSE = 14;
const SETS = 7;
const TRAP_K = 3;

const randomInstance = (seed: number) => randomSetSystem(UNIVERSE, SETS, 0.3, mulberry32(seed));

export function SetCoverPanel() {
  const [system, setSystem] = useState<SetSystem>(() => randomInstance(19));
  const [seed, setSeed] = useState(19);
  const [trap, setTrap] = useState(false);
  const [rounds, setRounds] = useState(Number.MAX_SAFE_INTEGER);

  const greedy = useMemo(() => greedySetCover(system), [system]);
  const optimum = useMemo(() => minSetCover(system) ?? [], [system]);
  const shown = Math.min(rounds, greedy.length);
  const picked = greedy.slice(0, shown);
  const order = new Map(picked.map((set, i) => [set, i + 1]));
  const covered = picked.reduce((union, i) => union | system.sets[i], 0);
  const inOptimum = new Set(optimum);
  const bound = harmonic(largestSetSize(system));
  const has = (set: number, e: number) => (system.sets[set] & (1 << e)) !== 0;
  /** Elements of this set that the sets picked so far have not covered. */
  const fresh = (set: number) => {
    let count = 0;
    for (let e = 0; e < system.universe; e++) if (has(set, e) && !(covered & (1 << e))) count++;
    return count;
  };

  const load = (next: SetSystem, isTrap: boolean) => {
    setSystem(next);
    setTrap(isTrap);
    setRounds(Number.MAX_SAFE_INTEGER);
  };

  const toggle = (set: number, e: number) => {
    const sets = [...system.sets];
    sets[set] ^= 1 << e;
    // Every element must stay in at least one set, or nothing covers it.
    if (!sets.some((mask) => mask & (1 << e))) return;
    setSystem({ universe: system.universe, sets });
    setTrap(false);
    setRounds(Number.MAX_SAFE_INTEGER);
  };

  return (
    <>
      <div className="overflow-x-auto p-4" style={{ background: INK.background }}>
        <table className="mx-auto border-separate text-xs" style={{ borderSpacing: 2, color: INK.text }}>
          <caption className="sr-only">
            Membership grid: {system.sets.length} sets over {system.universe} elements. Greedy takes {greedy.length} sets; the
            smallest cover has {optimum.length}.
          </caption>
          <thead>
            <tr>
              <th className="px-2 text-left font-medium" style={{ color: INK.dim }}>
                element
              </th>
              {Array.from({ length: system.universe }, (_, e) => (
                <th key={e} className="w-5 text-center font-mono font-normal" style={{ color: covered & (1 << e) ? INK.easy : INK.dim }}>
                  {e + 1}
                </th>
              ))}
              <th className="px-2 text-left font-medium" style={{ color: INK.dim }}>
                new
              </th>
            </tr>
          </thead>
          <tbody>
            {system.sets.map((_, set) => {
              const round = order.get(set);
              return (
                <tr key={set}>
                  <th className="whitespace-nowrap px-2 text-left font-medium" style={{ color: round ? INK.easy : INK.text }}>
                    <span
                      className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle"
                      style={{ border: `2px solid ${inOptimum.has(set) ? INK.hard : 'transparent'}` }}
                      aria-hidden
                    />
                    Set {String.fromCharCode(65 + set)}
                    {round ? ` · pick ${round}` : ''}
                    {inOptimum.has(set) && <span className="sr-only"> (in the smallest cover)</span>}
                  </th>
                  {Array.from({ length: system.universe }, (_, e) => {
                    const member = has(set, e);
                    return (
                      <td key={e} className="p-0">
                        <button
                          type="button"
                          onClick={() => toggle(set, e)}
                          aria-label={`Set ${String.fromCharCode(65 + set)}, element ${e + 1}: ${member ? 'in' : 'out'}`}
                          aria-pressed={member}
                          className="block h-5 w-5 rounded-sm"
                          style={{
                            background: member ? (round ? INK.easy : covered & (1 << e) ? 'rgba(148, 163, 184, 0.3)' : INK.text) : 'rgba(148, 163, 184, 0.08)',
                          }}
                        />
                      </td>
                    );
                  })}
                  <td className="px-2 font-mono tabular-nums" style={{ color: INK.dim }}>
                    {round ? '' : fresh(set)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Greedy picks made"
          value={shown}
          displayValue={`${shown} of ${greedy.length}`}
          min={0}
          max={Math.max(1, greedy.length)}
          onValueChange={setRounds}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRounds(shown >= greedy.length ? 1 : shown + 1)}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setRounds(0)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              load(randomInstance(seed + 1), false);
            }}
          >
            New instance
          </ActionButton>
          <ActionButton onClick={() => load(greedyTrapSystem(TRAP_K), true)}>Worst case</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={greedy.length} label="sets greedy takes" tone="cyan" />
          <DemoStat value={optimum.length} label={`smallest cover, over ${(2 ** system.sets.length).toLocaleString('en-US')} families of sets`} tone="rose" />
          <DemoStat value={optimum.length ? times(greedy.length / optimum.length) : '—'} label="greedy ÷ optimum" tone="cyan" />
          <DemoStat value={times(bound)} label={`guarantee: H(${largestSetSize(system)}), the largest set has ${largestSetSize(system)} elements`} tone="indigo" />
        </div>
        <DemoCallout tone="cyan">
          {shown < greedy.length ? (
            <>
              The “new” column counts the elements each set would add. Greedy takes the largest, then recounts.{' '}
              {shown === 0 ? 'Nothing is covered yet.' : `After ${shown} pick${shown === 1 ? '' : 's'}, the numbered columns in sky are covered.`}
            </>
          ) : trap ? (
            <>
              Each of A, B and C is one element bigger than what is left of D or E at the moment greedy looks, so it
              is lured into all {TRAP_K} of them, while D and E alone cover everything. With k such traps the ratio is
              k/2 on about 2<sup>k+1</sup> elements: it grows like the logarithm of the input, which no constant can
              bound.
            </>
          ) : (
            <>
              Greedy needed {greedy.length} sets and the best possible is {optimum.length}
              {greedy.length === optimum.length ? ': on this instance greedy is optimal.' : '.'} The guarantee is a factor
              H(k) = 1 + 1/2 + … + 1/k, about ln k, where k is the size of the largest set.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Tap a cell to put an element into a set or take it out (an element’s last set cannot be removed). Sky rows: the
          sets greedy has picked, in order. White cells: elements still uncovered. Rose rings: a smallest cover, found by
          trying every family of sets.
        </DemoNote>
      </DemoControls>
    </>
  );
}
