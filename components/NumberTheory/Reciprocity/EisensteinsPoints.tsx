'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { eisenstein, legendre } from '@/lib/number-theory/reciprocity';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, dot, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRIMES = sieveOfEratosthenes(60).slice(1);

/** Eisenstein's rectangle: points under the diagonal decide one symbol, points over it the other. */
export function EisensteinsPoints() {
  const [i, setI] = useState(PRIMES.indexOf(17));
  const [j, setJ] = useState(PRIMES.indexOf(11));
  const [rows, setRows] = useState(false);
  const [p, q] = [PRIMES[i], PRIMES[j]];
  const [w0, h0] = [(p - 1) / 2, (q - 1) / 2];
  const { below, above } = useMemo(() => (p === q ? { below: 0, above: 0 } : eisenstein(p, q)), [p, q]);
  const set = (a: number, b: number) => { const [x, y] = [clamp(a, 0, PRIMES.length - 1), clamp(b, 0, PRIMES.length - 1)]; if (x !== y) { setI(x); setJ(y); } else if (x !== i) { const n = x + Math.sign(x - i); if (PRIMES[n]) setI(n); } else { const n = y + Math.sign(y - j); if (PRIMES[n]) setJ(n); } };
  const show = (v: number) => (v === 1 ? '1' : '−1');
  return (
    <DemoFrame>
      <Board>
        <Caption>The block of {w0} × {h0} points in a corner of the {p} × {q} rectangle, split by the diagonal</Caption>
        <Stage
          height="clamp(280px, 52vw, 430px)"
          label={`${below} points under the diagonal and ${above} over it.`}
          deps={[p, q, rows]}
          onNudge={(r, u) => (r ? set(i + r, j) : set(i, j + u))}
          draw={(ctx, w, h) => {
            const s = Math.min((w - 30) / (p / 2 + 0.6), (h - 36) / (q / 2 + 0.6));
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
        <Key items={[[INK.prime, `${below} under the diagonal (discs)`], [INK.other, `${above} over it (squares)`]]} />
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
        <ToggleButton pressed={rows} onPressedChange={setRows}>Count by columns and rows</ToggleButton>
        <DemoCallout>{`No point lies on the diagonal, because ${p} and ${q} are different primes. ${below} + ${above} = ${w0 * h0}. ${(w0 * h0) % 2 ? 'An odd total means one count is odd and the other even, so the answers differ. That happens only when both sides of the block are odd: both primes leave 3 on division by 4.' : 'An even total means both counts are odd or both are even, so the answers agree.'}`}</DemoCallout>
        <DemoNote>Direct check with Euler’s test: {q} on the clock of {p} gives {show(legendre(q, p))}, and {p} on the clock of {q} gives {show(legendre(p, q))}. Gotthold Eisenstein published this picture in 1844, when he was 21.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
