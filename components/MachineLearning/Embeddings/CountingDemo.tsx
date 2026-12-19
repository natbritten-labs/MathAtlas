'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { cooccurrence, cosine, ppmi } from '@/lib/machine-learning/embeddings';
import { MatrixGrid, sequentialColour } from '../shared/charts';
import { INK } from '../shared/palette';
import { GROUPS, corpus } from './corpus';

/**
 * Embeddings by counting. Each word's row of co-occurrence counts is already a vector; PPMI
 * reweights it so that frequent words like "the" stop dominating. The grid shows cosine
 * similarities between the plotted words' rows, under raw counts or under PPMI.
 */

type Weighting = 'counts' | 'ppmi';

export function CountingDemo() {
  const { vocab, ids } = corpus();
  const [weighting, setWeighting] = useState<Weighting>('ppmi');
  const [focus, setFocus] = useState('queen');
  const C = useMemo(() => cooccurrence(ids, vocab.words.length, 2), [ids, vocab]);
  const P = useMemo(() => ppmi(C), [C]);
  const M = weighting === 'counts' ? C : P;
  const words = GROUPS.slice(0, 3).flatMap((g) => g.words);
  const rows = words.map((w) => M[vocab.index.get(w)!]);
  const sims = rows.map((a) => rows.map((b) => cosine(a, b)));
  const fid = vocab.index.get(focus)!;
  const top = M[fid]
    .map((v, c) => ({ c, v }))
    .filter((r) => r.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, 6);
  const within = (g: string[]) => {
    const idx = g.map((w) => words.indexOf(w));
    let s = 0;
    let n = 0;
    for (const i of idx)
      for (const j of idx)
        if (i < j) {
          s += sims[i][j];
          n++;
        }
    return s / Math.max(1, n);
  };
  const people = GROUPS[0].words;
  const animals = GROUPS[1].words;
  let across = 0;
  for (const a of people) for (const b of animals) across += sims[words.indexOf(a)][words.indexOf(b)];
  across /= people.length * animals.length;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <div className="mx-auto max-w-md">
          <MatrixGrid
            values={sims}
            colour={(v) => sequentialColour(v)}
            label="Cosine similarity between the words' rows"
            rowLabels={words}
            colLabels={words}
            highlightRow={words.indexOf(focus)}
            onCell={(r) => setFocus(words[r])}
          />
        </div>
        <div>
          <div className="mb-1">
            Strongest {weighting === 'counts' ? 'co-occurrence counts' : 'PPMI values'} in the row for &ldquo;{focus}&rdquo;:
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono">
            {top.map((r) => (
              <span key={r.c} className="rounded px-1.5 py-0.5" style={{ background: INK.panel, color: INK.text }}>
                {vocab.words[r.c]} {weighting === 'counts' ? r.v : r.v.toFixed(2)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Weighting>
          aria-label="Weighting"
          value={weighting}
          onValueChange={setWeighting}
          options={[
            { value: 'counts', label: 'Raw counts' },
            { value: 'ppmi', label: 'PPMI' },
          ]}
        />
        <OptionGroup<string> aria-label="Word" value={focus} onValueChange={setFocus} options={['queen', 'boy', 'dog', 'fish'].map((w) => ({ value: w, label: w }))} />
        <DemoCallout>
          {weighting === 'counts' ? (
            <>
              With raw counts every row is dominated by &ldquo;the&rdquo; and other common words, so everything looks alike: average similarity {within(people).toFixed(2)} among
              people and still {across.toFixed(2)} between people and animals. Frequency, not meaning, is driving it.
            </>
          ) : (
            <>
              PPMI asks how much more often two words meet than chance predicts, so &ldquo;the&rdquo; stops counting for much. Similarity is now {within(people).toFixed(2)} among
              people, {within(animals).toFixed(2)} among animals, and only {across.toFixed(2)} between the two groups: blocks appear along the diagonal.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Rows and columns: 8 people, 4 animals, 4 foods. Brighter is more similar. Counts use a window of 2 words either side over the same corpus as the skip-gram demo; tap a
          row to list its strongest entries.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
