'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { INK } from '@/components/SetTheory/shared/canvas';
import {
  canonical,
  cardinality,
  firstDifference,
  isMember,
  isSubsetOf,
  keyOf,
  parseRoster,
  setsEqual,
  type SetValue,
} from '@/lib/set-theory/membership';
import { pictureRadius, SetPicture } from './SetPicture';

const PRESETS: { name: string; a: string; b: string }[] = [
  { name: 'Order and repeats', a: '{1, 2, 2, 3}', b: '{3, 2, 1}' },
  { name: 'One member apart', a: '{1, 2, 4}', b: '{4, 2, 1, 3}' },
  { name: '∅ and {∅}', a: '∅', b: '{∅}' },
  { name: '1 and {1}', a: '{1}', b: '{{1}}' },
  { name: '{1, {1}}', a: '{1, {1}}', b: '{1}' },
  { name: 'Letters', a: '{a, {b}, ∅}', b: '{∅, {b}, a, a}' },
];

const yes = (b: boolean) => (b ? 'yes' : 'no');

function RosterField({ name, colour, value, onChange, error }: { name: string; colour: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <label className="block min-w-0 flex-1">
      <span className="mb-1 block text-xs text-muted-foreground">
        Set <span style={{ color: colour }}>{name}</span>
      </span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-sm font-bold" style={{ color: colour }}>
          {name} =
        </span>
        <input
          type="text"
          value={value}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(e) => onChange(e.target.value)}
          aria-label={`Members of set ${name}, written as a list in braces`}
          aria-invalid={!!error}
          className="w-full min-w-0 rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground focus:border-primary focus:outline-none"
          style={error ? { borderColor: INK.bad } : undefined}
        />
      </span>
    </label>
  );
}

/**
 * Demo 2, "Same set?": type two rosters and see each drawn as a blob of members; repeats merge, order is
 * forgotten, and the verdict names a member that tells the sets apart. Members that are themselves sets are
 * drawn as blobs inside the blob.
 */
export function SameSet() {
  const [textA, setTextA] = useState(PRESETS[0].a);
  const [textB, setTextB] = useState(PRESETS[0].b);
  const [merged, setMerged] = useState(false);

  const pa = useMemo(() => parseRoster(textA), [textA]);
  const pb = useMemo(() => parseRoster(textB), [textB]);

  // Let repeated entries appear separately, then slide together.
  useEffect(() => {
    setMerged(false);
    const t = window.setTimeout(() => setMerged(true), 600);
    return () => window.clearTimeout(t);
  }, [textA, textB]);

  const A = pa.ok ? pa.value : null;
  const B = pb.ok ? pb.value : null;
  const both = useMemo(() => (pa.ok && pb.ok ? { A: pa.value, B: pb.value } : null), [pa, pb]);

  const facts = useMemo(() => {
    if (!both) return null;
    const { A, B } = both;
    return {
      equal: setsEqual(A, B),
      diff: firstDifference(A, B),
      aSubB: isSubsetOf(A, B),
      bSubA: isSubsetOf(B, A),
      aInB: isMember(A, B),
      bInA: isMember(B, A),
    };
  }, [both]);

  const scaleR = Math.max(A ? pictureRadius(A) : 46, B ? pictureRadius(B) : 46);

  const marks = (side: 'A' | 'B') => {
    const m = new Map<string, { colour: string; tag: string }>();
    if (!facts || !both) return m;
    if (facts.diff && (facts.diff.inFirst ? 'A' : 'B') === side) m.set(keyOf(facts.diff.item), { colour: INK.bad, tag: `∉ ${side === 'A' ? 'B' : 'A'}` });
    if (side === 'B' && facts.aInB) m.set(keyOf(both.A), { colour: INK.result, tag: '= A' });
    if (side === 'A' && facts.bInA) m.set(keyOf(both.B), { colour: INK.result, tag: '= B' });
    return m;
  };

  const describe = (s: SetValue, typed: number) => {
    const n = cardinality(s);
    const form = keyOf(canonical(s));
    return typed > n ? `${form}: ${typed} entries written, ${n} distinct` : form;
  };

  const verdict = () => {
    if (!facts || !both) return null;
    if (facts.equal)
      return (
        <DemoCallout tone="emerald">
          Equal: the same members. Every member of A is in B and every member of B is in A, so A = B however the lists were written.
        </DemoCallout>
      );
    const d = facts.diff!;
    const w = keyOf(d.item);
    return (
      <DemoCallout tone="rose">
        {`Not equal: ${w} is in the ${d.inFirst ? 'first' : 'second'} set but not the ${d.inFirst ? 'second' : 'first'}, so ${d.inFirst ? 'A' : 'B'} ⊈ ${d.inFirst ? 'B' : 'A'}.`}
        {facts.aInB ? ' But A itself is a member of B (ringed in blue).' : ''}
        {facts.bInA ? ' But B itself is a member of A (ringed in blue).' : ''}
      </DemoCallout>
    );
  };

  return (
    <DemoFrame>
      <div className="grid gap-2 p-3 sm:grid-cols-2" style={{ background: INK.background }}>
        {[
          { name: 'A', parsed: pa, colour: INK.a },
          { name: 'B', parsed: pb, colour: INK.b },
        ].map(({ name, parsed, colour }) => (
          <div key={name} className="min-w-0">
            {parsed.ok ? (
              <>
                <SetPicture name={name} set={parsed.value} colour={colour} scaleR={scaleR} merged={merged} highlights={marks(name as 'A' | 'B')} />
                <p className="break-words text-center font-mono text-sm" style={{ color: colour }}>
                  {name} = {describe(parsed.value, parsed.value.items.length)}
                </p>
              </>
            ) : (
              <div className="flex h-[230px] items-center justify-center p-4 text-center text-sm" style={{ color: INK.bad }}>
                {name}: {parsed.error}
              </div>
            )}
          </div>
        ))}
      </div>

      <DemoControls>
        <div className="flex flex-col gap-3 sm:flex-row">
          <RosterField name="A" colour={INK.a} value={textA} onChange={setTextA} error={pa.ok ? undefined : pa.error} />
          <RosterField name="B" colour={INK.b} value={textB} onChange={setTextB} error={pb.ok ? undefined : pb.error} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Try</span>
          {PRESETS.map((p) => (
            <ActionButton
              key={p.name}
              primary={p.a === textA && p.b === textB}
              onClick={() => {
                setTextA(p.a);
                setTextB(p.b);
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        {verdict()}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <DemoStat label="members of A" value={A ? String(cardinality(A)) : '—'} />
          <DemoStat label="members of B" value={B ? String(cardinality(B)) : '—'} />
          <DemoStat label="A ⊆ B" value={facts ? yes(facts.aSubB) : '—'} />
          <DemoStat label="B ⊆ A" value={facts ? yes(facts.bSubA) : '—'} />
          <DemoStat label="A ∈ B" value={facts ? yes(facts.aInB) : '—'} />
          <DemoStat label="B ∈ A" value={facts ? yes(facts.bInA) : '—'} />
        </div>
        <DemoNote>
          Write members between braces, separated by commas: whole numbers, names, or sets in braces. Type {'{}'} or ∅ for the empty set. Rose marks a
          member that one set has and the other lacks; blue rings a member that is equal to the other set as a whole. A ⊆ B asks whether every member of A
          is in B; A ∈ B asks whether A itself is one of B’s members.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
