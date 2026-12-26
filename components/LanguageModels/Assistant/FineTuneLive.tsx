'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { CHAT_TEST, CHAT_TRAIN, chatText } from '@/lib/language-models/data/chat';
import type { Example } from '@/lib/language-models/live';
import { STATS, Board, Caption, ModelGate, shown, useInView } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { useLiveRun, useSelfRunning } from '../shared/useLiveRun';
import { WhereText } from '../Training/TrainOne';

const STEPS = 80;
const EVERY = 10;
const REPLY = 32;

/** The reply up to the end of its line. */
const firstLine = (s: string) => {
  const i = s.indexOf('\n');
  return i < 0 ? s : s.slice(0, i);
};

/**
 * The story model, which can only continue text, fine-tuned on this page on 24 short conversations. The loss counts
 * only the assistant's words (switchable), and only the top two of four layers are trained, to keep it quick.
 */
export function FineTuneLive() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [maskUser, setMaskUser] = useState(true);
  const run = useLiveRun();
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const examples: Example[] = useMemo(() => {
    if (!tok) return [];
    return CHAT_TRAIN.map(({ user, assistant }) => {
      const ids = tok.encode(chatText(user, assistant));
      const start = tok.encode(chatText(user)).length;
      return { ids, mask: ids.slice(1).map((_, t) => (!maskUser || t + 1 >= start ? 1 : 0)) };
    });
  }, [tok, maskUser]);
  const prompts = useMemo(() => (tok ? CHAT_TEST.map((u) => tok.encode(chatText(u))) : []), [tok]);
  const before = useJob<{ outputs: number[][] }>(lm, prompts.length ? { kind: 'many', prompts, steps: REPLY, decoding: { temperature: 0 }, seed: 7 } : null, 'before', 0).result;
  const last = run.reports[run.reports.length - 1];
  const step = last?.step ?? 0;
  const asked = useRef(-1);
  useEffect(() => {
    if (!last || !prompts.length) return;
    const due = Math.floor(last.step / EVERY) * EVERY;
    if (due > asked.current && (due > 0 || last.done)) {
      asked.current = due;
      prompts.forEach((p, i) => run.requestSample(p, REPLY, 0, `${i}`, 0));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last, prompts]);
  const start = () => {
    if (!lm.info || !examples.length) return;
    asked.current = -1;
    run.start(
      { config: lm.info.config, examples, batch: 4, seed: 2, settings: { learningRate: 1e-3, clip: 1 }, warmup: 5, trainFrom: 2, maxSteps: STEPS },
      '/models/story.bin',
    );
  };
  useSelfRunning([run], visible, before && examples.length ? start : null);
  // Changing what the loss counts starts again from the story model.
  const begunWith = useRef(maskUser);
  useEffect(() => {
    if (begunWith.current === maskUser) return;
    begunWith.current = maskUser;
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maskUser]);
  const loss = last ? last.loss / Math.LN2 : NaN;
  const decode = (ids?: number[]) => (tok && ids ? firstLine(tok.decode(ids)) : '');
  const nowAnswers = CHAT_TEST.map((_, i) => run.samples[`${i}`]);
  const copied = nowAnswers.filter((a) => a && CHAT_TRAIN.some((c) => decode(a).trim().startsWith(c.assistant.slice(0, 24)))).length;
  const formatted = nowAnswers.filter((a) => a && /^ \S/.test(decode(a)) && !/User:/.test(tok ? tok.decode(a) : '')).length;

  return (
    <DemoFrame>
      <div ref={ref}>
        <ModelGate lm={lm}>
          <Board>
            <Caption>Four requests the model never trains on. Under each one, “before” is the original story model’s reply and “after” the reply after fine-tuning so far (step {step}).</Caption>
            <div className="space-y-2">
              {CHAT_TEST.map((u, i) => (
                <div key={u} className="rounded-md p-2 font-mono text-xs break-all" style={{ background: INK.panel }}>
                  <div style={{ color: INK.token }}>User: {u}</div>
                  <div style={{ color: INK.dim }}>
                    before: <span style={{ color: INK.text }}>{before && tok ? shown(tok.decode(before.outputs[i])).slice(0, 90) : '…'}</span>
                  </div>
                  <div style={{ color: INK.dim }}>
                    after: <span style={{ color: INK.right }}>{nowAnswers[i] ? shown(decode(nowAnswers[i])) : step ? '…' : '(starting…)'}</span>
                  </div>
                </div>
              ))}
            </div>
          </Board>
        </ModelGate>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {run.status === 'running' ? (
            <ActionButton primary onClick={run.pause}>Pause</ActionButton>
          ) : run.status === 'paused' ? (
            <ActionButton primary onClick={run.resume}>Carry on</ActionButton>
          ) : (
            <ActionButton primary onClick={start} disabled={!examples.length}>{run.status === 'done' ? 'Fine-tune again' : 'Fine-tune'}</ActionButton>
          )}
          <ToggleButton pressed={maskUser} onPressedChange={setMaskUser} disabled={run.status === 'starting'}>Learn only the assistant’s words</ToggleButton>
        </div>
        <div className={STATS}>
          <DemoStat value={`${step} / ${STEPS}`} label="training steps" />
          <DemoStat value={Number.isFinite(loss) ? loss.toFixed(2) : '–'} label={`bits per ${maskUser ? 'assistant ' : ''}token, recent batches`} tone="cyan" />
          <DemoStat value={CHAT_TRAIN.length} label="example conversations" />
        </div>
        <DemoCallout>
          {run.status === 'error'
            ? `Fine-tuning stopped: ${run.error}.`
            : !step
              ? 'Before fine-tuning, the story model treats the conversation as the start of a story: it carries on with whatever text seems likely, which is rarely an answer. Fine-tuning is starting.'
              : `After ${step} steps on ${CHAT_TRAIN.length} conversations, ${formatted} of the 4 new requests get a one-line reply in the trained style. ${copied ? `${copied} of them ${copied === 1 ? 'copies' : 'copy'} the start of a training reply word for word: with only ${CHAT_TRAIN.length} examples the model is starting to memorise them rather than generalise. ` : ''}It has learned the shape of an answer, not new facts: read the replies and check whether they are true.${run.status === 'done' ? '' : ' Training continues…'}`}
        </DemoCallout>
        <DemoNote>
          Only the top two of the four layers are trained, starting from the story model’s numbers, with the loss counted {maskUser ? 'only on the assistant’s words, so the model is not taught to write the user’s part' : 'on every token, the user’s words included'}.
          Replies take the top token each time; the faint ↵ marks a new line. <WhereText where={run.where} />
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
