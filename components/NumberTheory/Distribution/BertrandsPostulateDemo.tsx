'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { middleBinomial } from '@/lib/number-theory/gaps';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { Board, Caption, Key, PixelSvg, Reading, Readings, Stage, clamp, plural, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRIMES = sieveOfEratosthenes(2000);
const MOST = 1000;

/** Erdős's proof, weighed: the middle binomial coefficient is too heavy without a prime between n and 2n. */
export function BertrandsPostulateDemo() {
  const [n, setN] = useState(60);
  const [near, setNear] = useState(7);
  const parts = useMemo(() => middleBinomial(n, PRIMES), [n]);
  const zone = (p: number) => (p > n ? 'top' : n > 2 && p > (2 * n) / 3 ? 'none' : p > Math.sqrt(2 * n) ? 'once' : 'small');
  const colour = { top: INK.prime, none: INK.bad, once: INK.other, small: INK.third };
  const weight = (z: string) => parts.filter((q) => zone(q.p) === z).reduce((s, q) => s + q.e * Math.log10(q.p), 0);
  const [top, once, small] = [weight('top'), weight('once'), weight('small')];
  const total = top + once + small;
  // C(2n, n) is at least 4^n / 2n; the primes up to 2n/3 can weigh no more than this.
  const least = n * Math.log10(4) - Math.log10(2 * n);
  const most = Math.sqrt(2 * n) * Math.log10(2 * n) + ((2 * n) / 3) * Math.log10(4);
  // The prime being looked at, and how it cancels: how many of n! it fills, and of (2n)!.
  const shown = PRIMES.filter((p) => p <= 2 * n);
  const q = shown.reduce((a, b) => (Math.abs(b - near) < Math.abs(a - near) ? b : a), 2);
  const times = (m: number) => { let s = 0; for (let v = q; v <= m; v *= q) s += Math.floor(m / v); return s; };
  const [twice, single] = [times(2 * n), times(n)];
  const between = PRIMES.filter((p) => p > n && p <= 2 * n);
  const height = Math.log10(2 * n);
  const inverted = most < least;
  return (
    <DemoFrame>
      <Board>
        <Caption>The primes that multiply together to make C({2 * n}, {n}). Each stands at its own place, as tall as its share of the digits.</Caption>
        <Stage
          height="clamp(230px, 40vw, 330px)"
          label={`Primes up to ${2 * n} in the middle binomial coefficient.`}
          deps={[n, parts, q]}
          onDrag={(p) => setNear(((p.x - 10) / (p.w - 20)) * 2 * n)}
          onNudge={(r, u) => { if (r) setNear(shown[clamp(shown.indexOf(q) + r, 0, shown.length - 1)]); else setN(clamp(n + 10 * u, 2, MOST)); }}
          draw={(ctx, w, h) => {
            const [left, right, base] = [10, w - 10, h - 40];
            const X = (v: number) => left + (v / (2 * n)) * (right - left);
            const bands = [[0, Math.sqrt(2 * n), 'small'], [Math.sqrt(2 * n), (2 * n) / 3, 'once'], [(2 * n) / 3, n, 'none'], [n, 2 * n, 'top']] as const;
            bands.forEach(([a, b, z]) => { ctx.fillStyle = alpha(colour[z], 0.1); ctx.fillRect(X(a), 14, X(b) - X(a), base - 14); });
            const bar = clamp(((right - left) / (2 * n)) * 0.8, 1.2, 14);
            for (const p of PRIMES) {
              if (p > 2 * n) break;
              const e = parts.find((q) => q.p === p)?.e ?? 0;
              const tall = ((e * Math.log10(p)) / height) * (base - 24);
              const c = colour[zone(p)];
              if (e) { ctx.fillStyle = c; ctx.fillRect(X(p) - bar / 2, base - tall, bar, tall); }
              else { ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(X(p) - bar / 2, base - 5, bar, 5); }
            }
            segment(ctx, left, base, right, base, INK.axis);
            segment(ctx, X(q), 14, X(q), base, INK.white, 1.2, [4, 3]);
            text(ctx, String(q), clamp(X(q), left + 14, right - 14), 7, { size: 12, colour: INK.white, mono: true });
            ([[0, '0'], [(2 * n) / 3, '2n/3'], [n, 'n'], [2 * n, '2n']] as const).forEach(([v, s]) => { segment(ctx, X(v), base, X(v), base + 6, INK.axis); text(ctx, s, X(v), base + 16, { size: 12, align: v === 0 ? 'left' : v === 2 * n ? 'right' : 'center' }); text(ctx, String(Math.round(v)), X(v), base + 31, { size: 11, colour: INK.dim, align: v === 0 ? 'left' : v === 2 * n ? 'right' : 'center' }); });
          }}
        />
        <Key items={[[INK.prime, 'between n and 2n: once each'], [INK.bad, 'from 2n/3 to n: never (hollow)'], [INK.other, 'below that: at most once'], [INK.third, 'up to √(2n): small powers']]} />
        <p className="rounded-lg p-3 text-sm" style={{ background: INK.panel }}>
          Touch a prime. <strong style={{ color: colour[zone(q)] }}>{q}</strong> goes into (2n)! {plural(twice, 'time')} and into n! {plural(single, 'time')}. C(2n, n) is (2n)! divided by n! twice, so {twice} − 2 × {single} = <strong>{twice - 2 * single}</strong> {twice - 2 * single === 1 ? 'is' : 'are'} left.
        </p>
        <Caption>Weighed in digits</Caption>
        <PixelSvg height={96} label="Weights compared">
          {(w) => {
            const s = (w - 8) / Math.max(total, least, most, 1);
            let x = 4;
            return (
              <>
                {([[small, INK.third], [once, INK.other], [top, INK.prime]] as const).map(([v, c], i) => { const r = <rect key={i} x={x} y={4} width={Math.max(0, v * s)} height={22} fill={c} />; x += v * s; return r; })}
                <rect x={4} y={36} width={Math.max(0, least * s)} height={14} fill={INK.good} />
                <rect x={4} y={60} width={most * s} height={14} fill="none" stroke={INK.bad} strokeWidth={2} />
                <text x={8} y={47} fontSize={11} fill={INK.background}>{least * s > 170 ? 'it must weigh at least this' : ''}</text>
                <text x={10} y={71} fontSize={11} fill={INK.text}>{most * s > 200 ? 'primes up to 2n/3 can carry this' : ''}</text>
                <text x={4} y={91} fontSize={11} fill={INK.dim}>top bar: the coefficient itself, {total.toFixed(1)} digits’ worth</text>
              </>
            );
          }}
        </PixelSvg>
        <Readings>
          <Reading name={`Primes between ${n} and ${2 * n}`} colour={INK.prime}>{between.length}</Reading>
          <Reading name="At least this heavy" colour={INK.good}>{least.toFixed(1)}</Reading>
          <Reading name="Without them, at most" colour={INK.bad}>{most.toFixed(1)}</Reading>
          <Reading name="So a prime is forced">{inverted ? 'yes' : 'not by weight alone'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="n" value={n} min={2} max={MOST} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">{[5, 30, 120, 467, 468, 1000].map((v) => <ActionButton key={v} onClick={() => setN(v)}>n = {v}</ActionButton>)}</div>
        <DemoCallout tone={inverted ? 'emerald' : undefined}>
          {inverted
            ? `The coefficient weighs at least ${least.toFixed(1)}, and primes up to 2n/3 can supply at most ${most.toFixed(1)}. Something between n and 2n has to carry the rest. The gap only widens from here, so this works for every larger n.`
            : `The two bounds do not settle n = ${n}. But ${plural(between.length, 'prime')} can be found by looking: ${between.slice(0, 5).join(', ')}${between.length > 5 ? ` … ${between[between.length - 1]}` : ''}. The chain 2, 3, 5, 7, 13, 23, 43, 83, 163, 317, 631, each less than twice the one before, covers all small cases.`}
        </DemoCallout>
        <DemoNote>For n above 2, a prime between 2n/3 and n goes into (2n)! twice and into n! once, so it always cancels. The weighing starts to work at n = 468. Joseph Bertrand checked the claim up to three million in 1845, Chebyshev proved it, and Paul Erdős found this proof as a student in 1932.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
