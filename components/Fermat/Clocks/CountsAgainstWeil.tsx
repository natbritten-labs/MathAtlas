'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { countSolutions, weilThreshold } from '@/lib/fermat/congruence';
import { primesUpTo } from '@/lib/langlands/arith';
import { num } from '@/lib/fermat/text';
import { Axes, Board, Key, PixelSvg, linear, niceTicks, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Solutions counted for every prime up to a limit, with the band that Weil's theorem allows. */
export function CountsAgainstWeil() {
  const [n, setN] = useState(4);
  const [limit, setLimit] = useState(200);
  const rows = useMemo(() => primesUpTo(limit).map((p) => countSolutions(n, p)), [n, limit]);
  const barren = rows.filter((r) => r.nontrivial === 0).map((r) => r.p);
  const threshold = weilThreshold(n);
  const g = ((n - 1) * (n - 2)) / 2;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={300} label={`Points on the Fermat curve of degree ${n} for each prime up to ${limit}, with Weil’s band.`}>
          {(w, h) => {
            const box = { left: 42, right: w - 12, top: 14, bottom: h - 34 };
            const top = Math.max(...rows.map((r) => r.points)) * 1.08;
            const x = linear(0, limit, box.left, box.right);
            const y = linear(0, top, box.bottom, box.top);
            const band = [...Array(81)].map((_, i) => {
              const p = Math.max(1, (limit * i) / 80);
              return [p, p + 1 + 2 * g * Math.sqrt(p), Math.max(0, p + 1 - 2 * g * Math.sqrt(p))];
            });
            const clip = (v: number) => y(Math.min(top, v));
            const outline = [...band.map(([p, hi]) => [x(p), clip(hi)] as const), ...band.reverse().map(([p, , lo]) => [x(p), clip(lo)] as const)];
            return (
              <>
                <path d={`${pathThrough(outline)}Z`} fill={INK.data} opacity={0.14} />
                <Axes box={box} x={x} y={y} xTicks={niceTicks(0, limit, 4)} yTicks={niceTicks(0, top, 4)} xLabel="prime p" yLabel="points on the curve mod p" />
                <line x1={x(0)} y1={y(1)} x2={x(limit)} y2={y(limit + 1)} stroke={INK.data} strokeDasharray="4 4" />
                {rows.map((r) => (
                  <circle key={r.p} cx={x(r.p)} cy={y(r.points)} r={3.2} fill={r.nontrivial === 0 ? INK.fails : r.smooth ? INK.z : INK.axis} />
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.z, 'has solutions without a 0'], [INK.fails, 'has none'], [INK.axis, 'p divides n'], [INK.data, 'p + 1, and Weil’s band around it']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Exponent n" value={n} min={3} max={10} onValueChange={setN} />
          <LabeledSlider label="Primes up to" value={limit} min={50} max={500} step={50} onValueChange={setLimit} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={barren.length ? barren.join(', ') : 'none'} label="primes with no solution without a 0" tone="rose" className="[&>div:first-child]:whitespace-normal" />
          <DemoStat value={g} label="genus (n − 1)(n − 2)/2" />
          <DemoStat value={num(threshold)} label="from here on Weil’s bound guarantees solutions" tone="amber" />
        </div>
        <DemoCallout>
          {`A curve of genus ${g} has p + 1 points modulo p, give or take ${2 * g}√p. The give or take loses to p in the end, so from p = ${num(threshold)} on there must be a solution without a 0${threshold > limit ? ', although in practice they start much sooner' : ''}. ${
            barren.length > 1 ? `The red primes stop at ${barren[barren.length - 1]} here.` : ''
          } Only finitely many clocks ever say anything about exponent ${n}.`}
        </DemoCallout>
        <DemoNote>Points are counted up to scaling, by exact tally. Helmut Hasse proved the bound for genus 1 in the 1930s and André Weil for every genus in the 1940s. At most 3n of the points have a 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
