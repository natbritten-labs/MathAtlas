'use client';

import React, { useState } from 'react';
import { DemoControls, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { type Vec, add, length, scale, sub, vec } from '@/lib/geometry/core';
import { useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { VIEW, drawPlane, keepOnBoard, num, paren, useSnapAll } from './shared';
import { ORIGIN, VA, VB, VDIFF, VSUM, drawVector, vecText } from './vectors';

/**
 * Adding arrows head to tail (and the parallelogram), subtracting, and
 * scaling, with the components adding in a table beside the picture.
 */

type Mode = 'sum' | 'difference' | 'multiple';
const MODES: { value: Mode; label: string }[] = [
  { value: 'sum', label: 'a + b' },
  { value: 'difference', label: 'a − b' },
  { value: 'multiple', label: 'k × a' },
];

export function AddingPanel({ snap }: { snap: boolean }) {
  const [mode, setMode] = useState<Mode>('sum');
  const [k, setK] = useState(1.5);
  const [copies, setCopies] = useState(false);

  const result = (a: Vec, b: Vec) => (mode === 'sum' ? add(a, b) : mode === 'difference' ? sub(a, b) : scale(a, k));

  const { ref, points, setPoints, bind } = useBoard<'A' | 'B' | 'T'>({
    view: VIEW,
    initial: { A: vec(4, 1), B: vec(1, 3), T: vec(-5, -3) },
    constrain: (_id, p) => keepOnBoard(p, snap),
    draggable: (id) => id !== 'T' || copies,
    deps: [snap, mode, k, copies],
    draw: (b, { A: a, B: bv, T }) => {
      drawPlane(b);
      const r = result(a, bv);
      if (mode === 'sum') {
        b.polygon([ORIGIN, a, add(a, bv), bv], { fill: 'rgba(52, 211, 153, 0.07)', colour: 'none' });
        drawVector(b, a, bv, VB, undefined, { dash: true });
        drawVector(b, bv, a, VA, undefined, { dash: true });
        drawVector(b, ORIGIN, r, VSUM, 'a + b', { width: 3, side: -1 });
        drawVector(b, ORIGIN, a, VA, 'a', { side: -1 });
        drawVector(b, ORIGIN, bv, VB, 'b');
      } else if (mode === 'difference') {
        drawVector(b, a, scale(bv, -1), VB, '−b', { dash: true, side: -1 });
        drawVector(b, ORIGIN, r, VDIFF, 'a − b', { dash: true, side: -1 });
        drawVector(b, bv, r, VDIFF, undefined, { width: 3 });
        drawVector(b, ORIGIN, a, VA, 'a', { side: -1 });
        drawVector(b, ORIGIN, bv, VB, 'b');
      } else {
        drawVector(b, ORIGIN, bv, VB, 'b', { dash: true });
        drawVector(b, ORIGIN, r, VSUM, `${num(k)}a`, { width: 4, side: 1 });
        drawVector(b, ORIGIN, a, VA, 'a', { side: -1, width: 2 });
      }
      if (copies) {
        if (mode === 'sum') {
          drawVector(b, T, a, VA, 'a', { side: -1 });
          drawVector(b, add(T, a), bv, VB, 'b');
          drawVector(b, T, r, VSUM, undefined, { dash: true });
        } else if (mode === 'difference') {
          drawVector(b, T, bv, VB, 'b');
          drawVector(b, add(T, bv), r, VDIFF, 'a − b', { side: -1 });
          drawVector(b, T, a, VA, 'a', { dash: true, side: -1 });
        } else {
          drawVector(b, T, r, VSUM, `${num(k)}a`);
        }
        b.handle(T, 'start');
      }
      b.point(ORIGIN, INK.text, 3.5);
      b.handle(a, `a ${vecText(a)}`);
      b.handle(bv, `b ${vecText(bv)}`);
    },
  });
  useSnapAll(snap, setPoints);

  const { A: a, B: bv } = points;
  const r = result(a, bv);
  const op = mode === 'sum' ? '+' : '−';

  const rows: { name: React.ReactNode; colour: string; x: React.ReactNode; y: React.ReactNode; len: number }[] = [
    { name: 'a', colour: VA, x: num(a.x), y: num(a.y), len: length(a) },
    { name: 'b', colour: VB, x: num(bv.x), y: num(bv.y), len: length(bv) },
  ];
  if (mode === 'multiple') {
    rows.push({
      name: `${num(k)}a`,
      colour: VSUM,
      x: (
        <>
          {num(k)} × {paren(a.x)} = <b>{num(r.x)}</b>
        </>
      ),
      y: (
        <>
          {num(k)} × {paren(a.y)} = <b>{num(r.y)}</b>
        </>
      ),
      len: length(r),
    });
  } else {
    rows.push({
      name: `a ${op} b`,
      colour: mode === 'sum' ? VSUM : VDIFF,
      x: (
        <>
          {num(a.x)} {op} {paren(bv.x)} = <b>{num(r.x)}</b>
        </>
      ),
      y: (
        <>
          {num(a.y)} {op} {paren(bv.y)} = <b>{num(r.y)}</b>
        </>
      ),
      len: length(r),
    });
  }

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[380px]"
          aria-label={`Two arrows from the origin, a ${vecText(a)} and b ${vecText(bv)}, and ${mode === 'multiple' ? `${num(k)} times a` : `a ${op} b`} = ${vecText(r)}. Drag the heads of the arrows, or focus the picture and use the arrow keys; Space switches arrows.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="Operation" />
          <ToggleButton pressed={copies} onPressedChange={setCopies}>
            Draw copies from another start
          </ToggleButton>
        </div>
        {mode === 'multiple' && (
          <LabeledSlider label="k" value={k} displayValue={num(k)} min={-2} max={2} step={0.25} onValueChange={setK} tone="emerald" />
        )}
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[22rem] text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1 pr-3 font-normal">arrow</th>
                <th className="py-1 pr-3 font-normal">x component</th>
                <th className="py-1 pr-3 font-normal">y component</th>
                <th className="py-1 font-normal">length</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map((row, i) => (
                <tr key={i} className="border-t">
                  <td className="py-1 pr-3 font-semibold italic" style={{ color: row.colour }}>
                    {row.name}
                  </td>
                  <td className="py-1 pr-3">{row.x}</td>
                  <td className="py-1 pr-3">{row.y}</td>
                  <td className="py-1">{num(row.len)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={VA}>a</Key>
          <Key colour={VB}>b</Key>
          {mode !== 'difference' && <Key colour={VSUM}>{mode === 'multiple' ? 'k × a' : 'a + b'}</Key>}
          {mode === 'difference' && <Key colour={VDIFF}>a − b</Key>}
          <Key colour={INK.construct} dashed>
            dashed: the same arrow moved
          </Key>
        </Legend>
        <DemoNote>
          {mode === 'sum' &&
            'Put the tail of b on the head of a, or the tail of a on the head of b: you arrive at the same corner of the parallelogram, so a + b = b + a. The components simply add.'}
          {mode === 'difference' &&
            'a − b is the arrow from the head of b to the head of a: what you must add to b to reach a. It is also a + (−b), where −b is b turned round.'}
          {mode === 'multiple' &&
            'Multiplying by k stretches the arrow by k and keeps its line; a negative k turns it round, and k = 0 shrinks it to a point. Both components are multiplied.'}{' '}
          An arrow is fixed by its components, not by where it starts: switch on the copies and drag the start point. Components are in grid units.
        </DemoNote>
      </DemoControls>
    </>
  );
}
