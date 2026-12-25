'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { inSieve, oddSieve } from '@/lib/number-theory/landscape';
import { li, riemannR } from '@/lib/rh/primes';
import { Axes, Board, Caption, Key, Reading, Readings, PixelSvg, clamp, count, linear, niceTicks, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const LIMIT = 10_000_000;
const BLOCK = 2000;
const COLOURS = { ln: INK.bad, li: INK.other, r: INK.good };
const guesses = (x: number) => ({ ln: x / Math.log(x), li: li(x), r: riemannR(x) });

/** The number of primes up to x, against three guesses. */
export function PrimeCountingFunctionPlot() {
  const [bits, setBits] = useState<Uint8Array | null>(null);
  useEffect(() => { const id = setTimeout(() => setBits(oddSieve(LIMIT)), 0); return () => clearTimeout(id); }, []);
  const [slide, setSlide] = useState(200);
  const x = Math.round(10 ** (slide / 100));
  // The count at every multiple of BLOCK, so that moving x never means counting from the start again.
  const marks = useMemo(() => {
    const out = [0];
    if (bits) for (let n = 1, c = 0; n <= LIMIT; n++) { if (inSieve(bits, n)) c++; if (n % BLOCK === 0) out.push(c); }
    return out;
  }, [bits]);
  // Count at 400 places from 0 to x, or at every whole number when x is small.
  const curve = useMemo(() => {
    const steps = Math.min(400, x);
    const at: number[] = [];
    const pi: number[] = [];
    if (!bits) return { at, pi };
    let [n, c] = [0, 0];
    for (let i = 0; i <= steps; i++) {
      const to = Math.floor((x * i) / steps);
      if (to - n > BLOCK) { n = Math.floor(to / BLOCK) * BLOCK; c = marks[n / BLOCK]; }
      while (n < to) if (inSieve(bits, ++n)) c++;
      at.push(to);
      pi.push(c);
    }
    return { at, pi };
  }, [bits, marks, x]);
  const total = curve.pi[curve.pi.length - 1] ?? 0;
  const g = guesses(x);
  const lines = useMemo(() => curve.at.map((v) => (v >= 2 ? guesses(v) : { ln: 0, li: 0, r: 0 })), [curve]);
  const stairs = x <= 150;
  const path = (px: (v: number) => number, py: (v: number) => number, f: (i: number) => number) => curve.at.map((v, i) => (v < 2 ? null : `${px(v).toFixed(1)},${py(f(i)).toFixed(1)}`)).filter(Boolean).join(' ');
  const errors = curve.at.flatMap((v, i) => (v >= 2 ? [curve.pi[i] - lines[i].li, curve.pi[i] - lines[i].r] : []));
  const spread = Math.max(1, ...errors.map(Math.abs)) * 1.15;
  const step = (px: (v: number) => number, py: (v: number) => number) => curve.at.map((v, i) => (i ? `H${px(v).toFixed(1)}V${py(curve.pi[i]).toFixed(1)}` : `M${px(v)},${py(curve.pi[i])}`)).join('');
  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => clamp(w * 0.42, 240, 340)} label={`${total} primes up to ${x}`}>
          {(w, h) => {
            const b = { left: 50, right: w - 12, top: 28, bottom: h - 34 };
            const [px, py] = [linear(0, x, b.left, b.right), linear(0, Math.max(total, g.li, 1) * 1.04, b.bottom, b.top)];
            return (
              <>
                <Axes box={b} x={px} y={py} xTicks={niceTicks(0, x, w < 480 ? 3 : 6)} yTicks={niceTicks(0, Math.max(total, g.li, 1), 5)} xLabel="x" yLabel="primes up to x" />
                <polyline points={path(px, py, (i) => lines[i].ln)} fill="none" stroke={COLOURS.ln} strokeWidth={1.8} strokeDasharray="7 4" />
                <polyline points={path(px, py, (i) => lines[i].li)} fill="none" stroke={COLOURS.li} strokeWidth={1.8} strokeDasharray="2 3" />
                <polyline points={path(px, py, (i) => lines[i].r)} fill="none" stroke={COLOURS.r} strokeWidth={1.8} />
                <path d={step(px, py)} fill="none" stroke={INK.prime} strokeWidth={stairs ? 2.6 : 1.8} />
              </>
            );
          }}
        </PixelSvg>
        <Caption>The same thing with the guess taken away: true count minus guess</Caption>
        <PixelSvg height={180} label="Errors of the two better guesses">
          {(w, h) => {
            const b = { left: 50, right: w - 12, top: 10, bottom: h - 22 };
            const [px, py] = [linear(0, x, b.left, b.right), linear(-spread, spread, b.bottom, b.top)];
            return (
              <>
                <Axes box={b} x={px} y={py} xTicks={niceTicks(0, x, w < 480 ? 3 : 6)} yTicks={niceTicks(-spread, spread, 4)} />
                <line x1={b.left} x2={b.right} y1={py(0)} y2={py(0)} stroke={INK.axis} />
                <polyline points={path(px, py, (i) => curve.pi[i] - lines[i].li)} fill="none" stroke={COLOURS.li} strokeWidth={1.6} strokeDasharray="2 3" />
                <polyline points={path(px, py, (i) => curve.pi[i] - lines[i].r)} fill="none" stroke={COLOURS.r} strokeWidth={1.6} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.prime, 'true count (steps)'], [COLOURS.ln, 'x ⁄ ln x (long dashes)'], [COLOURS.li, 'li(x) (dots)'], [COLOURS.r, 'Riemann’s R(x) (plain line)']]} />
        <Readings>
          <Reading name={`Primes up to ${count(x)}`} colour={INK.prime}>{bits ? count(total) : 'counting'}</Reading>
          <Reading name="x ⁄ ln x" colour={COLOURS.ln}>{count(Math.round(g.ln))}</Reading>
          <Reading name="li(x)" colour={COLOURS.li}>{count(Math.round(g.li))}</Reading>
          <Reading name="Riemann’s R(x)" colour={COLOURS.r}>{count(Math.round(g.r))}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="x" value={slide} min={100} max={700} displayValue={count(x)} onValueChange={setSlide} />
        <div className="flex flex-wrap gap-2">{[2, 3, 4, 5, 6, 7].map((k) => <ActionButton key={k} onClick={() => setSlide(100 * k)}>{count(10 ** k)}</ActionButton>)}</div>
        <DemoCallout>
          {bits
            ? `Of the first ${count(x)} numbers, ${count(total)} are prime. The guess x ⁄ ln x is off by ${count(Math.abs(Math.round(total - g.ln)))}, li(x) by ${count(Math.abs(Math.round(total - g.li)))} and Riemann’s R(x) by ${count(Math.abs(Math.round(total - g.r)))}.`
            : `Sieving ${plural(LIMIT, 'number')}…`}
        </DemoCallout>
        <DemoNote>In this range li(x) is always above the true count. Littlewood proved in 1914 that it falls below infinitely often, though nobody has found a place where it does.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
