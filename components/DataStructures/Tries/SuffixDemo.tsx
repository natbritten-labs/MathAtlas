'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { ALICE_CHAPTER_ONE } from '@/lib/algorithms/core/alice';
import { lcpArray, suffixArray, suffixSearch } from '@/lib/data-structures/trie';
import { INK } from '../shared/palette';

type Source = 'own' | 'alice';
const ROWS = 14;
const ALICE = ALICE_CHAPTER_ONE.replace(/\s+/g, ' ').trim().toLowerCase();

/** Every suffix of a text in sorted order: all occurrences of a pattern sit together, found by binary search. */
export function SuffixDemo() {
  const [source, setSource] = useState<Source>('own');
  const [own, setOwn] = useState('banana bandana');
  const [pattern, setPattern] = useState('ana');
  const text = source === 'alice' ? ALICE : own.toLowerCase();
  const sa = useMemo(() => suffixArray(text), [text]);
  const repeated = useMemo(() => {
    const lcp = lcpArray(text, sa);
    const best = lcp.reduce((b, v, i) => (v > lcp[b] ? i : b), 0);
    return lcp.length ? text.substr(sa[best], lcp[best]) : '';
  }, [text, sa]);
  const pat = pattern.toLowerCase();
  const found = useMemo(() => suffixSearch(text, sa, pat), [text, sa, pat]);
  const hits = found.to - found.from;
  const start = Math.max(0, Math.min(sa.length - ROWS, pat ? found.from - (hits ? 2 : ROWS / 2) : 0));
  const rows = sa.slice(start, start + ROWS);
  return (
    <DemoFrame>
      <div className="overflow-hidden p-3 font-mono text-xs leading-6" style={{ background: INK.background, color: INK.text, minHeight: 360 }}>
        {rows.map((p, i) => {
          const r = start + i;
          const hit = r >= found.from && r < found.to;
          const len = hit ? pat.length : 0;
          return (
            <div key={p} className="flex gap-3 whitespace-pre" style={{ background: hit ? 'rgba(52, 211, 153, 0.1)' : undefined }}>
              <span className="w-12 shrink-0 text-right" style={{ color: hit ? INK.done : INK.faint }}>
                {p}
              </span>
              <span className="min-w-0 overflow-hidden">
                <span style={{ color: INK.done, fontWeight: 700 }}>{text.substr(p, len)}</span>
                {text.substr(p + len, 60)}
              </span>
            </div>
          );
        })}
        {!sa.length && <p style={{ color: INK.dim }}>Type some text to sort its suffixes.</p>}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Text to index"
          value={source}
          onValueChange={(s) => {
            setSource(s);
            setPattern(s === 'alice' ? 'rabbit' : 'ana');
          }}
          options={[
            { value: 'own', label: 'Your text' },
            { value: 'alice', label: 'Alice, chapter one' },
          ]}
        />
        {source === 'own' && <TextField label="Text (up to 120 characters)" value={own} onChange={setOwn} maxLength={120} />}
        <TextField label="Find" value={pattern} onChange={setPattern} maxLength={60} />
        <ActionButton onClick={() => setPattern(repeated)} disabled={!repeated}>
          Find the longest repeated phrase
        </ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pat ? hits : '–'} label="occurrences" tone="emerald" />
          <DemoStat value={pat ? found.probes : '–'} label="suffixes probed" />
          <DemoStat value={text.length.toLocaleString('en-US')} label="characters in the text" />
        </div>
        <DemoCallout>
          {!pat
            ? 'Type something to find.'
            : hits
              ? `“${pat}” begins ${hits} suffix${hits === 1 ? '' : 'es, and they sit next to each other in sorted order'}. Two binary searches found the block in ${found.probes} probes, comparing ${found.chars.toLocaleString('en-US')} characters, in a text of ${text.length.toLocaleString('en-US')}.${pat === repeated ? ' It is the longest string that occurs more than once: the longest prefix shared by two neighbours in the list.' : ''}`
              : `No suffix begins with “${pat}”, so it does not occur. Binary search settled that in ${found.probes} probes.`}
        </DemoCallout>
        <DemoNote>
          Left: the position where each suffix starts. Green: the suffixes that begin with your pattern. Everything is in lower case, and up to {ROWS} rows around the match are shown. Occurrences may overlap.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
