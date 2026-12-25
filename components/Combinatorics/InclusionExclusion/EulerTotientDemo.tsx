'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { primeFactors, sieveSteps, sieveTerms } from '@/lib/combinatorics/sieve';
import { DemoCallout, INK, Stage, Words, tint } from '../shared/kit';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** The numbers 1 to n as spokes of a wheel. Each prime factor of n strikes its multiples; Euler's φ(n) counts the rest. */
export function EulerTotientDemo() {
  const [n, setN] = useState(60);
  const primes = useMemo(() => primeFactors(n), [n]);
  const [off, setOff] = useState<ReadonlySet<number>>(new Set([5]));
  const [picked, setPicked] = useState(25);
  const active = useMemo(() => primes.filter((p) => !off.has(p)), [primes, off]);
  const { left, struckBy } = useMemo(() => sieveSteps(n, active), [n, active]);
  const terms = useMemo(() => sieveTerms(n, active), [n, active]);
  const remaining = left[left.length - 1];
  const k = Math.min(picked, n);
  const g = gcd(k, n);
  const wheel = useRef({ x: 0, y: 0 });
  const choose = (v: number) => {
    setN(v);
    setOff(new Set());
    setPicked((p) => Math.min(p, v));
  };
  const point = (x: number, y: number) => {
    const a = Math.atan2(x - wheel.current.x, wheel.current.y - y) / (2 * Math.PI);
    setPicked((((Math.round(a * n) - 1 + n) % n) + n) % n + 1);
  };
  const toggle = (p: number) => {
    const next = new Set(off);
    if (!next.delete(p)) next.add(p);
    setOff(next);
  };
  return (
    <DemoFrame>
      <Stage<true>
        height={(w) => Math.min(w, 520)}
        label={`The numbers 1 to ${n} round a wheel, with ${remaining} left. ${k} is chosen. Arrow keys move round the wheel.`}
        onKeyDown={(e) => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          setPicked(((k - 1 + d + n) % n) + 1);
        }}
        drag={{ start: (x, y) => (point(x, y), true), move: point }}
      >
        {(w, h) => {
          const R = Math.min(w, h) / 2 - 24;
          const [cx, cy] = [w / 2, h / 2];
          wheel.current = { x: cx, y: cy };
          const at = (m: number, r: number): [number, number] => {
            const a = (2 * Math.PI * m) / n;
            return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
          };
          const inner = R * 0.36;
          const thick = Math.max(1, Math.min(9, ((2 * Math.PI * R) / n) * 0.5));
          const every = n <= 40 ? 1 : n <= 90 ? 5 : n <= 200 ? 10 : 30;
          return (
            <>
              {Array.from({ length: n }, (_, i) => {
                const m = i + 1;
                const by = struckBy[m];
                const alive = by < 0;
                // Struck spokes stop short, the earlier the prime the shorter.
                const r = alive ? R - 8 : inner + (R - inner) * (0.3 + 0.12 * by);
                const [a, b] = [at(m, inner), at(m, r)];
                return <line key={m} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={alive ? INK.exact : tint(primes.indexOf(active[by]))} strokeWidth={thick} opacity={alive ? 0.95 : 0.75} strokeLinecap="round" />;
              })}
              {(() => {
                const [a, b] = [at(k, inner - 4), at(k, R - 6)];
                return (
                  <>
                    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK.point} strokeWidth={Math.max(2.5, thick * 0.5)} />
                    <circle cx={b[0]} cy={b[1]} r={7} fill={INK.point} stroke={INK.background} strokeWidth={2} />
                  </>
                );
              })()}
              {Array.from({ length: Math.floor(n / every) }, (_, i) => (i + 1) * every).map((m) => {
                const [x, y] = at(m, R + 10);
                return <Words key={m} x={x} y={y} size={11} colour={m === k ? INK.point : INK.dim} bold={m === k}>{String(m)}</Words>;
              })}
              <Words x={cx} y={cy - 15} size={Math.min(26, inner * 0.36)} bold colour={INK.point}>{`${k}/${n}`}</Words>
              <Words x={cx} y={cy + 14} size={Math.min(17, inner * 0.24)} colour={INK.text}>{g === 1 ? 'in lowest terms' : `= ${k / g}/${n / g}`}</Words>
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <LabeledSlider label="Size of the wheel n" min={2} max={360} value={n} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-2">
          {[30, 97, 128, 210, 360].map((v) => <ActionButton key={v} onClick={() => choose(v)} disabled={v === n}>n = {v}</ActionButton>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Prime factors of {n}:</span>
          {primes.map((p, i) => (
            <button key={`${n},${p}`} type="button" aria-pressed={!off.has(p)} onClick={() => toggle(p)} className="min-h-9 rounded-md border px-3 text-sm font-medium" style={{ borderColor: tint(i), background: off.has(p) ? 'transparent' : tint(i), color: off.has(p) ? tint(i) : INK.background }}>
              {off.has(p) ? `strike multiples of ${p}` : `${p} struck`}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <DemoStat value={remaining} label={terms.map((t, i) => (i === 0 ? t : `${i % 2 ? '−' : '+'} ${t}`)).join(' ')} tone="teal" />
          <DemoStat value={active.length ? `${n} · ${active.map((p) => `${p - 1}/${p}`).join(' · ')}` : n} label="the same as a product" tone="cyan" />
        </div>
        <DemoCallout>
          {off.size
            ? `The multiples of ${[...off].join(', ').replace(/, (?=[^,]*$)/, ' and ')} are still standing, among them numbers that share a factor with ${n}. Strike them too.`
            : primes.length === 1 && primes[0] === n
              ? `${n} is prime, so only ${n} itself is struck and φ(${n}) = ${remaining}.`
              : `φ(${n}) = ${remaining}. ${g === 1 ? `${k} has no factor in common with ${n}, so ${k}/${n} cannot be reduced.` : `${k} shares the factor ${g} with ${n}, so ${k}/${n} is really a fraction with ${n / g} below the line.`} Reducing all ${n} fractions sorts them by what is left below the line, and φ counts each group.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
