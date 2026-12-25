'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { primeFactorization } from '@/lib/number-theory/primes';
import { gcd } from '@/lib/number-theory/divisibility';
import { Board, Factors, Key, Reading, Readings, Stage, TextField, clamp, count, dot, plural, segment, text, useLoop, useStill } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

const PRESETS = ['36', '60', '360', '1001', '5040', '30030'];
const read = (s: string) => (/^\s*\d{1,7}\s*$/.test(s) && Number(s) >= 2 ? Number(s) : null);

/** The divisors of n as a crystal: one direction for each prime. */
export function FactorLatticeExplorer() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [typed, setTyped] = useState('360');
  const [n, setN] = useState(360);
  const [turn, setTurn] = useState(0.5);
  const [tilt, setTilt] = useState(0.42);
  const [spinning, setSpinning] = useState(true);
  const [a, setA] = useState<number | null>(24);
  const [b, setB] = useState<number | null>(90);
  const moved = useRef(0);
  const type = (s: string) => {
    setTyped(s);
    const v = read(s);
    if (v && primeFactorization(v).factors.reduce((t, f) => t * (f.exponent + 1), 1) <= 160) { setN(v); setA(null); setB(null); }
  };
  useLoop(box, spinning && !still, (dt) => setTurn((t) => t + dt * 0.25));

  const { factors, nodes } = useMemo(() => {
    const f = primeFactorization(n).factors;
    let list: { d: number; e: number[] }[] = [{ d: 1, e: [] }];
    f.forEach(({ prime, exponent }) => (list = list.flatMap(({ d, e }) => Array.from({ length: exponent + 1 }, (_, k) => ({ d: d * prime ** k, e: [...e, k] })))));
    return { factors: f, nodes: list };
  }, [n]);
  // Each prime gets its own direction in space; past three they fan out between the first ones.
  const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.62, 0.3, 0.62], [-0.55, 0.45, 0.55], [0.5, 0.35, -0.65], [-0.4, 0.6, -0.4]];
  const place = (e: number[]) => e.reduce((p, k, i) => p.map((v, j) => v + (k - factors[i].exponent / 2) * axes[i][j]), [0, 0, 0]);
  const order = [...factors].map((f, i) => [f.exponent, i]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
  // The longest direction goes upright, so that the crystal is no wider than it need be.
  const swap = (e: number[]) => { const p = place(e); return order[0] === 0 && factors.length > 1 ? [p[1], p[0], p[2]] : p; };
  const project = (e: number[]) => {
    const [x, y, z] = swap(e);
    const [u, v] = [x * Math.cos(turn) + z * Math.sin(turn), -x * Math.sin(turn) + z * Math.cos(turn)];
    return { x: u, y: y * Math.cos(tilt) - v * Math.sin(tilt), z: y * Math.sin(tilt) + v * Math.cos(tilt) };
  };
  const g = a && b ? gcd(a, b) : null;
  const l = a && b && g ? (a * b) / g : null;
  const big = read(typed);
  const error = big === n ? null : big ? 'that one has more than 160 divisors' : 'type a whole number from 2 to 9,999,999';
  const points = nodes.map((v) => ({ ...v, ...project(v.e) }));
  const at = new Map(points.map((p) => [p.d, p]));
  const reach = Math.max(0.8, ...nodes.map((v) => Math.hypot(...swap(v.e))));
  const layout = (w: number, h: number) => {
    const s = Math.min(w / 2 - 34, h / 2 - 30) / reach;
    return (p: { x: number; y: number }) => [w / 2 + p.x * s, h / 2 - p.y * s] as const;
  };

  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Stage
          height="clamp(320px, 56vw, 460px)"
          label={`The ${nodes.length} divisors of ${n} joined where one is a prime times the other.`}
          cursor="grab"
          deps={[n, turn, tilt, a, b]}
          onDrag={(p, first) => {
            if (first) { moved.current = 0; setSpinning(false); }
            moved.current += Math.abs(p.dx) + Math.abs(p.dy);
            if (first) {
              const to = layout(p.w, p.h);
              const hit = points.map((v) => ({ v, r: Math.hypot(to(v)[0] - p.x, to(v)[1] - p.y) })).sort((x, y) => x.r - y.r)[0];
              if (hit.r < 22) {
                if (a === null || (a !== null && b !== null)) { setA(hit.v.d); setB(null); } else setB(hit.v.d);
              }
            } else {
              setTurn((t) => t + p.dx * 0.008);
              setTilt((t) => clamp(t + p.dy * 0.006, -1.3, 1.3));
            }
          }}
          onNudge={(r, u) => { setSpinning(false); setTurn((t) => t + 0.12 * r); setTilt((t) => clamp(t + 0.1 * u, -1.3, 1.3)); }}
          draw={(ctx, w, h) => {
            const to = layout(w, h);
            for (const p of points) factors.forEach(({ prime, exponent }, i) => {
              if (p.e[i] === exponent) return;
              const q = at.get(p.d * prime)!;
              const inside = g !== null && ((p.d % g === 0 && l! % q.d === 0));
              segment(ctx, ...to(p), ...to(q), alpha(piece(i), inside ? 0.95 : 0.34 + 0.12 * clamp((p.z + reach) / (2 * reach), 0, 1)), inside ? 3 : 1.4);
            });
            [...points].sort((x, y) => x.z - y.z).forEach((p) => {
              const near = clamp((p.z + reach) / (2 * reach), 0, 1);
              const role = p.d === a || p.d === b ? INK.white : p.d === g ? INK.good : p.d === l ? INK.bad : null;
              const [x, y] = to(p);
              const r = (nodes.length > 60 ? 9 : 13) + 4 * near;
              dot(ctx, x, y, r, role ?? `hsl(42 ${40 + 40 * near}% ${22 + 14 * near}%)`, role ? INK.background : alpha(INK.prime, 0.5));
              const s = String(p.d);
              if (nodes.length <= 72 || role) text(ctx, s, x, y + 0.5, { size: clamp((r * 2.7) / s.length, 8, 13), colour: role ? INK.background : INK.text, mono: true });
            });
          }}
        />
        <Key items={[...factors.map((f, i) => [piece(i), `times ${f.prime}`] as const), [INK.good, 'greatest common divisor'], [INK.bad, 'least common multiple']]} />
        <Readings>
          <Reading name={count(n)}><Factors of={factors.map((f) => ({ p: f.prime, e: f.exponent }))} /></Reading>
          <Reading name="Divisors">{count(nodes.length)}</Reading>
          <Reading name={a && b ? `Largest in both ${a} and ${b}` : 'Largest in both'} colour={INK.good}>{g ?? 'touch two'}</Reading>
          <Reading name="Smallest both divide" colour={INK.bad}>{l ?? 'touch two'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-[12rem_1fr] sm:items-end">
          <TextField label="A whole number" value={typed} maxLength={9} onChange={type} error={error} />
          <OptionGroup aria-label="Numbers to try" value={typed} options={PRESETS.map((v) => ({ value: v, label: count(Number(v)) }))} onValueChange={type} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSpinning((s) => !s)} disabled={still}>{spinning && !still ? 'Hold still' : 'Turn it'}</ActionButton>
          <ActionButton onClick={() => { const i = Math.floor(nodes.length / 3); setA(nodes[i].d); setB(nodes[nodes.length - 1 - (i % nodes.length)].d); }}>Pick two divisors</ActionButton>
        </div>
        <DemoCallout>
          {factors.length === 1 && factors[0].exponent === 1
            ? `${count(n)} is prime: two divisors and one line between them.`
            : `The number of divisors is ${factors.map((f) => `(${f.exponent} + 1)`).join(' × ')} = ${nodes.length}: for each prime, choose how many copies to take.`}
          {a && b && g ? ` Between ${g} and ${count(l!)}, the bright part of the crystal holds every divisor of ${n} that lies between the two. And ${g} × ${count(l!)} = ${a} × ${b}.` : ''}
        </DemoCallout>
        <DemoNote>Going along a line multiplies by one prime. Numbers with more than three different primes need more than three directions, so their crystals are drawn as shadows. {plural(factors.length, 'direction')} here.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
