'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { ageBetween, boostLine, meetings } from '@/lib/relativity/diagrams';
import { boost, fromRapidity, gamma, makeTimelike, properTime, rapidity, ticksAlong, type Event2 } from '@/lib/relativity/minkowski';
import { yearlySignals } from '@/lib/relativity/trips';
import { arrow, BOLD, Callout, clamp, disc, drawCone, drawEvent, drawPlane, drawWorldline, fmt, INK, Key, label, LabeledSlider, Legend, makePlane, Stage } from '../shared/kit';

const COLOURS = [INK.home, INK.mover, INK.data, INK.exact];
const WHO = ['Blue', 'Pink', 'Red', 'Green'];
const TOP = 6;
type Scene = 'free' | 'twins' | 'barn' | 'signal';
const path = (...pts: [number, number][]): Event2[] => {
  const out: Event2[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, t0] = pts[i - 1];
    const [x1, t1] = pts[i];
    for (let k = i === 1 ? 0 : 1; k <= 12; k++) out.push({ x: x0 + ((x1 - x0) * k) / 12, t: t0 + ((t1 - t0) * k) / 12 });
  }
  return out;
};
const curve = (f: (t: number) => number, t0: number, t1: number): Event2[] => Array.from({ length: 49 }, (_, i) => t0 + ((t1 - t0) * i) / 48).map((t) => ({ x: f(t), t }));
const SCENES: Record<Scene, { lines: Event2[][]; signal?: [Event2, Event2] }> = {
  free: { lines: [curve((t) => -0.7 + 0.2 * Math.sin(t), 0.2, 5.6), curve((t) => -0.7 + 0.2 * Math.sin(t) + 1.05 * Math.sin((Math.PI * (t - 0.6)) / 4.6), 0.35, 5.45)] },
  twins: { lines: [path([0, 0.5], [0, 5.5]), path([0, 0.5], [1.9, 3], [0, 5.5])] },
  // A barn at rest, and a ladder at 0.6 c whose moving length equals the barn's.
  barn: { lines: [path([-0.8, 0], [-0.8, 6]), path([0.8, 0], [0.8, 6]), path([-2.6, 0], [1, 6]), path([-1, 0], [2.6, 6])] },
  signal: { lines: [path([-1.5, 0], [-1.5, 6]), path([1.5, 0], [1.5, 6])], signal: [{ x: -1.5, t: 2 }, { x: 1.5, t: 3 }] },
};

/** Draw lives freehand; nothing may outrun light; every clock ticks by its own proper time. */
export function WorldlineComposer() {
  const [scene, setScene] = useState<Scene>('free');
  const [lines, setLines] = useState(SCENES.free.lines);
  const [w1, setW] = useState(0);
  const [tool, setTool] = useState<'draw' | 'boost'>('draw');
  const [flashes, setFlashes] = useState(false);
  const [stroke, setStroke] = useState<Event2[] | null>(null);
  const [bent, setBent] = useState<number | null>(null);
  const beta = fromRapidity(w1);
  const signal = SCENES[scene].signal;
  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w / 6.6, h / (TOP + 0.4)), w / 2, h - 14);
  // Boost about the middle of the picture, so it does not slide away.
  const C: Event2 = { x: 0, t: TOP / 2 };
  const see = (e: Event2, b = beta) => {
    const q = boost({ x: e.x - C.x, t: e.t - C.t }, b);
    return { x: q.x + C.x, t: q.t + C.t };
  };
  const live = stroke ? makeTimelike(stroke).line : null;
  const pick = (s: Scene) => {
    setScene(s);
    setLines(SCENES[s].lines);
    setW(0);
    setBent(null);
    setTool(s === 'free' ? 'draw' : 'boost');
  };
  const full = lines.length >= COLOURS.length;
  const n = lines.length;
  const crossings = n >= 2 ? meetings(lines[n - 2], lines[n - 1]) : [];
  const pair = crossings.length >= 2 ? ([crossings[0], crossings[crossings.length - 1]] as const) : null;
  const ages = pair ? [ageBetween(lines[n - 2], pair[0].t, pair[1].t), ageBetween(lines[n - 1], pair[0].t, pair[1].t)] : null;
  const moved = Math.abs(beta) > 0.02;

  const message = () => {
    if (bent !== null && bent > 0.02) return <>{bent > 0.99 ? 'Your whole stroke went faster than light. No clock can do that, so it' : `${fmt(100 * bent, 0)}% of your stroke went faster than light. No clock can do that, so that part`} has been bent back to 0.96 c. {ages ? <>Even so, </> : null}{ages ? compare() : 'Steep lines are slow; the closer to 45°, the faster, and the wider its ticks are spaced on the page.'}</>;
    if (scene === 'signal' && signal && lines === SCENES.signal.lines) {
      const a = see(signal[0]);
      const b = see(signal[1]);
      return b.t < a.t - 0.01 ? (
        <>For someone moving at {fmt(beta, 2)} c the message arrives {fmt(a.t - b.t, 2)} s before it was sent. Anyone who could send at three times the speed of light could, with a moving friend, answer a letter before it was written.</>
      ) : (
        <>The dashed red arrow is a message at three times the speed of light. Nothing looks wrong yet. Drag the picture to {fmt(1 / 3, 2)} c or more, and look at which end is lower.</>
      );
    }
    if (scene === 'barn' && lines === SCENES.barn.lines)
      return moved ? (
        <>Follow a level line across the picture: that is one moment for someone moving at {fmt(beta, 2)} c. {beta > 0.55 ? 'The ladder now stands still, and at no moment does it fit: it is the barn that is short.' : 'The gap between red and green on that line is the ladder’s length for them; between blue and pink, the barn’s.'}</>
      ) : (
        <>Blue and pink are the doors of a barn. Red and green are the ends of a ladder at 0.6 c. At one moment, halfway up, the ladder just fits. Drag the picture to 0.6 c and look again.</>
      );
    if (ages) return compare();
    if (n >= 1) return <>{WHO[n - 1]} has aged {fmt(properTime(lines[n - 1]), 2)} s along the line drawn. {moved ? 'Dragging has changed the shape of the line, and not that number.' : 'Draw another line that leaves this one and comes back to it.'}</>;
    return <>Draw a line upwards: a life, told from bottom to top.</>;
  };
  const compare = () => {
    if (!ages || !pair) return null;
    const [a, b] = ages;
    const [A, B] = [WHO[n - 2], WHO[n - 1]];
    if (Math.abs(a - b) < 0.005) return <>{A} and {B} meet twice and have aged alike, {fmt(a, 2)} s.</>;
    return (
      <>
        {A} and {B} meet {crossings.length === 2 ? 'twice' : `${crossings.length} times`}. Between the first meeting and the last, {A} ages {fmt(a, 2)} s and {B} {fmt(b, 2)} s. {a > b ? A : B} took the straighter path and is {fmt(Math.abs(a - b), 2)} s older. {moved ? 'You are looking from a frame at ' + fmt(beta, 2) + ' c, and the numbers have not moved.' : 'Drag the whole picture into another frame: the ages will not change.'}
      </>
    );
  };

  return (
    <DemoFrame>
      <Stage
        label="A spacetime diagram to draw on, with clocks ticking along each world line"
        height={(w) => (w < 560 ? 390 : 520)}
        draw={(ctx, w, h) => {
          const p = plane(w, h);
          drawPlane(ctx, p);
          drawCone(ctx, p, C, { width: 1, colour: 'rgba(253,224,71,0.4)' });
          const named: { x: number; y: number }[] = [];
          const drawLife = (home: readonly Event2[], colour: string, name: string) => {
            const pts = boostLine(home.map((e) => ({ x: e.x - C.x, t: e.t - C.t })), beta).map((e) => ({ x: e.x + C.x, t: e.t + C.t }));
            drawWorldline(ctx, p, pts, colour, 3);
            ticksAlong(home, 0.5).forEach((e, i) => {
              const q = see(e);
              disc(ctx, p.px(q.x), p.py(q.t), i % 2 ? 5 : 3, i % 2 ? colour : INK.event);
            });
            const end = pts[pts.length - 1];
            if (end) {
              const at = { x: clamp(p.px(end.x), 46, w - 46), y: clamp(p.py(end.t) - 13, 26, h - 10) };
              // Lives that end close together: write their names side by side.
              const near = named.find((o) => Math.abs(o.x - at.x) < 92 && Math.abs(o.y - at.y) < 16);
              if (near) at.x = near.x + (at.x >= near.x && near.x + 92 < w - 46 || near.x - 92 < 46 ? 92 : -92);
              named.push(at);
              label(ctx, `${name} ${fmt(properTime(home), 2)} s`, at.x, at.y, colour, 'center', BOLD);
            }
          };
          if (flashes && n >= 2)
            for (const s of yearlySignals(lines[n - 2], lines[n - 1], 0.5)) drawWorldline(ctx, p, [see(s.sent), see(s.got)], INK.light, 1.3);
          lines.forEach((l, i) => drawLife(l, COLOURS[i], WHO[i]));
          if (signal) {
            const [a, b] = signal.map((e) => see(e));
            arrow(ctx, p.px(a.x), p.py(a.t), p.px(b.x), p.py(b.t), INK.data, 3, 13);
            label(ctx, 'message at 3c', (p.px(a.x) + p.px(b.x)) / 2, (p.py(a.t) + p.py(b.t)) / 2 - 16, INK.data, 'center', BOLD);
          }
          if (live && live.length > 1) {
            drawWorldline(ctx, p, stroke!, 'rgba(248,250,252,0.25)', 2, [3, 4]);
            drawWorldline(ctx, p, live, COLOURS[Math.min(n, 3)], 3);
          }
          crossings.forEach((e) => {
            const q = see(e);
            drawEvent(ctx, p.px(q.x), p.py(q.t));
          });
          label(ctx, `frame: ${fmt(beta, 2)} c`, 8, 14, moved ? INK.mover : INK.dim, 'left', BOLD);
        }}
        pointer={{
          start: (x, y, w, h) => {
            if (tool === 'boost') return { x, w0: w1, last: { x: 0, t: 0 } };
            if (full) return null;
            const e = plane(w, h).at(x, y);
            setStroke([e]);
            return { x, w0: 0, last: { x, t: y } };
          },
          move: (x, y, s, w, h) => {
            if (tool === 'boost') {
              setW(clamp(s.w0 - ((x - s.x) / w) * 3.2, -1.6, 1.6));
              return;
            }
            if (Math.hypot(x - s.last.x, y - s.last.t) < 4) return;
            s.last = { x, t: y };
            const e = plane(w, h).at(clamp(x, 4, w - 4), clamp(y, 4, h - 4));
            setStroke((v) => (v ? [...v, e] : [e]));
          },
          end: () => {
            if (!stroke) return;
            const made = makeTimelike(stroke);
            setStroke(null);
            if (made.line.length < 4 || made.line[made.line.length - 1].t - made.line[0].t < 0.4) return;
            const home = made.line.map((e) => see(e, -beta));
            setLines((v) => [...v, home].slice(0, COLOURS.length));
            setBent(made.bent);
          },
        }}
        onKeyDown={(e) => {
          const d = { ArrowRight: -1, ArrowLeft: 1 }[e.key];
          if (!d) return;
          e.preventDefault();
          setW((v) => clamp(v + 0.05 * d, -1.6, 1.6));
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.event} dot>every half second on that line’s own clock</Key>
          <Key colour={INK.light} dashed>speed of light</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Start from" value={scene} onValueChange={pick} options={[{ value: 'free', label: 'Two lives' }, { value: 'twins', label: 'Twins' }, { value: 'barn', label: 'Ladder and barn' }, { value: 'signal', label: 'A forbidden signal' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Dragging the picture" value={tool} onValueChange={setTool} options={[{ value: 'draw', label: 'Draw a line' }, { value: 'boost', label: 'Drag to change frame' }]} />
          <ActionButton disabled={n === 0} onClick={() => { setLines(lines.slice(0, -1)); setBent(null); }}>Undo a line</ActionButton>
          <ActionButton disabled={n === 0} onClick={() => { setLines([]); setBent(null); }}>Clear</ActionButton>
          <ToggleButton aria-label="Show flashes of light between the last two lines" pressed={flashes} onPressedChange={setFlashes}>Flashes</ToggleButton>
        </div>
        <LabeledSlider label="Speed of the frame you look from" value={Math.round(100 * beta) / 100} min={-0.92} max={0.92} step={0.01} displayValue={`${fmt(beta, 2)} c`} onValueChange={(v) => setW(rapidity(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ages ? `${fmt(ages[0], 2)} s` : '–'} label={ages ? `${WHO[n - 2]}, first to last meeting` : 'two lines that meet twice can be compared'} />
          <DemoStat value={ages ? `${fmt(ages[1], 2)} s` : '–'} label={ages ? `${WHO[n - 1]}, first to last meeting` : 'draw a loop to fill these in'} />
          <DemoStat value={fmt(gamma(beta), 2)} label="γ of the frame you look from" />
        </div>
        <Callout>
          {full && tool === 'draw' ? <>Four lines fill the page: undo one to draw again. </> : null}
          {message()}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
