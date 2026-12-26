'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { bigPow, hasRoot, leadsOn, nextSquareDigits } from '@/lib/number-systems/finite';
import { BIG, Callout, fade, INK, Key, label, LabeledSlider, Legend, roundRect, Row, Rows, sgn, SMALL, stamp, Stage, useGlide } from '../shared/kit';

const PRIMES = [2, 3, 5, 7, 11, 13];
const MOST = 14;
/** The child disc for a digit inside a disc of radius 1 about 0: where it is, and how large. */
const child = (p: number, d: number): [number, number, number] => {
  const ring = p === 2 ? 0.48 : 0.63;
  const r = Math.min(0.42, ring * Math.sin(Math.PI / p) * 0.9);
  const a = (2 * Math.PI * d) / p - Math.PI / 2;
  return [ring * Math.cos(a), ring * Math.sin(a), r];
};
export function DigitHuntDemo() {
  const [p, setP] = useState(7);
  const [target, setTarget] = useState(2);
  const [digits, setDigits] = useState<number[]>([3]);
  const depth = useGlide(digits.length, 6);
  const open = nextSquareDigits(p, target, digits);
  const k = digits.length;
  const x = digits.reduceRight((v, d) => v * BigInt(p) + BigInt(d), BigInt(0));
  const rest = x * x - BigInt(target);
  const start = nextSquareDigits(p, target, []);
  /** Of the digits that fit, one from which the way goes on, and beyond the last place shown too. */
  const best = (q: number, t: number, at: number[]) => { const s = nextSquareDigits(q, t, at); return s.find((d) => leadsOn(q, t, [...at, d], MOST + 4)) ?? s[0]; };
  const reset = (q: number, t: number) => { const d = best(q, t, []); setP(q); setTarget(t); setDigits(d === undefined ? [] : [d]); };
  const push = (d: number) => { if (k < MOST && open.includes(d)) setDigits([...digits, d]); };
  const auto = () => { if (open.length && k < MOST) setDigits([...digits, best(p, target, digits)]); };
  /** Discs along the way that was chosen, from the whole world inwards. */
  const chain: [number, number, number][] = [[0, 0, 1]];
  for (const d of digits) { const [a, b, r] = chain[chain.length - 1]; const [u, v, s] = child(p, d); chain.push([a + r * u, b + r * v, r * s]); }
  const camera = (): [number, number, number] => { const f = Math.max(0, Math.min(k, depth)); const i = Math.min(chain.length - 1, Math.floor(f)); const j = Math.min(chain.length - 1, i + 1); const t = f - i; const [a, b] = [chain[i], chain[j]]; const r = a[2] ** (1 - t) * b[2] ** t; const m = Math.abs(a[2] - b[2]) < 1e-30 ? 0 : (a[2] - r) / (a[2] - b[2]); return [a[0] + m * (b[0] - a[0]), a[1] + m * (b[1] - a[1]), r]; };
  const say = (v: bigint) => { const s = sgn(String(v)); return s.length > 26 ? `${s.slice(0, 12)}…${s.slice(-6)}, ${s.replace('−', '').length} digits` : s; };
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(400, w)}
        label={`Digits so far, from the end: ${digits.join(', ') || 'none'}. Allowed next: ${open.join(', ') || 'none'}.`}
        draw={(ctx, w, h) => {
          const [cx, cy, cr] = camera();
          const R = Math.min(w, h) / 2 - 10;
          const u = R / cr;
          const X = (a: number) => w / 2 + (a - cx) * u;
          const Y = (b: number) => h / 2 + (b - cy) * u;
          const ring = (a: number, b: number, r: number, fill: string, edge: string, wide = 1.5) => { const s = r * u; if (s < 0.6 || X(a) + s < 0 || X(a) - s > w || Y(b) + s < 0 || Y(b) - s > h) return; ctx.beginPath(); ctx.arc(X(a), Y(b), Math.min(s, 1e5), 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = wide; ctx.stroke(); };
          // Every disc holds p smaller ones, one for each digit that may stand before.
          const rec = (a: number, b: number, r: number, chosen: number[], level: number) => {
            const here = nextSquareDigits(p, target, chosen);
            for (let d = 0; d < p; d++) {
              const [i, j, s] = child(p, d);
              const [na, nb, nr] = [a + r * i, b + r * j, r * s];
              if (nr * u < 1.2) continue;
              const ok = here.includes(d);
              const on = digits[level] === d && level < k;
              ring(na, nb, nr, ok ? fade(INK.good, on ? 0.12 : 0.24) : fade('#475569', 0.35), on ? INK.one : ok ? INK.good : INK.axis, on ? 3 : 1.4);
              const last = level >= k && ok;
              if (nr * u > 9 && !(on && nr * u > 60)) stamp(ctx, String(d), X(na), Y(nb) + 0.5, ok ? INK.exact : INK.dim, nr * u > 26 ? BIG : SMALL);
              if (ok && (on || last) && level < k + 2) rec(na, nb, nr, [...chosen, d], level + 1);
            }
          };
          ring(0, 0, 1, fade(INK.one, 0.05), INK.axis);
          const from = Math.max(0, Math.min(k, Math.floor(depth)) - 1);
          for (let l = 0; l <= from; l++) ring(...chain[l], fade(INK.one, 0.03), INK.one, 2);
          rec(...chain[from], digits.slice(0, from), from);
          if (!open.length) label(ctx, 'no digit fits here', w / 2, h / 2, INK.bad, 'center', BIG);
        }}
        overlay={(w, h) => {
          if (Math.abs(depth - k) > 0.05) return null;
          const R = Math.min(w, h) / 2 - 10;
          return open.map((d) => { const [a, b, r] = child(p, d); return <button key={d} type="button" onClick={() => push(d)} disabled={k >= MOST} aria-label={`Put ${d} in the next place`} className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-white" style={{ left: w / 2 + R * a, top: h / 2 + R * b, width: Math.max(36, 2 * R * r), height: Math.max(36, 2 * R * r) }} />; });
        }}
      />
      <Stage
        height={() => 74}
        label={`The number so far, in base ${p}: ${digits.slice().reverse().join(' ')}`}
        draw={(ctx, w) => {
          const cw = Math.min(30, (w - 44) / MOST);
          for (let i = 0; i < MOST; i++) {
            const x0 = w - 12 - cw * (i + 1);
            roundRect(ctx, x0 + 1.5, 24, cw - 3, 32, 5);
            ctx.fillStyle = i < k ? INK.one : i === k ? fade(INK.good, 0.35) : '#1e293b';
            ctx.fill();
            if (i < k) stamp(ctx, String(digits[i]), x0 + cw / 2, 41, '#0a0a1a', cw > 25 ? BIG : `600 ${digits[i] > 9 ? 12 : 15}px ui-monospace, Menlo, monospace`);
            else if (i === k) stamp(ctx, '?', x0 + cw / 2, 41, INK.exact, SMALL);
          }
          stamp(ctx, '…', 14, 38, INK.dim, BIG);
          label(ctx, `the root so far, in base ${p}, last place first found`, 8, 11, INK.dim, 'left', SMALL);
        }}
      />
      <Legend>
        <Key colour={INK.good}>digits that fit</Key>
        <Key colour={INK.dim}>digits that do not</Key>
        <Key colour={INK.one}>your way in, and the digits found</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">Base</span><OptionGroup aria-label="Base" value={p} onValueChange={(v) => reset(v, target)} options={PRIMES.map((v) => ({ value: v, label: String(v) }))} /></div>
        <LabeledSlider label="Look for a square root of" value={target} min={-10} max={20} displayValue={sgn(target)} onValueChange={(v) => reset(p, v)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={auto} disabled={!open.length || k >= MOST}>Next digit</ActionButton>
          <ActionButton onClick={() => setDigits(digits.slice(0, -1))} disabled={!k}>Take one back</ActionButton>
          <ActionButton onClick={() => reset(7, 2)}>√2 in base 7</ActionButton>
          <ActionButton onClick={() => reset(5, -1)}>√−1 in base 5</ActionButton>
          <ActionButton onClick={() => reset(5, 2)}>√2 in base 5</ActionButton>
          <ActionButton onClick={() => reset(2, 17)}>√17 in base 2</ActionButton>
        </div>
        <Callout tone={open.length ? (k > 3 ? 'emerald' : undefined) : 'rose'}>
          {!start.length ? <><strong>There is no square root of {sgn(target)} in this world.</strong> The last digit would have to be a square root of {sgn(target)} on the clock with {p} hours, and there is none.</>
            : !open.length ? hasRoot(p, target) ? 'A dead end: with these digits no next one fits. Take one back and try another. There is a way that goes on.' : <><strong>There is no square root of {sgn(target)} in this world.</strong> The first {k === 1 ? 'digit fits' : `${k} digits fit`}, but then every way comes to an end.</>
              : k === 0 ? `The last digit may be ${start.join(' or ')}. Tap a green disc.`
                : k >= MOST ? <><strong>{MOST} places found.</strong> The square differs from {sgn(target)} by a multiple of {p}<sup>{k}</sup>. It could go on like this for ever.</>
                  : open.length === 1 ? <>Exactly one digit fits now. The square of what you have differs from {sgn(target)} by a multiple of {p}<sup>{k}</sup>, so in this world it is already close.</> : `${open.length} digits fit now: ${open.join(', ')}. Not all of them need to lead on.`}
        </Callout>
        <Rows>
          <Row name="the root so far, x">{say(x)}</Row>
          <Row name={target < 0 ? `x² − (${sgn(target)})` : `x² − ${target}`}>{say(rest)}{k ? <> = {say(rest / bigPow(p, k))} × {p}<sup>{k}</sup></> : null}</Row>
        </Rows>
        <DemoNote>Each disc holds all numbers with the same last digits, and the discs inside it are sorted by the digit before. Two numbers are close when a small disc holds both. The view moves in with you.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
