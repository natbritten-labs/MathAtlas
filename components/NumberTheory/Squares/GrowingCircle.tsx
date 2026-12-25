'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { primeFactorization } from '@/lib/number-theory/primes';
import { blockers, pointsOnCircle, r2 } from '@/lib/number-theory/squares';
import { Board, Caption, Factors, Key, PixelSvg, Reading, Readings, Stage, clamp, count, dot, list, plural, segment } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const LIMIT = 1200;

/** The circle x² + y² = n, growing until it meets whole points. */
export function GrowingCircle() {
  const [n, setN] = useState(325);
  const points = useMemo(() => pointsOnCircle(n), [n]);
  const factors = primeFactorization(n).factors.map((f) => ({ p: f.prime, e: f.exponent }));
  const bad = blockers(n);
  const pairs = points.filter(([x, y]) => x >= y && y >= 0);
  const next = (test: (k: number) => boolean) => { for (let k = n + 1; k <= LIMIT; k++) if (test(k)) return setN(k); setN(Array.from({ length: LIMIT }, (_, i) => i + 1).find(test)!); };
  // The neighbourhood of n for the strip underneath.
  const from = clamp(n - 30, 1, LIMIT - 60);
  return (
    <DemoFrame>
      <Board>
        <Caption>The circle with radius √{n}. Drag outwards to grow it.</Caption>
        <Stage
          height="clamp(320px, 58vw, 480px)"
          label={`The circle x² + y² = ${n} passes through ${points.length} whole points.`}
          deps={[n, points]}
          onDrag={(p) => { const s = Math.min(p.w, p.h) / 2 / (Math.sqrt(LIMIT) * 0.62 + 1); setN(clamp(Math.round((Math.hypot(p.x - p.w / 2, p.y - p.h / 2) / s) ** 2), 1, LIMIT)); }}
          onNudge={(r, u) => setN(clamp(n + r + 10 * u, 1, LIMIT))}
          draw={(ctx, w, h) => {
            const R = Math.sqrt(n);
            // Zoom out once the circle would leave the frame.
            const s = Math.min(w, h) / 2 / Math.max(Math.sqrt(LIMIT) * 0.62 + 1, R + 1.2);
            const X = (x: number) => w / 2 + x * s;
            const Y = (y: number) => h / 2 - y * s;
            segment(ctx, 0, h / 2, w, h / 2, INK.faint);
            segment(ctx, w / 2, 0, w / 2, h, INK.faint);
            const [wide, tall] = [Math.ceil(w / 2 / s), Math.ceil(h / 2 / s)];
            for (let x = -wide; x <= wide; x++) for (let y = -tall; y <= tall; y++) dot(ctx, X(x), Y(y), clamp(s * 0.13, 1, 2.4), x * x + y * y < n ? alpha(INK.other, 0.75) : INK.axis);
            if (points.length > 2) {
              ctx.beginPath();
              points.forEach(([x, y]) => ctx.lineTo(X(x), Y(y)));
              ctx.closePath();
              ctx.fillStyle = alpha(INK.prime, 0.13);
              ctx.fill();
            }
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, R * s, 0, 7);
            ctx.strokeStyle = points.length ? INK.prime : INK.bad;
            ctx.lineWidth = 2;
            ctx.stroke();
            points.forEach(([x, y]) => dot(ctx, X(x), Y(y), clamp(s * 0.34, 4, 8), INK.prime, INK.background));
          }}
        />
        <PixelSvg height={78} label="How many points for nearby numbers">
          {(w, h) => { const s = w / 61; return Array.from({ length: 61 }, (_, i) => { const k = from + i; const v = r2(k); return <g key={k} onClick={() => setN(k)} className="cursor-pointer"><rect x={i * s} y={0} width={s} height={h} fill="transparent" /><rect x={i * s + 0.5} y={h - 18 - Math.max(2, v * 1.6)} width={s - 1} height={Math.max(2, v * 1.6)} fill={k === n ? INK.white : v ? INK.prime : INK.bad} />{k % 10 === 0 && <text x={(i + 0.5) * s} y={h - 4} fontSize={11} textAnchor="middle" fill={INK.dim}>{k}</text>}</g>; }); }}
        </PixelSvg>
        <Key items={[[INK.prime, 'points on the circle'], [INK.bad, 'no points at all'], [INK.other, 'points inside']]} />
        <Readings>
          <Reading name="n">{n}</Reading>
          <Reading name="In primes"><Factors of={factors} colour={INK.text} /></Reading>
          <Reading name="Whole points on the circle" colour={points.length ? INK.prime : INK.bad}>{points.length}</Reading>
          <Reading name="As squares">{pairs.length ? <>{pairs[0][0]}<sup>2</sup> + {pairs[0][1]}<sup>2</sup>{pairs.length > 1 && ` and ${pairs.length - 1} more`}</> : 'impossible'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="n" value={n} min={1} max={LIMIT} displayValue={count(n)} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => next((k) => r2(k) > 0)}>Next with points</ActionButton>
          <ActionButton onClick={() => next((k) => r2(k) === 0)}>Next without</ActionButton>
          <ActionButton onClick={() => next((k) => r2(k) >= 24)}>Next with 24 or more</ActionButton>
        </div>
        <DemoCallout tone={points.length ? undefined : 'rose'}>
          {points.length
            ? `${pairs.slice(0, 4).map(([a, b]) => `${n} = ${a}² + ${b}²`).join(', ')}. Turning and reflecting each gives ${plural(points.length, 'point')} in all.`
            : `${list(bad)} ${bad.length > 1 ? 'are primes that leave' : 'is a prime that leaves'} 3 on division by 4 and ${bad.length > 1 ? 'divide' : 'divides'} ${n} an odd number of times. One such prime is enough to rule out every pair of squares.`}
        </DemoCallout>
        <DemoNote>Jacobi’s rule for the number of points: count the divisors of n that leave 1 on division by 4, take away those that leave 3, and multiply by 4.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
