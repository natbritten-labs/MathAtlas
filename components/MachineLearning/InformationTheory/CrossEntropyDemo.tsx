'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { ALICE } from '@/lib/machine-learning/data/alice';
import { crossEntropy, entropy, klDivergence, letterCounts, smoothed } from '@/lib/machine-learning/information';
import { INK } from '../shared/palette';
import { aliceLetters, showLetter } from './letters';

/**
 * Cross-entropy = entropy + KL. The truth p is the letter frequencies of the whole Alice text; the
 * model q is estimated from its first n characters with add-k smoothing. The bar below splits the
 * cost of coding with q into the unavoidable part H(p) and the excess KL(p‖q).
 */

export function CrossEntropyDemo() {
  const { p } = useMemo(aliceLetters, []);
  const [logN, setLogN] = useState(2.5);
  const [k, setK] = useState(0);
  const n = Math.round(10 ** logN);
  const counts = useMemo(() => letterCounts(ALICE.slice(0, n)), [n]);
  const q = smoothed(counts, k);
  const H = entropy(p);
  const CE = crossEntropy(p, q);
  const KL = klDivergence(p, q);
  const missing = q.flatMap((v, i) => (v === 0 && p[i] > 0 ? [showLetter(i)] : []));
  const top = Math.max(...p, ...q);
  const scaleMax = Math.max(6, Number.isFinite(CE) ? CE : 0);

  let callout: React.ReactNode;
  if (!Number.isFinite(CE))
    callout = (
      <>
        The first {n.toLocaleString('en-US')} characters never contain {missing.slice(0, 6).join(', ')}
        {missing.length > 6 ? ` and ${missing.length - 6} more` : ''}, so the model gives {missing.length > 1 ? 'them' : 'it'} probability 0. The truth does not, and −log₂ 0 is
        infinite: the cross-entropy is infinite. One impossible event that happens costs everything. Raise k to smooth the estimate.
      </>
    );
  else if (KL < 0.01)
    callout = (
      <>
        The model is now almost exactly the truth: cross-entropy {CE.toFixed(3)} bits against the entropy {H.toFixed(3)}. KL divergence {KL.toFixed(4)} is the small remaining gap;
        it is 0 only when q = p.
      </>
    );
  else
    callout = (
      <>
        Coding Alice&apos;s letters with this model costs {CE.toFixed(3)} bits each: {H.toFixed(3)} that no model can avoid, the entropy, plus {KL.toFixed(3)} for the model being
        wrong, the KL divergence. Training a classifier or a language model by minimising cross-entropy can only shrink the second part.{' '}
        {k > 0.5 && n > 3000
          ? 'With this much data, heavy smoothing now hurts: it pulls q away from the counts towards uniform.'
          : 'More data shrinks it; so does a little smoothing.'}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <div>
          <span style={{ color: INK.truth }}>■</span> truth p, letters of the whole text <span style={{ color: INK.model }}>■</span> model q, from the first{' '}
          {n.toLocaleString('en-US')} characters
        </div>
        <div className="flex h-32 items-end gap-px" role="img" aria-label="True and model probability of each letter">
          {p.map((v, i) => (
            <div key={i} className="flex h-full min-w-0 flex-1 items-end gap-px">
              <div className="flex-1" style={{ height: `${(100 * v) / top}%`, background: INK.truth }} />
              <div
                className="flex-1"
                style={{ height: `${(100 * q[i]) / top}%`, background: q[i] === 0 && v > 0 ? INK.test : INK.model, minHeight: q[i] === 0 && v > 0 ? 3 : 0 }}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-px font-mono" aria-hidden>
          {p.map((_, i) => (
            <span key={i} className="min-w-0 flex-1 text-center" style={{ color: q[i] === 0 && p[i] > 0 ? INK.test : INK.dim }}>
              {showLetter(i)}
            </span>
          ))}
        </div>
        <div className="space-y-1 pt-1">
          <div style={{ color: INK.text }}>bits per letter when coding with q</div>
          <div
            className="flex h-5 w-full overflow-hidden rounded-sm"
            style={{ background: INK.panel }}
            role="img"
            aria-label={`Cross-entropy ${Number.isFinite(CE) ? CE.toFixed(2) : 'infinite'} bits: entropy ${H.toFixed(2)} plus KL ${Number.isFinite(KL) ? KL.toFixed(2) : 'infinite'}`}
          >
            <div style={{ width: `${(100 * H) / scaleMax}%`, background: INK.truth }} />
            <div style={{ width: Number.isFinite(KL) ? `${(100 * KL) / scaleMax}%` : '100%', background: INK.test }} />
          </div>
          <div className="flex flex-wrap gap-x-4">
            <span>
              <span style={{ color: INK.truth }}>■</span> entropy H(p)
            </span>
            <span>
              <span style={{ color: INK.test }}>■</span> KL(p‖q), the excess
            </span>
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Characters the model has seen"
          value={logN}
          displayValue={n.toLocaleString('en-US')}
          min={1.3}
          max={Math.log10(ALICE.length)}
          step={0.02}
          onValueChange={setLogN}
        />
        <LabeledSlider label="Smoothing k (added to every count)" value={k} displayValue={k.toFixed(2)} min={0} max={5} step={0.05} onValueChange={setK} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={H.toFixed(3)} label="entropy H(p)" />
          <DemoStat value={Number.isFinite(KL) ? KL.toFixed(3) : '∞'} label="KL(p‖q)" alarming={!Number.isFinite(KL)} />
          <DemoStat value={Number.isFinite(CE) ? CE.toFixed(3) : '∞'} label="cross-entropy H(p, q)" alarming={!Number.isFinite(CE)} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Text: chapters 1 and 2 of Alice&apos;s Adventures in Wonderland, letters and spaces only. The model q counts each symbol in the first n characters, adds k to every count
          and normalises.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
