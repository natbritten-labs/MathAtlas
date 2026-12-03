'use client';

import React, { useId, useRef, useState } from 'react';
import { cycles } from '@/lib/set-theory/functions';
import { INK, SERIES } from '../shared/canvas';

/**
 * A permutation of {0, …, n − 1} drawn as arrows between slots on a circle, each cycle in its own
 * SERIES colour (fixed points grey). Optional tokens ride along the arrows: token i sits in slot
 * `at[i]` and, while `t` runs from 0 to 1, slides along the arrow out of that slot.
 *
 * Editing (when `onRetarget` is given): tap a slot, then the slot its arrow should point to (or use
 * Enter on focused slots; the arrow keys move around the circle). The caller keeps the map a
 * bijection by swapping targets (see `retarget` in lib/set-theory/composition.ts).
 */

const SIZE = 300;
const CX = SIZE / 2;
const CY = SIZE / 2;
const RING = 108;
const R = 17;
const FIXED = '#94a3b8';

type Pt = [number, number];

function slot(k: number, n: number): Pt {
  const a = -Math.PI / 2 + (2 * Math.PI * k) / n;
  return [CX + RING * Math.cos(a), CY + RING * Math.sin(a)];
}

/** The curve of the arrow from slot u to slot v: a quadratic bent towards the centre and to one side. */
function curve(u: number, v: number, n: number): { p0: Pt; c: Pt; p1: Pt } | { loop: Pt; radius: number; at: Pt } {
  const p0 = slot(u, n);
  if (u === v) {
    const a = -Math.PI / 2 + (2 * Math.PI * u) / n;
    // A small loop on the inside of the ring, clear of the labels outside it.
    return { loop: [p0[0] - (R + 9) * Math.cos(a), p0[1] - (R + 9) * Math.sin(a)], radius: 11, at: p0 };
  }
  const p1 = slot(v, n);
  const mx = (p0[0] + p1[0]) / 2;
  const my = (p0[1] + p1[1]) / 2;
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  // Pull towards the centre a little, and push to the right of the direction of travel so that the
  // two arrows of a 2-cycle do not overlap.
  const side = 16 + 0.08 * len;
  const c: Pt = [mx + (CX - mx) * 0.25 - (dy / len) * side, my + (CY - my) * 0.25 + (dx / len) * side];
  return { p0, c, p1 };
}

function bez(p0: Pt, c: Pt, p1: Pt, t: number): Pt {
  const s = 1 - t;
  return [s * s * p0[0] + 2 * s * t * c[0] + t * t * p1[0], s * s * p0[1] + 2 * s * t * c[1] + t * t * p1[1]];
}

/** Where a token is, a fraction t of the way along the arrow out of slot u. */
function along(u: number, v: number, n: number, t: number): Pt {
  const k = curve(u, v, n);
  if ('loop' in k) {
    // A small circle into the ring and back, through the slot's centre, beside the drawn loop.
    const a = -Math.PI / 2 + (2 * Math.PI * u) / n;
    const rho = 12;
    const cx = k.at[0] - rho * Math.cos(a);
    const cy = k.at[1] - rho * Math.sin(a);
    const ang = a + 2 * Math.PI * t;
    return [cx + rho * Math.cos(ang), cy + rho * Math.sin(ang)];
  }
  return bez(k.p0, k.c, k.p1, t);
}

/** The first parameter at which the curve leaves the disc around its start, and the last before the end disc. */
function trim(p0: Pt, c: Pt, p1: Pt): [number, number] {
  const out = (t: number, centre: Pt) => {
    const [x, y] = bez(p0, c, p1, t);
    return Math.hypot(x - centre[0], y - centre[1]);
  };
  let lo = 0;
  let hi = 0.5;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (out(mid, p0) < R + 2) lo = mid;
    else hi = mid;
  }
  const t0 = hi;
  lo = 0.5;
  hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (out(mid, p1) > R + 3) lo = mid;
    else hi = mid;
  }
  return [t0, lo];
}

function ArrowPath({ u, v, n, colour, dim }: { u: number; v: number; n: number; colour: string; dim?: boolean }) {
  const k = curve(u, v, n);
  if ('loop' in k) {
    const [lx, ly] = k.loop;
    return (
      <circle cx={lx} cy={ly} r={k.radius} fill="none" stroke={colour} strokeWidth={1.8} opacity={dim ? 0.35 : 0.9} />
    );
  }
  const [t0, t1] = trim(k.p0, k.c, k.p1);
  const a = bez(k.p0, k.c, k.p1, t0);
  const b = bez(k.p0, k.c, k.p1, t1);
  // Control point of the sub-curve between t0 and t1 (de Casteljau on a quadratic).
  const lerp = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const c1 = lerp(lerp(k.p0, k.c, t0), lerp(k.c, k.p1, t0), (t1 - t0) / (1 - t0));
  const dx = b[0] - c1[0];
  const dy = b[1] - c1[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const hx = b[0] - ux * 9;
  const hy = b[1] - uy * 9;
  return (
    <g opacity={dim ? 0.35 : 1}>
      <path d={`M ${a[0]} ${a[1]} Q ${c1[0]} ${c1[1]} ${hx} ${hy}`} fill="none" stroke={colour} strokeWidth={2} strokeLinecap="round" />
      <polygon points={`${b[0]},${b[1]} ${hx - uy * 4.5},${hy + ux * 4.5} ${hx + uy * 4.5},${hy - ux * 4.5}`} fill={colour} />
    </g>
  );
}

/** The colour of each element: its cycle's SERIES colour, grey for a fixed point. */
export function cycleColours(p: readonly number[]): string[] {
  const out = new Array<string>(p.length).fill(FIXED);
  const cs = cycles(p);
  if (!cs) return out;
  let k = 0;
  for (const c of cs) {
    if (c.length === 1) continue;
    for (const x of c) out[x] = SERIES[k % SERIES.length];
    k++;
  }
  return out;
}

export function PermutationCircle({
  p,
  names,
  at,
  t = 0,
  onRetarget,
  ariaLabel,
  className,
}: {
  p: readonly number[];
  names: readonly string[];
  /** Token i is in slot at[i]; omit for no tokens. */
  at?: readonly number[];
  /** How far the tokens are along their current arrows (0 to 1). */
  t?: number;
  onRetarget?: (from: number, to: number) => void;
  ariaLabel: string;
  className?: string;
}) {
  const n = p.length;
  const uid = useId();
  const colours = cycleColours(p);
  const [pending, setPending] = useState<number | null>(null);
  // Forget a pick made before the set changed size, so it cannot point past the end.
  const [pickKey, setPickKey] = useState(n);
  if (pickKey !== n) {
    setPickKey(n);
    setPending(null);
  }
  const [announce, setAnnounce] = useState('');
  const refs = useRef(new Map<number, SVGGElement>());

  const tap = (k: number) => {
    if (!onRetarget) return;
    if (pending === null) {
      setPending(k);
      setAnnounce(`${names[k]} picked; its arrow goes to ${names[p[k]]}. Choose its new target.`);
      return;
    }
    if (pending === k) {
      if (p[k] !== k) {
        // Pressing the picked slot again makes it a fixed point.
        onRetarget(k, k);
        setAnnounce(`${names[k]} now goes to itself.`);
      } else setAnnounce(`${names[k]} put down.`);
    } else {
      onRetarget(pending, k);
      setAnnounce(`${names[pending]} now goes to ${names[k]}; the element that went to ${names[k]} now goes to ${names[p[pending]]}.`);
    }
    setPending(null);
  };

  const onKey = (e: React.KeyboardEvent, k: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tap(k);
    } else if (e.key === 'Escape') {
      setPending(null);
    } else if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : n - 1;
      refs.current.get((k + d) % n)?.focus();
    }
  };

  const description = `Permutation: ${p.map((y, i) => `${names[i]} ↦ ${names[y]}`).join(', ')}.`;

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="block h-auto w-full select-none" role="group" aria-label={ariaLabel} aria-describedby={`${uid}-d`}>
        <rect x={0} y={0} width={SIZE} height={SIZE} rx={12} fill={INK.background} />
        <circle cx={CX} cy={CY} r={RING} fill="none" stroke={INK.grid} strokeWidth={1} strokeDasharray="2 5" />
        {p.map((v, u) => (
          <ArrowPath key={`a${u}`} u={u} v={v} n={n} colour={colours[u]} dim={pending !== null && pending !== u} />
        ))}
        {Array.from({ length: n }, (_, k) => {
          const [x, y] = slot(k, n);
          const picked = pending === k;
          const live = !!onRetarget;
          return (
            <g
              key={`s${k}`}
              ref={(el) => {
                if (el) refs.current.set(k, el);
                else refs.current.delete(k);
              }}
              role={live ? 'button' : undefined}
              tabIndex={live ? 0 : undefined}
              aria-pressed={live ? picked : undefined}
              aria-label={
                live
                  ? pending !== null && !picked
                    ? `Send ${names[pending]} to ${names[k]}`
                    : `${names[k]}, goes to ${names[p[k]]}${picked ? '; picked: choose its new target, or press again to make it a fixed point' : ''}`
                  : undefined
              }
              onClick={live ? () => tap(k) : undefined}
              onKeyDown={live ? (e) => onKey(e, k) : undefined}
              className="focus-visible:outline-none [&:focus-visible>.focus-ring]:opacity-100"
              style={{ cursor: live ? 'pointer' : 'default' }}
            >
              {live && <circle cx={x} cy={y} r={R + 6} fill="transparent" />}
              {picked && <circle cx={x} cy={y} r={R + 6} fill={INK.accentSoft} stroke={INK.handle} strokeWidth={3} />}
              <circle cx={x} cy={y} r={R} fill="#0b1222" stroke={colours[k]} strokeWidth={2.2} />
              {!at && (
                <text x={x} y={y + 5} textAnchor="middle" fill={colours[k]} fontSize={15} fontWeight={700} pointerEvents="none">
                  {names[k]}
                </text>
              )}
              {at && (
                <text
                  x={CX + (RING + R + 14) * Math.cos(-Math.PI / 2 + (2 * Math.PI * k) / n)}
                  y={CY + (RING + R + 14) * Math.sin(-Math.PI / 2 + (2 * Math.PI * k) / n) + 4}
                  textAnchor="middle"
                  fill={INK.muted}
                  fontSize={11}
                  pointerEvents="none"
                >
                  {names[k]}
                </text>
              )}
              <circle className="focus-ring opacity-0" cx={x} cy={y} r={R + 10} fill="none" stroke="#f8fafc" strokeWidth={1.5} strokeDasharray="3 3" />
            </g>
          );
        })}
        {at &&
          at.map((u, i) => {
            const [x, y] = along(u, p[u], n, t);
            return (
              <g key={`t${i}`} pointerEvents="none">
                <circle cx={x} cy={y} r={12} fill={colours[i]} stroke="#0b1222" strokeWidth={2} />
                <text x={x} y={y + 4.5} textAnchor="middle" fill="#0b1222" fontSize={13} fontWeight={800}>
                  {names[i]}
                </text>
              </g>
            );
          })}
      </svg>
      <p id={`${uid}-d`} className="sr-only">
        {description}
        {onRetarget && ' Press an element, then the element its arrow should point to; the element that pointed there takes the old target.'}
      </p>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
