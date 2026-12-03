'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { aesTrace } from '@/lib/crypto/block-ciphers';
import { decryptBlock, expandKey } from '@/lib/crypto/aes';
import { bytesEqual, toHex } from '@/lib/crypto/bytes';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK, arrow, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { BlockInput, FIPS_CIPHER, FIPS_KEY, FIPS_PLAIN, STEP_NAMES, drawStateGrid, hitGrid, parseBlock, type InputMode } from './shared';
import { StepDetail } from './StepDetail';

/**
 * Inside one round: AES-128 step by step on the FIPS 197 Appendix B example (or the reader's own block
 * and key). The canvas shows the state before and after the current step, animated: SubBytes fades in
 * the substituted bytes, ShiftRows slides the rows, MixColumns sweeps column by column, AddRoundKey
 * fades in the XOR. Tap a byte to follow it; the panel below writes out what happened to it.
 */

const FADE_SECONDS = 0.6;
const HOLD_SECONDS = 0.6;
const DEFAULT_HEX = { plain: toHex(FIPS_PLAIN, 4), key: toHex(FIPS_KEY, 4) };
const DEFAULT_TEXT = { plain: 'Two One Nine Two', key: 'Thats my Kung Fu' };

interface Layout {
  cell: number;
  x0: number;
  x1: number;
  y: number;
}

function layout(width: number): Layout {
  const cell = Math.max(22, Math.min(46, Math.floor((width - 32 - 56) / 8)));
  const total = 8 * cell + 56;
  const x0 = Math.max(16, (width - total) / 2);
  return { cell, x0, x1: x0 + 4 * cell + 56, y: 40 };
}

/** The byte of the "before" state that feeds byte i of the "after" state, for steps that move bytes. */
function sourceOf(step: string, i: number): number {
  if (step !== 'ShiftRows') return i;
  const row = i % 4;
  const col = Math.floor(i / 4);
  return 4 * ((col + row) % 4) + row;
}

export function InsideOneRound() {
  const [mode, setMode] = useState<InputMode>('hex');
  const [hexIn, setHexIn] = useState(DEFAULT_HEX);
  const [textIn, setTextIn] = useState(DEFAULT_TEXT);
  const inputs = mode === 'hex' ? hexIn : textIn;
  const plain = useMemo(() => parseBlock(inputs.plain, mode), [inputs.plain, mode]);
  const key = useMemo(() => parseBlock(inputs.key, mode), [inputs.key, mode]);

  // Keep showing the last good block and key while the reader is mid-way through typing.
  const [good, setGood] = useState({ plain: FIPS_PLAIN, key: FIPS_KEY });
  useEffect(() => {
    if (plain.bytes && key.bytes) setGood({ plain: plain.bytes, key: key.bytes });
  }, [plain.bytes, key.bytes]);

  const trace = useMemo(() => aesTrace(good.plain, good.key)!, [good]);
  const roundKeys = useMemo(() => expandKey(good.key), [good.key]);
  const last = trace.length - 1;

  const [index, setIndex] = useState(2);
  const [selected, setSelected] = useState(0);
  const [running, setRunning] = useState(false);
  const [fade, setFade] = useState(1);
  const hold = useRef(0);

  const at = Math.min(index, last);
  const entry = trace[at];
  const before = at > 0 ? trace[at - 1] : null;

  useAnimationLoop((dt) => {
    if (fade < 1) {
      setFade((f) => Math.min(1, f + dt / FADE_SECONDS));
      return;
    }
    if (!running) return;
    hold.current += dt;
    if (hold.current < HOLD_SECONDS) return;
    hold.current = 0;
    if (at >= last) {
      setRunning(false);
      return;
    }
    setIndex(at + 1);
    setFade(0);
  }, running || fade < 1);

  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(last, i));
    setIndex(next);
    setFade(next === at + 1 ? 0 : 1);
  };
  const toggle = () => {
    if (!running && at >= last) {
      setIndex(0);
      setFade(1);
    }
    hold.current = HOLD_SECONDS;
    setRunning((r) => !r);
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const { cell, x0, x1, y } = layout(width);
      const size = 4 * cell;
      const t = fade;
      if (!before) {
        drawStateGrid(ctx, x0, y, cell, entry.state, { title: 'plaintext', titleColour: INK.plain, outline: new Map([[selected, INK.accent]]) });
        drawStateGrid(ctx, x1, y, cell, roundKeys[0], { title: 'key = round key 0', titleColour: INK.key });
        label(ctx, 'next: ⊕', x0 + size + 28, y + size / 2, INK.dim, 'center');
      } else {
        const step = entry.step;
        const beforeOutline = new Map<number, string>();
        if (step === 'MixColumns') {
          const col = Math.floor(selected / 4);
          for (let r = 0; r < 4; r++) beforeOutline.set(4 * col + r, INK.accent);
        } else beforeOutline.set(sourceOf(step, selected), INK.accent);
        drawStateGrid(ctx, x0, y, cell, before.state, { title: 'before', titleColour: INK.dim, outline: beforeOutline });

        const afterOutline = new Map([[selected, INK.accent]]);
        const afterTitle = step === 'AddRoundKey' && entry.round === 10 ? 'after: ciphertext' : 'after';
        const titleColour = step === 'AddRoundKey' && entry.round === 10 ? INK.cipher : INK.text;
        if (step === 'ShiftRows' && t < 1) {
          drawStateGrid(ctx, x1, y, cell, before.state, {
            title: afterTitle,
            titleColour,
            clip: true,
            offsetX: (i) => -(i % 4) * t,
          });
        } else if (t < 1) {
          drawStateGrid(ctx, x1, y, cell, before.state, { title: afterTitle, titleColour });
          drawStateGrid(ctx, x1, y, cell, entry.state, {
            alpha: (i) => (step === 'MixColumns' ? Math.max(0, Math.min(1, 4 * t - Math.floor(i / 4))) : t),
            outline: afterOutline,
          });
        } else {
          drawStateGrid(ctx, x1, y, cell, entry.state, { title: afterTitle, titleColour, outline: afterOutline });
        }
        const mid = x0 + size + 28;
        arrow(ctx, mid - 18, y + size / 2 + 12, 36, 0, INK.accent, 2);
        label(ctx, STEP_NAMES[step], mid, y + size / 2 - 10, INK.accent, 'center');
        if (step === 'AddRoundKey') label(ctx, `⊕ key ${entry.round}`, mid, y + size / 2 + 30, INK.key, 'center');
      }
      label(ctx, at === 0 ? 'the input block' : `round ${entry.round} of 10 · step ${at} of ${last}`, width / 2, height - 14, INK.dim, 'center');
    },
    [entry, before, selected, fade, roundKeys, at, last],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cell, x0, x1, y } = layout(e.currentTarget.clientWidth);
    const inAfter = hitGrid(px, py, x1, y, cell);
    if (inAfter !== null) return setSelected(inAfter);
    const inBefore = hitGrid(px, py, x0, y, cell);
    if (inBefore === null) return;
    if (entry.step === 'ShiftRows') {
      const row = inBefore % 4;
      const col = Math.floor(inBefore / 4);
      setSelected(4 * ((col - row + 4) % 4) + row);
    } else setSelected(inBefore);
  };

  const ciphertext = trace[last].state;
  const isFips = bytesEqual(good.plain, FIPS_PLAIN) && bytesEqual(good.key, FIPS_KEY);
  const roundTrip = bytesEqual(decryptBlock(ciphertext, roundKeys), good.plain);
  const editing = !plain.bytes || !key.bytes;

  return (
    <DemoFrame>
      <canvas ref={ref} onPointerDown={onPointer} className="block h-[260px] w-full cursor-pointer" aria-label="The AES state before and after the current step" />
      <DemoControls>
        <SimButtons running={running} onToggle={toggle} onStep={() => goTo(at + 1)} onReset={() => goTo(0)}>
          <ActionButton onClick={() => goTo(at - 1)} disabled={running || at === 0}>
            Back
          </ActionButton>
        </SimButtons>
        <LabeledSlider
          label="Step through the 10 rounds"
          value={at}
          min={0}
          max={last}
          displayValue={`${at} / ${last}`}
          onValueChange={(v) => {
            setRunning(false);
            goTo(v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={at === 0 ? '—' : entry.round} label="round (0 is the first key addition)" />
          <DemoStat value={STEP_NAMES[entry.step]} label="step" />
          <DemoStat value={toHex(entry.state, 4)} label="state, column by column" className="col-span-2" />
        </div>
        <StepDetail entry={entry} before={before} selected={selected} roundKey={roundKeys[entry.round]} keyBytes={good.key} />

        <div className="space-y-2 border-t pt-4">
          <div className="flex flex-wrap items-end gap-3">
            <OptionGroup<InputMode>
              aria-label="Type the block and key as"
              options={[
                { value: 'hex', label: 'Hex' },
                { value: 'text', label: 'Text' },
              ]}
              value={mode}
              onValueChange={setMode}
            />
            <ActionButton
              onClick={() => {
                setMode('hex');
                setHexIn(DEFAULT_HEX);
              }}
            >
              FIPS 197 example
            </ActionButton>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <BlockInput
              label="Plaintext block (16 bytes)"
              value={inputs.plain}
              mode={mode}
              note={plain.note}
              colour={INK.plain}
              onChange={(v) => (mode === 'hex' ? setHexIn((s) => ({ ...s, plain: v })) : setTextIn((s) => ({ ...s, plain: v })))}
            />
            <BlockInput
              label="Key (16 bytes, AES-128)"
              value={inputs.key}
              mode={mode}
              note={key.note}
              colour={INK.key}
              onChange={(v) => (mode === 'hex' ? setHexIn((s) => ({ ...s, key: v })) : setTextIn((s) => ({ ...s, key: v })))}
            />
          </div>
        </div>

        <DemoCallout tone={editing ? 'rose' : undefined}>
          {editing ? (
            'Still showing the last complete block and key: finish typing 16 bytes for each.'
          ) : (
            <>
              Ciphertext <span className="font-mono break-all">{toHex(ciphertext, 4)}</span>.{' '}
              {isFips
                ? `It matches FIPS 197 Appendix B (${FIPS_CIPHER.slice(0, 8)}…).`
                : roundTrip
                  ? 'Decrypting it with the same key gives the plaintext back.'
                  : 'Decryption check failed.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Byte colours follow their values, so scrambling shows as a change of colour. Bytes are in hex; byte i of the block sits in row
          i mod 4, column ⌊i/4⌋. Tap a byte in either grid to follow it (green outline). Round 10 leaves out MixColumns, as the standard
          does.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
