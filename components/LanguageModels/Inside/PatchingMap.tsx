'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Board, Caption, Key, ModelGate, TextField, plain, shown, useSeen, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

interface Case {
  clean: string;
  corrupt: string;
  answer: string;
  foil: string;
}
const CASES: Record<string, Case> = {
  wood: { clean: 'The girl went into the wood, and in the wood', corrupt: 'The boy went into the wood, and in the wood', answer: 'she', foil: 'he' },
  fire: { clean: 'The old woman sat by the fire. Then the old', corrupt: 'The old man sat by the fire. Then the old', answer: 'woman', foil: 'man' },
  said: { clean: 'The little girl said that', corrupt: 'The little boy said that', answer: 'she', foil: 'he' },
  king: { clean: 'Once there was a king who had a little daughter, and the king loved his', corrupt: 'Once there was a king who had a little son, and the king loved his', answer: 'daughter', foil: 'son' },
};
type Preset = keyof typeof CASES | 'own';

interface PatchResult {
  restored: Float32Array;
  cleanDiff: number;
  corruptDiff: number;
}

/**
 * Activation patching: run the corrupted prompt, but copy in the clean prompt's stream at one position and one
 * layer, and measure how much of the clean answer comes back. Every cell of the map is one such run.
 */
export function PatchingMap() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 4;
  const [frame, seen] = useSeen();
  const [preset, setPreset] = useState<Preset>('wood');
  const [own, setOwn] = useState<Case>(CASES.wood);
  const c = preset === 'own' ? own : CASES[preset];
  const edit = (k: keyof Case) => (v: string) => {
    setOwn({ ...c, [k]: v });
    setPreset('own');
  };
  const enc = useMemo(() => {
    if (!tok) return null;
    const clean = tok.encode(c.clean);
    const corrupt = tok.encode(c.corrupt);
    const answer = tok.encode(' ' + c.answer.trim());
    const foil = tok.encode(' ' + c.foil.trim());
    let error: string | null = null;
    if (!clean.length || !corrupt.length) error = 'Write both prompts.';
    else if (clean.length !== corrupt.length) error = `The prompts must have the same number of tokens (now ${clean.length} and ${corrupt.length}): swap a word for one of the same length in tokens.`;
    else if (clean.length > 40) error = 'Keep the prompts to 40 tokens or fewer.';
    else if (!c.answer.trim() || !c.foil.trim()) error = 'Write both answers.';
    else if (answer.length !== 1 || foil.length !== 1) error = `Each answer must be a single token in this model’s vocabulary; ${answer.length !== 1 ? `“${c.answer.trim()}” is ${answer.length}` : `“${c.foil.trim()}” is ${foil.length}`}.`;
    else if (answer[0] === foil[0]) error = 'The two answers must differ.';
    return { clean, corrupt, target: answer[0], foil: foil[0], error };
  }, [tok, c]);
  const ok = enc && !enc.error;
  const { result, busy } = useJob<PatchResult>(lm, ok && seen ? { kind: 'patch', clean: enc.clean, corrupt: enc.corrupt, target: enc.target, foil: enc.foil } : null, ok && seen ? `${enc.clean}|${enc.corrupt}|${enc.target}|${enc.foil}` : '', 200);
  const T = enc?.clean.length ?? 0;
  const live = result && result.restored.length === L * T ? result : null;
  const changed = enc ? enc.clean.map((id, t) => id !== enc.corrupt[t]) : [];
  const piece = (id: number) => shown(plain(tok?.text(id) ?? ''));
  const word = (id: number) => plain(tok?.text(id) ?? '').trim();

  const argmax = (l: number) => {
    let b = 0;
    for (let t = 1; t < T; t++) if (live!.restored[l * T + t] > live!.restored[l * T + b]) b = t;
    return b;
  };
  const firstChanged = changed.indexOf(true);
  const changedCount = changed.filter(Boolean).length;
  const works = live && live.cleanDiff > 0 && live.corruptDiff < 0;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the story model">
        <Board boardRef={frame}>
          <Caption>
            Each row is a token of the prompt, each column a point in the model: the stream entering layer 1 to {L}. A cell’s colour is how much of the clean answer comes back when that one vector is copied from the clean run into
            the corrupted one.
          </Caption>
          {enc?.error ? (
            <p style={{ color: INK.loss }}>{enc.error}</p>
          ) : !live ? (
            <p className="flex min-h-40 items-center justify-center" style={{ color: INK.dim }} role="status">
              {busy ? `Running ${L * T + 2} forward passes…` : 'Waiting…'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="text-xs" aria-label="Share of the clean answer restored by patching each token at each layer">
                <thead>
                  <tr>
                    <th className="pr-2 text-left font-normal" style={{ color: INK.dim }}>
                      token
                    </th>
                    {Array.from({ length: L }, (_, l) => (
                      <th key={l} className="w-14 px-0.5 text-center font-normal" style={{ color: INK.dim }}>
                        into L{l + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {enc!.clean.map((id, t) => (
                    <tr key={t}>
                      <td className="whitespace-pre pr-2 font-mono" style={{ color: changed[t] ? INK.picked : INK.text }}>
                        {piece(id)}
                        {changed[t] ? <span style={{ color: INK.dim }}> / {piece(enc!.corrupt[t])}</span> : null}
                      </td>
                      {Array.from({ length: L }, (_, l) => {
                        const v = live.restored[l * T + t];
                        const a = Math.max(0, Math.min(1, v));
                        return (
                          <td key={l} className="px-0.5 py-px">
                            <span className="block rounded-sm py-0.5 text-center font-mono tabular-nums" style={{ background: v < 0 ? `rgba(251,113,133,${Math.min(0.8, -v).toFixed(2)})` : `rgba(34,211,238,${(0.85 * a).toFixed(2)})`, color: a > 0.5 ? '#0a0a1a' : INK.dim }}>
                              {Math.abs(v) < 0.05 ? '·' : `${Math.round(100 * v)}%`}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Key items={[[INK.predict, 'clean answer restored'], [INK.loss, 'pushed further the wrong way'], [INK.picked, 'the token that differs (clean / corrupted)']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <OptionGroup
          aria-label="Example"
          value={preset}
          onValueChange={(v) => {
            setPreset(v);
            if (v !== 'own') setOwn(CASES[v]);
          }}
          options={[
            { value: 'wood', label: 'girl or boy' },
            { value: 'fire', label: 'woman or man' },
            { value: 'said', label: 'said that' },
            { value: 'king', label: 'daughter or son' },
            { value: 'own', label: 'Your own' },
          ]}
        />
        <TextField label="Clean prompt (stays on this device)" value={c.clean} onChange={edit('clean')} maxLength={240} mono={false} />
        <TextField label="Corrupted prompt" value={c.corrupt} onChange={edit('corrupt')} maxLength={240} mono={false} />
        <div className="grid grid-cols-2 gap-2">
          <TextField label="Clean answer" value={c.answer} onChange={edit('answer')} maxLength={20} />
          <TextField label="Corrupted answer" value={c.foil} onChange={edit('foil')} maxLength={20} />
        </div>
        <Settled lm={lm}>
          <DemoCallout>
            {enc?.error
              ? 'Fix the prompts to draw the map.'
              : !live
                ? 'Patching…'
                : `The model prefers “${c.answer.trim()}” over “${c.foil.trim()}” by ${live.cleanDiff.toFixed(1)} in score on the clean prompt, and by ${live.corruptDiff.toFixed(1)} on the corrupted one${works ? '' : ', so it does not really switch between them; try another pair'}. ${
                  works
                    ? `Entering layer 1 the difference lives only where the prompts differ${changedCount === 1 ? `, at “${word(enc!.clean[firstChanged])}”, where patching restores ${Math.round(100 * live.restored[firstChanged])}%` : ''}. Entering layer ${L}, the most decisive position is “${word(enc!.clean[argmax(L - 1)])}” (${Math.round(100 * live.restored[(L - 1) * T + argmax(L - 1)])}%)${
                        argmax(L - 1) === T - 1 ? ': by then attention has carried the information to the last token, where the next word is chosen.' : '.'
                      }`
                    : ''
                }`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          100% means the patched run gives the clean prompt’s preference; 0% means patching that vector changed nothing. Kevin Meng and colleagues (2022) used this method, which they called causal tracing, to locate where models
          recall facts; Fred Zhang and Neel Nanda (2024) showed that the choice of corruption and of measure can change the picture.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
