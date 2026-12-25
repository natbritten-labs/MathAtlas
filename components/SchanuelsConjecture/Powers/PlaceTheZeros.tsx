'use client';

import React, { useMemo, useState } from 'react';
import { throughZeros } from '@/lib/schanuel/powers';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Ink, Key, LabeledSlider, Plot, plural, signed, Stat } from '../shared/Kit';
import { INK } from '../shared/palette';

const BASES = [2, 3, 5, 7, 11, 13];
const START = [-3, -1.5, 0.5, 2, 3.5];

/** A combination of n exponentials takes n − 1 zeros wherever you want them, and no more. */
export function PlaceTheZeros() {
  const [n, setN] = useState(4);
  const [spots, setSpots] = useState(START);
  const zeros = spots.slice(0, n - 1);
  const rates = BASES.slice(0, n).map(Math.log);
  const sorted = [...zeros].sort((a, b) => a - b);
  const same = sorted.some((v, k) => k > 0 && v - sorted[k - 1] < 0.045);
  const key = `${n}:${zeros.join()}`;
  const { curve, crossings, c } = useMemo(() => {
    // Move twins apart by a hair: the limit is a zero that touches without crossing.
    const apart = [...zeros].sort((a, b) => a - b).map((v, k) => v + k * 1e-5);
    const co = throughZeros(rates, apart);
    const f = (x: number) => rates.reduce((s, w, k) => s + co[k] * Math.exp(w * x), 0);
    // The size of the terms at x, so that the curve can be drawn on one scale from −1 to 1.
    const size = (x: number) => rates.reduce((s, w, k) => s + Math.abs(co[k]) * Math.exp(w * x), 0);
    const pts: [number, number][] = [];
    let changes = 0;
    let last = 0;
    for (let i = 0; i <= 500; i++) {
      const x = -4 + (8 * i) / 500;
      const v = f(x) / size(x);
      pts.push([x, Math.sign(v) * Math.min(1, Math.abs(v) ** (1 / 3))]);
      const s = Math.sign(v);
      if (s && last && s !== last) changes++;
      if (s) last = s;
    }
    return { curve: pts, crossings: changes, c: co };
    // key holds everything these depend on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const top = Math.max(...c.map(Math.abs));
  const nearest = (x: number) => zeros.reduce((b, v, k) => (Math.abs(v - x) < Math.abs(zeros[b] - x) ? k : b), 0);
  return (
    <DemoFrame>
      <Board>
        <Plot
          height={300}
          label={`A combination of ${n} exponentials with zeros at ${sorted.map((v) => v.toFixed(2)).join(', ')}`}
          x={[-4, 4]}
          y={[-1, 1]}
          xLabel="x"
          yLabel="value, squeezed to fit"
          yTicks={[0]}
          onPoint={(x) => setSpots(spots.map((v, k) => (k === nearest(x) ? Math.round(x * 20) / 20 : v)))}
        >
          {(s) => (
            <g>
              <line x1={s.box.left} x2={s.box.right} y1={s.y(0)} y2={s.y(0)} stroke={INK.slate} strokeWidth={1.5} />
              <polyline points={curve.map(([a, b]) => `${s.x(a).toFixed(1)},${s.y(0.94 * b).toFixed(1)}`).join(' ')} fill="none" stroke={INK.path} strokeWidth={2.8} />
              {zeros.map((v, k) => <circle key={k} cx={s.x(v)} cy={s.y(0)} r={8} fill={INK.input} stroke={INK.white} strokeWidth={1.5} />)}
            </g>
          )}
        </Plot>
        <p className="text-sm">
          f(x) = {c.map((v, k) => {
            const size = Math.abs(v) / top;
            return <React.Fragment key={k}>{k ? (v < 0 ? ' − ' : ' + ') : v < 0 ? '−' : ''}<Ink c={INK.dim}>{size < 1e-3 ? 'a little' : size.toFixed(3)}</Ink>·{BASES[k]}<sup>x</sup></React.Fragment>;
          })}
        </p>
        <Key items={[[INK.input, 'zeros you place'], [INK.path, 'the combination']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Number of exponentials" value={n} min={2} max={6} onValueChange={setN} />
        <div className="grid gap-3 sm:grid-cols-2">
          {zeros.map((v, k) => <LabeledSlider key={k} label={`Zero number ${k + 1}`} value={v} displayValue={signed(v, 2)} min={-4} max={4} step={0.05} onValueChange={(x) => setSpots(spots.map((o, i) => (i === k ? x : o)))} />)}
        </div>
        <ActionButton onClick={() => { setN(4); setSpots(START); }}>Reset</ActionButton>
        <Stat value={`${n - 1}`} label={`the most zeros that ${n} exponentials can have`} />
        <DemoCallout>
          {same ? (
            <>Two of your zeros have met. The curve now touches the axis there, which counts twice. The total is still {n - 1}.</>
          ) : (
            <>You placed {plural(n - 1, 'zero')}, and the curve crosses the axis {crossings === 1 ? 'once' : `${crossings} times`}. There is never a spare crossing. If you could force such a sum to vanish at {n} places, all its coefficients would have to be 0.</>
          )}
        </DemoCallout>
        <DemoNote>Why there are no more: divide by the first exponential and take the derivative. That removes one term and, by Rolle’s theorem, at most one zero. Repeat until one term is left, which has no zeros at all.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
