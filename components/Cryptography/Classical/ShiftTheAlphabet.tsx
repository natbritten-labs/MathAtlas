'use client';

import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { caesar } from '@/lib/crypto/classical';
import { lettersOnly } from '@/lib/crypto/english';
import { INK, MONO, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { EveShiftPanel } from './EveShiftPanel';
import { MessagePicker, OWN, TextBox, cleanText, sampleText } from './shared';

/**
 * Shift the Alphabet. A cipher disc: the outer ring is the plaintext alphabet, the inner ring the
 * ciphertext alphabet, turned by the shift. The reader turns the inner wheel (drag, or the slider) and
 * the message encrypts live. The second view is Eve's: only the ciphertext, all 26 decryptions, and how
 * well each one's letter counts fit English.
 */

const MAX_LENGTH = 400;
const STEP = (2 * Math.PI) / 26;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

type View = 'disc' | 'eve';

const mod26 = (x: number) => ((x % 26) + 26) % 26;

export function ShiftTheAlphabet() {
  const [view, setView] = useState<View>('disc');
  const [shift, setShift] = useState(3);
  const [source, setSource] = useState('caesar');
  const [own, setOwn] = useState('Meet me by the old bridge at midnight, and bring the map.');

  const message = source === OWN ? cleanText(own, MAX_LENGTH) : sampleText(source);
  const deferred = useDeferredValue(message);
  const ciphertext = useMemo(() => caesar(deferred, shift), [deferred, shift]);
  const letters = useMemo(() => lettersOnly(deferred).length, [deferred]);

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup<View>
          aria-label="View"
          options={[
            { value: 'disc', label: 'Encrypt with the disc' },
            { value: 'eve', label: 'Eve’s view', tone: 'rose' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </div>
      {view === 'disc' ? (
        <DiscPanel
          shift={shift}
          onShift={setShift}
          message={deferred}
          ciphertext={ciphertext}
          letters={letters}
          picker={<MessagePicker source={source} onSource={setSource} own={own} onOwn={setOwn} maxLength={MAX_LENGTH} placeholder="Type a message to encrypt" />}
        />
      ) : (
        <EveShiftPanel ciphertext={ciphertext} trueShift={shift} letters={letters} />
      )}
    </DemoFrame>
  );
}

function DiscPanel({
  shift,
  onShift,
  message,
  ciphertext,
  letters,
  picker,
}: {
  shift: number;
  onShift: (k: number) => void;
  message: string;
  ciphertext: string;
  letters: number;
  picker: React.ReactNode;
}) {
  // The wheel's drawn position, in letters: eases towards `shift`, follows the pointer while dragging.
  const [shown, setShown] = useState(shift);
  const drag = useRef<{ last: number; turned: number; start: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const used = useMemo(() => {
    const set = new Set<number>();
    for (const c of lettersOnly(message)) set.add(c.charCodeAt(0) - 65);
    return set;
  }, [message]);

  // Shortest way round from the drawn position to the chosen shift.
  const gap = (((shift - shown) % 26) + 39) % 26 - 13;
  useAnimationLoop(
    (dt) => {
      setShown((s) => {
        const g = (((shift - s) % 26) + 39) % 26 - 13;
        if (Math.abs(g) < 0.01) return shift;
        return s + g * Math.min(1, dt * 12);
      });
    },
    !dragging && Math.abs(gap) >= 0.01,
  );

  const geometry = (w: number, h: number) => {
    const R = Math.min(w, h) / 2 - 8;
    return { cx: w / 2, cy: h / 2, R, rMid: R - 30, rIn: R - 62 };
  };
  const sizeRef = useRef({ w: 0, h: 0 });

  const ref = useCanvas(
    (ctx, w, h) => {
      sizeRef.current = { w, h };
      const { cx, cy, R, rMid, rIn } = geometry(w, h);
      const ring = (r0: number, r1: number, a0: number, a1: number, fill: string) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r1, a0, a1);
        ctx.arc(cx, cy, r0, a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      // Bands.
      ring(rMid, R, 0, 2 * Math.PI, INK.panel);
      ring(rIn, rMid - 2, 0, 2 * Math.PI, 'rgba(251, 113, 133, 0.06)');
      const k = mod26(Math.round(shown));
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI / 2 + i * STEP;
        // Plaintext letters that occur in the message.
        if (used.has(i)) ring(rMid, R, a - STEP / 2 + 0.01, a + STEP / 2 - 0.01, INK.plainSoft);
        ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = used.has(i) ? INK.plain : INK.dim;
        ctx.fillText(ALPHABET[i], cx + Math.cos(a) * (R - 15), cy + Math.sin(a) * (R - 15));
        // Spokes between letters.
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a + STEP / 2) * rIn, cy + Math.sin(a + STEP / 2) * rIn);
        ctx.lineTo(cx + Math.cos(a + STEP / 2) * R, cy + Math.sin(a + STEP / 2) * R);
        ctx.stroke();
      }
      for (let j = 0; j < 26; j++) {
        const a = -Math.PI / 2 + (j - shown) * STEP;
        const plainOf = mod26(j - k);
        if (used.has(plainOf)) ring(rIn, rMid - 2, a - STEP / 2 + 0.01, a + STEP / 2 - 0.01, INK.cipherSoft);
        ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = used.has(plainOf) ? INK.cipher : 'rgba(251, 113, 133, 0.45)';
        ctx.fillText(ALPHABET[j], cx + Math.cos(a) * (rMid - 16), cy + Math.sin(a) * (rMid - 16));
      }
      ctx.strokeStyle = INK.axis;
      for (const r of [R, rMid - 1, rIn]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        ctx.stroke();
      }
      // The A window at the top.
      const a0 = -Math.PI / 2 - STEP / 2;
      ctx.strokeStyle = INK.key;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 2, a0, a0 + STEP);
      ctx.arc(cx, cy, rIn - 2, a0 + STEP, a0, true);
      ctx.closePath();
      ctx.stroke();
      // Centre.
      ctx.fillStyle = INK.key;
      ctx.font = 'bold 34px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(String(k), cx, cy - 4);
      label(ctx, 'shift', cx, cy - 34, INK.dim, 'center');
      label(ctx, `A → ${ALPHABET[k]}`, cx, cy + 26, INK.key, 'center', MONO);
      if (rIn > 70) label(ctx, dragging ? 'turning…' : 'drag to turn', cx, cy + 46, INK.muted, 'center');
    },
    [shown, used, dragging],
  );

  const angleAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const { cx, cy } = geometry(sizeRef.current.w, sizeRef.current.h);
    return Math.atan2(y - cy, x - cx);
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const { cx, cy, R } = geometry(sizeRef.current.w, sizeRef.current.h);
    if (Math.hypot(x - cx, y - cy) > R + 6) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { last: angleAt(e), turned: 0, start: shown };
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const a = angleAt(e);
    let delta = a - d.last;
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;
    d.last = a;
    d.turned += delta;
    // Turning the inner wheel clockwise brings earlier letters under each plaintext letter.
    const next = d.start - d.turned / STEP;
    setShown(next);
    const k = mod26(Math.round(next));
    if (k !== shift) onShift(k);
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
  };

  return (
    <>
      <canvas
        ref={ref}
        className="h-[340px] w-full touch-none select-none"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        aria-label={`A cipher disc set to shift ${shift}: the outer ring is the plaintext alphabet and the inner ring the ciphertext alphabet. Drag to turn the inner wheel.`}
      />
      <DemoControls>
        <LabeledSlider label="Shift k" value={shift} min={0} max={25} onValueChange={onShift} tone="amber" />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => onShift(3)}>Caesar’s shift (3)</ActionButton>
          <ActionButton onClick={() => onShift(13)}>ROT13</ActionButton>
          <ActionButton onClick={() => onShift(0)}>No shift</ActionButton>
        </div>
        {picker}
        <div className="grid gap-3 sm:grid-cols-2">
          <TextBox title="Plaintext" colour={INK.plain}>
            {message || <span className="text-muted-foreground">(empty: type something above)</span>}
          </TextBox>
          <TextBox title={`Ciphertext (shift ${shift})`} colour={INK.cipher}>
            {ciphertext || <span className="text-muted-foreground">(nothing to encrypt)</span>}
          </TextBox>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shift} label="shift k" tone="amber" />
          <DemoStat value="26" label="possible keys: Eve tries them all in an instant" tone="rose" />
          <DemoStat value={letters.toLocaleString('en-GB')} label="letters in the message" tone="cyan" />
        </div>
        <DemoCallout tone="amber">
          {shift === 0
            ? 'Shift 0 leaves every letter where it is: the “ciphertext” is the message itself.'
            : shift === 13
              ? 'ROT13: thirteen is half of 26, so shifting twice brings every letter back. Encrypting and decrypting are the same operation, which is why ROT13 was used online to hide spoilers and punchlines, never secrets.'
              : `Each letter moves ${shift} place${shift === 1 ? '' : 's'} along: x ↦ x + ${shift} mod 26, with A = 0, …, Z = 25. Decrypting moves it back, x ↦ x − ${shift} mod 26, which is the same as shifting by ${26 - shift}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.plain}>plaintext alphabet (outer)</Key>
          <Key colour={INK.cipher}>ciphertext alphabet (inner)</Key>
          <Key colour={INK.key}>the key: the shift</Key>
        </Legend>
        <DemoNote>
          Shaded letters are the ones in the message. Only A–Z are shifted; case is kept and spaces, digits and punctuation pass through, as
          they do on a real cipher disc.
        </DemoNote>
      </DemoControls>
    </>
  );
}
