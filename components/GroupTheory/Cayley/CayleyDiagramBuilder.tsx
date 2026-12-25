'use client';

import React, { useMemo, useState } from 'react';
import { describe, group } from '@/lib/group-theory/catalogue';
import { asGroup, elementOrder, generate, times, words } from '@/lib/group-theory/finite';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LETTERS, OptionGroup, blend, count, several, shade } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';

const GROUPS = ['S_3', 'D_4', 'Q_8', 'Z_12', 'D_6', 'A_4', 'S_4', 'A_5', 'Z_2 × Z_2 × Z_2'];
const MOST = 4;

/** Choose elements of a group as generators and see the diagram they draw. */
export function CayleyDiagramBuilder() {
  const [name, setName] = useState('S_4');
  const G = group(name);
  const [gens, setGens] = useState<readonly number[]>(() => group('S_4').gens);
  const reached = useMemo(() => words(G, gens), [G, gens]);
  const H = useMemo(() => generate(G, gens), [G, gens]);
  const pieces = G.n / H.length;
  const links = useMemo(() => arrowsOf(G, gens), [G, gens]);
  const far = Math.max(...reached.distance);
  const piece = useMemo(() => {
    const of = new Int32Array(G.n).fill(-1);
    let k = 0;
    for (let g = 0; g < G.n; g++) {
      if (of[g] >= 0) continue;
      for (const h of H) of[times(G, g, h)] = k;
      k++;
    }
    return of;
  }, [G, H]);
  const kind = useMemo(() => describe(asGroup(G, H).group), [G, H]);
  const toggle = (i: number) => {
    if (i === 0) return;
    setGens((s) => (s.includes(i) ? s.filter((g) => g !== i) : s.length < MOST ? [...s, i] : [...s.slice(1), i]));
  };
  const all = pieces === 1;

  return (
    <DemoFrame>
      <GraphView
        id={`${name}|${gens.join()}`}
        n={G.n}
        links={links}
        twoWay={gens.map((g) => times(G, g, g) === 0)}
        height={460}
        label={`The Cayley diagram of a group with ${G.n} elements and ${several(gens.length, 'generator')}. It is in ${several(pieces, 'piece')}.`}
        colour={(i) => (i === 0 ? INK.home : all ? blend(INK.chosen, INK.result, far ? reached.distance[i] / far : 0) : shade(piece[i], Math.max(pieces, 2)))}
        chosen={(i) => (gens.includes(i) ? LETTERS[gens.indexOf(i)] : null)}
        text={(i) => (G.n <= 24 ? G.names[i] : i === 0 || gens.includes(i) ? G.names[i] : null)}
        size={(i) => (i === 0 ? 1.25 : 1)}
        onTap={toggle}
      />
      <DemoControls>
        <OptionGroup aria-label="Group" options={GROUPS.map((g) => ({ value: g, label: <MathText>{g}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setGens(group(v).gens);
        }} />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Generators</span>
          {gens.length === 0 && <span>none yet</span>}
          {gens.map((g, i) => (
            <button key={g} type="button" onClick={() => toggle(g)} className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 hover:bg-muted" aria-label={`Remove the generator ${G.names[g]}`}>
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: LETTERS[i] }} />
              <MathText>{G.names[g]}</MathText>
              <span className="text-xs text-muted-foreground">order {elementOrder(G, g)}</span>
              <span aria-hidden>×</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            // The next element that is not one of the generators and reaches something new, or failing that any other.
            const fresh = Array.from({ length: G.n - 1 }, (_, i) => i + 1).filter((g) => !gens.includes(g));
            const pick = fresh.find((g) => !H.includes(g)) ?? fresh[(7 * gens.reduce((s, g) => s + g, 1)) % fresh.length];
            if (pick !== undefined) toggle(pick);
          }}>Add one for me</ActionButton>
          <ActionButton onClick={() => setGens(G.gens)}>The usual ones</ActionButton>
          <ActionButton onClick={() => setGens([])} disabled={!gens.length}>None</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(G.n)} label="elements" />
          <DemoStat value={count(pieces)} label={pieces === 1 ? 'piece' : 'pieces, all alike'} />
          <DemoStat value={all ? far : '–'} label="most steps ever needed" />
        </div>
        <DemoCallout>
          {gens.length === 0 ? (
            <>With no generators there are no arrows. Tap a dot to make it one.</>
          ) : all ? (
            <>Every element can be reached from the white identity, so these generate the whole group. The colour shows how many steps each one needs. Tap a dot to add it as a generator, or tap a generator to drop it.</>
          ) : (
            <>
              These moves reach only {H.length} of the {G.n} elements, which form a smaller group: <MathText>{kind}</MathText>. The rest of the diagram falls into {pieces - 1} more {pieces === 2 ? 'copy' : 'copies'} of the same picture. Tap a dot in another piece to join them up.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
