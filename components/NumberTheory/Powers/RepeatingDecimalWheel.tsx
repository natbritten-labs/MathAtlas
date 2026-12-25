'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { artinShare, expansionOfReciprocal, isPrimitiveRoot } from '@/lib/number-theory/orbits';
import { isPrime, sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { Axes, Board, Caption, Key, PixelSvg, Reading, Readings, Stage, clamp, count, dot, linear, plural, segment, text } from '../shared/Kit';
import { INK, wheel } from '../shared/palette';

const DIGITS = '0123456789ABCDEF';
const PRIMES = sieveOfEratosthenes(100_000);

/** The digits of k/n on a ring, and the remainders that produce them on a clock of n hours. */
export function RepeatingDecimalWheel() {
  const [n, setN] = useState(61);
  const [base, setBase] = useState(10);
  const [turn, setTurn] = useState(0);
  const { lead, cycle, remainders } = useMemo(() => expansionOfReciprocal(n, base), [n, base]);
  const size = cycle.length;
  const at = size ? ((turn % size) + size) % size : 0;
  // While the ring is dragged it stands between two digits; the last one passed is the one that is read.
  const read = Math.floor(at);
  // After the lead-in, the remainder at each place of the block is also the top of the fraction that starts there.
  const top = size ? remainders[lead.length + read] : 1;
  const digits = size ? [...cycle.slice(read), ...cycle.slice(0, read)] : lead;
  const prime = isPrime(n);
  const full = prime && size === n - 1;
  const share = useMemo(() => {
    const line: [number, number][] = [];
    let hits = 0;
    let seen = 0;
    for (const p of PRIMES) {
      if (base % p === 0) continue;
      seen++;
      if (isPrimitiveRoot(base, p)) hits++;
      if (seen % 40 === 0 || seen < 40) line.push([seen, hits / seen]);
    }
    return { line, hits, seen };
  }, [base]);
  const predicted = artinShare(base);
  const jump = () => { const later = PRIMES.filter((p) => p < 400 && base % p && isPrimitiveRoot(base, p)); setN(later.find((p) => p > n) ?? later[0] ?? n); setTurn(0); };
  const shown = digits.slice(0, 60).map((d) => DIGITS[d]).join('');
  return (
    <DemoFrame>
      <Board>
        <Stage
          height="clamp(320px, 62vw, 470px)"
          label={`${top}/${n} in base ${base}: ${plural(size, 'repeating digit')}.`}
          cursor="grab"
          deps={[n, base, at, cycle, remainders]}
          onDrag={(p, first) => {
            if (first || !size) return;
            const [cx, cy] = [p.w / 2, p.h / 2];
            const a = Math.atan2(p.y - cy, p.x - cx) - Math.atan2(p.y - p.dy - cy, p.x - p.dx - cx);
            setTurn((t) => t - (((a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) / (2 * Math.PI) * size);
          }}
          onNudge={(r) => setTurn((t) => Math.round(t) + r)}
          draw={(ctx, w, h) => {
            const [cx, cy] = [w / 2, h / 2 + 8];
            const out = Math.min(w / 2, h / 2) - 20;
            const pitch = size ? (2 * Math.PI * out) / size : 20;
            const digitSize = clamp(pitch * 0.95, 0, 24);
            const R = out - Math.max(12, digitSize * 0.8) - 6;
            const spot = (r: number) => { const a = (r / n) * 2 * Math.PI - Math.PI / 2; return [cx + R * Math.cos(a), cy + R * Math.sin(a)] as const; };
            ctx.beginPath();
            ctx.arc(cx, cy, R, 0, 7);
            ctx.strokeStyle = INK.faint;
            ctx.lineWidth = 1;
            ctx.stroke();
            if (n <= 130) for (let r = 0; r < n; r++) dot(ctx, ...spot(r), Math.min(3, (R * 2) / n), INK.faint);
            const chain = [...remainders, size ? remainders[lead.length] : 0];
            for (let k = 0; k + 1 < chain.length; k++) segment(ctx, ...spot(chain[k]), ...spot(chain[k + 1]), k < lead.length ? INK.dim : wheel((k - lead.length) / size), n > 150 ? 0.9 : 1.5);
            cycle.forEach((d, i) => {
              const a = ((i - at) / size) * 2 * Math.PI - Math.PI / 2;
              const [x, y] = [cx + out * Math.cos(a), cy + out * Math.sin(a)];
              if (digitSize >= 9) text(ctx, DIGITS[d], x, y, { size: digitSize, colour: wheel(i / size, 68), mono: true });
              else segment(ctx, cx + (out - 4) * Math.cos(a), cy + (out - 4) * Math.sin(a), cx + (out - 4 + 4 + (d / base) * 12) * Math.cos(a), cy + (out + (d / base) * 12) * Math.sin(a), wheel(i / size, 68), 1.6);
            });
            if (size) {
              ctx.beginPath();
              ctx.moveTo(cx, cy - out - 11);
              ctx.lineTo(cx - 7, cy - out - 19);
              ctx.lineTo(cx + 7, cy - out - 19);
              ctx.fillStyle = INK.white;
              ctx.fill();
              dot(ctx, ...spot(remainders[lead.length + read] ?? 1), 6, INK.white, INK.background);
            } else text(ctx, 'the digits stop', cx, cy, { size: 16, halo: true });
          }}
        />
        <p className="font-mono text-sm [overflow-wrap:anywhere]"><span style={{ color: INK.prime }}>{size ? top : 1}/{n}</span> = 0.{lead.length > 0 && read === 0 && <span style={{ color: INK.dim }}>{lead.map((d) => DIGITS[d]).join('')}</span>}{size ? shown : lead.map((d) => DIGITS[d]).join('')}{size > 60 ? `… (${size} digits, then again)` : size ? ` ${shown}…` : ''}</p>
        <Readings>
          <Reading name="Digits before the repeat">{lead.length}</Reading>
          <Reading name="Digits in the block" colour={INK.prime}>{size}</Reading>
          <Reading name={prime ? 'Longest possible' : 'Shorter than'}>{prime ? n - 1 : n}</Reading>
          <Reading name="Blocks needed for every top" colour={full ? INK.good : INK.text}>{prime && size ? (n - 1) / size : '—'}</Reading>
        </Readings>
        <Caption>Share of primes so far for which {base} is a primitive root, so 1/p has the longest block</Caption>
        <PixelSvg height={170} label={`${count(share.hits)} of ${count(share.seen)} primes`}>
          {(w, h) => {
            const box = { left: 40, right: w - 12, top: 12, bottom: h - 34 };
            const x = linear(0, share.seen, box.left, box.right);
            const y = linear(0, 0.7, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 3000, 6000, 9000]} yTicks={[0, 0.2, 0.4, 0.6]} xLabel="primes tried" formatY={(v) => `${Math.round(v * 100)}%`} />
                <line x1={box.left} x2={box.right} y1={y(predicted)} y2={y(predicted)} stroke={INK.good} strokeDasharray="6 4" strokeWidth={2} />
                <polyline points={share.line.map(([s, v]) => `${x(s)},${Math.max(box.top, y(v))}`).join(' ')} fill="none" stroke={INK.prime} strokeWidth={2} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.prime, `counted: ${count(share.hits)} of ${count(share.seen)}`], [INK.good, `Hooley’s formula, dashed: ${(100 * predicted).toFixed(2)}%`]]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Divide 1 by" value={n} min={2} max={400} onValueChange={(v) => { setN(v); setTurn(0); }} />
          <LabeledSlider label="Base" value={base} min={2} max={16} tone="blue" onValueChange={(v) => { setBase(v); setTurn(0); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={jump} disabled={predicted === 0}>Next prime with a full block</ActionButton>
          <ActionButton onClick={() => setTurn((t) => Math.round(t) + 1)} disabled={size < 2}>Turn the ring one digit</ActionButton>
        </div>
        <DemoCallout tone={full ? 'emerald' : undefined}>
          {!size
            ? `Every prime in ${n} also divides ${base}, so the digits stop after ${lead.length}.`
            : full
              ? `The block has ${n - 1} digits, one for each possible remainder. So ${base} is a primitive root of ${n}, and 1/${n}, 2/${n}, 3/${n} and the rest are all the same ring read from different places.`
              : `Long division by ${n} can leave only ${n - 1} remainders that are not zero, so the digits must repeat. Here they do after ${size}${prime ? `, which divides ${n - 1}. It takes ${(n - 1) / size} different rings to hold every fraction with bottom ${n}` : ''}.`}
        </DemoCallout>
        <DemoNote>Drag the ring round to change the top of the fraction. {predicted === 0 ? `${base} is a perfect square, so its order is at most half of p − 1 and it is a primitive root of no odd prime.` : 'Each chord is one step of long division: multiply the remainder by the base, then divide again.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
