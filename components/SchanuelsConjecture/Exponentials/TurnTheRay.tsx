'use client';

import React, { useMemo, useState } from 'react';
import { closestRays, logPoints } from '@/lib/schanuel/exponentials';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, Plot, small, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

/** The points (log m, log n), and a ray through the origin that turns among them. */
export function TurnTheRay() {
  const [size, setSize] = useState(30);
  const [angle, setAngle] = useState(57.74);
  const [show, setShow] = useState(-1);
  const points = useMemo(() => logPoints(size), [size]);
  const close = useMemo(() => closestRays(points), [points]);
  const pick = show >= 0 ? close[show] : null;
  const theta = pick ? Math.atan(pick.p.slope) : (angle * Math.PI) / 180;
  const top = Math.log(size) * 1.06;
  // The points on the exact ray nearest to the turned one, if it is within a tenth of a degree.
  const nearest = useMemo(() => points.reduce((b, p) => (Math.abs(Math.atan(p.slope) - theta) < Math.abs(Math.atan(b.slope) - theta) ? p : b), points[0]), [points, theta]);
  const on = Math.abs(Math.atan(nearest.slope) - theta) < 0.0016 ? points.filter((p) => p.key === nearest.key) : [];
  const other = pick ? points.filter((p) => p.key === pick.q.key) : [];
  const tan = Math.tan(theta);
  const [x2, y2] = tan > 1 ? [top / tan, top] : [top, top * tan];
  const list = (ps: typeof on) => ps.slice(0, 4).map((p) => `(${p.m}, ${p.n})`).join(', ') + (ps.length > 4 ? ' and more' : '');
  const tied = on.length > 0 && on[0].key.includes('/');
  return (
    <DemoFrame>
      <Board>
        <Plot height={360} left={34} label={`The points (log m, log n) for m less than n up to ${size}, with a ray from the origin`} x={[0, top]} y={[0, top]} xLabel="log m" yLabel="log n">
          {(s) => (
            <g>
              {points.map((p) => <circle key={`${p.m},${p.n}`} cx={s.x(Math.log(p.m))} cy={s.y(Math.log(p.n))} r={size > 50 ? 1.6 : 2.4} fill={INK.slate} opacity={0.7} />)}
              <line x1={s.x(0)} y1={s.y(0)} x2={s.x(x2)} y2={s.y(y2)} stroke={INK.input} strokeWidth={2} />
              {on.map((p) => <circle key={`o${p.m},${p.n}`} cx={s.x(Math.log(p.m))} cy={s.y(Math.log(p.n))} r={6.5} fill={INK.good} stroke={INK.background} strokeWidth={1.5} />)}
              {other.map((p) => <circle key={`q${p.m},${p.n}`} cx={s.x(Math.log(p.m))} cy={s.y(Math.log(p.n))} r={6.5} fill={INK.bad} stroke={INK.background} strokeWidth={1.5} />)}
            </g>
          )}
        </Plot>
        <Key items={[[INK.good, 'exactly on one ray'], ...(pick ? [[INK.bad, 'on another ray, just beside it'] as [string, string]] : [])]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Angle of the ray" value={pick ? Number(((theta * 180) / Math.PI).toFixed(2)) : angle} min={45} max={82} step={0.01} onValueChange={(v) => (setAngle(v), setShow(-1))} displayValue={`${((theta * 180) / Math.PI).toFixed(2)}°`} />
        <LabeledSlider label="Numbers up to" value={size} min={8} max={100} step={1} onValueChange={(v) => (setSize(v), setShow(-1))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setShow((show + 1) % close.length)}>{pick ? 'Next near miss' : 'Show the nearest miss'}</ActionButton>
          {pick && <ActionButton onClick={() => (setAngle(Number(((theta * 180) / Math.PI).toFixed(2))), setShow(-1))}>Let go</ActionButton>}
        </div>
        {pick ? <Stat value={withMath(small((pick.angle * 180) / Math.PI))} label="degrees between the two rays" /> : <Stat value={on.length ? list(on) : 'none'} label="points on the ray, as (m, n)" />}
        <DemoCallout>
          {pick ? (
            <><Verdict good={false}>So close.</Verdict> ({pick.p.m}, {pick.p.n}) and ({pick.q.m}, {pick.q.n}) are on different rays: log {pick.p.m} · log {pick.q.n} and log {pick.q.m} · log {pick.p.n} differ by {withMath(small(Math.abs(Math.log(pick.p.m) * Math.log(pick.q.n) - Math.log(pick.q.m) * Math.log(pick.p.n))))}. No theorem before 2026 excluded such ties in general.</>
          ) : on.length > 1 ? (
            <><Verdict good>{on.length} points share this ray.</Verdict> {tied ? <>For each of them n is the same power of m.</> : <>They are all powers of one pair, like (2, 3), (4, 9) and (8, 27).</>}</>
          ) : on.length === 1 ? (
            <>One point is on the ray. Its square, ({on[0].m ** 2}, {on[0].n ** 2}), would also be there if the picture were larger.</>
          ) : (
            <>The ray passes between the points. Turn it slowly until it meets one.</>
          )}
        </DemoCallout>
        <DemoNote>For whole numbers the four exponentials conjecture says this: a ray can hold two of these points only for one of the two simple reasons. Either n is the same power of m for both, or both pairs are powers of one pair.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
