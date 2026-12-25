'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CONWAY_GUY, SMALLEST_TOP, equalSums, sumCounts } from '@/lib/combinatorics/pigeons';
import { DemoCallout, INK, Stage, TextField, clamp, count, cssPoint, label, useCanvas } from '../shared/kit';

const powers = (k: number) => Array.from({ length: k }, (_, i) => 2 ** i);
const sorted = (v: readonly number[]) => [...new Set(v)].sort((a, b) => a - b);

/** Numbers whose subsets all have different sums: how small can the largest be? */
export function DistinctSums() {
  const [numbers, setNumbers] = useState<number[]>([3, 5, 6, 8]);
  const [text, setText] = useState('3, 5, 6, 8');
  const [error, setError] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const k = numbers.length;
  const total = numbers.reduce((a, b) => a + b, 0);
  const clash = useMemo(() => equalSums(numbers), [numbers]);
  const hits = useMemo(() => sumCounts(numbers), [numbers]);
  const largest = numbers[k - 1] ?? 0;
  const best = SMALLEST_TOP[k];
  const most = Math.max(1, ...hits);
  const distinct = hits.reduce((s, v) => s + (v ? 1 : 0), 0);

  const set = (next: number[]) => {
    const s = sorted(next);
    setNumbers(s);
    setText(s.join(', '));
    setError(null);
  };
  const type = (t: string) => {
    setText(t);
    const parts = t.split(/[\s,;]+/).filter(Boolean);
    const values = parts.map(Number);
    if (!parts.length || values.some((v) => !Number.isInteger(v) || v < 1 || v > 400)) return setError('use whole numbers from 1 to 400, with commas between them');
    if (sorted(values).length < values.length) return setError('each number may appear once');
    if (values.length > 9) return setError('at most nine numbers');
    setError(null);
    setNumbers(sorted(values));
  };

  // Drag a number along the ruler.
  const top = Math.max(16, 2 ** (k - 1), largest);
  const width = useRef(640);
  const ruler = (w: number) => ({ x: (v: number) => 22 + (v / top) * (w - 44), inv: (px: number) => clamp(Math.round(((px - 22) / (w - 44)) * top), 1, top) });
  const move = (from: number, to: number) => {
    if (from === to || numbers.includes(to)) return from;
    set(numbers.map((v) => (v === from ? to : v)));
    return to;
  };
  const ref = useCanvas((ctx, w, h) => {
    const n = total + 1;
    const [left, right, base] = [16, 16, h - 30];
    const bar = (w - left - right) / n;
    const unit = Math.min((base - 26) / most, 84);
    for (let s = 0; s <= total; s++) {
      const x = left + s * bar;
      const v = hits[s];
      ctx.fillStyle = v === 0 ? 'rgba(148,163,184,0.2)' : v === 1 ? INK.good : INK.warn;
      if (v) ctx.fillRect(x, base - v * unit, Math.max(0.7, bar - (bar > 4 ? 1 : 0)), v * unit);
      else if (bar > 2) ctx.fillRect(x, base - 2, bar - 1, 2);
      // A second mark, so that a clash is not told by colour alone.
      if (v > 1 && bar > 4) for (let j = 1; j < v; j++) {
        ctx.fillStyle = INK.background;
        ctx.fillRect(x, base - j * unit - 1, bar, 2);
      }
    }
    ctx.strokeStyle = INK.axis;
    ctx.beginPath();
    ctx.moveTo(left, base + 0.5);
    ctx.lineTo(w - right, base + 0.5);
    ctx.stroke();
    label(ctx, '0', left, base + 13, INK.dim);
    label(ctx, `sum ${count(total)}`, w - right, base + 13, INK.dim, 'right');
    label(ctx, 'how many subsets have each sum', left, 12, INK.dim);
    if (hover !== null && hover <= total) {
      const x = left + (hover + 0.5) * bar;
      ctx.strokeStyle = INK.point;
      ctx.strokeRect(x - Math.max(2, bar / 2), base - Math.max(3, hits[hover] * unit) - 2, Math.max(4, bar), Math.max(3, hits[hover] * unit) + 4);
      label(ctx, `${hover}: ${hits[hover]}`, clamp(x, 40, w - 40), base + 13, INK.point, 'center');
    }
  }, [hits, hover]);
  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const w = e.currentTarget.getBoundingClientRect().width || 1;
    setHover(clamp(Math.floor(((cssPoint(e)[0] - 16) / (w - 32)) * (total + 1)), 0, total));
  };
  return (
    <DemoFrame>
      <Stage<{ value: number }>
        height={86}
        pan
        label="Your numbers on a ruler. Drag one to change it."
        drag={{
          start: (x) => {
            const { x: at } = ruler(width.current);
            const v = [...numbers].sort((a, b) => Math.abs(at(a) - x) - Math.abs(at(b) - x))[0];
            return v !== undefined && Math.abs(at(v) - x) < 24 ? { value: v } : null;
          },
          move: (x, _y, s) => (s.value = move(s.value, ruler(width.current).inv(x))),
        }}
      >
        {(w) => {
          width.current = w;
          const { x } = ruler(w);
          return (
            <>
              <line x1={x(0)} x2={x(top)} y1={52} y2={52} stroke={INK.axis} />
              {powers(Math.ceil(Math.log2(top)) + 1).filter((v) => v <= top && x(v) - x(v / 2) > 24).map((v) => (
                <g key={v}>
                  <line x1={x(v)} x2={x(v)} y1={48} y2={56} stroke={INK.axis} />
                  <text x={x(v)} y={72} fontSize={11} textAnchor="middle" fill={INK.dim}>{v}</text>
                </g>
              ))}
              {numbers.map((v, i) => {
                const up = i % 2 === 1 && x(v) - x(numbers[i - 1]) < 33;
                const mark = clash?.first.includes(v) ? INK.main : clash?.second.includes(v) ? INK.other : INK.exact;
                return (
                  <g key={i} role="slider" tabIndex={0} aria-label={`Number ${i + 1}`} aria-valuenow={v} aria-valuemin={1} aria-valuemax={400} data-keyboard-scope="" className="cursor-ew-resize focus-visible:outline-2 focus-visible:outline-yellow-300" onKeyDown={(e) => {
                    const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
                    if (!by) return;
                    e.preventDefault();
                    if (v + by >= 1 && v + by <= 400) move(v, v + by);
                  }}>
                    <line x1={x(v)} x2={x(v)} y1={up ? 14 : 34} y2={52} stroke={mark} />
                    <rect x={x(v) - 15} y={up ? 3 : 23} width={30} height={20} rx={5} fill={mark} />
                    <text x={x(v)} y={(up ? 13 : 33) + 1} fontSize={13} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={INK.background}>{v}</text>
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <canvas ref={ref} className="block h-60 w-full" role="img" aria-label={`${distinct} different sums from ${2 ** k} subsets`} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setHover(null)} />
      <DemoControls>
        <TextField label="Your numbers" value={text} onChange={type} error={error} maxLength={60} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => set([...numbers, Math.min(400, largest + 1)])} disabled={k >= 9 || largest >= 400}>Add a number</ActionButton>
          <ActionButton onClick={() => set(numbers.slice(0, -1))} disabled={k <= 1}>Drop the largest</ActionButton>
          <ActionButton onClick={() => set(powers(Math.max(3, k)))}>Powers of two</ActionButton>
        </div>
        <OptionGroup aria-label="Sets with the smallest known top" value={Object.values(CONWAY_GUY).findIndex((s) => s.join() === numbers.join())} onValueChange={(i) => i >= 0 && set(Object.values(CONWAY_GUY)[i])} options={Object.keys(CONWAY_GUY).map((c, i) => ({ value: i, label: `Best ${c}` }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(2 ** k)} label="subsets, the empty one included" tone="cyan" />
          <DemoStat value={count(distinct)} label="different sums" tone="teal" />
          <DemoStat value={largest} label={k ? `largest number; ${best} is the least possible for ${k}` : 'largest number'} />
        </div>
        <DemoCallout>
          {clash
            ? `Two subsets collide: ${clash.first.join(' + ')} = ${clash.second.join(' + ')}${clash.first.length > 1 && clash.second.length > 1 ? ` = ${clash.sum}` : ''}. ${2 ** k > total + 1 ? `They had to: ${count(2 ** k)} subsets share only ${count(total + 1)} possible sums, from 0 to ${count(total)}.` : `There was room to avoid it: ${count(2 ** k)} subsets and ${count(total + 1)} possible sums. Move a number and try again.`}`
            : largest === best
              ? `All ${count(2 ** k)} sums are different, and ${largest} is the smallest possible largest number for a set of ${k}.${best < 2 ** (k - 1) ? ` Doubling from 1 would have needed ${count(2 ** (k - 1))}.` : ''}`
              : `All ${count(2 ** k)} sums are different. For ${k} numbers the largest could be as small as ${best}. ${best < 2 ** (k - 1) ? 'Powers of two are not the best that can be done.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
