'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { firstMembers, leastNatural, parseNatSet } from '@/lib/set-theory/choice';
import { formatBig } from '@/lib/set-theory/counting';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 1, third tab: a family of sets of natural numbers, each typed by the reader. The rule "take the
 * least element" picks from every non-empty one, finite or infinite, so it is a choice function for the
 * whole family (and for every family of non-empty sets of naturals) without any axiom.
 */

const START = ['12, 7, 30', 'primes from 100', 'squares ≥ 50', 'multiples of 7 from 30', '20..', ''];
const PREVIEW = 8;
const MAX_ROWS = 8;

export function NaturalsPanel() {
  const [rows, setRows] = useState<string[]>(START);

  const parsed = useMemo(
    () =>
      rows.map((text) => {
        const r = parseNatSet(text);
        if ('error' in r) return { error: r.error } as const;
        const least = leastNatural(r.set);
        return { least, members: firstMembers(r.set, PREVIEW), infinite: r.set.infinite } as const;
      }),
    [rows],
  );

  const chosen = parsed.filter((p) => !('error' in p) && p.least !== null).length;
  const empty = parsed.filter((p) => !('error' in p) && p.least === null).length;
  const errors = parsed.filter((p) => 'error' in p).length;

  return (
    <>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        {rows.map((text, i) => {
          const p = parsed[i];
          return (
            <div key={i} className="rounded-xl border p-2" style={{ borderColor: 'rgba(148, 163, 184, 0.25)' }}>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex min-w-0 flex-1 items-center gap-2 text-sm" style={{ color: INK.a }}>
                  <span className="shrink-0 font-mono">
                    S<sub>{i + 1}</sub> = {'{'}
                  </span>
                  <input
                    value={text}
                    onChange={(e) => setRows(rows.map((r, j) => (j === i ? e.target.value : r)))}
                    placeholder="e.g. 4, 9, 16 or primes from 50"
                    aria-label={`Set S${i + 1}: numbers, ranges like 3..9, 20.. for everything from 20, or evens, odds, primes, squares, multiples of k`}
                    className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
                  />
                  <span className="shrink-0 font-mono">{'}'}</span>
                </label>
                <span className="font-mono text-sm" style={{ color: 'error' in p ? INK.bad : p.least === null ? INK.missed : INK.result }}>
                  f(S<sub>{i + 1}</sub>) = {'error' in p ? '—' : p.least === null ? 'none' : formatBig(p.least)}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                {'error' in p ? (
                  <span className="text-xs" style={{ color: INK.bad }}>
                    {p.error}
                  </span>
                ) : p.least === null ? (
                  <span className="text-xs" style={{ color: INK.missed }}>
                    The empty set: it has no least element, and nothing to choose. The axiom only asks for choices from non-empty sets.
                  </span>
                ) : (
                  <>
                    {p.members.map((m, j) => (
                      <span
                        key={formatBig(m)}
                        className="rounded-md border px-1.5 py-0.5 font-mono text-xs"
                        style={{
                          borderColor: j === 0 ? INK.result : INK.a,
                          background: j === 0 ? INK.result : INK.aSoft,
                          color: j === 0 ? INK.background : INK.text,
                          fontWeight: j === 0 ? 700 : 400,
                        }}
                      >
                        {formatBig(m)}
                      </span>
                    ))}
                    {(p.infinite || p.members.length === PREVIEW) && (
                      <span className="px-1 text-xs" style={{ color: INK.muted }}>
                        {p.infinite ? '… for ever' : '…'}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setRows([...rows, ''])} disabled={rows.length >= MAX_ROWS}>
            Add a set
          </ActionButton>
          <ActionButton onClick={() => setRows(rows.slice(0, -1))} disabled={rows.length <= 1}>
            Remove the last set
          </ActionButton>
          <ActionButton onClick={() => setRows(START)}>Back to the examples</ActionButton>
        </div>
        <DemoCallout tone={errors ? 'rose' : 'emerald'}>
          {errors
            ? 'One of the sets could not be read; the rule is waiting for it.'
            : `The rule “take the least element” chose from all ${chosen} non-empty sets${
                empty ? ` (the ${empty === 1 ? 'empty one has' : `${empty} empty ones have`} nothing to give)` : ''
              }. Every non-empty set of natural numbers has a least element, so this one rule is a choice function for every family of them at once, infinite sets included, and no axiom of choice is needed.`}
        </DemoCallout>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={rows.length} label="sets in the family" />
          <DemoStat value={chosen} label="chosen from by the rule" tone="emerald" />
          <DemoStat value={empty} label="empty sets (nothing to choose)" alarming={empty > 0} />
        </div>
        <Legend>
          <Key colour={INK.a}>members of the set (the first few)</Key>
          <Key colour={INK.result}>the least element, the rule’s choice</Key>
        </Legend>
        <DemoNote>
          Type numbers separated by commas, ranges such as 3..9, 20.. for every number from 20 on, or evens, odds, primes, squares, multiples of 7, with “from 100”
          if you like. Natural numbers start at 0 here.
        </DemoNote>
      </DemoControls>
    </>
  );
}
