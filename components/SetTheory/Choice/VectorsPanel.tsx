'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { freshSeed, seededRng, shuffle } from '@/lib/crypto/random';
import { gf2Combination, gf2Rank, gf2Span, independentRule } from '@/lib/set-theory/choice';
import { INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useExtension } from './useExtension';

/**
 * Demo 2, first tab: a list of vectors in GF(2)⁴ (four bits, added without carrying: 1 + 1 = 0). Going
 * through the list, each vector joins if it is not a sum of those already chosen; when nothing more can
 * join, the chosen vectors are a maximal independent set, a basis of everything the list spans. Vectors
 * that can no longer join are greyed, with the sum that rules them out.
 */

const DIM = 4;
const parse = (s: string) => parseInt(s, 2);
const bits = (v: number) => Array.from({ length: DIM }, (_, i) => (v >> (DIM - 1 - i)) & 1);

const LISTS = {
  all: ['1100', '0110', '1010', '0011', '1111', '1001', '0101', '0001'].map(parse),
  plane: ['1010', '0101', '1111', '0000', '1010', '0101'].map(parse),
  units: ['1000', '0100', '0010', '0001', '1111', '0111'].map(parse),
};
type ListName = keyof typeof LISTS;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export function VectorsPanel() {
  const [list, setList] = useState<ListName>('all');
  const [vectors, setVectors] = useState<number[]>(LISTS.all);
  const [editing, setEditing] = useState(false);
  const n = vectors.length;
  const rule = useMemo(() => independentRule(vectors), [vectors]);
  const ext = useExtension(n, rule, range(n));

  const rank = useMemo(() => gf2Rank(vectors), [vectors]);
  const spanSize = gf2Span(ext.chosen.map((c) => vectors[c])).size;
  const why = (i: number): string => {
    const combo = gf2Combination(
      vectors[i],
      ext.chosen.map((c) => vectors[c]),
    );
    if (!combo) return '';
    if (combo.length === 0) return 'the zero vector';
    return `= ${combo.map((k) => `v_${ext.chosen[k] + 1}`).join(' + ')}`;
  };

  const load = (name: ListName) => {
    setList(name);
    setVectors(LISTS[name]);
    ext.load(range(LISTS[name].length));
  };
  const flip = (i: number, bit: number) => {
    setVectors(vectors.map((v, j) => (j === i ? v ^ (1 << (DIM - 1 - bit)) : v)));
    ext.load(ext.order);
  };

  const callout = (() => {
    if (ext.shown === 0) return 'Nothing chosen yet. Press Play or Step: the vectors are tried in order, and each joins if it is not a sum of those already chosen.';
    if (!ext.done)
      return `${ext.shown} independent so far. Greyed vectors are sums of the chosen ones, so adding them would break independence; the rest can still join.`;
    return `Maximal: every vector left over is a sum of the chosen ${ext.shown}, so nothing more can join. ${
      rank === DIM ? `These ${rank} vectors are a basis of GF(2)⁴: every one of the 16 vectors is a sum of some of them.` : `They span ${spanSize} vectors, everything the list spans, but not all 16 of GF(2)⁴.`
    } Shuffle, or tap vectors in your own order: the basis changes, but its size is always ${rank}.`;
  })();

  return (
    <>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a list of vectors"
          options={[
            { value: 'all', label: 'Eight vectors' },
            { value: 'plane', label: 'A plane, with repeats and 0' },
            { value: 'units', label: 'Unit vectors first' },
          ]}
          value={list}
          onValueChange={load}
        />
      </div>
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4" style={{ background: INK.background }}>
        {vectors.map((v, i) => {
          const pos = ext.chosen.indexOf(i);
          const chosen = pos >= 0;
          const blocked = ext.blocked.includes(i);
          const latest = ext.latest === i;
          const card = (
            <>
              <div className="flex items-baseline justify-between text-xs">
                <span style={{ color: chosen ? INK.good : INK.muted }}>
                  <MathText>{`v_${i + 1}`}</MathText>
                </span>
                {chosen && (
                  <span className="font-bold" style={{ color: INK.good }}>
                    step {pos + 1}
                  </span>
                )}
              </div>
              <div className="my-1 flex justify-center gap-1">
                {bits(v).map((b, k) =>
                  editing ? (
                    <button
                      key={k}
                      type="button"
                      onClick={() => flip(i, k)}
                      aria-label={`Vector ${i + 1}, coordinate ${k + 1} is ${b}. Press to change it.`}
                      className="h-7 w-6 rounded border font-mono text-sm"
                      style={{ borderColor: INK.handle, color: INK.text, background: b ? INK.accentSoft : 'transparent' }}
                    >
                      {b}
                    </button>
                  ) : (
                    <span
                      key={k}
                      className="flex h-7 w-6 items-center justify-center rounded font-mono text-sm"
                      style={{ background: b ? (chosen ? INK.goodSoft : 'rgba(148, 163, 184, 0.18)') : 'rgba(15, 23, 42, 0.6)', color: INK.text }}
                    >
                      {b}
                    </span>
                  ),
                )}
              </div>
              <div className="h-4 truncate text-center text-[10px]" style={{ color: blocked ? INK.bad : INK.dim }}>
                {blocked ? <MathText>{why(i)}</MathText> : chosen ? '' : 'can still join'}
              </div>
            </>
          );
          const style = {
            borderColor: chosen ? INK.good : blocked ? 'rgba(148, 163, 184, 0.2)' : INK.a,
            background: latest ? INK.goodSoft : 'transparent',
            opacity: blocked ? 0.5 : 1,
          };
          return editing ? (
            <div key={i} className="rounded-lg border-2 p-1.5" style={style}>
              {card}
            </div>
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => ext.addByHand(i)}
              disabled={chosen || blocked}
              aria-label={`Vector ${i + 1}, ${bits(v).join(' ')}: ${chosen ? `chosen at step ${pos + 1}` : blocked ? 'a sum of chosen vectors, cannot join' : 'can still join; press to add it next'}`}
              className="rounded-lg border-2 p-1.5 text-left disabled:cursor-default"
              style={style}
            >
              {card}
            </button>
          );
        })}
      </div>
      <DemoControls>
        <SimButtons running={ext.running} onToggle={ext.toggle} onStep={ext.stepOnce} onReset={ext.reset}>
          <ActionButton onClick={() => ext.load(shuffle(seededRng(freshSeed()), range(n)))}>Shuffle the order</ActionButton>
          <ToggleButton pressed={editing} onPressedChange={setEditing}>
            Edit the vectors
          </ToggleButton>
        </SimButtons>
        <DemoCallout tone={ext.done ? 'emerald' : undefined}>{callout}</DemoCallout>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ext.shown} label="vectors chosen" />
          <DemoStat value={rank} label="size of every maximal independent set (the rank)" />
          <DemoStat value={`${spanSize} of 16`} label="vectors that are sums of the chosen ones" />
        </div>
        <Legend>
          <Key colour={INK.good}>chosen: independent so far</Key>
          <Key colour={INK.a}>can still join</Key>
          <Key colour={INK.bad}>a sum of chosen vectors: can no longer join</Key>
        </Legend>
        <DemoNote>
          Arithmetic is modulo 2, coordinate by coordinate, so 1100 + 0110 = 1010. Tap a vector that can still join to add it next; switch on editing to change bits.
        </DemoNote>
      </DemoControls>
    </>
  );
}
