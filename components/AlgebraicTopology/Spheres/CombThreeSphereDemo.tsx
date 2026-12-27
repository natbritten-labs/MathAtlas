'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { flatten } from '@/lib/algebraic-topology/hopf';
import { fieldsOnSphere } from '@/lib/algebraic-topology/stems';
import { cross, dot, unit } from '@/lib/polytopes/vec';
import { Callout, INK, Key, label, LabeledSlider, Legend, LETTER, Panel, plural, Scene3, SMALL, Stage, useRunning, useSimLoop, type Shape3 } from '../shared/kit';
import { arrow3, tube } from '../shared/draw';

type Q = readonly number[];
const CIRCLES = ['#fb7185', '#f472b6', '#c084fc', '#818cf8', '#38bdf8', '#2dd4bf'];
const mul = (a: Q, b: Q): number[] => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const UNITS = [[0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
/** Places on two tori and one great circle round the axis through 1 and d, so that every circle keeps clear of the point 1. */
const seeds = (d: Q): number[][] => {
  const axis = d.slice(1);
  const skew = Math.abs(dot(axis, [0.42, -0.71, 0.56])) < 0.95 ? [0.42, -0.71, 0.56] : [0.9, 0.3, 0.3];
  const u = unit(cross(axis, skew));
  const v = cross(axis, u);
  return [[0.85, 7], [1.2, 5], [Math.PI / 2, 1]].flatMap(([a, n], ring) => Array.from({ length: n }, (_, i) => {
    const b = (2 * Math.PI * (i + ring * 0.4)) / n;
    return [Math.cos(a), ...u.map((x, k) => Math.sin(a) * (x * Math.cos(b) + v[k] * Math.sin(b)))];
  }));
};
/** The sphere seen from the point 1, which goes to infinity. */
const view = (q: Q) => flatten([q[1], q[2], q[3], q[0]], 6);
const flow = (q: Q, d: Q, t: number) => q.map((v, i) => v * Math.cos(t) + mul(q, d)[i] * Math.sin(t));
/** The sphere S³ is combed by multiplying with quaternions, in three independent directions at once. */
export function CombThreeSphereDemo() {
  const [mode, setMode] = useState<'one' | 'three'>('one');
  const [dir, setDir] = useState([0.62, 0.55, 0.56]);
  const [time, setTime] = useState(0);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(7);
  useSimLoop((dt) => setTime((t) => t + 0.5 * dt), running, box);
  const d = useMemo(() => [0, ...unit(dir)], [dir]);
  const places = useMemo(() => seeds(d), [d]);
  const lines = useMemo(() => places.map((q) => Array.from({ length: 90 }, (_, i) => view(flow(q, d, (2 * Math.PI * i) / 90)))), [d, places]);
  const shape: Shape3 = {
    rods: mode === 'one'
      ? [...lines.flatMap((l, i) => tube(l, CIRCLES[i % 6], 0.012, true)), ...places.flatMap((q) => { const p = flow(q, d, time); const at = view(p); const to = view(flow(p, d, 0.16)); return arrow3(at, at.map((v, k) => v + 1.6 * (to[k] - v)), INK.loop, 0.02); })]
      : places.flatMap((q) => { const p = flow(q, d, time); const at = view(p); return UNITS.flatMap((u, k) => { const to = view(flow(p, u, 0.16)); return arrow3(at, at.map((v, i) => v + 1.5 * (to[i] - v)), LETTER[k], 0.018); }); }),
    balls: places.map((q) => ({ at: view(flow(q, d, time)), colour: INK.law, r: 0.03 })),
  };
  const N = 23;
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 shape={shape} reach={2.4} label={mode === 'one' ? 'Circles that fill the three-dimensional sphere, with an arrow on each' : 'Three arrows at right angles at every point'} height={(w) => Math.min(440, Math.max(300, w * 0.56))} />
      </div>
      <Panel title="Independent directions a sphere can be combed in, by dimension. Purple: as many as it has dimensions">
        <Stage
          label={`The sphere of dimension ${n} can be combed in ${fieldsOnSphere(n)} independent directions. Arrow keys change the dimension.`}
          height={() => 150}
          draw={(ctx, w, h) => {
            const k = (w - 20) / N;
            for (let i = 1; i <= N; i++) {
              const v = fieldsOnSphere(i);
              const x = 10 + (i - 1) * k;
              if (i === n) {
                ctx.fillStyle = 'rgba(248, 250, 252, 0.13)';
                ctx.fillRect(x, 4, k, h - 8);
              }
              const unit2 = (h - 46) / 8;
              for (let j = 0; j < v; j++) {
                ctx.fillStyle = v === i ? INK.twist : INK.hollow;
                ctx.fillRect(x + 2, h - 26 - (j + 1) * unit2 + 1, k - 4, unit2 - 2);
              }
              ctx.fillStyle = INK.axis;
              ctx.fillRect(x + 2, h - 26, k - 4, 1.5);
              if (w > 520 || i % 2) label(ctx, String(i), x + k / 2, h - 12, i === n ? INK.law : INK.dim, 'center', SMALL);
            }
          }}
          pointer={{ start: (x, _, w) => { setN(Math.max(1, Math.min(N, 1 + Math.floor((x - 10) / ((w - 20) / N))))); return 0; }, move: (_, x, __, w) => setN(Math.max(1, Math.min(N, 1 + Math.floor((x - 10) / ((w - 20) / N))))) }}
          onKeyDown={(e) => {
            const s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!s) return;
            e.preventDefault();
            setN(Math.max(1, Math.min(N, n + s)));
          }}
        />
      </Panel>
      <DemoControls>
        <OptionGroup aria-label="Arrows" value={mode} onValueChange={setMode} options={[{ value: 'one', label: 'One direction, with its circles' }, { value: 'three', label: 'Three directions at once' }]} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
          {['i', 'j', 'k'].map((name, c) => <LabeledSlider key={name} label={`Share of ${name}`} value={dir[c]} min={-1} max={1} step={0.02} onValueChange={(v) => { const next = dir.map((x, i) => (i === c ? v : x)); if (Math.hypot(...next) > 0.1) setDir(next); }} displayValue={dir[c].toFixed(2)} />)}
        </div>
        <ActionButton onClick={() => setRunning(!running)}>{running ? 'Hold still' : 'Let it flow'}</ActionButton>
        <Legend>{mode === 'one' ? <Key colour={INK.loop}>the arrow at each point, never zero</Key> : ['multiply by i', 'multiply by j', 'multiply by k'].map((t, i) => <Key key={t} colour={LETTER[i]}>{t}</Key>)}</Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`S${String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('')}`} label="the sphere chosen in the second picture" />
          <DemoStat value={fieldsOnSphere(n)} label="independent directions at every point, and no more" tone="amber" />
        </div>
        <Callout>{n % 2 === 0 ? `Dimension ${n} is even, so the indices of the bald spots add up to 2, the Euler characteristic. There is always a bald spot, and not even one direction exists.` : fieldsOnSphere(n) === n ? `Dimension ${n}: the arrows give a full frame at every point. This happens for 1, 3 and 7 only, and it is why numbers that can be divided exist in dimensions 1, 2, 4 and 8 and no others.` : `Dimension ${n} allows ${plural(fieldsOnSphere(n), 'direction')}. That there are no more is a theorem of Frank Adams from 1962, and its proof uses K-theory, a cohomology theory made of vector bundles.`}</Callout>
        <DemoNote>The first picture shows S³ seen from one of its points, which lies at infinity. A point q moves towards q times a unit quaternion. That arrow has length 1 everywhere, whatever the shares of i, j and k. Lengths look different only because of the way the sphere is flattened.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
