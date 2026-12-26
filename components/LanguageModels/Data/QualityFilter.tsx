'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { WEB_PAGES } from '@/lib/language-models/data/web';
import { alphabeticShare, exactDuplicates, repeatedTrigramShare, sentenceLineShare, words } from '@/lib/language-models/filters';
import { Board, Caption, ModelGate, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

const OFF = 8;

/**
 * Sixteen invented web pages through rule-of-thumb filters and one model-based filter: the story model's surprise per
 * character, which keeps text that resembles what the model was trained on.
 */
export function QualityFilter() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [minWords, setMinWords] = useState(20);
  const [minSentences, setMinSentences] = useState(0.5);
  const [maxRepeat, setMaxRepeat] = useState(0.3);
  const [minAlpha, setMinAlpha] = useState(0.8);
  const [maxBits, setMaxBits] = useState(OFF);
  const [dedupe, setDedupe] = useState(true);
  const ids = useMemo(() => (tok ? WEB_PAGES.map((p) => tok.encode(p.text)) : null), [tok]);
  const { result } = useJob<{ totals: Float64Array }>(lm, ids ? { kind: 'scores', texts: ids } : null, 'web', 0);
  const dups = useMemo(() => exactDuplicates(WEB_PAGES.map((p) => p.text)), []);
  const rows = WEB_PAGES.map((p, i) => {
    const bits = result ? result.totals[i] / Math.LN2 / Math.max(1, p.text.length - (tok?.text(ids![i][0]).length ?? 1)) : NaN;
    const m = { words: words(p.text).length, sentences: sentenceLineShare(p.text), repeat: repeatedTrigramShare(p.text), alpha: alphabeticShare(p.text), bits };
    const reasons: string[] = [];
    if (dedupe && dups.has(i)) reasons.push('duplicate');
    if (m.words < minWords) reasons.push('too short');
    if (m.sentences < minSentences) reasons.push('few sentence endings');
    if (m.repeat > maxRepeat) reasons.push('repetitive');
    if (m.alpha < minAlpha) reasons.push('few real words');
    if (maxBits < OFF && Number.isFinite(bits) && bits > maxBits) reasons.push('unlike the stories');
    return { p, m, reasons };
  });
  const kept = rows.filter((r) => !r.reasons.length);
  const byModelOnly = rows.filter((r) => r.reasons.length === 1 && r.reasons[0] === 'unlike the stories');

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>Sixteen made-up web pages. Kept pages are bright; removed ones are dimmed with the rules that removed them. The number on the right is the story model’s surprise in bits per character (lower means more like its training text).</Caption>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {rows.map(({ p, m, reasons }) => (
              <div key={p.id} className="rounded-md p-2" style={{ background: INK.panel, opacity: reasons.length ? 0.55 : 1, outline: reasons.length ? undefined : `1px solid ${INK.right}` }}>
                <div className="flex items-baseline justify-between gap-2 text-[11px]">
                  <span style={{ color: reasons.length ? INK.loss : INK.right }}>{reasons.length ? `removed: ${reasons.join(', ')}` : 'kept'}</span>
                  <span className="font-mono tabular-nums" style={{ color: INK.dim }}>{Number.isFinite(m.bits) ? m.bits.toFixed(2) : '…'}</span>
                </div>
                <div className="text-xs italic" style={{ color: INK.dim }}>{p.kind}</div>
                <p className="line-clamp-2 whitespace-pre-line font-mono text-[11px] leading-snug" style={{ color: INK.text }}>{p.text}</p>
              </div>
            ))}
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Fewest words allowed" value={minWords} min={0} max={60} step={5} onValueChange={setMinWords} />
          <LabeledSlider label="Lines ending like a sentence, at least" value={minSentences} min={0} max={1} step={0.1} onValueChange={setMinSentences} displayValue={`${Math.round(minSentences * 100)}%`} />
          <LabeledSlider label="Words in repeated phrases, at most" value={maxRepeat} min={0} max={1} step={0.05} onValueChange={setMaxRepeat} displayValue={`${Math.round(maxRepeat * 100)}%`} />
          <LabeledSlider label="Words with letters, at least" value={minAlpha} min={0} max={1} step={0.05} onValueChange={setMinAlpha} displayValue={`${Math.round(minAlpha * 100)}%`} />
          <LabeledSlider label="Model surprise, at most (bits per character)" value={maxBits} min={1} max={OFF} step={0.1} onValueChange={setMaxBits} displayValue={maxBits >= OFF ? 'off' : maxBits.toFixed(1)} />
          <div className="flex items-end">
            <ToggleButton pressed={dedupe} onPressedChange={setDedupe}>Remove exact copies</ToggleButton>
          </div>
        </div>
        <Settled lm={lm}>
          <DemoCallout>
            {`Kept ${kept.length} of ${rows.length}: ${kept.map((r) => r.p.kind).join('; ') || 'nothing'}.${
              byModelOnly.length
                ? ` The model-based filter alone removed ${byModelOnly.map((r) => r.p.kind).join('; ')}: the rules had no objection, but the text is unlike old stories. A filter trained on one kind of writing judges every other kind as worse.`
                : maxBits >= OFF
                  ? ' Move the last slider to add a filter that keeps only text the story model finds unsurprising.'
                  : ''
            }`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          The rules follow ones published for the C4 corpus (Colin Raffel and others, 2020) and Gopher’s MassiveText (Jack Rae and others, 2021), simplified. Real pipelines also remove near-copies, not only exact ones, filter by
          language, remove personal information, and increasingly score pages with a trained classifier. Every threshold is a choice about what text counts as good.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
