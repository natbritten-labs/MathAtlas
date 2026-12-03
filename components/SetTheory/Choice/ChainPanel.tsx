'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, seededRng, shuffle } from '@/lib/crypto/random';
import { chainRule } from '@/lib/set-theory/choice';
import { divisibilityPoset, divisorPoset, hasseLayout, longestChain, subsetPoset, type NamedPoset } from '@/lib/set-theory/posets';
import { INK } from '../shared/canvas';
import { PosetPicture, hassePoints, pictureHeight, type NodeLook } from '../Orders/PosetPicture';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useExtension } from './useExtension';

/**
 * Demo 2, third tab: a maximal chain in a poset. Elements are tried in order and each joins if it is
 * comparable with every element already chosen. When nothing more fits the chain is maximal, which need
 * not mean longest. Elements are buttons in the Hasse diagram: tap one that still fits to add it next.
 */

const POSETS: Record<'twelve' | 'sixty' | 'subsets', { poset: NamedPoset; order: number[] }> = (() => {
  const twelve = divisibilityPoset(Array.from({ length: 12 }, (_, i) => i + 1));
  const sixty = divisorPoset(60);
  const subsets = subsetPoset(3);
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  // Start the first example at 7, which divides nothing else up to 12: a short maximal chain.
  return {
    twelve: { poset: twelve, order: [6, ...range(12).filter((i) => i !== 6)] },
    sixty: { poset: sixty, order: range(sixty.names.length) },
    subsets: { poset: subsets, order: range(subsets.names.length).reverse() },
  };
})();
type PosetName = keyof typeof POSETS;

export function ChainPanel() {
  const [name, setName] = useState<PosetName>('twelve');
  const { poset, order } = POSETS[name];
  const n = poset.names.length;
  const rule = useMemo(() => chainRule(poset.leq), [poset]);
  const layout = useMemo(() => hasseLayout(poset.leq)!, [poset]);
  const points = useMemo(() => hassePoints(layout), [layout]);
  const longest = useMemo(() => longestChain(poset.leq).length, [poset]);
  const ext = useExtension(n, rule, order);

  const inChain = new Set(ext.chosen);
  const look = (i: number): NodeLook => {
    const pos = ext.chosen.indexOf(i);
    if (pos >= 0) return { fill: INK.goodSoft, stroke: INK.good, ring: ext.latest === i ? INK.good : undefined, badge: String(pos + 1), badgeColour: INK.good };
    if (ext.blocked.includes(i)) return { fill: INK.background, stroke: INK.dim, opacity: 0.35 };
    return { fill: INK.aSoft, stroke: INK.a, glow: 'rgba(56, 189, 248, 0.12)' };
  };
  const edges = layout.edges.map(([a, b]) => ({
    a,
    b,
    colour: inChain.has(a) && inChain.has(b) ? INK.good : INK.order,
    width: inChain.has(a) && inChain.has(b) ? 3 : 1.5,
    opacity: inChain.has(a) && inChain.has(b) ? 1 : 0.45,
  }));

  const callout = (() => {
    if (ext.shown === 0) return 'No elements yet. Press Play or Step: each element joins if it is comparable with every element already chosen.';
    if (!ext.done) return `${ext.shown} in the chain so far. Greyed elements are incomparable with something chosen and can no longer join.`;
    return ext.shown < longest
      ? `Maximal, but not longest: nothing can join these ${ext.shown}, yet a chain of ${longest} exists. Shuffle or tap to grow a different one.`
      : `A maximal chain of ${ext.shown}, as long as any chain here. ${name === 'twelve' ? 'Shuffle to find a shorter maximal chain.' : 'In this poset every maximal chain has the same length.'}`;
  })();

  return (
    <>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a poset"
          options={[
            { value: 'twelve', label: '1 to 12, by divisibility' },
            { value: 'sixty', label: 'Divisors of 60' },
            { value: 'subsets', label: 'Subsets of {a, b, c}' },
          ]}
          value={name}
          onValueChange={(v) => {
            setName(v);
            ext.load(POSETS[v].order);
          }}
        />
      </div>
      <div className="p-2" style={{ background: INK.background }}>
        <PosetPicture
          names={poset.names}
          x={points.x}
          y={points.y}
          edges={edges}
          look={look}
          onTap={(i) => ext.addByHand(i)}
          nodeLabel={(i) =>
            `${poset.names[i]}: ${inChain.has(i) ? 'in the chain' : ext.blocked.includes(i) ? 'incomparable with a chosen element' : 'can still join; press to add it next'}`
          }
          ariaLabel="Hasse diagram; each element is a button"
          height={pictureHeight(layout.rows.length)}
        />
      </div>
      <DemoControls>
        <SimButtons running={ext.running} onToggle={ext.toggle} onStep={ext.stepOnce} onReset={ext.reset}>
          <ActionButton onClick={() => ext.load(shuffle(seededRng(freshSeed()), Array.from({ length: n }, (_, i) => i)))}>Shuffle the order</ActionButton>
        </SimButtons>
        <DemoCallout tone={ext.done ? (ext.shown < longest ? 'amber' : 'emerald') : undefined}>{callout}</DemoCallout>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ext.shown} label="elements in the chain" />
          <DemoStat value={ext.done ? 'yes' : 'not yet'} label="maximal (nothing can be added)" tone={ext.done ? 'emerald' : undefined} />
          <DemoStat value={longest} label="elements in a longest chain" />
        </div>
        <Legend>
          <Key colour={INK.good}>the chain (numbers give the order of joining)</Key>
          <Key colour={INK.a}>can still join</Key>
          <Key colour={INK.order}>the order: lower divides, or is contained in, higher</Key>
        </Legend>
        <DemoNote>A chain is a set of elements any two of which are comparable. Tap an element that can still join to add it next.</DemoNote>
      </DemoControls>
    </>
  );
}
