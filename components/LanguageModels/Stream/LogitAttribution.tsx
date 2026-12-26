'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { Board, Caption, Key, ModelGate, TextField, plain, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import type { TraceResult } from './InsideOneWord';

interface Piece {
  key: string;
  label: string;
  value: number;
  colour: string;
  head?: number;
}

/**
 * The final score (logit) of the model's top guess is a sum: the final layer is linear once its normalisation is
 * fixed, and the stream is a sum of what the embedding and each head and MLP wrote. Each bar is one writer's share.
 * Pressing a head's bar switches it off for real, to compare its direct share with its total effect.
 */
export function LogitAttribution() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 4;
  const H = lm.info?.config.heads ?? 5;
  const V = lm.info?.config.vocab ?? 1024;
  const [text, setText] = useState('The little bird sang so sweetly that the king opened the');
  const [chosen, setChosen] = useState<number | null>(null);
  const ids = useMemo(() => (tok ? tok.encode(text).slice(-64) : []), [tok, text]);
  const { result } = useJob<TraceResult>(lm, ids.length ? { kind: 'trace', ids, top: 1 } : null, ids.join(','), 150);
  const c = result?.contributions;
  const head = chosen !== null && chosen < L * H ? chosen : null;
  const ablated = useJob<{ logits: Float32Array }>(lm, ids.length && head !== null ? { kind: 'next', ids, ablate: [head] } : null, `${ids.join(',')}|${head}`, 100).result;
  const pieces: Piece[] = useMemo(() => {
    if (!c) return [];
    const out: Piece[] = [{ key: 'e', label: 'token + position', value: c.embed, colour: INK.token }];
    for (let l = 0; l < L; l++) {
      for (let h = 0; h < H; h++) out.push({ key: `h${l}.${h}`, label: `layer ${l + 1} head ${h + 1}`, value: c.heads[l * H + h], colour: INK.attention, head: l * H + h });
      out.push({ key: `m${l}`, label: `layer ${l + 1} MLP`, value: c.mlps[l], colour: INK.mlp });
    }
    return out;
  }, [c, L, H]);
  const sum = pieces.reduce((s, p) => s + p.value, 0);
  const span = Math.max(1e-6, ...pieces.map((p) => Math.abs(p.value)));
  const top = [...pieces].sort((a, b) => b.value - a.value)[0];
  const target = c?.target ?? -1;
  const name = (id: number) => (tok && id >= 0 ? `“${plain(tok.text(id)).trim() || plain(tok.text(id))}”` : '…');
  const newLogit = ablated && ablated.logits.length === V ? ablated.logits[target] : NaN;
  const direct = head !== null && c ? c.heads[head] : NaN;
  const total = c && Number.isFinite(newLogit) ? c.logit - newLogit : NaN;
  const sel = pieces.find((p) => p.head === head);

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>
            How much each part of the model adds to the final score of the guess {name(target)} after your last token. Bars to the right push the guess up, to the left push it down. Press a head’s bar to switch that head off.
          </Caption>
          <div className="space-y-0.5" role="list" aria-label={`Contributions to the score of ${name(target)}`}>
            {pieces.map((p) => {
              const wPct = (50 * Math.abs(p.value)) / span;
              const row = (
                <>
                  <span className="w-28 shrink-0 text-left text-[11px] sm:w-36" style={{ color: p.head === head && head !== null ? INK.picked : INK.dim }}>{p.label}</span>
                  <span className="relative h-3 flex-1">
                    <span className="absolute inset-y-0 left-1/2 w-px" style={{ background: INK.axis }} />
                    <span className="absolute inset-y-0 rounded-sm" style={{ background: p.colour, opacity: p.head === head && head !== null ? 1 : 0.8, width: `${wPct}%`, left: p.value >= 0 ? '50%' : `${50 - wPct}%` }} />
                  </span>
                  <span className="w-12 shrink-0 text-right font-mono text-[11px] tabular-nums" style={{ color: INK.text }}>{p.value >= 0 ? '+' : '−'}{Math.abs(p.value).toFixed(2)}</span>
                </>
              );
              return p.head !== undefined ? (
                <div key={p.key} role="listitem">
                <button type="button" className="flex w-full items-center gap-2 rounded px-1 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-yellow-300" onClick={() => setChosen(p.head === head ? null : p.head!)} aria-pressed={p.head === head} aria-label={`${p.label}: ${p.value.toFixed(2)}. Press to switch it off.`}>
                  {row}
                </button>
                </div>
              ) : (
                <div key={p.key} role="listitem" className="flex items-center gap-2 px-1">
                  {row}
                </div>
              );
            })}
          </div>
          <Key items={[[INK.token, 'the token and position vectors'], [INK.attention, 'an attention head'], [INK.mlp, 'an MLP'], [INK.picked, 'switched off']]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Text (stays on this device)" value={text} onChange={setText} maxLength={400} />
        <Settled lm={lm} empty={!ids.length && 'Type a few words to begin.'}>
          <DemoCallout>
            {!c
              ? 'Adding up the parts…'
              : `The ${pieces.length} bars add up to ${sum.toFixed(2)}, and the model’s score for ${name(target)} is ${c.logit.toFixed(2)}: the split is exact. The biggest single push comes from ${top.label} (+${top.value.toFixed(2)}).${
                  sel && Number.isFinite(total)
                    ? ` Switching off ${sel.label} ${Math.abs(total) < 0.005 ? 'leaves the score as it was' : `${total > 0 ? 'lowers' : 'raises'} the score by ${Math.abs(total).toFixed(2)}`}, against a direct share of ${(Math.abs(direct) < 0.005 ? 0 : direct).toFixed(2)}. ${Math.abs(total - direct) < 0.25 ? 'Here the two nearly agree: little of what this head writes is reused later.' : 'They differ because later parts of the model read what this head wrote and react to its absence, so a head’s direct share is not its whole effect.'}`
                    : ' Press a head’s bar to test its share by switching it off.'
                }`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          The split holds the final normalisation’s scale fixed at its actual value, which makes the last layer linear. Only differences between scores affect the probabilities, so a part that pushes every token up equally changes
          nothing, however long its bar.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
