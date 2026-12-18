'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { ALICE_CHAPTER_ONE } from '@/lib/algorithms/core/alice';
import { horspoolSearch, kmpSearch, naiveSearch, rabinKarpSearch } from '@/lib/algorithms/core/strings';
import { CountChart } from '../shared/CountChart';
import { INK, seriesColour } from '../shared/palette';
import { TextField } from '../shared/TextField';

const TEXT_LENGTH = Array.from(ALICE_CHAPTER_ONE).length;
const PHRASES = ['the White Rabbit', 'a little golden key', 'Down, down, down', 'own'] as const;
type Phrase = (typeof PHRASES)[number];
const nf = new Intl.NumberFormat('en-GB');

/** Where each algorithm stands for one pattern: character comparisons (plus hash checks for Rabin–Karp). */
function measure(pattern: string) {
  const naive = naiveSearch(ALICE_CHAPTER_ONE, pattern);
  const kmp = kmpSearch(ALICE_CHAPTER_ONE, pattern);
  const hp = horspoolSearch(ALICE_CHAPTER_ONE, pattern);
  const rk = rabinKarpSearch(ALICE_CHAPTER_ONE, pattern);
  return { naive: naive.comparisons, kmp: kmp.comparisons, horspool: hp.comparisons, rk: rk.comparisons + rk.hashChecks, matches: naive.matches };
}

/**
 * The four algorithms searching the first chapter of Alice's Adventures in Wonderland for longer
 * and longer prefixes of a phrase. Work is per character of text: naive and KMP stay near one,
 * Rabin–Karp near one hash check, and Horspool falls as the pattern grows, skipping most text.
 */
export function AliceSearchDemo() {
  const [phrase, setPhrase] = useState<Phrase>('the White Rabbit');
  const [own, setOwn] = useState('she said to herself');
  const target = (phrase === 'own' ? own : phrase).slice(0, 30);
  const rows = useMemo(() => {
    const out: { len: number; naive: number; kmp: number; horspool: number; rk: number }[] = [];
    const cs = Array.from(target);
    for (let L = 1; L <= cs.length; L++) {
      const m = measure(cs.slice(0, L).join(''));
      out.push({ len: L, naive: m.naive, kmp: m.kmp, horspool: m.horspool, rk: m.rk });
    }
    return out;
  }, [target]);
  const full = useMemo(() => (target ? measure(target) : null), [target]);
  const per = (v: number) => v / TEXT_LENGTH;
  const series = (
    [
      ['naive', 'Naive'],
      ['kmp', 'Knuth–Morris–Pratt'],
      ['rk', 'Rabin–Karp (hash checks + comparisons)'],
      ['horspool', 'Horspool'],
    ] as const
  ).map(([key, label], i) => ({ label, colour: seriesColour(i), points: rows.map((r) => [r.len, per(r[key])] as [number, number]) }));
  const contexts = (full?.matches ?? []).slice(0, 3).map((m) => {
    const cs = Array.from(ALICE_CHAPTER_ONE);
    const L = Array.from(target).length;
    return { before: cs.slice(Math.max(0, m - 24), m).join(''), hit: cs.slice(m, m + L).join(''), after: cs.slice(m + L, m + L + 24).join('') };
  });

  let callout: string;
  if (!full) callout = 'Type a phrase to search for.';
  else {
    const last = rows[rows.length - 1];
    callout = `“${target}” occurs ${full.matches.length} time${full.matches.length === 1 ? '' : 's'} in ${nf.format(TEXT_LENGTH)} characters. Naive search made ${nf.format(full.naive)} comparisons, KMP ${nf.format(full.kmp)}, but Horspool only ${nf.format(full.horspool)}: about one comparison for every ${(TEXT_LENGTH / Math.max(1, last.horspool)).toFixed(1)} characters of text, because a mismatch on a character not in the pattern lets it jump a whole pattern length.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-2 p-2" style={{ background: INK.background }}>
        <CountChart
          series={series}
          logX={false}
          logY={false}
          yRange={[0, Math.max(1.2, ...series.flatMap((s) => s.points.map(([, y]) => y)))]}
          xLabel="pattern length (first letters of the phrase)"
          yLabel="work per text character"
          height={240}
          label="Comparisons per character of text against pattern length"
        />
        {contexts.length > 0 && (
          <div className="space-y-0.5 font-mono text-[11px]" style={{ color: INK.dim }}>
            {contexts.map((c, i) => (
              <div key={i} className="truncate">
                …{c.before}
                <span style={{ color: INK.done }}>{c.hit}</span>
                {c.after}…
              </div>
            ))}
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Phrase"
          options={PHRASES.map((p) => ({ value: p, label: p === 'own' ? 'Your own' : `“${p}”` }))}
          value={phrase}
          onValueChange={setPhrase}
        />
        {phrase === 'own' && <TextField label="Phrase to search for (up to 30 characters)" value={own} onChange={setOwn} maxLength={30} />}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={full ? nf.format(full.naive) : '–'} label="naive" />
          <DemoStat value={full ? nf.format(full.kmp) : '–'} label="KMP" />
          <DemoStat value={full ? nf.format(full.rk) : '–'} label="Rabin–Karp" />
          <DemoStat value={full ? nf.format(full.horspool) : '–'} label="Horspool" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Text: Lewis Carroll, Alice’s Adventures in Wonderland (1865), chapter I, from Project Gutenberg eBook #11 (public domain). Each point is a full search of the chapter for the
          first n letters of the phrase.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
