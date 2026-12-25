'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { edgeSpeed, effectivePotential, orbitEnergy, orbitStep, perihelionAdvance, turningPoints, type OrbitState } from '@/lib/relativity/gravity';
import { arrow, Callout, clamp, disc, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const R0 = 16;
const VIEW = 21;
type Dot = [number, number];
interface Flight {
  now: OrbitState;
  trail: Dot[];
  fate: 'flying' | 'fell' | 'left';
}
const launch = (vx: number, vy: number): Flight => ({ now: { x: R0, y: 0, vx, vy }, trail: [[R0, 0]], fate: 'flying' });
function fly(f: Flight, time: number, gr: number): Flight {
  if (f.fate !== 'flying') return f;
  let s = f.now;
  let fate: Flight['fate'] = 'flying';
  const trail = [...f.trail];
  for (let t = 0; t < time; ) {
    const r = Math.hypot(s.x, s.y);
    const dt = clamp(0.012 * r ** 1.5, 0.01, 0.8);
    s = orbitStep(s, 1, dt, gr);
    t += dt;
    const last = trail[trail.length - 1];
    if (Math.hypot(s.x - last[0], s.y - last[1]) > 0.25) trail.push([s.x, s.y]);
    const now = Math.hypot(s.x, s.y);
    if (gr && now < 2) fate = 'fell';
    else if (now > 90) fate = 'left';
    else if (!gr && now < 0.3) fate = 'fell';
    if (fate !== 'flying') break;
  }
  return { now: s, trail: trail.slice(-1500), fate };
}
const START: [number, number] = [0, 0.245];

/** Throw a planet round a black hole, with Newton's answer beside Einstein's and the landscape the orbit rolls in. */
export function SchwarzschildOrbitSim() {
  const box = useRef<HTMLDivElement>(null);
  const [v, setV] = useState<[number, number]>(START);
  const [einstein, setEinstein] = useState(() => fly(launch(...START), 900, 1));
  const [newton, setNewton] = useState(() => fly(launch(...START), 900, 0));
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => {
    const time = Math.min(dt, 0.05) * 130;
    setEinstein((f) => fly(f, time, 1));
    setNewton((f) => fly(f, time, 0));
  }, running, box);
  const throwIt = (vx: number, vy: number) => {
    const next: [number, number] = [clamp(vx, -0.4, 0.4), clamp(vy, 0.02, 0.45)];
    setV(next);
    // With the animation paused, show the whole orbit at once.
    setEinstein(running ? launch(...next) : fly(launch(...next), 900, 1));
    setNewton(running ? launch(...next) : fly(launch(...next), 900, 0));
  };
  const L = R0 * v[1];
  const state0 = { x: R0, y: 0, vx: v[0], vy: v[1] };
  const E = orbitEnergy(state0, 1);
  const turns = turningPoints(E, L);
  const bound = turns && turns[0] < R0 + 1e-6 && turns[1] > R0 - 1e-6 ? turns : null;
  const advance = bound && bound[1] - bound[0] > 0.05 ? (perihelionAdvance(1, (bound[0] + bound[1]) / 2, (bound[1] - bound[0]) / (bound[1] + bound[0])) * 180) / Math.PI : null;
  const barrier = L > Math.sqrt(12);
  const top = barrier ? effectivePotential((L * L - L * Math.sqrt(L * L - 12)) / 2, 1, L) : null;
  const falls = !bound && (top === null || E > top) && !(v[0] > 0 && E >= 0);
  const r = Math.hypot(einstein.now.x, einstein.now.y);
  const scale = 26;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The orbit, from above">
            <Stage
              label="Orbit round a black hole"
              height={(w) => clamp(w * 0.9, 320, 400)}
              draw={(ctx, w, h) => {
                const u = Math.min(w, h) / 2 / VIEW;
                const at = ([x, y]: Dot): Dot => [w / 2 + x * u, h / 2 - y * u];
                for (const [rr, name] of [[6, '6'], [12, '12'], [18, '18']] as const) {
                  ctx.strokeStyle = INK.grid;
                  ctx.beginPath();
                  ctx.arc(w / 2, h / 2, rr * u, 0, 2 * Math.PI);
                  ctx.stroke();
                  label(ctx, name, w / 2, h / 2 + rr * u, INK.dim, 'center', SMALL);
                }
                polyline(ctx, newton.trail.slice(-330).map(at), INK.old, 1.2, [4, 4]);
                polyline(ctx, einstein.trail.map(at), INK.exact, 1.8);
                disc(ctx, w / 2, h / 2, 2 * u, '#000');
                ctx.strokeStyle = INK.mass;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, 2 * u, 0, 2 * Math.PI);
                ctx.stroke();
                if (newton.fate === 'flying') disc(ctx, ...at([newton.now.x, newton.now.y]), 4, INK.old);
                if (einstein.fate === 'flying') disc(ctx, ...at([einstein.now.x, einstein.now.y]), 6, INK.exact);
                arrow(ctx, ...at([R0, 0]), ...at([R0 + v[0] * scale, v[1] * scale]), INK.event, 2.2);
              }}
              overlay={(w, h) => {
                const u = Math.min(w, h) / 2 / VIEW;
                return <Grip x={w / 2 + (R0 + v[0] * scale) * u} y={h / 2 - v[1] * scale * u} colour={INK.event} name="Throw" value={`${fmt(v[1], 3)}c sideways, ${fmt(v[0], 3)}c outwards`} onMove={(x, y) => throwIt(((x - w / 2) / u - R0) / scale, (h / 2 - y) / u / scale)} onNudge={(d, e) => throwIt(v[0] + 0.002 * d, v[1] + 0.002 * e)} />;
              }}
            />
          </Panel>
          <Panel title="The landscape it rolls in" tone={INK.exact}>
            <Stage
              label="Effective potential against distance"
              height={(w) => clamp(w * 0.9, 300, 400)}
              draw={(ctx, w, h) => {
                const p = makePlot(w, h, [0, 26], [-0.075, 0.03], { left: 14, right: 12, top: 26, bottom: 38 });
                const curve = (gr: number) => {
                  const pts: Dot[] = [];
                  for (let x = 1.4; x <= 26; x += 0.08) pts.push([p.x(x), clamp(p.y(effectivePotential(x, 1, L, gr)), p.top - 40, p.top + p.height + 40)]);
                  return pts;
                };
                label(ctx, 'energy ↑', p.left, 13, INK.dim, 'left', SMALL);
                for (let x = 0; x <= 24; x += 6) {
                  line(ctx, p.x(x), p.top, p.x(x), p.top + p.height, INK.grid);
                  label(ctx, String(x), p.x(x), p.top + p.height + 11, INK.dim, 'center', SMALL);
                }
                label(ctx, 'distance, in units of the hole’s mass', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
                line(ctx, p.left, p.y(0), p.left + p.width, p.y(0), INK.axis);
                label(ctx, 'above this line: escapes', p.left + p.width, p.y(0) - 9, INK.dim, 'right', SMALL);
                ctx.save();
                ctx.beginPath();
                ctx.rect(p.left, p.top, p.width, p.height);
                ctx.clip();
                polyline(ctx, curve(0), INK.old, 1.5, [4, 4]);
                polyline(ctx, curve(1), INK.exact, 2.5);
                ctx.fillStyle = 'rgba(0,0,0,0.6)';
                ctx.fillRect(p.left, p.top, p.x(2) - p.left, p.height);
                line(ctx, p.x(2), p.top, p.x(2), p.top + p.height, INK.mass, 1.8);
                line(ctx, p.left, p.y(E), p.left + p.width, p.y(E), INK.event, 1.2, [2, 4]);
                ctx.restore();
                const y = clamp(p.y(E), p.top, p.top + p.height);
                if (einstein.fate === 'flying' && r < 26) disc(ctx, p.x(r), y, 6, INK.exact);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>Einstein</Key>
          <Key colour={INK.old} dashed>Newton, thrown the same way</Key>
          <Key colour={INK.mass}>edge of the black hole</Key>
          <Key colour={INK.event} dashed>energy of your throw</Key>
        </Legend>
        <LabeledSlider label="Sideways speed" value={v[1]} min={0.02} max={0.45} step={0.001} displayValue={`${fmt(v[1], 3)}c`} onValueChange={(q) => throwIt(v[0], q)} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => throwIt(0, START[1])}>Rosette</ActionButton>
          <ActionButton onClick={() => throwIt(0, edgeSpeed(R0) * 1.00005)}>Balance on the barrier</ActionButton>
          <ActionButton onClick={() => throwIt(0, 1 / Math.sqrt(R0 - 3))}>Circle</ActionButton>
          <ActionButton onClick={() => throwIt(0, 0.2)}>Too slow</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={bound ? `${fmt(bound[0], 1)} to ${fmt(bound[1], 1)}` : falls ? 'falls in' : 'escapes'} label="distance from the hole" alarming={falls} />
          <DemoStat value={advance !== null ? `${fmt(advance, 0)}°` : '—'} label="turn of the orbit each time round" />
        </div>
        <Callout>
          {falls ? (
            <>Gone. {barrier ? 'The throw had enough energy to go over the barrier' : 'With so little spin there is no barrier at all'}, and beyond it everything slides inwards. Newton’s wall gets ever steeper near the centre, so his planet always comes back out.</>
          ) : !bound ? (
            <>Thrown fast enough to leave for good. Its energy lies above the line.</>
          ) : advance === null ? (
            <>A circle: the ball sits at the bottom of the valley. It would be stable anywhere farther out than 6; nearer than that the valley disappears.</>
          ) : advance > 200 ? (
            <>The ball climbs almost to the top of the barrier and nearly stops there, so the planet whirls round close to the hole before it is let go again. The orbit turns by {fmt(advance, 0)}° each time.</>
          ) : (
            <>Newton’s ellipse closes. Einstein’s does not: each closest approach comes {fmt(advance, 0)}° farther round. For Mercury it is the same effect, millions of times gentler.</>
          )}
        </Callout>
      </DemoControls>
      <Keep name="outwards" value={v[0]} min={-0.4} max={0.4} onRestore={(x) => throwIt(x, v[1])} />
    </DemoFrame>
  );
}
