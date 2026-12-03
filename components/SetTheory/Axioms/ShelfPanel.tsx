'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Russell's paradox, first tab. A shelf of collections described in words, as naive set theory
 * allows ("any description gives a set"). Tapping a card files it in one of two bins, members of
 * themselves (x ∈ x) or not (x ∉ x), with the reason. Then R, the collection of everything in the
 * second bin, will not go in either: each attempt shows why, and the two failures join into a loop.
 */

type Bin = 'self' | 'not';

interface Collection {
  id: string;
  name: string;
  bin: Bin;
  reason: string;
}

const SHELF: readonly Collection[] = [
  { id: 'spoons', name: 'the set of all teaspoons', bin: 'not', reason: 'It is a set, not a teaspoon.' },
  { id: 'ideas', name: 'the set of all abstract ideas', bin: 'self', reason: 'A set of ideas is itself an abstract idea.' },
  { id: 'empty', name: '∅, the empty set', bin: 'not', reason: 'It has no members at all, so not itself either.' },
  { id: 'big', name: 'the set of all sets with more than three members', bin: 'self', reason: 'There are far more than three such sets, so it has more than three members: it qualifies.' },
  { id: 'one', name: '{∅}', bin: 'not', reason: 'Its only member is ∅, and ∅ is not {∅}.' },
  { id: 'all', name: 'the set of all sets', bin: 'self', reason: 'It is a set, so it is one of the things it collects.' },
  { id: 'nat', name: 'ℕ, the natural numbers', bin: 'not', reason: 'Its members are 0, 1, 2, …, and ℕ is not a number.' },
  { id: 'nonspoons', name: 'the set of everything that is not a teaspoon', bin: 'self', reason: 'It is not a teaspoon, so it collects itself.' },
  { id: 'primes', name: 'the set of prime numbers', bin: 'not', reason: 'A set is not a prime number.' },
];

const BIN_COLOUR: Record<Bin, string> = { self: INK.c, not: INK.a };
const BIN_TITLE: Record<Bin, string> = { self: 'Members of themselves (x ∈ x)', not: 'Not members of themselves (x ∉ x)' };

const WHY: Record<Bin, string> = {
  self: 'Suppose R goes in the first bin, so R ∈ R. But R collects only things from the second bin, things that are not members of themselves, and R is a member of itself. So R does not qualify for R after all: R ∉ R. It cannot stay.',
  not: 'Suppose R goes in the second bin, so R ∉ R. But R is the collection of everything in the second bin, so R now qualifies for R: R ∈ R. It cannot stay.',
};

export function ShelfPanel() {
  const [filed, setFiled] = useState<readonly string[]>([]);
  const [tried, setTried] = useState<{ self: boolean; not: boolean; last: Bin | null }>({ self: false, not: false, last: null });

  const unsorted = SHELF.filter((c) => !filed.includes(c.id));
  const inBin = (bin: Bin) => SHELF.filter((c) => filed.includes(c.id) && c.bin === bin);
  const rMembers = inBin('not');
  const both = tried.self && tried.not;

  const tryR = (bin: Bin) => setTried((t) => ({ ...t, [bin]: true, last: bin }));
  const reset = () => {
    setFiled([]);
    setTried({ self: false, not: false, last: null });
  };

  const binBox = (bin: Bin) => {
    const attempted = tried.last === bin;
    return (
      <section
        aria-label={BIN_TITLE[bin]}
        className={cn('min-h-[9rem] rounded-lg border-2 p-2 transition-colors', attempted && 'border-dashed')}
        style={{ borderColor: attempted ? INK.bad : BIN_COLOUR[bin], background: `${BIN_COLOUR[bin]}14` }}
      >
        <h4 className="mb-2 text-xs font-semibold" style={{ color: BIN_COLOUR[bin] }}>
          {bin === 'self' ? 'First bin' : 'Second bin'}: {BIN_TITLE[bin]}
        </h4>
        <ul className="space-y-1.5">
          {inBin(bin).map((c) => (
            <li key={c.id} className="rounded-md border bg-background/60 px-2 py-1 text-xs">
              <span className="font-medium text-foreground">{c.name}</span>
              <span className="block text-muted-foreground">{c.reason}</span>
            </li>
          ))}
          {attempted && (
            <li className="rounded-md border-2 border-dashed px-2 py-1 text-xs font-semibold" style={{ borderColor: INK.bad, color: INK.diagonal }}>
              R? It will not stay here.
            </li>
          )}
        </ul>
      </section>
    );
  };

  return (
    <>
      <div className="space-y-4 p-3 md:p-4">
        <div>
          <p className="mb-2 text-xs text-muted-foreground">{unsorted.length ? 'The shelf: tap a collection to file it.' : 'The shelf is empty: every collection is filed.'}</p>
          <div className="flex flex-wrap gap-2">
            {unsorted.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setFiled((f) => [...f, c.id])}
                aria-label={`File ${c.name}`}
                className="rounded-md border bg-background px-2.5 py-1.5 text-left text-xs text-foreground shadow-sm transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {binBox('self')}
          {binBox('not')}
        </div>

        <div className="rounded-lg border-2 p-3" style={{ borderColor: INK.diagonal, background: INK.diagonalSoft }}>
          <p className="text-sm text-foreground">
            <strong style={{ color: INK.diagonal }}>R</strong> = the collection of everything in the second bin, every set that is not a member of itself.
          </p>
          <p className="mt-1 break-words text-xs text-muted-foreground">
            So far R collects: {rMembers.length ? rMembers.map((c) => c.name).join('; ') : 'nothing yet (file some collections first)'}
            {rMembers.length > 0 && ', and every other set like them.'}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <ActionButton onClick={() => tryR('self')} aria-label="Try putting R in the first bin, members of themselves">
              Put R in the first bin
            </ActionButton>
            <ActionButton onClick={() => tryR('not')} aria-label="Try putting R in the second bin, not members of themselves">
              Put R in the second bin
            </ActionButton>
          </div>
        </div>

        <RussellLoop tried={tried} />
      </div>

      <DemoControls>
        {tried.last && <DemoCallout tone={both ? 'rose' : 'amber'}>{WHY[tried.last]}</DemoCallout>}
        {both && (
          <DemoCallout tone="rose">
            Both bins fail: R ∈ R exactly when R ∉ R. No answer is possible, so there is no such set R. What broke is the rule that any description gives a set, and the
            collections in the first bin are casualties too: none of them is a set in ZFC.
          </DemoCallout>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setFiled(SHELF.map((c) => c.id))} disabled={!unsorted.length}>
            File them all
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${filed.length} of ${SHELF.length}`} label="collections filed" />
          <DemoStat value={inBin('self').length} label="in the first bin (x ∈ x)" tone="purple" />
          <DemoStat value={inBin('not').length} label="in the second bin, so in R" tone="blue" />
        </div>
        <Legend>
          <Key colour={INK.c}>members of themselves</Key>
          <Key colour={INK.a}>not members of themselves</Key>
          <Key colour={INK.diagonal}>R</Key>
          <Key colour={INK.bad} dashed>
            an attempt that fails
          </Key>
        </Legend>
        <DemoNote>
          The barber version: a village barber shaves exactly those villagers who do not shave themselves. Who shaves the barber? Either answer contradicts the rule, and
          the way out is that no such barber can exist. Russell’s R is the same: the description is fine, but nothing fits it.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** The two failed attempts drawn as a loop: R ∈ R forces R ∉ R, which forces R ∈ R. */
function RussellLoop({ tried }: { tried: { self: boolean; not: boolean } }) {
  const both = tried.self && tried.not;
  const W = 360;
  const H = 120;
  const top = 'M 108 44 C 150 8, 210 8, 252 44';
  const bottom = 'M 252 76 C 210 112, 150 112, 108 76';
  const loop = `${top} L 252 76 ${bottom.replace('M 252 76', '')} Z`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mx-auto block h-auto w-full max-w-md rounded-lg"
      style={{ background: INK.background }}
      role="img"
      aria-label={
        both
          ? 'A loop: R is a member of R forces R not a member of R, which forces R a member of R again.'
          : 'The loop of contradictions, filled in as you try each bin.'
      }
    >
      <defs>
        <marker id="russell-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={INK.bad} />
        </marker>
      </defs>
      <g fontSize={13} fontFamily="ui-monospace, monospace" textAnchor="middle">
        <rect x={20} y={40} width={88} height={40} rx={20} fill={INK.cSoft} stroke={INK.c} strokeWidth={tried.self ? 2.5 : 1} />
        <text x={64} y={65} fill={INK.text}>R ∈ R</text>
        <rect x={252} y={40} width={88} height={40} rx={20} fill={INK.aSoft} stroke={INK.a} strokeWidth={tried.not ? 2.5 : 1} />
        <text x={296} y={65} fill={INK.text}>R ∉ R</text>
      </g>
      <path d={top} fill="none" stroke={INK.bad} strokeWidth={2} markerEnd="url(#russell-head)" opacity={tried.self ? 1 : 0.15} />
      <path d={bottom} fill="none" stroke={INK.bad} strokeWidth={2} markerEnd="url(#russell-head)" opacity={tried.not ? 1 : 0.15} />
      <text x={180} y={18} fontSize={11} textAnchor="middle" fill={INK.muted} opacity={tried.self ? 1 : 0.3}>
        then R does not qualify
      </text>
      <text x={180} y={112} fontSize={11} textAnchor="middle" fill={INK.muted} opacity={tried.not ? 1 : 0.3}>
        then R qualifies
      </text>
      {both && (
        <circle r={5} fill={INK.diagonal}>
          <animateMotion dur="3s" repeatCount="indefinite" path={loop} />
        </circle>
      )}
    </svg>
  );
}
