'use client';

import React, { useMemo } from 'react';
import { nameOf, vonNeumannValue, type PureSet } from '@/lib/set-theory/pure-sets';
import { INK, SERIES } from '../shared/canvas';

/**
 * A pure set drawn as bubbles inside bubbles: each set is a soft pill holding its members side by
 * side, and the empty set is a small ringed ∅. A von Neumann numeral wears the colour SERIES[n]
 * wherever it appears, so "3 contains 0, 1 and 2" can be seen without reading anything; other sets
 * are slate unless `colourOf` says otherwise. `emphasise` sets are drawn bright with a thick outline.
 * With `onPick`, the top-level members are buttons (tap, or Tab and Enter).
 */

const EMPTY_D = 12;
const PAD = 5;
const GAP = 4;

interface Box {
  set: PureSet;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  children: Box[];
}

function layout(root: PureSet): Box {
  const sizes = new Map<PureSet, { w: number; h: number }>();
  const measure = (s: PureSet): { w: number; h: number } => {
    const known = sizes.get(s);
    if (known) return known;
    let size: { w: number; h: number };
    if (s.members.length === 0) size = { w: EMPTY_D, h: EMPTY_D };
    else {
      const kids = s.members.map(measure);
      size = {
        w: kids.reduce((t, k) => t + k.w, 0) + GAP * (kids.length - 1) + 2 * PAD,
        h: Math.max(...kids.map((k) => k.h)) + 2 * PAD,
      };
    }
    sizes.set(s, size);
    return size;
  };
  const place = (s: PureSet, x: number, y: number, depth: number): Box => {
    const { w, h } = measure(s);
    const children: Box[] = [];
    let cx = x + PAD;
    for (const m of s.members) {
      const k = measure(m);
      children.push(place(m, cx, y + (h - k.h) / 2, depth + 1));
      cx += k.w + GAP;
    }
    return { set: s, x, y, w, h, depth, children };
  };
  return place(root, 0, 0, 0);
}

/** The colour a set is drawn in by default: its numeral's colour, or slate. */
export function numeralColour(s: PureSet): string {
  const n = vonNeumannValue(s);
  return n === null ? INK.universe : SERIES[n % SERIES.length];
}

export function SetBubbles({
  set,
  colourOf = numeralColour,
  emphasise,
  onPick,
  picked,
  minWidth = 120,
  maxHeight = 260,
  ariaLabel,
  className,
}: {
  set: PureSet;
  colourOf?: (s: PureSet, depth: number) => string;
  emphasise?: (s: PureSet, depth: number) => boolean;
  onPick?: (member: PureSet) => void;
  picked?: PureSet | null;
  /** The narrowest the drawing is laid out at, in drawing units, so ∅ alone does not fill the page. */
  minWidth?: number;
  maxHeight?: number;
  ariaLabel: string;
  className?: string;
}) {
  const root = useMemo(() => layout(set), [set]);
  const margin = 6;
  const vw = Math.max(root.w, minWidth) + 2 * margin;
  const vh = root.h + 2 * margin;
  const ox = (vw - root.w) / 2;

  const draw = (b: Box, top: boolean): React.ReactNode => {
    const colour = colourOf(b.set, b.depth);
    const strong = emphasise?.(b.set, b.depth) ?? false;
    const isPicked = picked != null && b.depth === 1 && picked === b.set;
    const x = ox + b.x;
    const y = margin + b.y;
    const shape =
      b.set.members.length === 0 ? (
        <g>
          <circle cx={x + b.w / 2} cy={y + b.h / 2} r={b.w / 2 - 1} fill={INK.background} stroke={colour} strokeWidth={strong ? 2.2 : 1.4} />
          <line x1={x + 2.5} y1={y + b.h - 2.5} x2={x + b.w - 2.5} y2={y + 2.5} stroke={colour} strokeWidth={1.2} />
        </g>
      ) : (
        <rect
          x={x}
          y={y}
          width={b.w}
          height={b.h}
          rx={Math.min(b.w, b.h) / 2}
          fill={colour}
          fillOpacity={strong ? 0.32 : 0.12}
          stroke={colour}
          strokeWidth={strong ? 2.6 : top ? 1.8 : 1.2}
        />
      );
    const inner = (
      <>
        {shape}
        {isPicked && <rect x={x - 3} y={y - 3} width={b.w + 6} height={b.h + 6} rx={Math.min(b.w, b.h) / 2 + 3} fill="none" stroke={INK.handle} strokeWidth={2} strokeDasharray="4 3" />}
        {b.children.map((c, i) => (
          <React.Fragment key={i}>{draw(c, false)}</React.Fragment>
        ))}
      </>
    );
    if (onPick && b.depth === 1) {
      return (
        <g
          role="button"
          tabIndex={0}
          aria-label={`Member ${nameOf(b.set)}`}
          aria-pressed={isPicked}
          className="cursor-pointer outline-none focus-visible:[&>*:first-child]:stroke-white"
          onClick={() => onPick(b.set)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPick(b.set);
            }
          }}
        >
          <rect x={x - 2} y={y - 2} width={b.w + 4} height={b.h + 4} fill="transparent" />
          {inner}
        </g>
      );
    }
    return inner;
  };

  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} className={className ?? 'block h-auto w-full'} style={{ maxHeight }} role={onPick ? 'group' : 'img'} aria-label={ariaLabel}>
      {draw(root, true)}
    </svg>
  );
}
