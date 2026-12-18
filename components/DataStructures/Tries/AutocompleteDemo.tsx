'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { aliceFrequencies, autocomplete, createTrie, trieInsert, trieWalk } from '@/lib/data-structures/trie';
import { INK } from '../shared/palette';

/** Autocomplete over the words of Alice, chapter one: the most frequent words with the typed prefix. */
export function AutocompleteDemo() {
  const [text, setText] = useState('th');
  const { trie, distinct } = useMemo(() => {
    const t = createTrie();
    const f = aliceFrequencies();
    for (const { word, count } of f) trieInsert(t, word, count);
    return { trie: t, distinct: f.length };
  }, []);
  const prefix = text.toLowerCase().replace(/'/g, '’').replace(/[^a-z’]/g, '').slice(0, 20);
  const result = useMemo(() => autocomplete(trie, prefix, 6), [trie, prefix]);
  const { node } = trieWalk(trie, prefix);
  const next = node ? [...node.children].map(([c, n]) => ({ c, total: n.total })).sort((a, b) => b.total - a.total || (a.c < b.c ? -1 : 1)) : [];
  const top = result.words[0]?.count ?? 1;
  const subtree = node ? node.total : 0;
  return (
    <DemoFrame>
      <div className="min-h-[232px] space-y-2 p-4" style={{ background: INK.background }}>
        {result.words.map((r) => (
          <button key={r.word} type="button" onClick={() => setText(r.word)} className="flex w-full items-center gap-3 rounded text-left text-sm hover:bg-white/5" aria-label={`Complete to ${r.word}`}>
            <span className="w-28 shrink-0 truncate font-mono" style={{ color: INK.text }}>
              <span style={{ color: INK.pointer }}>{prefix}</span>
              {r.word.slice(prefix.length)}
            </span>
            <span className="h-4 min-w-0 flex-1">
              <span className="block h-full rounded-sm" style={{ width: `${Math.max(2, (r.count / top) * 100)}%`, background: INK.data }} />
            </span>
            <span className="w-8 shrink-0 text-right font-mono text-xs" style={{ color: INK.dim }}>
              {r.count}
            </span>
          </button>
        ))}
        {!result.words.length && (
          <p className="text-sm" style={{ color: INK.dim }}>
            No word of the chapter begins with “{prefix}”.
          </p>
        )}
      </div>
      <DemoControls>
        <TextField label="Start typing a word" value={text} onChange={setText} maxLength={20} />
        <div className="flex flex-wrap gap-1.5">
          {next.slice(0, 8).map(({ c }) => (
            <ActionButton key={c} onClick={() => setText(prefix + c)} aria-label={`Add the letter ${c}`}>
              <span className="font-mono">{c}</span>
            </ActionButton>
          ))}
          <ActionButton onClick={() => setText(prefix.slice(0, -1))} disabled={!prefix}>
            Delete letter
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={result.walk} label="steps to reach the prefix" />
          <DemoStat value={result.visited} label="nodes opened to rank completions" />
          <DemoStat value={trie.nodes.toLocaleString('en-US')} label="nodes in the trie" />
        </div>
        <DemoCallout>
          {node
            ? `Words beginning “${prefix}” make up ${subtree.toLocaleString('en-US')} of the chapter’s ${trie.root.total.toLocaleString('en-US')} words. The search opened ${result.visited} of ${trie.nodes.toLocaleString('en-US')} nodes to find the top ${result.words.length}, because each node stores the total count below it and the search always opens the most promising branch.`
            : `The walk fell off the trie after ${result.walk} step${result.walk === 1 ? '' : 's'}, which settles it without looking at any of the ${distinct} words.`}
        </DemoCallout>
        <DemoNote>Bars: how often each word occurs in chapter one of Alice’s Adventures in Wonderland (Lewis Carroll, 1865; Project Gutenberg eBook 11, public domain).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
