'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/number-theory/divisibility';
import { KNOWN, bottoms, tableOf } from '@/lib/number-theory/multiplicative';
import { primeFactorization } from '@/lib/number-theory/primes';
import { Board, Caption, Panels, Reading, Readings, Stage, clamp, count, dot, list, plural, segment, text } from '../shared/Kit';
import { INK, alpha, wheel } from '../shared/palette';

const LIMIT = 3000;
const PHI = tableOf(KNOWN.phi, LIMIT);
const SOME = [12, 30, 36, 60, 90, 97, 128, 210];

/** The n fractions 0/n … (n−1)/n, each on the ring of its bottom in lowest terms. */
export function EulerTotientExplorer() {
  const [n, setN] = useState(60);
  const [pick, setPick] = useState<number | null>(null);
  const rings = useMemo(() => bottoms(n, PHI), [n]);
  const chosen = rings.find((r) => r.d === pick) ?? rings[rings.length - 1];
  const { factors } = primeFactorization(n);
  const step = 2 * Math.PI / n;
  const ringAt = (i: number, R: number) => R * (0.2 + (0.8 * (i + 1)) / rings.length);
  const set = (v: number) => { setN(clamp(v, 1, LIMIT)); setPick(null); };
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>The {count(n)} fractions 0/{n} to {n - 1}/{n}, sorted into rings by their bottom in lowest terms. Touch a ring.</Caption>
            <Stage
              height="clamp(290px, 46vw, 430px)"
              label={`${n} fractions on ${rings.length} rings. Ring ${chosen.d} holds ${chosen.many}.`}
              deps={[n, rings, chosen]}
              onDrag={(p) => { const R = Math.min(p.w, p.h) / 2 - 12; const r = Math.hypot(p.x - p.w / 2, p.y - p.h / 2); let best = 0; rings.forEach((_, i) => { if (Math.abs(ringAt(i, R) - r) < Math.abs(ringAt(best, R) - r)) best = i; }); setPick(rings[best].d); }}
              onNudge={(r, u) => { const i = rings.indexOf(chosen); setPick(rings[clamp(i + r + u, 0, rings.length - 1)].d); }}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) / 2 - 12;
                const [cx, cy] = [w / 2, h / 2];
                rings.forEach((ring, i) => {
                  const r = ringAt(i, R);
                  const on = ring === chosen;
                  const c = wheel(i / Math.max(1, rings.length), 62);
                  ctx.beginPath();
                  ctx.arc(cx, cy, r, 0, 7);
                  ctx.strokeStyle = on ? alpha(INK.white, 0.55) : INK.grid;
                  ctx.lineWidth = on ? 2 : 1;
                  ctx.stroke();
                  const skip = n / ring.d;
                  const size = clamp((r * step * skip) / 3, 1, 6);
                  for (let k = 0; k < ring.d; k++) {
                    if (gcd(k, ring.d) !== 1) continue;
                    const a = k * skip * step - Math.PI / 2;
                    if (on && n <= 240) segment(ctx, cx, cy, cx + r * Math.cos(a), cy + r * Math.sin(a), alpha(INK.prime, 0.28));
                    dot(ctx, cx + r * Math.cos(a), cy + r * Math.sin(a), on ? size + 1 : size, on ? INK.prime : c);
                  }
                });
                dot(ctx, cx, cy, 2, INK.dim);
              }}
            />
          </div>
          <div>
            <Caption>φ(n) for every n up to {count(LIMIT)}. Drag to choose n.</Caption>
            <Stage
              height="clamp(250px, 46vw, 430px)"
              label={`Euler’s function, with n = ${n} marked.`}
              deps={[n]}
              onDrag={(p) => set(Math.round(((p.x - 36) / (p.w - 46)) * LIMIT))}
              onNudge={(r, u) => set(n + r + 10 * u)}
              draw={(ctx, w, h) => {
                const X = (v: number) => 36 + (v / LIMIT) * (w - 46);
                const Y = (v: number) => h - 24 - (v / LIMIT) * (h - 36);
                for (const t of [1000, 2000, 3000]) {
                  segment(ctx, 36, Y(t), w - 10, Y(t), INK.grid);
                  text(ctx, `${t / 1000}k`, 30, Y(t), { size: 11, align: 'right', colour: INK.dim });
                  text(ctx, `${t / 1000}k`, X(t) - (t === 3000 ? 8 : 0), h - 10, { size: 11, colour: INK.dim });
                }
                for (let k = 1; k <= LIMIT; k++) {
                  ctx.fillStyle = PHI[k] === k - 1 ? INK.prime : alpha(INK.other, 0.75);
                  ctx.fillRect(X(k) - 0.7, Y(PHI[k]) - 0.7, 1.7, 1.7);
                }
                const slope = PHI[n] / n;
                segment(ctx, X(0), Y(0), X(LIMIT), Y(LIMIT * slope), alpha(INK.white, 0.6), 1, [5, 4]);
                dot(ctx, X(n), Y(PHI[n]), 6, INK.white, INK.background);
              }}
            />
          </div>
        </Panels>
        <Readings>
          <Reading name="n">{count(n)}</Reading>
          <Reading name="φ(n), on the outer ring" colour={INK.prime}>{count(PHI[n])}</Reading>
          <Reading name={`On the ring of ${chosen.d}`}>{plural(chosen.many, 'fraction')}</Reading>
          <Reading name="φ(n) / n">{(PHI[n] / n).toFixed(4)}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="n" value={n} min={1} max={LIMIT} displayValue={count(n)} onValueChange={set} />
        <div className="flex flex-wrap gap-2">{SOME.map((s) => <ActionButton key={s} onClick={() => set(s)}>{s}</ActionButton>)}</div>
        <DemoCallout>
          {n === 1
            ? 'There is only 0 / 1, on one ring.'
            : `The rings are the ${plural(rings.length, 'divisor')} of ${n}, and together they hold every fraction once: ${rings.length <= 12 ? `${rings.map((r) => r.many).join(' + ')} = ${n}` : `their φ’s add up to ${count(n)}`}. ${factors.length === 1 && factors[0].exponent === 1 ? `Since ${n} is prime, only 0 cancels and φ(${n}) = ${n - 1}.` : `A fraction stays on the outer ring if its top avoids ${list(factors.map((f) => f.prime))}, which leaves ${count(PHI[n])}.`}`}
        </DemoCallout>
        <DemoNote>On the plot, primes are amber and make the top edge. Multiples of 2, of 3 and of 6 fall on or below their own lines. The dashed line joins all numbers with the same prime factors as {n}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
