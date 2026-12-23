'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { gcdNumber } from '@/lib/abc/bigint';
import { factorEis, formatEis, norm, splitCubes, toPlane } from '@/lib/fermat/eisenstein';
import { num } from '@/lib/fermat/text';
import { Board, Ink, Key, PixelSvg, superscript } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

const NAMES = ['x + y', 'x + ωy', 'x + ω²y'];
const COLOURS = [INK.data, SERIES[6], SERIES[5]];

/** x³ + y³ split into three Eisenstein factors, with the power of λ = 1 − ω in each. */
export function ThreeFactors() {
  const [x, setX] = useState(5);
  const [y, setY] = useState(4);
  const c = splitCubes(x, y);
  const coprime = gcdNumber(x, y) === 1;
  const allCubes = c.cubes.every(Boolean);

  let callout: string;
  if (!coprime) callout = `${x} and ${y} share the factor ${gcdNumber(x, y)}, so all three factors do too. Divide it out first: a smallest solution would have no common factor.`;
  else if (c.shared)
    callout = `3 divides x + y = ${x + y}, and then λ divides every one of the three factors, here ${c.valuations.join(', ')} times. Apart from λ they share nothing. If the product were a cube, each factor would be λ to some power, times a unit, times a cube. This is the case the descent runs in.`;
  else callout = `3 does not divide x + y = ${x + y}, and the three factors have nothing in common. If their product were a cube, each would have to be a unit times a cube. ${allCubes ? 'Here all three are.' : `Here ${c.cubes.filter(Boolean).length === 0 ? 'none is' : `${c.cubes.filter(Boolean).length} of 3 is`}.`}`;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(320, w * 0.8)} label={`The factors x + y, x + ωy and x + ω²y for x = ${x}, y = ${y}, as points in the plane.`}>
          {(w, h) => {
            const pts = c.factors.map(toPlane);
            // Frame the circle of radius y around x together with 0.
            const [lo, hi] = [Math.min(-1, x - y - 1), x + y + 2];
            const s = Math.min((w - 30) / (hi - lo), (h - 30) / (2 * y + 2));
            const X = (v: number) => (w - (hi - lo) * s) / 2 + (v - lo) * s;
            const Y = (v: number) => h / 2 - v * s;
            return (
              <>
                <line x1={8} x2={w - 8} y1={Y(0)} y2={Y(0)} stroke={INK.axis} />
                <circle cx={X(x)} cy={Y(0)} r={y * s} fill="none" stroke={INK.faint} strokeDasharray="4 4" />
                <circle cx={X(0)} cy={Y(0)} r={3} fill={INK.text} />
                <text x={X(0)} y={Y(0) + 16} textAnchor="middle" fontSize={11} fill={INK.dim}>0</text>
                <circle cx={X(x)} cy={Y(0)} r={3} fill={INK.x} />
                <text x={X(x) + 8} y={Y(0) - 7} fontSize={11} fill={INK.x}>x = {x}</text>
                {pts.map(([px, py], i) => (
                  <g key={i}>
                    <line x1={X(x)} y1={Y(0)} x2={X(px)} y2={Y(py)} stroke={INK.y} strokeWidth={1.5} opacity={0.8} />
                    <circle cx={X(px)} cy={Y(py)} r={6} fill={COLOURS[i]} />
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[...NAMES.map((n, i) => [COLOURS[i], n] as const), [INK.y, `spokes of length y = ${y}`]]} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead style={{ color: INK.dim }}>
              <tr>
                <th className="py-1 pr-3 font-normal">factor</th>
                <th className="pr-3 font-normal">value</th>
                <th className="pr-3 font-normal">primes</th>
                <th className="font-normal">λ divides</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {c.factors.map((f, i) => (
                <tr key={i} className="border-t border-slate-800">
                  <td className="py-1.5 pr-3" style={{ color: COLOURS[i] }}>{NAMES[i]}</td>
                  <td className="pr-3">{formatEis(f)}</td>
                  <td className="pr-3">
                    {norm(f) <= 1
                      ? 'unit'
                      : factorEis(f).primes.map((p, k) => (
                          <span key={k}>
                            {k > 0 && ' · '}
                            <Ink c={norm(p.p) === 3 ? INK.quoted : INK.text}>{norm(p.p) === 3 ? 'λ' : p.p.b ? `(${formatEis(p.p)})` : p.p.a}{p.e > 1 && superscript(p.e)}</Ink>
                          </span>
                        ))}
                  </td>
                  <td style={{ color: INK.quoted }}>{c.valuations[i]}×</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-center font-serif text-base">
          <Ink c={INK.x}>{x}³</Ink> + <Ink c={INK.y}>{y}³</Ink> = {num(c.product)}, and {Math.round(Math.cbrt(c.product)) ** 3 === c.product ? 'it is a cube' : `${num(Math.floor(Math.cbrt(c.product)) ** 3)} < ${num(c.product)} < ${num((Math.floor(Math.cbrt(c.product)) + 1) ** 3)}`}
        </p>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="x" value={x} min={1} max={30} onValueChange={setX} />
          <LabeledSlider label="y" value={y} min={1} max={30} onValueChange={setY} />
        </div>
        <div className="flex flex-wrap gap-2">
          {[[5, 4], [9, 10], [17, 1], [18, 19]].map(([a, b]) => (
            <ActionButton
              key={`${a},${b}`}
              onClick={() => {
                setX(a);
                setY(b);
              }}
            >
              {a}, {b}
            </ActionButton>
          ))}
        </div>
        <DemoCallout tone={c.shared ? 'violet' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>λ is short for 1 − ω. The last line shows the two cubes the sum falls between.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
