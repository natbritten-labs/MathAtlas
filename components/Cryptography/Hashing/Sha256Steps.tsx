'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { printable } from '@/lib/crypto/bytes';
import { roundDetail, scheduleDetail } from '@/lib/crypto/hashing';
import { SHA256_IV, type Sha256RoundTrace } from '@/lib/crypto/sha256';
import { INK, MONO, arrow, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { hex2, hex8 } from './shared';

/**
 * The three step views of the SHA-256 demo: the padded message as 64-byte blocks, the 64-word
 * message schedule of one block (tap a word to see which four earlier words make it), and the 64
 * rounds, animated, with the eight working variables a…h before and after each round.
 */

const NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const popcount32 = (x: number) => {
  let v = x >>> 0;
  let c = 0;
  while (v) {
    v &= v - 1;
    c++;
  }
  return c;
};

// ---------------------------------------------------------------------------------------------
// Padding
// ---------------------------------------------------------------------------------------------

export function PaddingView({ messageLength, padded }: { messageLength: number; padded: Uint8Array }) {
  const blocks = padded.length / 64;
  const lengthStart = padded.length - 8;
  const colourOf = (i: number) =>
    i < messageLength ? INK.plain : i === messageLength ? INK.accent : i >= lengthStart ? INK.measured : INK.dim;
  const bits = messageLength * 8;
  return (
    <DemoControls>
      <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
        {Array.from({ length: blocks }, (_, b) => (
          <div key={b}>
            <div className="mb-1 text-xs text-muted-foreground">
              Block {b + 1} of {blocks}: 64 bytes, 16 per row
            </div>
            <div className="grid gap-px" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
              {Array.from(padded.subarray(64 * b, 64 * b + 64), (v, j) => {
                const i = 64 * b + j;
                const c = colourOf(i);
                return (
                  <div
                    key={j}
                    title={i < messageLength ? `byte ${i + 1}: “${printable(v)}”` : undefined}
                    className="flex flex-col items-center rounded-[2px] border py-0.5 font-mono text-[10px] leading-tight"
                    style={{ color: c, borderColor: i < messageLength ? 'rgba(56,189,248,0.3)' : 'rgba(148,163,184,0.2)' }}
                  >
                    <span>{hex2(v)}</span>
                    <span className="hidden text-[9px] text-muted-foreground sm:block">{i < messageLength ? printable(v) : ' '}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={messageLength} label="message bytes" />
        <DemoStat value={padded.length - messageLength - 8} label="bytes of 80 and zeros" />
        <DemoStat value={bits.toLocaleString('en-GB')} label="length field, in bits" />
        <DemoStat value={blocks} label="blocks" />
      </div>
      <DemoCallout>
        {`After the ${messageLength} message byte${messageLength === 1 ? '' : 's'} comes one byte 80 (a 1 bit, then seven 0s), then zeros until 8 bytes short of a multiple of 64, then the message length in bits, ${bits}, as a 64-bit number: ${Array.from(padded.subarray(lengthStart), hex2).join(' ')}. ${
          messageLength % 64 >= 56 ? 'The message ends too close to a block boundary for the length to fit, so a whole extra block is added.' : ''
        }`}
      </DemoCallout>
      <Legend>
        <Key colour={INK.plain}>message bytes</Key>
        <Key colour={INK.accent}>the 1 bit (80)</Key>
        <Key colour={INK.dim}>zeros</Key>
        <Key colour={INK.measured}>length in bits</Key>
      </Legend>
    </DemoControls>
  );
}

// ---------------------------------------------------------------------------------------------
// Message schedule
// ---------------------------------------------------------------------------------------------

const SOURCE_COLOURS = [INK.key, INK.public, INK.secret, INK.plain];

export function ScheduleView({ trace, block }: { trace: Sha256RoundTrace; block: number }) {
  const [selected, setSelected] = useState(16);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const w = trace.schedule;
  const detail = scheduleDetail(w, selected);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.5) return;
    clock.current = 0;
    if (selected >= 63) setRunning(false);
    else setSelected(selected + 1);
  }, running);

  const sourceIndex = (i: number) => (detail ? detail.sources.indexOf(i) : -1);

  return (
    <DemoControls>
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-8">
        {w.map((word, i) => {
          const s = sourceIndex(i);
          const isSel = i === selected;
          const colour = isSel ? INK.accent : s >= 0 ? SOURCE_COLOURS[s] : i < 16 ? INK.plain : INK.hash;
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                setRunning(false);
                setSelected(Math.max(16, i));
              }}
              aria-label={`Word ${i}`}
              className="rounded border px-1 py-0.5 text-left"
              style={{
                borderColor: isSel || s >= 0 ? colour : 'rgba(148,163,184,0.2)',
                background: isSel ? 'rgba(52,211,153,0.15)' : s >= 0 ? 'rgba(148,163,184,0.08)' : undefined,
                opacity: i > selected ? 0.45 : 1,
              }}
            >
              <div className="text-[9px] text-muted-foreground">
                W<sub>{i}</sub>
              </div>
              <div className="font-mono text-[11px]" style={{ color: colour }}>
                {hex8(word)}
              </div>
            </button>
          );
        })}
      </div>
      <SimButtons
        running={running}
        onToggle={() => {
          if (!running && selected >= 63) setSelected(16);
          clock.current = 0;
          setRunning(!running);
        }}
        onStep={() => setSelected(Math.min(63, selected + 1))}
        onReset={() => {
          setRunning(false);
          setSelected(16);
        }}
      />
      {detail && (
        <div className="space-y-1 overflow-x-auto rounded-lg border p-3 font-mono text-xs">
          <div>
            W<sub>{selected}</sub> = σ<sub>1</sub>(W<sub>{selected - 2}</sub>) + W<sub>{selected - 7}</sub> + σ<sub>0</sub>(W
            <sub>{selected - 15}</sub>) + W<sub>{selected - 16}</sub> (mod 2<sup>32</sup>)
          </div>
          <div className="whitespace-nowrap">
            <span style={{ color: SOURCE_COLOURS[0] }}>{hex8(detail.smallSigma1)}</span> +{' '}
            <span style={{ color: SOURCE_COLOURS[1] }}>{hex8(w[selected - 7])}</span> +{' '}
            <span style={{ color: SOURCE_COLOURS[2] }}>{hex8(detail.smallSigma0)}</span> +{' '}
            <span style={{ color: SOURCE_COLOURS[3] }}>{hex8(w[selected - 16])}</span> ={' '}
            <span style={{ color: INK.accent }}>{hex8(detail.value)}</span>
          </div>
        </div>
      )}
      <Legend>
        <Key colour={INK.plain}>W₀…W₁₅: the block’s 16 words</Key>
        <Key colour={INK.hash}>W₁₆…W₆₃: computed</Key>
        <Key colour={SOURCE_COLOURS[0]}>σ₁ of W i−2</Key>
        <Key colour={SOURCE_COLOURS[1]}>W i−7</Key>
        <Key colour={SOURCE_COLOURS[2]}>σ₀ of W i−15</Key>
        <Key colour={SOURCE_COLOURS[3]}>W i−16</Key>
      </Legend>
      <DemoNote>
        {`Block ${block + 1}. The 64 bytes become 16 big-endian 32-bit words; each later word mixes four earlier ones, so every message bit reaches many rounds. σ₀(x) = (x ⋙ 7) ⊕ (x ⋙ 18) ⊕ (x ≫ 3) and σ₁(x) = (x ⋙ 17) ⊕ (x ⋙ 19) ⊕ (x ≫ 10), where ⋙ rotates and ≫ shifts. Tap any word from W₁₆ on.`}
      </DemoNote>
    </DemoControls>
  );
}

// ---------------------------------------------------------------------------------------------
// The 64 rounds
// ---------------------------------------------------------------------------------------------

function drawBits(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, word: number, colour: string) {
  const bw = w / 32;
  for (let k = 0; k < 32; k++) {
    const on = (word >>> (31 - k)) & 1;
    ctx.fillStyle = on ? colour : INK.bitOff;
    ctx.fillRect(x + k * bw, y, Math.max(1, bw - 0.6), 4);
  }
}

function drawWord(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  word: number,
  colour: string,
  highlight: boolean,
) {
  ctx.fillStyle = highlight ? 'rgba(52, 211, 153, 0.14)' : 'rgba(30, 41, 59, 0.6)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = highlight ? INK.accent : 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = highlight ? 1.5 : 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.font = MONO;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hex8(word), x + w / 2, y + h / 2 - 3);
  drawBits(ctx, x + 4, y + h - 8, w - 8, word, colour);
}

export function RoundsView({
  trace,
  before,
  block,
  isLast,
}: {
  trace: Sha256RoundTrace;
  /** The state going into this block (null: the initial value H⁽⁰⁾). */
  before: readonly number[] | null;
  block: number;
  isLast: boolean;
}) {
  const [round, setRound] = useState(0);
  const [running, setRunning] = useState(false);
  const [slow, setSlow] = useState(false);
  const clock = useRef(0);
  const start = before ?? SHA256_IV;
  const r = Math.min(round, 64);
  const detail = useMemo(() => (r < 64 ? roundDetail(trace.rounds[r], trace.schedule[r], r) : null), [trace, r]);
  const mixed = useMemo(() => {
    const now = r < 64 ? trace.rounds[r + 1] : trace.stateOut;
    return now.reduce((s, x, i) => s + popcount32(x ^ trace.rounds[0][i]), 0);
  }, [trace, r]);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < (slow ? 1.4 : 0.35)) return;
    clock.current = 0;
    if (r >= 64) setRunning(false);
    else setRound(r + 1);
  }, running);

  const ref = useCanvas(
    (ctx, width, height) => {
      // Progress strip: one box per round, plus the final addition.
      const stripX = 16;
      const stripW = width - 32;
      const bw = stripW / 65;
      for (let i = 0; i <= 64; i++) {
        ctx.fillStyle = i < r ? 'rgba(52, 211, 153, 0.45)' : i === r ? INK.accent : INK.bitOff;
        ctx.fillRect(stripX + i * bw, 8, Math.max(1, bw - 1), 12);
      }
      label(ctx, r < 64 ? `round ${r + 1} of 64 (tap the strip to jump)` : 'after round 64: add the starting state', width / 2, 30, INK.text, 'center');

      const cw = Math.min(118, Math.max(84, Math.floor((width - 70) / 2.7)));
      const rowH = Math.min(36, Math.floor((height - 64) / 8));
      const cellH = rowH - 6;
      const y0 = 54;
      const leftX = 26;
      const rightX = width - 12 - cw;
      const leftWords = r < 64 ? trace.rounds[r] : trace.rounds[64];
      const rightWords = r < 64 ? trace.rounds[r + 1] : trace.stateOut;
      label(ctx, r < 64 ? 'before' : 'after 64 rounds', leftX + cw / 2, y0 - 10, INK.dim, 'center');
      label(ctx, r < 64 ? 'after' : 'new state', rightX + cw / 2, y0 - 10, INK.dim, 'center');
      for (let i = 0; i < 8; i++) {
        const y = y0 + i * rowH;
        label(ctx, NAMES[i], 12, y + cellH / 2, INK.text, 'center');
        const isNew = r < 64 ? i === 0 || i === 4 : true;
        drawWord(ctx, leftX, y, cw, cellH, leftWords[i], INK.measured, false);
        drawWord(ctx, rightX, y, cw, cellH, rightWords[i], isNew ? INK.accent : INK.measured, isNew);
      }
      const midL = leftX + cw + 4;
      const midR = rightX - 4;
      if (r < 64) {
        // a→b, b→c, c→d, e→f, f→g, g→h: copied along unchanged.
        for (const i of [0, 1, 2, 4, 5, 6]) {
          const ya = y0 + i * rowH + cellH / 2;
          const yb = y0 + (i + 1) * rowH + cellH / 2;
          arrow(ctx, midL, ya, midR - midL, yb - ya, 'rgba(148, 163, 184, 0.45)', 1.2);
        }
        // New a = T₁ + T₂ and new e = d + T₁.
        const mid = (midL + midR) / 2;
        label(ctx, 'T_1 + T_2', mid, y0 + cellH / 2 - 9, INK.accent, 'center');
        const yd = y0 + 3 * rowH + cellH / 2;
        const ye = y0 + 4 * rowH + cellH / 2;
        arrow(ctx, midL, yd, midR - midL, ye - yd, INK.accent, 1.6);
        label(ctx, 'd + T_1', mid, (yd + ye) / 2 - 12, INK.accent, 'center');
        label(ctx, 'h is used up in T_1', mid, y0 + 7 * rowH + cellH / 2, INK.dim, 'center');
      } else {
        for (let i = 0; i < 8; i++) {
          const y = y0 + i * rowH + cellH / 2;
          arrow(ctx, midL, y, midR - midL, 0, 'rgba(148, 163, 184, 0.45)', 1.2);
          label(ctx, `+ ${hex8(start[i])}`, (midL + midR) / 2, y - 8, INK.dim, 'center', '10px ui-monospace, SFMono-Regular, Menlo, monospace');
        }
      }
    },
    [trace, r, start],
  );

  const jump = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    if (y > 26) return;
    const width = e.currentTarget.clientWidth;
    const i = Math.floor(((x - 16) / (width - 32)) * 65);
    if (i >= 0 && i <= 64) {
      setRunning(false);
      setRound(i);
    }
  };

  const hexSpan = (v: number, colour: string) => (
    <span className="font-mono" style={{ color: colour }}>
      {hex8(v)}
    </span>
  );

  return (
    <>
      <div className="px-4 pt-2">
        <canvas ref={ref} onPointerDown={jump} className="h-[340px] w-full" aria-label="The working variables a to h before and after a round" />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && r >= 64) setRound(0);
            clock.current = 0;
            setRunning(!running);
          }}
          onStep={() => setRound(Math.min(64, r + 1))}
          onReset={() => {
            setRunning(false);
            setRound(0);
          }}
          slow={slow}
          onSlow={setSlow}
        />
        {detail ? (
          <div className="space-y-1 overflow-x-auto rounded-lg border p-3 text-xs">
            <div className="whitespace-nowrap">
              T<sub>1</sub> = h + Σ<sub>1</sub>(e) + Ch(e, f, g) + K<sub>{r}</sub> + W<sub>{r}</sub> = {hexSpan(trace.rounds[r][7], INK.measured)} +{' '}
              {hexSpan(detail.bigSigma1, INK.hash)} + {hexSpan(detail.ch, INK.hash)} + {hexSpan(detail.k, INK.dim)} +{' '}
              {hexSpan(detail.w, INK.plain)} = {hexSpan(detail.t1, INK.accent)}
            </div>
            <div className="whitespace-nowrap">
              T<sub>2</sub> = Σ<sub>0</sub>(a) + Maj(a, b, c) = {hexSpan(detail.bigSigma0, INK.hash)} + {hexSpan(detail.maj, INK.hash)} ={' '}
              {hexSpan(detail.t2, INK.accent)}
            </div>
            <div className="whitespace-nowrap">
              new a = T<sub>1</sub> + T<sub>2</sub> = {hexSpan(detail.after[0], INK.accent)}; new e = d + T<sub>1</sub> ={' '}
              {hexSpan(detail.after[4], INK.accent)}
            </div>
          </div>
        ) : (
          <DemoCallout>
            {`Each word of the state after round 64 is added (mod 2³²) to the state that went into the block${
              block === 0 ? ', the starting value H⁽⁰⁾ from the square roots of the first eight primes' : `, the result of block ${block}`
            }. ${isLast ? 'This is the last block, so these eight words, written one after another, are the digest.' : `The result is the starting state for block ${block + 2}.`}`}
          </DemoCallout>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={r < 64 ? `${r + 1} / 64` : 'add'} label="round" />
          <DemoStat value={`${mixed} / 256`} label="state bits differing from the block’s start" tone="amber" />
          <DemoStat value={block + 1} label="block" />
        </div>
        <Legend>
          <Key colour={INK.accent}>new a and new e</Key>
          <Key colour={INK.measured}>copied along one place</Key>
          <Key colour={INK.hash}>Σ₀, Σ₁, Ch, Maj</Key>
          <Key colour={INK.plain}>schedule word W</Key>
          <Key colour={INK.dim}>round constant K</Key>
        </Legend>
        <DemoNote>
          Σ₀(a) = (a ⋙ 2) ⊕ (a ⋙ 13) ⊕ (a ⋙ 22) and Σ₁(e) = (e ⋙ 6) ⊕ (e ⋙ 11) ⊕ (e ⋙ 25) stir the bits of one word; Ch(e, f, g) uses each bit of e
          to choose between f and g; Maj(a, b, c) takes the majority of each bit position. All additions are mod 2³². The bit strips under
          each word are its 32 bits, most significant first.
        </DemoNote>
      </DemoControls>
    </>
  );
}
