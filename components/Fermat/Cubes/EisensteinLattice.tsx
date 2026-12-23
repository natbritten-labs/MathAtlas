'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { UNITS, eis, factorEis, formatEis, fromPlane, isEisPrime, mul, norm, same, toPlane, type Eis } from '@/lib/fermat/eisenstein';
import { Board, Ink, Key, PixelSvg, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const R = 8;

const bracket = (u: Eis) => (u.a && u.b ? `(${formatEis(u)})` : formatEis(u));

/** The triangular lattice of a + bω. Pick a point and see it factored. */
export function EisensteinLattice() {
  const [pick, setPick] = useState<Eis>(eis(7, 0));
  const points = useMemo(() => {
    const out: { u: Eis; kind: 'zero' | 'unit' | 'prime' | 'other' }[] = [];
    for (let a = -12; a <= 12; a++)
      for (let b = -12; b <= 12; b++) {
        const u = eis(a, b);
        const n = norm(u);
        if (n > R * R) continue;
        out.push({ u, kind: n === 0 ? 'zero' : n === 1 ? 'unit' : isEisPrime(u) ? 'prime' : 'other' });
      }
    return out;
  }, []);
  const n = norm(pick);
  const f = n > 0 ? factorEis(pick) : null;
  const family = UNITS.map((e) => mul(pick, e));
  const isPrime = n > 1 && isEisPrime(pick);
  const whole = pick.b === 0 && Math.abs(pick.a) > 1;

  let callout: string;
  if (n === 0) callout = 'Zero has no factorisation. Pick another point.';
  else if (n === 1) callout = 'This is one of the six units, the numbers that divide 1. Multiplying by a unit turns the lattice by a multiple of 60° and changes nothing about factoring.';
  else if (n === 3) callout = 'This is 1 − ω, up to a unit. Its norm is 3, and its square is 3 up to a unit, so 3 is not prime here. The proof for cubes counts how often this one number divides each term.';
  else if (isPrime) callout = whole ? `${Math.abs(pick.a)} stays prime here. Ordinary primes that leave 2 when divided by 3 always do.` : `Prime: its norm ${n} is an ordinary prime, so it cannot be split further.`;
  else callout = `${formatEis(pick)} splits into ${f!.primes.reduce((s, p) => s + p.e, 0)} primes. ${whole && Math.abs(pick.a) % 3 === 1 ? 'Ordinary primes that leave 1 when divided by 3 fall apart in this lattice. ' : ''}Any other factorisation uses the same primes, turned by units. That uniqueness is what the proof for cubes needs.`;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(430, w * 0.96)} label="The Eisenstein integers near 0 as a triangular lattice, with primes marked.">
          {(w, h) => {
            const s = Math.min(w, h) / (2 * R + 1.4);
            const at = (u: Eis): [number, number] => {
              const [x, y] = toPlane(u);
              return [w / 2 + x * s, h / 2 - y * s];
            };
            return (
              <g
                onClick={(ev) => {
                  const box = (ev.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                  if (!box.width) return;
                  const u = fromPlane((ev.clientX - box.left - box.width / 2) / s, -(ev.clientY - box.top - box.height / 2) / s);
                  if (norm(u) <= R * R) setPick(u);
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect width={w} height={h} fill="transparent" />
                <circle cx={w / 2} cy={h / 2} r={s} fill="none" stroke={INK.faint} />
                {n > 1 && <path d={`${family.map((u, i) => `${i ? 'L' : 'M'}${at(u).join(',')}`).join('')}Z`} fill="none" stroke={INK.picked} strokeOpacity={0.45} />}
                {points.map(({ u, kind }) => {
                  const [x, y] = at(u);
                  return <circle key={`${u.a},${u.b}`} cx={x} cy={y} r={kind === 'other' ? Math.max(1.6, s * 0.12) : s * 0.27} fill={kind === 'prime' ? (norm(u) === 3 ? INK.quoted : INK.z) : kind === 'unit' ? INK.data : kind === 'zero' ? INK.text : INK.axis} />;
                })}
                <circle cx={at(pick)[0]} cy={at(pick)[1]} r={s * 0.45} fill="none" stroke={INK.picked} strokeWidth={2.5} />
              </g>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.z, 'prime'], [INK.quoted, '1 − ω and its turns'], [INK.data, 'the six units'], [INK.axis, 'composite'], [INK.picked, 'your number and its turns']]} />
        <p className="text-center font-serif text-lg">
          {formatEis(pick)}
          {f && f.primes.length > 0 && !isPrime && (
            <>
              {' = '}
              {!same(f.unit, eis(1)) && <Ink c={INK.data}>{bracket(f.unit)} · </Ink>}
              {f.primes.map((p, i) => (
                <React.Fragment key={i}>
                  {i > 0 && ' · '}
                  <Ink c={norm(p.p) === 3 ? INK.quoted : INK.z}>
                    {bracket(p.p)}
                    {p.e > 1 && superscript(p.e)}
                  </Ink>
                </React.Fragment>
              ))}
            </>
          )}
        </p>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="a" value={pick.a} min={-9} max={9} onValueChange={(a) => setPick((p) => eis(a, p.b))} />
          <LabeledSlider label="b, the coefficient of ω" value={pick.b} min={-9} max={9} onValueChange={(b) => setPick((p) => eis(p.a, b))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={n} label="norm a² − ab + b², the squared distance from 0" />
          <DemoStat value={n <= 1 ? '—' : isPrime ? 'prime' : 'composite'} label="in the Eisenstein integers" tone={isPrime ? 'emerald' : 'orange'} />
        </div>
        <DemoCallout tone={n === 3 ? 'violet' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>ω is a complex cube root of 1, a third of a turn from 1. Norms multiply when numbers do, which is how the demo finds factors. Tap a point or use the sliders.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
