'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { flyBall, type Ball } from '@/lib/relativity/cabin';
import { arrow, Callout, clamp, disc, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const H = 1.2;
const ring = Array.from({ length: 16 }, (_, i): Ball => ({ x: 0.2 * Math.cos((i * Math.PI) / 8), y: 0.55 + 0.2 * Math.sin((i * Math.PI) / 8), vx: 0, vy: 0 }));
const pair: Ball[] = [{ x: -0.4, y: 1.05, vx: 0, vy: 0 }, { x: 0.4, y: 1.05, vx: 0, vy: 0 }];

/** The same experiments in a rocket and on a planet. In a small box nothing tells them apart; in a large one, tides do. */
export function EinsteinsElevator() {
  const box = useRef<HTMLDivElement>(null);
  const [falling, setFalling] = useState<'standing' | 'falling'>('standing');
  const [what, setWhat] = useState<'throw' | 'pair' | 'ring'>('throw');
  const [aim, setAim] = useState({ vx: 0.55, vy: 0.95 });
  const [size, setSize] = useState(0.02);
  const [t, setT] = useState(0.9);
  const [running, setRunning] = useRunning();
  const loose = falling === 'falling';
  const end = loose ? 2.6 : 2.2;
  useSimLoop((dt) => setT((v) => (v > end ? 0 : v + 0.75 * dt)), running, box);
  const radius = 1 / size;
  const balls: Ball[] = what === 'throw' ? [{ x: -0.4, y: 0.25, ...(loose ? { vx: aim.vx * 0.6, vy: aim.vy * 0.5 } : aim) }] : what === 'pair' ? pair : ring;
  const rocket = balls.map((b) => flyBall(b, t, Infinity, loose, H));
  const planet = balls.map((b) => flyBall(b, t, radius, loose, H));
  const apart = Math.max(...balls.map((_, i) => Math.hypot(rocket[i].x - planet[i].x, rocket[i].y - planet[i].y)));
  const worst = Math.max(...balls.map((b) => { const [p, q] = [flyBall(b, 1.2, Infinity, loose, H), flyBall(b, 1.2, radius, loose, H)]; return Math.hypot(p.x - q.x, p.y - q.y); }));
  const geo = (w: number, h: number) => {
    const u = Math.min(w * 0.62, (h - 74) / H);
    return { u, X: (x: number) => w / 2 + x * u, Y: (y: number) => h - 52 - y * u };
  };
  const draw = (planetSide: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const { u, X, Y } = geo(w, h);
    if (planetSide) {
      // The planet to the same scale as the box.
      const R = radius * u;
      ctx.fillStyle = 'rgba(56,189,248,0.22)';
      ctx.beginPath();
      if (R < 4000) ctx.arc(X(0), Y(0) + R + (loose ? 14 : 4), R, 0, 2 * Math.PI);
      else ctx.rect(0, Y(0) + (loose ? 14 : 4), w, h);
      ctx.fill();
    } else for (let k = 0; k < 34; k++) disc(ctx, (k * 97.3) % w, ((k * 53.9 + (loose ? 0 : t * 60)) % h), k % 4 ? 0.8 : 1.4, 'rgba(226,232,240,0.5)');
    ctx.fillStyle = 'rgba(10,10,26,0.82)';
    ctx.fillRect(X(-0.5), Y(H), u, H * u);
    ctx.strokeStyle = INK.event;
    ctx.lineWidth = 3;
    ctx.strokeRect(X(-0.5), Y(H), u, H * u);
    if (!planetSide && !loose) for (const x of [-0.3, 0.3]) arrow(ctx, X(x), Y(0) + 4, X(x), Y(0) + 34, INK.mass, 7, 12);
    if (what === 'throw' && !planetSide) arrow(ctx, X(-0.4), Y(0.25), X(-0.4) + aim.vx * 0.32 * u, Y(0.25) - aim.vy * 0.32 * u, INK.event, 1.8);
    (planetSide ? planet : rocket).forEach((b, i) => {
      if (what !== 'ring') polyline(ctx, b.path.map(([x, y]) => [X(x), Y(y)]), 'rgba(251,146,60,0.45)', 1.6, [2, 4]);
      if (planetSide && apart > 0.012) disc(ctx, X(rocket[i].x), Y(rocket[i].y), 6, 'rgba(148,163,184,0.45)');
      disc(ctx, X(b.x), Y(b.y), what === 'ring' ? 5 : 8, INK.mass);
    });
    label(ctx, planetSide ? (loose ? 'cable cut: box and all in it are falling' : 'box resting on the ground') : loose ? 'engine off, far from everything' : 'engine on', w / 2, h - 10, INK.dim, 'center', SMALL);
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="In a rocket, far from any planet">
            <Stage label="A closed box in empty space" height={() => 380} draw={draw(false)} overlay={(w, h) => {
              if (what !== 'throw') return null;
              const { u, X, Y } = geo(w, h);
              const k = 0.32;
              const set = (vx: number, vy: number) => setAim({ vx: clamp(Math.round(vx * 100) / 100, 0, 1.4), vy: clamp(Math.round(vy * 100) / 100, 0, 1.5) });
              return <Grip x={X(-0.4) + aim.vx * k * u} y={Y(0.25) - aim.vy * k * u} colour={INK.event} name="Direction and strength of the throw" value={`${fmt(aim.vx, 2)} sideways, ${fmt(aim.vy, 2)} up`} onMove={(x, y) => set((x - X(-0.4)) / (k * u), (Y(0.25) - y) / (k * u))} onNudge={(a, b) => set(aim.vx + 0.05 * a, aim.vy + 0.05 * b)} />;
            }} />
          </Panel>
          <Panel title={`On a planet ${fmt(2 * radius, radius < 10 ? 1 : 0)} times as wide as the box`} tone={INK.home}>
            <Stage label="The same closed box at a planet" height={() => 380} draw={draw(true)} />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mass} dot>balls</Key>
          <Key colour={INK.old} dot>where they are in the rocket, if different</Key>
        </Legend>
        <OptionGroup aria-label="State of the box" value={falling} onValueChange={(v) => { setFalling(v); setT(0); }} options={[{ value: 'standing', label: 'Standing' }, { value: 'falling', label: 'Cut the cable, stop the engine' }]} />
        <OptionGroup aria-label="Experiment" value={what} onValueChange={(v) => { setWhat(v); setT(0); }} options={[{ value: 'throw', label: 'Throw a ball' }, { value: 'pair', label: 'Drop two, far apart' }, { value: 'ring', label: 'Let go of a ring of balls' }]} />
        <LabeledSlider label="Size of the box, as a share of the planet’s radius" value={size} min={0.002} max={0.5} step={0.002} displayValue={`${fmt(100 * size, 1)}%`} onValueChange={setSize} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setT(0)} resetLabel="Again" />
          <ActionButton onClick={() => { setSize(0.35); setWhat('ring'); setFalling('falling'); setT(0); setRunning(true); }}>A box that is far too big</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(100 * apart, 2)}%`} label="largest difference now, in box widths" alarming={apart > 0.03} />
          <DemoStat value={`${fmt(100 * worst, 2)}%`} label="difference at time 1.2" />
        </div>
        <Callout>
          {worst < 0.02 ? (
            loose ? (
              <>Balls left alone float in both boxes. Someone inside cannot tell whether they are drifting in empty space or a second from hitting the ground. Falling feels like nothing at all.</>
            ) : (
              <>Throw the ball any way you like: the two boxes agree to within {fmt(100 * worst, 1)}% of their width. No experiment in a small closed box tells gravity from a push. Now make the box larger.</>
            )
          ) : what === 'ring' ? (
            loose ? (
              <>In the rocket the ring just hangs there. Near the planet it stretches up and down and narrows sideways. Falling has removed the weight, but not this. It is the tide, and it is the part of gravity that is really there for everyone.</>
            ) : (
              <>The ring falls in both, but on the planet its lower side is pulled harder and its flanks lean inward. In a box this big, gravity gives itself away.</>
            )
          ) : (
            <>
              The box is now {fmt(100 * size, 0)}% of the planet’s radius, and the disguise fails: pull points to the planet’s centre, {what === 'pair' ? 'so balls dropped far apart come closer together' : 'and weakens with height'}. A rocket’s push is the same everywhere in this picture. What cannot be faked is how gravity changes from place to place.
            </>
          )}
        </Callout>
      </DemoControls>
      <Keep name="vx" value={aim.vx} min={0} max={1.5} onRestore={(vx) => setAim((o) => ({ ...o, vx }))} />
      <Keep name="vy" value={aim.vy} min={0} max={1.5} onRestore={(vy) => setAim((o) => ({ ...o, vy }))} />
    </DemoFrame>
  );
}
