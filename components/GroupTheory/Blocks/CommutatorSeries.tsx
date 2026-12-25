'use client';

import React, { useMemo, useState } from 'react';
import { alternating, describe, dihedral, group, specialLinear } from '@/lib/group-theory/catalogue';
import { asGroup, comm, derivedSeries, quotient, times, type FiniteGroup } from '@/lib/group-theory/finite';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, SERIES, listed } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { TableView } from '../shared/TableView';

const CHOICES: { name: string; make: () => FiniteGroup }[] = [
  { name: 'Z_12', make: () => group('Z_12') },
  { name: 'S_3', make: () => group('S_3') },
  { name: 'D_8', make: () => dihedral(8) },
  { name: 'A_4', make: () => alternating(4) },
  { name: 'S_4', make: () => group('S_4') },
  { name: 'SL(2, 3)', make: () => specialLinear(3) },
  { name: 'A_5', make: () => group('A_5') },
  { name: 'S_5', make: () => group('S_5') },
];
const made = new Map<string, FiniteGroup>();
const groupOf = (name: string) => {
  let G = made.get(name);
  if (!G) made.set(name, (G = CHOICES.find((c) => c.name === name)!.make()));
  return G;
};
/** How deep an element lies in the series: colour 0 is out at the edge, and the last is the identity. */
const DEPTH = ['#64748b', SERIES[1], SERIES[0], SERIES[2], SERIES[3]];

/** Keep taking commutators. Some groups shrink away to nothing, and some never do. */
export function CommutatorSeries() {
  const [name, setName] = useState('S_4');
  const [at, setAt] = useState(0);
  const G = groupOf(name);
  const series = useMemo(() => derivedSeries(G), [G]);
  const solvable = series.at(-1)!.length === 1;
  const last = series.length - 1;

  const stage = Math.min(at, last);
  const H = series[stage];
  const depth = useMemo(() => {
    const d = new Int32Array(G.n);
    series.forEach((K, i) => K.forEach((x) => (d[x] = i)));
    return d;
  }, [G, series]);
  // Deepest elements first, so that the smaller subgroups sit in the corner.
  const order = useMemo(() => {
    const inside = [...H].sort((a, b) => depth[b] - depth[a] || a - b);
    const place = new Map(H.map((x, i) => [x, i]));
    return inside.map((x) => place.get(x)!);
  }, [H, depth]);
  const colour = (x: number) => (x === 0 ? INK.home : DEPTH[Math.min(depth[x], DEPTH.length - 1)]);
  const links = useMemo(() => arrowsOf(G, G.gens), [G]);
  const next = series[stage + 1] ?? (solvable ? null : H);
  const names = useMemo(() => series.map((K) => describe(asGroup(G, K).group)), [G, series]);
  const layers = useMemo(() => series.slice(0, -1).map((K, i) => {
    const { group: A, members } = asGroup(G, K);
    const where = new Map(members.map((m, k) => [m, k]));
    return describe(quotient(A, series[i + 1].map((x) => where.get(x)!).sort((a, b) => a - b)).Q);
  }), [G, series]);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <TableView
          key={`${name}/${stage}`}
          n={H.length}
          order={order}
          height={400}
          cell={(a, b) => ({ colour: colour(comm(G, H[a], H[b])) })}
          label={`The commutators of ${H.length} elements, two at a time. The results fill a subgroup of ${next ? next.length : 1}.`}
        />
        <GraphView
          id={name}
          n={G.n}
          links={links}
          twoWay={G.gens.map((g) => times(G, g, g) === 0)}
          height={400}
          label={`The diagram of ${name}, with the ${H.length} elements of this stage large.`}
          colour={colour}
          size={(i) => (depth[i] >= stage ? 1.25 : 0.5)}
          look={([a, b]) => ({ opacity: depth[a] >= stage && depth[b] >= stage ? 0.7 : 0.14 })}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Group" options={CHOICES.map((c) => ({ value: c.name, label: <MathText>{c.name}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setAt(0);
        }} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={stage >= last} onClick={() => setAt(stage + 1)}>Keep only the commutators</ActionButton>
          <ActionButton disabled={stage === 0} onClick={() => setAt(0)}>Start again</ActionButton>
        </div>
        <ol className="flex flex-wrap items-center gap-2 text-sm">
          {series.map((K, i) => (
            <li key={i} aria-current={i === stage} className={`rounded-md border px-2.5 py-1 ${i === stage ? 'border-teal-500 bg-teal-500/20 font-semibold' : i < stage ? 'border-border' : 'border-dashed border-border text-muted-foreground'}`}>
              <span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: K.length === 1 ? INK.home : DEPTH[Math.min(i, DEPTH.length - 1)] }} />
              <MathText>{K.length === 1 ? 'e' : names[i]}</MathText>
            </li>
          ))}
        </ol>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={H.length} label="elements at this stage" />
          <DemoStat value={next ? next.length : 1} label="in the subgroup its commutators make" />
          <DemoStat value={solvable ? 'yes' : 'no'} label="solvable" />
        </div>
        <DemoCallout>
          <span className="block">
            {H.length === 1 ? 'Only the identity is left.' : next && next.length === H.length ? <>The commutators of these {H.length} elements make all {H.length} of them again. The group is stuck here, however long you go on.</> : next!.length === 1 ? <>Every commutator is <em>e</em>, so these {H.length} elements commute with one another.</> : <>The commutators of these {H.length} elements make a subgroup of {next!.length}. Divide by it, and what is left is abelian: <MathText>{layers[stage]}</MathText>.</>}
          </span>
          {solvable ? <>So this group is built in {layers.length === 1 ? 'one abelian layer' : 'abelian layers'}, <MathText>{listed(layers)}</MathText>, and is called <strong>solvable</strong>.</> : <>A group that never gets down to <em>e</em> is not solvable.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
