'use client';

import React, { useMemo, useState } from 'react';
import { alternating, cyclic, dihedral, group, projectiveSpecialLinear, specialLinear, unitsModulo, abelian } from '@/lib/group-theory/catalogue';
import { automorphisms, direct, isomorphism, times, type FiniteGroup } from '@/lib/group-theory/finite';
import { turnGroup } from '@/lib/group-theory/solids';
import { QUESTIONS } from '@/lib/group-theory/tests-of-kind';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, INK, OptionGroup, Panels, ToggleButton, count, shade } from '../shared/kit';
import { TableView } from '../shared/TableView';
import { nested, rainbow } from '../Remarkable/LargerGroupsShowcase';

interface Pair {
  id: string;
  a: [string, () => FiniteGroup];
  b: [string, () => FiniteGroup];
}
const PAIRS: Pair[] = [
  { id: 'Cube and S_4', a: ['the turns of a cube', () => turnGroup('cube').group], b: ['S_4', () => group('S_4')] },
  { id: 'Z_6 and Z_2 × Z_3', a: ['Z_6', () => cyclic(6)], b: ['Z_2 × Z_3', () => abelian([2, 3])] },
  { id: 'Z_12 and Z_2 × Z_6', a: ['Z_12', () => cyclic(12)], b: ['Z_2 × Z_6', () => abelian([2, 6])] },
  { id: 'D_6 and S_3 × Z_2', a: ['D_6', () => dihedral(6)], b: ['S_3 × Z_2', () => direct(group('S_3'), cyclic(2))] },
  { id: 'Units mod 15 and Z_2 × Z_4', a: ['the numbers prime to 15, multiplied mod 15', () => unitsModulo(15)], b: ['Z_2 × Z_4', () => abelian([2, 4])] },
  { id: 'D_4 and Q_8', a: ['D_4', () => group('D_4')], b: ['Q_8', () => group('Q_8')] },
  { id: 'D_6 and A_4', a: ['D_6', () => dihedral(6)], b: ['A_4', () => alternating(4)] },
  { id: 'SL(2, 3) and S_4', a: ['SL(2, 3)', () => specialLinear(3)], b: ['S_4', () => group('S_4')] },
  { id: 'Icosahedron and PSL(2, 5)', a: ['the turns of an icosahedron', () => turnGroup('icosahedron').group], b: ['PSL(2, 5)', () => projectiveSpecialLinear(5)] },
];
const made = new Map<string, [FiniteGroup, FiniteGroup]>();
const pairOf = (id: string) => {
  const p = PAIRS.find((x) => x.id === id)!;
  if (!made.has(id)) made.set(id, [p.a[1](), p.b[1]()]);
  return made.get(id)!;
};

/** Two tables that look different. Either one can be rearranged into the other, or some question has two answers. */
export function IsomorphismDetector() {
  const [id, setId] = useState(PAIRS[0].id);
  const pair = PAIRS.find((p) => p.id === id)!;
  const [A, B] = pairOf(id);
  const [matched, setMatched] = useState(false);
  const [which, setWhich] = useState(0);
  const first = useMemo(() => isomorphism(A, B), [A, B]);
  const autos = useMemo(() => (first ? automorphisms(A) : []), [A, first]);
  // Do an automorphism of A first, and then the match that was found.
  const map = useMemo(() => first && Int32Array.from({ length: A.n }, (_, a) => first[(autos[which % autos.length] ?? [])[a] ?? a]), [first, autos, which, A]);
  const back = useMemo(() => {
    const out = new Int32Array(B.n);
    map?.forEach((b, a) => (out[b] = a));
    return out;
  }, [map, B]);
  const listed = useMemo(() => Array.from({ length: A.n }, (_, i) => i), [A]);
  // The first table is listed so that its subgroups show as blocks.
  const own = useMemo(() => nested(A), [A]);
  const rank = useMemo(() => {
    const out = new Int32Array(A.n);
    own.forEach((x, i) => (out[x] = i));
    return out;
  }, [A, own]);
  const order = useMemo(() => (matched && map ? own.map((a) => map[a]) : listed), [matched, map, own, listed]);
  const tint = (i: number) => (i === 0 ? INK.home : A.n <= 12 ? shade(i - 1, A.n - 1) : rainbow(i / A.n));
  const colour = (x: number) => tint(rank[x]);
  const differ = useMemo(() => (first ? [] : QUESTIONS.filter((q) => q.answer(A) !== q.answer(B))), [A, B, first]);
  const short = (s: string) => (s.length > 24 ? 'numbers' : s);
  const texts = A.n <= 12;
  const probe = A.gens;

  return (
    <DemoFrame>
      <Panels>
        <TableView n={A.n} order={own} names={A.names} height={380} label={`The multiplication table of ${pair.a[0]}, ${A.n} elements.`} cell={(a, b) => ({ colour: colour(times(A, a, b)), text: texts ? A.names[times(A, a, b)] : undefined })} />
        <TableView n={B.n} order={order} names={B.names} height={380} label={`The multiplication table of ${pair.b[0]}, ${matched ? 'rearranged to match the first' : 'as it is usually listed'}.`} cell={(a, b) => {
          const c = times(B, a, b);
          return { colour: map && matched ? colour(back[c]) : tint(c), text: texts ? B.names[c] : undefined };
        }} />
      </Panels>
      <DemoControls>
        <OptionGroup aria-label="Pair of groups" options={PAIRS.map((p) => ({ value: p.id, label: <MathText>{p.id}</MathText> }))} value={id} onValueChange={(v) => {
          setId(v);
          setMatched(false);
          setWhich(0);
        }} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={matched} onPressedChange={setMatched} disabled={!first}>Rearrange the second to match</ToggleButton>
          <ActionButton onClick={() => {
            setMatched(true);
            setWhich((w) => (w + 1) % autos.length);
          }} disabled={autos.length < 2}>Another way to match</ActionButton>
        </div>
        <DemoCallout>
          {first && map ? (
            matched ? (
              <>
                Square for square, the two pictures are the same. One matching sends {probe.map((g, i) => <span key={g}>{i > 0 && (i === probe.length - 1 ? ' and ' : ', ')}<strong><MathText>{A.names[g]}</MathText></strong> to <strong><MathText>{B.names[map[g]]}</MathText></strong></span>)}. There {autos.length === 1 ? 'is only one' : <>are {count(autos.length)}</>} that work{autos.length === 1 ? 's' : ''}.
              </>
            ) : (
              <>These two have different elements and different tables, and yet they are the same group. Rearrange the second to see it.</>
            )
          ) : (
            <>
              No matching exists. {differ.slice(0, 2).map((q) => <span key={q.id} className="block">{q.ask} <strong><MathText>{short(pair.a[0])}</MathText></strong>: {q.answer(A)}. <strong><MathText>{pair.b[0]}</MathText></strong>: {q.answer(B)}.</span>)}
              <span className="block">A matching would have to carry one answer to the other.</span>
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
