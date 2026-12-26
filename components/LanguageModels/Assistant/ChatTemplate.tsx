'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { chatText } from '@/lib/language-models/data/chat';
import { Board, Caption, Key, ModelGate, TextField, TokenStrip, shown, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

/**
 * A chat is one long text to the model. The template marks whose turn it is; in training, the loss is counted only
 * on the assistant's turns. Shown here with the plain template of this module's fine-tuning demo.
 */
export function ChatTemplate() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [user1, setUser1] = useState('What colour is the sea?');
  const [reply1, setReply1] = useState('The sea is blue.');
  const [user2, setUser2] = useState('Tell me a story about a whale.');
  const text = chatText(user1, reply1) + chatText(user2);
  const ids = useMemo(() => (tok ? tok.encode(text) : []), [tok, text]);
  // Which tokens are the assistant's: those after the first "Assistant:" and up to the next line break.
  const owner = useMemo(() => {
    if (!tok) return [];
    const firstPrompt = tok.encode(chatText(user1)).length;
    const firstFull = tok.encode(chatText(user1, reply1)).length;
    return ids.map((_, i) => (i >= firstPrompt && i < firstFull ? 'assistant' : 'user'));
  }, [tok, ids, user1, reply1]);
  const gen = useJob<{ samples: { ids: number[] }[] }>(lm, ids.length ? { kind: 'generate', ids, steps: 40, decoding: { temperature: 0 }, seed: 1 } : null, ids.join(','), 250).result;
  const cont = gen && tok ? tok.decode(gen.samples[0].ids) : '';
  const writesUser = /User:/.test(cont);
  const counted = owner.filter((o) => o === 'assistant').length;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>The conversation as the model receives it: one stream of {ids.length} tokens. Green tokens are the assistant’s, the only ones the loss counts in fine-tuning; the rest is context.</Caption>
          {tok && <TokenStrip tokens={ids.map((i) => tok.text(i))} size="sm" label="The conversation as tokens" fill={(i) => (owner[i] === 'assistant' ? 'rgba(163,230,53,0.4)' : undefined)} />}
          <Caption>What the original story model, never fine-tuned, writes next:</Caption>
          <p className="break-words font-mono text-xs" style={{ color: INK.attention }}>{gen ? shown(cont) : '…'}</p>
          <Key items={[[INK.right, 'assistant tokens (loss counted)'], [INK.token, 'everything else (loss not counted)'], [INK.attention, 'the untuned model’s continuation']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="User" value={user1} onChange={setUser1} maxLength={120} mono={false} />
        <TextField label="Assistant" value={reply1} onChange={setReply1} maxLength={160} mono={false} />
        <TextField label="User again (the model writes the reply)" value={user2} onChange={setUser2} maxLength={120} mono={false} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ids.length} label="tokens in the conversation" />
          <DemoStat value={counted} label="tokens the loss would count" tone="emerald" />
        </div>
        <Settled lm={lm}>
          <DemoCallout>
            {!gen
              ? 'Reading the conversation…'
              : writesUser
                ? 'The untuned model does not know it is meant to be the assistant: it has written a “User:” line of its own, carrying on the whole document. Fine-tuning teaches it to stop at the end of its turn.'
                : 'The untuned model has carried on the text, but nothing makes it answer as the assistant or stop at the end of its turn; it treats the conversation as one more document to continue.'}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Real chat models mark turns with special tokens that never appear in ordinary text, and usually begin with a system message the user does not see. Everything typed here stays on this device. To the model, a chat is
          still a document it continues; the assistant is a role it has been trained to play.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
