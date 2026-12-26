'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { headPatterns, type HeadPattern } from '@/lib/language-models/heads';
import { Board, Caption, Grid, ModelGate, TextField, TokenStrip, useWidth, Settled } from '../shared/Kit';
import { INK, heat } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

const LABEL: Record<HeadPattern, string> = {
  previous: 'previous token',
  first: 'first token',
  self: 'itself',
  broad: 'spread out',
  other: 'mixed',
};

/**
 * Every head of every layer on the reader's sentence at once. Each square is a head's attention pattern: row t shows
 * where token t looks, so everything above the diagonal is empty (no looking ahead). Heads are labelled by measuring
 * their pattern, not by hand.
 */
export function AllHeads() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 4;
  const H = lm.info?.config.heads ?? 5;
  const [text, setText] = useState('Alice looked at the rabbit, and the rabbit looked at Alice, and then the rabbit ran away.');
  const [open, setOpen] = useState<[number, number]>([0, 0]);
  const ids = useMemo(() => (tok ? tok.encode(text).slice(0, 48) : []), [tok, text]);
  const T = ids.length;
  const { result } = useJob<{ attention: Float32Array }>(lm, T ? { kind: 'trace', ids, top: 1 } : null, ids.join(','), 150);
  const att = result && result.attention.length === L * H * T * T ? result.attention : null;
  const patterns = useMemo(() => (att ? headPatterns(att, L, H, T) : []), [att, L, H, T]);
  const [box, width] = useWidth<HTMLDivElement>(600);
  const cell = Math.max(1, ((width - 8 * (H - 1)) / H / Math.max(1, T)));
  const big = Math.max(4, Math.min(22, (width - 8) / Math.max(1, T)));
  const [l0, h0] = open;
  const at = (l: number, h: number, r: number, c: number) => (att ? att[((l * H + h) * T + r) * T + c] : 0);
  const sel = patterns[l0 * H + h0];
  const [row, setRow] = useState<number | null>(null);
  const r = row !== null && row < T ? row : T - 1;
  const counts = patterns.reduce<Record<string, number>>((acc, p) => ((acc[p.kind] = (acc[p.kind] ?? 0) + 1), acc), {});

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>All {L * H} heads, one row of squares per layer. Brighter means more attention. Press a square to open it below.</Caption>
          <div ref={box} className="space-y-2">
            {Array.from({ length: L }, (_, l) => (
              <div key={l} className="flex gap-2">
                {Array.from({ length: H }, (_, h) => {
                  const p = patterns[l * H + h];
                  const on = l === l0 && h === h0;
                  return (
                    <button key={h} type="button" onClick={() => setOpen([l, h])} className="flex flex-col items-center rounded focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ outline: on ? `2px solid ${INK.picked}` : undefined, outlineOffset: 2 }} aria-label={`Layer ${l + 1}, head ${h + 1}: ${p ? LABEL[p.kind] : ''}. Press to open.`} aria-pressed={on}>
                      <Grid rows={T} columns={T} cell={cell} gap={0} colour={(rr, cc) => (cc > rr ? INK.background : heat(Math.sqrt(at(l, h, rr, cc)), 45))} label={`Attention pattern of layer ${l + 1}, head ${h + 1}`} />
                      <span className="mt-0.5 text-[10px] leading-none" style={{ color: INK.dim }}>{l + 1}.{h + 1}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <Caption>
            Layer {l0 + 1}, head {h0 + 1}{sel ? `: labelled “${LABEL[sel.kind]}”` : ''}. Tap a token to see where it looks.
          </Caption>
          {tok && <TokenStrip tokens={ids.map((i) => tok.text(i))} picked={r} onPick={setRow} fill={(c) => (c > r ? 'rgba(148,163,184,0.06)' : heat(Math.sqrt(at(l0, h0, r, c)), 45))} label="Your sentence coloured by the open head's attention" size="sm" />}
          <div className="overflow-x-auto">
            <Grid rows={T} columns={T} cell={big} colour={(rr, cc) => (cc > rr ? INK.background : rr === r ? heat(Math.sqrt(at(l0, h0, rr, cc)), 55) : heat(Math.sqrt(at(l0, h0, rr, cc)), 45))} label={`Attention pattern of layer ${l0 + 1}, head ${h0 + 1}, larger`} onPick={(rr) => setRow(rr)} />
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Your sentence (up to 48 tokens; stays on this device)" value={text} onChange={setText} maxLength={260} mono={false} />
        <Settled lm={lm} empty={T < 3 && 'Type a sentence of a few words to begin.'}>
          <DemoCallout>
            {!patterns.length
              ? tok && !T
                ? 'Type a sentence to see the patterns.'
                : 'Running the model…'
              : `On this sentence: ${Object.entries(counts).map(([k, n]) => `${n} ${n === 1 ? 'head is' : 'heads are'} labelled “${LABEL[k as HeadPattern]}”`).join(', ')}. ${sel ? `The open head puts ${(100 * sel.previous).toFixed(0)}% of its weight one token back on average, ${(100 * sel.first).toFixed(0)}% on the first token and ${(100 * sel.self).toFixed(0)}% on the token itself.` : ''}`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          Labels come from measuring each pattern: the average weight on the previous token, the first token and the token itself, and how spread out the weights are. Brightness is drawn on a square-root scale so weak attention stays
          visible. A head’s pattern on one sentence is a clue to its job, not proof of it: the last demo on this page tests what attention weights can tell you.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
