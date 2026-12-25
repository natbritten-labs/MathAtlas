'use client';

import React, { useMemo, useState } from 'react';
import { curveAt, curveThrough, pointsFor, zeroSet } from '@/lib/schanuel/functions';
import { ActionButton, Board, Caption, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, pathThrough, Plot, signed, small, Stat, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const [LEFT, RIGHT, GAP] = [-3.4, 1.8, 0.12];
const spread = (d: number) => Array.from({ length: pointsFor(d) }, (_, i) => Number((-2.9 + (4.4 * i) / (pointsFor(d) - 1)).toFixed(2)));
/** Force an algebraic curve to agree with y = eˣ at as many points as it can bear. */
export function NailTheCurve() {
  const [degree, setDegree] = useState(2);
  const [xs, setXs] = useState(() => spread(2));
  const [chosen, setChosen] = useState(2);
  const curve = useMemo(() => curveThrough(degree, xs), [degree, xs]);
  const f = useMemo(() => (x: number, y: number) => curveAt(curve, x, y), [curve]);
  const [bx, by] = [[-4.2, 2.6], [-1.2, 6.6]] as const;
  const segments = useMemo(() => zeroSet(f, bx, by), [f]); // eslint-disable-line react-hooks/exhaustive-deps
  const move = (k: number, x: number) => {
    const lo = k ? xs[k - 1] + GAP : LEFT;
    const hi = k < xs.length - 1 ? xs[k + 1] - GAP : RIGHT;
    setXs(xs.map((v, i) => (i === k ? Number(Math.max(lo, Math.min(hi, x)).toFixed(2)) : v)));
  };
  const at = Math.min(chosen, xs.length - 1);
  const [lo, hi] = [xs[0] - 0.35, xs[xs.length - 1] + 0.35];
  const along = useMemo(() => Array.from({ length: 401 }, (_, k): [number, number] => {
    const x = lo + ((hi - lo) * k) / 400;
    return [x, f(x, Math.exp(x))];
  }), [f, lo, hi]);
  const inner = Math.max(...along.filter(([x]) => x >= xs[0] && x <= xs[xs.length - 1]).map(([, v]) => Math.abs(v)), 1e-300);
  const drag = (e: React.PointerEvent<SVGCircleElement>, k: number, toX: (px: number) => number) => {
    const svg = e.currentTarget.ownerSVGElement!;
    const box = svg.getBoundingClientRect();
    const scale = (svg.viewBox.baseVal?.width || box.width) / (box.width || 1);
    move(k, toX((e.clientX - box.left) * scale));
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>Drag the violet points along the graph.</Caption>
        <Plot height={330} label={`The graph of e to the x with an algebraic curve of degree ${degree} through ${xs.length} of its points`} x={bx} y={by} xLabel="x" yLabel="y">
          {(s) => (
            <g>
              <path d={segments.map(([a, b, c, d]) => `M${s.x(a).toFixed(1)} ${s.y(b).toFixed(1)}L${s.x(c).toFixed(1)} ${s.y(d).toFixed(1)}`).join('')} stroke={INK.path} strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.75} />
              <path d={pathThrough(Array.from({ length: 200 }, (_, k): [number, number] => {
                const x = bx[0] + ((Math.log(by[1]) - bx[0]) * k) / 199;
                return [s.x(x), s.y(Math.exp(x))];
              }))} stroke={INK.white} strokeWidth={1.8} fill="none" />
              {xs.map((x, k) => (
                <circle
                  key={k} cx={s.x(x)} cy={s.y(Math.exp(x))} r={k === at ? 10 : 8} fill={INK.input} stroke={k === at ? INK.white : INK.background} strokeWidth={2.5}
                  style={{ cursor: 'grab', touchAction: 'pinch-zoom' }}
                  onPointerDown={(e) => {
                    setChosen(k);
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                  }}
                  onPointerMove={(e) => e.isPrimary && e.buttons > 0 && drag(e, k, (px) => bx[0] + ((px - s.x(bx[0])) / (s.x(bx[1]) - s.x(bx[0]))) * (bx[1] - bx[0]))}
                />
              ))}
            </g>
          )}
        </Plot>
        <Key items={[[INK.white, 'y = e^x'], [INK.path, `curve of degree ${degree}`], [INK.input, 'forced meeting points']].map(([c, t]) => [c, withMath(t)] as [string, React.ReactNode])} />
        <Plot height={150} label="The value of the curve's polynomial along the graph, stretched. It crosses 0 only at the forced points." x={[lo, hi]} y={[-1.15, 1.15]} yTicks={[0]} xLabel="x" yLabel={`polynomial along the graph, stretched ${Math.round(1 / inner).toLocaleString('en-US')} times`}>
          {(s) => (
            <g>
              <line x1={s.box.left} x2={s.box.right} y1={s.y(0)} y2={s.y(0)} stroke={INK.slate} />
              <path d={pathThrough(along.map(([x, v]): [number, number] => [s.x(x), s.y(Math.max(-1.15, Math.min(1.15, v / inner)))]))} stroke={INK.other} strokeWidth={2.2} fill="none" />
              {xs.map((x, k) => <circle key={k} cx={s.x(x)} cy={s.y(0)} r={4} fill={INK.input} />)}
            </g>
          )}
        </Plot>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Degree of the curve" value={degree} onValueChange={(d) => (setDegree(d), setXs(spread(d)), setChosen(1))} options={[1, 2, 3].map((d) => ({ value: d, label: d === 1 ? 'line' : `degree ${d}` }))} />
        <LabeledSlider label={`Point ${at + 1} of ${xs.length}`} value={xs[at]} min={LEFT} max={RIGHT} step={0.02} displayValue={signed(xs[at], 2)} onValueChange={(v) => move(at, v)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setChosen((at + 1) % xs.length)}>Next point</ActionButton>
          <ActionButton onClick={() => setXs(spread(degree))}>Spread them out</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${xs.length}`} label="meetings, and never more" />
          <Stat value={withMath(small(inner))} label="largest value between the points" />
        </div>
        <DemoCallout>
          {degree === 1 ? (
            <>A line can meet the graph of e<sup>x</sup> twice, and then it is used up. It never meets it a third time.</>
          ) : degree === 2 ? (
            <>A curve of degree 2 has room for {xs.length} chosen points. Between them it stays close to the graph, but the second picture shows that it always comes off.</>
          ) : (
            <>With degree 3 the two curves look like one. Stretched, the difference is still there, and it is 0 at the {xs.length} chosen points and nowhere else.</>
          )}
        </DemoCallout>
        <DemoNote>A polynomial of degree d in x and e<sup>x</sup> has at most (d + 1)(d + 2)/2 − 1 real zeros, unless all its coefficients are 0. So no algebraic curve contains even a short piece of the graph.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
