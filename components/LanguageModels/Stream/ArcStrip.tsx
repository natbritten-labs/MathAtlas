'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { shown } from '../shared/Kit';
import { INK } from '../shared/palette';

interface Place {
  x: number;
  top: number;
  bottom: number;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * The reader's own words, with arcs from the chosen token to the tokens it reads from: the thicker and brighter the
 * arc, the more attention. The words wrap like text and the arcs are measured from where they land.
 */
export function ArcStrip({ tokens, picked, onPick, weight, colour = INK.attention, extra = [], label }: { tokens: readonly string[]; picked: number; onPick: (i: number) => void; weight: (i: number) => number; colour?: string; extra?: readonly number[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const key = tokens.join('\u0000');
  useIsoLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const o = el.getBoundingClientRect();
      setPlaces(
        [...el.querySelectorAll<HTMLElement>('[data-token]')].map((c) => {
          const r = c.getBoundingClientRect();
          return { x: r.left - o.left + r.width / 2, top: r.top - o.top, bottom: r.bottom - o.top };
        }),
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [key]);
  const to = places[picked];
  const arcs = to
    ? tokens
        .map((_, i) => i)
        .filter((i) => i < picked && places[i] && weight(i) > 0.02)
        .map((i) => {
          const from = places[i];
          const w = weight(i);
          const same = Math.abs(from.top - to.top) < 4;
          const lift = same ? Math.min(30, 9 + Math.abs(to.x - from.x) * 0.09) : 12;
          const d = same
            ? `M${to.x},${to.top} C${to.x},${to.top - lift} ${from.x},${from.top - lift} ${from.x},${from.top}`
            : `M${to.x},${to.top} C${to.x},${to.top - 22} ${from.x},${from.bottom + 22} ${from.x},${from.bottom}`;
          return <path key={i} d={d} fill="none" stroke={colour} strokeWidth={1 + 6 * w} strokeOpacity={0.25 + 0.75 * w} strokeLinecap="round" />;
        })
    : null;
  return (
    <div ref={box} role="group" aria-label={label} className="relative flex flex-wrap gap-x-[3px] gap-y-8 pt-8">
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">{arcs}</svg>
      {tokens.map((t, i) => {
        const w = i <= picked ? weight(i) : 0;
        return (
          <button
            key={i}
            type="button"
            data-token
            onClick={() => onPick(i)}
            aria-pressed={i === picked}
            aria-label={`Token ${i + 1}: ${JSON.stringify(t)}${i <= picked ? `, ${Math.round(100 * w)}% of the attention` : ''}. Press to look inside it.`}
            className="relative inline-flex min-h-7 cursor-pointer items-center whitespace-pre rounded px-1 font-mono text-[13px] leading-tight focus-visible:outline-2 focus-visible:outline-yellow-300"
            style={{
              background: extra.includes(i) ? 'rgba(34, 211, 238, 0.35)' : i % 2 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(56, 189, 248, 0.28)',
              color: INK.text,
              opacity: i > picked ? 0.4 : 1,
              outline: i === picked ? `2px solid ${INK.picked}` : undefined,
              boxShadow: w > 0.02 ? `inset 0 -${(2 + 5 * w).toFixed(1)}px 0 ${colour}` : undefined,
            }}
          >
            {shown(t) || '∅'}
          </button>
        );
      })}
    </div>
  );
}
