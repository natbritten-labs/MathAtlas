'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { weakAcceleration } from '@/lib/relativity/gravity';
import { arrow, Callout, clamp, disc, drawClock, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlot, PlayButtons, polyline, sci, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const START = { x: -6, y: 1.9 };
const REACH = 13;
/** Things that move, by the logarithm of their speed over that of light. */
const THINGS = [[-7, 'cricket ball'], [-4, 'the Earth'], [-0.3, 'fast electron'], [0, 'light']] as const;
const share = (beta: number) => (beta * beta) / (1 + beta * beta);

/** A throw past a star whose mass is chosen so that the whole bend comes out the same at every speed. */
function throwPast(beta: number, aim: number, time: boolean, space: boolean): [number, number][] {
  const M = (0.6 * beta * beta) / (1 + beta * beta);
  let s = { x: START.x, y: START.y, u: Math.cos(aim), v: Math.sin(aim) };
  const pts: [number, number][] = [[s.x, s.y]];
  const ds = 0.02;
  // Path length is the parameter: dt = ds/β.
  const f = (x: number, y: number, u: number, v: number) => weakAcceleration(x, y, u * beta, v * beta, M, time ? 1 : 0, space ? 1 : 0).map((a) => a / (beta * beta));
  for (let i = 0; i < REACH / ds; i++) {
    const [ax, ay] = f(s.x, s.y, s.u, s.v);
    const u = s.u + (ds / 2) * ax;
    const v = s.v + (ds / 2) * ay;
    const x = s.x + (ds / 2) * s.u;
    const y = s.y + (ds / 2) * s.v;
    const [bx, by] = f(x, y, u, v);
    s = { x: s.x + ds * u, y: s.y + ds * v, u: s.u + ds * bx, v: s.v + ds * by };
    if (Math.hypot(s.x, s.y) < 0.75) break;
    pts.push([s.x, s.y]);
  }
  return pts;
}
const turned = (p: readonly [number, number][]) => {
  const n = p.length;
  const a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]);
  const b = Math.atan2(p[n - 1][1] - p[n - 2][1], p[n - 1][0] - p[n - 2][0]);
  return Math.abs(b - a) * (180 / Math.PI);
};

/** Throw things past a star and switch off the curvature of time, or of space. */
export function TimeCurvatureDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState(-7);
  const [aim, setAim] = useState(0);
  const [time, setTime] = useState(false);
  const [space, setSpace] = useState(true);
  const [t, setT] = useState(6);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => v + 3.2 * dt), running, box);
  const beta = 10 ** log;
  const mine = useMemo(() => throwPast(beta, aim, time, space), [beta, aim, time, space]);
  const real = useMemo(() => throwPast(beta, aim, true, true), [beta, aim]);
  const head = mine[Math.min(mine.length - 1, Math.floor(((t % (REACH + 2)) / REACH) * mine.length))];
  const bent = turned(mine);
  const full = turned(real);
  const crashed = real.length < REACH / 0.02;
  const part = share(beta);
  const thing = log > -0.02 ? 'Light' : `Something at ${log > -2 ? `${fmt(beta, 2)}c` : sci(beta * 299792458) + ' m/s'}`;
  const aimTo = (v: number) => setAim(clamp(v, -0.5, 0.4));

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A throw past a star, over a field of clocks and rulers"
          height={(w) => clamp(w * 0.55, 235, 430)}
          draw={(ctx, w, h) => {
            const u = Math.min(w / 13, h / 7.4);
            const X = (x: number) => w / 2 + x * u;
            const Y = (y: number) => h / 2 - y * u;
            const nx = Math.floor(w / 2 / u / 2);
            for (let i = -nx; i <= nx; i++)
              for (let j = -1; j <= 1; j++) {
                for (const kind of [0, 1]) {
                  const x = 2 * i + kind;
                  const y = 2.2 * j + (kind ? 1.1 : 0);
                  const r = Math.hypot(x, y);
                  if (r < 1 || Math.abs(X(x) - w / 2) > w / 2 - 6) continue;
                  const dip = 0.55 / r;
                  ctx.globalAlpha = kind ? (space ? 0.8 : 0.16) : time ? 0.8 : 0.16;
                  if (kind === 0) drawClock(ctx, X(x), Y(y), clamp(0.3 * u, 7, 13), 0.35 * t * (time ? 1 - dip : 1), INK.home);
                  else {
                    const l = 0.42 * u * (space ? 1 - dip : 1);
                    line(ctx, X(x) - l, Y(y), X(x) + l, Y(y), INK.exact, 2);
                    line(ctx, X(x), Y(y) - l, X(x), Y(y) + l, INK.exact, 2);
                  }
                }
              }
            ctx.globalAlpha = 1;
            disc(ctx, X(0), Y(0), 0.72 * u, INK.mass);
            polyline(ctx, real.map(([x, y]) => [X(x), Y(y)]), INK.event, 1.6, [3, 5]);
            polyline(ctx, mine.map(([x, y]) => [X(x), Y(y)]), INK.mover, 3);
            disc(ctx, X(head[0]), Y(head[1]), 6.5, log > -0.02 ? INK.light : INK.mover);
            arrow(ctx, X(START.x), Y(START.y), X(START.x) + 1.4 * u * Math.cos(aim), Y(START.y) - 1.4 * u * Math.sin(aim), INK.event, 2);
          }}
          overlay={(w, h) => {
            const u = Math.min(w / 13, h / 7.4);
            const X = w / 2 + START.x * u;
            const Y = h / 2 - START.y * u;
            return <Grip x={X + 1.7 * u * Math.cos(aim)} y={Y - 1.7 * u * Math.sin(aim)} colour={INK.event} name="Aim of the throw" value={`${fmt((aim * 180) / Math.PI, 0)} degrees`} onMove={(x, y) => aimTo(Math.atan2(Y - y, Math.max(1, x - X)))} onNudge={(d, e) => aimTo(aim + 0.02 * (d + e))} />;
          }}
        />
      </div>
      <Stage
        label="Share of the bending due to curved space, against speed"
        height={() => 190}
        draw={(ctx, w, h) => {
          const p = makePlot(w, h, [-8, 0], [0, 0.6], { left: 44, right: 16, top: 30, bottom: 40 });
          label(ctx, 'share of the bending that comes from curved space', 8, 13, INK.exact, 'left', SMALL);
          for (const v of [0, 0.25, 0.5]) {
            line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
            label(ctx, `${fmt(100 * v, 0)}%`, p.left - 6, p.y(v), INK.dim, 'right', SMALL);
          }
          const pts: [number, number][] = [];
          for (let x = -8; x <= 0.0001; x += 0.02) pts.push([p.x(x), p.y(share(10 ** x))]);
          polyline(ctx, pts, INK.exact, 2.5);
          for (const [x, name] of THINGS) {
            line(ctx, p.x(x), p.y(0), p.x(x), p.y(0) + 5, INK.axis);
            if (x !== -0.3) label(ctx, name, x === 0 ? p.left + p.width : p.x(x), p.y(0) + 14, INK.dim, x === 0 ? 'right' : 'center', SMALL);
          }
          label(ctx, 'speed: each step to the next line is ten times faster', p.left + p.width / 2, h - 8, INK.dim, 'center', SMALL);
          for (let k = -8; k <= 0; k++) line(ctx, p.x(k), p.top, p.x(k), p.y(0), INK.grid);
          disc(ctx, p.x(log), p.y(part), 6, INK.mover);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>path with the parts switched on</Key>
          <Key colour={INK.event} dashed>what really happens</Key>
          <Key colour={INK.mass} dot>star</Key>
          <Key colour={INK.home} dot>clocks</Key>
          <Key colour={INK.exact}>rulers</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={time} onPressedChange={setTime} aria-label="Curved time">Curved time: clocks run slow near the star</ToggleButton>
          <ToggleButton pressed={space} onPressedChange={setSpace} aria-label="Curved space">Curved space: rulers shrink near the star</ToggleButton>
        </div>
        <LabeledSlider label="Speed of the throw" value={log} min={-8} max={0} step={0.05} displayValue={withMath(log > -0.02 ? 'light' : log > -2 ? `${fmt(beta, 2)}c` : `${sci(beta * 299792458)} m/s`)} onValueChange={setLog} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={withMath(part < 1e-3 ? sci(part) : `${fmt(100 * part, 1)}%`)} label="share due to curved space" />
          <DemoStat value={`${fmt(bent, 1)}°`} label={crashed ? 'your path turns' : `your path turns, of ${fmt(full, 1)}°`} />
        </div>
        <Callout>
          {!time && !space ? (
            <>Both parts are off, so spacetime is flat and everything goes straight on. Switch on curved time.</>
          ) : time && space ? (
            part < 1e-3 ? (
              <>{thing} bends almost entirely because of curved time. Curved space contributes {sci(part)} of it. Now throw light.</>
            ) : (
              <>{thing} feels both: {fmt(100 * (1 - part), 0)}% of the bend is curved time and {fmt(100 * part, 0)}% is curved space.{part > 0.49 ? ' Half and half is the most space can ever contribute.' : ''}</>
            )
          ) : space ? (
            part < 1e-3 ? (
              <>This is the world of the rubber sheet: only space is curved. {thing} flies straight past the star. The sheet does not explain why anything falls. Switch on curved time.</>
            ) : (
              <>With curved space alone, {thing.toLowerCase()} gets {fmt(100 * part, 0)}% of its real bend. Only near the speed of light does curved space matter.</>
            )
          ) : part < 1e-3 ? (
            <>Curved time alone, and the path is right. Falling is what happens when clocks run slower lower down.</>
          ) : (
            <>Curved time alone gives {fmt(100 * (1 - part), 0)}% of the bend. {part > 0.49 ? 'This half is what Einstein first predicted for starlight, in 1911.' : 'The rest is curved space.'}</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The star’s mass is adjusted to the speed, so that the bend stays large enough to see, and the effect on the clocks and rulers is exaggerated. The shares are the true ones for weak gravity.</p>
      </DemoControls>
      <Keep name="aim" value={aim} min={-0.5} max={0.4} onRestore={setAim} />
    </DemoFrame>
  );
}
