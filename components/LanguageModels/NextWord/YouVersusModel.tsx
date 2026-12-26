'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { softmax } from '@/lib/language-models/model';
import { topIndices } from '@/lib/language-models/sampling';
import { UNSEEN } from '@/lib/language-models/data/unseen';
import { Board, Caption, ModelGate, ProbBars, TextField, probText } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

const START = 6;
const letters = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

/**
 * Claude Shannon's 1951 experiment, against a machine: reveal a story the model never saw one word at a time, guess
 * each next word, and compare with the model's first choice and the probability it gave the real word.
 */
export function YouVersusModel() {
  const lm = useLM('story');
  const [which, setWhich] = useState(0);
  const [shown, setShown] = useState(START);
  const [guess, setGuess] = useState('');
  const [log, setLog] = useState<{ you: boolean | null; model: boolean; p: number }[]>([]);
  const tok = lm.tokenizer;
  const passage = UNSEEN[which];
  const words = useMemo(() => passage.text.split(' '), [passage]);
  // Where each word's tokens start: text is cut into pieces at spaces, so the tokens of the first k words are a prefix.
  const starts = useMemo(() => (tok ? words.map((_, k) => tok.encode(words.slice(0, k).join(' ')).length) : []), [tok, words]);
  const all = useMemo(() => (tok ? tok.encode(passage.text) : []), [tok, passage]);
  const { result: lossRes } = useJob<{ losses: Float32Array }>(lm, all.length ? { kind: 'losses', ids: all } : null, `l${which}`, 0);
  const context = all.slice(0, starts[shown] ?? 0);
  const { result } = useJob<{ logits: Float32Array }>(lm, context.length ? { kind: 'next', ids: context.slice(-128) } : null, `n${which}-${shown}`, 0);
  const p = useMemo(() => (result ? softmax(result.logits) : null), [result]);
  const done = shown >= words.length;
  const nextWord = done ? '' : words[shown];
  const firstToken = !done && tok ? tok.encode(' ' + nextWord)[0] : -1;
  const wordProb = (k: number) => {
    if (!lossRes || k < 1 || k >= words.length) return NaN;
    const a = starts[k];
    const b = k + 1 < words.length ? starts[k + 1] : all.length;
    let s = 0;
    for (let j = a; j < b; j++) s += lossRes.losses[j - 1];
    return Math.exp(-s);
  };
  const reveal = (you: boolean | null) => {
    if (done || !p) return;
    const modelTop = topIndices(p, 1)[0];
    setLog((l) => [...l, { you, model: modelTop === firstToken, p: wordProb(shown) }]);
    setShown((s) => s + 1);
    setGuess('');
  };
  const check = () => reveal(letters(guess) !== '' && letters(guess) === letters(nextWord));
  const reset = (w: number) => {
    setWhich(w);
    setShown(START);
    setLog([]);
    setGuess('');
  };
  const tried = log.filter((x) => x.you !== null);
  const youHits = tried.filter((x) => x.you).length;
  const modelHits = log.filter((x) => x.model).length;
  const bitsPerWord = log.length ? log.reduce((s, x) => s - Math.log2(Math.max(1e-12, x.p)), 0) / log.length : NaN;
  const last = log[log.length - 1];
  const rows = tok && p ? topIndices(p, 5).map((id) => ({ id, text: tok.text(id), p: p[id] })) : [];

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>
            From {passage.book} ({passage.by}), which the model never saw in training. Words revealed so far:
          </Caption>
          <p className="font-serif text-base leading-relaxed" style={{ color: INK.text }}>
            {words.slice(0, shown).map((w, k) => (
              <span key={k} style={{ color: k >= START && log[k - START] ? (log[k - START].model ? INK.right : INK.text) : INK.dim }}>
                {w}{' '}
              </span>
            ))}
            {!done && <span style={{ color: INK.picked }}>▁▁▁</span>}
          </p>
          {!done && (
            <>
              <Caption>The model’s five most likely first tokens for the hidden word (it can see only the words above):</Caption>
              <ProbBars rows={rows} label="The model's guesses for the hidden word" />
            </>
          )}
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup aria-label="Passage" value={which} onValueChange={reset} options={UNSEEN.slice(0, 5).map((u, i) => ({ value: i, label: `Passage ${i + 1}` }))} />
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <TextField className="min-w-40 flex-1" label="Your guess for the next word" value={guess} onChange={setGuess} maxLength={30} mono={false} />
          <ActionButton primary onClick={check} disabled={done || !p || !guess.trim()}>Check</ActionButton>
          <ActionButton onClick={() => reveal(null)} disabled={done || !p}>Just reveal</ActionButton>
        </form>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={tried.length ? `${youHits} of ${tried.length}` : '–'} label="your exact guesses" tone="amber" />
          <DemoStat value={log.length ? `${modelHits} of ${log.length}` : '–'} label="model’s first choice right" tone="cyan" />
          <DemoStat value={Number.isFinite(bitsPerWord) ? bitsPerWord.toFixed(1) : '–'} label="model’s surprise, bits per word" />
        </div>
        <DemoCallout>
          {!last
            ? 'Type what you think comes next and press Check, or just reveal it. Words the model’s first choice got right turn green.'
            : done
              ? `Done: you guessed ${youHits} of ${tried.length} you tried, the model’s first choice was right for ${modelHits} of ${log.length}. On average it gave the real words ${bitsPerWord.toFixed(1)} bits of surprise each, as if picking among about ${Math.round(2 ** bitsPerWord)} equally likely words.`
              : `The real word was “${words[shown - 1]}”. The model gave it ${probText(last.p)} before seeing it${last.model ? ', and it was its first choice' : ''}.${last.you === true ? ' You got it too.' : last.you === false ? ' Your guess was different.' : ''}`}
        </DemoCallout>
        <DemoNote>
          “First choice right” counts the model’s most likely first token, which may be the start of a longer word. The probability for a whole word multiplies the probabilities of its tokens. Your guesses stay on this device.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
