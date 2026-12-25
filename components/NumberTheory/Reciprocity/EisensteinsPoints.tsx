'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { eisenstein, evenColumns, legendre, type EvenColumns } from '@/lib/number-theory/reciprocity';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, dot, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRIMES = sieveOfEratosthenes(60).slice(1);

/** Pixels for one unit when a quarter of the p by q rectangle fills the picture. */
const scale = (w: number, h: number, p: number, q: number) => Math.min((w - 30) / (p / 2 + 0.6), (h - 36) / (q / 2 + 0.6));

/** The whole rectangle with its even columns, and the points over the diagonal on their way to the first half. */
function drawTurn(ctx: CanvasRenderingContext2D, w: number, h: number, p: number, q: number, { staying, turning }: EvenColumns, turn: number) {
  const s = Math.min((w - 24) / p, (h - 24) / q);
  const [ox, oy] = [(w - p * s) / 2, (h + q * s) / 2];
  const X = (v: number) => ox + v * s;
  const Y = (v: number) => oy - v * s;
  ctx.fillStyle = alpha(INK.prime, 0.1);
  ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(p / 2), Y(0)); ctx.lineTo(X(p / 2), Y(q / 2)); ctx.fill();
  ctx.strokeStyle = INK.faint;
  ctx.lineWidth = 1;
  ctx.strokeRect(X(0), Y(q), p * s, q * s);
  segment(ctx, X(p / 2), Y(0), X(p / 2), Y(q), INK.axis, 1, [5, 4]);
  segment(ctx, X(0), Y(0), X(p), Y(q), INK.white, 1.6);
  const r = clamp(s * 0.3, 1.3, 8);
  ctx.lineWidth = 1;
  ctx.strokeStyle = INK.dim;
  for (let x = 2 * Math.ceil(p / 4); x < p; x += 2) for (let y = 1; y * p < x * q; y++) { ctx.beginPath(); ctx.arc(X(x), Y(y), r * 0.8, 0, 7); ctx.stroke(); }
  for (const [x, y] of staying) dot(ctx, X(x), Y(y), r, INK.prime);
  const [c, d] = [Math.cos(turn * Math.PI), Math.sin(turn * Math.PI)];
  for (const [x, y] of turning) {
    const [a, b] = [x - p / 2, y - q / 2];
    dot(ctx, X(p / 2 + a * c - b * d), Y(q / 2 + a * d + b * c), r, INK.third);
  }
  dot(ctx, X(p / 2), Y(q / 2), 3.5, INK.white, INK.background);
}

/** Eisenstein's rectangle: points under the diagonal decide one symbol, points over it the other. */
export function EisensteinsPoints() {
  const [i, setI] = useState(PRIMES.indexOf(17));
  const [j, setJ] = useState(PRIMES.indexOf(11));
  const [rows, setRows] = useState(false);
  const [view, setView] = useState<'block' | 'turn'>('block');
  const [turn, setTurn] = useState(0);
  const [p, q] = [PRIMES[i], PRIMES[j]];
  // Where a drag has pulled the corner to, before it is rounded to primes.
  const pull = useRef([p, q]);
  const [w0, h0] = [(p - 1) / 2, (q - 1) / 2];
  const { below, above } = useMemo(() => (p === q ? { below: 0, above: 0 } : eisenstein(p, q)), [p, q]);
  const set = (a: number, b: number) => { const [x, y] = [clamp(a, 0, PRIMES.length - 1), clamp(b, 0, PRIMES.length - 1)]; if (x !== y) { setI(x); setJ(y); } else if (x !== i) { const n = x + Math.sign(x - i); if (PRIMES[n]) setI(n); } else { const n = y + Math.sign(y - j); if (PRIMES[n]) setJ(n); } };
  const columns = useMemo(() => evenColumns(p, q), [p, q]);
  const turned = columns.staying.length + columns.turning.length;
  const whole = view === 'turn';
  const near = (v: number) => PRIMES.reduce((best, r, k) => (Math.abs(r - v) < Math.abs(PRIMES[best] - v) ? k : best), 0);
  const show = (v: number) => (v === 1 ? '1' : '−1');
  return (
    <DemoFrame>
      <Board>
        <Caption>{whole
          ? `The whole ${p} × ${q} rectangle, with the points of the even columns. Drag across to give the violet points a half turn about the middle.`
          : `The block of ${w0} × ${h0} points in a corner of the ${p} × ${q} rectangle, split by the diagonal. Drag its corner to change the primes.`}</Caption>
        <Stage
          height="clamp(280px, 52vw, 430px)"
          label={whole ? `${columns.turning.length} points turned ${Math.round(turn * 180)} degrees.` : `${below} points under the diagonal and ${above} over it.`}
          deps={[p, q, rows, whole, turn]}
          onDrag={(e, start) => {
            if (start) pull.current = [p, q];
            if (whole) { setTurn((t) => clamp(t - e.dx / (e.w * 0.6), 0, 1)); return; }
            // The rectangle fills the picture whatever the primes, so a drag changes them by its own length.
            const s = scale(e.w, e.h, p, q);
            pull.current = [clamp(pull.current[0] + (2 * e.dx) / s, 2, 60), clamp(pull.current[1] - (2 * e.dy) / s, 2, 60)];
            const [a, b] = pull.current.map(near);
            if (a !== b) { setI(a); setJ(b); }
          }}
          onNudge={(r, u) => (whole ? setTurn((t) => clamp(t + 0.1 * (u - r), 0, 1)) : r ? set(i + r, j) : set(i, j + u))}
          draw={(ctx, w, h) => {
            if (whole) { drawTurn(ctx, w, h, p, q, columns, turn); return; }
            const s = scale(w, h, p, q);
            const [ox, oy] = [(w - (p / 2) * s) / 2 + 6, h - (h - (q / 2) * s) / 2 + 2];
            const X = (v: number) => ox + v * s;
            const Y = (v: number) => oy - v * s;
            ctx.fillStyle = alpha(INK.prime, 0.09);
            ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(p / 2), Y(0)); ctx.lineTo(X(p / 2), Y(q / 2)); ctx.fill();
            ctx.fillStyle = alpha(INK.other, 0.09);
            ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(0), Y(q / 2)); ctx.lineTo(X(p / 2), Y(q / 2)); ctx.fill();
            segment(ctx, X(0), Y(0), X(p / 2), Y(q / 2), INK.white, 1.8);
            ctx.strokeStyle = INK.faint;
            ctx.lineWidth = 1;
            ctx.strokeRect(X(0), Y(q / 2), (p / 2) * s, (q / 2) * s);
            const r = clamp(s * 0.26, 2.5, 9);
            for (let x = 1; x <= w0; x++) for (let y = 1; y <= h0; y++) {
              const under = y * p < x * q;
              if (under) dot(ctx, X(x), Y(y), r, INK.prime);
              else { ctx.fillStyle = INK.other; ctx.fillRect(X(x) - r * 0.85, Y(y) - r * 0.85, r * 1.7, r * 1.7); }
            }
            if (rows) {
              for (let x = 1; x <= w0; x++) { segment(ctx, X(x), Y(0), X(x), Y((x * q) / p), alpha(INK.prime, 0.7), 1.5); if (s > 13) text(ctx, String(Math.floor((x * q) / p)), X(x), Y(0) + 12, { size: 11, colour: INK.prime }); }
              for (let y = 1; y <= h0; y++) { segment(ctx, X(0), Y(y), X((y * p) / q), Y(y), alpha(INK.other, 0.7), 1.5); if (s > 13) text(ctx, String(Math.floor((y * p) / q)), X(0) - 6, Y(y), { size: 11, colour: INK.other, align: 'right' }); }
            }
          }}
        />
        <Key items={whole ? [[INK.prime, `${columns.staying.length} under the diagonal, staying`], [INK.third, `${columns.turning.length} over it, turning`], [INK.dim, `${columns.under - columns.staying.length} under it (rings), given up`]] : [[INK.prime, `${below} under the diagonal (discs)`], [INK.other, `${above} over it (squares)`]]} />
        <Readings>
          <Reading name={`Is ${q} a square on ${p}?`} colour={INK.prime}>{below} is {below % 2 ? 'odd: no' : 'even: yes'}</Reading>
          <Reading name={`Is ${p} a square on ${q}?`} colour={INK.other}>{above} is {above % 2 ? 'odd: no' : 'even: yes'}</Reading>
          <Reading name="All points">{w0} × {h0} = {w0 * h0}</Reading>
          <Reading name="So the answers">{(w0 * h0) % 2 ? 'differ' : 'agree'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="p, across" value={i} displayValue={p} min={0} max={PRIMES.length - 1} onValueChange={(v) => set(v, j)} />
          <LabeledSlider label="q, up" value={j} displayValue={q} min={0} max={PRIMES.length - 1} tone="blue" onValueChange={(v) => set(i, v)} />
        </div>
        <OptionGroup aria-label="What to show" value={view} options={[{ value: 'block', label: 'Two counts in one block' }, { value: 'turn', label: 'Why the points know: a half turn' }]} onValueChange={(v) => { setView(v); setTurn(0); }} />
        {whole ? <LabeledSlider label="Turn the violet points" value={Math.round(turn * 180)} displayValue={`${Math.round(turn * 180)}°`} min={0} max={180} onValueChange={(v) => setTurn(v / 180)} /> : <ToggleButton pressed={rows} onPressedChange={setRows}>Count by columns and rows</ToggleButton>}
        <DemoCallout tone={whole && turn === 1 ? 'emerald' : undefined}>{whole
          ? turn < 1
            ? `The even columns have ${columns.under} points under the diagonal, and whether that is even or odd tells you if ${q} is a square on the clock of ${p}. Each full column has ${q - 1} points, an even number. So in the second half you may count the points over the diagonal instead. Now turn them.`
            : `The turned points fill the odd columns. Together there are ${turned}, every point of the block under the diagonal. ${turned} and ${columns.under} are both ${turned % 2 ? 'odd' : 'even'}, so the block gives the same answer as the even columns.`
          : `No point lies on the diagonal, because ${p} and ${q} are different primes. ${below} + ${above} = ${w0 * h0}. ${(w0 * h0) % 2 ? 'An odd total means one count is odd and the other even, so the answers differ. That happens only when both sides of the block are odd: both primes leave 3 on division by 4.' : 'An even total means both counts are odd or both are even, so the answers agree.'}`}</DemoCallout>
        <DemoNote>Direct check with Euler’s test: {q} on the clock of {p} gives {show(legendre(q, p))}, and {p} on the clock of {q} gives {show(legendre(p, q))}. Gotthold Eisenstein published this picture in 1844, when he was 21.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
