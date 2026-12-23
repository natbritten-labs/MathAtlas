'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { searchPoints, toDecimal } from '@/lib/fermat/curves';
import { Board, Key, PixelSvg, pathThrough, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

/** xⁿ + yⁿ = 1 in the first quadrant, with every rational point up to a chosen denominator. */
export function FermatCurves() {
  const [n, setN] = useState(2);
  const [H, setH] = useState(50);
  const points = useMemo(() => searchPoints(n, 1, H), [n, H]);
  const inner = points.filter((p) => p.u !== BigInt(0) && p.v !== BigInt(0));
  const e = superscript(n);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(400, w * 0.95)} label={`The curve x to the ${n} plus y to the ${n} equals 1 between 0 and 1, with ${points.length} rational points marked.`}>
          {(w, h) => {
            const s = Math.min(w - 60, h - 56);
            const x0 = (w - s) / 2 + 8;
            const X = (v: number) => x0 + v * s;
            const Y = (v: number) => h - 34 - v * s;
            const curve = (k: number) => [...Array(121)].map((_, i) => {
              const t = (i / 120) * (Math.PI / 2);
              return [X(Math.cos(t) ** (2 / k)), Y(Math.sin(t) ** (2 / k))] as const;
            });
            return (
              <>
                {[0.25, 0.5, 0.75, 1].map((v) => (
                  <g key={v} stroke={INK.grid}>
                    <line x1={X(v)} x2={X(v)} y1={Y(0)} y2={Y(1)} />
                    <line x1={X(0)} x2={X(1)} y1={Y(v)} y2={Y(v)} />
                  </g>
                ))}
                <path d={`M${X(0)},${Y(1.06)}V${Y(0)}H${X(1.06)}`} stroke={INK.axis} fill="none" />
                {[2, 3, 4, 6, 10].filter((k) => k !== n).map((k) => <path key={k} d={pathThrough(curve(k))} stroke={INK.faint} fill="none" />)}
                <path d={pathThrough(curve(n))} stroke={INK.z} strokeWidth={2.5} fill="none" />
                {points.map((p, i) => {
                  const [a, b] = toDecimal(p);
                  const end = p.u === BigInt(0) || p.v === BigInt(0);
                  return <circle key={i} cx={X(a)} cy={Y(b)} r={end ? 6 : 3.6} fill={end ? INK.text : INK.data} />;
                })}
                <text x={X(1)} y={Y(0) + 18} textAnchor="middle" fontSize={12} fill={INK.dim}>1</text>
                <text x={X(0) - 12} y={Y(1) + 4} textAnchor="middle" fontSize={12} fill={INK.dim}>1</text>
                <text x={X(0) - 10} y={Y(0) + 16} textAnchor="middle" fontSize={12} fill={INK.dim}>0</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.z, `x${e} + y${e} = 1`], [INK.data, 'rational points inside'], [INK.text, 'the two ends, (1, 0) and (0, 1)']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Exponent n" value={n} min={2} max={16} onValueChange={setN} />
          <LabeledSlider label="Try denominators up to" value={H} min={10} max={150} step={10} onValueChange={setH} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={inner.length} label="rational points between the ends" tone="amber" alarming={inner.length === 0} />
          <DemoStat value={((n - 1) * (n - 2)) / 2} label="genus (n − 1)(n − 2)/2" />
        </div>
        <DemoCallout tone={n === 2 ? 'amber' : 'emerald'}>
          {n === 2
            ? `The circle collects ${inner.length} points with denominator up to ${H}, and the gaps between them fill as the denominators grow. Move n to 3.`
            : `Move one step from the circle and the points are gone. The curve with n = ${n} passes between all the fractions you tried. Fermat’s Last Theorem says that it misses every fraction there is, apart from its two ends.`}
        </DemoCallout>
        <DemoNote>Dividing xⁿ + yⁿ = zⁿ by zⁿ turns a solution in whole numbers into a point with rational coordinates. The search is exact, but it stops at denominator {H}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
