'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { relation, timeFor, type Event3 } from '@/lib/relativity/diagrams';
import { arrow, BOLD, Callout, clamp, disc, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, line, Panel, polyline, SMALL, Stage } from '../shared/kit';

const FUTURE = INK.exact;
const PAST = INK.mass;
const NONE = INK.old;
const FLIP = INK.data;
/** Scattered events: a fixed list for each seed, so that a shared link shows the same ones. */
function scatter(seed: number, n = 44): Event3[] {
  let s = (seed * 2654435761) >>> 0;
  const r = () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
  return Array.from({ length: n }, () => ({ x: 3.6 * (r() - 0.5), y: 3.6 * (r() - 0.5), t: 3.4 * (r() - 0.5) }));
}

/** The light cone in two dimensions of space, and the plane of now that tilts with your velocity. */
export function LightConeExplorer() {
  const [v, setV] = useState({ x: 0.45, y: 0.2 });
  const [turn, setTurn] = useState(0.5);
  const [tilt, setTilt] = useState(0.32);
  const [seed, setSeed] = useState(3);
  const events = useMemo(() => scatter(seed), [seed]);
  const speedNow = Math.hypot(v.x, v.y);
  const sorted = events.map((e) => {
    const kind = relation(e);
    const mine = timeFor(e, v.x, v.y);
    return { e, kind, flipped: kind === 'elsewhere' && mine * e.t < 0, later: mine > 0 };
  });
  const count = (k: string) => sorted.filter((s) => s.kind === k).length;
  const flips = sorted.filter((s) => s.flipped).length;
  const set = (x: number, y: number) => {
    const r = Math.hypot(x, y);
    const k = r > 0.92 ? 0.92 / r : 1;
    setV({ x: Math.round(x * k * 1000) / 1000, y: Math.round(y * k * 1000) / 1000 });
  };
  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-[3fr_2fr]">
        <Panel title="Space is flat here, time goes up. Drag to walk round it.">
          <Stage
            label="A light cone in space and time with scattered events and a tilted plane of now"
            height={(w) => (w < 560 ? 350 : 420)}
            draw={(ctx, w, h) => {
              const u = Math.min(w / 5.4, h / 5);
              const c = Math.cos(turn);
              const s = Math.sin(turn);
              const P = (x: number, y: number, t: number): [number, number] => [w / 2 + u * (x * c - y * s), h / 2 - u * (t * Math.cos(tilt) + (x * s + y * c) * Math.sin(tilt))];
              const depth = (e: Event3) => e.x * s + e.y * c;
              const ring = (r: number, t: number) => Array.from({ length: 49 }, (_, i) => P(r * Math.cos((i * Math.PI) / 24), r * Math.sin((i * Math.PI) / 24), t));
              const cone = (sign: 1 | -1) => {
                const T = 1.75 * sign;
                const rim = ring(1.75, T);
                const o = P(0, 0, 0);
                ctx.fillStyle = 'rgba(253,224,71,0.07)';
                for (let i = 0; i < 48; i++) {
                  ctx.beginPath();
                  ctx.moveTo(...o);
                  ctx.lineTo(...rim[i]);
                  ctx.lineTo(...rim[i + 1]);
                  ctx.fill();
                }
                for (const k of [0.25, 0.5, 0.75, 1]) polyline(ctx, ring(1.75 * k, T * k), 'rgba(253,224,71,0.4)', k === 1 ? 1.6 : 0.8);
                for (let i = 0; i < 48; i += 4) line(ctx, ...o, ...rim[i], 'rgba(253,224,71,0.25)', 0.8);
              };
              const dot = ({ e, kind, flipped }: (typeof sorted)[number]) => {
                const [x, y] = P(e.x, e.y, e.t);
                const r = 3.6 - 0.5 * depth(e);
                disc(ctx, x, y, r + 1.5, INK.background);
                disc(ctx, x, y, r, kind === 'future' ? FUTURE : kind === 'past' ? PAST : flipped ? FLIP : NONE);
              };
              const below = (q: (typeof sorted)[number]) => q.e.t < v.x * q.e.x + v.y * q.e.y;
              cone(-1);
              sorted.filter(below).forEach(dot);
              const S = 1.9;
              const quad = [[-S, -S], [S, -S], [S, S], [-S, S], [-S, -S]].map(([x, y]) => P(x, y, v.x * x + v.y * y));
              ctx.fillStyle = 'rgba(232,121,249,0.2)';
              ctx.beginPath();
              quad.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
              ctx.fill();
              polyline(ctx, quad, INK.mover, 1.6);
              cone(1);
              sorted.filter((q) => !below(q)).sort((a, b) => depth(b.e) - depth(a.e)).forEach(dot);
              const k = 1.9;
              line(ctx, ...P(0, 0, -k), ...P(0, 0, k), INK.home, 1.6, [4, 4]);
              arrow(ctx, ...P(-v.x * k, -v.y * k, -k), ...P(v.x * k, v.y * k, k), INK.mover, 2.5);
              const o = P(0, 0, 0);
              disc(ctx, ...o, 5, INK.event);
              label(ctx, 'here and now', o[0] + 9, o[1] + 14, INK.event, 'left', BOLD);
            }}
            pointer={{
              start: (x, y) => ({ x, y, turn, tilt }),
              move: (x, y, s) => {
                setTurn(s.turn + (x - s.x) * 0.009);
                setTilt(clamp(s.tilt + (y - s.y) * 0.006, 0.05, 1.2));
              },
            }}
            onKeyDown={(e) => {
              const d = { ArrowRight: [0.12, 0], ArrowLeft: [-0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
              if (!d) return;
              e.preventDefault();
              setTurn((q) => q + d[0]);
              setTilt((q) => clamp(q + d[1], 0.05, 1.2));
            }}
          />
        </Panel>
        <Panel title="Your velocity. The rim is the speed of light." tone={INK.mover}>
          <Stage
            label="Velocity disc"
            height={(w) => (w < 560 && w > 320 ? 230 : 420)}
            draw={(ctx, w, h) => {
              const R = Math.min(w, h) * 0.4;
              ctx.strokeStyle = INK.light;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(w / 2, h / 2, R, 0, 2 * Math.PI);
              ctx.stroke();
              for (const k of [0.25, 0.5, 0.75]) {
                ctx.strokeStyle = INK.grid;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, R * k, 0, 2 * Math.PI);
                ctx.stroke();
              }
              disc(ctx, w / 2, h / 2, 4, INK.home);
              arrow(ctx, w / 2, h / 2, w / 2 + v.x * R, h / 2 - v.y * R, INK.mover, 2.5);
              label(ctx, `${fmt(speedNow, 2)} c`, w / 2, h - 12, INK.mover, 'center', BOLD);
              label(ctx, 'c', w / 2 + R + 10, h / 2, INK.light, 'center', SMALL);
            }}
            overlay={(w, h) => {
              const R = Math.min(w, h) * 0.4;
              return <Grip x={w / 2 + v.x * R} y={h / 2 - v.y * R} colour={INK.mover} size={20} name="Your velocity" value={`${fmt(speedNow, 2)} of the speed of light`} onMove={(x, y) => set((x - w / 2) / R, (h / 2 - y) / R)} onNudge={(a, b) => set(v.x + a * 0.03, v.y + b * 0.03)} />;
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={FUTURE} dot>you can still affect it</Key>
          <Key colour={PAST} dot>it may have affected you</Key>
          <Key colour={NONE} dot>neither</Key>
          <Key colour={FLIP} dot>neither, and you and home disagree whether it has happened</Key>
          <Key colour={INK.mover}>your plane of now</Key>
        </Legend>
        <LabeledSlider label="Direction you look from" value={((((turn * 180) / Math.PI) % 360) + 360) % 360} min={0} max={360} step={1} displayValue={`${fmt((((turn * 180) / Math.PI) % 360 + 360) % 360, 0)}°`} onValueChange={(d) => setTurn((d * Math.PI) / 180)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setV({ x: 0, y: 0 })}>Stand still</ActionButton>
          <ActionButton onClick={() => setSeed((s) => (s % 40) + 1)}>Scatter new events</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count('future')} label="in your future" />
          <DemoStat value={count('past')} label="in your past" />
          <DemoStat value={count('elsewhere')} label="in neither" />
          <DemoStat value={flips} label="that you and home put on different sides of now" tone="rose" />
        </div>
        <Callout>
          {speedNow < 0.02 ? (
            <>Standing still, your now is home’s now. Drag the pink ring and the plane tilts; the cone does not.</>
          ) : flips === 0 ? (
            <>Your now tilts, though not yet far enough to carry it past any of these events.</>
          ) : (
            <>
              At {fmt(speedNow, 2)} c your now has swept past {flips} of the {count('elsewhere')} grey events, turning them red. It will never sweep past a green or an orange one: those lie inside the cone, and the plane always stays outside. What can cause what is the same for everybody.
            </>
          )}
        </Callout>
      </DemoControls>
      <KeepPoint name="velocity" x={v.x} y={v.y} max={0.93} onRestore={(x, y) => setV({ x, y })} />
    </DemoFrame>
  );
}
