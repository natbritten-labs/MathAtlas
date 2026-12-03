'use client';

import React, { useMemo, useState } from 'react';
import { EMPTY, bigUnion, isSubset, make, memberNotIn, nameOf, pairSet, parseBraces, powerSet, size, vonNeumann, type PureSet } from '@/lib/set-theory/pure-sets';
import { INK } from '../shared/canvas';
import { SetBubbles } from './SetBubbles';
import { AxiomCard, BraceLine, PickOne, SetChips, SHELF, Verdict } from './parts';

/** The first five cards of the axiom gallery: extensionality, empty set, pairing, union, power set. */

const vn = vonNeumann;

function Typed({ value, onChange, label }: { value: string; onChange: (s: string) => void; label: string }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      spellCheck={false}
      aria-label={label}
      className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm"
    />
  );
}

export function ExtensionalityCard() {
  const [left, setLeft] = useState('{0, 1, 2}');
  const [right, setRight] = useState('{2, {∅}, 0, 1, 0}');
  const a = useMemo(() => parseBraces(left), [left]);
  const b = useMemo(() => parseBraces(right), [right]);
  let verdict: React.ReactNode = null;
  if ('set' in a && 'set' in b) {
    const onlyA = memberNotIn(a.set, b.set);
    const onlyB = memberNotIn(b.set, a.set);
    verdict =
      a.set === b.set ? (
        <Verdict ok>Equal: the same members, {nameOf(a.set)} written two ways. Order and repeats do not count.</Verdict>
      ) : (
        <Verdict ok={false}>
          Different: {onlyA ? `${nameOf(onlyA)} is in the first but not the second` : `${nameOf(onlyB!)} is in the second but not the first`}.
        </Verdict>
      );
  }
  return (
    <AxiomCard
      name="Extensionality"
      plain="Two sets are equal exactly when they have the same members. A set is nothing more than its members."
      formal="∀A ∀B (∀x (x ∈ A ↔ x ∈ B) → A = B)"
    >
      <p className="text-xs text-muted-foreground">Type two sets: braces, commas, ∅, and the numbers 0 to 16 for the numerals.</p>
      <Typed value={left} onChange={setLeft} label="First set" />
      {'error' in a && <Verdict ok={false}>First set: {a.error}</Verdict>}
      <Typed value={right} onChange={setRight} label="Second set" />
      {'error' in b && <Verdict ok={false}>Second set: {b.error}</Verdict>}
      {'set' in a && 'set' in b && (
        <div className="grid grid-cols-2 gap-2">
          <SetBubbles set={a.set} maxHeight={90} ariaLabel={`The first set, ${nameOf(a.set)}`} />
          <SetBubbles set={b.set} maxHeight={90} ariaLabel={`The second set, ${nameOf(b.set)}`} />
        </div>
      )}
      {verdict}
    </AxiomCard>
  );
}

export function EmptySetCard() {
  const [a, setA] = useState<PureSet>(vn(3));
  return (
    <AxiomCard
      name="Empty set"
      plain="There is a set with no members. By extensionality there is only one: any two empty sets have the same members, namely none."
      formal="∃E ∀x (x ∉ E)"
    >
      <div className="mx-auto w-24">
        <SetBubbles set={EMPTY} minWidth={20} maxHeight={60} ariaLabel="The empty set" />
      </div>
      <PickOne sets={SHELF} value={a} onChange={setA} label="Any set A:" />
      <Verdict ok={isSubset(EMPTY, a)}>
        ∅ ⊆ {nameOf(a)}: true, since ∅ has no member that could be missing from {nameOf(a)}. And ∅ has {size(EMPTY)} members.
      </Verdict>
    </AxiomCard>
  );
}

export function PairingCard() {
  const [a, setA] = useState<PureSet>(vn(1));
  const [b, setB] = useState<PureSet>(vn(3));
  const p = pairSet(a, b);
  return (
    <AxiomCard name="Pairing" plain="For any sets a and b there is a set {a, b} whose members are exactly a and b." formal="∀a ∀b ∃P ∀x (x ∈ P ↔ x = a ∨ x = b)">
      <PickOne sets={SHELF} value={a} onChange={setA} label="a:" />
      <PickOne sets={SHELF} value={b} onChange={setB} label="b:" />
      <SetBubbles set={p} maxHeight={110} emphasise={(s, d) => d === 1} ariaLabel={`The pair ${nameOf(p)}`} />
      <BraceLine set={p} numerals prefix="{a, b} = " />
      <BraceLine set={p} prefix="in full: " className="text-xs text-muted-foreground" />
      {a === b && <Verdict ok>a = b, so the pair has one member: {'{'}a, a{'}'} = {'{'}a{'}'}.</Verdict>}
    </AxiomCard>
  );
}

export function UnionCard() {
  const [family, setFamily] = useState<readonly PureSet[]>([vn(2), make([vn(0), vn(2)]), SHELF[9]]);
  const f = make(family);
  const u = bigUnion(f);
  const toggle = (s: PureSet) => setFamily((fs) => (fs.includes(s) ? fs.filter((x) => x !== s) : [...fs, s]));
  return (
    <AxiomCard
      name="Union"
      plain="For any set F of sets there is a set ⋃F holding every member of every member of F: open each box and pour the contents together."
      formal="∀F ∃U ∀x (x ∈ U ↔ ∃Y (Y ∈ F ∧ x ∈ Y))"
    >
      <SetChips sets={SHELF} selected={(s) => family.includes(s)} onToggle={toggle} label="Members of F" />
      <BraceLine set={f} numerals prefix="F = " />
      <SetBubbles
        set={u}
        maxHeight={100}
        colourOf={() => INK.result}
        emphasise={(s, d) => d === 0}
        ariaLabel={`The union of F, ${nameOf(u)}`}
      />
      <BraceLine set={u} numerals prefix="⋃F = " />
      <p className="text-xs text-muted-foreground">
        {f.members.length === 0
          ? 'F is empty, so there is nothing to pour: ⋃∅ = ∅.'
          : `${u.members.length} member${u.members.length === 1 ? '' : 's'}; something in two members of F appears once.`}
      </p>
    </AxiomCard>
  );
}

export function PowerSetCard() {
  const [a, setA] = useState<PureSet>(vn(3));
  const p = powerSet(a);
  const bySize = useMemo(() => {
    if (!p) return [];
    const groups: PureSet[][] = Array.from({ length: size(a) + 1 }, () => []);
    for (const s of p.members) groups[size(s)].push(s);
    return groups;
  }, [a, p]);
  return (
    <AxiomCard name="Power set" plain="For any set A there is a set 𝒫(A) of all its subsets." formal="∀A ∃P ∀S (S ∈ P ↔ S ⊆ A)">
      <PickOne sets={SHELF} value={a} onChange={setA} label="A:" />
      <BraceLine set={a} numerals prefix="A = " />
      {p && (
        <>
          <ul className="space-y-1 text-xs">
            {bySize.map((g, k) => (
              <li key={k} className="flex flex-wrap items-baseline gap-1.5">
                <span className="w-24 shrink-0 text-muted-foreground">
                  {k} member{k === 1 ? '' : 's'} ({g.length}):
                </span>
                {g.map((s) => (
                  <span key={s.key} className="rounded border px-1.5 font-mono text-foreground" style={{ borderColor: INK.result }}>
                    {s.members.length ? `{${s.members.map(nameOf).join(', ')}}` : '∅'}
                  </span>
                ))}
              </li>
            ))}
          </ul>
          <Verdict ok>
            |𝒫(A)| = 2<sup>{size(a)}</sup> = {size(p)}: each member of A is in or out of a subset, {size(a)} independent choices.
          </Verdict>
        </>
      )}
    </AxiomCard>
  );
}
