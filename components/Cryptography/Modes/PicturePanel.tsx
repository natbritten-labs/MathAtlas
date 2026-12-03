'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { blockRepeats, encryptImage, makePicture, type BlockRepeats } from '@/lib/crypto/modes';
import { freshSeed, randomBytes, seededRng } from '@/lib/crypto/random';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { cipherRgb, groupColour, hex2 } from './shared';

/**
 * The picture three times: as plain bytes, encrypted with ECB, and encrypted with CBC or CTR. The
 * picture is 160 × 120 pixels, one byte per pixel (a palette index), stored row by row, so each
 * 16-byte block is a run of 16 pixels in one row. Ciphertext bytes are shown on a dark-to-rose ramp.
 * The overlay paints every block that has an exact twin somewhere in the same picture, one colour per
 * repeated value.
 */

const PICTURE = makePicture(160, 120);
const BLOCKS_PER_ROW = PICTURE.width / 16;

/** Display colours of the palette indices (sky, ice, body, belly, beak, sun). */
const PALETTE: [number, number, number][] = [
  [30, 64, 120],
  [186, 230, 253],
  [15, 18, 28],
  [241, 245, 249],
  [251, 146, 60],
  [250, 204, 21],
];

type KeyChoice = 'random' | 'zero';
type Third = 'cbc' | 'ctr';

function rgbaFor(bytes: Uint8Array, colour: (v: number) => [number, number, number]): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes.length * 4);
  for (let i = 0; i < bytes.length; i++) {
    const [r, g, b] = colour(bytes[i]);
    out[4 * i] = r;
    out[4 * i + 1] = g;
    out[4 * i + 2] = b;
    out[4 * i + 3] = 255;
  }
  return out;
}

function overlayRgba(repeats: BlockRepeats): Uint8ClampedArray {
  const out = new Uint8ClampedArray(PICTURE.pixels.length * 4);
  for (let i = 0; i < PICTURE.pixels.length; i++) {
    const g = repeats.group[Math.floor(i / 16)];
    let rgb: [number, number, number] = [30, 41, 59];
    if (g >= 0) {
      const n = parseInt(groupColour(g).slice(1), 16);
      rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    out[4 * i] = rgb[0];
    out[4 * i + 1] = rgb[1];
    out[4 * i + 2] = rgb[2];
    out[4 * i + 3] = 255;
  }
  return out;
}

function PictureCanvas({
  title,
  titleColour,
  rgba,
  overlay,
  description,
}: {
  title: string;
  titleColour: string;
  rgba: Uint8ClampedArray;
  overlay: boolean;
  description: string;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const { width: w, height: h } = PICTURE;
      const scale = Math.min((width - 12) / w, (height - 30) / h);
      const dw = w * scale;
      const dh = h * scale;
      const x0 = Math.round((width - dw) / 2);
      const y0 = 24;
      label(ctx, title, width / 2, 11, titleColour, 'center');
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, x0, y0, dw, dh);
      if (overlay) {
        // Block boundaries: every 16 pixels along a row.
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.75)';
        ctx.lineWidth = 1;
        for (let b = 0; b <= BLOCKS_PER_ROW; b++) {
          const x = Math.round(x0 + b * 16 * scale) + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, y0);
          ctx.lineTo(x, y0 + dh);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(x0 - 0.5, y0 - 0.5, dw + 1, dh + 1);
    },
    [rgba, overlay, title],
  );
  return <canvas ref={ref} className="h-[230px] w-full bg-background md:h-[210px]" role="img" aria-label={description} />;
}

export function PicturePanel() {
  const [keyChoice, setKeyChoice] = useState<KeyChoice>('random');
  const [seed, setSeed] = useState(1);
  const [third, setThird] = useState<Third>('cbc');
  const [overlay, setOverlay] = useState(false);

  const key = useMemo(() => (keyChoice === 'zero' ? new Uint8Array(16) : randomBytes(seededRng(seed), 16)), [keyChoice, seed]);
  const iv = useMemo(() => randomBytes(seededRng(seed * 31 + 7), 16), [seed]);
  const nonce = useMemo(() => randomBytes(seededRng(seed * 37 + 11), 8), [seed]);

  const ecb = useMemo(() => encryptImage(PICTURE.pixels, key, 'ecb'), [key]);
  const other = useMemo(() => encryptImage(PICTURE.pixels, key, third, third === 'cbc' ? iv : nonce), [key, third, iv, nonce]);

  const plainRepeats = useMemo(() => blockRepeats(PICTURE.pixels), []);
  const ecbRepeats = useMemo(() => (ecb ? blockRepeats(ecb) : null), [ecb]);
  const otherRepeats = useMemo(() => (other ? blockRepeats(other) : null), [other]);

  const plainRgba = useMemo(
    () => (overlay ? overlayRgba(plainRepeats) : rgbaFor(PICTURE.pixels, (v) => PALETTE[v] ?? PALETTE[0])),
    [overlay, plainRepeats],
  );
  const ecbRgba = useMemo(
    () => (!ecb || !ecbRepeats ? new Uint8ClampedArray(PICTURE.pixels.length * 4) : overlay ? overlayRgba(ecbRepeats) : rgbaFor(ecb, cipherRgb)),
    [ecb, ecbRepeats, overlay],
  );
  const otherRgba = useMemo(
    () =>
      !other || !otherRepeats ? new Uint8ClampedArray(PICTURE.pixels.length * 4) : overlay ? overlayRgba(otherRepeats) : rgbaFor(other, cipherRgb),
    [other, otherRepeats, overlay],
  );

  const total = plainRepeats.blocks;
  const fmt = (n: number) => n.toLocaleString('en-US');
  const thirdName = third === 'cbc' ? 'CBC' : 'CTR';

  return (
    <>
      <div className="grid gap-px bg-border md:grid-cols-3">
        <PictureCanvas
          title="the picture (plaintext bytes)"
          titleColour={INK.plain}
          rgba={plainRgba}
          overlay={overlay}
          description="The original picture: a cartoon penguin on an ice floe under a sun, drawn with a few flat colours."
        />
        <PictureCanvas
          title="encrypted with ECB"
          titleColour={INK.cipher}
          rgba={ecbRgba}
          overlay={overlay}
          description="The picture encrypted with AES in ECB mode. The colours are scrambled, but the outline of the penguin and the sun is still plain to see."
        />
        <PictureCanvas
          title={`encrypted with ${thirdName}`}
          titleColour={INK.cipher}
          rgba={otherRgba}
          overlay={overlay}
          description={`The picture encrypted with AES in ${thirdName} mode: uniform noise with no trace of the outline.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Key</span>
          <OptionGroup<KeyChoice>
            aria-label="Key"
            options={[
              { value: 'random', label: 'Random key' },
              { value: 'zero', label: 'All-zero key' },
            ]}
            value={keyChoice}
            onValueChange={setKeyChoice}
          />
          <ActionButton
            onClick={() => {
              setKeyChoice('random');
              setSeed(freshSeed());
            }}
          >
            New random key
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Third picture</span>
          <OptionGroup<Third>
            aria-label="Mode for the third picture"
            options={[
              { value: 'cbc', label: 'CBC (chained)' },
              { value: 'ctr', label: 'CTR (counter)' },
            ]}
            value={third}
            onValueChange={setThird}
          />
          <ToggleButton pressed={overlay} onPressedChange={setOverlay}>
            Show repeated blocks
          </ToggleButton>
        </div>
        <div className="text-xs">
          <span className="text-muted-foreground">Key </span>
          <span className="break-all font-mono" style={{ color: INK.key }}>
            {Array.from(key, hex2).join(' ')}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(total)} label="16-byte blocks in each picture" />
          <DemoStat value={fmt(plainRepeats.repeated)} label="plaintext blocks with a twin" tone="cyan" />
          <DemoStat value={ecbRepeats ? fmt(ecbRepeats.repeated) : '—'} label="ECB blocks with a twin" tone="rose" alarming={!!ecbRepeats && ecbRepeats.repeated > 0} />
          <DemoStat value={otherRepeats ? fmt(otherRepeats.repeated) : '—'} label={`${thirdName} blocks with a twin`} tone="emerald" />
        </div>
        <DemoCallout>
          {ecbRepeats
            ? `${fmt(plainRepeats.repeated)} of the ${fmt(total)} plaintext blocks are exact copies of another block, because flat areas of colour make identical runs of 16 bytes. ECB turns equal blocks into equal blocks, so the same ${fmt(ecbRepeats.repeated)} blocks repeat after encryption (${fmt(plainRepeats.distinct)} different values before, ${fmt(ecbRepeats.distinct)} after) and the shape survives. ${thirdName} mixes in ${third === 'cbc' ? 'the previous ciphertext block' : 'a different counter value'} for every block, so ${otherRepeats ? fmt(otherRepeats.repeated) : '—'} blocks repeat.`
            : '—'}
          {keyChoice === 'zero' && ' An all-zero key is still a perfectly good AES key here: the leak is the mode, not the key.'}
        </DemoCallout>
        <Legend>
          {overlay ? (
            <>
              <Key colour={groupColour(0)}>most repeated block value</Key>
              <Key colour={groupColour(1)}>next most repeated</Key>
              <Key colour="#1e293b">block with no twin</Key>
            </>
          ) : (
            <>
              <Key colour={INK.plain}>plaintext: palette colours</Key>
              <Key colour={INK.cipher}>ciphertext: byte value from dark (00) to pale rose (ff)</Key>
            </>
          )}
        </Legend>
        <DemoNote>
          Each pixel is one byte, stored row by row, so a block is a run of 16 pixels within one row (the overlay draws the block
          boundaries). The encryption is real AES-128 on all {fmt(PICTURE.pixels.length)} bytes; a real image file would also have a
          header, left out here. A new key changes the ECB colours but not the outline. The demo keys come from a seeded generator; real
          keys come from a secure random source.
        </DemoNote>
      </DemoControls>
    </>
  );
}
