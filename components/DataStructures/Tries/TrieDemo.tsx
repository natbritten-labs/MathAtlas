'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { createTrie, radixNodeCount, trieInsert, trieWalk, type TrieNode } from '@/lib/data-structures/trie';
import { INK } from '../shared/palette';

const MAX_WORDS = 14;
const MAX_LENGTH = 9;
const SETS = [
  { label: 'Car words', words: 'car card care cart cat do dog dot' },
  { label: 'Long chains', words: 'stream street strong string' },
  { label: 'Nothing shared', words: 'ant bee cow dog elk fox' },
];

interface Placed {
  path: string;
  letter: string;
  x: number;
  depth: number;
  word: boolean;
  parent: string | null;
}

/** Place each node over the middle of its leaves, children in alphabetical order. */
function place(root: TrieNode): { nodes: Placed[]; leaves: number } {
  const nodes: Placed[] = [];
  let leaves = 0;
  const walk = (n: TrieNode, path: string, parent: string | null): number => {
    const me: Placed = { path, letter: path.slice(-1), x: 0, depth: path.length, word: n.count > 0, parent };
    nodes.push(me);
    const xs = [...n.children.keys()].sort().map((c) => walk(n.children.get(c)!, path + c, path));
    me.x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : leaves++;
    return me.x;
  };
  walk(root, '', null);
  return { nodes, leaves };
}

const clean = (text: string) => [...new Set(text.toLowerCase().match(/[a-z]+/g) ?? [])];

/** Type a set of words and see the trie they share; type a word to look up and follow its path. */
export function TrieDemo() {
  const [text, setText] = useState(SETS[0].words);
  const [lookup, setLookup] = useState('car');
  const all = useMemo(() => clean(text), [text]);
  const words = useMemo(() => all.filter((w) => w.length <= MAX_LENGTH).slice(0, MAX_WORDS), [all]);
  const trie = useMemo(() => {
    const t = createTrie();
    for (const w of words) trieInsert(t, w);
    return t;
  }, [words]);
  const { nodes, leaves } = useMemo(() => place(trie.root), [trie]);
  const depth = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
  const query = lookup.toLowerCase().replace(/[^a-z]/g, '').slice(0, 20);
  const walk = trieWalk(trie, query);
  const matched = walk.node ? query.length : Math.max(0, walk.steps - 1);
  const onPath = (path: string) => query.length > 0 && path.length <= matched && query.startsWith(path);
  const letters = words.reduce((s, w) => s + w.length, 0);
  const at = new Map(nodes.map((n) => [n.path, n]));
  const problem = all.length > words.length ? `drawing the first ${MAX_WORDS} words of at most ${MAX_LENGTH} letters` : null;
  let callout: string;
  if (!words.length) callout = 'Type some words to build a trie.';
  else if (!query) callout = 'Type a word to look up.';
  else if (!walk.node) callout = `The path for “${query}” stops after ${matched ? `“${query.slice(0, matched)}”` : 'the root'}: no branch for “${query[matched]}”. So “${query}” is not stored, and no stored word begins with it.`;
  else {
    const more = walk.node.total - walk.node.count;
    callout = `“${query}” is ${walk.node.count ? 'a stored word' : 'a path in the trie but not a stored word: its last node is not marked'}, found in ${query.length} step${query.length === 1 ? '' : 's'}, one per letter. ${more ? `${more} longer word${more === 1 ? ' begins' : 's begin'} with it, all in the subtree below.` : 'No longer word begins with it.'}`;
  }
  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <PixelSvg height={40 + depth * 38} label={`A trie holding ${words.length} words in ${trie.nodes} nodes`}>
          {(w) => {
            const col = (w - 16) / Math.max(1, leaves);
            const r = Math.max(7, Math.min(13, col * 0.45));
            const X = (n: Placed) => 8 + (n.x + 0.5) * col;
            const Y = (n: Placed) => 20 + n.depth * 38;
            return (
              <g>
                {nodes.map((n) => {
                  const p = n.parent === null ? null : at.get(n.parent)!;
                  return p && <line key={n.path} x1={X(p)} y1={Y(p)} x2={X(n)} y2={Y(n)} stroke={onPath(n.path) ? INK.pointer : INK.axis} strokeWidth={onPath(n.path) ? 3 : 1.3} />;
                })}
                {nodes.map((n) => (
                  <g key={n.path}>
                    <circle cx={X(n)} cy={Y(n)} r={n.depth ? r : 5} fill={onPath(n.path) ? INK.pointer : n.word ? INK.done : INK.item} stroke={n.word ? INK.done : 'none'} strokeWidth={2.5} />
                    {n.depth > 0 && (
                      <text x={X(n)} y={Y(n) + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK.background}>
                        {n.letter}
                      </text>
                    )}
                  </g>
                ))}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <TextField label={`Words to store (up to ${MAX_WORDS})`} value={text} onChange={setText} error={problem} />
        <div className="flex flex-wrap gap-2">
          {SETS.map((s) => (
            <ActionButton key={s.label} onClick={() => setText(s.words)}>
              {s.label}
            </ActionButton>
          ))}
        </div>
        <TextField label="Look up" value={lookup} onChange={setLookup} maxLength={20} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={letters} label="letters in the words" />
          <DemoStat value={trie.nodes - 1} label="letters stored in the trie" />
          <DemoStat value={radixNodeCount(trie) - 1} label="edges if chains are merged" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Green: a word ends here. Cyan: inside a word. Pink: the path of the word you look up. Merging chains with no branch and no word end gives a radix tree, or Patricia trie.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
