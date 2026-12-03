'use client';

import React from 'react';
import { INK, SERIES } from '../shared/canvas';

/**
 * Pieces shared by the three Modes and Mistakes demos: hex formatting, the colour ramp that turns
 * ciphertext bytes into pixels, colours for groups of equal blocks, and the "Eve sees" box.
 */

export const hex2 = (b: number) => b.toString(16).padStart(2, '0');

/** Ciphertext byte → colour on a dark-to-rose ramp (the module's ciphertext colour), as [r, g, b]. */
export function cipherRgb(v: number): [number, number, number] {
  const t = v / 255;
  // Three stops: near-black, rose (INK.cipher), pale rose.
  const stops: [number, number, number][] = [
    [26, 10, 22],
    [251, 113, 133],
    [255, 228, 230],
  ];
  const [a, b, u] = t < 0.6 ? [stops[0], stops[1], t / 0.6] : [stops[1], stops[2], (t - 0.6) / 0.4];
  return [Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u), Math.round(a[2] + (b[2] - a[2]) * u)];
}

/** Colours for groups of equal blocks: group 0 is the most common value. */
export function groupColour(group: number): string {
  return SERIES[group % SERIES.length];
}

/** A translucent version of a #rrggbb colour. */
export function soft(colour: string, alpha: number): string {
  const n = parseInt(colour.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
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

/** A labelled hex string that wraps on a phone. */
export function HexLine({ name, bytes, colour }: { name: React.ReactNode; bytes: Uint8Array; colour: string }) {
  return (
    <div>
      <span className="text-muted-foreground">{name} </span>
      <span className="break-all font-mono" style={{ color: colour }}>
        {Array.from(bytes, hex2).join(' ')}
      </span>
    </div>
  );
}
