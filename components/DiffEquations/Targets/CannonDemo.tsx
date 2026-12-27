'use client';

import { useMemo, useRef, useState } from 'react';
import { aims, flight, newTarget } from '@/lib/diff-equations/target';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Key, LabeledSlider, layout, Legend, line, Panel, PlayButtons, Row, Stage, Stats, ToggleButton, useRunning, useSimLoop, type Axes } from '../shared/kit';

const AXES: Axes = { x: [-20, 80], y: [0, 50], xTicks: [0, 20, 40, 60, 80], yTicks: [0, 10, 20, 30, 40, 50], xName: 'metres', yName: 'height in metres', left: 30, bottom: 36 };
const DEG = Math.PI / 180;
/** A throw through the wind: the law is known, the start is not. */
export function CannonDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [angle, setAngle] = useState(38);
  const [speed, setSpeed] = useState(30);
  const [drag, setDrag] = useState(0.012);
  const [wind, setWind] = useState(-8);
  const [target, setTarget] = useState(34);
  const [press, setPress] = useState(0);
  const [show, setShow] = useState(false);
  const [t, setT] = useState(1.6);
  const [shots, setShots] = useState<number[]>([24, 62]);
  const [running, setRunning] = useRunning();
  const air = useMemo(() => ({ drag, wind }), [drag, wind]);
  const now = useMemo(() => flight(speed, angle * DEG, air), [speed, angle, air]);
  const old = useMemo(() => shots.slice(-5).map((a) => flight(speed, a * DEG, air)), [shots, speed, air]);
  const land = useMemo(() => Array.from({ length: 90 }, (_, i) => [1 + 2 * i, flight(speed, (1 + 2 * i) * DEG, air).land] as const), [speed, air]);
  const found = useMemo(() => aims(speed, air, target), [speed, air, target]);
  useSimLoop((dt) => setT((v) => (v > now.time + 0.8 ? 0 : v + dt)), running, box);
  const miss = now.land - target;
  const hit = Math.abs(miss) < 0.5;
  const share = clamp(t / now.time, 0, 1);
  // The points of the path are nearly even in time; good enough for the moving dot.
  const at = now.path[Math.min(now.path.length - 1, Math.round(share * (now.path.length - 1)))];
  const shoot = (a: number) => {
    setShots([...shots, angle].slice(-5));
    setAngle(Math.round(clamp(a, 1, 179) * 100) / 100);
    setT(0);
  };
  // The next guess of a computer: a straight line through the last two shots.
  const secant = () => {
    const a0 = shots.at(-1) ?? angle + 5;
    const [m0, m1] = [flight(speed, a0 * DEG, air).land - target, miss];
    const step = Math.abs(m1 - m0) < 1e-6 ? 3 : (-m1 * (angle - a0)) / (m1 - m0);
    shoot(angle + clamp(step, -15, 15));
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A field with a thrower, a target and the path of the ball"
          height={(w) => clamp(w * 0.52, 250, 420)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, AXES);
            for (const s of old) c.curve(s.path, 'rgba(192, 132, 252, 0.45)', 1.4);
            if (show) for (const a of found) c.curve(flight(speed, a, air).path, INK.good, 1.8, [6, 5]);
            c.curve(now.path, INK.path, 2.6);
            c.inside(() => {
              const [x, y] = [c.X(target), c.Y(0)];
              line(ctx, x, y, x, y - 30, INK.warn, 2.4);
              ctx.fillStyle = INK.warn;
              ctx.fillRect(x, y - 30, 16, 10);
              // Wind.
              for (let i = 0; i < 14; i++) {
                const px = c.left + (((i * 97 + t * wind * 9) % (c.right - c.left)) + (c.right - c.left)) % (c.right - c.left);
                line(ctx, px, c.top + 8 + ((i * 53) % (c.bottom - c.top - 50)), px + 2.4 * wind, c.top + 8 + ((i * 53) % (c.bottom - c.top - 50)), 'rgba(148, 163, 184, 0.45)', 1.2);
              }
            });
            c.dot(at[0], at[1], INK.exact, 5);
          }}
          overlay={(w, h) => {
            const l = layout(w, h, AXES);
            const r = 0.14 * (l.right - l.left);
            const aim = (x: number, y: number) => setAngle(Math.round(clamp((Math.atan2(l.Y(0) - y, x - l.X(0)) * 180) / Math.PI, 1, 179) * 10) / 10);
            return <Grip x={l.X(0) + r * Math.cos(angle * DEG)} y={l.Y(0) - r * Math.sin(angle * DEG)} colour={INK.start} name="Aim" value={`${fmt(angle, 1)} degrees`} onMove={aim} onNudge={(x, y) => setAngle(clamp(angle + 0.5 * (y || -x), 1, 179))} />;
          }}
        />
        <Panel title="Where every angle lands">
          <Stage
            label="Landing place against the angle of the throw"
            height={() => 200}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 180], y: [-90, 90], xTicks: [0, 45, 90, 135, 180], yTicks: [-60, 0, 60], xText: (v) => `${v}°`, xName: 'angle', yName: 'lands at, in metres', left: 34, bottom: 36 });
              c.level(target, INK.warn);
              c.curve(land, INK.wall, 2.2);
              c.dot(angle, now.land, INK.path, 5.5);
              if (show) for (const a of found) c.dot(a / DEG, target, INK.good, 5);
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>this throw</Key>
          <Key colour={INK.other}>earlier ones</Key>
          <Key colour={INK.warn}>target</Key>
          {show && <Key colour={INK.good} dashed>all throws that hit</Key>}
        </Legend>
        <LabeledSlider label="Angle" value={angle} min={1} max={179} step={0.1} displayValue={`${fmt(angle, 1)}°`} onValueChange={setAngle} />
        <LabeledSlider label="Speed" value={speed} min={15} max={45} step={0.5} displayValue={`${fmt(speed, 1)} m/s`} onValueChange={setSpeed} />
        <LabeledSlider label="Wind (minus blows towards the thrower)" value={wind} min={-20} max={20} step={0.5} displayValue={`${fmt(wind, 1)} m/s`} onValueChange={setWind} />
        <LabeledSlider label="Drag of the air" value={drag} min={0} max={0.05} step={0.001} displayValue={drag ? `${fmt(drag, 3)} per m` : 'none'} onValueChange={setDrag} />
        <LabeledSlider label="Target" value={target} min={-15} max={75} step={0.5} displayValue={`${fmt(target, 1)} m`} onValueChange={setTarget} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton primary onClick={secant} disabled={hit}>Correct the aim</ActionButton>
          <ActionButton onClick={() => { setTarget(Math.round(newTarget(press + 1) * 2) / 2); setPress(press + 1); }}>New target</ActionButton>
        </PlayButtons>
        <Row><ToggleButton pressed={show} onPressedChange={setShow}>Show all answers</ToggleButton></Row>
        <Stats>
          <DemoStat value={hit ? 'hit' : `${fmt(Math.abs(miss), 1)} m`} label={hit ? 'within half a metre' : miss < 0 ? 'too short' : 'too far'} />
          <DemoStat value={`${fmt(now.time, 1)} s`} label="in the air" />
          <DemoStat value={String(found.length)} label="angles that hit exactly" />
        </Stats>
        <Callout>
          {found.length === 0 && hit
            ? 'No angle reaches the target exactly, but this throw lands within half a metre of it. Move the target a little further away, and no throw will come near.'
            : found.length === 0
            ? 'No angle reaches this target. A problem with a condition at the far end can have no answer at all, although every throw taken by itself is perfectly determined.'
            : hit
              ? `A hit. ${found.length > 1 ? `There are ${found.length} angles that do it, a flat one and a steep one${found.length > 2 ? ', and more' : ''}. The law and the target together do not settle which.` : 'Here it is the only angle that does it.'}`
              : `The law tells you where each throw ends, not how to throw. So you try, look at the miss and correct. ${drag > 0 ? 'With drag and wind no simple formula for the angle exists, and a computer does the same as you.' : 'Without drag, the flight is a parabola.'}`}
        </Callout>
        <DemoNote>Drag grows with the square of the speed through the air. For a tennis ball it is roughly 0.02 per metre. The button draws a straight line through the last two misses to find the next angle.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
