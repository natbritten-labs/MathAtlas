'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { boost, gamma, measuredIn, type Event2 } from '@/lib/relativity/minkowski';
import { crushed, partAt, rearEnters, type Ladder } from '@/lib/relativity/paradoxes';
import { BOLD, Callout, clamp, drawEvent, drawPlane, drawWorldline, fmt, INK, Key, label, LabeledSlider, Legend, line, makePlane, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const PARTS = 16;
const FROM = -3.4;
const TO = 2.6;

/** A ladder too long for its barn, in the barn's world and in its own, with doors that open or do not. */
export function LadderBarnDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(0.7);
  const [length, setLength] = useState(2);
  const [far, setFar] = useState<'opens' | 'shut'>('opens');
  const [now, setNow] = useState(-0.1);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setNow((v) => (v > TO ? FROM : v + 0.65 * dt)), running, box);
  const l: Ladder = { length, width: 1.5, beta, crash: far === 'shut' };
  const g = gamma(beta);
  const F: Event2 = { x: 0, t: 0 };
  const R = rearEnters(l);
  const short = length / g;
  const fits = short <= l.width + 1e-9;
  const Rl = Number.isFinite(R.t) ? boost(R, beta) : null;
  const squash = crushed(l);
  const squashFits = squash <= l.width;

  const world = (f: number) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const u = Math.min(w / 5.2, 120);
    const c = f === 0 ? w * 0.5 + 0.75 * u : w * 0.5 + (length / 2) * u;
    const X = (x: number) => c + x * u;
    const floor = h - 30;
    const near = measuredIn(f, now, -l.width, 0);
    const farDoor = measuredIn(f, now, 0, 0);
    const [x0, x1] = [X(near.x), X(farDoor.x)];
    line(ctx, 0, floor, w, floor, INK.axis);
    ctx.fillStyle = INK.homeSoft;
    ctx.fillRect(x0, floor - 74, x1 - x0, 74);
    polyline(ctx, [[x0 - 5, floor - 72], [(x0 + x1) / 2, floor - 104], [x1 + 5, floor - 72]], INK.home, 3);
    // A door: down when shut, folded up under the roof when open.
    const door = (x: number, shut: boolean) => (shut ? line(ctx, x, floor - 72, x, floor, INK.home, 5) : line(ctx, x, floor - 72, x, floor - 58, INK.home, 5));
    door(x0, near.here.t >= R.t);
    door(x1, l.crash || farDoor.here.t < F.t);
    const pts = Array.from({ length: PARTS + 1 }, (_, i) => partAt(l, i / PARTS, f, now));
    for (let i = 0; i < PARTS; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const colour = a.stopped && b.stopped ? INK.data : INK.mover;
      line(ctx, X(a.x), floor - 24, X(b.x), floor - 24, colour, 3);
      line(ctx, X(a.x), floor - 38, X(b.x), floor - 38, colour, 3);
      line(ctx, X(a.x), floor - 38, X(a.x), floor - 24, colour, 2);
    }
    line(ctx, X(pts[PARTS].x), floor - 38, X(pts[PARTS].x), floor - 24, INK.mover, 2);
    const long = Math.abs(pts[0].x - pts[PARTS].x);
    label(ctx, `ladder ${fmt(long, 2)}, barn ${fmt(Math.abs(farDoor.x - near.x), 2)}`, w / 2, h - 11, INK.text, 'center', SMALL);
    const inside = near.here.t >= R.t && (l.crash || farDoor.here.t < F.t);
    if (inside) label(ctx, 'both doors shut, ladder inside', w / 2, 13, INK.exact, 'center', BOLD);
  };
  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w / 6.2, h / 4.6), w * 0.55, h * 0.55);

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="As measured in the barn" tone={INK.home}>
            <Stage label="The barn at rest and the ladder flying through it" height={() => 175} draw={world(0)} />
          </Panel>
          <Panel title="As measured on the ladder" tone={INK.mover}>
            <Stage label="The ladder at rest and the barn flying over it" height={() => 175} draw={world(beta)} />
          </Panel>
        </Pair>
        <Stage
          label="Spacetime diagram of the doors and the ladder's ends"
          height={(w) => (w < 560 ? 300 : 370)}
          draw={(ctx, w, h) => {
            const p = plane(w, h);
            drawPlane(ctx, p);
            const S = 8;
            ctx.fillStyle = INK.homeSoft;
            ctx.fillRect(p.px(-l.width), 0, l.width * p.unit, h);
            for (const x of [-l.width, 0]) drawWorldline(ctx, p, [{ x, t: -S }, { x, t: S }], INK.home, 2);
            for (let i = 0; i <= PARTS; i++) {
              const s = i / PARTS;
              const x0 = -s * short;
              const edge = i === 0 || i === PARTS;
              const stop = l.crash ? { x: -(s * length) / (g * (1 + beta)), t: (s * length) / (g * (1 + beta)) } : null;
              const colour = edge ? INK.mover : 'rgba(232,121,249,0.22)';
              if (stop) drawWorldline(ctx, p, [{ x: x0 - beta * S, t: -S }, stop, { x: stop.x, t: S }], colour, edge ? 2.6 : 1.2);
              else drawWorldline(ctx, p, [{ x: x0 - beta * S, t: -S }, { x: x0 + beta * S, t: S }], colour, edge ? 2.6 : 1.2);
            }
            if (l.crash) {
              const t = length / (g * (1 + beta));
              drawWorldline(ctx, p, [F, { x: -t, t }], INK.light, 2, [6, 4]);
            }
            drawWorldline(ctx, p, [{ x: -S, t: now }, { x: S, t: now }], INK.home, 1.8, [9, 5]);
            drawWorldline(ctx, p, [{ x: -S, t: now / g - beta * S }, { x: S, t: now / g + beta * S }], INK.mover, 1.8, [9, 5]);
            drawEvent(ctx, p.px(0), p.py(0), l.crash ? 'front hits' : 'far door opens');
            if (Number.isFinite(R.t)) drawEvent(ctx, p.px(R.x), p.py(clamp(R.t, -4, 4)), 'near door shuts', INK.event, 'left');
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>barn, 1.5 wide at rest</Key>
          <Key colour={INK.mover}>ladder</Key>
          {l.crash && <Key colour={INK.data}>parts that have stopped</Key>}
          {l.crash && <Key colour={INK.light} dashed>the news, at the speed of light</Key>}
          <Key colour={INK.home} dashed>now, in the barn</Key>
          <Key colour={INK.mover} dashed>now, on the ladder</Key>
        </Legend>
        <OptionGroup aria-label="The far door" value={far} onValueChange={setFar} options={[{ value: 'opens', label: 'Far door opens in time' }, { value: 'shut', label: 'Far door stays shut' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of the ladder" value={beta} min={0.05} max={0.95} step={0.01} displayValue={`${fmt(beta, 2)} c`} onValueChange={setBeta} />
          <LabeledSlider label="Length of the ladder at rest" value={length} min={1} max={3.5} step={0.05} displayValue={fmt(length, 2)} onValueChange={setLength} />
        </div>
        <LabeledSlider label="Time on the clocks" value={clamp(now, FROM, TO)} min={FROM} max={TO} step={0.01} displayValue={fmt(now, 2)} onValueChange={(v) => { setNow(v); setRunning(false); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(short, 2)} label="moving ladder, for the barn" />
          <DemoStat value={fmt(l.width / g, 2)} label="moving barn, for the ladder" />
          <DemoStat value={Number.isFinite(R.t) ? fmt(Math.abs(R.t), 2) : 'never'} label={`near door shuts this long ${R.t > 0 ? 'after' : 'before'} the front ${l.crash ? 'hits' : 'gets out'}, in the barn`} />
          <DemoStat value={Rl ? fmt(Math.abs(Rl.t), 2) : 'never'} label={Rl ? `this long ${Rl.t > 0 ? 'after' : 'before'} it, on the ladder` : 'on the ladder'} tone="fuchsia" />
        </div>
        <Callout>
          {far === 'opens' ? (
            fits ? (
              length <= l.width ? (
                <>This ladder is no longer than the barn even at rest. Both sides may agree that it fits. Make it longer.</>
              ) : (
                <>
                  In the barn, the near door shuts {fmt(-R.t, 2)} before the far one opens, with the whole ladder inside. On the ladder, {Rl!.t > 0 ? `the far door opens first, and the near door shuts ${fmt(Rl!.t, 2)} later. The ladder is never enclosed` : 'the order is the same'}. Same two events, no contradiction: “inside” means both ends at one moment.
                </>
              )
            ) : (
              <>At {fmt(beta, 2)} c the ladder is still {fmt(short - l.width, 2)} too long even in the barn. Go faster until it fits.</>
            )
          ) : squashFits ? (
            <>
              The front stops dead. The rear cannot know, and flies on until the news reaches it, by which time the ladder is squeezed to {fmt(squash, 2)}. {fits ? 'Now both sides agree that it ends up inside.' : `So it does end up inside, though even contracted to ${fmt(short, 2)} it was too long.`} A perfectly rigid ladder would have to send news faster than light.
            </>
          ) : (
            <>The front stops dead, and the rear flies on until it hears. Even so the ladder is only squeezed to {fmt(squash, 2)}, and its tail stays outside. More speed would fix that.</>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
