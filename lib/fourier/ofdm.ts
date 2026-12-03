/**
 * A toy OFDM link, the scheme inside Wi-Fi, 4G/5G and DAB radio. Bits are
 * mapped to constellation points, one per subcarrier; an inverse FFT turns
 * the whole set into one time-domain symbol; a cyclic prefix (a copy of the
 * symbol's tail) is put in front; the channel adds echoes and noise; the
 * receiver drops the prefix, FFTs, divides out the channel and picks the
 * nearest constellation point.
 *
 * With a prefix at least as long as the echo, the echo's effect on each
 * subcarrier is a single complex multiplication, which is the whole point.
 */

import { fftInPlace, isPowerOfTwo } from './fft';
import { gaussianRandom, seededRandom } from './signals';
import type { Complex } from './types';

export type Modulation = 'qpsk' | '16qam';

export const BITS_PER_SYMBOL: Record<Modulation, number> = { qpsk: 2, '16qam': 4 };

/** Gray-coded amplitude levels for 2 bits on one axis of 16-QAM. */
const LEVELS_4 = [-3, -1, 3, 1]; // index = 2-bit value; adjacent levels differ in one bit
const QAM16_SCALE = 1 / Math.sqrt(10);

/** Constellation point for a group of bits (unit average energy). */
export function mapBits(bits: ArrayLike<number>, offset: number, mod: Modulation): Complex {
  if (mod === 'qpsk') {
    const s = Math.SQRT1_2;
    return { re: bits[offset] ? -s : s, im: bits[offset + 1] ? -s : s };
  }
  const i = LEVELS_4[(bits[offset] << 1) | bits[offset + 1]];
  const q = LEVELS_4[(bits[offset + 2] << 1) | bits[offset + 3]];
  return { re: i * QAM16_SCALE, im: q * QAM16_SCALE };
}

/** Every point of the constellation with its bit label, for drawing decision grids. */
export function constellation(mod: Modulation): { point: Complex; bits: number[] }[] {
  const k = BITS_PER_SYMBOL[mod];
  return Array.from({ length: 1 << k }, (_, v) => {
    const bits = Array.from({ length: k }, (_, b) => (v >> (k - 1 - b)) & 1);
    return { point: mapBits(bits, 0, mod), bits };
  });
}

/** Nearest-point decision, writing the decoded bits into `out` at `offset`. */
export function demap(z: Complex, mod: Modulation, out: Uint8Array, offset: number): void {
  if (mod === 'qpsk') {
    out[offset] = z.re < 0 ? 1 : 0;
    out[offset + 1] = z.im < 0 ? 1 : 0;
    return;
  }
  const level = (v: number) => {
    const x = v / QAM16_SCALE;
    const nearest = x < -2 ? -3 : x < 0 ? -1 : x < 2 ? 1 : 3;
    return LEVELS_4.indexOf(nearest);
  };
  const i = level(z.re);
  const q = level(z.im);
  out[offset] = (i >> 1) & 1;
  out[offset + 1] = i & 1;
  out[offset + 2] = (q >> 1) & 1;
  out[offset + 3] = q & 1;
}

export interface LinkSettings {
  modulation: Modulation;
  subcarriers: number;
  /** Cyclic prefix length in samples. */
  prefix: number;
  /** Signal-to-noise ratio per sample, in dB; Infinity for a clean channel. */
  snrDb: number;
  /** Echo delay in samples (0 for none) and its gain relative to the direct path. */
  echoDelay: number;
  echoGain: number;
  /** Divide each subcarrier by the channel's response before deciding. */
  equalize: boolean;
  /** OFDM symbols to send. */
  symbols: number;
  seed: number;
}

export interface LinkFrame {
  settings: LinkSettings;
  bits: Uint8Array;
  decoded: Uint8Array;
  bitErrors: number;
  /** Constellation points sent, symbol-major: tx[s * N + k]. */
  tx: Complex[];
  /** Points seen by the receiver after the FFT (and equaliser). */
  rx: Complex[];
  /** Time-domain samples sent, prefix included, for all symbols back to back. */
  txTime: { re: Float64Array; im: Float64Array };
  /** The same after the channel. */
  rxTime: { re: Float64Array; im: Float64Array };
  /** Channel frequency response per subcarrier. */
  channel: Complex[];
}

/** Send `symbols` OFDM symbols of random bits through the channel and decode them. */
export function simulateLink(settings: LinkSettings): LinkFrame {
  const { modulation, subcarriers: n, prefix, snrDb, echoDelay, echoGain, equalize, symbols, seed } = settings;
  if (!isPowerOfTwo(n)) throw new Error('subcarrier count must be a power of two');
  const k = BITS_PER_SYMBOL[modulation];
  const rand = seededRandom(seed);
  const bits = Uint8Array.from({ length: symbols * n * k }, () => (rand() < 0.5 ? 0 : 1));
  const len = n + prefix;
  const total = symbols * len;
  const txRe = new Float64Array(total);
  const txIm = new Float64Array(total);
  const tx: Complex[] = [];
  const scale = Math.sqrt(n); // keeps the average sample power at 1
  const re = new Float64Array(n);
  const im = new Float64Array(n);

  for (let s = 0; s < symbols; s++) {
    for (let c = 0; c < n; c++) {
      const z = mapBits(bits, (s * n + c) * k, modulation);
      tx.push(z);
      re[c] = z.re;
      im[c] = z.im;
    }
    fftInPlace(re, im, true);
    const base = s * len;
    for (let i = 0; i < n; i++) {
      txRe[base + prefix + i] = re[i] * scale;
      txIm[base + prefix + i] = im[i] * scale;
    }
    for (let i = 0; i < prefix; i++) {
      txRe[base + i] = txRe[base + n + i];
      txIm[base + i] = txIm[base + n + i];
    }
  }

  // channel: direct path + one echo, then white Gaussian noise
  const rxRe = new Float64Array(total);
  const rxIm = new Float64Array(total);
  for (let i = 0; i < total; i++) {
    rxRe[i] = txRe[i] + (echoDelay > 0 && i >= echoDelay ? echoGain * txRe[i - echoDelay] : 0);
    rxIm[i] = txIm[i] + (echoDelay > 0 && i >= echoDelay ? echoGain * txIm[i - echoDelay] : 0);
  }
  if (Number.isFinite(snrDb)) {
    const g = gaussianRandom(seededRandom(seed * 7919 + 1));
    const sigma = Math.sqrt(10 ** (-snrDb / 10) / 2);
    for (let i = 0; i < total; i++) {
      rxRe[i] += sigma * g();
      rxIm[i] += sigma * g();
    }
  }

  // the channel's response on each subcarrier: H[c] = 1 + g e^(−2πi c d / N)
  const channel: Complex[] = Array.from({ length: n }, (_, c) => {
    const a = (-2 * Math.PI * c * echoDelay) / n;
    return echoDelay > 0 ? { re: 1 + echoGain * Math.cos(a), im: echoGain * Math.sin(a) } : { re: 1, im: 0 };
  });

  const rx: Complex[] = [];
  const decoded = new Uint8Array(bits.length);
  for (let s = 0; s < symbols; s++) {
    const base = s * len + prefix;
    for (let i = 0; i < n; i++) {
      re[i] = rxRe[base + i] / scale;
      im[i] = rxIm[base + i] / scale;
    }
    fftInPlace(re, im, false);
    for (let c = 0; c < n; c++) {
      let z: Complex = { re: re[c], im: im[c] };
      if (equalize) {
        const h = channel[c];
        const d = h.re * h.re + h.im * h.im;
        z = { re: (z.re * h.re + z.im * h.im) / d, im: (z.im * h.re - z.re * h.im) / d };
      }
      rx.push(z);
      demap(z, modulation, decoded, (s * n + c) * k);
    }
  }

  let bitErrors = 0;
  for (let i = 0; i < bits.length; i++) if (bits[i] !== decoded[i]) bitErrors++;
  return {
    settings,
    bits,
    decoded,
    bitErrors,
    tx,
    rx,
    txTime: { re: txRe, im: txIm },
    rxTime: { re: rxRe, im: rxIm },
    channel,
  };
}
