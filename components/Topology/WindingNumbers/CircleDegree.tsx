'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type CircleMapKind, type Complex, circleMapValue, liftLoop } from '@/lib/topology/circle-maps';
import { fmt, pathOf, planeView } from './svgPointer';

/**
 * The degree of a map from the circle to the circle, read from its lift: follow the angle of f
 * continuously round the circle, and the net change divided by 2π is a whole number.
 */

const SIZE = 300;
const KINDS: { value: CircleMapKind; label: string }[] = [
  { value: 'power', label: 'z ↦ zⁿ' },
  { value: 'conjugate', label: 'z ↦ z̄' },
  { value: 'blend', label: 'zᵃ + c·zᵇ' },
];

export function CircleDegree() {
  const [kind, setKind] = useState<CircleMapKind>('power');
  const [n, setN] = useState(2);
  const [a, setA] = useState(1);
  const [b, setB] = useState(3);
  const [cAbs, setCAbs] = useState(0.6);
  const [cArg, setCArg] = useState(40);
  const [t, setT] = useState(0.3);

  const f = useMemo(() => {
    const c: Complex = [cAbs * Math.cos((cArg * Math.PI) / 180), cAbs * Math.sin((cArg * Math.PI) / 180)];
    return (s: number) => circleMapValue(kind, 2 * Math.PI * s, { n, a, b, c });
  }, [kind, n, a, b, cAbs, cArg]);
  const lift = useMemo(() => liftLoop(f, 720), [f]);

  // The image loop. For maps onto the circle, repeated turns would lie on top of each other, so
  // they are drawn with the radius growing a little along the way.
  const raw = kind === 'blend';
  const maxR = raw ? Math.max(1e-9, ...lift.t.map((s) => Math.hypot(...f(s)))) : 1.3;
  const view = planeView(SIZE, -maxR * 1.1, maxR * 1.1, -maxR * 1.1, maxR * 1.1, 12);
  const imagePts = lift.t.map((s, k) => {
    if (raw) return f(s) as [number, number];
    const r = 0.75 + 0.45 * s;
    return [r * Math.cos(lift.angle[k]), r * Math.sin(lift.angle[k])] as [number, number];
  });
  const kNow = Math.round(t * (lift.t.length - 1));
  const here = imagePts[kNow];

  // Lift graph.
  const lo = Math.min(...lift.angle) / (2 * Math.PI);
  const hi = Math.max(...lift.angle) / (2 * Math.PI);
  const yMin = Math.floor(Math.min(lo, 0)) - 0.25;
  const yMax = Math.ceil(Math.max(hi, 0)) + 0.25;
  const W = 300;
  const H = 300;
  const gx = (s: number) => 36 + s * (W - 48);
  const gy = (v: number) => H - 24 - ((v - yMin) / (yMax - yMin)) * (H - 40);
  const liftPath = lift.angle.map((ang, k) => `${k ? 'L' : 'M'}${gx(lift.t[k]).toFixed(1)},${gy(ang / (2 * Math.PI)).toFixed(1)}`).join('');
  const ticks: number[] = [];
  for (let v = Math.ceil(yMin); v <= Math.floor(yMax); v++) ticks.push(v);

  const deg = lift.degree;
  let message: string;
  if (deg === null) message = 'Here zᵃ + c·zᵇ passes through 0 for some z on the circle, so it has no direction there and the map to the circle is not defined. The degree is about to jump.';
  else if (kind === 'power')
    message = `The angle of zⁿ is n times the angle of z, so the lift is a straight line rising ${n} whole turns: degree ${deg}.${n === 0 ? ' A constant map has degree 0.' : n < 0 ? ' Negative degree means the image runs round clockwise.' : ''}`;
  else if (kind === 'conjugate') message = 'Conjugation reflects the circle, so the image runs round once the other way. The lift falls by one whole turn: degree −1.';
  else
    message =
      a === b
        ? `With a = b the map is (1 + c)·zᵃ, which has degree ${deg} unless c = −1.`
        : `|c| is ${cAbs < 1 ? 'less' : 'more'} than 1, so on the circle the ${cAbs < 1 ? 'zᵃ' : 'c·zᵇ'} term is the bigger one and wins: degree ${deg}. Slide |c| across 1 and the degree can only change at the moment the image passes through 0.`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 md:grid-cols-2">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The image of the circle under the map, in amber, round the origin">
          <line x1={view.x(-maxR * 1.1)} y1={view.y(0)} x2={view.x(maxR * 1.1)} y2={view.y(0)} stroke={INK.grid} />
          <line x1={view.x(0)} y1={view.y(-maxR * 1.1)} x2={view.x(0)} y2={view.y(maxR * 1.1)} stroke={INK.grid} />
          {!raw && <circle cx={view.x(0)} cy={view.y(0)} r={view.scale} fill="none" stroke={INK.muted} strokeDasharray="3 4" />}
          <path d={pathOf(imagePts, view, false)} fill="none" stroke={INK.image} strokeWidth={2} />
          <line x1={view.x(0)} y1={view.y(0)} x2={view.x(here[0])} y2={view.y(here[1])} stroke={INK.highlight} strokeOpacity={0.5} />
          <circle cx={view.x(here[0])} cy={view.y(here[1])} r={6} fill={INK.highlight} />
          <circle cx={view.x(0)} cy={view.y(0)} r={4} fill={INK.closed} />
          <text x={8} y={18} fontSize={12} fill={INK.dim}>
            image of the circle
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The lift: the angle of the image in whole turns, plotted against the position on the circle">
          {ticks.map((v) => (
            <g key={v}>
              <line x1={gx(0)} x2={gx(1)} y1={gy(v)} y2={gy(v)} stroke={v === 0 ? INK.muted : INK.grid} />
              <text x={gx(0) - 6} y={gy(v) + 4} textAnchor="end" fontSize={11} fill={INK.dim}>
                {v}
              </text>
            </g>
          ))}
          <path d={liftPath} fill="none" stroke={INK.space} strokeWidth={2.2} />
          <line x1={gx(t)} x2={gx(t)} y1={gy(yMin)} y2={gy(yMax)} stroke={INK.highlight} strokeOpacity={0.4} />
          <circle cx={gx(t)} cy={gy(lift.angle[kNow] / (2 * Math.PI))} r={5} fill={INK.highlight} />
          <text x={gx(0.5)} y={H - 6} textAnchor="middle" fontSize={11} fill={INK.dim}>
            position t round the circle
          </text>
          <text x={8} y={18} fontSize={12} fill={INK.dim}>
            lift, in turns
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={deg ?? 'undefined'} label="degree" alarming={deg === null} />
          <DemoStat value={fmt(lift.turns, 4)} label="(lift(1) − lift(0)) ÷ 2π" />
          <DemoStat value={fmt(lift.angle[kNow] / (2 * Math.PI), 3)} label="lift at t, in turns" />
        </div>
        <DemoCallout tone={deg === null ? 'rose' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Map" options={KINDS} value={kind} onValueChange={setKind} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="t, the point on the circle" value={t} min={0} max={1} step={0.005} displayValue={t.toFixed(3)} onValueChange={setT} />
          {kind === 'power' && <LabeledSlider label="n" value={n} min={-4} max={5} onValueChange={setN} />}
          {kind === 'blend' && (
            <>
              <LabeledSlider label="a" value={a} min={-3} max={4} onValueChange={setA} />
              <LabeledSlider label="b" value={b} min={-3} max={4} onValueChange={setB} />
              <LabeledSlider label="|c|" value={cAbs} min={0} max={2} step={0.01} displayValue={cAbs.toFixed(2)} onValueChange={setCAbs} />
              <LabeledSlider label="angle of c" value={cArg} min={0} max={360} displayValue={`${cArg}°`} onValueChange={setCArg} />
            </>
          )}
        </div>
        <DemoNote>
          The lift adds up the angle turned between 720 points round the circle (more if any step turns more than a quarter turn). The red dot is the origin.
          {raw ? '' : ' Repeated turns are drawn spiralling outwards so they can be told apart.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
