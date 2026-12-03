'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fromUtf8, printable, utf8, xorBytes } from '@/lib/crypto/bytes';
import { cribDrag, ctrEncrypt, SECRET_MESSAGES } from '@/lib/crypto/modes';
import { freshSeed, randomBytes, randomInt, seededRng } from '@/lib/crypto/random';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { EveSees, HexLine } from './shared';

/**
 * Crib dragging. Two messages are encrypted with AES-CTR under the same key and the same nonce, so
 * the two keystreams are equal and c₁ ⊕ c₂ = m₁ ⊕ m₂. Eve slides a guessed word (the crib) along
 * that XOR: wherever the guess is right, the bytes underneath are the other message. Each placement
 * fills in both messages at once, because m₂ = x ⊕ m₁ position by position.
 */

const CRIB_LIMIT = 24;
/** A fragment counts as readable from this score up. */
const READABLE = 0.6;

interface Pair {
  m1: Uint8Array;
  m2: Uint8Array;
  c1: Uint8Array;
  c2: Uint8Array;
  nonce: Uint8Array;
  x: Uint8Array;
}

function makePair(seed: number): Pair {
  const rng = seededRng(seed);
  const i = randomInt(rng, SECRET_MESSAGES.length);
  const j = (i + 1 + randomInt(rng, SECRET_MESSAGES.length - 1)) % SECRET_MESSAGES.length;
  const key = randomBytes(rng, 16);
  const nonce = randomBytes(rng, 8);
  const m1 = utf8(SECRET_MESSAGES[i]);
  const m2 = utf8(SECRET_MESSAGES[j]);
  const c1 = ctrEncrypt(m1, key, nonce)!;
  const c2 = ctrEncrypt(m2, key, nonce)!;
  return { m1, m2, c1, c2, nonce, x: xorBytes(c1, c2) };
}

function bestOffset(x: Uint8Array, crib: string): number {
  const positions = cribDrag(x, utf8(crib));
  return positions.length ? positions.reduce((a, b) => (b.score > a.score ? b : a)).offset : 0;
}

const DEFAULT_CRIB = ' the ';
const DEFAULT_PAIR = makePair(1);
const DEFAULT_OFFSET = bestOffset(DEFAULT_PAIR.x, DEFAULT_CRIB);

export function CribPanel() {
  const [seed, setSeed] = useState(1);
  const pair = useMemo(() => (seed === 1 ? DEFAULT_PAIR : makePair(seed)), [seed]);
  const { x } = pair;
  const L = x.length;
  const [crib, setCrib] = useState(DEFAULT_CRIB);
  const deferredCrib = useDeferredValue(crib);
  const cribBytes = useMemo(() => utf8(deferredCrib).slice(0, L), [deferredCrib, L]);
  const [offsetRaw, setOffset] = useState(DEFAULT_OFFSET);
  const [inMessage, setInMessage] = useState<1 | 2>(1);
  /** Eve's reconstruction of message 1, byte by byte (message 2 follows from it). */
  const [guess, setGuess] = useState<(number | null)[]>(() => new Array(DEFAULT_PAIR.x.length).fill(null));
  const [showAnswer, setShowAnswer] = useState(false);

  const positions = useMemo(() => cribDrag(x, cribBytes), [x, cribBytes]);
  const maxOffset = Math.max(0, positions.length - 1);
  const offset = Math.min(offsetRaw, maxOffset);
  const current = positions[offset] ?? null;
  const nonAscii = /[^\x00-\x7f]/.test(deferredCrib);

  const newPair = () => {
    const s = freshSeed();
    const p = makePair(s);
    setSeed(s);
    setGuess(new Array(p.x.length).fill(null));
    setOffset(bestOffset(p.x, crib));
    setShowAnswer(false);
  };

  const place = () => {
    if (!current) return;
    setGuess((g) => {
      const next = g.slice(0, L);
      while (next.length < L) next.push(null);
      for (let k = 0; k < cribBytes.length; k++) {
        const p = offset + k;
        // The crib is in message `inMessage`; message 1 is either the crib or the fragment.
        next[p] = inMessage === 1 ? cribBytes[k] : current.fragment[k];
      }
      return next;
    });
  };

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const left = 34;
      const right = 10;
      const top = 22;
      const bottom = 22;
      const plotW = width - left - right;
      const plotH = height - top - bottom;
      label(ctx, 'how English the other message looks at each offset', left, 10, INK.text);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (const v of [0, 0.5, 1]) {
        const y = top + plotH * (1 - v);
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(left + plotW, y);
        ctx.stroke();
        label(ctx, `${Math.round(v * 100)}%`, left - 4, y, INK.dim, 'right');
      }
      const yT = top + plotH * (1 - READABLE);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = INK.measured;
      ctx.beginPath();
      ctx.moveTo(left, yT);
      ctx.lineTo(left + plotW, yT);
      ctx.stroke();
      ctx.setLineDash([]);
      if (positions.length === 0) {
        label(ctx, cribBytes.length === 0 ? 'type a guessed word below' : 'the guess is longer than the messages', left + plotW / 2, top + plotH / 2, INK.dim, 'center');
        return;
      }
      const slot = plotW / positions.length;
      positions.forEach((p, i) => {
        const h = Math.max(1.5, p.score * plotH);
        ctx.fillStyle = i === offset ? INK.changed : p.score >= READABLE ? INK.attack : 'rgba(148, 163, 184, 0.45)';
        ctx.fillRect(left + i * slot + slot * 0.15, top + plotH - h, Math.max(1, slot * 0.7), h);
      });
      const step = positions.length > 40 ? 10 : 5;
      for (let i = 0; i < positions.length; i += step) label(ctx, String(i), left + (i + 0.5) * slot, top + plotH + 11, INK.dim, 'center');
    },
    [positions, offset, cribBytes.length],
  );

  const pickFromChart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (positions.length === 0) return;
    const [px] = pointerPos(e);
    const width = e.currentTarget.getBoundingClientRect().width;
    const slot = (width - 44) / positions.length;
    setOffset(Math.max(0, Math.min(positions.length - 1, Math.floor((px - 34) / slot))));
  };

  // Message rows, in chunks of 16 so the two messages stay aligned when they wrap.
  const rows = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < L; i += 16) out.push(i);
    return out;
  }, [L]);
  const known = guess.slice(0, L).filter((g) => g !== null).length;
  const correct = guess.slice(0, L).filter((g, i) => g !== null && g === pair.m1[i]).length;

  const cell = (p: number, which: 1 | 2) => {
    const inWindow = current !== null && p >= offset && p < offset + cribBytes.length;
    const g = guess[p] ?? null;
    let byte: number | null = null;
    let colour: string = INK.dim;
    if (inWindow) {
      const k = p - offset;
      const cribHere = which === inMessage;
      byte = cribHere ? cribBytes[k] : current!.fragment[k];
      colour = INK.changed;
    } else if (g !== null) {
      byte = which === 1 ? g : g ^ x[p];
      colour = INK.attack;
    }
    const truth = which === 1 ? pair.m1[p] : pair.m2[p];
    const wrong = showAnswer && byte !== null && !inWindow && byte !== truth;
    return (
      <span key={p} className="inline-flex w-[1.05rem] flex-col items-center leading-tight">
        <span className="font-mono text-sm" style={{ color: wrong ? INK.muted : colour, textDecoration: wrong ? 'line-through' : undefined }}>
          {byte === null ? '·' : byte === 0x20 ? '␣' : printable(byte)}
        </span>
        {showAnswer && (
          <span className="font-mono text-[10px]" style={{ color: INK.plain }}>
            {truth === 0x20 ? ' ' : printable(truth)}
          </span>
        )}
      </span>
    );
  };

  return (
    <>
      <canvas
        ref={chartRef}
        className="h-[170px] w-full touch-none bg-background"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pickFromChart(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons) pickFromChart(e);
        }}
        role="img"
        aria-label="A bar for every offset of the guessed word, as tall as the other message looks like English there. Tap or drag to choose an offset."
      />
      <div className="space-y-2 overflow-x-auto p-4">
        {rows.map((start) => (
          <div key={start} className="flex flex-wrap gap-x-4 gap-y-1">
            <div>
              <div className="text-[10px] text-muted-foreground">
                message 1, bytes {start}–{Math.min(L, start + 16) - 1}
              </div>
              <div className="flex">{Array.from({ length: Math.min(16, L - start) }, (_, k) => cell(start + k, 1))}</div>
              <div className="mt-1 text-[10px] text-muted-foreground">message 2</div>
              <div className="flex">{Array.from({ length: Math.min(16, L - start) }, (_, k) => cell(start + k, 2))}</div>
            </div>
          </div>
        ))}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-[10rem] flex-1 text-xs text-muted-foreground">
            <span className="mb-1 block">Guessed word (the crib), spaces count</span>
            <input
              type="text"
              value={crib}
              maxLength={CRIB_LIMIT}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => setCrib(e.target.value.slice(0, CRIB_LIMIT))}
              className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            />
          </label>
          {[' the ', ' and ', 'meet ', ' at the ', ' tonight'].map((c) => (
            <ActionButton key={c} onClick={() => setCrib(c)}>
              {`“${c}”`}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider
          label="Offset"
          value={offset}
          displayValue={positions.length ? `${offset} of ${maxOffset}` : '—'}
          min={0}
          max={Math.max(1, maxOffset)}
          disabled={positions.length === 0}
          onValueChange={(v) => setOffset(Math.round(v))}
        />
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">The guess is in</span>
          <OptionGroup<1 | 2>
            aria-label="Which message the guess is in"
            options={[
              { value: 1, label: 'message 1' },
              { value: 2, label: 'message 2' },
            ]}
            value={inMessage}
            onValueChange={setInMessage}
          />
          <ActionButton primary onClick={place} disabled={!current}>
            Keep this placement
          </ActionButton>
          <ActionButton onClick={() => setGuess(new Array(L).fill(null))}>Clear</ActionButton>
          <ToggleButton pressed={showAnswer} onPressedChange={setShowAnswer}>
            Show the true messages
          </ToggleButton>
          <ActionButton onClick={newPair}>New pair of messages</ActionButton>
        </div>
        <EveSees>
          <HexLine name={<>c<sub>1</sub> =</>} bytes={pair.c1} colour={INK.cipher} />
          <HexLine name={<>c<sub>2</sub> =</>} bytes={pair.c2} colour={INK.cipher} />
          <HexLine name="nonce (sent with both) =" bytes={pair.nonce} colour={INK.public} />
          <HexLine name={<>c<sub>1</sub> ⊕ c<sub>2</sub> = m<sub>1</sub> ⊕ m<sub>2</sub> =</>} bytes={x} colour={INK.attack} />
        </EveSees>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={current ? `${Math.round(current.score * 100)}%` : '—'} label="English score of the fragment" tone={current && current.score >= READABLE ? 'rose' : undefined} />
          <DemoStat value={current ? `“${current.text}”` : '—'} label={`message ${inMessage === 1 ? 2 : 1} at this offset`} tone="amber" />
          <DemoStat value={`${known} of ${L}`} label="positions Eve has filled in" tone="rose" />
          <DemoStat value={showAnswer ? `${correct} of ${known}` : 'hidden'} label="of those, correct" />
        </div>
        <DemoCallout tone={current && current.score >= READABLE ? 'rose' : undefined}>
          {!current
            ? cribBytes.length === 0
              ? 'Type a word that might be in one of the messages.'
              : `The guess is ${cribBytes.length} bytes but the messages overlap for only ${L}.`
            : current.score >= READABLE
              ? `If “${fromUtf8(cribBytes)}” is in message ${inMessage} at offset ${offset}, message ${inMessage === 1 ? 2 : 1} reads “${current.text}” there: that looks like English, so the guess is probably right. Keep it, then extend the fragment by guessing the next word.`
              : `At offset ${offset} the other message would read “${current.text}”, which does not look like English: probably the wrong place. Drag along the bars and look for a tall one.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.changed}>the guess and what it reveals</Key>
          <Key colour={INK.attack}>bytes Eve has kept (␣ is a space)</Key>
          <Key colour={INK.plain}>true messages (shown on request)</Key>
          <Key colour={INK.measured} dashed>
            readable threshold
          </Key>
        </Legend>
        <DemoNote>
          Both messages were encrypted with AES-128 in CTR mode with the same key and nonce, so the keystream cancels in c₁ ⊕ c₂. The
          score compares each fragment with a simple model of English letters, spaces and punctuation: 0% means no better than random
          printable characters (or something unprintable), 100% typical English. c₁ ⊕ c₂ is as long as the shorter message, {L} bytes: the rest of the longer one cannot be recovered this way.
          {nonAscii && ' Letters outside ASCII become several bytes in UTF-8 and rarely match these messages.'}
        </DemoNote>
      </DemoControls>
    </>
  );
}
