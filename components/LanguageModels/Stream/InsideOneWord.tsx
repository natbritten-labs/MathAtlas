'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { Board, Caption, Key, ModelGate, TextField, TokenStrip, plain, probText, shown } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

export interface TraceResult {
  ids: number[];
  attention: Float32Array;
  lensIds: Int32Array;
  lensProbs: Float32Array;
  lensTarget: Float32Array;
  norms: Float32Array;
  finalTop: Int32Array;
  contributions: { heads: Float32Array; mlps: Float32Array; embed: number; target: number; logit: number };
  next: { ids: Int32Array; probs: Float32Array; entropy: number };
  loss: Float32Array;
}

const TOP = 5;

/**
 * The showpiece of the residual stream: one token's vector read out after every layer with the model's own final
 * layer (the "logit lens"), so the guess can be watched forming. Heads can be switched off to see the guess change.
 */
export function InsideOneWord() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 4;
  const H = lm.info?.config.heads ?? 5;
  const [text, setText] = useState('Once upon a time there lived a king and a queen who had no');
  const [off, setOff] = useState<number[]>([]);
  const ids = useMemo(() => (tok ? tok.encode(text).slice(-64) : []), [tok, text]);
  const T = ids.length;
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => setPick(null), [text]);
  const t = pick !== null && pick < T ? pick : T - 1;
  const key = `${ids.join(',')}|${off.join(',')}`;
  const { result } = useJob<TraceResult>(lm, T ? { kind: 'trace', ids, ablate: off, top: TOP } : null, key, 150);
  const base = useJob<TraceResult>(lm, T && off.length ? { kind: 'trace', ids, top: TOP } : null, `base${ids.join(',')}`, 150).result;
  const r = result && result.lensIds.length === (L + 1) * T * TOP ? result : null;
  const ref = off.length ? (base && base.finalTop.length === T ? base : null) : r;
  const finalId = r ? r.finalTop[t] : -1;
  const lens = (l: number) =>
    r
      ? Array.from({ length: TOP }, (_, k) => ({ id: r.lensIds[(l * T + t) * TOP + k], p: r.lensProbs[(l * T + t) * TOP + k] }))
      : [];
  const firstLayer = r ? Array.from({ length: L + 1 }, (_, l) => l).find((l) => r.lensIds[(l * T + t) * TOP] === finalId) ?? L : L;
  const name = (id: number) => (tok ? `“${plain(tok.text(id)).trim() || plain(tok.text(id))}”` : '');
  const stage = (l: number) => (l === 0 ? 'token + position' : `after layer ${l}`);
  const toggle = (i: number) => setOff((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i].sort((a, b) => a - b)));
  const actual = t + 1 < T ? ids[t + 1] : null;
  const before = ref ? ref.finalTop[t] : -1;

  return (
    <DemoFrame>
      <ModelGate lm={lm}>
        <Board>
          <Caption>Tap a token to look inside it (outlined yellow). Below, its vector is read out after each layer with the model’s final layer, as if the model stopped there.</Caption>
          {tok && <TokenStrip tokens={ids.map((i) => tok.text(i))} picked={t} onPick={setPick} label="Your text; press a token to look inside it" size="sm" />}
          <div className="space-y-1.5">
            {Array.from({ length: L + 1 }, (_, l) => L - l).map((l) => {
              const rows = lens(l);
              const pFinal = r ? r.lensTarget[l * T + t] : 0;
              return (
                <div key={l} className="flex items-center gap-2 rounded-md px-2 py-1.5" style={{ background: INK.panel }}>
                  <span className="w-20 shrink-0 text-[11px] leading-tight sm:w-28" style={{ color: INK.stream }}>
                    {stage(l)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-wrap gap-1">
                    {rows.map(({ id, p }, k) => (
                      <span
                        key={k}
                        className="inline-flex items-baseline gap-1 rounded px-1 font-mono text-xs"
                        style={{ background: id === finalId ? 'rgba(34,211,238,0.25)' : 'rgba(148,163,184,0.1)', color: id === finalId ? INK.predict : INK.text, opacity: k === 0 ? 1 : 0.85 }}
                      >
                        {shown(tok?.text(id) ?? '')}
                        <span className="text-[10px]" style={{ color: INK.dim }}>{probText(p)}</span>
                      </span>
                    ))}
                  </span>
                  <span className="hidden w-24 shrink-0 sm:block" aria-hidden>
                    <span className="block h-2 rounded-sm" style={{ width: `${Math.max(2, 100 * pFinal)}%`, background: INK.predict }} />
                  </span>
                </div>
              );
            })}
          </div>
          <Key items={[[INK.predict, `the final guess, ${finalId >= 0 ? name(finalId) : '…'}, wherever it appears (bar: its probability at that stage)`], [INK.stream, 'stage of the stream']]} />
          <Caption>Switch heads off (layer by row, head by column) to see what the guess depends on.</Caption>
          <div className="inline-grid gap-1" style={{ gridTemplateColumns: `auto repeat(${H}, minmax(0, 1fr))` }} role="group" aria-label="Heads, press to switch off or on">
            {Array.from({ length: L }, (_, l) => (
              <React.Fragment key={l}>
                <span className="pr-1 text-[11px]" style={{ color: INK.dim }}>layer {l + 1}</span>
                {Array.from({ length: H }, (_, h) => {
                  const i = l * H + h;
                  const isOff = off.includes(i);
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => toggle(i)}
                      aria-pressed={isOff}
                      aria-label={`Layer ${l + 1} head ${h + 1}, ${isOff ? 'off; press to switch on' : 'on; press to switch off'}`}
                      className="h-7 min-w-9 rounded text-[11px] focus-visible:outline-2 focus-visible:outline-yellow-300"
                      style={{ background: isOff ? 'rgba(148,163,184,0.08)' : 'rgba(251,191,36,0.35)', color: isOff ? INK.dim : INK.text, textDecoration: isOff ? 'line-through' : undefined }}
                    >
                      {h + 1}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Text (stays on this device)" value={text} onChange={setText} maxLength={400} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setOff([])} disabled={!off.length}>All heads on</ActionButton>
          <ActionButton onClick={() => setOff(Array.from({ length: H }, (_, h) => h))}>Switch off layer 1</ActionButton>
          <ActionButton onClick={() => setOff(Array.from({ length: L * H }, (_, i) => i))}>Switch off every head</ActionButton>
        </div>
        <DemoCallout>
          {!r || !tok
            ? 'Reading the stream…'
            : off.length === L * H
              ? `With every head off, no token can read any other: each position sees only itself. The guess after ${name(ids[t])} becomes ${name(finalId)}, what usually follows that token on its own, whatever came before.`
              : `${t === T - 1 ? 'After your last token' : `At ${name(ids[t])}`} the model’s guess is ${name(finalId)} (${probText(r.next && t === T - 1 ? r.next.probs[0] : r.lensProbs[(L * T + t) * TOP])}). ${firstLayer === 0 ? 'It is already the top reading of the token’s own vector, before any layer: a guess this token makes on its own.' : `It first becomes the top reading ${stage(firstLayer)}; ${firstLayer === L ? 'only the last layer settles it.' : 'later layers sharpen it.'}`}${off.length && ref ? (before === finalId ? ` With ${off.length} ${off.length === 1 ? 'head' : 'heads'} off the guess is unchanged.` : ` Switching off ${off.length} ${off.length === 1 ? 'head' : 'heads'} changed it from ${name(before)}.`) : ''}${actual !== null ? ` The text actually continues with ${name(actual)}.` : ''}`}
        </DemoCallout>
        <DemoNote>
          Reading the middle of the stream with the final layer, the “logit lens”, was suggested in 2020 by a blogger writing as nostalgebraist. It is a rough instrument: middle layers were never trained to be read this way, and later
          work fits a separate reader for each layer (the “tuned lens”, Belrose and others, 2023). Switching off a head here means removing what it writes; its attention is still computed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
