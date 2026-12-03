'use client';

import React from 'react';
import { fromHex, utf8 } from '@/lib/crypto/bytes';
import type { AesStep } from '@/lib/crypto/aes';
import { INK, MONO, label } from '../shared/canvas';

/**
 * Pieces shared by the three Block Ciphers demos: the FIPS 197 example, reading a 16-byte block or
 * key typed as text or hex, and drawing the 4 × 4 AES state on a canvas (byte i in row i mod 4,
 * column ⌊i/4⌋, as in FIPS 197).
 */

/** FIPS 197, Appendix B. */
export const FIPS_KEY = fromHex('2b7e151628aed2a6abf7158809cf4f3c')!;
export const FIPS_PLAIN = fromHex('3243f6a8885a308d313198a2e0370734')!;
export const FIPS_CIPHER = '3925841d02dc09fbdc118597196a0b32';

export type InputMode = 'text' | 'hex';

export interface ParsedBlock {
  bytes: Uint8Array | null;
  /** A short note on what was done to the input, or why it was refused. */
  note: string | null;
}

/** At most this many characters may be typed in a text box (UTF-8 may make more bytes; only 16 are used). */
const TEXT_LIMIT = 32;

/** Read 16 bytes from what the reader typed: text as UTF-8 (padded with zero bytes or cut), or 32 hex digits. */
export function parseBlock(input: string, mode: InputMode): ParsedBlock {
  if (mode === 'hex') {
    const clean = input.replace(/\s+/g, '').toLowerCase();
    if (clean.length !== 32) return { bytes: null, note: `Needs exactly 32 hex digits (16 bytes); this has ${clean.length}.` };
    const bytes = fromHex(clean);
    return bytes ? { bytes, note: null } : { bytes: null, note: 'Only the digits 0–9 and letters a–f are hex.' };
  }
  const raw = utf8(input);
  const bytes = new Uint8Array(16);
  bytes.set(raw.slice(0, 16));
  if (raw.length === 0) return { bytes, note: 'Empty, so all 16 bytes are zero.' };
  if (raw.length < 16) return { bytes, note: `${raw.length} byte${raw.length === 1 ? '' : 's'}, padded with ${16 - raw.length} zero byte${raw.length === 15 ? '' : 's'} to make a block.` };
  if (raw.length > 16) return { bytes, note: `${raw.length} bytes in UTF-8: only the first 16 make the block.` };
  return { bytes, note: null };
}

export const STEP_NAMES: Record<AesStep, string> = {
  input: 'Input',
  SubBytes: 'SubBytes',
  ShiftRows: 'ShiftRows',
  MixColumns: 'MixColumns',
  AddRoundKey: 'AddRoundKey',
};

export const hex2 = (b: number) => b.toString(16).padStart(2, '0');

/** A dark hue for a byte value, so scrambling shows as a change of colour. */
function byteColour(v: number, alpha = 1): string {
  const hue = Math.round((v / 256) * 300 + 190) % 360;
  return `hsla(${hue}, 55%, ${24 + (v % 16)}%, ${alpha})`;
}

export interface GridOptions {
  /** Bytes to outline (selected or highlighted), with a colour each. */
  outline?: Map<number, string>;
  /** Bytes to draw dimmed. */
  dim?: Set<number>;
  /** Per-byte opacity (for fading a new state in). */
  alpha?: (i: number) => number;
  /** Per-byte offset in cells, for sliding rows (ShiftRows). */
  offsetX?: (i: number) => number;
  /** Clip the grid to its own square (needed while rows slide). */
  clip?: boolean;
  title?: string;
  titleColour?: string;
}

/** Draw a 4 × 4 state of hex cells with its top-left corner at (x, y) and the given cell size. */
export function drawStateGrid(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, state: Uint8Array, opts: GridOptions = {}) {
  const size = cell * 4;
  if (opts.title) label(ctx, opts.title, x + size / 2, y - 12, opts.titleColour ?? INK.text, 'center');
  ctx.save();
  if (opts.clip) {
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.clip();
  }
  const font = `${Math.max(9, Math.min(15, Math.floor(cell * 0.38)))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  for (let i = 0; i < 16; i++) {
    const row = i % 4;
    const col = Math.floor(i / 4);
    const dx = opts.offsetX ? opts.offsetX(i) : 0;
    const draws = [col + dx];
    // A row sliding left wraps round: draw its copy one grid-width to the right too.
    if (opts.clip && col + dx < 0) draws.push(col + dx + 4);
    for (const c of draws) {
      const cx = x + c * cell;
      const cy = y + row * cell;
      ctx.globalAlpha = (opts.dim?.has(i) ? 0.35 : 1) * (opts.alpha ? opts.alpha(i) : 1);
      ctx.fillStyle = byteColour(state[i]);
      ctx.fillRect(cx + 1, cy + 1, cell - 2, cell - 2);
      ctx.fillStyle = INK.text;
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hex2(state[i]), cx + cell / 2, cy + cell / 2 + 1);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.strokeStyle = INK.grid;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  if (opts.outline) {
    for (const [i, colour] of opts.outline) {
      const row = i % 4;
      const col = Math.floor(i / 4);
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + col * cell + 2, y + row * cell + 2, cell - 4, cell - 4);
    }
  }
}

/** Which byte of a grid at (x, y) with this cell size a pointer is over, or null. */
export function hitGrid(px: number, py: number, x: number, y: number, cell: number): number | null {
  const col = Math.floor((px - x) / cell);
  const row = Math.floor((py - y) / cell);
  if (col < 0 || col > 3 || row < 0 || row > 3) return null;
  return 4 * col + row;
}

/** Draw the 128 bits of a block as a 4 × 4 grid of bytes, each byte two rows of four bits (top bit first). */
export function drawBitGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  bytes: Uint8Array,
  opts: { changed?: Uint8Array; mark?: number | null; title?: string; titleColour?: string } = {},
) {
  const size = cell * 4;
  if (opts.title) label(ctx, opts.title, x + size / 2, y - 12, opts.titleColour ?? INK.text, 'center');
  const bit = cell / 4;
  for (let i = 0; i < 16; i++) {
    const row = i % 4;
    const col = Math.floor(i / 4);
    for (let j = 0; j < 8; j++) {
      const bx = x + col * cell + (j % 4) * bit;
      const by = y + row * cell + (j < 4 ? 0 : bit) + cell / 4;
      const on = (bytes[i] >> (7 - j)) & 1;
      const changed = opts.changed ? ((opts.changed[i] >> (7 - j)) & 1) === 1 : false;
      ctx.fillStyle = changed ? INK.changed : on ? INK.bitOn : INK.bitOff;
      ctx.globalAlpha = changed || on ? 0.95 : 1;
      ctx.fillRect(bx + 1, by + 1, bit - 2, bit - 2);
      if (opts.mark === 8 * i + j) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 0.5, by - 0.5, bit + 1, bit + 1);
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = INK.grid;
  ctx.lineWidth = 1;
  for (let k = 0; k <= 4; k++) {
    ctx.beginPath();
    ctx.moveTo(x + k * cell, y);
    ctx.lineTo(x + k * cell, y + size);
    ctx.moveTo(x, y + k * cell);
    ctx.lineTo(x + size, y + k * cell);
    ctx.stroke();
  }
  ctx.font = MONO;
}

/** Which bit (0 = top bit of byte 0) of a bit grid a pointer is over, or null. */
export function hitBitGrid(px: number, py: number, x: number, y: number, cell: number): number | null {
  const byte = hitGrid(px, py, x, y, cell);
  if (byte === null) return null;
  const bit = cell / 4;
  const lx = px - x - Math.floor(byte / 4) * cell;
  const ly = py - y - (byte % 4) * cell - cell / 4;
  if (ly < 0 || ly >= 2 * bit) return null;
  const j = Math.min(3, Math.floor(lx / bit)) + (ly < bit ? 0 : 4);
  return 8 * byte + j;
}

/** A labelled text box for a block or key. */
export function BlockInput({
  label: name,
  value,
  onChange,
  mode,
  note,
  colour,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  mode: InputMode;
  note: string | null;
  colour: string;
}) {
  return (
    <label className="block min-w-0 flex-1 text-xs text-muted-foreground">
      <span className="mb-1 flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-2 w-2 rounded-full" style={{ background: colour }} />
        {name}
      </span>
      <input
        type="text"
        value={value}
        spellCheck={false}
        autoComplete="off"
        maxLength={mode === 'hex' ? 48 : TEXT_LIMIT}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
      />
      {note && <span className="mt-1 block">{note}</span>}
    </label>
  );
}
