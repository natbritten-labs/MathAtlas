'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { xorBytes } from '@/lib/crypto/bytes';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { PIC_H, PIC_W, starPicture, topSecretPicture } from './pictures';

/**
 * The two-time pad on pictures. Two black-and-white pictures are XORed, pixel by pixel, with a random
 * pad of bits. Each ciphertext alone is noise; but if the same pad was used twice, c₁ ⊕ c₂ = p₁ ⊕ p₂
 * and both pictures appear on top of each other. The reader can draw on the second picture.
 */

const PICTURE_1 = topSecretPicture();
const PICTURE_2 = starPicture();
const DEFAULT_SEED = 1943;

type PadUse = 'same' | 'fresh';

function padBits(seed: number): Uint8Array {
  const rng = seededRng(seed);
  return Uint8Array.from({ length: PIC_W * PIC_H }, () => (rng() < 0.5 ? 1 : 0));
}

function fit(width: number, height: number) {
  const scale = Math.min(width / PIC_W, height / PIC_H);
  const w = PIC_W * scale;
  const h = PIC_H * scale;
  return { scale, left: (width - w) / 2, top: (height - h) / 2 };
}

function Bitmap({
  bits,
  on,
  title,
  eve = false,
  onPaint,
}: {
  bits: Uint8Array;
  on: string;
  title: React.ReactNode;
  eve?: boolean;
  onPaint?: (index: number) => void;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const { scale, left, top } = fit(width, height);
      ctx.fillStyle = INK.bitOff;
      ctx.fillRect(left, top, PIC_W * scale, PIC_H * scale);
      ctx.fillStyle = on;
      for (let i = 0; i < bits.length; i++) {
        if (!bits[i]) continue;
        const x = i % PIC_W;
        const y = Math.floor(i / PIC_W);
        ctx.fillRect(left + x * scale, top + y * scale, Math.ceil(scale), Math.ceil(scale));
      }
    },
    [bits, on],
  );
  const painting = useRef(false);
  const paintAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onPaint) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const { scale, left, top } = fit(rect.width, rect.height);
    const [px, py] = pointerPos(e);
    const cx = Math.floor((px - left) / scale);
    const cy = Math.floor((py - top) / scale);
    // A 2 × 2 brush.
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < PIC_W && y >= 0 && y < PIC_H) onPaint(y * PIC_W + x);
      }
    }
  };
  return (
    <figure className={`space-y-1 rounded-md p-1 ${eve ? 'ring-1 ring-red-400/50' : ''}`}>
      <figcaption className="text-[11px] text-muted-foreground">{title}</figcaption>
      <canvas
        ref={ref}
        className={`h-[110px] w-full bg-background ${onPaint ? 'cursor-crosshair touch-none' : ''}`}
        onPointerDown={
          onPaint
            ? (e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                painting.current = true;
                paintAt(e);
              }
            : undefined
        }
        onPointerMove={onPaint ? (e) => painting.current && paintAt(e) : undefined}
        onPointerUp={onPaint ? () => (painting.current = false) : undefined}
        role="img"
        aria-label={typeof title === 'string' ? title : 'A black-and-white picture'}
      />
    </figure>
  );
}

export function PicturePanel() {
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [use, setUse] = useState<PadUse>('same');
  /** Pixels the reader has painted white on the second picture. */
  const [drawn, setDrawn] = useState<Uint8Array>(() => new Uint8Array(PIC_W * PIC_H));

  const pad1 = useMemo(() => padBits(seed), [seed]);
  const pad2 = useMemo(() => (use === 'same' ? pad1 : padBits(seed ^ 0x5bd1e995)), [use, pad1, seed]);
  const picture2 = useMemo(() => Uint8Array.from(PICTURE_2, (v, i) => v | drawn[i]), [drawn]);
  const c1 = useMemo(() => xorBytes(PICTURE_1, pad1), [pad1]);
  const c2 = useMemo(() => xorBytes(picture2, pad2), [picture2, pad2]);
  const x = useMemo(() => xorBytes(c1, c2), [c1, c2]);
  const truth = useMemo(() => xorBytes(PICTURE_1, picture2), [picture2]);

  const total = PIC_W * PIC_H;
  const whiteC1 = c1.reduce((s, v) => s + v, 0) / total;
  const agree = x.reduce((s, v, i) => s + (v === truth[i] ? 1 : 0), 0) / total;

  const paint = (i: number) =>
    setDrawn((d) => {
      if (d[i]) return d;
      const next = d.slice();
      next[i] = 1;
      return next;
    });

  return (
    <>
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3" style={{ background: INK.background }}>
        <Bitmap bits={PICTURE_1} on={INK.plain} title="Picture 1" />
        <Bitmap bits={picture2} on={INK.plain} title="Picture 2 (draw on it)" onPaint={paint} />
        <Bitmap bits={pad1} on={INK.key} title={use === 'same' ? 'The pad, used for both' : 'Pad 1 (pad 2 is different)'} />
        <Bitmap
          bits={c1}
          on={INK.cipher}
          eve
          title={
            <>
              c<sub>1</sub> = picture 1 ⊕ pad
            </>
          }
        />
        <Bitmap
          bits={c2}
          on={INK.cipher}
          eve
          title={
            <>
              c<sub>2</sub> = picture 2 ⊕ {use === 'same' ? 'pad' : 'pad 2'}
            </>
          }
        />
        <Bitmap
          bits={x}
          on={INK.attack}
          eve
          title={
            <>
              Eve computes c<sub>1</sub> ⊕ c<sub>2</sub>
            </>
          }
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<PadUse>
            aria-label="How the pad is used"
            options={[
              { value: 'same', label: 'Same pad twice' },
              { value: 'fresh', label: 'A fresh pad each time' },
            ]}
            value={use}
            onValueChange={setUse}
          />
          <ActionButton onClick={() => setSeed(freshSeed())}>New pad</ActionButton>
          <ActionButton onClick={() => setDrawn(new Uint8Array(PIC_W * PIC_H))}>Clear my drawing</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${(whiteC1 * 100).toFixed(1)}%`} label="white pixels in c₁ (noise is about 50%)" tone="rose" />
          <DemoStat
            value={`${(agree * 100).toFixed(1)}%`}
            label="pixels of c₁ ⊕ c₂ equal to picture 1 ⊕ picture 2"
            tone="rose"
            alarming={use === 'same'}
          />
          <DemoStat value={`${total.toLocaleString('en-GB')}`} label={`pixels per picture (${PIC_W} × ${PIC_H})`} />
        </div>
        <DemoCallout tone={use === 'same' ? 'rose' : 'emerald'}>
          {use === 'same'
            ? 'Each ciphertext alone is pure noise. But the pad was used twice, so in c₁ ⊕ c₂ it cancels: what is left is picture 1 ⊕ picture 2, both pictures overlaid, with every pixel where they differ lit up. Draw on picture 2 and watch your strokes appear in Eve’s picture.'
            : 'With a fresh pad for each picture, c₁ ⊕ c₂ = picture 1 ⊕ picture 2 ⊕ pad 1 ⊕ pad 2, and the two independent pads still hide everything: Eve sees noise, and only about half the pixels match the overlay, as chance predicts.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.plain}>pictures</Key>
          <Key colour={INK.key}>pad bits</Key>
          <Key colour={INK.cipher}>ciphertexts</Key>
          <Key colour={INK.attack}>what Eve computes (framed in red: all she sees)</Key>
        </Legend>
        <DemoNote>
          One bit per pixel: a lit pixel is 1, a dark one 0, and ⊕ lights a pixel where exactly one of the two inputs is lit. The pad comes
          from a seeded generator so the page is repeatable; a real pad must be truly random.
        </DemoNote>
      </DemoControls>
    </>
  );
}
