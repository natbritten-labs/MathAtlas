'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { UNSEEN } from '@/lib/language-models/data/unseen';
import { Board, Caption, ModelGate, TextArea, TokenStrip, bits, Settled } from '../shared/Kit';
import { INK, heat } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

function shuffleWords(text: string, seed: number): string {
  const w = text.split(' ');
  const r = makeRandom(seed);
  for (let i = w.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [w[i], w[j]] = [w[j], w[i]];
  }
  return w.join(' ');
}

const mean = (a?: Float32Array) => (a && a.length ? bits(a.reduce((s, x) => s + x, 0) / a.length) : NaN);

/**
 * Two ways to take order away: shuffle the words, or keep them but leave out the position vectors that tell the
 * model where each token sits. Each is scored in bits per token on the same text.
 */
export function OrderMatters() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const [text, setText] = useState(UNSEEN[2].text);
  const [seed, setSeed] = useState(1);
  const [view, setView] = useState<'order' | 'shuffled'>('order');
  const [positions, setPositions] = useState(true);
  const shuffled = useMemo(() => shuffleWords(text, seed), [text, seed]);
  const a = useMemo(() => (tok ? tok.encode(text).slice(0, 128) : []), [tok, text]);
  const b = useMemo(() => (tok ? tok.encode(shuffled).slice(0, 128) : []), [tok, shuffled]);
  type R = { losses: Float32Array };
  const r1 = useJob<R>(lm, a.length > 1 ? { kind: 'losses', ids: a } : null, `a${a.join(',')}`, 150).result;
  const r2 = useJob<R>(lm, a.length > 1 ? { kind: 'losses', ids: a, noPositions: true } : null, `an${a.join(',')}`, 150).result;
  const r3 = useJob<R>(lm, b.length > 1 ? { kind: 'losses', ids: b } : null, `b${b.join(',')}`, 150).result;
  const r4 = useJob<R>(lm, b.length > 1 ? { kind: 'losses', ids: b, noPositions: true } : null, `bn${b.join(',')}`, 150).result;
  const cells = [
    [mean(r1?.losses), mean(r2?.losses)],
    [mean(r3?.losses), mean(r4?.losses)],
  ];
  const shown = view === 'order' ? (positions ? r1 : r2) : positions ? r3 : r4;
  const ids = view === 'order' ? a : b;
  const ready = cells.flat().every(Number.isFinite);
  const cell = (v: number, on: boolean) => (
    <td className="px-2 py-1.5 text-right font-mono tabular-nums" style={{ background: on ? 'rgba(253,224,71,0.18)' : undefined, color: INK.text }}>
      {Number.isFinite(v) ? v.toFixed(2) : '…'}
    </td>
  );

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>Average surprise in bits per token (lower is better), for the four combinations. Your current view is highlighted.</Caption>
          <table className="w-full max-w-md text-sm" style={{ color: INK.dim }}>
            <thead>
              <tr>
                <th />
                <th className="px-2 py-1 text-right font-normal">with position vectors</th>
                <th className="px-2 py-1 text-right font-normal">without</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th className="px-2 py-1 text-left font-normal">words in order</th>
                {cell(cells[0][0], view === 'order' && positions)}
                {cell(cells[0][1], view === 'order' && !positions)}
              </tr>
              <tr>
                <th className="px-2 py-1 text-left font-normal">words shuffled</th>
                {cell(cells[1][0], view === 'shuffled' && positions)}
                {cell(cells[1][1], view === 'shuffled' && !positions)}
              </tr>
            </tbody>
          </table>
          <Caption>Each token shaded by the model’s surprise at it, in your current view: dark is expected, bright is surprising.</Caption>
          {tok && shown && <TokenStrip tokens={ids.map((i) => tok.text(i))} fill={(i) => (i === 0 ? undefined : heat(Math.min(1, bits(shown.losses[i - 1]) / 14), 350))} label="The text shaded by surprise" size="sm" />}
        </Board>
      </ModelGate>
      <DemoControls>
        <TextArea label="Text (up to 128 tokens are used; stays on this device)" value={text} onChange={setText} rows={3} maxLength={700} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={view === 'shuffled'} onPressedChange={(p) => setView(p ? 'shuffled' : 'order')}>{view === 'shuffled' ? 'Showing shuffled words' : 'Shuffle the words'}</ToggleButton>
          <ToggleButton pressed={!positions} onPressedChange={(p) => setPositions(!p)}>{positions ? 'Remove the position vectors' : 'Position vectors removed'}</ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Shuffle differently</ActionButton>
        </div>
        <Settled lm={lm} empty={a.length < 4 && 'Type a sentence of a few words to begin.'}>
          <DemoCallout>
            {!ready
              ? 'Scoring the four versions…'
              : `In order with positions: ${cells[0][0].toFixed(2)} bits per token. Shuffling the words costs ${(cells[1][0] - cells[0][0]).toFixed(2)} bits per token, because the same words in the wrong order are much less likely text. Removing the position vectors from the unshuffled text costs ${(cells[0][1] - cells[0][0]).toFixed(2)}: this model learned to rely on them.${cells[0][1] < cells[1][0] ? ' Even without them it still prefers the real order, since each token can only see earlier tokens and that alone leaks some information about where it is.' : ''}`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Removing the vectors from a model that was trained with them is a harsh test: the model never learned to work without them. Adi Haviv and colleagues (2022) found that language models trained from the start with no position
          information at all learn to infer positions, through the causal mask, and do almost as well.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
