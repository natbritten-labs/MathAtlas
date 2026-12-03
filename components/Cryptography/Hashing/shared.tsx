'use client';

import React from 'react';
import { INK } from '../shared/canvas';

/**
 * Pieces shared by the three Fingerprints demos: hex formatting for bytes and 32-bit words, a
 * compact count format, the hash-rate formatter and a labelled hex line that wraps on a phone.
 */

export const hex2 = (b: number) => b.toString(16).padStart(2, '0');
export const hex8 = (w: number) => (w >>> 0).toString(16).padStart(8, '0');

/** A digest in hex, grouped in 4-byte words. */
export function digestHex(bytes: Uint8Array): string {
  const s = Array.from(bytes, hex2).join('');
  return s.replace(/(.{8})(?=.)/g, '$1 ');
}

/** 12345 → "12,345"; non-finite → "—". */
export function count(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '—';
  return Math.round(n).toLocaleString('en-GB');
}

/** A rate or count that may be huge: plain digits up to a million, then "3.4 × 10¹²". */
export function big(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '—';
  if (Math.abs(n) < 1e6) return count(n);
  const e = Math.floor(Math.log10(n));
  const m = n / 10 ** e;
  const sup = String(e)
    .split('')
    .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
    .join('');
  return `${m.toFixed(1)} × 10${sup}`;
}

const SECONDS_PER_YEAR = 365.25 * 24 * 3600;

/** Seconds as a readable duration, from "0.2 s" to "3.1 × 10²⁰ years". */
export function duration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '—';
  if (seconds < 1) return `${seconds.toFixed(2)} s`;
  if (seconds < 120) return `${seconds.toFixed(1)} s`;
  if (seconds < 7200) return `${(seconds / 60).toFixed(0)} minutes`;
  if (seconds < 172800) return `${(seconds / 3600).toFixed(0)} hours`;
  if (seconds < SECONDS_PER_YEAR * 2) return `${(seconds / 86400).toFixed(0)} days`;
  return `${big(seconds / SECONDS_PER_YEAR)} years`;
}

/** A labelled hex string that wraps on a phone. */
export function HexLine({ name, text, colour }: { name: React.ReactNode; text: string; colour: string }) {
  return (
    <div className="text-xs">
      <span className="text-muted-foreground">{name} </span>
      <span className="break-all font-mono" style={{ color: colour }}>
        {text}
      </span>
    </div>
  );
}

/** The box listing what the attacker can see. */
export function EveSees({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-1 rounded-lg border border-red-400/40 p-3 text-xs">
      <div className="font-semibold" style={{ color: INK.attack }}>
        Eve sees
      </div>
      {children}
    </div>
  );
}
