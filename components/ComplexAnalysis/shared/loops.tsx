'use client';

import React from 'react';
import { add, cx, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { hasCuts } from '@/lib/complex/bookkeeping';
import type { Formula } from '@/lib/complex/formula';
import { ActionButton, circlePath, type useLoopPath } from './kit';
import { INK } from './palette';
import type { Handle, Pen } from './Plane';

type LoopState = ReturnType<typeof useLoopPath>;

export const middleOf = (loop: readonly Complex[]) => loop.reduce((s, z) => add(s, scale(z, 1 / loop.length)), cx(0));

/** A handle that carries the whole loop. */
export function loopHandle({ loop, setLoop }: LoopState): Handle {
  const m = middleOf(loop);
  return { id: 'loop', label: 'The whole loop', z: m, colour: INK.path, onMove: (to) => {
    const by = sub(to, m);
    setLoop((l) => l.map((z) => add(z, by)));
  } };
}

export const figureEight = (c: Complex, size: number, n = 160): Complex[] =>
  Array.from({ length: n }, (_, k) => {
    const t = (2 * Math.PI * k) / n + 0.3;
    return add(c, cx(size * Math.sin(t), size * 0.55 * Math.sin(2 * t)));
  });
/** Twice round, with a wobble so that the two laps can be told apart. */
export const twiceRound = (c: Complex, r: number, n = 200): Complex[] =>
  Array.from({ length: n }, (_, k) => {
    const t = (4 * Math.PI * k) / n;
    const s = r * (1 + 0.22 * Math.cos(t / 2));
    return add(c, cx(s * Math.cos(t), s * Math.sin(t)));
  });

/** Draw, choose, grow, shrink and reverse a loop: everything a finger can do, in buttons too. */
export function LoopTools({ state, extra }: { state: LoopState; extra?: React.ReactNode }) {
  const { loop, setLoop, drawing, setDrawing } = state;
  const m = middleOf(loop);
  const resize = (k: number) => setLoop((l) => l.map((z) => add(m, scale(sub(z, m), k))));
  const wide = Math.max(...loop.map((z) => Math.hypot(z.re - m.re, z.im - m.im)));
  return (
    <div className="flex flex-wrap gap-2">
      <ActionButton primary onClick={() => setDrawing(!drawing)}>{drawing ? 'Cancel drawing' : 'Draw a loop'}</ActionButton>
      <ActionButton onClick={() => setLoop(circlePath(m, 1))}>circle</ActionButton>
      <ActionButton onClick={() => setLoop(figureEight(m, 1.4))}>figure eight</ActionButton>
      <ActionButton onClick={() => setLoop(twiceRound(m, 1))}>twice round</ActionButton>
      <ActionButton onClick={() => setLoop((l) => l.slice().reverse())}>reverse</ActionButton>
      <ActionButton disabled={wide > 3} onClick={() => resize(1.15)}>larger</ActionButton>
      <ActionButton disabled={wide < 0.15} onClick={() => resize(1 / 1.15)}>smaller</ActionButton>
      {extra}
    </div>
  );
}

/** A path with arrowheads along it. */
export function drawPath(pen: Pen, path: readonly Complex[], colour: string = INK.path, { closed = true, width = 2.5, arrows = 3 } = {}) {
  pen.line(path, colour, { width, closed, halo: true });
  const n = path.length;
  for (let j = 0; j < arrows; j++) {
    const k = Math.floor(((j + 0.5) / arrows) * n);
    const [a, b] = [path[k % n], path[(k + 1) % n]];
    const d = sub(b, a);
    const l = Math.hypot(d.re, d.im) * pen.unit;
    if (l > 0) pen.arrow(sub(b, scale(d, 12 / l)), b, colour, 1.5);
  }
}

export const noCuts = (f: Formula) => (hasCuts(f) ? 'This formula has a branch cut, and a loop across it jumps. Use one without log, roots or inverse functions' : null);
export const onlyAnalytic = (f: Formula) => (!f.analytic ? 'This demo needs an analytic function, so no conj, Re, Im, arg or |z|' : noCuts(f));
