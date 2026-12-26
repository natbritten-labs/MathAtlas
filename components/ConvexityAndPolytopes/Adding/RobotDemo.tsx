'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { hull2, regular, rotate, route, shift, stretch, sum, type P2 } from '@/lib/polytopes/flat';
import { Callout, clamp, disc, fmt, frame2, Grip, INK, Key, KeepPoint, LabeledSlider, Legend, Pair, Panel, PlayButtons, polygon, polyline, Stage, useSimLoop } from '../shared/kit';

const FORMS = {
  sofa: { name: 'Sofa', shape: [[-0.22, -0.07], [0.22, -0.07], [0.22, 0.07], [-0.22, 0.07]] as P2[] },
  wedge: { name: 'Wedge', shape: [[-0.16, -0.11], [0.17, -0.11], [-0.07, 0.17]] as P2[] },
  round: { name: 'Round', shape: regular(24, 0.12) },
};
type Form = keyof typeof FORMS;
const ROOM: [number, number, number, number] = [-1.4, 1.4, -1, 1];
const FURNITURE: P2[][] = [
  [[-0.72, -1], [-0.6, -1], [-0.6, 0.2], [-0.72, 0.2]],
  [[-0.12, 1], [-0.04, -0.12], [0.06, -0.12], [0.1, 1]],
  hull2([[0.02, -0.62], [0.36, -0.82], [0.46, -0.52], [0.2, -0.38]]),
  [[0.68, -0.1], [1.0, -0.18], [0.98, 0.2], [0.7, 0.24]],
];
const HOME: { from: P2; to: P2 } = { from: [-1.07, -0.7], to: [0.95, 0.72] };
const lengthOf = (p: readonly P2[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
function pointAlong(p: readonly P2[], at: number): P2 {
  let left = at;
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (left <= l && l > 0) return [p[i - 1][0] + (left / l) * (p[i][0] - p[i - 1][0]), p[i - 1][1] + (left / l) * (p[i][1] - p[i - 1][1])];
    left -= l;
  }
  return p[p.length - 1];
}
/** The whole room, as large as it fits. */
const frame = (w: number, h: number) => frame2(w, h, (Math.min(w, h) * Math.max(2.92 / w, 2.12 / h)) / 2);
/** Moving a robot among furniture is moving a point among furniture grown by the robot. */
export function RobotDemo() {
  const [form, setForm] = useState<Form>('sofa');
  const [turn, setTurn] = useState(0);
  const [size, setSize] = useState(1);
  const [from, setFrom] = useState<P2>(HOME.from);
  const [to, setTo] = useState<P2>(HOME.to);
  const [at, setAt] = useState(0.45);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const robot = useMemo(() => stretch(rotate(FORMS[form].shape, (turn * Math.PI) / 180), size), [form, turn, size]);
  const grown = useMemo(() => {
    const back = stretch(robot, -1);
    return FURNITURE.map((o) => sum(o, back));
  }, [robot]);
  const inner = useMemo((): [number, number, number, number] => {
    const [xs, ys] = [robot.map((p) => p[0]), robot.map((p) => p[1])];
    return [ROOM[0] - Math.min(...xs), ROOM[1] - Math.max(...xs), ROOM[2] - Math.min(...ys), ROOM[3] - Math.max(...ys)];
  }, [robot]);
  const fits = (p: P2) => route(p, p, grown, inner) !== null;
  const path = useMemo(() => route(from, to, grown, inner), [from, to, grown, inner]);
  const [okFrom, okTo] = [fits(from), fits(to)];
  const now = path ? pointAlong(path, at * lengthOf(path)) : from;
  useSimLoop((dt) => {
    const next = at + dt / 4.5;
    if (next >= 1) setRunning(false);
    setAt(Math.min(1, next));
  }, running && !!path, box);
  const hold = (p: P2): P2 => [clamp(p[0], -1.35, 1.35), clamp(p[1], -0.95, 0.95)];
  const picture = (space: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const f = frame(w, h);
    const wall: P2[] = [[ROOM[0], ROOM[2]], [ROOM[1], ROOM[2]], [ROOM[1], ROOM[3]], [ROOM[0], ROOM[3]]];
    polygon(ctx, f, wall, space ? INK.wrongSoft : null, INK.mute, 2);
    if (space && inner[0] < inner[1] && inner[2] < inner[3]) polygon(ctx, f, [[inner[0], inner[2]], [inner[1], inner[2]], [inner[1], inner[3]], [inner[0], inner[3]]], INK.background, INK.wrong, 1.4);
    if (space) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(f.X(ROOM[0]), f.Y(ROOM[3]), f.k * (ROOM[1] - ROOM[0]), f.k * (ROOM[3] - ROOM[2]));
      ctx.clip();
      grown.forEach((o) => polygon(ctx, f, o, '#3b2a22', INK.wrong, 1.4));
      ctx.restore();
    }
    FURNITURE.forEach((o) => polygon(ctx, f, o, '#475569', INK.mute, 1.2));
    if (path) {
      if (!space) for (let i = 0; i <= 14; i++) polygon(ctx, f, shift(robot, pointAlong(path, (i / 14) * lengthOf(path))), null, 'rgba(253, 224, 71, 0.22)', 1);
      polyline(ctx, path.map(([x, y]): [number, number] => [f.X(x), f.Y(y)]), INK.answer, 2.4);
    }
    if (!space) {
      polygon(ctx, f, shift(robot, to), null, okTo ? INK.partner : INK.wrong, 1.8, [4, 4]);
      polygon(ctx, f, shift(robot, now), path || okFrom ? 'rgba(251, 113, 133, 0.6)' : INK.wrongSoft, path || okFrom ? INK.shape : INK.wrong, 2.2);
    }
    disc(ctx, f.X(now[0]), f.Y(now[1]), 5, INK.law);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          {[false, true].map((space) => (
            <Panel key={String(space)} title={space ? 'The same room for a point: the furniture has grown' : 'A room, a robot and some furniture'} tone={space ? INK.wrong : INK.shape}>
              <Stage
                label={space ? 'The room as a point sees it' : 'A robot among furniture'}
                height={(w) => Math.min(400, Math.max(230, w * 0.72))}
                draw={picture(space)}
                overlay={(w, h) => {
                  const f = frame(w, h);
                  return ([[from, setFrom, INK.shape, 'Start', okFrom], [to, setTo, INK.partner, 'Goal', okTo]] as const).map(([p, set, colour, name, ok]) => {
                    const go = (q: P2) => {
                      setRunning(false);
                      setAt(0);
                      set(hold(q));
                    };
                    return <Grip key={name} x={f.X(p[0])} y={f.Y(p[1])} size={20} colour={ok ? colour : INK.wrong} name={`${name}, ${space ? 'as a point' : 'in the room'}`} value={`${fmt(p[0])}, ${fmt(p[1])}`} onMove={(x, y) => go(f.at(x, y))} onNudge={(dx, dy) => go([p[0] + 0.03 * dx, p[1] + 0.03 * dy])} />;
                  });
                }}
              />
            </Panel>
          ))}
        </Pair>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Robot" value={form} onValueChange={setForm} options={(Object.keys(FORMS) as Form[]).map((k) => ({ value: k, label: FORMS[k].name }))} />
        <LabeledSlider label="Turn the robot" value={turn} min={0} max={180} step={5} displayValue={`${turn}°`} onValueChange={setTurn} />
        <LabeledSlider label="Size of the robot" value={size} min={0.2} max={1.8} step={0.05} displayValue={`× ${fmt(size)}`} onValueChange={setSize} />
        <PlayButtons running={running && !!path} onToggle={() => { if (at >= 1) setAt(0); setRunning(!running); }}>
          <ActionButton onClick={() => { setRunning(false); setForm('sofa'); setTurn(0); setSize(1); setFrom(HOME.from); setTo(HOME.to); setAt(0.45); }}>Reset</ActionButton>
        </PlayButtons>
        <KeepPoint name="start" x={from[0]} y={from[1]} max={2} onRestore={(x, y) => setFrom(hold([x, y]))} />
        <KeepPoint name="goal" x={to[0]} y={to[1]} max={2} onRestore={(x, y) => setTo(hold([x, y]))} />
        <Legend>
          <Key colour={INK.answer}>shortest way for the white point</Key>
          <Key colour={INK.wrong}>places the white point may not go</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={path ? fmt(lengthOf(path)) : 'none'} label="length of the way" alarming={!path} />
          <DemoStat value={path ? path.length - 2 : '—'} label="corners it turns at" />
        </div>
        <Callout>
          {!okFrom || !okTo
            ? `The robot does not fit at the ${okFrom ? 'goal' : 'start'}: there the white point would be inside a grown piece of furniture. Drag it out, or make the robot smaller.`
            : path
              ? 'The robot touches the furniture just where the white point touches the grown furniture. Finding a way for a shape has become finding a way for a point.'
              : 'There is no way through without turning. In the second picture you can see why: the grown pieces have run together and cut the room in two.'}
        </Callout>
        <DemoNote>The robot slides and does not turn on the way. Choose its turn before it sets out: some gaps are open at one angle and shut at another.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
