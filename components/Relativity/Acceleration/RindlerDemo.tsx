'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { reaches, rindler } from '@/lib/relativity/acceleration';
import type { Event2 } from '@/lib/relativity/minkowski';
import { arrow, BOLD, Callout, clamp, disc, drawEvent, drawPlane, drawWorldline, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, makePlane, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const FROM = -0.4;
const TO = 3.2;
/** Inside a rocket that never stops pushing: a floor of the world behind it, and a dropped ball that never quite gets there. */
export function RindlerDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [what, setWhat] = useState<'ball' | 'clocks'>('ball');
  const [low, setLow] = useState(0.45);
  const [eta, setEta] = useState(1.1);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setEta((v) => (v > TO ? FROM : v + 0.35 * dt)), running, box);
  // The captain sits at distance 1 from the horizon, where one gravity is felt if 1 means about a light-year.
  const captain = (h: number) => rindler(1, h);
  const now = captain(eta);
  // The ball is let go at t = 0 from the captain's hand and then simply stays put in the launch frame.
  const flashes = Array.from({ length: 12 }, (_, i) => 0.1 * i).map((t): { sent: Event2; at: number | null } => ({ sent: { x: 1, t }, at: reaches({ x: 1, t }, 1) }));
  const seen = flashes.filter((f) => f.at !== null && f.at <= eta);
  const ballRho = 1 / Math.cosh(Math.max(0, eta));
  // Light from the lower clock climbs to the captain: the time taken is always ln(1/low) in η.
  const lag = Math.log(1 / low);
  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w / 3.9, h / 3.9), 26, h * 0.7);
  const wedge = 5;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Seen by those who stayed behind" tone={INK.home}>
            <Stage
              label="The rocket's world line, the horizon behind it and light from below"
              height={() => 380}
              draw={(ctx, w, h) => {
                const p = plane(w, h);
                drawPlane(ctx, p, { labels: false });
                ctx.fillStyle = 'rgba(251,113,133,0.13)';
                ctx.beginPath();
                ctx.moveTo(p.px(0), p.py(0));
                ctx.lineTo(p.px(wedge), p.py(wedge));
                ctx.lineTo(p.px(-1), p.py(wedge));
                ctx.lineTo(p.px(-1), p.py(-1));
                ctx.fill();
                drawWorldline(ctx, p, [{ x: -1, t: -1 }, { x: wedge, t: wedge }], INK.data, 2.4);
                label(ctx, 'horizon', p.px(1.95) - 8, p.py(1.95) - 10, INK.data, 'right', BOLD);
                const hyper = (rho: number, colour: string, width: number) => drawWorldline(ctx, p, Array.from({ length: 81 }, (_, i) => rindler(rho, -2.4 + i * 0.06)), colour, width);
                for (const r of [0.25, 0.5, 0.75, 1.25, 1.5]) hyper(r, 'rgba(232,121,249,0.25)', 1.2);
                // The rocket's line of now.
                drawWorldline(ctx, p, [{ x: 0, t: 0 }, rindler(wedge, eta)], INK.mover, 1.5, [8, 5]);
                hyper(1, INK.mover, 3);
                if (what === 'ball') {
                  drawWorldline(ctx, p, [captain(-2.4), ...Array.from({ length: 41 }, (_, i) => captain(-2.4 + i * 0.06))], INK.mover, 3);
                  drawWorldline(ctx, p, [{ x: 1, t: 0 }, { x: 1, t: wedge }], INK.mass, 3);
                  for (const f of flashes) {
                    disc(ctx, p.px(f.sent.x), p.py(f.sent.t), 2.8, INK.mass);
                    const hit = f.at === null ? { x: f.sent.x + 3, t: f.sent.t + 3 } : captain(f.at);
                    const tip = f.at !== null && f.at > eta ? { x: f.sent.x, t: f.sent.t } : hit;
                    if (f.at === null || f.at <= eta) drawWorldline(ctx, p, [f.sent, tip], f.at === null ? 'rgba(251,113,133,0.7)' : INK.light, 1.3, f.at === null ? [4, 4] : []);
                  }
                } else {
                  hyper(low, INK.exact, 3);
                  for (let k = -6; k <= 30; k++) {
                    const h0 = k * 0.25;
                    const s = rindler(low, h0);
                    const got = h0 + lag;
                    if (got > eta) continue;
                    drawWorldline(ctx, p, [s, captain(got)], INK.light, 1.2);
                  }
                }
                drawEvent(ctx, p.px(now.x), p.py(now.t), 'captain', INK.mover, p.px(now.x) > w - 70 ? 'left' : 'right');
              }}
            />
          </Panel>
          <Panel title="Seen from inside the rocket" tone={INK.mover}>
            <Stage
              label="The cabin: the captain, what is below, and the horizon under the floor"
              height={() => 380}
              draw={(ctx, w, h) => {
                const y0 = h - 40;
                const u = (h - 110) / 1.35;
                const Y = (rho: number) => y0 - rho * u;
                const c = w * 0.36;
                ctx.fillStyle = 'rgba(251,113,133,0.13)';
                ctx.fillRect(0, y0, w, h - y0);
                line(ctx, 0, y0, w, y0, INK.data, 3);
                label(ctx, 'horizon: no news from below here', w / 2, y0 + 20, INK.data, 'center', SMALL);
                // Felt weight at each height goes as one over the distance from the horizon.
                for (const r of [0.25, 0.5, 0.75, 1, 1.25]) {
                  const x = w - 58;
                  arrow(ctx, x, Y(r) - 4, x, Y(r) - 4 + Math.min(46, 13 / r), INK.mass, 2.4, 7);
                  label(ctx, `${fmt(1 / r, 1)} g`, x + 9, Y(r) + 2, INK.mass, 'left', SMALL);
                }
                polyline(ctx, [[c - 44, Y(0.08)], [c - 44, Y(1.18)], [c, Y(1.34)], [c + 44, Y(1.18)], [c + 44, Y(0.08)]], INK.mover, 2);
                line(ctx, c - 44, Y(1) + 3, c + 2, Y(1) + 3, INK.mover, 3);
                disc(ctx, c - 22, Y(1) - 24, 6, INK.mover);
                line(ctx, c - 22, Y(1) - 18, c - 22, Y(1) + 1, INK.mover, 4);
                label(ctx, 'captain', c - 52, Y(1) - 12, INK.mover, 'right', SMALL);
                if (what === 'ball') {
                  // Where the ball is at this moment, by the cabin's clocks.
                  const y = Y(eta < 0 ? 1 : ballRho);
                  disc(ctx, c + 22, y, 9, INK.mass);
                  label(ctx, 'ball', c + 52, clamp(y, 20, h - 48), INK.mass, 'left', SMALL);
                } else {
                  disc(ctx, c + 22, Y(low), 9, INK.exact);
                  line(ctx, c + 4, Y(low) + 10, c + 44, Y(low) + 10, INK.exact, 3);
                  label(ctx, 'lower clock', c + 52, Y(low), INK.exact, 'left', SMALL);
                }
                label(ctx, `captain’s watch ${fmt(eta, 2)}`, 8, 14, INK.text, 'left', SMALL);
              }}
              overlay={(w, h) => {
                if (what !== 'clocks') return null;
                const u = (h - 110) / 1.35;
                const set = (r: number) => setLow(clamp(Math.round(r * 100) / 100, 0.08, 0.95));
                return <Grip x={w * 0.36 + 22} y={h - 40 - low * u} colour={INK.exact} name="Height of the lower clock" value={`${fmt(low, 2)} above the horizon`} onMove={(_x, y) => set((h - 40 - y) / u)} onNudge={(a, b) => set(low + 0.02 * (a + b))} />;
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>the rocket, pushing for ever</Key>
          {what === 'ball' ? <Key colour={INK.mass}>a ball let go at time 0</Key> : <Key colour={INK.exact}>a clock lower in the rocket</Key>}
          <Key colour={INK.light}>light that reaches the captain</Key>
          <Key colour={INK.data}>the horizon</Key>
        </Legend>
        <OptionGroup aria-label="Experiment" value={what} onValueChange={setWhat} options={[{ value: 'ball', label: 'Let go of a ball' }, { value: 'clocks', label: 'Compare two clocks' }]} />
        <LabeledSlider label="Captain’s watch" value={clamp(eta, FROM, TO)} min={FROM} max={TO} step={0.01} displayValue={fmt(eta, 2)} onValueChange={(v) => { setEta(v); setRunning(false); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-3 gap-3">
          {what === 'ball' ? (
            <>
              <DemoStat value={eta < 0 ? '1.00' : fmt(ballRho, 2)} label="height of the ball above the horizon" />
              <DemoStat value={seen.length} label="of the ball’s flashes have arrived; 10 ever will" />
              <DemoStat value={eta < 0 ? '1.00' : fmt(Math.exp(-eta), 2)} label="rate at which the ball seems to age" tone="rose" />
            </>
          ) : (
            <>
              <DemoStat value={`${fmt(1 / low, 1)} g`} label="weight felt at the lower clock" />
              <DemoStat value={fmt(low, 2)} label="its rate, seen by the captain" tone="rose" />
              <DemoStat value={fmt(lag, 2)} label="captain’s time for light to climb up" />
            </>
          )}
        </div>
        <Callout>
          {what === 'clocks' ? (
            <>
              Two clocks at rest in the same cabin, and the lower one really runs slow, at {fmt(100 * low, 0)}% of the captain’s rate. By the time its light gets up, the captain is moving away faster. Drag it down towards the horizon and it all but stops. Rigidity demands that it is pushed {fmt(1 / low, 1)} times harder, too.
            </>
          ) : eta < 0 ? (
            <>In a moment the captain lets go. The ball will do nothing at all from then on. It is the rocket that leaves.</>
          ) : eta > 2.4 ? (
            <>
              The ball crossed the horizon after one unit of its own time, and nothing happened to it there. The captain never sees that. The last flash sent before the crossing arrives in the infinitely far future; the ball fades, slows and hangs just above the red line.
            </>
          ) : (
            <>
              From the ground, the ball floats and the rocket leaves it. From the cabin, the ball falls, and ages at {fmt(100 * Math.exp(-eta), 0)}% of the usual rate. Its flashes left evenly, and they arrive farther and farther apart.
            </>
          )}
        </Callout>
        <p className="text-xs text-muted-foreground">One unit is c²/g for the captain’s weight. At one Earth gravity that is 0.97 light-years, or 0.97 years on the watch.</p>
      </DemoControls>
    </DemoFrame>
  );
}
