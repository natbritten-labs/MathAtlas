'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fraction, plus, rationalColor, show, type Fraction } from '@/lib/coloring-plane/rational';
import { Board, PaintKey, Plane, plural } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const STEPS: [number, number, number][] = [[1, 0, 1], [3, 4, 5], [5, 12, 13], [8, 15, 17], [20, 21, 29]];
type P = [Fraction, Fraction];
const START: P = [fraction(0), fraction(0)];
const CAP = 14;
const go = (p: P, [a, b, c]: [number, number, number], sx: number, sy: number, swap: boolean): P => [plus(p[0], fraction(sx * (swap ? b : a), c)), plus(p[1], fraction(sy * (swap ? a : b), c))];

/** Unit steps between points with rational coordinates. The color flips every time. */
export function WalkOnFractions() {
  const [path, setPath] = useState<P[]>(() => {
    const p1 = go(START, STEPS[1], 1, 1, false);
    const p2 = go(p1, STEPS[2], 1, -1, false);
    return [START, p1, p2, go(p2, STEPS[1], -1, -1, true)];
  });
  const [step, setStep] = useState(1);
  const [swap, setSwap] = useState(false);
  const here = path[path.length - 1];
  const at = (p: P): [number, number] => [p[0].num / p[0].den, p[1].num / p[1].den];
  const xs = path.map((p) => at(p)[0]);
  const ys = path.map((p) => at(p)[1]);
  const span: [number, number] = [Math.max(2.6, Math.max(...xs) - Math.min(...xs) + 1), Math.max(2.2, Math.max(...ys) - Math.min(...ys) + 1)];
  const [a, b, c] = STEPS[step];
  const home = path.length > 1 && here[0].num === 0 && here[1].num === 0;
  const color = rationalColor(...here);
  return (
    <DemoFrame>
      <Board>
        <Plane height={320} span={span} center={[(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2]} label={`A walk of ${plural(path.length - 1, 'unit step')} between points with rational coordinates, ending at ${show(here[0])}, ${show(here[1])}`}>
          {(v) => (
            <g>
              {path.slice(1).map((p, i) => { const [q, r] = [at(path[i]), at(p)]; return <line key={i} x1={v.x(q[0])} y1={v.y(q[1])} x2={v.x(r[0])} y2={v.y(r[1])} stroke={INK.slate} strokeWidth={2} />; })}
              {path.map((p, i) => {
                const [x, y] = at(p);
                const col = rationalColor(...p);
                return (
                  <g key={i} transform={`translate(${v.x(x)} ${v.y(y)})`}>
                    <circle r={i === path.length - 1 ? 13 : 10} fill={PAINTS[col]} stroke={i === path.length - 1 ? INK.picked : INK.background} strokeWidth={2} />
                    <text textAnchor="middle" dy="0.36em" fontSize={12} fontWeight={700} fill={INK.background}>{col + 1}</text>
                  </g>
                );
              })}
            </g>
          )}
        </Plane>
        <PaintKey count={2} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Right triangle for the step" value={step} onValueChange={setStep} options={STEPS.map(([x, y, z], i) => ({ value: i, label: i ? `${x}, ${y}, ${z}` : 'Straight' }))} />
        <div className="flex flex-wrap gap-2">
          {([[1, 1, '↗'], [-1, 1, '↖'], [-1, -1, '↙'], [1, -1, '↘']] as const).map(([sx, sy, arrow]) => <ActionButton key={arrow} disabled={path.length > CAP} aria-label={`Step ${sx > 0 ? 'right' : 'left'} and ${sy > 0 ? 'up' : 'down'}`} onClick={() => setPath([...path, go(here, STEPS[step], sx, sy, swap)])}>{arrow}</ActionButton>)}
          <ToggleButton pressed={swap} onPressedChange={setSwap}>Steeper</ToggleButton>
          <ActionButton disabled={path.length < 2} onClick={() => setPath(path.slice(0, -1))}>Undo</ActionButton>
          <ActionButton onClick={() => setPath([START])}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${show(here[0])}, ${show(here[1])}`} label="where you are" />
          <DemoStat value={path.length - 1} label={`steps taken${path.length > CAP ? ' (the most this drawing holds)' : ''}`} />
        </div>
        <DemoCallout>
          {home
            ? <>Home again after {plural(path.length - 1, 'step')}. It is always an even number: no odd loop exists among these points, so two colors are enough.</>
            : <>Your next step is {a}/{c} one way and {b}/{c} the other. In every such step the bottom is odd, and one of the two tops is odd and the other even. So the parity of the two tops together flips at each step, and that is color {color + 1} for this point.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
