'use client';

import React from 'react';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { X, type Logic, type WireEvent } from '@/lib/computers/logic';
import { INK, wireColour } from './palette';

/**
 * A timing diagram: one trace per signal over a window of simulated time, high for 1, low for 0,
 * and an orange band for X. Drawn in real pixels so the names stay legible on a phone. An
 * optional cursor marks the current time, and `marks` draws dashed lines (clock edges, say).
 */
export interface WaveTrace {
  name: string;
  history: readonly WireEvent[];
  /** Value before the first event. Default X. */
  initial?: Logic;
  /** Colour override for the 1 level. */
  colour?: string;
}

export function Waveform({
  traces,
  start = 0,
  end,
  cursor,
  marks = [],
  label,
  rowHeight = 30,
}: {
  traces: readonly WaveTrace[];
  start?: number;
  end: number;
  cursor?: number;
  marks?: readonly number[];
  label: string;
  rowHeight?: number;
}) {
  const nameWidth = Math.min(90, 16 + Math.max(...traces.map((t) => t.name.length), 1) * 7.4);
  return (
    <PixelSvg height={traces.length * rowHeight + 26} label={label}>
      {(w) => {
        const span = Math.max(1, end - start);
        const tx = (t: number) => nameWidth + ((Math.min(end, Math.max(start, t)) - start) / span) * (w - nameWidth - 10);
        return (
          <g>
            <rect x={0} y={0} width={w} height={traces.length * rowHeight + 26} fill={INK.background} />
            {marks.map((m, i) =>
              m >= start && m <= end ? <line key={i} x1={tx(m)} x2={tx(m)} y1={4} y2={traces.length * rowHeight + 6} stroke={INK.grid} strokeDasharray="3 4" /> : null,
            )}
            {traces.map((tr, k) => {
              const top = 8 + k * rowHeight;
              const hi = top + 4;
              const lo = top + rowHeight - 8;
              const level = (v: Logic) => (v === 1 ? hi : v === 0 ? lo : (hi + lo) / 2);
              // Build segments [t0, t1, value].
              const segs: [number, number, Logic][] = [];
              let v: Logic = tr.initial ?? X;
              let t0 = start;
              for (const e of tr.history) {
                if (e.time <= start) {
                  v = e.value;
                  continue;
                }
                if (e.time > end) break;
                segs.push([t0, e.time, v]);
                t0 = e.time;
                v = e.value;
              }
              segs.push([t0, end, v]);
              return (
                <g key={tr.name}>
                  <text x={4} y={(hi + lo) / 2 + 4} fontSize={12} fill={INK.text} fontFamily="ui-monospace, monospace">
                    {tr.name}
                  </text>
                  {segs.map(([a, b, val], i) =>
                    val === X ? (
                      <rect key={i} x={tx(a)} y={hi} width={Math.max(0.5, tx(b) - tx(a))} height={lo - hi} fill="rgba(251, 146, 60, 0.25)" stroke={INK.unknown} strokeWidth={1} />
                    ) : (
                      <line key={i} x1={tx(a)} x2={tx(b)} y1={level(val)} y2={level(val)} stroke={val === 1 ? (tr.colour ?? INK.one) : wireColour(0)} strokeWidth={2} />
                    ),
                  )}
                  {segs.slice(1).map(([a], i) => {
                    const prev = segs[i][2];
                    const next = segs[i + 1][2];
                    if (prev === X || next === X) return null;
                    return <line key={`e${i}`} x1={tx(a)} x2={tx(a)} y1={level(prev)} y2={level(next)} stroke={INK.dim} strokeWidth={1.2} />;
                  })}
                </g>
              );
            })}
            {cursor !== undefined && cursor >= start && cursor <= end && <line x1={tx(cursor)} x2={tx(cursor)} y1={2} y2={traces.length * rowHeight + 8} stroke={INK.machine} strokeWidth={1.5} />}
            <text x={nameWidth} y={traces.length * rowHeight + 22} fontSize={11} fill={INK.dim} fontFamily="ui-monospace, monospace">
              t = {start}
            </text>
            <text x={w - 10} y={traces.length * rowHeight + 22} textAnchor="end" fontSize={11} fill={INK.dim} fontFamily="ui-monospace, monospace">
              t = {end} gate delays
            </text>
          </g>
        );
      }}
    </PixelSvg>
  );
}
