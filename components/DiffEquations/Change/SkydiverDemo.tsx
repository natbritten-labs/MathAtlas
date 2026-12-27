'use client';

import { useMemo, useRef, useState } from 'react';
import { FALL, fallSpeed } from '@/lib/diff-equations/one';
import { ActionButton, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, ground, holdsStill, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, SMALL, Stage, Stats, trace, useRunning, useSimLoop } from '../shared/kit';

const AUTO = 300;
const OPENING = 4;
const H = 0.02;
interface Jump {
  t: number[];
  v: number[];
  y: number[];
  /** When the ground is reached. */
  end: number;
  opened: number;
  auto: boolean;
}
/** The whole jump, worked out at once for a given moment of pulling. */
function jump(limit: number, pull: number | null): Jump {
  const o: Jump = { t: [0], v: [0], y: [FALL.height], end: 0, opened: pull ?? Infinity, auto: false };
  let [t, v, y] = [0, 0, FALL.height];
  // Drag ÷ weight at 1 m/s: small falling free, large under a full canopy, in between while it opens.
  const drag = (s: number) => 1 / limit ** 2 + (1 / FALL.canopy ** 2 - 1 / limit ** 2) * clamp((s - o.opened) / OPENING, 0, 1) ** 2;
  const f = (s: number, u: number) => FALL.g * (1 - drag(s) * u * u);
  while (y > 0 && t < 900) {
    if (y < AUTO && t < o.opened) {
      o.opened = t;
      o.auto = true;
    }
    const a = f(t, v);
    const b = f(t + H / 2, v + (H / 2) * a);
    const c = f(t + H / 2, v + (H / 2) * b);
    const d = f(t + H, v + H * c);
    y -= H * v + ((H * H) / 6) * (a + b + c);
    v += (H / 6) * (a + 2 * b + 2 * c + d);
    t += H;
    if (o.t.length < 60000) {
      o.t.push(t);
      o.v.push(v);
      o.y.push(Math.max(0, y));
    }
  }
  o.end = t;
  return o;
}
/** A fall in which the reader pulls the parachute: the law, not the diver, picks the speed. */
export function SkydiverDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(FALL.free);
  const [pull, setPull] = useState<number | null>(null);
  const [now, setNow] = useState(() => (holdsStill() ? 30 : 11));
  const [running, setRunning] = useRunning();
  const run = useMemo(() => jump(limit, pull), [limit, pull]);
  const t = Math.min(now, run.end);
  const done = now >= run.end;
  useSimLoop((dt) => setNow((s) => Math.min(run.end, s + dt * (s > run.opened + 12 ? 24 : 4))), running && !done, box);
  const i = Math.min(run.t.length - 1, Math.round(t / H));
  const [v, y] = [run.v[i], run.y[i]];
  const open = t >= run.opened;
  const goal = open ? FALL.canopy : limit;
  const felt = v ** 2 * (1 / limit ** 2 + (1 / FALL.canopy ** 2 - 1 / limit ** 2) * clamp((t - run.opened) / OPENING, 0, 1) ** 2);
  const span = Math.max(40, Math.min(run.end, Math.ceil((t + 8) / 20) * 20));
  const again = () => {
    setPull(null);
    setNow(0);
    setRunning(!holdsStill());
  };
  const speedTop = Math.max(60, limit + 8);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The jump">
            <Stage
              label={`A skydiver at ${fmt(y, 0)} metres, ${open ? 'under a parachute' : 'falling free'}`}
              height={(w) => clamp(w * 0.8, 280, 360)}
              draw={(ctx, w, h) => {
                const g = ctx.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0, '#0b1a3a');
                g.addColorStop(1, '#24507a');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
                const [top, low] = [34, h - 26];
                const Y = (m: number) => low - (m / FALL.height) * (low - top);
                ctx.fillStyle = '#17301f';
                ctx.fillRect(0, low, w, h - low);
                ground(ctx, 0, w, low);
                for (const m of [1000, 2000, 3000, 4000]) {
                  line(ctx, 0, Y(m), 10, Y(m), INK.wall, 1.2);
                  label(ctx, `${m} m`, 14, Y(m), INK.text, 'left', SMALL);
                }
                line(ctx, 60, Y(AUTO), w - 14, Y(AUTO), INK.warn, 1, [3, 5]);
                // Air rushing past, faster as the diver does.
                for (let k = 0; k < 26; k++) {
                  const px = w * (0.24 + 0.74 * ((k * 0.618034) % 1));
                  const py = h - ((((k * 0.754878) % 1) * h + (FALL.height - y) * 3) % h);
                  line(ctx, px, py, px, py + 2 + v * 0.55, 'rgba(226, 232, 240, 0.28)', 1);
                }
                const [px, py] = [w * 0.58, Y(y) - 8];
                if (open) {
                  const s = 0.35 + 0.65 * clamp((t - run.opened) / OPENING, 0, 1);
                  ctx.fillStyle = INK.start;
                  ctx.beginPath();
                  ctx.ellipse(px, py - 34, 30 * s, 17 * s, 0, Math.PI, 2 * Math.PI);
                  ctx.fill();
                  for (const q of [-30, -12, 12, 30]) line(ctx, px + q * s, py - 34, px, py, 'rgba(226, 232, 240, 0.8)', 1);
                }
                disc(ctx, px, py - 3, 4, INK.path);
                if (open) line(ctx, px, py, px, py + 11, INK.path, 4);
                else {
                  line(ctx, px - 10, py + 4, px + 10, py + 4, INK.path, 5);
                  for (const s of [-1, 1]) line(ctx, px + s * 9, py + 4, px + s * 14, py - 4, INK.path, 2.5);
                }
                label(ctx, `${fmt(v, 0)} m/s`, px + 40, py, INK.exact, 'left', BOLD);
              }}
            />
          </Panel>
          <Panel title="Speed through time">
            <Stage
              label="Speed against time, with the direction the law gives at every speed"
              height={(w) => clamp(w * 0.8, 280, 360)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, span], y: [0, speedTop], xTicks: [0, span / 4, span / 2, (3 * span) / 4, span], yTicks: [0, 20, 40, 60, 80].filter((s) => s < speedTop), xName: 'seconds', yName: 'speed in m/s' });
                c.inside(() => {
                  // At every speed, the slope the law asks for just now.
                  for (let px = c.left + 13; px < c.right; px += 26)
                    for (let py = c.top + 12; py < c.bottom; py += 22) {
                      const a = FALL.g * (1 - (c.atY(py) / goal) ** 2);
                      const [dx, dy] = [(c.right - c.left) / span, (-a * (c.bottom - c.top)) / speedTop];
                      const d = Math.hypot(dx, dy);
                      line(ctx, px - (8 * dx) / d, py - (8 * dy) / d, px + (8 * dx) / d, py + (8 * dy) / d, INK.field, 1.2);
                    }
                });
                c.level(goal, INK.good, [], 1.8);
                c.curve(trace((s) => fallSpeed(0, limit, s), 0, Math.min(span, run.opened), 120), INK.exact, 1.6, [6, 5]);
                if (open) c.upright(run.opened, INK.start);
                const pts: [number, number][] = [];
                const step = Math.max(1, Math.floor(i / 500));
                for (let k = 0; k <= i; k += step) pts.push([run.t[k], run.v[k]]);
                pts.push([t, v]);
                c.curve(pts, INK.path, 2.8);
                c.dot(t, v, INK.path, 5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>the diver</Key>
          <Key colour={INK.good}>speed at which drag equals weight</Key>
          <Key colour={INK.exact} dashed>exact formula without a parachute</Key>
        </Legend>
        <PlayButtons running={running && !done} onToggle={() => (done ? again() : setRunning(!running))}>
          <ActionButton primary disabled={open || done} onClick={() => setPull(t)}>Pull the parachute</ActionButton>
          <ActionButton onClick={again}>Jump again</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Top speed of the body in free fall" value={limit} min={45} max={90} step={1} displayValue={`${limit} m/s`} onValueChange={(s) => { setLimit(s); setPull(null); setNow(11); }} />
        <Stats>
          <DemoStat value={`${fmt(v, 1)} m/s`} label="speed now" />
          <DemoStat value={`${fmt(y, 0)} m`} label="height" />
          <DemoStat value={`${fmt(FALL.g * (1 - felt), 1)} m/s²`} label="change of speed, by the law" />
          <DemoStat value={`${fmt(felt, 2)} × weight`} label="drag" />
        </Stats>
        <Callout>
          {done
            ? `Down after ${fmt(run.end, 0)} seconds, at ${fmt(run.v.at(-1)!, 1)} m/s. That is the landing of a jump from ${fmt(run.v.at(-1)! ** 2 / (2 * FALL.g), 1)} metres. When you pulled made no difference to it, as long as the canopy had time to work.`
            : open
              ? `${run.auto ? 'The automatic opener has fired. ' : ''}${v > 1.1 * FALL.canopy ? `The diver is still going down, but drag is now ${fmt(felt, 1)} times the weight, so the speed falls towards a new limit.` : `The speed has settled near ${FALL.canopy} m/s. The law holds it there: any faster and drag wins, any slower and weight does.`}`
              : v > 0.97 * limit
                ? `Drag has caught up with weight, so the speed stays near ${limit} m/s although nothing has stopped pulling. Pull the parachute: the same law, with one number changed, picks a new speed.`
                : `Still speeding up, but by less and less. The law says how fast the speed changes at each moment, and from that alone the whole curve follows. It is heading for ${limit} m/s.`}
        </Callout>
        <DemoNote>v′ = g(1 − (v/V)²), with V the speed at which drag equals weight, about 55 m/s lying flat and about 80 m/s head down. The canopy takes {OPENING} seconds to open fully. The picture leaves out that air is thinner higher up. Under the open canopy time runs faster. If you do nothing, an automatic device opens at {AUTO} m.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
