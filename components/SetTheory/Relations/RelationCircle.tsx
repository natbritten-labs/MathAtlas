'use client';

import React, { useId, useState } from 'react';
import type { Relation } from '@/lib/set-theory/relations';
import { INK } from '../shared/canvas';

/**
 * A relation on one set drawn as a directed graph: the elements as discs on a circle, an arrow
 * a → b for every pair a R b, and a small loop for a R a. Arrows bow slightly to one side, so a pair
 * of arrows a → b and b → a shows as two separate arcs.
 *
 * Toggling (when `onToggle` is given): tap one element, then another, to add or remove that arrow;
 * tap the picked element again for its loop. By keyboard: Tab to an element, Enter or Space to pick
 * it, Tab to the second, Enter or Space. Escape cancels a pick.
 *
 * `pairStyle(a, b)` colours an arrow that is present ('witness' rose, 'added' blue); `ghosts` are
 * arrows that are missing but needed for a property, drawn dashed in rose; `pivot` rings one element
 * (the k of Warshall's algorithm).
 */

export type PairStyle = 'witness' | 'added' | null;

interface RelationCircleProps {
  value: Relation;
  names: readonly string[];
  onToggle?: (a: number, b: number) => void;
  pairStyle?: (a: number, b: number) => PairStyle;
  ghosts?: readonly (readonly [number, number])[];
  pivot?: number | null;
  ariaLabel: string;
}

const SIZE = 300;
const C = SIZE / 2;
const RING = 108;
const R = 16;
const BOW = 0.16;

function position(i: number, n: number): [number, number] {
  const t = -Math.PI / 2 + (2 * Math.PI * i) / n;
  return [C + RING * Math.cos(t), C + RING * Math.sin(t)];
}

const unit = (dx: number, dy: number): [number, number] => {
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
};

function head(x: number, y: number, ux: number, uy: number, size = 9): string {
  const bx = x - ux * size;
  const by = y - uy * size;
  return `${x},${y} ${bx - uy * size * 0.5},${by + ux * size * 0.5} ${bx + uy * size * 0.5},${by - ux * size * 0.5}`;
}

/** The path and arrowhead for a → b (a ≠ b), bowed to the left of the direction of travel. */
function edgeGeometry(p: [number, number], q: [number, number]): { d: string; tip: string } {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const cx = (p[0] + q[0]) / 2 + dy * BOW;
  const cy = (p[1] + q[1]) / 2 - dx * BOW;
  const [sx, sy] = unit(cx - p[0], cy - p[1]);
  const [ex, ey] = unit(cx - q[0], cy - q[1]);
  const start: [number, number] = [p[0] + sx * R, p[1] + sy * R];
  const end: [number, number] = [q[0] + ex * (R + 2), q[1] + ey * (R + 2)];
  return { d: `M ${start[0]} ${start[1]} Q ${cx} ${cy} ${end[0]} ${end[1]}`, tip: head(end[0], end[1], -ex, -ey) };
}

/** A loop at element a, outside the circle. */
function loopGeometry(p: [number, number]): { cx: number; cy: number; r: number; tip: string } {
  const [ox, oy] = unit(p[0] - C, p[1] - C);
  const r = 11;
  const cx = p[0] + ox * (R + r - 4);
  const cy = p[1] + oy * (R + r - 4);
  // Arrowhead where the loop re-enters the disc, pointing back towards it.
  const ang = Math.atan2(oy, ox) + 2.2;
  const tx = cx + r * Math.cos(ang);
  const ty = cy + r * Math.sin(ang);
  const [ux, uy] = unit(p[0] - tx, p[1] - ty);
  return { cx, cy, r, tip: head(tx + ux * 2, ty + uy * 2, ux, uy, 7) };
}

export function RelationCircle({ value, names, onToggle, pairStyle, ghosts = [], pivot = null, ariaLabel }: RelationCircleProps) {
  const n = names.length;
  const uid = useId();
  const [picked, setPicked] = useState<number | null>(null);
  // Forget a pick made before the set changed size, so it cannot point past the end.
  const [pickKey, setPickKey] = useState(n);
  if (pickKey !== n) {
    setPickKey(n);
    setPicked(null);
  }
  const [announce, setAnnounce] = useState('');
  const pos = Array.from({ length: n }, (_, i) => position(i, n));

  const choose = (i: number) => {
    if (!onToggle) return;
    if (picked === null) {
      setPicked(i);
      setAnnounce(`Picked ${names[i]}. Now choose where the arrow goes.`);
      return;
    }
    const had = !!value[picked]?.[i];
    onToggle(picked, i);
    setAnnounce(`${had ? 'Removed' : 'Added'} the arrow ${names[picked]} → ${names[i]}.`);
    setPicked(null);
  };

  const colourOf = (a: number, b: number): string => {
    const s = pairStyle?.(a, b) ?? null;
    return s === 'witness' ? INK.bad : s === 'added' ? INK.result : INK.arrow;
  };

  const edges: React.ReactNode[] = [];
  const loops: React.ReactNode[] = [];
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      if (!value[a]?.[b]) continue;
      const col = colourOf(a, b);
      const s = pairStyle?.(a, b) ?? null;
      const w = s ? 2.6 : 1.6;
      if (a === b) {
        const g = loopGeometry(pos[a]);
        loops.push(
          <g key={`l${a}`}>
            <circle cx={g.cx} cy={g.cy} r={g.r} fill="none" stroke={col} strokeWidth={w} />
            <polygon points={g.tip} fill={col} />
          </g>,
        );
      } else {
        const g = edgeGeometry(pos[a], pos[b]);
        edges.push(
          <g key={`e${a}-${b}`}>
            <path d={g.d} fill="none" stroke={col} strokeWidth={w} />
            <polygon points={g.tip} fill={col} />
          </g>,
        );
      }
    }

  const ghostEls = ghosts.map(([a, b]) => {
    if (a >= n || b >= n) return null;
    if (a === b) {
      const g = loopGeometry(pos[a]);
      return (
        <g key={`g${a}-${b}`}>
          <circle cx={g.cx} cy={g.cy} r={g.r} fill="none" stroke={INK.bad} strokeWidth={2} strokeDasharray="4 3" />
          <polygon points={g.tip} fill={INK.bad} opacity={0.7} />
        </g>
      );
    }
    const g = edgeGeometry(pos[a], pos[b]);
    return (
      <g key={`g${a}-${b}`}>
        <path d={g.d} fill="none" stroke={INK.bad} strokeWidth={2} strokeDasharray="5 4" />
        <polygon points={g.tip} fill={INK.bad} opacity={0.7} />
      </g>
    );
  });

  const arrowList: string[] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (value[a]?.[b]) arrowList.push(`${names[a]} → ${names[b]}`);

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="mx-auto block w-full max-w-[340px] rounded-lg"
        style={{ background: INK.background }}
        role="group"
        aria-label={ariaLabel}
        aria-describedby={`${uid}-desc`}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setPicked(null);
        }}
      >
        {edges}
        {loops}
        {ghostEls}
        {pos.map(([x, y], i) => {
          const isPicked = picked === i;
          const isPivot = pivot === i;
          return (
            <g
              key={i}
              role={onToggle ? 'button' : undefined}
              tabIndex={onToggle ? 0 : undefined}
              aria-label={
                onToggle
                  ? `${names[i]}${isPicked ? ', picked: choose the end of the arrow, or this element again for its loop' : picked !== null ? `: draw or remove the arrow ${names[picked]} → ${names[i]}` : ': pick as the start of an arrow'}`
                  : undefined
              }
              aria-pressed={onToggle ? isPicked : undefined}
              className={onToggle ? 'cursor-pointer outline-none [&:focus-visible>circle.ring]:opacity-100' : undefined}
              onClick={() => choose(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  choose(i);
                }
              }}
            >
              {/* A larger invisible target for fingers. */}
              <circle cx={x} cy={y} r={R + 8} fill="transparent" />
              <circle className="ring" cx={x} cy={y} r={R + 5} fill="none" stroke={INK.text} strokeWidth={1.5} opacity={0} />
              {isPivot && <circle cx={x} cy={y} r={R + 6} fill="none" stroke={INK.text} strokeWidth={2} strokeDasharray="3 3" />}
              <circle cx={x} cy={y} r={R} fill={INK.aSoft} stroke={isPicked ? INK.handle : INK.a} strokeWidth={isPicked ? 3.5 : 2} />
              <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={600} fill={INK.text} style={{ pointerEvents: 'none' }}>
                {names[i]}
              </text>
            </g>
          );
        })}
      </svg>
      <p id={`${uid}-desc`} className="sr-only">
        {arrowList.length ? `Arrows: ${arrowList.join(', ')}.` : 'No arrows: the empty relation.'}
      </p>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
