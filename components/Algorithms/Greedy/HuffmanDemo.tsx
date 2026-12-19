'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { ALICE_CHAPTER_ONE } from '@/lib/algorithms/core/alice';
import { huffman, symbolCounts, type HuffmanNode } from '@/lib/algorithms/core/greedy';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { TextField } from '../shared/TextField';
import { useStepper } from '../shared/useStepper';

/** How a character is shown: space, line break and quote marks get visible stand-ins. */
const show = (ch: string) => (ch === ' ' ? '␣' : ch === '\n' ? '↵' : ch);
const TREE_LIMIT = 20;
const nf = new Intl.NumberFormat('en-GB');

const leaves = (n: HuffmanNode): string[] => ('symbol' in n ? [n.symbol] : [...leaves(n.left), ...leaves(n.right)]);
function chipLabel(n: HuffmanNode): string {
  const ls = leaves(n);
  return ls.length <= 3 ? ls.map(show).join('') : `${ls.slice(0, 2).map(show).join('')}…+${ls.length - 2}`;
}

/**
 * Huffman coding of a real text: repeatedly merge the two rarest symbols (or groups of symbols)
 * into one. Stepping shows the pool of trees; the finished tree gives each symbol a code whose
 * length shrinks as its frequency grows. Totals are compared with fixed-length codes and entropy.
 */
export function HuffmanDemo() {
  const [source, setSource] = useState<'alice' | 'own'>('alice');
  const [own, setOwn] = useState('she sells sea shells on the sea shore');
  const text = source === 'alice' ? ALICE_CHAPTER_ONE : own;
  const counts = useMemo(() => symbolCounts(text), [text]);
  const result = useMemo(() => huffman(counts), [counts]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, result.merges.length, result, 4);
  const k = stepper.step;
  const done = stepper.finished || result.merges.length === 0;
  const chars = Array.from(text).length;
  const distinct = counts.length;
  const fixedBits = Math.max(1, Math.ceil(Math.log2(Math.max(2, distinct))));

  // The pool of trees after k merges, lightest first.
  const pool = useMemo(() => {
    let p: HuffmanNode[] = [];
    const seen = new Set<number>();
    const collect = (n: HuffmanNode) => {
      if ('symbol' in n && !seen.has(n.id)) {
        seen.add(n.id);
        p.push(n);
      }
    };
    for (const m of result.merges) {
      collect(m.a);
      collect(m.b);
    }
    if (result.root && 'symbol' in result.root) collect(result.root);
    for (const m of result.merges.slice(0, k)) p = [...p.filter((x) => x.id !== m.a.id && x.id !== m.b.id), m.merged];
    return p.sort((a, b) => a.weight - b.weight || a.id - b.id);
  }, [result, k]);
  const justMade = k > 0 ? result.merges[k - 1].merged.id : -1;
  const made = new Set(result.merges.slice(0, k).map((m) => m.merged.id));

  const perChar = chars ? result.bits / chars : 0;
  let callout: string;
  if (!chars) callout = 'Type some text to encode.';
  else if (distinct === 1) callout = 'With only one distinct character there is nothing to choose between: each gets a one-bit code.';
  else if (k === 0)
    callout = `${nf.format(chars)} characters, ${distinct} different ones. Every character starts as its own tree, weighted by its count. Huffman’s rule: merge the two lightest trees. Press Step.`;
  else if (!done) {
    const m = result.merges[k - 1];
    callout = `Merged ${chipLabel(m.a)} (${nf.format(m.a.weight)}) with ${chipLabel(m.b)} (${nf.format(m.b.weight)}), the two lightest, into one tree of weight ${nf.format(m.merged.weight)}. ${pool.length} trees left. Rare characters merge first, so they end up deepest, with the longest codes.`;
  } else
    callout = `Finished. The code uses ${nf.format(result.bits)} bits, ${perChar.toFixed(2)} per character, against ${fixedBits} for a fixed-length code with ${distinct} characters and 8 for one byte each. Shannon’s entropy for these frequencies is ${result.entropy.toFixed(2)} bits per character: no code for single characters can beat it, and Huffman’s comes within one bit of it, here within ${(perChar - result.entropy).toFixed(2)}.`;

  const codes = counts.map(([ch, n]) => ({ ch, n, code: result.codes.get(ch) ?? '' }));
  const showTree = distinct <= TREE_LIMIT && distinct > 1 && result.root !== null;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-2" style={{ background: INK.background }}>
        {showTree ? (
          <PixelSvg height={(w) => Math.max(200, Math.min(320, w * 0.5))} label={`Huffman tree for ${distinct} characters, ${k} of ${result.merges.length} merges done`}>
            {(w, h) => {
              const leafX = new Map<number, number>();
              let next = 0;
              const nodes: { n: HuffmanNode; x: number; y: number; depth: number }[] = [];
              const maxDepth = Math.max(...[...result.codes.values()].map((c) => c.length));
              const place = (n: HuffmanNode, depth: number): number => {
                let x: number;
                if ('symbol' in n) {
                  x = next++;
                  leafX.set(n.id, x);
                } else x = (place(n.left, depth + 1) + place(n.right, depth + 1)) / 2;
                nodes.push({ n, x, y: depth, depth });
                return x;
              };
              place(result.root!, 0);
              const X = (x: number) => 14 + (x / Math.max(1, next - 1)) * (w - 28);
              const Y = (d: number) => 14 + (d / Math.max(1, maxDepth)) * (h - 44);
              const pos = new Map(nodes.map((p) => [p.n.id, p]));
              const visible = (n: HuffmanNode) => 'symbol' in n || made.has(n.id);
              return (
                <g>
                  {nodes.map(({ n, x, y }) =>
                    'symbol' in n || !visible(n)
                      ? null
                      : [n.left, n.right].map((c, side) => (
                          <g key={`${n.id}-${side}`}>
                            <line x1={X(x)} y1={Y(y)} x2={X(pos.get(c.id)!.x)} y2={Y(pos.get(c.id)!.y)} stroke={n.id === justMade ? INK.current : INK.axis} strokeWidth={n.id === justMade ? 2 : 1} />
                            {done && (
                              <text x={(X(x) + X(pos.get(c.id)!.x)) / 2 + (side ? 5 : -5)} y={(Y(y) + Y(pos.get(c.id)!.y)) / 2} textAnchor="middle" fontSize={10} fill={INK.dim}>
                                {side}
                              </text>
                            )}
                          </g>
                        )),
                  )}
                  {nodes.map(({ n, x, y }) =>
                    visible(n) ? (
                      <g key={n.id}>
                        <circle cx={X(x)} cy={Y(y)} r={'symbol' in n ? 4 : 3} fill={n.id === justMade ? INK.current : 'symbol' in n ? INK.item : INK.done} />
                        {'symbol' in n && (
                          <text x={X(x)} y={Y(y) + 15} textAnchor="middle" fontSize={FONT.tick} fill={INK.text}>
                            {show(n.symbol)}
                          </text>
                        )}
                      </g>
                    ) : null,
                  )}
                </g>
              );
            }}
          </PixelSvg>
        ) : null}
        <div className="flex flex-wrap gap-1 text-xs" aria-label="Trees waiting to be merged, lightest first">
          {pool.slice(0, 28).map((n, i) => (
            <span
              key={n.id}
              className="rounded border px-1.5 py-0.5 font-mono"
              style={{ borderColor: n.id === justMade ? INK.current : i < 2 && !done ? INK.frontier : 'rgba(148,163,184,0.3)', color: INK.text }}
            >
              {chipLabel(n)} <span style={{ color: INK.dim }}>{nf.format(n.weight)}</span>
            </span>
          ))}
          {pool.length > 28 && <span style={{ color: INK.dim }}>…and {pool.length - 28} more</span>}
        </div>
        {done && chars > 0 && (
          <div className="max-h-40 overflow-y-auto rounded border p-2 text-xs" style={{ borderColor: 'rgba(148,163,184,0.25)' }}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono sm:grid-cols-3" style={{ color: INK.text }}>
              {codes.map(({ ch, n, code }) => (
                <div key={ch} className="flex justify-between gap-2">
                  <span>
                    {show(ch)} <span style={{ color: INK.dim }}>×{nf.format(n)}</span>
                  </span>
                  <span style={{ color: INK.done }} className="break-all text-right">
                    {code}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Text"
          options={[
            { value: 'alice', label: 'Alice, chapter one' },
            { value: 'own', label: 'Your own text' },
          ]}
          value={source}
          onValueChange={setSource}
        />
        {source === 'own' && <TextField label="Text to encode" value={own} onChange={setOwn} maxLength={400} />}
        <StepControls stepper={stepper} label="merges" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={done && chars ? perChar.toFixed(2) : '–'} label="Huffman bits per character" />
          <DemoStat value={result.entropy.toFixed(2)} label="entropy, bits per character" />
          <DemoStat value={fixedBits} label="fixed-length bits" />
          <DemoStat value={`${k} / ${result.merges.length}`} label="merges" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          ␣ is a space and ↵ a line break. The tree is drawn for texts with up to {TREE_LIMIT} different characters; the codes read off it, 0 for left and 1 for right. Text: Lewis
          Carroll, Alice’s Adventures in Wonderland (1865), chapter I, from Project Gutenberg eBook #11 (public domain).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
