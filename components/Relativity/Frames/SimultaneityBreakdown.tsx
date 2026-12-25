'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { boost, gamma, measuredIn, type Event2 } from '@/lib/relativity/minkowski';
import { Callout, clamp, disc, drawEvent, drawPlane, drawWorldline, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlane, Pair, Panel, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const REST = 2.4;
const START = -1.7;
const STOP = 2.9;
const LIMIT = 1.4;

/** A train, a platform and two bolts of lightning, in both frames at once and on one diagram. */
export function SimultaneityBreakdown() {
  const box = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(0.5);
  const [rear, setRear] = useState(0);
  const [front, setFront] = useState(0);
  const [now, setNow] = useState(0.75);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setNow((v) => (v > STOP ? START : v + 0.55 * dt)), running, box);
  const g = gamma(beta);
  const half = REST / 2 / g;
  const onTrain = (side: -1 | 1, t: number): Event2 => ({ x: side * half + beta * t, t });
  const A = onTrain(-1, rear);
  const B = onTrain(1, front);
  const a = boost(A, beta);
  const b = boost(B, beta);
  const gapHome = front - rear;
  const gapTrain = b.t - a.t;
  const same = (v: number) => Math.abs(v) < 0.015;
  const scale = (w: number) => Math.min(w / 6.4, 130);

  /** One world: everything as measured in a frame moving at `f`, when its clocks read `now`. */
  const world = (f: number) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const u = scale(w);
    const c = w / 2 - (f === 0 ? beta * 0.6 * u * 0.8 : -beta * 0.6 * u * 0.8);
    const X = (x: number) => c + x * u;
    const ground = h - 34;
    line(ctx, 0, ground, w, ground, INK.home, 2);
    for (let k = -9; k <= 9; k++) {
      const p = X(measuredIn(f, now, k, 0).x);
      if (p < -20 || p > w + 20) continue;
      line(ctx, p, ground, p, ground + 8, INK.home, 2);
    }
    const person = (x: number, y: number, colour: string) => {
      disc(ctx, x, y - 21, 4.5, colour);
      line(ctx, x, y - 16, x, y - 7, colour, 2.5);
      line(ctx, x, y - 7, x - 4, y, colour, 2);
      line(ctx, x, y - 7, x + 4, y, colour, 2);
    };
    const l = X(measuredIn(f, now, -half, beta).x);
    const r = X(measuredIn(f, now, half, beta).x);
    ctx.fillStyle = INK.moverSoft;
    ctx.fillRect(l, ground - 72, r - l, 46);
    ctx.strokeStyle = INK.mover;
    ctx.lineWidth = 2;
    ctx.strokeRect(l, ground - 72, r - l, 46);
    for (const s of [0.14, 0.38, 0.62, 0.86]) disc(ctx, l + s * (r - l), ground - 20, 5, INK.mover);
    person((l + r) / 2, ground - 30, INK.mover);
    person(X(measuredIn(f, now, 0, 0).x), ground - 1, INK.home);
    [A, B].forEach((e, i) => {
      const t = f === 0 ? e.t : boost(e, f).t;
      const x = f === 0 ? e.x : boost(e, f).x;
      const since = now - t;
      if (since < 0) return;
      // The bolt itself, fading, and its two flashes running out along the track.
      if (since < 0.35) {
        ctx.globalAlpha = 1 - since / 0.35;
        const px = X(x);
        line(ctx, px + 7, 6, px - 5, (ground - 72) / 2, INK.event, 3);
        line(ctx, px - 5, (ground - 72) / 2, px + 5, (ground - 72) / 2 - 3, INK.event, 3);
        line(ctx, px + 5, (ground - 72) / 2 - 3, px, ground - 72, INK.event, 3);
        ctx.globalAlpha = 1;
      }
      const scar = X(measuredIn(f, now, e.x - beta * e.t, beta).x);
      disc(ctx, scar, ground - 72, 4, INK.event);
      for (const d of [-1, 1]) {
        const p = X(x + d * since);
        if (p > -5 && p < w + 5) {
          ctx.fillStyle = INK.lightSoft;
          ctx.fillRect(Math.min(p, p - d * 14), ground - 84, 14, 80);
          line(ctx, p, ground - 84, p, ground - 4, INK.light, 2);
        }
      }
      label(ctx, i === 0 ? 'A' : 'B', scar, ground - 84, INK.event, 'center', SMALL);
    });
    label(ctx, `clock here: ${fmt(now, 2)} s`, 8, 12, INK.text, 'left', SMALL);
  };
  const mid = (t: number) => ({ x: beta * t, t });
  // When the passenger meets each flash, by the platform's clock.
  const firstForPassenger = rear + half / (1 - beta) - (front + half / (1 + beta));

  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w / 6.4, h / 4.9), w / 2, h * 0.62);
  const setEnd = (side: -1 | 1, t: number) => (side < 0 ? setRear : setFront)(clamp(Math.round(t * 100) / 100, -LIMIT, LIMIT));

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="As measured on the platform" tone={INK.home}>
            <Stage label="The platform's world: the train passes, two bolts strike its ends" height={() => 180} draw={world(0)} />
          </Panel>
          <Panel title="As measured on the train" tone={INK.mover}>
            <Stage label="The train's world: the platform passes, the same two bolts strike" height={() => 180} draw={world(beta)} />
          </Panel>
        </Pair>
        <Stage
          label="Shared spacetime diagram with both bolts and each frame's line of now"
          height={(w) => (w < 560 ? 330 : 400)}
          draw={(ctx, w, h) => {
            const p = plane(w, h);
            drawPlane(ctx, p);
            const span = [-4, 6];
            for (const s of [-1, 1]) drawWorldline(ctx, p, span.map((t) => onTrain(s as 1 | -1, t)), 'rgba(232,121,249,0.55)', 1.8);
            drawWorldline(ctx, p, span.map(mid), INK.mover, 2.5);
            drawWorldline(ctx, p, span.map((t) => ({ x: 0, t })), INK.home, 2.5);
            for (const e of [A, B]) for (const d of [-1, 1]) drawWorldline(ctx, p, [e, { x: e.x + d * 6, t: e.t + 6 }], INK.light, 1.4, [5, 4]);
            // The two "nows".
            drawWorldline(ctx, p, [{ x: -9, t: now }, { x: 9, t: now }], INK.home, 2, [9, 5]);
            const t0 = now / g;
            drawWorldline(ctx, p, [{ x: -9, t: t0 - 9 * beta }, { x: 9, t: t0 + 9 * beta }], INK.mover, 2, [9, 5]);
            drawEvent(ctx, p.px(A.x), p.py(A.t), 'A', INK.event, 'left');
            drawEvent(ctx, p.px(B.x), p.py(B.t), 'B');
          }}
          overlay={(w, h) => {
            const p = plane(w, h);
            return ([[-1, A, 'Bolt A, at the rear of the train'], [1, B, 'Bolt B, at the front of the train']] as const).map(([s, e, name]) => (
              <Grip key={s} x={p.px(e.x)} y={p.py(e.t)} colour={INK.event} size={18} name={name} value={`${fmt(e.t, 2)} seconds by the platform's clocks`} onMove={(_x, y) => setEnd(s, p.at(0, y).t)} onNudge={(dx, dy) => setEnd(s, e.t + (dx + dy) * 0.05)} />
            ));
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>platform and the person on it</Key>
          <Key colour={INK.mover}>train and its passenger</Key>
          <Key colour={INK.light} dashed>light from the bolts</Key>
          <Key colour={INK.home} dashed>now, for the platform</Key>
          <Key colour={INK.mover} dashed>now, for the train</Key>
        </Legend>
        <LabeledSlider label="Speed of the train" value={beta} min={0} max={0.9} step={0.01} displayValue={`${beta.toFixed(2)} c`} onValueChange={setBeta} />
        <LabeledSlider label="Time on the clocks" value={clamp(now, START, STOP)} min={START} max={STOP} step={0.01} displayValue={`${fmt(now, 2)} s`} onValueChange={(v) => { setNow(v); setRunning(false); }} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { setRear(0); setFront(0); }}>Strike together for the platform</ActionButton>
          <ActionButton
            onClick={() => {
              // Equal t − βx at both ends of a train that moves on by β for every second between the bolts.
              const d = clamp((beta * half) / (1 - beta * beta), 0, LIMIT);
              setRear(-d);
              setFront(d);
            }}
            disabled={(beta * half) / (1 - beta * beta) > LIMIT}
          >
            Strike together for the train
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(gapHome, 2)} s`} label="B minus A, by the platform’s clocks" />
          <DemoStat value={`${fmt(gapTrain, 2)} s`} label="B minus A, by the train’s clocks" />
        </div>
        <Callout>
          {beta < 0.005 ? (
            <>With the train standing still the two worlds agree about everything. Set it moving.</>
          ) : same(gapHome) && same(gapTrain) ? (
            <>At this low speed the two frames very nearly agree about what happens at once.</>
          ) : same(gapHome) ? (
            <>
              On the platform the bolts strike at the same moment. On the train the front bolt, B, strikes {fmt(-gapTrain, 2)} s earlier. The passenger meets its light first, knows both flashes came from equally far and at the same speed, and can only conclude that B struck first.
            </>
          ) : same(gapTrain) ? (
            <>
              Now they strike together for the train: its tilted line of now runs through both. On the platform A strikes {fmt(gapHome, 2)} s before B. The two flashes reach the passenger together, but not the person on the platform.
            </>
          ) : gapHome * gapTrain < 0 ? (
            <>
              The two worlds disagree about the order: {gapHome > 0 ? 'A' : 'B'} comes first on the platform and {gapTrain > 0 ? 'A' : 'B'} comes first on the train. No signal could get from one bolt to the other, so no cause is put after its effect.
            </>
          ) : (
            <>
              Both worlds say {gapHome > 0 ? 'A' : 'B'} struck first, by {fmt(Math.abs(gapHome), 2)} s and by {fmt(Math.abs(gapTrain), 2)} s. The passenger meets light from {Math.abs(firstForPassenger) < 0.02 ? 'both at once' : `${firstForPassenger < 0 ? 'A' : 'B'} first`}.
            </>
          )}
        </Callout>
      </DemoControls>
      <Keep name="rear" value={rear} min={-LIMIT} max={LIMIT} onRestore={setRear} />
      <Keep name="front" value={front} min={-LIMIT} max={LIMIT} onRestore={setFront} />
    </DemoFrame>
  );
}
