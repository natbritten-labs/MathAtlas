'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { binomial, catalan, formatBig } from '@/lib/set-theory/counting';
import { type BinaryTree, bracketsToPath, dyckWords, heights, layoutTree, pairIds, treeToWord, wordToTree } from '@/lib/set-theory/bijective';
import { INK, SERIES } from '../shared/canvas';
import { StepBar } from './StepBar';
import { useStepper } from './useStepper';

/**
 * Balanced brackets ↔ Dyck paths ↔ binary trees, three synchronised pictures of one object. Each
 * bracket pair has a colour; its "(" is an up step and its ")" the down step that first comes back
 * to the same level; in the tree it is one node (first-return decomposition: "(" L ")" R is a node
 * with left subtree L and right subtree R). Press a bracket or a node to pick out its pair everywhere.
 */

const DEFAULT_N = 4;
const pairColour = (p: number) => SERIES[p % SERIES.length];

export function CatalanPanel() {
  const [n, setN] = useState(DEFAULT_N);
  const words = useMemo(() => dyckWords(n), [n]);
  const stepper = useStepper(words.length, 0.9);
  const [focus, setFocus] = useState<number | null>(null);
  const word = words[stepper.index] ?? '';
  const ids = pairIds(word) ?? [];
  const tree = wordToTree(word) ?? null;
  const roundTrip = treeToWord(tree) === word;

  const cat = catalan(n);
  const central = binomial(2 * n, n);

  const pick = (p: number) => setFocus((f) => (f === p ? null : p));

  return (
    <>
      <div className="space-y-4 p-3 md:p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <figure className="rounded-xl p-3" style={{ background: INK.background }}>
            <figcaption className="mb-2 text-xs" style={{ color: INK.dim }}>
              Balanced brackets
            </figcaption>
            <div className="flex min-h-[7rem] flex-wrap items-center justify-center gap-0.5" role="group" aria-label={`The bracket word ${word || 'empty'}`}>
              {word === '' && <span className="font-mono text-sm" style={{ color: INK.dim }}>the empty word</span>}
              {Array.from(word).map((ch, i) => {
                const p = ids[i];
                const dim = focus !== null && focus !== p;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => pick(p)}
                    aria-label={`${ch === '(' ? 'Opening' : 'Closing'} bracket of pair ${p + 1}`}
                    aria-pressed={focus === p}
                    className="h-11 w-6 rounded font-mono text-2xl font-bold leading-none"
                    style={{ color: pairColour(p), opacity: dim ? 0.3 : 1, background: focus === p ? `${pairColour(p)}26` : 'transparent' }}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </figure>
          <figure className="rounded-xl p-3" style={{ background: INK.background }}>
            <figcaption className="mb-2 text-xs" style={{ color: INK.dim }}>
              Dyck path: up for “(”, down for “)”
            </figcaption>
            <DyckPath word={word} ids={ids} n={n} focus={focus} />
          </figure>
          <figure className="rounded-xl p-3" style={{ background: INK.background }}>
            <figcaption className="mb-2 text-xs" style={{ color: INK.dim }}>
              Binary tree: one node per bracket pair
            </figcaption>
            <TreePicture tree={tree} focus={focus} onPick={pick} />
          </figure>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">All {words.length} balanced words with {n} pairs (press one to jump to it)</div>
          <div className="max-h-32 overflow-y-auto rounded-lg border p-2">
            <div className="flex flex-wrap gap-1">
              {words.map((w, i) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => stepper.setIndex(i)}
                  aria-current={i === stepper.index}
                  aria-label={`Word ${i + 1}: ${w || 'empty'}`}
                  className="rounded border px-1.5 py-0.5 font-mono text-xs"
                  style={{
                    borderColor: i === stepper.index ? INK.result : i < stepper.index ? INK.good : INK.grid,
                    background: i === stepper.index ? INK.resultSoft : 'transparent',
                    color: i <= stepper.index ? '#f8fafc' : INK.dim,
                  }}
                >
                  {w || 'ε'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${stepper.index + 1} / ${words.length}`} label="listed so far" />
          <DemoStat value={`C(${2 * n}, ${n})/${n + 1} = ${formatBig(central)}/${n + 1} = ${formatBig(cat)}`} label="the formula" />
          <DemoStat value={roundTrip ? 'yes' : 'no'} label="tree turned back into brackets gives the word" />
        </div>
        <DemoCallout>
          {`We listed ${words.length} words, and every one gives a path and a tree; read either back and the same word returns. So all three families have the same number of members, the Catalan number C_${n} = ${formatBig(cat)}.${focus !== null ? ` Pair ${focus + 1} is picked out: its brackets, its two steps and its node.` : ''}`}
        </DemoCallout>
      </div>
      <DemoControls>
        <LabeledSlider label="Bracket pairs n" value={n} min={0} max={6} onValueChange={(v) => {
          setN(v);
          setFocus(null);
        }} />
        <StepBar stepper={stepper} count={words.length} noun="word" />
        <DemoNote>
          One colour per bracket pair, the same in all three pictures: the pair’s “(” is an up step, its “)” the down step that first returns to that level, and in the
          tree the pair is a node whose left subtree is what the brackets enclose and whose right subtree is what follows them. Grey squares are empty subtrees.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function DyckPath({ word, ids, n, focus }: { word: string; ids: number[]; n: number; focus: number | null }) {
  const steps = bracketsToPath(word);
  const h = heights(steps);
  const cols = Math.max(2, 2 * n);
  const rows = Math.max(1, n);
  const cell = Math.min(28, 260 / cols);
  const W = cols * cell + 24;
  const H = rows * cell + 28;
  const X = (i: number) => 12 + i * cell;
  const Y = (y: number) => H - 14 - y * cell;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" style={{ maxHeight: 160 }} role="img" aria-label={`Dyck path with heights ${h.join(', ')}`}>
      {Array.from({ length: rows + 1 }, (_, y) => (
        <line key={`h${y}`} x1={X(0)} x2={X(cols)} y1={Y(y)} y2={Y(y)} stroke={y === 0 ? INK.axis : INK.grid} />
      ))}
      {Array.from({ length: cols + 1 }, (_, x) => (
        <line key={`v${x}`} x1={X(x)} x2={X(x)} y1={Y(0)} y2={Y(rows)} stroke={INK.grid} />
      ))}
      {steps.map((_, i) => {
        const p = ids[i];
        const dim = focus !== null && focus !== p;
        return (
          <line
            key={i}
            x1={X(i)}
            y1={Y(h[i])}
            x2={X(i + 1)}
            y2={Y(h[i + 1])}
            stroke={SERIES[p % SERIES.length]}
            strokeWidth={focus === p ? 5 : 3.5}
            strokeLinecap="round"
            opacity={dim ? 0.25 : 1}
          />
        );
      })}
      {h.map((y, i) => (
        <circle key={i} cx={X(i)} cy={Y(y)} r={2.5} fill={INK.text} />
      ))}
    </svg>
  );
}

function TreePicture({ tree, focus, onPick }: { tree: BinaryTree; focus: number | null; onPick: (p: number) => void }) {
  const { nodes, leaves, width, depth } = layoutTree(tree);
  const dx = Math.min(30, 260 / Math.max(1, width));
  const dy = Math.min(34, 130 / Math.max(1, depth));
  const W = Math.max(60, width * dx + 16);
  const H = depth * dy + 34;
  const X = (x: number) => 8 + (x + 0.5) * dx;
  const Y = (d: number) => 16 + d * dy;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" style={{ maxHeight: 180 }} role="group" aria-label={`Binary tree with ${nodes.length} nodes`}>
      {nodes.map((nd, i) =>
        nd.parent >= 0 ? (
          <line key={`e${i}`} x1={X(nodes[nd.parent].x)} y1={Y(nodes[nd.parent].depth)} x2={X(nd.x)} y2={Y(nd.depth)} stroke={INK.arrow} strokeWidth={1.5} />
        ) : null,
      )}
      {leaves.map((lf, i) =>
        lf.parent >= 0 ? (
          <line key={`le${i}`} x1={X(nodes[lf.parent].x)} y1={Y(nodes[lf.parent].depth)} x2={X(lf.x)} y2={Y(lf.depth)} stroke={INK.muted} strokeWidth={1} strokeDasharray="3 3" />
        ) : null,
      )}
      {leaves.map((lf, i) => (
        <rect key={`l${i}`} x={X(lf.x) - 4} y={Y(lf.depth) - 4} width={8} height={8} fill={INK.universe} rx={1.5} />
      ))}
      {nodes.map((nd, i) => {
        const c = SERIES[nd.pair % SERIES.length];
        const dim = focus !== null && focus !== nd.pair;
        return (
          <g
            key={`n${i}`}
            role="button"
            tabIndex={0}
            aria-label={`Node for bracket pair ${nd.pair + 1}`}
            aria-pressed={focus === nd.pair}
            onClick={() => onPick(nd.pair)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPick(nd.pair);
              }
            }}
            className="cursor-pointer"
            opacity={dim ? 0.3 : 1}
          >
            <circle cx={X(nd.x)} cy={Y(nd.depth)} r={focus === nd.pair ? 10 : 8.5} fill={c} stroke={nd.parent < 0 ? '#f8fafc' : INK.background} strokeWidth={2} />
            <text x={X(nd.x)} y={Y(nd.depth) + 3.5} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={INK.background} pointerEvents="none">
              {nd.pair + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
