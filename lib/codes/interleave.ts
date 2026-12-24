import { GF256 } from './gf';
import { rsDecode, rsEncode } from './reed-solomon';
import type { Rng } from './random';

/** Block interleaving: write the codewords as rows, send the columns. */
export function interleaveOrder(rows: number, cols: number, on: boolean): { row: number; col: number }[] {
  return Array.from({ length: rows * cols }, (_, i) => (on ? { row: i % rows, col: Math.floor(i / rows) } : { row: Math.floor(i / cols), col: i % cols }));
}

/** How many damaged symbols each row has after the channel spoils places from … from + length − 1. */
export function burstLoad(rows: number, cols: number, on: boolean, from: number, length: number): number[] {
  const load = new Array<number>(rows).fill(0);
  interleaveOrder(rows, cols, on).forEach(({ row }, i) => {
    if (i >= from && i < from + length) load[row]++;
  });
  return load;
}

/**
 * The compact disc's cross-interleaved Reed–Solomon code. Audio arrives in frames of 24 bytes (six
 * stereo samples of two 16-bit channels). The outer code C2 adds 4 bytes, making 28; byte i of the 28 is
 * then delayed by 4i frames; the inner code C1 adds 4 more, making the 32 that go on the disc.
 *
 * Reading runs backwards. C1 repairs up to two wrong bytes in a frame, and flags the whole frame when it
 * cannot. After the delays are undone, those flags are scattered over 109 frames, where C2 treats them
 * as erasures and can fill in up to four per frame.
 *
 * Simplifications, none of which changes what is tested here: the real standard puts C2's checks in
 * the middle of the frame, inverts the parity bytes, delays alternate bytes by one more frame, and
 * reorders samples so that lost ones have good neighbours. We keep the last of these in effect by
 * placing even-numbered and odd-numbered samples in separate halves, two frames apart, as the disc does.
 */
export const FRAME = 24;
export const DELAY = 4;
/** Frames between the first and last byte of one C2 codeword on the disc. */
export const SPAN = 27 * DELAY;

export function circEncode(frames: readonly (readonly number[])[]): number[][] {
  const c2 = frames.map((f) => rsEncode(GF256, f, 4));
  const zero = rsEncode(GF256, new Array<number>(FRAME).fill(0), 4);
  return Array.from({ length: frames.length + SPAN }, (_, t) => {
    const row = Array.from({ length: 28 }, (_, i) => (c2[t - DELAY * i] ?? zero)[i]);
    return rsEncode(GF256, row, 4);
  });
}

export interface CircResult {
  frames: number[][];
  /** Bytes still marked unreliable after both decoders, by frame. */
  lost: boolean[][];
  /** Disc frames C1 gave up on. */
  flagged: number;
}

export function circDecode(disc: readonly (readonly number[])[]): CircResult {
  const inner = disc.map((row) => {
    const r = rsDecode(GF256, row, 4);
    return { bytes: r.word.slice(0, 28), bad: !r.ok };
  });
  const count = disc.length - SPAN;
  const frames: number[][] = [];
  const lost: boolean[][] = [];
  for (let t = 0; t < count; t++) {
    const word = Array.from({ length: 28 }, (_, i) => inner[t + DELAY * i].bytes[i]);
    const flags = Array.from({ length: 28 }, (_, i) => inner[t + DELAY * i].bad);
    const erased = flags.flatMap((f, i) => (f ? [i] : []));
    const r = rsDecode(GF256, word, 4, erased);
    frames.push((r.ok ? r.word : word).slice(0, FRAME));
    lost.push(r.ok ? new Array<boolean>(FRAME).fill(false) : flags.slice(0, FRAME));
  }
  return { frames, lost, flagged: inner.filter((f) => f.bad).length };
}

/** Fill whole disc frames from … from + length − 1 with random bytes. */
export function scratchDisc(disc: readonly (readonly number[])[], from: number, length: number, rng: Rng): number[][] {
  return disc.map((row, t) => (t >= from && t < from + length ? row.map(() => Math.floor(rng() * 256)) : [...row]));
}

/**
 * Sizes on the disc. 7350 frames a second (44,100 samples ÷ 6) at the standard's 1.2 to 1.4 m/s: we use
 * 1.3. Each frame holds 192 bits of audio.
 */
export const MM_PER_FRAME = 1300 / 7350;
export const BITS_PER_FRAME = 8 * FRAME;

/**
 * One channel of samples in and out of frames. Sample s of frame t is stored two frames later when s is
 * odd, so that a short loss takes out alternate samples and the gaps can be bridged from both sides.
 */
const ODD_LAG = 2;

/** Pack 16-bit samples (six per frame per channel; both channels carry the same tone here) into frames. */
export function samplesToFrames(samples: readonly number[]): number[][] {
  const count = Math.ceil(samples.length / 6) + ODD_LAG;
  const frames = Array.from({ length: count }, () => new Array<number>(FRAME).fill(0));
  samples.forEach((v, i) => {
    const { frame, at } = slot(i);
    const u = v & 0xffff;
    for (const channel of [0, 1]) {
      frames[frame][at + 2 * channel] = u >> 8;
      frames[frame][at + 2 * channel + 1] = u & 255;
    }
  });
  return frames;
}

/** Even samples fill the first half of a frame, odd ones the second half of a later frame. */
function slot(i: number): { frame: number; at: number } {
  const s = i % 6;
  const odd = s % 2;
  return { frame: Math.floor(i / 6) + (odd ? ODD_LAG : 0), at: 4 * (odd ? 3 + (s - 1) / 2 : s / 2) };
}

export interface Playback {
  samples: number[];
  /** 'read' bytes decoded; 'bridged' by averaging the neighbours; 'muted' with no good neighbour on one side at least. */
  state: ('read' | 'bridged' | 'muted')[];
}

/** Unpack one channel, bridging single lost samples and muting longer gaps, as a player does. */
export function framesToSamples(result: CircResult, length: number): Playback {
  const raw = Array.from({ length }, (_, i) => {
    const { frame, at } = slot(i);
    const u = (result.frames[frame][at] << 8) | result.frames[frame][at + 1];
    return { v: u > 32767 ? u - 65536 : u, lost: result.lost[frame][at] || result.lost[frame][at + 1] };
  });
  const samples: number[] = [];
  const state: Playback['state'] = [];
  raw.forEach(({ v, lost }, i) => {
    const before = raw[i - 1];
    const after = raw[i + 1];
    if (!lost) {
      samples.push(v);
      state.push('read');
    } else if (before && after && !before.lost && !after.lost) {
      samples.push(Math.round((before.v + after.v) / 2));
      state.push('bridged');
    } else {
      samples.push(0);
      state.push('muted');
    }
  });
  return { samples, state };
}

/** Length of track under a round hole, for the turn of the spiral at radius r: the chord 2√(h² − (r − c)²). */
export function chordUnderHole(r: number, holeCentre: number, holeRadius: number): number {
  const d = r - holeCentre;
  if (Math.abs(d) >= holeRadius || r <= 0) return 0;
  // The turn is a circle about the disc's centre; the hole cuts an arc of it.
  const cos = (r * r + holeCentre * holeCentre - holeRadius * holeRadius) / (2 * r * holeCentre);
  return 2 * r * Math.acos(Math.max(-1, Math.min(1, cos)));
}
