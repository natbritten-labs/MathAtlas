'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { CROWD_LIMIT, CROWD_STEP, WHOLE_PLANE, type PlaneView } from '@/lib/chaos/pendulums';
import { Callout, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, line, Pair, Panel, polyline, Stage, useRunning, useSimLoop } from '../shared/kit';
import { makeEngine, type Engine } from './engine';

/** Below this width, neighbouring pixels would start from the same single-precision number. */
const NARROWEST = 0.004;
const deg = (v: number) => `${fmt((v * 180) / Math.PI, Math.abs(v) < 10 ? 1 : 0)}°`;
type Spot = [number, number];
/** A square of double pendulums, all let go at the same moment. Touch one to see it swing. */
export function MillionPendulumsDemo() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [{ side, card }, setKind] = useState({ side: 0, card: false });
  const [view, setView] = useState<PlaneView>(WHOLE_PLANE);
  const [t, setT] = useState(0);
  const [aim, setAim] = useState(4);
  const [playing, setPlaying] = useRunning();
  const [pick, setPick] = useState<Spot>([0.86, 0.7]);
  const [two, setTwo] = useState<ArrayLike<number>[]>([]);
  const trails = useRef<Spot[][]>([[], []]);
  const clock = useRef(0);
  const target = useRef(4);
  const look = useCallback(() => {
    const e = engine.current;
    if (!e) return;
    e.paint();
    const [i, j] = [Math.min(e.side - 2, Math.floor(pick[0] * e.side)), Math.min(e.side - 1, Math.floor(pick[1] * e.side))];
    const states = [e.read(i, j), e.read(i + 1, j)];
    states.forEach((s, k) => {
      const at: Spot = [Math.sin(s[0]) + Math.sin(s[1]), Math.cos(s[0]) + Math.cos(s[1])];
      const trail = trails.current[k];
      if (Number.isFinite(at[0]) && Number.isFinite(at[1])) trail.push(at);
      if (trail.length > 90) trail.shift();
    });
    setTwo(states);
  }, [pick]);
  const looking = useRef(look);
  looking.current = look;
  const restart = useCallback((v: PlaneView) => {
    engine.current?.release(v);
    clock.current = 0;
    trails.current = [[], []];
    setT(0);
  }, []);
  useEffect(() => {
    if (!canvas.current) return;
    let live = true;
    const start = (allowed?: boolean) => {
      const e = makeEngine(canvas.current!, () => live && start(false), allowed);
      engine.current = e;
      if (!e) return;
      setKind({ side: e.side, card: e.card });
      setView(WHOLE_PLANE);
      restart(WHOLE_PLANE);
    };
    // The page is shown first; trying out the card may take a moment.
    const timer = setTimeout(start, 40);
    return () => {
      live = false;
      clearTimeout(timer);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [restart]);
  const place = (x: number, y: number) => {
    trails.current = [[], []];
    setPick([clamp(x, 0, 0.998), clamp(y, 0, 0.999)]);
  };
  useEffect(() => looking.current(), [pick, view, side]);
  // Runs in time with the clock while playing; hurries to the chosen moment otherwise.
  useSimLoop((dt) => {
    const e = engine.current;
    if (!e) return;
    const goal = playing ? Math.min(CROWD_LIMIT, clock.current + dt) : target.current;
    const steps = Math.min(e.most, Math.round((goal - clock.current) / CROWD_STEP));
    if (steps < 1) {
      if (playing && clock.current >= CROWD_LIMIT - CROWD_STEP) setPlaying(false);
      return;
    }
    e.step(steps);
    clock.current += steps * CROWD_STEP;
    if (playing) target.current = clock.current;
    look();
    setT(clock.current);
    if (playing) setAim(clock.current);
  }, true, box);
  const zoom = (k: number) => {
    const span = clamp(view.span * k, NARROWEST, WHOLE_PLANE.span);
    const next = span >= WHOLE_PLANE.span ? WHOLE_PLANE : { x: view.x + (pick[0] - 0.5) * (view.span - span), y: view.y + (pick[1] - 0.5) * (view.span - span), span };
    setView(next);
    if (k >= 1) setPick([0.5, 0.5]);
    restart(next);
  };
  const jump = (to: number) => {
    setPlaying(false);
    setAim(to);
    target.current = to;
    if (to < clock.current) restart(view);
  };
  const at = (e: { clientX: number; clientY: number }): Spot => {
    const r = canvas.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
  };
  const drag = useSinglePointerDrag<object, HTMLCanvasElement>({ onStart: (e) => { place(...at(e)); return {}; }, onMove: (e) => place(...at(e)) });
  const [a0, b0] = [view.x + (pick[0] - 0.5) * view.span, view.y + (pick[1] - 0.5) * view.span];
  const gap = side ? view.span / side : 0;
  const hands = two.map((s) => ({ x1: Math.sin(s[0]), y1: Math.cos(s[0]), x2: Math.sin(s[0]) + Math.sin(s[1]), y2: Math.cos(s[0]) + Math.cos(s[1]) }));
  const parted = hands.length === 2 ? Math.hypot(hands[0].x2 - hands[1].x2, hands[0].y2 - hands[1].y2) : 0;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={side ? `${(side * side).toLocaleString('en-GB')} pendulums, let go ${fmt(t, 1)} s ago` : 'Finding out how many pendulums this device can manage …'}>
            <div className="p-3 pt-1">
              <div className="relative mx-auto aspect-square w-full max-w-[460px]">
                <canvas
                  ref={canvas}
                  tabIndex={0}
                  role="img"
                  aria-label="Every point is one double pendulum: across, the angle of its upper arm at release; up, the angle of its lower arm. Arrow keys move the marker."
                  className="absolute inset-0 block h-full w-full cursor-crosshair rounded outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{ touchAction: 'pinch-zoom' }}
                  onKeyDown={(e) => {
                    const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
                    if (!d) return;
                    e.preventDefault();
                    place(pick[0] + d[0] * (e.shiftKey ? 0.05 : 0.01), pick[1] + d[1] * (e.shiftKey ? 0.05 : 0.01));
                  }}
                  {...drag}
                />
                <span aria-hidden className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,0.6)]" style={{ left: `${100 * pick[0]}%`, top: `${100 * (1 - pick[1])}%` }} />
              </div>
              <p className="mt-1 text-center text-[11px]" style={{ color: INK.dim }}>across: upper arm at release, up: lower arm</p>
            </div>
          </Panel>
          <Panel title={`The marked one, let go at ${deg(a0)} and ${deg(b0)}, and its neighbour`}>
            <Stage
              label="The marked pendulum and the one next to it"
              height={(w) => clamp(w * 0.9, 280, 460)}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) / 4.4;
                const [cx, cy] = [w / 2, h / 2];
                const colours = [INK.one, INK.two];
                line(ctx, cx - 2.1 * R, cy, cx + 2.1 * R, cy, INK.grid);
                for (const k of [1, 0]) {
                  polyline(ctx, trails.current[k].map(([x, y]) => [cx + R * x, cy + R * y] as [number, number]), k ? 'rgba(253, 224, 71, 0.35)' : 'rgba(232, 121, 249, 0.45)', 1.6);
                  const q = hands[k];
                  if (!q || !Number.isFinite(q.x2)) continue;
                  polyline(ctx, [[cx, cy], [cx + R * q.x1, cy + R * q.y1], [cx + R * q.x2, cy + R * q.y2]], colours[k], k ? 2.4 : 4, k ? [6, 4] : []);
                  disc(ctx, cx + R * q.x1, cy + R * q.y1, k ? 5 : 7, colours[k]);
                  disc(ctx, cx + R * q.x2, cy + R * q.y2, k ? 5 : 7, colours[k]);
                }
                disc(ctx, cx, cy, 3.5, INK.text);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the marked pendulum</Key>
          <Key colour={INK.two} dashed>the next one to the right, {gap ? deg(gap).replace('0.0°', `${fmt((gap * 180) / Math.PI, 5)}°`) : '…'} away</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { if (!playing && clock.current >= CROWD_LIMIT - 0.1) restart(view); setPlaying(!playing); }} primary={!playing}>{playing ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton onClick={() => { restart(view); target.current = 0; setAim(0); setPlaying(true); }}>Let go again</ActionButton>
          <ActionButton onClick={() => zoom(0.25)} disabled={view.span <= NARROWEST * 1.01}>Zoom in on the mark</ActionButton>
          <ActionButton onClick={() => zoom(4)} disabled={view.span >= WHOLE_PLANE.span}>Zoom out</ActionButton>
        </div>
        <LabeledSlider label="Seconds since release" value={aim} min={0} max={CROWD_LIMIT} step={0.5} displayValue={`${fmt(aim, 1)} s`} onValueChange={jump} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`×${fmt(WHOLE_PLANE.span / view.span, 0)}`} label="magnification" />
          <DemoStat value={`${fmt(parted, 2)} m`} label="between the two lower weights" />
        </div>
        <Callout>
          {t < 0.3
            ? 'At the moment of release the picture is smooth: neighbours do nearly the same thing.'
            : parted > 0.5
              ? `These two were let go almost alike, and after ${fmt(t, 1)} seconds they are ${fmt(parted, 1)} m apart. Where the colours are ground to dust, this happens between nearly all neighbours.`
              : `At ${fmt(t, 1)} seconds the lower weights of these two are ${fmt(100 * parted, 1)} cm apart. In the smooth regions neighbours stay together for a long time; in the dust they soon part for good.`}
          {t > 15 ? ' By now the dusty parts have used up the seven digits of the arithmetic, so there the picture shows what kind of thing happens and not the true colour of each point.' : ''}
        </Callout>
        <DemoNote>{card ? `Every point is computed on your graphics card in single precision.${side < 1000 ? ' There are fewer than a million, because this card would be too slow for that.' : ''}` : side ? 'This browser gives no access to a suitable graphics card, so the processor follows 16,384 pendulums instead of a million.' : 'Preparing the pendulums.'} Two arms of one metre with equal weights at the joints, no friction. Hue shows the lower arm, lightness the upper one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
