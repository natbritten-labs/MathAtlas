'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { NEURONS, SYNAPSES } from '@/lib/graph-theory/data/worm';
import { neighbours, unpackEdges, type Edge } from '@/lib/graph-theory/graph';
import { communities, modularity, shuffled } from '@/lib/graph-theory/networks';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { NetworkView, bytes, makeNet, type NetPen } from '../shared/NetworkView';
import { useLayout } from '../shared/useLayout';
import { BOLD, DemoCallout, INK, Key, Legend, percent, piece } from '../shared/kit';

const KINDS = { s: ['sensing', 1], i: ['in between', 2], m: ['moving muscles', 3] } as const;
type Kind = keyof typeof KINDS;

let brain: { names: string[]; kinds: Kind[]; edges: Edge[]; weights: number[] } | null = null;
export function worm() {
  if (brain) return brain;
  const { edges, values } = unpackEdges(SYNAPSES);
  const cells = NEURONS.split(' ').map((s) => s.split(':'));
  return (brain = { names: cells.map((c) => c[0]), kinds: cells.map((c) => c[1] as Kind), edges, weights: values.map((v) => v[0]) });
}
/** The twenty nerve cells of the pharynx, the pump with which the worm eats. */
export const isPharynx = (name: string) => /^(I[1-6][LR]?|M[1-5][LR]?|MC[LR]|MI|NSM[LR])$/.test(name);

export function GroupsInABrain() {
  const { names, kinds, edges, weights } = useMemo(worm, []);
  const [mixed, setMixed] = useState(false);
  const [seed, setSeed] = useState(1);
  const [show, setShow] = useState<'group' | 'kind'>('group');
  const [picked, setPicked] = useState(-1);
  const wiring = useMemo(() => (mixed ? shuffled(edges, makeRandom(7)) : edges), [mixed, edges]);
  const group = useMemo(() => communities(names.length, wiring, makeRandom(seed), weights), [names, wiring, weights, seed]);
  const q = useMemo(() => modularity(names.length, wiring, group, weights), [names, wiring, group, weights]);
  const adj = useMemo(() => neighbours({ n: names.length, edges: wiring }), [names, wiring]);
  const net = useMemo(() => {
    const out = makeNet(names.length, wiring);
    out.edgeColour = new Uint8Array(4 * wiring.length);
    return out;
  }, [names, wiring]);
  // The strongest connections pull in the picture, or everything would be drawn into one ball.
  const strong = useMemo(() => {
    const order = wiring.map((_, i) => i).sort((a, b) => weights[b] - weights[a]);
    const met = new Uint8Array(names.length);
    return order.filter((i, rank) => {
      const [a, b] = wiring[i];
      const keep = rank < 650 || !met[a] || !met[b];
      met[a] = met[b] = 1;
      return keep;
    }).map((i) => wiring[i]);
  }, [wiring, weights, names]);
  const layout = useLayout(net, strong, 3);
  const groups = Math.max(...group) + 1;
  useMemo(() => {
    const near = picked >= 0 ? new Set([picked, ...adj[picked]]) : null;
    for (let v = 0; v < net.n; v++) {
      const [r, g, b] = bytes(piece(show === 'group' ? group[v] : KINDS[kinds[v]][1]));
      net.colour.set([r, g, b, near && !near.has(v) ? 70 : 255], 4 * v);
      net.size[v] = v === picked ? 9 : 2.5 + 0.35 * Math.sqrt(adj[v].length * 2);
    }
    wiring.forEach(([a, b], i) => {
      const lit = picked === a || picked === b;
      const inside = group[a] === group[b];
      net.edgeColour.set(lit ? bytes('rgba(255, 255, 255, 0.55)') : show === 'group' && inside ? [...bytes(piece(group[a])).slice(0, 3), near ? 20 : 60] : bytes(`rgba(148, 163, 184, ${near ? 0.05 : 0.14})`), 4 * i);
    });
  }, [net, wiring, group, show, picked, adj, kinds]);
  const over = useMemo(() => ({ ctx, x, y, width, height, scale }: NetPen) => {
    ctx.font = BOLD;
    ctx.textBaseline = 'middle';
    const name = (v: number) => {
      const right = x(v) < width - 60;
      ctx.textAlign = right ? 'left' : 'right';
      const px = x(v) + (right ? 1 : -1) * (net.size[v] + 4);
      ctx.strokeStyle = 'rgba(10, 10, 26, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(names[v], px, y(v));
      ctx.fillStyle = INK.text;
      ctx.fillText(names[v], px, y(v));
    };
    if (picked >= 0) name(picked);
    // Names appear when there is room for them.
    if (scale > 34) for (let v = 0; v < net.n; v++) if (x(v) > 0 && x(v) < width && y(v) > 0 && y(v) < height && v !== picked) name(v);
  }, [names, net, picked]);
  const eating = names.flatMap((s, v) => (isPharynx(s) ? [v] : []));
  const alone = eating.every((v) => group[v] === group[eating[0]]) && group.filter((g) => g === group[eating[0]]).length === eating.length;
  const inside = wiring.reduce((s, [a, b], i) => s + (group[a] === group[b] ? weights[i] : 0), 0) / weights.reduce((a, b) => a + b, 0);
  return (
    <DemoFrame>
      <NetworkView net={net} version={`${mixed} ${seed} ${show} ${picked}`} moving onFrame={layout.tick} onGrab={layout.grab} onVertex={(v) => setPicked(v === picked ? -1 : v)} over={over} fitKey={String(mixed)} label={`The ${names.length} nerve cells of a worm and their connections.`} />
      <DemoControls>
        <Legend>
          {show === 'kind'
            ? (Object.keys(KINDS) as Kind[]).map((k) => <Key key={k} dot colour={piece(KINDS[k][1])}>{KINDS[k][0]}</Key>)
            : Array.from({ length: groups }, (_, g) => <Key key={g} dot colour={piece(g)}>{group.filter((x) => x === g).length} cells</Key>)}
        </Legend>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Colours" value={show} onValueChange={setShow} options={[{ value: 'group', label: 'Groups by wiring' }, { value: 'kind', label: 'What the cells do' }]} />
          <OptionGroup aria-label="Wiring" value={mixed ? 'mixed' : 'real'} onValueChange={(v) => (setMixed(v === 'mixed'), setPicked(-1))} options={[{ value: 'real', label: 'The real wiring' }, { value: 'mixed', label: 'Shuffled' }]} />
          <ActionButton onClick={() => setSeed(seed + 1)}>Group again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={groups} label="groups found" />
          <DemoStat value={percent(inside, 0)} label="of all wiring stays within a group" />
          <DemoStat value={q.toFixed(2)} label="modularity of this grouping" />
        </div>
        <DemoCallout>
          {picked >= 0
            ? `${names[picked]} is wired to ${adj[picked].length} other cells${mixed ? ' in the shuffled network' : ''}, ${percent(adj[picked].filter((v) => group[v] === group[picked]).length / Math.max(1, adj[picked].length), 0)} of them in its own group. It is counted among the cells for ${KINDS[kinds[picked]][0] === 'in between' ? 'passing signals on' : KINDS[kinds[picked]][0]}.`
            : mixed
              ? 'Each cell has kept its number of partners, but the partners were drawn at random. The method still finds groups, as it always does, and they hold together less well. That is the comparison that counts.'
              : alone
                ? `One of the groups consists of exactly the ${eating.length} nerve cells of the pharynx, the pump the worm eats with. Nobody told the method: it saw nothing but the wiring.`
                : 'The method saw nothing but the wiring. It starts from a random order, so the groups differ a little from run to run.'}
        </DemoCallout>
        <DemoNote>
          Data: S. J. Cook and others, <a className="text-module hover:underline" href="https://doi.org/10.1038/s41586-019-1352-7">Nature 571 (2019)</a>, the adult hermaphrodite, as listed by the OpenWorm project. Connections are weighted by the size of the synapses, and their direction is left out. A few cells do more than one kind of work.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
