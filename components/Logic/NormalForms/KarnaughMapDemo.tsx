'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { getCanvasPoint } from '@/lib/canvas-pointer';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { covers, cubeText, minimalCover } from '@/lib/logic/forms';
import { read } from '@/lib/logic/formula';
import { column } from '@/lib/logic/truth';
import { Board, Caption, INK, Presets, plural, reduced, useLoop, useWidth } from '../shared/kit';

const HUES_FOR_BLOCKS = ['#fde047', '#fb7185', '#34d399', '#f0abfc', '#f4a261', '#c4b5fd', '#a3e635', '#ffffff'];
const NAMES = ['p', 'q', 'r', 's'];
/** Neighbors along the ring differ in one letter: 11, 10, 00, 01. */
const RING = [3, 2, 0, 1];
const cellAt = (row: number, col: number) => (RING[row] << 2) | RING[col];
const START = [15, 14, 11, 10, 2, 3, 6, 7, 5];
const PRESETS: Record<string, number[]> = {
  'four corners': [cellAt(0, 0), cellAt(0, 3), cellAt(3, 0), cellAt(3, 3)],
  'checkerboard': [0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].filter((c) => (r + c) % 2 === 0).map((c) => cellAt(r, c))),
  'at least two of p, q, r': [...column(read('(p ∧ q) ∨ (p ∧ r) ∨ (q ∧ r)', 'propositional'), NAMES)].flatMap((v, i) => (v ? [15 - i] : [])),
};
const R = 1.55;
const r0 = 0.78;
type V3 = [number, number, number];
const onTorus = (u: number, v: number, lift = 0): V3 => {
  const a = u * 2 * Math.PI;
  const b = v * 2 * Math.PI;
  const m = R + (r0 + lift) * Math.cos(b);
  return [m * Math.cos(a), m * Math.sin(a), (r0 + lift) * Math.sin(b)];
};

export function KarnaughMapDemo() {
  const [on, setOn] = useState<ReadonlySet<number>>(() => new Set(START));
  const [turn, setTurn] = useState({ x: -0.95, z: 0.5 });
  const [spin, setSpin] = useState(true);
  const [wrap, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const hit = useRef<{ x: number; y: number; cell: number; z: number }[]>([]);
  const cells = useMemo(() => [...on].sort((a, b) => a - b), [on]);
  const cover = useMemo(() => minimalCover(cells, 4), [cells]);
  const alone = cover.filter((c) => cells.filter((x) => covers(c, x)).length === 1).length;
  const size = Math.min(width, 420);
  const toggle = (cell: number) => {
    const next = new Set(on);
    if (!next.delete(cell)) next.add(cell);
    setOn(next);
  };

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(size * dpr);
    el.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const [cx, sx, cz, sz] = [Math.cos(turn.x), Math.sin(turn.x), Math.cos(turn.z), Math.sin(turn.z)];
    const rot = ([x, y, z]: V3): V3 => {
      const [a, b] = [x * cz - y * sz, x * sz + y * cz];
      return [a, b * cx - z * sx, b * sx + z * cx];
    };
    const scale = size / 5.4;
    const project = ([x, y, z]: V3) => {
      const k = scale * (7 / (7 - z));
      return [size / 2 + x * k, size / 2 + y * k] as const;
    };
    const N = 8;
    const quads: { z: number; draw: () => void }[] = [];
    const spots: typeof hit.current = [];
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 4; col++) {
        const cell = cellAt(row, col);
        const lit = on.has(cell);
        for (let i = 0; i < N; i++)
          for (let j = 0; j < N; j++) {
            const corner = (a: number, b: number) => rot(onTorus((col + (i + a) / N) / 4, (row + (j + b) / N) / 4));
            const ps = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
            const e1 = [0, 1, 2].map((k) => ps[2][k] - ps[0][k]);
            const e2 = [0, 1, 2].map((k) => ps[3][k] - ps[1][k]);
            const nrm = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
            const len = Math.hypot(...nrm) || 1;
            if (nrm[2] / len < -0.12) continue;
            const light = 0.35 + 0.65 * Math.max(0, (nrm[0] * -0.35 + nrm[1] * -0.55 + nrm[2] * 0.76) / len);
            const edge = i === 0 || j === 0 || i === N - 1 || j === N - 1;
            quads.push({
              z: (ps[0][2] + ps[2][2]) / 2,
              draw: () => {
                const base = lit ? [76, 201, 240] : [51, 65, 95];
                const k = light * (edge ? 0.72 : 1);
                ctx.fillStyle = ctx.strokeStyle = `rgb(${base.map((c) => Math.round(c * k)).join(',')})`;
                ctx.beginPath();
                ps.forEach((p, m) => {
                  const [x, y] = project(p);
                  if (m) ctx.lineTo(x, y);
                  else ctx.moveTo(x, y);
                });
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              },
            });
          }
        const mid = rot(onTorus((col + 0.5) / 4, (row + 0.5) / 4, 0.02));
        const out = rot(onTorus((col + 0.5) / 4, (row + 0.5) / 4, 0.3));
        const [x, y] = project(mid);
        if (out[2] - mid[2] > 0.03) spots.push({ x, y, cell, z: mid[2] });
      }
    // Each block of the cover is a ribbon running around the cells it holds.
    cover.forEach((c, k) => {
      const inside = (row: number, col: number) => covers(c, cellAt(((row % 4) + 4) % 4, ((col % 4) + 4) % 4));
      const inset = 0.09 + 0.055 * (k % 5);
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 4; col++) {
          if (!inside(row, col)) continue;
          const sides: [boolean, number, number, number, number][] = [
            [!inside(row, col - 1), 0, 0, 0, 1], [!inside(row, col + 1), 1, 0, 1, 1], [!inside(row - 1, col), 0, 0, 1, 0], [!inside(row + 1, col), 0, 1, 1, 1],
          ];
          for (const [border, a0, b0, a1, b1] of sides) {
            if (!border) continue;
            const lim = (t: number, lo: boolean, hi: boolean) => Math.max(lo ? inset : 0, Math.min(hi ? 1 - inset : 1, t));
            for (let s = 0; s < 6; s++) {
              const pt = (t: number) => {
                const a = lim(a0 + (a1 - a0) * t, !inside(row, col - 1), !inside(row, col + 1));
                const b = lim(b0 + (b1 - b0) * t, !inside(row - 1, col), !inside(row + 1, col));
                return onTorus((col + a) / 4, (row + b) / 4, 0.045);
              };
              const [p, q] = [rot(pt(s / 6)), rot(pt((s + 1) / 6))];
              quads.push({
                z: (p[2] + q[2]) / 2 + 0.06,
                draw: () => {
                  ctx.strokeStyle = HUES_FOR_BLOCKS[k % HUES_FOR_BLOCKS.length];
                  ctx.lineWidth = Math.max(2.5, size / 110);
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(...project(p));
                  ctx.lineTo(...project(q));
                  ctx.stroke();
                  ctx.lineWidth = 1;
                },
              });
            }
          }
        }
    });
    quads.sort((a, b) => a.z - b.z).forEach((q) => q.draw());
    hit.current = spots;
  }, [on, turn, size, cover]);

  useLoop(wrap, spin && !reduced(), (dt) => setTurn((t) => ({ x: t.x, z: t.z + 0.22 * dt })));
  const drag = useSinglePointerDrag<{ x: number; y: number; from: typeof turn; moved: boolean; cell: number | null }>({
    onStart: (e) => {
      const p = getCanvasPoint(e, e.currentTarget, size, size);
      const near = [...hit.current].filter((s) => Math.hypot(s.x - p.x, s.y - p.y) < size / 13).sort((a, b) => b.z - a.z)[0];
      return { x: e.clientX, y: e.clientY, from: turn, moved: false, cell: near?.cell ?? null };
    },
    onMove: (e, s) => {
      const [dx, dy] = [e.clientX - s.x, e.clientY - s.y];
      if (Math.hypot(dx, dy) > 6) s.moved = true;
      if (!s.moved) return;
      setSpin(false);
      setTurn({ z: s.from.z - dx / 120, x: Math.max(-2.2, Math.min(0.4, s.from.x + dy / 140)) });
    },
    onEnd: (s) => !s.moved && s.cell !== null && toggle(s.cell),
  });

  const letterText = (bits: number, a: string, b: string) => `${bits & 2 ? a : `¬${a}`} ${bits & 1 ? b : `¬${b}`}`;
  return (
    <DemoFrame>
      <Board>
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-2">
          <div ref={wrap} className="flex w-full flex-col items-center">
            <canvas ref={canvas} role="img" aria-label="The sixteen cases of p, q, r and s on a ring shaped like a doughnut. Drag to turn it, press a cell to switch it." style={{ width: size, height: size, touchAction: 'pinch-zoom', cursor: 'grab' }} {...drag} />
            <Caption>Drag to turn. Press a cell to switch it.</Caption>
          </div>
          <div>
            <Caption>The same 16 cells unrolled. The top edge meets the bottom, and one side meets the other.</Caption>
            <table className="mt-2 w-full table-fixed border-separate border-spacing-1 text-center font-mono text-xs">
              <thead><tr><td className="w-10 sm:w-12" />{RING.map((c) => <th key={c} scope="col" className="font-normal">{letterText(c, 'r', 's')}</th>)}</tr></thead>
              <tbody>
                {RING.map((rb, row) => (
                  <tr key={rb}>
                    <th scope="row" className="font-normal">{letterText(rb, 'p', 'q')}</th>
                    {RING.map((_, col) => {
                      const cell = cellAt(row, col);
                      const lit = on.has(cell);
                      const mine = cover.flatMap((c, k) => (covers(c, cell) ? [k] : []));
                      return (
                        <td key={col} className="p-0">
                          <button type="button" aria-pressed={lit} aria-label={`${letterText(rb, 'p', 'q')} ${letterText(RING[col], 'r', 's')}: ${lit ? 'true' : 'false'}`} onClick={() => toggle(cell)} className="flex h-12 w-full flex-col items-center justify-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: lit ? INK.yes : INK.panel, color: lit ? INK.background : INK.dim }}>
                            <span className="font-bold">{lit ? 'T' : 'F'}</span>
                            <span className="flex h-2 gap-0.5">{mine.map((k) => <span key={k} className="h-2 w-2 rounded-full" style={{ background: HUES_FOR_BLOCKS[k % HUES_FOR_BLOCKS.length], border: '1px solid #0a0a1a' }} />)}</span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {cover.map((c, k) => (
            <React.Fragment key={k}>
              {k > 0 && <span className="font-mono">∨</span>}
              <span className="rounded-md px-2 py-1 font-mono text-sm" style={{ border: `2px solid ${HUES_FOR_BLOCKS[k % HUES_FOR_BLOCKS.length]}` }}>{cubeText(c, NAMES)}</span>
            </React.Fragment>
          ))}
          {!cover.length && <span className="font-mono">⊥</span>}
        </div>
      </Board>
      <DemoControls>
        <Presets items={Object.keys(PRESETS).map((k) => [k] as const)} onPick={(k) => setOn(new Set(PRESETS[k]))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setOn(new Set(Array.from({ length: 16 }, (_, i) => i).filter((i) => !on.has(i))))}>Switch everything</ActionButton>
          <ActionButton onClick={() => setOn(new Set())}>Clear</ActionButton>
          <ActionButton onClick={() => setSpin(!spin)}>{spin ? 'Stop turning' : 'Keep turning'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={on.size} label="cases where the formula is true" />
          <DemoStat value={cover.length} label="blocks in the shortest cover" />
        </div>
        <DemoCallout>
          {!on.size ? <>Nothing is lit, so the formula is never true.</> : on.size === 16 ? <>Everything is lit. One block holds the whole ring, and it needs no letters: the formula is always true.</> : cover.length === on.size && on.size > 1 ? <>No two lit cells touch along an edge, so nothing can be merged: {plural(on.size, 'cell')}, {plural(cover.length, 'block')}, four letters each. This is as bad as it gets for this many cells.</> : on.size === 1 ? <>One lit cell takes one term of four letters. Light a cell next to it, and the two make a block that needs only three.</> : <>Written case by case you would need {plural(on.size, 'term')} of four letters. The blocks do it with {plural(cover.length, 'term')}{alone ? `, although ${alone === 1 ? 'one of them holds a single cell with no lit neighbor and still needs' : `${alone} of them hold a single cell with no lit neighbor and still need`} all four letters` : ', each of them shorter'}. A block may run off one edge of the flat map and back in at the opposite one. On the ring you can see that it never breaks.</>}
        </DemoCallout>
        <DemoNote>The cover is found by exact search: first the fewest blocks, then the fewest letters. There can be ties.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
