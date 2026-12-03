'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { OptionGroup } from '@/components/shared/DemoControls';
import {
  EMPTY,
  bigUnion,
  foundationWitness,
  isMember,
  isSubset,
  make,
  nameOf,
  pairSet,
  replace,
  separate,
  singleton,
  size,
  successor,
  vonNeumann,
  type PureSet,
} from '@/lib/set-theory/pure-sets';
import { INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { useWalk } from '../Countable/useWalk';
import { SetBubbles } from './SetBubbles';
import { AxiomCard, BraceLine, PickOne, SHELF, Verdict } from './parts';

/** The last five cards of the axiom gallery: separation, replacement, infinity, foundation, choice. */

const vn = vonNeumann;

const SEPARATION_SETS: readonly { label: string; set: PureSet }[] = [
  { label: '4', set: vn(4) },
  { label: '{0, 2}', set: make([vn(0), vn(2)]) },
  { label: '{1, 2}', set: make([vn(1), vn(2)]) },
  { label: 'the shelf (10 sets)', set: make(SHELF) },
];

const PROPERTIES = {
  empty: { label: 'x = ∅', test: (x: PureSet) => x === EMPTY },
  one: { label: 'x has one member', test: (x: PureSet) => size(x) === 1 },
  even: { label: 'x has an even number of members', test: (x: PureSet) => size(x) % 2 === 0 },
  zero: { label: '0 ∈ x', test: (x: PureSet) => isMember(EMPTY, x) },
  sub: { label: 'x ⊆ 2', test: (x: PureSet) => isSubset(x, vn(2)) },
  russell: { label: 'x ∉ x', test: (x: PureSet) => !isMember(x, x) },
} as const;
type Property = keyof typeof PROPERTIES;

export function SeparationCard() {
  const [which, setWhich] = useState(0);
  const [prop, setProp] = useState<Property>('zero');
  const a = SEPARATION_SETS[which].set;
  const keep = PROPERTIES[prop].test;
  const s = separate(a, keep);
  return (
    <AxiomCard
      name="Separation"
      plain="From a set A you already have, and any property you can state, there is the set of members of A with that property. It only ever carves out subsets."
      formal="for each property φ:  ∀A ∃S ∀x (x ∈ S ↔ x ∈ A ∧ φ(x))"
    >
      <OptionGroup aria-label="The set A" options={SEPARATION_SETS.map((o, i) => ({ value: i, label: o.label }))} value={which} onValueChange={setWhich} />
      <OptionGroup aria-label="The property" options={(Object.keys(PROPERTIES) as Property[]).map((k) => ({ value: k, label: PROPERTIES[k].label }))} value={prop} onValueChange={setProp} />
      <div className="flex flex-wrap gap-1.5" aria-label="Members of A, kept or dropped">
        {a.members.map((x) => (
          <span
            key={x.key}
            className={`rounded border px-1.5 font-mono text-xs ${keep(x) ? 'text-foreground' : 'text-muted-foreground line-through'}`}
            style={{ borderColor: keep(x) ? INK.good : INK.grid, background: keep(x) ? INK.goodSoft : undefined }}
          >
            {nameOf(x)}
          </span>
        ))}
      </div>
      <BraceLine set={s} numerals prefix={`{x ∈ A : ${PROPERTIES[prop].label}} = `} />
      <p className="text-xs text-muted-foreground">
        {s.members.length} of {a.members.length} kept.
        {prop === 'russell' && ' Every set passes, because foundation rules out x ∈ x: this is Russell’s R inside A, and it is just A.'}
      </p>
    </AxiomCard>
  );
}

const MAPS = {
  single: { label: 'x ↦ {x}', f: singleton },
  succ: { label: 'x ↦ x ∪ {x}', f: successor },
  empty: { label: 'x ↦ ∅', f: () => EMPTY },
  pair: { label: 'x ↦ {x, ∅}', f: (x: PureSet) => pairSet(x, EMPTY) },
  union: { label: 'x ↦ ⋃x', f: bigUnion },
} as const;
type MapName = keyof typeof MAPS;

export function ReplacementCard() {
  const [a, setA] = useState<PureSet>(vn(3));
  const [map, setMap] = useState<MapName>('single');
  const f = MAPS[map].f;
  const image = replace(a, f);
  const merged = a.members.length - image.members.length;
  return (
    <AxiomCard
      name="Replacement"
      plain="If a rule turns each member of a set A into a set, the results form a set: replace every member by its image."
      formal="for each rule φ:  ∀A (∀x ∈ A ∃!y φ(x, y) → ∃B ∀y (y ∈ B ↔ ∃x ∈ A φ(x, y)))"
    >
      <PickOne sets={SHELF} value={a} onChange={setA} label="A:" />
      <OptionGroup aria-label="The rule" options={(Object.keys(MAPS) as MapName[]).map((k) => ({ value: k, label: MAPS[k].label }))} value={map} onValueChange={setMap} />
      <ul className="flex flex-wrap gap-1.5 text-xs" aria-label="Each member and its image">
        {a.members.map((x) => (
          <li key={x.key} className="rounded border px-1.5 font-mono" style={{ borderColor: INK.arrow }}>
            <span style={{ color: INK.a }}>{nameOf(x)}</span> ↦ <span style={{ color: INK.result }}>{nameOf(f(x))}</span>
          </li>
        ))}
        {a.members.length === 0 && <li className="text-muted-foreground">A is empty, so there is nothing to replace.</li>}
      </ul>
      <BraceLine set={image} numerals prefix="the image = " />
      {merged > 0 && (
        <Verdict ok={false}>
          Some members share an image, so the result has {image.members.length} member{image.members.length === 1 ? '' : 's'}, not {a.members.length}: a set counts each
          member once.
        </Verdict>
      )}
    </AxiomCard>
  );
}

const INFINITY_STEPS = 8;

export function InfinityCard() {
  const walk = useWalk(INFINITY_STEPS, 1, 1.5);
  const built = Array.from({ length: walk.step }, (_, k) => k);
  const last = vn(walk.step - 1);
  return (
    <AxiomCard
      name="Infinity"
      plain="There is a set containing 0 and, with any x, also x ∪ {x}. So one set holds 0, 1, 2, 3, … all at once."
      formal="∃I (∅ ∈ I ∧ ∀x (x ∈ I → x ∪ {x} ∈ I))"
    >
      <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset} />
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs" aria-live="polite">
        {built.map((k) => (
          <span key={k} className="rounded border px-1.5" style={{ borderColor: INK.ordinal, color: k === walk.step - 1 ? INK.text : INK.muted }}>
            {k}
          </span>
        ))}
        <span style={{ color: INK.ordinal }}>{walk.done ? '… and on for ever' : '…'}</span>
      </div>
      <SetBubbles set={last} maxHeight={90} ariaLabel={`The latest numeral, ${walk.step - 1}`} />
      <p className="text-xs text-muted-foreground">
        Pairing and union build each numeral from the one before ({walk.step - 1} = {walk.step - 2 >= 0 ? `${walk.step - 2} ∪ {${walk.step - 2}}` : '∅'}), but no finite
        number of steps makes a set holding all of them. The axiom asserts one: the smallest is ω = {'{'}0, 1, 2, …{'}'}, the natural numbers.
      </p>
    </AxiomCard>
  );
}

export function FoundationCard() {
  const [chain, setChain] = useState<readonly PureSet[]>([vn(4)]);
  const start = chain[0];
  const current = chain[chain.length - 1];
  const w = foundationWitness(start);
  return (
    <AxiomCard
      name="Foundation"
      plain="Every non-empty set has a member that shares no members with it. So every chain x ∋ y ∋ z ∋ … going down stops, and no set contains itself."
      formal="∀A (A ≠ ∅ → ∃x ∈ A (x ∩ A = ∅))"
    >
      <PickOne sets={SHELF} value={start} onChange={(s) => setChain([s])} label="Start at:" />
      <SetBubbles
        set={start}
        maxHeight={90}
        emphasise={(s, d) => d === 1 && s === w}
        colourOf={(s, d) => (d === 1 && s === w ? INK.good : INK.universe)}
        ariaLabel={`The starting set ${nameOf(start)}`}
      />
      {w && (
        <p className="text-xs text-muted-foreground">
          The member <span style={{ color: INK.good }}>{nameOf(w)}</span> shares nothing with {nameOf(start)}: {nameOf(w)} ∩ {nameOf(start)} = ∅.
        </p>
      )}
      <p className="break-all font-mono text-sm" aria-live="polite">
        {chain.map((s, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="text-muted-foreground"> ∋ </span>}
            <span style={{ color: i === chain.length - 1 ? INK.ordinal : undefined }}>{nameOf(s)}</span>
          </React.Fragment>
        ))}
      </p>
      {current.members.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Step down into a member:</span>
          {current.members.map((x) => (
            <button
              key={x.key}
              type="button"
              onClick={() => setChain((c) => [...c, x])}
              aria-label={`Step down into ${nameOf(x)}`}
              className="rounded border px-1.5 font-mono text-xs hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {nameOf(x)}
            </button>
          ))}
        </div>
      ) : (
        <Verdict ok>
          Bottomed out at ∅ after {chain.length - 1} step{chain.length === 2 ? '' : 's'}. No chain from {nameOf(start)} can be longer than its rank, {start.rank}.
        </Verdict>
      )}
      <p className="text-xs text-muted-foreground">A set with x ∈ x would give the endless chain x ∋ x ∋ x ∋ …, so foundation rules it out.</p>
    </AxiomCard>
  );
}

const CHOICE_BINS: readonly PureSet[] = [make([vn(1), vn(2)]), make([vn(0), vn(3)]), make([singleton(vn(1)), vn(2), vn(4)])];

export function ChoiceCard() {
  const [picks, setPicks] = useState<readonly PureSet[]>(CHOICE_BINS.map((b) => b.members[0]));
  return (
    <AxiomCard
      name="Choice"
      plain="For any set of non-empty sets there is a way to pick one member from each, a choice function, even when no rule says which."
      formal="∀F (∅ ∉ F → ∃c : F → ⋃F ∀A ∈ F (c(A) ∈ A))"
    >
      <div className="grid grid-cols-3 gap-1.5">
        {CHOICE_BINS.map((bin, i) => (
          <div key={bin.key} className="rounded-md border p-1.5" style={{ borderColor: INK.universe }} role="group" aria-label={`Pick a member of ${nameOf(bin)}`}>
            <div className="flex flex-wrap gap-1">
              {bin.members.map((x) => {
                const on = picks[i] === x;
                return (
                  <button
                    key={x.key}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Choose ${nameOf(x)} from ${nameOf(bin)}`}
                    onClick={() => setPicks((p) => p.map((v, j) => (j === i ? x : v)))}
                    className="rounded border px-1 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{ borderColor: on ? INK.result : INK.grid, background: on ? INK.resultSoft : undefined }}
                  >
                    {nameOf(x)}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="break-words font-mono text-xs text-foreground">{CHOICE_BINS.map((b, i) => `c(${nameOf(b)}) = ${nameOf(picks[i])}`).join(';  ')}</p>
      <p className="text-xs text-muted-foreground">
        With finitely many sets, or a rule such as “take the smallest”, no axiom is needed. For infinitely many sets and no rule, ZFC assumes it. See{' '}
        <Link href="/set-theory/axiom-of-choice" className="text-primary underline underline-offset-2">
          The Axiom of Choice
        </Link>
        .
      </p>
    </AxiomCard>
  );
}
