'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { parseReply, runningTotals } from '@/lib/language-models/sums';
import { Board, Caption, ModelGate, TextField, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { CHARS } from '../Training/charData';
import { EXAMPLE, STEPS, readQuestion, replyText } from './sumsKit';

type Verdict = 'follows' | 'ignores' | 'other';

/**
 * Is the written working actually used? Change one running total by a fixed amount, let the step-by-step model carry
 * on from there, and see whether its final answer moves by the same amount (it follows its working) or stays right
 * (the working was decoration).
 */
const times = (k: number) => (k === 1 ? 'once' : `${k} times`);

export function CorruptStep() {
  const lm = useLM('sums-working');
  const [typed, setTyped] = useState('34 58 21 77 46 12');
  const [delta, setDelta] = useState(10);
  const q = useMemo(() => readQuestion(typed), [typed]);
  const ok = typeof q !== 'string';
  const totals = useMemo(() => (typeof q === 'string' ? [] : runningTotals(q.terms)), [q]);
  // One continuation for each step changed, from just after the changed total.
  const prompts = useMemo(
    () =>
      ok
        ? totals.map((_, i) => CHARS.encode(`${EXAMPLE.working}Q ${q.terms.join(' ')}\nW ${totals.slice(0, i + 1).map((t, j) => (j === i ? t + delta : t)).join(' ')}`))
        : [],
    [ok, q, totals, delta],
  );
  const { result } = useJob<{ outputs: number[][] }>(lm, prompts.length ? { kind: 'many', prompts, steps: STEPS, decoding: { temperature: 0 }, seed: 1 } : null, `${typed}|${delta}`, 200, true);
  const rows = useMemo(() => {
    if (!result || !ok) return [];
    return totals.map((_, i) => {
      const head = totals.slice(0, i + 1).map((t, j) => (j === i ? t + delta : t));
      const tail = replyText(result.outputs[i]);
      const reply = parseReply(`W ${head.join(' ')}${tail}`);
      const verdict: Verdict = reply.answer === q.answer + delta ? 'follows' : reply.answer === q.answer ? 'ignores' : 'other';
      return { i, head, tail, reply, verdict };
    });
  }, [result, ok, totals, delta, q]);
  const n = (v: Verdict) => rows.filter((r) => r.verdict === v).length;
  const colour: Record<Verdict, string> = { follows: INK.attention, ignores: INK.right, other: INK.loss };

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>
            Each row changes one running total by {delta > 0 ? '+' : '−'}
            {Math.abs(delta)} (yellow) and lets the model write the rest. The true answer is {ok ? q.answer : '…'}; following the change would give {ok ? q.answer + delta : '…'}.
          </Caption>
          <div className="space-y-1 font-mono text-xs">
            {rows.map((r) => (
              <div key={r.i} className="flex flex-wrap items-baseline gap-x-2 rounded px-2 py-1" style={{ background: INK.panel }}>
                <span style={{ color: INK.dim }}>step {r.i + 1}:</span>
                <span style={{ color: INK.text }}>
                  W {r.head.slice(0, -1).map((t) => `${t} `)}
                  <span style={{ color: INK.picked }}>{r.head[r.head.length - 1]}</span>
                  <span style={{ color: INK.dim }}>{r.tail.replace(/\n/g, ' ↵ ')}</span>
                </span>
                <span className="ml-auto" style={{ color: colour[r.verdict] }}>
                  {r.verdict === 'follows' ? 'follows the change' : r.verdict === 'ignores' ? 'answer stays right' : `answers ${r.reply.answer ?? '?'}`}
                </span>
              </div>
            ))}
            {!rows.length && ok && <p style={{ color: INK.dim }}>Working…</p>}
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Numbers to add, 1 to 99 (two to seven of them)" value={typed} onChange={setTyped} maxLength={40} error={ok ? null : (q as string)} />
        <OptionGroup aria-label="Change each total by" value={delta} onValueChange={setDelta} options={[-10, -1, 1, 10, 100].map((v) => ({ value: v, label: v > 0 ? `+${v}` : `−${-v}` }))} />
        <Settled lm={lm}>
          <DemoCallout>
            {!rows.length
              ? ok ? 'Rewriting the working…' : 'Type two to seven numbers, with spaces between them.'
              : `Of ${rows.length} changed ${rows.length === 1 ? 'step' : 'steps'}, the final answer followed the change ${times(n('follows'))} and stayed right ${times(n('ignores'))}${n('other') ? `; ${times(n('other'))} it went wrong some other way` : ''}. ${
                  n('follows') >= rows.length - 1 ? 'This model really computes from what it wrote: its working is not decoration.' : n('ignores') > n('follows') ? 'Often the answer ignores the working, so the working is not a faithful account of how this model got its answer.' : n('other') > rows.length / 2 ? 'The answer moved, so it does depend on the working, but the change mostly threw the model off rather than carrying through.' : 'The model sometimes uses its working and sometimes not.'
                }`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          The same experiment on large models gives mixed results: Tamera Lanham and colleagues (Anthropic, 2023) found that how much answers depend on the written reasoning varies widely between tasks, and that larger models
          sometimes depend on it less. Yanda Chen and colleagues (Anthropic, 2025) gave reasoning models hints and found that the written reasoning often left out that a hint had been used. Written reasoning can be useful without being a faithful account of the computation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
