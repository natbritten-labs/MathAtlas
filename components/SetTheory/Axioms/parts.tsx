'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { formatBig } from '@/lib/set-theory/counting';
import { braceLength, braceString, make, nameOf, singleton, vonNeumann, type PureSet } from '@/lib/set-theory/pure-sets';
import { numeralColour } from './SetBubbles';

/** Small shared pieces for the Axiomatic Set Theory demos: the shelf of example sets, pickers, brace lines. */

const vn = vonNeumann;

/** The example sets the builders pick from: the numerals 0 to 4 and a few others, all named by nameOf. */
export const SHELF: readonly PureSet[] = [
  vn(0),
  vn(1),
  vn(2),
  vn(3),
  vn(4),
  singleton(vn(1)),
  singleton(vn(2)),
  make([vn(0), vn(2)]),
  make([vn(1), vn(2)]),
  singleton(singleton(vn(1))),
];

/** A row of buttons, one per set; `selected` says which are on. */
export function SetChips({
  sets,
  selected,
  onToggle,
  label,
  colourOf = numeralColour,
}: {
  sets: readonly PureSet[];
  selected: (s: PureSet) => boolean;
  onToggle: (s: PureSet) => void;
  label: string;
  colourOf?: (s: PureSet) => string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {sets.map((s) => {
        const on = selected(s);
        const colour = colourOf(s);
        return (
          <button
            key={s.key}
            type="button"
            aria-pressed={on}
            aria-label={`${label}: ${nameOf(s)}`}
            onClick={() => onToggle(s)}
            className={cn(
              'rounded-md border px-2 py-0.5 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              on ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
            style={{ borderColor: on ? colour : undefined, background: on ? `${colour}33` : undefined }}
          >
            {nameOf(s)}
          </button>
        );
      })}
    </div>
  );
}

/** Pick one set from a list. */
export function PickOne({ sets, value, onChange, label }: { sets: readonly PureSet[]; value: PureSet; onChange: (s: PureSet) => void; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <SetChips sets={sets} selected={(s) => s === value} onToggle={onChange} label={label} />
    </div>
  );
}

/** The longest brace string written out in full; longer ones show their start and their length. */
const MAX_SHOWN = 1200;

/** A set written out in braces, in a monospace line that wraps anywhere; long strings are cut with their length shown. */
export function BraceLine({ set, numerals = false, prefix, className }: { set: PureSet; numerals?: boolean; prefix?: string; className?: string }) {
  const full = braceLength(set);
  const text = numerals || full <= MAX_SHOWN ? braceString(set, { numerals }) : null;
  const total = text?.length ?? full;
  return (
    <p className={cn('break-all font-mono text-sm leading-relaxed text-foreground', className)}>
      {prefix && <span className="text-muted-foreground">{prefix}</span>}
      {total <= MAX_SHOWN ? (
        text
      ) : (
        <>
          {text ? text.slice(0, MAX_SHOWN) : braceStart(set)}… <span className="text-muted-foreground">({formatBig(total)} characters in all)</span>
        </>
      )}
    </p>
  );
}

/** The first MAX_SHOWN characters of the brace string, built without writing out the rest. */
function braceStart(set: PureSet): string {
  let out = '';
  const write = (x: PureSet) => {
    if (out.length >= MAX_SHOWN) return;
    if (x.members.length === 0) {
      out += '∅';
      return;
    }
    out += '{';
    x.members.forEach((m, i) => {
      if (out.length >= MAX_SHOWN) return;
      if (i > 0) out += ', ';
      write(m);
    });
    out += '}';
  };
  write(set);
  return out.slice(0, MAX_SHOWN);
}

/** A card in the axiom gallery: name, plain statement, builder, and the formal statement in a drawer. */
export function AxiomCard({ name, plain, formal, children }: { name: string; plain: React.ReactNode; formal: string; children: React.ReactNode }) {
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-lg border bg-background/40 p-3" aria-label={`Axiom: ${name}`}>
      <header>
        <h4 className="text-sm font-semibold text-foreground">{name}</h4>
        <p className="mt-0.5 text-xs text-muted-foreground">{plain}</p>
      </header>
      <div className="min-w-0 space-y-2">{children}</div>
      <details className="mt-auto text-xs">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Formal statement</summary>
        <p className="mt-1 break-words font-mono text-foreground">{formal}</p>
      </details>
    </article>
  );
}

/** One line of verdict text in a colour. */
export function Verdict({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <p className={cn('text-xs', ok ? 'text-emerald-400' : 'text-rose-400')}>{children}</p>;
}
