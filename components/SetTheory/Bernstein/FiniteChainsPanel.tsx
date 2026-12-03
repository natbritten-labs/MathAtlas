'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { finiteChains, type ChainNode, type FiniteChain } from '@/lib/set-theory/bernstein';
import { classify, type PartialFunction } from '@/lib/set-theory/functions';
import { ArrowDiagram, defaultNames } from '../shared/ArrowDiagram';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Stepper } from '../Equivalence/Stepper';
import { KIND_COLOUR, KIND_LABEL, KIND_RULE } from './chainStyle';

/**
 * Demo 1, finite tab. The reader draws f : A → B and g : B → A on one diagram A → B → A (the third
 * column is A again). The chains are listed, each in its own colour, with the pairs h makes boxed;
 * a second, read-only diagram draws h itself. Arrows may be left undrawn: then chains can start in
 * A or in B, and h still pairs them (f on chains from A, g⁻¹ on chains from B). Once both maps are
 * complete injections every chain closes into a loop and h = f.
 */

interface Preset {
  id: string;
  label: string;
  n: number;
  m: number;
  f: PartialFunction;
  g: PartialFunction;
}

const PRESETS: Preset[] = [
  // A loop {1, a}; a chain 2 → b → 3 → c from A; a chain d → 4 → e → 5 from B. h pairs everything.
  { id: 'mixed', label: 'Chains of every kind', n: 5, m: 5, f: [0, 1, 2, 4, null], g: [0, 2, null, 3, 4] },
  // Both maps complete: two loops.
  { id: 'loops', label: 'Both maps complete', n: 5, m: 5, f: [1, 0, 3, 4, 2], g: [0, 2, 1, 4, 3] },
  // Odd chains: someone is left over.
  { id: 'odd', label: 'A chain left unpaired', n: 4, m: 4, f: [0, 1, null, null], g: [1, null, 3, null] },
  { id: 'empty', label: 'No arrows', n: 4, m: 4, f: [null, null, null, null], g: [null, null, null, null] },
];

const fit = (map: PartialFunction, size: number, range: number): (number | null)[] =>
  Array.from({ length: size }, (_, i) => {
    const t = map[i];
    return t === null || t === undefined || t >= range ? null : t;
  });

export function FiniteChainsPanel() {
  const [n, setN] = useState(PRESETS[0].n);
  const [m, setM] = useState(PRESETS[0].m);
  const [f, setF] = useState<PartialFunction>(PRESETS[0].f);
  const [g, setG] = useState<PartialFunction>(PRESETS[0].g);

  const aNames = useMemo(() => defaultNames(0, n), [n]);
  const bNames = useMemo(() => defaultNames(1, m), [m]);
  const result = useMemo(() => finiteChains(f, g, n, m), [f, g, n, m]);
  const fInfo = useMemo(() => classify(f, m), [f, m]);
  const gInfo = useMemo(() => classify(g, n), [g, n]);

  const resize = (nextN: number, nextM: number) => {
    setN(nextN);
    setM(nextM);
    setF((old) => fit(old, nextN, nextM));
    setG((old) => fit(old, nextM, nextN));
  };
  const load = (p: Preset) => {
    setN(p.n);
    setM(p.m);
    setF(p.f);
    setG(p.g);
  };

  const fColours = useMemo(() => Array<string>(n).fill(INK.a), [n]);
  const gColours = useMemo(() => Array<string>(m).fill(INK.b), [m]);
  const then = useMemo(
    () => ({ size: n, label: 'A', names: aNames, map: { value: g, onChange: setG, highlight: 'auto' as const, arrowColours: gColours, label: 'g' } }),
    [n, aNames, g, gColours],
  );
  const hColours = useMemo(() => (result ? result.chainOfA.map((c) => SERIES[c % SERIES.length]) : []), [result]);

  const nameOf = (x: ChainNode<number>) => (x.side === 'A' ? aNames[x.value] : bNames[x.value]);
  const paired = result ? result.h.filter((v) => v !== null).length : 0;
  const complete = fInfo.total && gInfo.total;

  let verdict: React.ReactNode;
  if (!result) {
    const bad = fInfo.collision ? { name: 'f', c: fInfo.collision, names: aNames, to: bNames[f[fInfo.collision[0]]!] } : null;
    const badG = !bad && gInfo.collision ? { name: 'g', c: gInfo.collision, names: bNames, to: aNames[g[gInfo.collision[0]]!] } : null;
    const w = bad ?? badG!;
    verdict = (
      <DemoCallout tone="rose">
        {w.name} sends {w.names[w.c[0]]} and {w.names[w.c[1]]} both to {w.to}, so {w.name} is not an injection. Chains only make sense when no two arrows of the same map
        meet; move one of the glowing arrows.
      </DemoCallout>
    );
  } else if (complete) {
    verdict = (
      <DemoCallout tone="emerald">
        Both maps are complete injections, so A and B have the same size ({n}) and every chain closes into a loop. On a loop h = f, and h is a bijection. For finite sets
        this is all that can happen; the infinite tab is where chains with a start appear for good.
      </DemoCallout>
    );
  } else if (result.unmatchedA.length === 0 && result.unmatchedB.length === 0) {
    verdict = (
      <DemoCallout tone="emerald">
        h pairs all {n} elements of A with all {m} elements of B, a bijection, although {fInfo.total ? 'g' : gInfo.total ? 'f' : 'neither f nor g'} is incomplete. Chains from A
        use f; chains from B use g⁻¹, because f misses their first element.
      </DemoCallout>
    );
  } else {
    const left = [...result.unmatchedA.map((i) => `${aNames[i]} in A`), ...result.unmatchedB.map((i) => `${bNames[i]} in B`)];
    verdict = (
      <DemoCallout>
        h pairs {paired} of A with {paired} of B. Left over: {left.join(', ')}, each the last element of a chain with an odd number of elements. Draw more arrows: with complete
        injections both ways no chain can end, so nothing is left over.
      </DemoCallout>
    );
  }

  return (
    <>
      <div className="grid gap-2 p-3 md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <div>
          <p className="px-1 text-xs text-slate-400">Draw f (A → B) and g (B → A). The last column is A again.</p>
          <ArrowDiagram
            n={n}
            m={m}
            value={f}
            onChange={setF}
            highlight="auto"
            arrowColours={fColours}
            domainNames={aNames}
            codomainNames={bNames}
            columnSets={[0, 1, 0]}
            then={then}
            ariaLabel="Draw the injection f from A to B and the injection g from B back to A"
          />
        </div>
        <div>
          <p className="px-1 text-xs text-slate-400">The bijection h, coloured by chain.</p>
          {result ? (
            <ArrowDiagram
              n={n}
              m={m}
              value={result.h}
              readOnly
              functionLabel="h"
              arrowColours={hColours}
              highlight={{ missed: result.unmatchedB }}
              domainNames={aNames}
              codomainNames={bNames}
              ariaLabel="The pairing h built from the chains"
            />
          ) : (
            <p className="p-6 text-sm text-slate-400">— (no chains until f and g are injections)</p>
          )}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span className="inline-flex items-center gap-2">
            |A| <Stepper label="Size of A" value={n} min={1} max={6} onChange={(v) => resize(v, m)} colour={INK.a} format={String} />
          </span>
          <span className="inline-flex items-center gap-2">
            |B| <Stepper label="Size of B" value={m} min={1} max={6} onChange={(v) => resize(n, v)} colour={INK.b} format={String} />
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.id} size="sm" onClick={() => load(p)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        {verdict}
        {result && result.chains.length > 0 && (
          <div className="space-y-1.5" aria-label="The chains">
            {result.chains.map((chain, k) => (
              <ChainRow key={k} chain={chain} colour={SERIES[k % SERIES.length]} nameOf={nameOf} />
            ))}
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={result ? result.chains.length : '—'} label="chains" />
          <DemoStat value={result ? `${paired} pairs` : '—'} label="made by h" />
          <DemoStat value={result ? result.chains.filter((c) => c.kind === 'cycle').length : '—'} label="loops" />
        </div>
        <Legend>
          <Key colour={INK.a}>f, from A to B</Key>
          <Key colour={INK.b}>g, from B to A</Key>
          <Key colour={INK.bad}>two arrows of one map meeting</Key>
          <Key colour={INK.missed} dashed>
            reached by nothing
          </Key>
        </Legend>
        <DemoNote>
          Tap an element and then its target (or drag) to draw an arrow; tap the picked element again to remove its arrow. Each chain gets its own colour in the list
          and in h. In the list, boxed elements are the pairs h makes: a with f(a) on loops and chains from A, g(b) with b on chains from B.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function ChainRow({ chain, colour, nameOf }: { chain: FiniteChain; colour: string; nameOf: (x: ChainNode<number>) => string }) {
  const { nodes, kind } = chain;
  // Group the nodes into the pairs h makes: consecutive (first, second) from the start.
  const groups: ChainNode<number>[][] = [];
  for (let k = 0; k < nodes.length; k += 2) groups.push(nodes.slice(k, k + 2));
  const chip = (x: ChainNode<number>) => (
    <span
      className="inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-1.5 font-mono text-xs"
      style={{ borderColor: x.side === 'A' ? INK.a : INK.b, color: x.side === 'A' ? INK.a : INK.b }}
    >
      {nameOf(x)}
    </span>
  );
  const arrowAfter = (x: ChainNode<number>) => <span className="px-0.5 text-[10px] text-muted-foreground">{x.side === 'A' ? 'f→' : 'g→'}</span>;
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-md border-l-4 bg-slate-900/60 px-2 py-1.5" style={{ borderLeftColor: colour }}>
      <span className="mr-1 text-xs font-medium" style={{ color: KIND_COLOUR[kind] }}>
        {KIND_LABEL[kind]} ({KIND_RULE[kind]}):
      </span>
      {groups.map((group, gi) => (
        <React.Fragment key={gi}>
          <span
            className="inline-flex items-center gap-0.5 rounded-md px-1 py-0.5"
            style={group.length === 2 ? { boxShadow: `inset 0 0 0 1.5px ${colour}` } : { boxShadow: `inset 0 0 0 1.5px ${INK.bad}`, borderStyle: 'dashed' }}
            title={group.length === 2 ? 'paired by h' : 'left unpaired'}
          >
            {chip(group[0])}
            {group[1] && (
              <>
                {arrowAfter(group[0])}
                {chip(group[1])}
              </>
            )}
          </span>
          {(gi < groups.length - 1 || kind === 'cycle') && arrowAfter(group[group.length - 1])}
        </React.Fragment>
      ))}
      {kind === 'cycle' && chip(nodes[0])}
    </div>
  );
}
