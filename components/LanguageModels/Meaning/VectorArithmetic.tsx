'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { nearest, row } from '@/lib/language-models/vectors';
import { Board, Caption, ModelGate, ProbBars, TextField, plain } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { findToken } from './EmbeddingMap';

const PRESETS: readonly [string, string, string][] = [
  ['father', 'man', 'woman'],
  ['his', 'he', 'she'],
  ['went', 'go', 'come'],
  ['son', 'boy', 'girl'],
];

/**
 * Word2vec-style arithmetic on the model's token vectors: A − B + C, then the tokens pointing most nearly the same
 * way. The control is the same search from C alone: if the answer is just C's neighbour, the arithmetic added nothing.
 */
export function VectorArithmetic() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const width = lm.info?.config.width ?? 160;
  const { result } = useJob<{ wte: Float32Array }>(lm, { kind: 'tables' }, 'tables', 0);
  const [words, setWords] = useState<[string, string, string]>([...PRESETS[0]]);
  const ids = tok ? words.map((w) => findToken(tok, w)) : [];
  const ok = ids.length === 3 && ids.every((i) => i !== undefined);
  const out = useMemo(() => {
    if (!result || !ok) return null;
    const [a, b, c] = ids as number[];
    const va = row(result.wte, width, a);
    const vb = row(result.wte, width, b);
    const vc = row(result.wte, width, c);
    const q = va.map((x, j) => x - vb[j] + vc[j]);
    const ex = new Set([a, b, c]);
    return { mixed: nearest(result.wte, width, q, 8, ex), alone: nearest(result.wte, width, vc, 8, ex) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, ok, ids.join(','), width]);
  const set = (i: number, t: string) => setWords((w) => w.map((x, j) => (j === i ? t : x)) as [string, string, string]);
  const top = out && tok ? plain(tok.text(out.mixed[0].id)).trim() : '';
  const aloneTop = out && tok ? plain(tok.text(out.alone[0].id)).trim() : '';
  const missing = words.filter((_, i) => ids[i] === undefined);

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Caption>
                Nearest to <span style={{ color: INK.picked }}>{words[0]} − {words[1]} + {words[2]}</span>:
              </Caption>
              {out && tok && <ProbBars rows={out.mixed.map((n) => ({ id: n.id, text: tok.text(n.id), p: Math.max(0, n.similarity) }))} colour={INK.stream} max={1} label="Nearest tokens to the sum" />}
            </div>
            <div>
              <Caption>Control: nearest to {words[2]} alone:</Caption>
              {out && tok && <ProbBars rows={out.alone.map((n) => ({ id: n.id, text: tok.text(n.id), p: Math.max(0, n.similarity) }))} colour={INK.faint} max={1} label="Nearest tokens to the third word alone" />}
            </div>
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <div className="grid grid-cols-3 gap-2">
          <TextField label="A" value={words[0]} onChange={(t) => set(0, t)} maxLength={20} mono={false} />
          <TextField label="minus B" value={words[1]} onChange={(t) => set(1, t)} maxLength={20} mono={false} />
          <TextField label="plus C" value={words[2]} onChange={(t) => set(2, t)} maxLength={20} mono={false} />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p, i) => (
            <ActionButton key={i} onClick={() => setWords([...p])}>{`${p[0]} − ${p[1]} + ${p[2]}`}</ActionButton>
          ))}
        </div>
        <DemoCallout>
          {words.some((w) => !w.trim())
            ? 'Fill in all three words.'
            : missing.length
            ? `${missing.map((m) => `“${m}”`).join(' and ')} ${missing.length > 1 ? 'are' : 'is'} not a single token in this model’s vocabulary. Try common words from old stories.`
            : !out
              ? 'Loading the token vectors…'
              : top === aloneTop
                ? `The top answer, “${top}”, is also the nearest token to “${words[2]}” by itself, so here the subtraction added little. In a model this small, many analogies fail like this.`
                : `The top answer is “${top}”, while “${words[2]}” alone is nearest to “${aloneTop}”: subtracting ${words[1]} and adding ${words[0]} moved the search somewhere new. Whether it is the answer you expected is a fair test of how much structure the vectors hold.`}
        </DemoCallout>
        <DemoNote>
          Bars show cosine similarity. Famous analogies such as king − man + woman ≈ queen were found with word2vec (Tomáš Mikolov and colleagues, 2013), trained on billions of words; Tal Linzen (2016) and others showed that many reported
          successes partly come from the nearest neighbour of a single input, which is why the control column is here.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
