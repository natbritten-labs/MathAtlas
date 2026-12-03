'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import {
  METHOD_NAMES,
  NEW_STATE_PARADOX,
  POPULATION_PARADOX,
  apportion,
  newStateTest,
  populationParadoxes,
  type ApportionmentMethod,
} from '@/lib/economics/social-choice/apportionment';
import { METHODS, METHOD_COLOUR, people } from './shared';

/**
 * Two more paradoxes of rounding. In the population paradox a state that
 * grows faster than its neighbour loses a seat to it. In the new states
 * paradox, admitting a state along with exactly its fair share of new
 * seats shuffles seats among the old states. Both strike Hamilton's
 * method; switch to a divisor method and they vanish.
 */

type Mode = 'population' | 'new-state';

function Seats({ count, changed, colour }: { count: number; changed: number; colour: string }) {
  // changed > 0: last `changed` seats are new; changed < 0: show lost seats as hollow
  const cells = Math.max(count, count - changed);
  return (
    <span className="inline-flex flex-wrap gap-1" aria-label={`${count} seats`}>
      {Array.from({ length: cells }, (_, i) => {
        const gained = changed > 0 && i >= count - changed;
        const lost = changed < 0 && i >= count;
        return (
          <span
            key={i}
            className={cn('h-3.5 w-3.5 rounded-sm transition-all duration-500', lost && 'border-2 border-rose-400 bg-transparent', gained && 'scale-110')}
            style={lost ? undefined : { backgroundColor: colour, boxShadow: gained ? `0 0 10px ${colour}` : undefined }}
          />
        );
      })}
    </span>
  );
}

export function ParadoxGallery() {
  const [mode, setMode] = useState<Mode>('population');
  const [method, setMethod] = useState<ApportionmentMethod>('hamilton');
  const colour = METHOD_COLOUR[method];

  let rows: { name: string; left: string; right: string; before: number; after: number; isNew?: boolean }[] = [];
  let verdict: string;
  let paradox = false;
  if (mode === 'population') {
    const { names, before, after, house } = POPULATION_PARADOX;
    const s0 = apportion(method, before, house);
    const s1 = apportion(method, after, house);
    rows = names.map((name, i) => ({
      name,
      left: people(before[i]),
      right: `${people(after[i])} (+${(((after[i] - before[i]) / before[i]) * 100).toFixed(1)}%)`,
      before: s0[i],
      after: s1[i],
    }));
    const pairs = populationParadoxes(method, before, after, house);
    paradox = pairs.length > 0;
    verdict = paradox
      ? `${names[pairs[0][0]]} grew by ${(((after[pairs[0][0]] / before[pairs[0][0]]) - 1) * 100).toFixed(1)}%, faster than ${names[pairs[0][1]]}’s ${(((after[pairs[0][1]] / before[pairs[0][1]]) - 1) * 100).toFixed(1)}%, yet ${names[pairs[0][0]]} loses a seat and ${names[pairs[0][1]]} gains one. Ashford’s fast growth turns its claim on a leftover seat into a whole seat, leaving one seat for the remainders, and Cedaria’s remainder now edges out Birchland’s.`
      : `No state that grew faster loses a seat to one that grew slower. ${METHOD_NAMES[method]}’s method is a divisor method, and every divisor method is immune to the population paradox.`;
  } else {
    const { names, newName, populations, newPopulation, house } = NEW_STATE_PARADOX;
    const r = newStateTest(method, populations, house, newPopulation);
    rows = [
      ...names.map((name, i) => ({ name, left: people(populations[i]), right: people(populations[i]), before: r.before[i], after: r.after[i] })),
      { name: newName, left: '—', right: people(newPopulation), before: 0, after: r.newStateSeats, isNew: true },
    ];
    paradox = r.changed;
    verdict = paradox
      ? `${newName} joins with ${r.added} new seats, exactly its fair share, and takes ${r.newStateSeats}. Nobody else’s population changed, yet ${names[r.after.findIndex((s, i) => s < r.before[i])]} loses a seat to ${names[r.after.findIndex((s, i) => s > r.before[i])]}.`
      : `${newName} joins with ${r.added} new seats and the old states keep exactly the seats they had. Divisor methods are immune to the new states paradox.`;
  }

  const houseBefore = rows.reduce((a, r) => a + r.before, 0);
  const houseAfter = rows.reduce((a, r) => a + r.after, 0);

  return (
    <DemoFrame>
      <div className="bg-[#0a0a1a] p-4 sm:p-6">
        <div className="grid grid-cols-[minmax(5rem,auto)_1fr_1fr] items-center gap-x-4 gap-y-3 text-sm">
          <span />
          <span className="text-xs uppercase tracking-wider text-muted-foreground">{mode === 'population' ? 'First census' : 'Before admission'} · {houseBefore} seats</span>
          <span className="text-xs uppercase tracking-wider text-muted-foreground">{mode === 'population' ? 'Next census' : 'After admission'} · {houseAfter} seats</span>
          {rows.map((r) => {
            const d = r.after - r.before;
            return (
              <div key={r.name} className="contents">
                <span className={cn('font-medium', r.isNew && 'text-emerald-300')}>{r.name}</span>
                <span className="space-y-1">
                  <span className="block font-mono text-xs text-muted-foreground">{r.left}</span>
                  {r.isNew ? <span className="text-xs text-muted-foreground">not yet a state</span> : <Seats count={r.before} changed={0} colour={colour} />}
                </span>
                <span className="space-y-1">
                  <span className="block font-mono text-xs text-muted-foreground">{r.right}</span>
                  <span className="inline-flex items-center gap-2">
                    <Seats count={r.after} changed={r.isNew ? 0 : d} colour={colour} />
                    {!r.isNew && d !== 0 && <span className={cn('text-xs font-semibold', d < 0 ? 'text-rose-300' : 'text-emerald-300')}>{d > 0 ? `+${d}` : d}</span>}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Paradox"
            options={[
              { value: 'population', label: 'Population paradox' },
              { value: 'new-state', label: 'New states paradox' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
          <OptionGroup aria-label="Method" options={METHODS.map((m) => ({ value: m, label: METHOD_NAMES[m] }))} value={method} onValueChange={setMethod} />
        </div>
        <DemoCallout tone={paradox ? 'rose' : 'emerald'}>{verdict}</DemoCallout>
        <DemoNote>
          {mode === 'population'
            ? `A ${POPULATION_PARADOX.house}-seat legislature, apportioned at two censuses. All three states grow.`
            : `A ${NEW_STATE_PARADOX.house}-seat legislature grows by the new state’s rounded quota. In 1907 the admission of Oklahoma did this to New York and Maine under Hamilton’s method.`}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
