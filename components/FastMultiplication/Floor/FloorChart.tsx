'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { blaser, claimedFloor, firstSize, landsberg, refereedFloor } from '@/lib/fast-multiplication/floors';
import { Axes, Board, Caption, Key, PixelSvg, compact, count, linear, pathThrough, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Below this size Bläser's bound is the stronger one. */
const LANDSBERG_FROM = firstSize((n) => landsberg(n) > blaser(n));
const CURVES = [
  { id: 'school', label: <span key="s">ordinary method, n<sup>3</sup></span>, colour: INK.add, f: (n: number) => n ** 3, dash: '5 3' },
  { id: 'strassen', label: <span key="t">Strassen, about n<sup>2.807</sup></span>, colour: INK.a, f: (n: number) => n ** Math.log2(7), dash: '5 3' },
  { id: 'floor', label: <span key="f">claimed floor, n<sup>9/4</sup>/2</span>, colour: INK.product, f: claimedFloor, dash: '' },
  { id: 'landsberg', label: <span key="l">refereed, creeping towards 3n<sup>2</sup> (Landsberg, 2014)</span>, colour: INK.c, f: (n: number) => (n >= LANDSBERG_FROM ? landsberg(n) : NaN), dash: '' },
  { id: 'blaser', label: <span key="b">refereed, 5n<sup>2</sup>/2 − 3n (Bläser, 1999)</span>, colour: INK.b, f: blaser, dash: '' },
] as const;
const KNOWN: readonly [number, number][] = [[2, 7], [3, 23], [4, 47], [5, 93]];
const OVER_BLASER = firstSize((n) => claimedFloor(n) > blaser(n));
const OVER_BOTH = firstSize((n) => claimedFloor(n) > refereedFloor(n));

/** Lower bounds on the multiplications needed, refereed and claimed, against what the best methods use. */
export function FloorChart() {
  const [power, setPower] = useState(30);
  const n = Math.round(10 ** (power / 10));
  return (
    <DemoFrame>
      <Board>
        <Caption>
          Multiplications needed for n × n matrices, on logarithmic scales. Methods above, lower bounds below; the truth lies between. Dots are the fewest products known for 2 × 2 to 5 × 5.
        </Caption>
        <PixelSvg height={280} label={`Lower and upper bounds on multiplications, at n = ${n}`}>
          {(w, h) => {
            const b = { left: 48, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(Math.log10(2), 6, b.left, b.right);
            const y = linear(0, 18, b.bottom, b.top);
            const ns = Array.from({ length: 121 }, (_, i) => 10 ** (Math.log10(2) + ((6 - Math.log10(2)) * i) / 120));
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[1, 2, 3, 4, 5, 6]} yTicks={[0, 6, 12, 18]} formatX={(v) => `10${superscript(v)}`} formatY={(v) => (v ? `10${superscript(v)}` : '1')} xLabel="n" yLabel="multiplications" />
                {CURVES.map((c) => (
                  <path key={c.id} d={pathThrough(ns.filter((m) => !Number.isNaN(c.f(m))).map((m) => [x(Math.log10(m)), y(Math.log10(Math.max(1, c.f(m))))] as const))} fill="none" stroke={c.colour} strokeWidth={c.id === 'floor' ? 2.5 : 1.8} strokeDasharray={c.dash || undefined} />
                ))}
                {KNOWN.map(([m, r]) => <circle key={m} cx={x(Math.log10(m))} cy={y(Math.log10(r))} r={4} fill={INK.text} />)}
                <line x1={x(Math.log10(n))} x2={x(Math.log10(n))} y1={b.top} y2={b.bottom} stroke={INK.faint} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[...CURVES.map((c) => [c.colour, c.label] as const), [INK.text, 'fewest known for small n']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="n" value={power} min={3} max={60} onValueChange={setPower} displayValue={n.toLocaleString('en-US')} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={compact(Math.ceil(claimedFloor(n)))} label="claimed floor" tone="violet" />
          <DemoStat value={compact(Math.max(2 * n * n - 1, Math.ceil(refereedFloor(n))))} label="refereed floor" />
          <DemoStat value={compact(n ** 3)} label="ordinary method" />
        </div>
        <DemoCallout>
          {n < OVER_BLASER
            ? `At n = ${n} the claimed floor, ${count(Math.ceil(claimedFloor(n)))}, is weaker than the best refereed one. Its power of n is bigger, though, so it passes Bläser’s bound at n = ${OVER_BLASER} and Landsberg’s at n = ${OVER_BOTH}.`
            : n < OVER_BOTH
              ? `The claimed floor has passed Bläser’s bound but not yet Landsberg’s, which it overtakes at n = ${OVER_BOTH}.`
              : <>Here the claimed floor is {(claimedFloor(n) / refereedFloor(n)).toFixed(1)} times the best refereed one, and that ratio keeps growing, roughly like n<sup>1/4</sup>.</>}
        </DemoCallout>
        <DemoNote>
          The bounds count different things. Bläser’s and Landsberg’s bound the rank, the fewest products in a scheme; Landsberg’s is over the complex numbers. The claim of 24 November 2026 counts multiplication and division gates in any formal
          arithmetic circuit, over every field. Each is far below what the best methods use, which grow like n<sup>9/4 + ε</sup> if the 2026 upper bound holds.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
