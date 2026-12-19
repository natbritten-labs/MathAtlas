'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { LETTERS, entropy, huffmanLengths, sharpen } from '@/lib/machine-learning/information';
import { INK } from '../shared/palette';
import { aliceLetters, showLetter } from './letters';

/**
 * Entropy as average surprise. The distribution is the letters and spaces of Alice in Wonderland,
 * sharpened or flattened by a temperature. Each bar's height is a probability; tap a bar for its
 * surprise, −log₂ p, and its Huffman codeword. Entropy is the probability-weighted average surprise.
 */

const MAX_BITS = Math.log2(LETTERS.length);

export function SurpriseDemo() {
  const { p: base } = useMemo(aliceLetters, []);
  const [logT, setLogT] = useState(0);
  const [picked, setPicked] = useState(LETTERS.indexOf('e'));
  const T = logT <= -2 ? 0 : 10 ** logT;
  const p = useMemo(() => sharpen(base, T), [base, T]);
  const H = entropy(p);
  const lengths = useMemo(() => huffmanLengths(p), [p]);
  const L = lengths.reduce((s, l, i) => s + l * p[i], 0);
  const top = Math.max(...p);
  const surprise = p[picked] > 0 ? -Math.log2(p[picked]) : Infinity;

  let callout: React.ReactNode;
  if (H < 0.01) callout = <>Temperature 0 makes the likeliest symbol certain. Nothing is ever surprising, so the entropy is 0: you learn nothing by being told what came next.</>;
  else if (H > MAX_BITS - 0.02)
    callout = (
      <>
        All {LETTERS.length} symbols are now almost equally likely, the most uncertain a distribution on {LETTERS.length} outcomes can be: {MAX_BITS.toFixed(2)} bits, log₂{' '}
        {LETTERS.length}.
      </>
    );
  else
    callout = (
      <>
        {p[picked] > 0 ? (
          <>
            &ldquo;{showLetter(picked)}&rdquo; has probability {(100 * p[picked]).toFixed(p[picked] < 0.001 ? 3 : 1)}%, so seeing it carries {surprise.toFixed(2)} bits of surprise
            {lengths[picked] ? <>, and the Huffman code spends {lengths[picked]} bits on it</> : null}.
          </>
        ) : (
          <>&ldquo;{showLetter(picked)}&rdquo; now has probability 0, and would be infinitely surprising.</>
        )}{' '}
        Averaging the surprise over all symbols gives the entropy, {H.toFixed(2)} bits, and no code can average fewer bits per symbol than that; Huffman&apos;s manages{' '}
        {L.toFixed(2)}.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <div>Probability of each letter (bar height); tap a bar</div>
        <div className="flex h-36 items-end gap-px" role="group" aria-label="Probability of each letter and the space">
          {p.map((v, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPicked(i)}
              aria-label={`${LETTERS[i] === ' ' ? 'space' : LETTERS[i]}: ${(100 * v).toFixed(1)}%`}
              aria-pressed={picked === i}
              className="flex h-full min-w-0 flex-1 flex-col justify-end"
            >
              <div style={{ height: `${(100 * v) / Math.max(top, 1e-9)}%`, background: picked === i ? INK.pick : INK.model, minHeight: v > 0 ? 1 : 0 }} />
            </button>
          ))}
        </div>
        <div className="flex gap-px font-mono" aria-hidden>
          {p.map((_, i) => (
            <span key={i} className="min-w-0 flex-1 text-center" style={{ color: picked === i ? INK.pick : INK.dim }}>
              {showLetter(i)}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2" style={{ color: INK.text }}>
          <span>entropy</span>
          <div
            className="relative h-3 flex-1 rounded-sm"
            style={{ background: INK.panel }}
            role="img"
            aria-label={`Entropy ${H.toFixed(2)} of a possible ${MAX_BITS.toFixed(2)} bits`}
          >
            <div className="absolute inset-y-0 left-0 rounded-sm" style={{ width: `${(100 * H) / MAX_BITS}%`, background: INK.model }} />
          </div>
          <span className="font-mono">
            {H.toFixed(2)} / {MAX_BITS.toFixed(2)} bits
          </span>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Temperature" value={logT} displayValue={T === 0 ? '0' : T < 10 ? T.toFixed(2) : T.toFixed(0)} min={-2} max={2} step={0.05} onValueChange={setLogT} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={H.toFixed(2)} label="entropy (bits per symbol)" />
          <DemoStat value={Number.isFinite(surprise) ? surprise.toFixed(2) : '∞'} label={`surprise of “${showLetter(picked)}” (bits)`} />
          <DemoStat value={L.toFixed(2)} label="Huffman code (bits per symbol)" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Temperature 1 is the actual frequency of each letter and the space in chapters 1 and 2 of Alice&apos;s Adventures in Wonderland (public domain, Project Gutenberg); other
          temperatures raise each probability to the power 1/T and renormalise. Huffman (1952): repeatedly merge the two least likely symbols.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
