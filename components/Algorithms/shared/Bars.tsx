'use client';

import React, { useRef } from 'react';
import { PixelSvg, FONT } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { INK } from './palette';

export type BarTone = 'item' | 'current' | 'moving' | 'done' | 'special' | 'frontier' | 'wrong' | 'dim';

const FILL: Record<BarTone, string> = {
  item: INK.item,
  current: INK.current,
  moving: INK.moving,
  done: INK.done,
  special: INK.special,
  frontier: INK.frontier,
  wrong: INK.wrong,
  dim: 'rgba(129, 140, 248, 0.28)',
};

/**
 * An array drawn as bars. `tone(i)` colours each bar; `band` shades a range (the active subarray).
 * With `onEdit`, dragging up and down over the bars sets their heights (1..max), so a reader can
 * draw an input by hand; keyboard users get the same through the array's text field.
 */
export function Bars({
  values,
  max,
  tone,
  band,
  label,
  height = 200,
  showValues,
  onEdit,
  marks,
}: {
  values: readonly number[];
  max?: number;
  tone?: (i: number) => BarTone;
  band?: { lo: number; hi: number; colour?: string } | null;
  label: string;
  height?: number;
  showValues?: boolean;
  onEdit?: (index: number, value: number) => void;
  /** Small labels under particular bars, e.g. lo / mid / hi. */
  marks?: { index: number; text: string; colour: string }[];
}) {
  const top = Math.max(1, max ?? values.reduce((m, v) => Math.max(m, v), 1));
  const geometry = useRef({ w: 1, h: 1, pad: 6, bottom: 0 });
  const editAt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!onEdit || !values.length) return;
    const box = e.currentTarget.getBoundingClientRect();
    const { w, h, pad, bottom } = geometry.current;
    const x = ((e.clientX - box.left) / box.width) * w;
    const y = ((e.clientY - box.top) / box.height) * h;
    const i = Math.floor(((x - pad) / (w - 2 * pad)) * values.length);
    if (i < 0 || i >= values.length) return;
    const v = Math.round(((bottom - y) / (bottom - pad)) * top);
    onEdit(i, Math.max(1, Math.min(top, v)));
  };
  const drag = useSinglePointerDrag<true, HTMLDivElement>({
    onStart: (e) => {
      if (!onEdit) return null;
      editAt(e);
      return true;
    },
    onMove: (e) => editAt(e),
  });
  const markRow = marks && marks.length ? 16 : 0;
  return (
    <div style={{ touchAction: onEdit ? 'pinch-zoom' : undefined, cursor: onEdit ? 'ns-resize' : undefined }} {...(onEdit ? drag : {})}>
      <PixelSvg height={height} label={label}>
        {(w, h) => {
          const pad = 6;
          const bottom = h - pad - markRow - (showValues ? 14 : 0);
          geometry.current = { w, h, pad, bottom };
          const n = values.length;
          const slot = (w - 2 * pad) / Math.max(1, n);
          const gap = slot > 6 ? Math.min(2, slot * 0.15) : 0;
          const y = (v: number) => bottom - (Math.max(0, v) / top) * (bottom - pad);
          return (
            <g>
              <rect x={0} y={0} width={w} height={h} fill={INK.background} />
              {band && band.hi >= band.lo && (
                <rect x={pad + band.lo * slot} y={pad / 2} width={(band.hi - band.lo + 1) * slot} height={bottom - pad / 2} fill={band.colour ?? 'rgba(148,163,184,0.12)'} />
              )}
              {values.map((v, i) => (
                <rect key={i} x={pad + i * slot + gap / 2} y={y(v)} width={Math.max(0.5, slot - gap)} height={Math.max(0, bottom - y(v))} fill={FILL[tone ? tone(i) : 'item']} rx={slot > 8 ? 1.5 : 0} />
              ))}
              {showValues &&
                slot >= 14 &&
                values.map((v, i) => (
                  <text key={`t${i}`} x={pad + (i + 0.5) * slot} y={bottom + 12} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                    {v}
                  </text>
                ))}
              {marks?.map((m, k) => (
                <text key={`m${k}`} x={pad + (m.index + 0.5) * slot} y={h - 4} textAnchor="middle" fontSize={FONT.tick} fill={m.colour} fontWeight={600}>
                  {m.text}
                </text>
              ))}
            </g>
          );
        }}
      </PixelSvg>
    </div>
  );
}
