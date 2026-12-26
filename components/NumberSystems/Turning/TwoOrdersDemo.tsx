'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { vecText } from '@/lib/number-systems/hypercomplex';
import { axisAngle, between, times, turn, type Quat, type Vec3 } from '@/lib/number-systems/quaternion';
import { Callout, clamp, INK, Key, LabeledSlider, Legend, Pair, Panel, SMALL, label, Stage, useSimLoop } from '../shared/kit';
import { craft, ghost, makeEye, paintFaces, pointer3 } from '../shared/space';

type AxisId = 'x' | 'y' | 'z' | 'd';
const AXES: Record<AxisId, { v: Vec3; name: string }> = { x: { v: [1, 0, 0], name: 'the wing axis x' }, y: { v: [0, 1, 0], name: 'the upright axis y' }, z: { v: [0, 0, 1], name: 'the nose axis z' }, d: { v: [1, 1, 1], name: 'the diagonal' } };
const OPTIONS = [{ value: 'x' as AxisId, label: 'x' }, { value: 'y' as AxisId, label: 'y (up)' }, { value: 'z' as AxisId, label: 'z' }, { value: 'd' as AxisId, label: 'diagonal' }];
const DEG = Math.PI / 180;
const REST: Quat = [1, 0, 0, 0];
export function TwoOrdersDemo() {
  const [a, setA] = useState<{ axis: AxisId; deg: number }>({ axis: 'x', deg: 90 });
  const [b, setB] = useState<{ axis: AxisId; deg: number }>({ axis: 'y', deg: 90 });
  const [t, setT] = useState(2);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const time = useRef(2);
  useSimLoop((dt) => {
    time.current = Math.min(2, time.current + 0.75 * dt);
    setT(time.current);
    if (time.current >= 2) setRunning(false);
  }, running, box);
  const p = turn(AXES[a.axis].v, a.deg * DEG);
  const q = turn(AXES[b.axis].v, b.deg * DEG);
  const [qp, pq] = [times(q, p), times(p, q)];
  const apart = between(qp, pq) / DEG;
  const at = (one: typeof a, two: typeof a): Quat => {
    const first = turn(AXES[one.axis].v, one.deg * DEG * clamp(t, 0, 1));
    return times(turn(AXES[two.axis].v, two.deg * DEG * clamp(t - 1, 0, 1)), first);
  };
  const scene = (one: typeof a, two: typeof a, colours: [string, string], name: string) => (
    <Stage
      height={(w) => Math.min(300, Math.max(240, w * 0.72))}
      label={name}
      draw={(ctx, w, h) => {
        const e = makeEye(w, h, 1.95);
        const now = t < 1 ? 0 : 1;
        const which = [one, two][now].axis;
        for (const [v, n] of [[[1.6, 0, 0], 'x'], [[0, 1.6, 0], 'y'], [[0, 0, 1.6], 'z']] as [Vec3, string][]) pointer3(ctx, e, [0, 0, 0], v, INK.faint, 1.2, n);
        const v = AXES[which].v;
        const l = Math.hypot(...v);
        if (t < 2) pointer3(ctx, e, v.map((c) => (-1.5 * c) / l) as unknown as Vec3, v.map((c) => (1.5 * c) / l) as unknown as Vec3, colours[now], 2.4);
        paintFaces(ctx, e, [...craft(REST, ghost('#94a3b8'), 1), ...craft(at(one, two))]);
        label(ctx, t < 1 ? 'first turn' : t < 2 ? 'second turn' : 'done', 8, 13, t < 2 ? colours[now] : INK.dim, 'left', SMALL);
      }}
    />
  );
  const edit = (set: typeof setA) => (patch: Partial<typeof a>) => { set((v) => ({ ...v, ...patch })); time.current = 2; setT(2); setRunning(false); };
  const [ea, eb] = [edit(setA), edit(setB)];
  const text = (v: Quat) => vecText(v, 3);
  const same = apart < 0.01;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="First p, then q: the number qp">{scene(a, b, [INK.one, INK.two], 'A craft after turn p and then turn q')}</Panel>
          <Panel title="First q, then p: the number pq">{scene(b, a, [INK.two, INK.one], 'A craft after turn q and then turn p')}</Panel>
        </Pair>
      </div>
      <Legend>
        <Key colour={INK.one}>turn p</Key>
        <Key colour={INK.two}>turn q</Key>
        <Key colour="#94a3b8">outline: at rest</Key>
      </Legend>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm font-medium">Turn p, about</p>
            <OptionGroup aria-label="Axis of p" value={a.axis} onValueChange={(axis) => ea({ axis })} options={OPTIONS} />
            <LabeledSlider label="p turns by" value={a.deg} min={-180} max={180} step={5} displayValue={`${a.deg}°`.replace('-', '−')} onValueChange={(deg) => ea({ deg })} />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Turn q, about</p>
            <OptionGroup aria-label="Axis of q" value={b.axis} onValueChange={(axis) => eb({ axis })} options={OPTIONS} />
            <LabeledSlider label="q turns by" value={b.deg} min={-180} max={180} step={5} displayValue={`${b.deg}°`.replace('-', '−')} onValueChange={(deg) => eb({ deg })} />
          </div>
        </div>
        <ActionButton primary onClick={() => { time.current = 0; setT(0); setRunning(true); }}>Do both turns, one after the other</ActionButton>
        <Callout>
          qp = {text(qp)} and pq = {text(pq)}.{' '}
          {same
            ? a.axis === b.axis ? 'Both turns are about the same axis, so the order does not matter. Such quaternions commute, like complex numbers.'
              : a.deg === 0 || b.deg === 0 ? 'One of the turns does nothing, so there is no order to speak of.'
                : 'These two happen to end the same way. Here pq = −qp: the numbers differ, but q and −q stand for the same turn.'
            : <>The two crafts end up {Math.round(apart * 10) / 10}° apart, a turn of its own. The order of the turns matters in space, so the order of the factors has to matter in any numbers that describe them.</>}
        </Callout>
        <DemoNote>The outcome of qp is one turn of {Math.round(axisAngle(qp).angle / DEG)}°. That any two turns make one single turn is a theorem of Euler’s; the product finds it. The axes stay fixed in space and do not turn with the craft.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
