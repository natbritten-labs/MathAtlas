'use client';

import React from 'react';
import { INK, splitColour } from '../shared/canvas';

/*
 * Helpers shared by the three Reciprocity demos: one colour per factorisation
 * pattern, the words for a pattern, and a legend of swatches.
 */

const ROOTLESS_TWO_FACTORS = '#fb923c';
const ROOTLESS_MANY_FACTORS = '#2dd4bf';

/**
 * The module's split colour (by number of roots), with two extra colours so
 * that patterns with no roots at all can still be told apart: irreducible
 * stays slate, two rootless factors (2+2, 3+3) are orange, three or more
 * (2+2+2) teal.
 */
export function patternColour(degrees: readonly number[]): string {
  const roots = degrees.filter((d) => d === 1).length;
  if (roots > 0 || degrees.length <= 1) return splitColour(degrees);
  return degrees.length === 2 ? ROOTLESS_TWO_FACTORS : ROOTLESS_MANY_FACTORS;
}

export function keyDegrees(key: string): number[] {
  return key === '' ? [] : key.split('+').map(Number);
}

const DEGREE_NAMES = ['constant', 'linear', 'quadratic', 'cubic', 'quartic', 'quintic', 'sextic'];

/** "(quadratic)(linear)" for [2, 1]. */
export function patternWords(degrees: readonly number[]): string {
  return degrees.map((d) => `(${DEGREE_NAMES[d] ?? `degree ${d}`})`).join('');
}

/** A plain description: "splits completely", "irreducible", or the shape. */
export function patternPhrase(degrees: readonly number[]): string {
  if (degrees.length === 0) return 'constant';
  if (degrees.every((d) => d === 1)) return degrees.length === 1 ? 'linear' : 'splits completely';
  if (degrees.length === 1) return 'irreducible';
  return patternWords(degrees);
}

export function rootsPhrase(count: number): string {
  if (count === 0) return 'no roots';
  return count === 1 ? '1 root' : `${count} roots`;
}

export function withAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

export function percent(x: number, digits = 1): string {
  return `${(100 * x).toFixed(digits)}%`;
}

export interface LegendItem {
  colour: string;
  label: string;
}

/** A wrapping row of colour swatches with labels. */
export function Legend({ items }: { items: readonly LegendItem[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-3 w-3 rounded-sm"
            style={{ background: item.colour }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export const RAMIFIED_LEGEND: LegendItem = { colour: INK.bad, label: 'repeated root (p divides the discriminant)' };
