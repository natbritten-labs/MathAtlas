'use client';

import React, { useRef } from 'react';
import type { Family, MigrationCategory, RecordKind } from '@/lib/crypto/status';
import { INK, pointerPos } from '../shared/canvas';

/** Pieces shared by the three Where It Stands demos. */

export const SMALL = '10px ui-sans-serif, system-ui, sans-serif';

/** The dark panel behind every visual. */
export function Dark({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-3 p-4 ${className}`} style={{ background: INK.background }}>
      {children}
    </div>
  );
}

/** One colour per family of hard problem. Quantum-vulnerable (classical) schemes are slate. */
export const FAMILY_COLOUR: Record<Family, string> = {
  'module lattice': INK.lattice,
  'NTRU lattice': '#22d3ee',
  hash: INK.hash,
  code: '#f472b6',
  factoring: INK.measured,
  'elliptic curve': '#94a3b8',
};

export const FAMILY_LABEL: Record<Family, string> = {
  'module lattice': 'module lattices',
  'NTRU lattice': 'NTRU lattices',
  hash: 'hash functions',
  code: 'error-correcting codes',
  factoring: 'factoring (classical)',
  'elliptic curve': 'elliptic curves (classical)',
};

export const CATEGORY_COLOUR: Record<MigrationCategory, string> = {
  standards: INK.accent,
  browsers: INK.plain,
  servers: INK.key,
  messaging: '#f472b6',
  libraries: INK.lattice,
  government: INK.hash,
};

export const KIND_COLOUR: Record<RecordKind, string> = {
  factoring: INK.attack,
  'finite-field log': INK.secret,
  'curve log': INK.key,
  'hash collision': INK.hash,
};

/** Bytes as "1,184 B" or "49.9 kB" (1 kB = 1000 bytes). */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n < 10000) return `${Math.round(n).toLocaleString('en-GB')} B`;
  return `${(n / 1000).toFixed(1)} kB`;
}

/** A ratio as "37.8×", "3×" or "—". */
export function formatRatio(r: number | null): string {
  if (r === null || !Number.isFinite(r)) return '—';
  if (r >= 100) return `${Math.round(r).toLocaleString('en-GB')}×`;
  if (r >= 10) return `${r.toFixed(1)}×`;
  return `${+r.toFixed(2)}×`;
}

/**
 * Pointer handlers for dragging along a horizontal axis: `toValue` turns a canvas x into a value and
 * `onValue` receives it on press and while dragging. Taps work the same way.
 */
export function useHorizontalDrag(toValue: (px: number, width: number) => number, onValue: (v: number) => void) {
  const dragging = useRef(false);
  const fire = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    onValue(toValue(px, e.currentTarget.clientWidth));
  };
  return {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      fire(e);
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (dragging.current) fire(e);
    },
    onPointerUp: () => {
      dragging.current = false;
    },
    onPointerCancel: () => {
      dragging.current = false;
    },
  };
}

/** A decimal year as "Nov 2026". */
export function shortMonth(year: number): string {
  if (!Number.isFinite(year)) return '—';
  const y = Math.floor(year);
  const m = Math.min(11, Math.max(0, Math.floor((year - y) * 12)));
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m]} ${y}`;
}

/** An external source link. */
export function Source({ url, children = 'source' }: { url: string; children?: React.ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
      {children}
    </a>
  );
}
