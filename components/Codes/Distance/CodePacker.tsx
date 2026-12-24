'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { greedyCode, largestCode } from '@/lib/codes/distance';
import { popcount } from '@/lib/codes/linear';
import { makeRng, shuffle } from '@/lib/codes/random';
import { Board, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Choose binary words so that every two are far enough apart. */
export function CodePacker() {
  const [n, setN] = useState(6);
  const [d, setD] = useState(3);
  const [kept, setKept] = useState<number[]>([0, 0b010101, 0b111000]);
  const [seed, setSeed] = useState(1);
  const words = useMemo(() => Array.from({ length: 1 << n }, (_, i) => i), [n]);
  const free = words.filter((w) => kept.every((k) => popcount(k ^ w) >= d));
  const best = largestCode(n, d);
  const text = (w: number) => w.toString(2).padStart(n, '0');
  const press = (w: number) => {
    if (kept.includes(w)) setKept(kept.filter((k) => k !== w));
    else if (free.includes(w)) setKept([...kept, w]);
  };
  const randomFill = () => {
    const out = [...kept];
    for (const w of shuffle(1 << n, makeRng(40 + seed))) if (out.every((k) => popcount(k ^ w) >= d)) out.push(w);
    setSeed((s) => s + 1);
    setKept(out);
  };

  return (
    <DemoFrame>
      <Board>
        <div role="group" aria-label={`All ${words.length} words of ${n} bits`} className="mx-auto grid max-w-xl gap-1" style={{ gridTemplateColumns: 'repeat(8, minmax(0, 1fr))' }}>
          {words.map((w) => {
            const mine = kept.includes(w);
            const open = free.includes(w);
            return (
              <button
                key={w} type="button" onClick={() => press(w)} aria-pressed={mine} aria-disabled={!mine && !open}
                aria-label={`${text(w)}${mine ? ', chosen. Press to remove.' : open ? ', free. Press to choose.' : ', too close to a chosen word.'}`}
                className="h-7 rounded font-mono text-[10px] font-semibold leading-none sm:text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={mine ? { background: INK.data, color: '#0a0a1a' } : open ? { background: 'rgba(52,211,153,0.16)', color: INK.fixed, border: `1px solid ${INK.fixed}66` } : { background: 'rgba(148,163,184,0.06)', color: INK.dim, opacity: 0.55 }}
              >
                {text(w)}
              </button>
            );
          })}
        </div>
        <Key items={[[INK.data, 'chosen codeword'], [INK.fixed, 'far enough from all of them'], [INK.faint, 'too close to a chosen word']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Length</p>
            <OptionGroup aria-label="Length" value={n} onValueChange={(v) => { setN(v); setKept([0]); }} options={[4, 5, 6].map((v) => ({ value: v, label: `${v} bits` }))} />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Every two must differ in at least</p>
            <OptionGroup aria-label="Distance" value={d} onValueChange={(v) => { setD(v); setKept([0]); }} options={[2, 3, 4].map((v) => ({ value: v, label: `${v} places` }))} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={randomFill} disabled={free.length === 0}>Add words at random</ActionButton>
          <ActionButton onClick={() => setKept(greedyCode(n, d))}>Fill in numerical order</ActionButton>
          <ActionButton onClick={() => setKept([])}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={kept.length} label="words chosen" />
          <DemoStat value={free.length} label="words still free" />
          <DemoStat value={best} label="the most possible" tone="amber" />
        </div>
        <DemoCallout tone={kept.length === best ? 'emerald' : free.length ? undefined : 'amber'}>
          {kept.length === best
            ? `${best} words, and nobody can do better. ${d === 2 ? 'At distance 2 a single flip is always noticed but never repaired.' : d === 3 ? 'Every single flip can now be repaired, because no word is one step from two codewords.' : 'Any single flip can be repaired and any double flip noticed.'}`
            : free.length
              ? `${plural(free.length, 'word')} ${free.length === 1 ? 'is' : 'are'} still free. Choose one, or remove a word you regret.`
              : `Stuck at ${kept.length}, though ${best} are possible. An early choice was wasteful, and nothing can be added now. Remove a word or two and try again.`}
        </DemoCallout>
        <DemoNote>The largest possible sizes are published values, from Andries Brouwer’s tables of binary codes. For longer words the best size is often unknown.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
