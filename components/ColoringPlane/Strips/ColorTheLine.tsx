'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Board, PixelSvg } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Two colors in turn along a line, in pieces of one length. When does a unit step always change color? */
export function ColorTheLine() {
  const [percent, setPercent] = useState(80);
  const [ends, setEnds] = useState<'left' | 'both'>('left');
  const L = percent / 100;
  const steps = 1 / L;
  const whole = Math.floor(steps + 1e-9);
  const part = Math.max(0, steps - whole);
  // Moving one unit crosses `whole` borders, or one more for a share `part` of the points.
  const share = whole % 2 === 0 ? 1 - part : part;
  const exact = part < 1e-9;
  const works = exact && whole % 2 === 1;
  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={150} label={`A line in two colors, in pieces ${L.toFixed(2)} long, above the same line moved by one unit`}>
          {(w) => {
            const unit = Math.min(150, w / 3.4);
            const n = Math.ceil(w / (unit * L)) + 2;
            const row = (y: number, shift: number) => Array.from({ length: n + Math.ceil(steps) + 1 }, (_, i) => {
              const a = (i * L - shift) * unit;
              const from = Math.max(0, a);
              const to = Math.min(w, a + L * unit);
              return to > from ? <rect key={`${y}-${i}`} x={from} y={y} width={to - from} height={30} fill={PAINTS[mod(i, 2)]} stroke={INK.background} /> : null;
            });
            const bad: React.ReactNode[] = [];
            const N = Math.round(w / 2);
            for (let i = 0; i < N; i++) {
              const x = ((i + 0.5) * 2) / unit;
              if (mod(Math.floor(x / L + 1e-9), 2) === mod(Math.floor((x + 1) / L + 1e-9), 2)) bad.push(<rect key={i} x={i * 2} y={118} width={2} height={12} fill={INK.bad} />);
            }
            return (
              <g fontSize={12} fill={INK.text}>
                <text x={0} y={12}>the point x</text>
                {row(18, 0)}
                <text x={0} y={68}>the point x + 1</text>
                {row(74, 1)}
                {bad}
                {!bad.length && <text x={0} y={130} fill={INK.good}>never the same color</text>}
                {bad.length > 0 && <text x={0} y={146} fill={INK.bad}>the same color here</text>}
              </g>
            );
          }}
        </PixelSvg>
      </Board>
      <DemoControls>
        <LabeledSlider label="Length of each piece" value={percent} min={20} max={160} displayValue={L.toFixed(2)} onValueChange={setPercent} />
        <OptionGroup aria-label="Who owns the ends" value={ends} onValueChange={setEnds} options={[{ value: 'left', label: 'Each piece keeps its left end' }, { value: 'both', label: 'Each piece keeps both ends' }]} />
        <DemoStat value={works ? 'none' : `${(100 * share).toFixed(1)}%`} label="of points match the point one unit further on" alarming={!works} />
        <DemoCallout tone={works && ends === 'left' ? undefined : 'rose'}>
          {works
            ? ends === 'left'
              ? <>It works: a step of one unit crosses {whole === 1 ? 'exactly one border' : `exactly ${whole} borders`}, an odd number, so it always changes color. A line needs two colors and no more.</>
              : <>The lengths are right but the ends are not. If a piece keeps both ends, a border point has two colors at once, and a painting gives each point just one. Let each piece keep its left end only.</>
            : exact
              ? <>A unit step crosses exactly {whole} borders, an even number, so it always comes back to the same color. The worst case.</>
              : <>A unit step crosses sometimes {whole} and sometimes {whole + 1} borders, so some points match. Try length 1.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
