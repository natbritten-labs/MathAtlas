'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { primeSignal } from '@/lib/number-theory/zeta-picture';
import { primeFactorization } from '@/lib/number-theory/primes';
import { zetaZeros } from '@/lib/rh/zeta';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, list, plural, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const MOST = 600;
const fewer = (v: number) => Math.max(1, Math.round((MOST ** (v / 100))));

/** Add one wave for each zero of zeta and the primes stand up. */
export function ExplicitFormulaDemo() {
  const [zeros, setZeros] = useState<number[]>([]);
  // Found a hundred at a time, so that the page never waits long.
  useEffect(() => {
    if (zeros.length >= MOST) return;
    const id = setTimeout(() => setZeros(zetaZeros(Math.min(MOST, zeros.length + 100))), 0);
    return () => clearTimeout(id);
  }, [zeros]);
  const [slide, setSlide] = useState(72);
  const [end, setEnd] = useState(32);
  const [at, setAt] = useState(17);
  const many = fewer(slide);
  const xs = useMemo(() => Float64Array.from({ length: 1400 }, (_, i) => 1.6 + ((end - 1.6) * i) / 1399), [end]);
  const signal = useMemo(() => primeSignal(xs, zeros, many), [xs, zeros, many]);
  const whole = Array.from({ length: Math.floor(end) - 1 }, (_, i) => i + 2);
  const kind = (n: number) => { const f = primeFactorization(n).factors; return f.length > 1 ? 'mixed' : f[0].exponent > 1 ? 'power' : 'prime'; };
  const heights = useMemo(() => primeSignal(whole, zeros, many), [end, zeros, many]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = Math.max(1, ...heights);
  // Whole numbers standing at least a third as high as the tallest: what the zeros alone point to.
  const seen = whole.filter((_, i) => heights[i] > top * 0.3);
  const right = seen.filter((n) => kind(n) !== 'mixed');
  const wanted = whole.filter((n) => kind(n) !== 'mixed');
  const i = clamp(at, 2, Math.floor(end)) - 2;
  return (
    <DemoFrame>
      <Board>
        <Caption>The sum of −2 cos(γ ln x) over the first {plural(many, 'zero')} ½ + iγ. No primes are used to draw it.</Caption>
        <Stage
          height="clamp(270px, 46vw, 390px)"
          label={`${many} waves added up from 2 to ${end}; peaks at ${seen.slice(0, 12).join(', ')}.`}
          deps={[signal, at, end]}
          onDrag={(p) => setAt(clamp(Math.round(1.6 + ((p.x - 8) / (p.w - 16)) * (end - 1.6)), 2, end))}
          onNudge={(r) => setAt(clamp(at + r, 2, end))}
          draw={(ctx, w, h) => {
            const X = (v: number) => 8 + ((v - 1.6) / (end - 1.6)) * (w - 16);
            const [hi, lo] = [Math.max(1, ...signal), Math.min(-0.3, ...signal)];
            const Y = (v: number) => 24 + ((hi - v) / (hi - lo)) * (h - 62);
            ctx.fillStyle = alpha(INK.white, 0.1);
            ctx.fillRect(X(at) - 7, 0, 14, h - 26);
            for (const n of whole) {
              const k = kind(n);
              if (k !== 'mixed') segment(ctx, X(n), 10, X(n), h - 28, alpha(k === 'prime' ? INK.prime : INK.third, 0.35), k === 'prime' ? 2 : 1.5, k === 'prime' ? [] : [4, 4]);
              const room = (w - 16) / (end - 1.6);
              if (room > 15 || k === 'prime' && room > 7 || n === at) text(ctx, String(n), X(n), h - 13, { size: room > 12 ? 12 : 10, colour: n === at ? INK.white : k === 'prime' ? INK.prime : k === 'power' ? INK.third : INK.dim, halo: n === at });
            }
            segment(ctx, 0, Y(0), w, Y(0), INK.faint);
            ctx.beginPath();
            signal.forEach((v, k) => ctx.lineTo(X(xs[k]), Y(v)));
            ctx.strokeStyle = INK.other;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }}
        />
        <Key items={[[INK.other, 'the waves added up'], [INK.prime, 'primes'], [INK.third, 'powers of primes (dashed)']]} />
        <Readings>
          <Reading name="Zeros used">{many}</Reading>
          <Reading name={`Height at ${i + 2}`} colour={kind(i + 2) === 'mixed' ? INK.text : INK.prime}>{(heights[i] ?? 0).toFixed(1).replace('-', '−')}</Reading>
          <Reading name={`${i + 2} is`}>{kind(i + 2) === 'mixed' ? 'neither' : kind(i + 2) === 'power' ? 'a prime power' : 'prime'}</Reading>
          <Reading name="Primes and powers picked out" colour={INK.good}>{right.length} of {wanted.length}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Zeros to use" value={slide} displayValue={many} min={0} max={100} onValueChange={setSlide} />
          <LabeledSlider label="Show numbers up to" value={end} min={12} max={100} tone="blue" onValueChange={(v) => { setEnd(v); setAt((a) => Math.min(a, v)); }} />
        </div>
        <div className="flex flex-wrap gap-2">{[1, 10, 100, 600].map((k) => <ActionButton key={k} onClick={() => setSlide(Math.round((100 * Math.log(k)) / Math.log(MOST)))}>{plural(k, 'zero')}</ActionButton>)}</div>
        <DemoCallout>
          {!zeros.length
            ? 'Finding the zeros…'
            : many < 6
              ? 'With so few waves there is only a slow ripple. Add more.'
              : `Taking every whole number that stands at least a third as high as the tallest gives ${seen.length > 14 ? `${seen.slice(0, 14).join(', ')} and so on` : list(seen)}. ${seen.length === right.length && right.length === wanted.length ? 'That is every prime and prime power in view, and nothing else.' : `${right.length} of the ${wanted.length} primes and prime powers in view are among them. More zeros sharpen the picture.`}`}
        </DemoCallout>
        <DemoNote>The peak at a power of p is proportional to ln p, divided by the square root of the number, so powers stand lower than primes. The last waves are faded out to keep the ripples small.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
