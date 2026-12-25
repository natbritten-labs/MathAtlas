'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { RECORDS } from '@/lib/fast-multiplication/records';
import { Board, Caption, DragArea, Key, PixelSvg, count, linear } from '../shared/Kit';
import { INK } from '../shared/palette';
import { STANDING_COLOUR } from '../shared/standing';

const JUMPS = RECORDS.map((r, i) => ({ ...r, before: i ? RECORDS[i - 1].omega : 3, drop: (i ? RECORDS[i - 1].omega : 3) - r.omega }));
const LAST = JUMPS.length - 1;
const index = (from: number) => JUMPS.findIndex((j) => j.at >= from);
const SPANS = [
  { id: 'approx', label: '1978 to 1982', from: index(1978), to: index(1986) - 1 },
  { id: 'laser', label: '1990 to 2025', from: index(1990) + 1, to: index(2026) - 1 },
  { id: 'now', label: '2026', from: index(2026), to: LAST },
  { id: 'all', label: 'Everything', from: 0, to: LAST },
];
const year = (i: number) => Math.floor(JUMPS[i].at);

/** The records as a staircase. Sweep across some of them to see how much they lowered ω together, and what that buys. */
export function BiggestJumps() {
  const [from, setFrom] = useState(SPANS[1].from);
  const [to, setTo] = useState(SPANS[1].to);
  const [stretch, setStretch] = useState(false);
  const anchor = useRef<number | null>(null);
  const [lo, hi] = [Math.min(from, to), Math.max(from, to)];
  const some = JUMPS.slice(lo, hi + 1);
  const [start, end] = [JUMPS[lo].before, JUMPS[hi].omega];
  const top = some.reduce((a, b) => (b.drop > a.drop ? b : a));
  const factor = 1e6 ** (start - end);
  const span = SPANS.find((s) => s.from === lo && s.to === hi)?.id ?? '';
  return (
    <DemoFrame>
      <Board>
        <Caption>Each step is one record, from 3 at the start to 9/4. Drag across the steps to add some of them up.</Caption>
        <DragArea sideways>
        <PixelSvg height={300} label={`Records ${lo + 1} to ${hi + 1} lowered the bound from ${start} to ${end}`}>
          {(w, h) => {
            const b = { left: 46, right: w - 10, top: 16, bottom: h - 34 };
            const step = (b.right - b.left) / JUMPS.length;
            // Stretched, the selected stretch fills the height and steps outside it are cut off at the edges.
            const [floor, ceiling] = stretch ? [end - (start - end) * 0.08, start + (start - end) * 0.08] : [2.2, 3];
            const scale = linear(floor, ceiling, b.bottom, b.top);
            const y = (v: number) => Math.max(b.top, Math.min(b.bottom, scale(v)));
            const at = (e: React.PointerEvent<SVGGElement>) => {
              const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
              return Math.max(0, Math.min(LAST, Math.floor((e.clientX - box.left - b.left) / step)));
            };
            const labels = JUMPS.map((_, i) => i).filter((i) => (w < 600 ? [0, 3, 7, 11, 15].includes(i) : i % 2 === 0 && i < LAST));
            return (
              <g
                style={{ cursor: 'col-resize' }}
                onPointerDown={(e) => {
                  anchor.current = at(e);
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  setFrom(anchor.current);
                  setTo(anchor.current);
                }}
                onPointerMove={(e) => anchor.current !== null && setTo(at(e))}
                onPointerUp={() => (anchor.current = null)}
                onPointerCancel={() => (anchor.current = null)}
              >
                <rect width={w} height={h} fill="transparent" />
                <rect x={b.left + lo * step} width={(hi - lo + 1) * step} y={b.top} height={b.bottom - b.top} fill={INK.picked} opacity={0.1} />
                {(stretch ? [end, start] : [2.25, 2.5, 2.75, 3]).map((t) => (
                  <g key={t}>
                    <line x1={b.left} x2={b.right} y1={y(t)} y2={y(t)} stroke={INK.grid} />
                    <text x={b.left - 6} y={y(t) + 4} fontSize={11} textAnchor="end" fill={INK.dim}>{stretch ? t.toFixed(start - end < 0.01 ? 4 : 2) : t}</text>
                  </g>
                ))}
                {JUMPS.map((j, i) => {
                  const x = b.left + i * step;
                  const on = i >= lo && i <= hi;
                  if (stretch && !on) return null;
                  return (
                    <g key={j.at} opacity={on ? 1 : 0.45}>
                      <rect x={x + step * 0.12} width={step * 0.76} y={y(j.before)} height={Math.max(2, y(j.omega) - y(j.before))} rx={1.5} fill={STANDING_COLOUR[j.standing]} />
                      <line x1={x + step * 0.12} x2={Math.min(b.right, x + step * 1.88)} y1={y(j.omega)} y2={y(j.omega)} stroke={INK.axis} strokeWidth={1} />
                    </g>
                  );
                })}
                {labels.map((i) => (
                  <text key={i} x={b.left + (i + 0.5) * step} y={b.bottom + 18} fontSize={11} textAnchor="middle" fill={INK.dim}>{year(i)}</text>
                ))}
                <line x1={b.left} x2={b.right} y1={y(start)} y2={y(start)} stroke={INK.picked} strokeDasharray="4 3" />
                <line x1={b.left} x2={b.right} y1={y(end)} y2={y(end)} stroke={INK.picked} strokeDasharray="4 3" />
              </g>
            );
          }}
        </PixelSvg>
        </DragArea>
        <Key items={[[STANDING_COLOUR.refereed, 'refereed'], [STANDING_COLOUR.thesis, 'PhD thesis'], [STANDING_COLOUR.preprint, 'preprint'], [STANDING_COLOUR['lean-rechecked'], 'Lean proof, re-checked, not refereed'], [INK.picked, 'your selection']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Jump to a stretch" value={span} onValueChange={(id) => { const s = SPANS.find((x) => x.id === id)!; setFrom(s.from); setTo(s.to); }} options={SPANS.map((s) => ({ value: s.id, label: s.label }))} />
        <ToggleButton pressed={stretch} onPressedChange={setStretch}>Stretch the selection to full height</ToggleButton>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="First record" value={lo + 1} min={1} max={JUMPS.length} displayValue={`${JUMPS[lo].who.split(/,| and /)[0]}, ${year(lo)}`} onValueChange={(v) => { setFrom(v - 1); setTo(Math.max(v - 1, hi)); }} />
          <LabeledSlider label="Last record" value={hi + 1} min={1} max={JUMPS.length} displayValue={`${JUMPS[hi].who.split(/,| and /)[0]}, ${year(hi)}`} onValueChange={(v) => { setTo(v - 1); setFrom(Math.min(v - 1, lo)); }} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={some.length} label={some.length === 1 ? 'record' : 'records'} />
          <DemoStat value={(start - end).toFixed(start - end < 0.01 ? 5 : 3)} label="drop in the bound" tone="violet" />
          <DemoStat value={factor < 10 ? `${factor.toFixed(2)}×` : `${count(factor)}×`} label="less work at n = a million" tone="emerald" />
        </div>
        <DemoCallout>
          {some.length === 1
            ? <>{top.who}, {top.date}: from {start} to {end}, by {top.how}.</>
            : <>{some.length} records took the bound from {start} to {end}. {top.who}, {top.date}, did the most: {((100 * top.drop) / (start - end)).toFixed(0)}% of the drop, by {top.how}.</>}
        </DemoCallout>
        <DemoNote>
          “Less work” compares n to one power with n to the other at n = 1,000,000, as if the hidden constants were equal. They are not, so it shows what the exponents promise and nothing about running time. Strassen’s drop is measured from 3, the ordinary method.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
