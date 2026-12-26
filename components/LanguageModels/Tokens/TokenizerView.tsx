'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { normalize } from '@/lib/language-models/tokenizer';
import { Board, Caption, ModelGate, TextArea, TokenStrip, plain } from '../shared/Kit';
import { useLM } from '../shared/useLM';

const EXAMPLES = [
  'The Queen of Hearts, she made some tarts, all on a summer day.',
  'Unbelievably, the antidisestablishmentarian rhinoceros sneezed.',
  'In 1865 it cost 3,742 pounds and 19 shillings.',
  'How many times does the letter r appear in strawberry?',
];

/** Your own text as the model sees it: a list of token numbers. */
export function TokenizerView() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [text, setText] = useState(EXAMPLES[0]);
  const [view, setView] = useState<'text' | 'ids'>('text');
  const clean = useMemo(() => normalize(text), [text]);
  const ids = useMemo(() => (tok ? tok.encode(text) : []), [tok, text]);
  const words = clean.split(/\s+/).filter(Boolean).length;
  const perToken = ids.length ? clean.length / ids.length : 0;
  const pieces = useMemo(() => {
    if (!tok) return { split: [] as string[], whole: 0 };
    const counts = new Map<string, number>();
    clean.split(/(?=\s)/).forEach((w) => {
      const n = tok.encode(w).length;
      if (w.trim() && n > 1) counts.set(w.trim(), n);
    });
    return { split: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w, n]) => `“${w}” (${n})`), whole: words - counts.size };
  }, [tok, clean, words]);
  const lost = text.length > 0 && clean.length < text.replace(/\s+/g, ' ').trim().length - 2;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the vocabulary">
        <Board>
          <Caption>{view === 'text' ? 'Each chip is one token. A dot is a space, which usually travels with the word after it.' : 'The same tokens as the model receives them: one number each, from 0 to 1,023.'}</Caption>
          {tok && <TokenStrip tokens={ids.map((i) => tok.text(i))} label="Your text as tokens" below={view === 'ids' ? (i) => ids[i] : undefined} />}
        </Board>
      </ModelGate>
      <DemoControls>
        <TextArea label="Type or paste any text (it stays on this device)" value={text} onChange={setText} rows={2} maxLength={1500} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Show" value={view} onValueChange={setView} options={[{ value: 'text', label: 'Token text' }, { value: 'ids', label: 'Token numbers' }]} />
          {EXAMPLES.map((e, i) => (
            <ActionButton key={i} onClick={() => setText(e)}>Example {i + 1}</ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={clean.length} label="characters" />
          <DemoStat value={ids.length} label="tokens" tone="blue" />
          <DemoStat value={perToken ? perToken.toFixed(2) : '–'} label="characters per token" />
        </div>
        <DemoCallout>
          {!tok || !ids.length
            ? 'Type something to see its tokens.'
            : /\d/.test(clean)
              ? `Numbers are cut into single digits here, so “1865” is four tokens and arithmetic has to work digit by digit. Large models’ vocabularies differ: some keep up to three digits together.`
              : /strawberry/i.test(clean)
                ? `“strawberry” reaches the model as ${tok.encode(' strawberry').map((i) => `“${plain(tok.text(i))}”`).join(' + ')}. The model never sees the letters inside a token, only its number, which is one reason counting letters is surprisingly hard for language models.`
                : pieces.split.length
                  ? `${pieces.whole} of your ${words} words are single tokens. Rarer words are built from pieces: ${pieces.split.join(', ')}. Nothing is ever out of vocabulary, because every single character is a token too.`
                  : `Every word here is a single token: common words in this model’s old storybooks get their own entry. Try a rare or invented word.`}
          {lost ? ' Some characters you typed are outside this model’s alphabet and were dropped or replaced.' : ''}
        </DemoCallout>
        <DemoNote>
          This model’s vocabulary has 1,024 tokens: 75 single characters and 949 merged pieces learned from its training books. GPT-2 (2019) used 50,257 tokens and Llama 3 (2024) about 128,000; the same text takes fewer tokens with a
          bigger vocabulary.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
