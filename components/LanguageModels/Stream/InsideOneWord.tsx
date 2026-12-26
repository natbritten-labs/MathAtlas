'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { Board, Caption, Ink, ModelGate, ProbBars, TextField, plain, probText, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { ArcStrip } from './ArcStrip';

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
const MOST = 64;
const sentence = (s: string) => s[0].toUpperCase() + s.slice(1);
const EXAMPLES = ['The princess was so beautiful that the prince fell in', 'They lived happily ever', 'Peter said to Wendy, “Come and play,” but Wendy only looked at', 'She was very tired, so she lay down and fell fast'];

/**
 * One word's whole journey: the reader's text as tokens, what each head reads from it, the guess after every layer
 * (the "logit lens"), and the next word chosen. Heads can be switched off to see the guess change.
 */
export function InsideOneWord() {
  const lm = useLM('story');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 4;
  const H = lm.info?.config.heads ?? 5;
  const [text, setText] = useState(EXAMPLES[0]);
  const [added, setAdded] = useState<number[]>([]);
  const [off, setOff] = useState<number[]>([]);
  const [chosen, setHead] = useState<number | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  // How many layers have been shown while stepping through; null shows them all.
  const [playing, setPlaying] = useState<number | null>(null);
  const typed = useMemo(() => (tok ? tok.encode(text) : []), [tok, text]);
  const all = useMemo(() => [...typed, ...added], [typed, added]);
  const ids = useMemo(() => all.slice(-MOST), [all]);
  const T = ids.length;
  const seq = ids.join(',');
  useEffect(() => setPick(null), [seq]);
  const t = pick !== null && pick < T ? pick : T - 1;
  const { result, error } = useJob<TraceResult>(lm, T ? { kind: 'trace', ids, ablate: off, top: TOP } : null, `${seq}|${off.join(',')}`, 120);
  const needs = useJob<{ target: number; p: number; without: Float32Array }>(lm, T ? { kind: 'needs', ids, position: t } : null, `needs${seq}|${t}`, 400, true).result;
  const r = result && result.ids.length === T && result.ids.every((x, i) => x === ids[i]) ? result : null;

  useEffect(() => {
    if (playing === null) return;
    if (playing > L) {
      setPlaying(null);
      return;
    }
    // Show the head with the most to look at in each layer as the layer runs.
    if (playing > 0 && r) {
      let best = (playing - 1) * H;
      let most = -1;
      for (let h = 0; h < H; h++) {
        let m = 0;
        for (let s = 0; s < t; s++) m = Math.max(m, r.attention[(((playing - 1) * H + h) * T + t) * T + s]);
        if (m > most) [most, best] = [m, (playing - 1) * H + h];
      }
      setHead(best);
    }
    const timer = setTimeout(() => setPlaying((p) => (p === null ? null : p + 1)), 1100);
    return () => clearTimeout(timer);
    // Only the step matters: a new text stops the walk through setPlaying(null).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  // The head whose removal hurts the guess most; its arcs are shown until the reader picks another.
  const key = needs ? Array.from(needs.without).reduce((b, p, k, a) => (p < a[b] ? k : b), 0) : -1;
  const head = chosen ?? (key >= 0 ? key : (L - 1) * H);
  const at = (k: number, s: number) => (r && s <= t ? r.attention[(k * T + t) * T + s] : 0);
  const name = (id: number | undefined) => (tok && id !== undefined && id >= 0 ? `“${plain(tok.text(id)).trim() || plain(tok.text(id))}”` : '…');
  const final = r ? r.finalTop[t] : -1;
  const lens = (l: number) => (r ? { id: r.lensIds[(l * T + t) * TOP], p: r.lensProbs[(l * T + t) * TOP], target: r.lensTarget[l * T + t] } : null);
  const settled = r ? Array.from({ length: L + 1 }, (_, l) => l).find((l) => Array.from({ length: L + 1 - l }, (_, k) => r.lensIds[((l + k) * T + t) * TOP]).every((id) => id === final)) ?? L : L;
  const looks = (k: number) => {
    let best = 0;
    for (let s = 1; s <= t; s++) if (at(k, s) > at(k, best)) best = s;
    return { s: best, w: at(k, best) };
  };
  const rows = r && tok ? Array.from({ length: TOP }, (_, k) => ({ id: r.lensIds[(L * T + t) * TOP + k], text: tok.text(r.lensIds[(L * T + t) * TOP + k]), p: r.lensProbs[(L * T + t) * TOP + k] })) : [];
  const here = looks(head);
  const toggle = (k: number) => setOff((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k].sort((a, b) => a - b)));
  const label = (k: number) => `layer ${Math.floor(k / H) + 1} head ${(k % H) + 1}`;
  const change = (s: string) => {
    setHead(null);
    setText(s);
    setAdded([]);
    setPlaying(null);
  };
  const last = t === T - 1;
  const seen = (l: number) => playing === null || l <= playing;

  const message = error
    ? `The model could not run: ${error}.`
    : !T
      ? text.trim()
        ? 'Nothing is left of that text: this small model knows only the letters, digits and punctuation of plain English. Type a few English words.'
        : 'Type a few words to follow them through the model.'
      : !r || !tok
        ? 'Running the model…'
        : off.length === L * H
          ? `With every head off, no word can see any other. After ${name(ids[t])} the model now expects ${name(final)}, whatever came before it.`
          : off.length && needs
            ? needs.target === final
              ? `With ${off.length === 1 ? label(off[0]) : `${off.length} heads`} off, the guess is still ${name(final)}, now at ${probText(rows[0].p)} instead of ${probText(needs.p)}.`
              : `With ${off.length === 1 ? label(off[0]) : `${off.length} heads`} off, the guess changes from ${name(needs.target)} to ${name(final)}.`
            : `${last ? 'Next' : `After ${name(ids[t])}`} the model expects ${name(final)}, at ${probText(rows[0].p)}. ${
                settled === 0 ? 'That is already the reading of the word’s own vector, before any layer has run.' : settled === L ? `Read out one layer earlier the top guess was still ${name(lens(L - 1)?.id)}: the last layer settles it.` : `The guess settles after layer ${settled}, and later layers only change how sure it is.`
              }${key >= 0 && needs ? ` It leans most on ${label(key)}: with that head off, ${name(needs.target)} ${needs.without[key] < 0.8 * needs.p ? 'drops' : 'only slips'} to ${probText(needs.without[key])}.` : ''}`;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the story model (1.5 MB)">
        <Board>
          {tok && T > 0 ? (
            <>
              <Caption>
                {all.length > MOST ? `The last ${MOST} tokens of your text. ` : ''}Your text as the model gets it, in tokens. The arcs show where <Ink c={INK.attention}>{label(head)}</Ink> looks from the token outlined in <Ink c={INK.picked}>yellow</Ink>. Press any token to stand there.
              </Caption>
              <ArcStrip tokens={ids.map((id) => tok.text(id))} picked={t} onPick={setPick} weight={(s) => (off.includes(head) ? 0 : at(head, s))} extra={added.map((_, k) => T - added.length + k)} label="Your text as tokens; press one to look inside it" />
              <p className="text-xs" style={{ color: INK.attention }}>
                {off.includes(head) ? `${sentence(label(head))} is off: it adds nothing.` : r ? `${sentence(label(head))} gives ${Math.round(100 * here.w)}% of its attention to ${here.s === t ? 'this token itself' : name(ids[here.s])}.` : '…'}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Caption>Down the layers. Each row runs {H} heads, then shows the guess the model would make if it stopped there.</Caption>
                <button type="button" onClick={() => setPlaying(playing === null ? 0 : null)} className="min-h-9 rounded-md border px-3 py-1 text-xs focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ borderColor: INK.stream, color: INK.text }}>
                  {playing === null ? '▶ Watch it run' : 'Show it all'}
                </button>
              </div>
              <div className="space-y-1.5">
                {Array.from({ length: L + 1 }, (_, l) => {
                  const g = seen(l) ? lens(l) : null;
                  return (
                    <div key={l} className="rounded-md px-2 py-2 transition-opacity" style={{ background: INK.panel, opacity: seen(l) ? 1 : 0.25, boxShadow: playing === l ? `inset 0 0 0 1px ${INK.stream}` : undefined }}>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="w-24 shrink-0" style={{ color: INK.stream }}>{l === 0 ? 'the word alone' : `after layer ${l}`}</span>
                        <span className="w-24 shrink-0 truncate font-mono text-sm" style={{ color: g && g.id === final ? INK.predict : INK.text }}>{g ? name(g.id) : '…'}</span>
                        <span className="relative h-2.5 flex-1 overflow-hidden rounded-sm" style={{ background: 'rgba(148,163,184,0.12)' }}>
                          <span className="absolute inset-y-0 left-0" style={{ width: `${g ? Math.max(0.5, 100 * g.target) : 0}%`, background: INK.predict }} />
                        </span>
                        <span className="w-12 shrink-0 text-right font-mono tabular-nums" style={{ color: INK.predict }}>{g ? probText(g.target) : ''}</span>
                      </div>
                      {l > 0 && (
                        <div className="mt-1.5 grid gap-1" style={{ gridTemplateColumns: `repeat(${H}, minmax(0, 1fr))` }}>
                          {Array.from({ length: H }, (_, h) => {
                            const k = (l - 1) * H + h;
                            const isOff = off.includes(k);
                            const look = looks(k);
                            return (
                              <button
                                key={h}
                                type="button"
                                onClick={() => setHead(k)}
                                aria-pressed={k === head}
                                aria-label={`${label(k)}${isOff ? ', off' : `, ${Math.round(100 * look.w)}% on ${name(ids[look.s])}`}. Press to see its arcs.`}
                                className="min-h-10 min-w-0 rounded px-1 py-1 text-center leading-tight focus-visible:outline-2 focus-visible:outline-yellow-300"
                                style={{ background: isOff ? 'transparent' : `rgba(251, 191, 36, ${(0.08 + 0.5 * look.w).toFixed(2)})`, border: `1px ${isOff ? 'dashed' : 'solid'} ${k === head ? INK.picked : isOff ? INK.loss : 'transparent'}`, color: isOff ? INK.loss : INK.text }}
                              >
                                <span className="block text-[10px]" style={{ color: isOff ? INK.loss : INK.dim }}>head {h + 1}</span>
                                <span className="block truncate font-mono text-[11px]">{isOff ? 'off' : !r ? '…' : look.s === t ? 'itself' : plain(tok.text(ids[look.s])).trim() || '·'}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <Caption>
                The bars and percentages follow the final guess, <Ink c={INK.predict}>{name(final)}</Ink>. Each head shows the token it looks at most; press it to see its arcs.
              </Caption>
              <Caption>{last ? 'What comes next. Press one to add it and go round again.' : `What the model expected after ${name(ids[t])}${tok ? `; the text goes on with ${name(ids[t + 1])}` : ''}.`}</Caption>
              <ProbBars rows={rows} max={1} onPick={last ? (id) => { setAdded((a) => [...a, id]); setPlaying(null); } : undefined} label="The most likely next tokens" />
            </>
          ) : (
            <p className="py-10 text-center text-sm" style={{ color: INK.dim }}>{message}</p>
          )}
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Your text (stays on this device)" value={text} onChange={change} maxLength={400} mono={false} />
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e, k) => (
            <ActionButton key={e} onClick={() => change(e)} disabled={text === e && !added.length}>Example {k + 1}</ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => toggle(head)} disabled={!T}>{off.includes(head) ? `Switch ${label(head)} back on` : `Switch off ${label(head)}`}</ActionButton>
          <ActionButton onClick={() => { setHead(key); setOff([key]); }} disabled={key < 0 || (off.length === 1 && off[0] === key)}>Switch off the head it needs most</ActionButton>
          <ActionButton onClick={() => setOff(Array.from({ length: L * H }, (_, i) => i))} disabled={off.length === L * H}>All heads off</ActionButton>
          <ActionButton onClick={() => setOff([])} disabled={!off.length}>All heads on</ActionButton>
        </div>
        <Settled lm={lm}>
          <DemoCallout>{message}</DemoCallout>
        </Settled>
        <DemoNote>
          Every arc and number comes from running our small model on your text. Reading the middle of the model with its final layer is called the logit lens, suggested in 2020 by a blogger writing as nostalgebraist. It is a rough instrument,
          since the middle layers were never trained to be read this way; the tuned lens (Belrose and others, 2023) fits a separate reader for each layer. An arc shows where a head reads from, not what it makes of it: switching it off tests that.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
