'use client';

import { Fragment, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { boost, fromRapidity, gamma, interval2, rapidity, type Event2 } from '@/lib/relativity/minkowski';
import { BOLD, Callout, clamp, drawCone, drawEvent, drawPlane, drawWorldline, fmt, Grip, INK, Keep, Key, label, Legend, line, makePlane, polyline, Stage, useSimLoop } from '../shared/kit';

const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
const FIRST: Event2[] = [{ x: 0, t: 0 }, { x: 1.4, t: 0.5 }, { x: -0.6, t: 1.5 }];
const MAX_W = 1.75;

/** Place events, then drag the traveller's time axis: each event slides along its hyperbola. */
export function MinkowskiDiagramBuilder() {
  const box = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState(FIRST);
  const [w1, setW] = useState(rapidity(0.4));
  const [view, setView] = useState<'home' | 'traveller'>('home');
  const [morph, setMorph] = useState(0);
  const [curves, setCurves] = useState(true);
  const target = view === 'home' ? 0 : 1;
  useSimLoop((dt) => setMorph((m) => (Math.abs(m - target) < 0.003 ? target : m + (target - m) * Math.min(1, 5 * dt))), morph !== target, box);
  const beta = fromRapidity(w1);
  const lens = fromRapidity(w1 * morph);
  const show = (e: Event2) => boost(e, lens);
  const A = events[0];
  const B = events[1];
  const s2 = interval2(A, B);
  const home = { t: B.t - A.t, x: B.x - A.x };
  const away = boost(home, beta);
  const flips = home.t * away.t < -1e-6;
  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w / 6.2, h / 4.6), w / 2, h * 0.64);
  const place = (k: number, e: Event2) => {
    const q = boost(e, -lens);
    setEvents((v) => v.map((o, i) => (i === k ? { x: clamp(q.x, -6, 6), t: clamp(q.t, -6, 6) } : o)));
  };
  const rest = morph > 0.5;

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Events on a spacetime diagram with the axes of home and of a traveller"
          height={(w) => (w < 560 ? 360 : 470)}
          draw={(ctx, w, h) => {
            const p = plane(w, h);
            drawPlane(ctx, p, { labels: false });
            // Each family of axes is straight in every view.
            const axes = (b: number, colour: string, name: string) => {
              const at = (x: number, t: number) => show(boost({ x, t }, -b));
              drawWorldline(ctx, p, [at(0, -40), at(0, 40)], colour, 2);
              drawWorldline(ctx, p, [at(-40, 0), at(40, 0)], colour, 2);
              for (let k = -8; k <= 8; k++) {
                if (!k) continue;
                const T = at(0, k);
                const X = at(k, 0);
                for (const [e, dx, dy] of [[T, 5, 0], [X, 0, 5]] as const) line(ctx, p.px(e.x) - dx, p.py(e.t) - dy, p.px(e.x) + dx, p.py(e.t) + dy, colour, 2.5);
              }
              const T = at(0, 1);
              const up = Math.min(2.55 / T.t, 2.7 / Math.max(0.01, Math.abs(T.x)));
              const s = (b === 0 ? -1 : 1) * (beta < 0 ? -1 : 1);
              label(ctx, name, p.px(T.x * up) + 9 * s, p.py(T.t * up), colour, s > 0 ? 'left' : 'right', BOLD);
            };
            drawCone(ctx, p, { x: 0, t: 0 }, { width: 1.5 });
            if (curves) {
              for (const e of events) {
                const q = show(e);
                const k = q.t * q.t - q.x * q.x;
                const pts: [number, number][] = [];
                for (let i = -60; i <= 60; i++) {
                  const c = Math.sqrt(Math.abs(k)) * Math.cosh(i / 20);
                  const s = Math.sqrt(Math.abs(k)) * Math.sinh(i / 20);
                  pts.push(k > 0 ? [p.px(s), p.py(Math.sign(q.t) * c)] : [p.px(Math.sign(q.x) * c), p.py(s)]);
                }
                if (Math.abs(k) > 1e-3) polyline(ctx, pts, 'rgba(45,212,191,0.5)', 1.4, [3, 4]);
              }
            }
            axes(0, INK.home, 'home time');
            axes(beta, INK.mover, 'traveller’s time');
            const a = show(A);
            const b = show(B);
            line(ctx, p.px(a.x), p.py(a.t), p.px(b.x), p.py(b.t), INK.event, 1.2, [2, 4]);
            events.forEach((e, i) => {
              const q = show(e);
              drawEvent(ctx, p.px(q.x), p.py(q.t), NAMES[i], INK.event, i === 0 ? 'left' : 'right');
            });
          }}
          overlay={(w, h) => {
            const p = plane(w, h);
            // The handle sits on whichever moving axis is tilted in this view.
            const other = show(boost({ x: 0, t: 1 }, rest ? 0 : -beta));
            const k = Math.min(1.9 / other.t, 2.4 / Math.max(0.01, Math.abs(other.x)));
            return (
              <>
                {events.map((e, i) => {
                  const q = show(e);
                  const x = p.px(q.x);
                  const y = p.py(q.t);
                  if (x < -10 || x > w + 10 || y < -10 || y > h + 10) return null;
                  return <Grip key={i} x={x} y={y} colour={INK.event} name={`Event ${NAMES[i]}`} value={`${fmt(e.x, 2)} light-seconds, ${fmt(e.t, 2)} seconds at home`} onMove={(X, Y) => place(i, p.at(clamp(X, 6, w - 6), clamp(Y, 6, h - 6)))} onNudge={(dx, dy) => place(i, p.at(clamp(x + 0.05 * dx * p.unit, 6, w - 6), clamp(y - 0.05 * dy * p.unit, 6, h - 6)))} />;
                })}
                <Grip
                  x={p.px(other.x * k)}
                  y={p.py(other.t * k)}
                  colour={rest ? INK.home : INK.mover}
                  size={22}
                  name="Speed of the traveller"
                  value={`${fmt(beta, 2)} c`}
                  onMove={(x, y) => {
                    const e = p.at(x, y);
                    if (e.t < 0.15) return;
                    const q = Math.atanh(clamp(e.x / e.t, -0.94, 0.94));
                    setW(clamp(rest ? -q : q, -MAX_W, MAX_W));
                  }}
                  onNudge={(dx) => setW((v) => clamp(v + 0.05 * dx * (rest ? -1 : 1), -MAX_W, MAX_W))}
                />
              </>
            );
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>home axes</Key>
          <Key colour={INK.mover}>traveller’s axes: drag the large ring</Key>
          <Key colour={INK.exact} dashed>where each event may slide</Key>
          <Key colour={INK.light} dashed>light</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Whose picture" value={view} onValueChange={setView} options={[{ value: 'home', label: 'Drawn by home' }, { value: 'traveller', label: 'Drawn by the traveller' }]} />
          <ToggleButton aria-label="Show the hyperbolas" pressed={curves} onPressedChange={setCurves}>Hyperbolas</ToggleButton>
          <ActionButton disabled={events.length >= NAMES.length} onClick={() => setEvents([...events, boost({ x: [1.8, -1.8, 0.7][events.length % 3], t: [1.7, 0.7, 2.1][events.length % 3] }, -lens)])}>Add an event</ActionButton>
          <ActionButton onClick={() => { setEvents(FIRST); setW(rapidity(0.4)); }}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${fmt(home.t, 2)} s`} label="A to B, time at home" />
          <DemoStat value={fmt(home.x, 2)} label="distance at home, light-seconds" />
          <DemoStat value={`${fmt(away.t, 2)} s`} label={`A to B, time at ${fmt(beta, 2)} c`} tone="fuchsia" />
          <DemoStat value={fmt(away.x, 2)} label={`distance at ${fmt(beta, 2)} c`} tone="fuchsia" />
          <DemoStat value={fmt(s2, 2)} label="time² − distance², in both" />
        </div>
        <Callout>
          {Math.abs(s2) < 0.02 ? (
            <>A and B can only just be joined by a flash of light. The traveller agrees, however fast they go: time and distance change, and stay equal.</>
          ) : s2 > 0 ? (
            <>
              A clock could travel from A to B, and it would tick off {fmt(Math.sqrt(s2), 2)} s. Everybody works out that number, and everybody says {home.t > 0 ? 'A' : 'B'} comes first. No drag of the axis can carry B across the light lines from A.
            </>
          ) : flips ? (
            <>
              Home says {home.t > 0 ? 'A' : 'B'} happened first. The traveller at {fmt(beta, 2)} c says {home.t > 0 ? 'B' : 'A'} did. Neither is wrong: nothing could go from one to the other, so the order carries no meaning.
            </>
          ) : (
            <>
              A and B are too far apart for light to join them. The traveller who finds them simultaneous moves at {fmt(home.x === 0 ? 0 : home.t / home.x, 2)} c, and measures {fmt(Math.sqrt(-s2), 2)} light-seconds between them, the least anyone does. {Math.abs(beta - home.t / home.x) < 0.02 ? 'That is you, now.' : 'Drag the ring past that speed and the order flips.'}
            </>
          )}
        </Callout>
        <p className="text-xs text-muted-foreground">γ at this speed is {fmt(gamma(beta), 3)}. The traveller passes through the centre of the picture.</p>
      </DemoControls>
      <Keep name="speed" value={w1} min={-MAX_W} max={MAX_W} onRestore={setW} />
      {FIRST.map((_, k) => (
        <Fragment key={k}>
          <Keep name={`event ${k} x`} value={events[k].x} min={-6} max={6} onRestore={(x) => setEvents((v) => v.map((e, i) => (i === k ? { ...e, x } : e)))} />
          <Keep name={`event ${k} t`} value={events[k].t} min={-6} max={6} onRestore={(t) => setEvents((v) => v.map((e, i) => (i === k ? { ...e, t } : e)))} />
        </Fragment>
      ))}
    </DemoFrame>
  );
}
