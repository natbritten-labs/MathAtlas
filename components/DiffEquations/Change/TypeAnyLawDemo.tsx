'use client';

import { useMemo, useRef, useState } from 'react';
import { fateOf, pathFrom, readPlanar, readSlope, restPoints, type Box, type Law2, type Rest } from '@/lib/diff-equations/plane';
import { curve1, stillPoints } from '@/lib/diff-equations/one';
import { Flow, strokes } from '../shared/flow';
import { ActionButton, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, disc, fmt, HOLDS, INK, Keep, Key, label, LabeledSlider, layout, Legend, OptionGroup, PlayButtons, restMark, RestKeys, Row, Sliders, Stage, TextField, ToggleButton, useRunning, useSimLoop, type Axes } from '../shared/kit';

const ONE = [
  { name: 'Growth with a limit', f: 'y*(1 - y/2)', at: [0, 0.1] },
  { name: 'Coffee cooling', f: '-(y - 1)/2', at: [0, 2.8] },
  { name: 'A tide', f: 'cos(t) - y/4', at: [0, -2] },
  { name: 'Blow-up', f: 'y^2 - t/4', at: [0, 0.6] },
  { name: 'Two homes', f: 'y - y^3', at: [0, 0.05] },
] as const;
const TWO = [
  { name: 'A flower of loops', f: 'y - x*y/2', g: 'x*(y^2/6 + 1/2) - x^2/2', at: [1, 1] },
  { name: 'Pendulum', f: 'y', g: '-sin(x) - y/8', at: [-3, 2.6] },
  { name: 'A pulse that never stops', f: 'y', g: '(1 - x^2)*y - x', at: [0.3, 0.1] },
  { name: 'Four whirls', f: 'sin(y)', g: 'sin(x)', at: [1, 2.4] },
  { name: 'Two magnets', f: 'y', g: 'x - x^3 - y/5', at: [-2, 2.2] },
] as const;
const TIME = 10;

/** Any law that can be typed, as a living field with a path to start anywhere. */
export function TypeAnyLawDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<'one' | 'two'>('two');
  const [slope, setSlope] = useState<string>(ONE[0].f);
  const [pair, setPair] = useState<[string, string]>([TWO[4].f, TWO[4].g]);
  const [half, setHalf] = useState(3);
  const [start, setStart] = useState<[number, number]>([TWO[4].at[0], TWO[4].at[1]]);
  const [past, setPast] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(2200);
  useSimLoop(() => tick((n) => (n + 1) % 1e6), running, box);

  const one = useMemo(() => readSlope(slope), [slope]);
  const two = useMemo(() => readPlanar(...pair), [pair]);
  const lastOne = useRef(readSlope(ONE[0].f).value!);
  const lastTwo = useRef(readPlanar(TWO[4].f, TWO[4].g).value!);
  if (one.value) lastOne.current = one.value;
  if (two.value) lastTwo.current = two.value;
  const [f, planar] = [lastOne.current, lastTwo.current];
  // The last formula that could be read stays on the screen while a new one is being typed.
  const shown = kind === 'one' ? f : planar;
  const look = useRef({ of: shown, n: 0 });
  if (look.current.of !== shown) look.current = { of: shown, n: look.current.n + 1 };

  const view: Box = useMemo(() => (kind === 'one' ? { x0: 0, x1: TIME, y0: -half, y1: half } : { x0: -half, x1: half, y0: -half, y1: half }), [kind, half]);
  const law: Law2 = useMemo(() => (kind === 'one' ? (t, y) => [1, f.f(t, y)] : planar.law), [kind, f, planar]);
  const [x, y] = [clamp(start[0], view.x0, view.x1), clamp(start[1], view.y0, view.y1)];

  const found = useMemo(() => (kind === 'two' ? restPoints(planar, view) : { points: [] as Rest[], crowded: false }), [kind, planar, view]);
  const levels = useMemo(() => {
    if (kind !== 'one' || !f.steady) return [];
    const values = Float64Array.from({ length: 1201 }, (_, i) => f.f(0, -half + (2 * half * i) / 1200));
    return stillPoints(values, -half, half).filter((s) => Math.abs(f.f(0, s.y)) < 0.05 * Math.max(1, half));
  }, [kind, f, half]);
  const path = useMemo((): (readonly [number, number])[] => {
    const wide = { x0: view.x0 - half, x1: view.x1 + half, y0: view.y0 - half, y1: view.y1 + half };
    return kind === 'one' ? curve1(f.f, x, y, TIME, 4 * half) : pathFrom(planar.law, x, y, 80, wide, 9000);
  }, [kind, f, planar, x, y, view, half]);
  const before = useMemo((): (readonly [number, number])[] => {
    if (!past) return [];
    const wide = { x0: view.x0 - half, x1: view.x1 + half, y0: view.y0 - half, y1: view.y1 + half };
    return kind === 'one' ? curve1(f.f, x, y, 0, 4 * half) : pathFrom((a, b) => { const [p, q] = planar.law(a, b); return [-p, -q]; }, x, y, 40, wide, 5000);
  }, [past, kind, f, planar, x, y, view, half]);
  const ticks = half <= 1.5 ? [-1, 0, 1] : half <= 3.5 ? [-3, -2, -1, 0, 1, 2, 3] : half <= 7 ? [-6, -4, -2, 0, 2, 4, 6] : [-10, -5, 0, 5, 10];
  const axes: Axes = { x: [view.x0, view.x1], y: [view.y0, view.y1], xTicks: kind === 'one' ? [0, 2, 4, 6, 8, 10] : ticks, yTicks: ticks, xName: kind === 'one' ? 'time t' : 'x', yName: 'y', left: 30, right: 10, top: 22, bottom: 34 };
  const height = (w: number) => (kind === 'one' ? clamp(w * 0.62, 300, 460) : Math.min(w - 40 + 56, 560));
  const move = (px: number, py: number, w: number, h: number) => {
    const p = layout(w, h, axes);
    setStart([p.atX(px), p.atY(py)]);
  };

  const say = (() => {
    if (kind === 'one') {
      const end = path.at(-1)!;
      const from = `From y = ${fmt(y, 2)} at time ${fmt(x, 1)}`;
      if (end[0] < TIME - 1e-6) return `${from} the solution runs off the scale near time ${fmt(end[0], 2)}. Whether it really becomes infinite there, or is only very large, a picture cannot tell. The page on forks can.`;
      const home = levels.find((s) => s.kind !== 'unstable' && Math.abs(s.y - end[1]) < 0.01 * half);
      if (home) return `${from} the solution settles at y = ${fmt(home.y, 2)}. The law is zero there, so nothing pushes it on. One number and one rule have fixed everything after the start.`;
      return `${from} the law leaves only one way forward, and at time ${TIME} it arrives at y = ${fmt(end[1], 2)}. Move the start a little and see whether the end moves a little too.`;
    }
    const fate = fateOf(path, view);
    const end = path.at(-1)!;
    const near = found.points.find((p) => Math.hypot(p.x - end[0], p.y - end[1]) < 0.02 * half);
    const from = `The path from (${fmt(x, 2)}, ${fmt(y, 2)})`;
    if (fate === 'rests') return near ? `${from} comes to rest at (${fmt(near.x, 2)}, ${fmt(near.y, 2)}).` : `${from} has all but stopped at (${fmt(end[0], 2)}, ${fmt(end[1], 2)}).`;
    if (fate === 'loops') return `${from} comes back to where it began, as closely as the solver can tell. If it does so exactly, it must repeat for ever, since the law has no memory of the first round.`;
    if (fate === 'joins a loop') return `${from} ends up going round the same loop again and again. Start it from other places: do they join the same loop?`;
    if (fate === 'leaves') return `${from} leaves the picture. Zoom out to follow it further.`;
    return `${from} is still under way after 80 units of time and has neither come to rest nor closed up.`;
  })();
  const unsure = found.points.some((p) => !p.sure);
  const pick = (i: number) => {
    if (kind === 'one') {
      setSlope(ONE[i].f);
      setStart([ONE[i].at[0], ONE[i].at[1]]);
      setHalf(3);
    } else {
      setPair([TWO[i].f, TWO[i].g]);
      setStart([TWO[i].at[0], TWO[i].at[1]]);
      setHalf(i === 3 ? 6 : i === 0 ? 4 : i === 1 ? 5 : 3);
    }
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`The flow of ${kind === 'one' ? `y′ = ${slope}` : `x′ = ${pair[0]}, y′ = ${pair[1]}`}, with one path from the point you set. Arrow keys move the start.`}
          height={height}
          onKeyDown={(e) => {
            const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
            if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            setStart([clamp(x + (d[0] * (view.x1 - view.x0)) / 50, view.x0, view.x1), clamp(y + (d[1] * half) / 25, view.y0, view.y1)]);
          }}
          pointer={{ start: (px, py, w, h) => (move(px, py, w, h), {}), move: (px, py, _s, w, h) => move(px, py, w, h) }}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, axes);
            flow.current!.show(`${kind}${look.current.n}|${half}|${w}`, law, view);
            flow.current!.draw(ctx, c, law, view, running);
            if (kind === 'one') strokes(ctx, c, law, view, w < 500 ? 26 : 32);
            for (const s of levels) c.level(s.y, s.kind === 'stable' ? INK.good : INK.warn, s.kind === 'stable' ? [] : [6, 5], 1.8);
            c.curve(before, INK.path, 1.6, [3, 5]);
            c.curve(path, INK.path, 2.8);
            c.inside(() => found.points.forEach((p) => restMark(ctx, c.X(p.x), c.Y(p.y), p.kind)));
            disc(ctx, c.X(x), c.Y(y), 7, INK.background);
            disc(ctx, c.X(x), c.Y(y), 5.5, INK.start);
            if (kind === 'one' ? one.error : two.error) label(ctx, 'still showing the last law that could be read', w - 12, 13, INK.warn, 'right', BOLD);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>your start</Key>
          <Key colour={INK.path}>where it goes</Key>
          {kind === 'two' ? <RestKeys /> : levels.length ? <><Key colour={INK.good}>a level that holds</Key><Key colour={INK.warn} dashed>one that does not</Key></> : null}
        </Legend>
        <Row>
          <OptionGroup aria-label="Kind of law" options={[{ value: 'one', label: 'One quantity in time' }, { value: 'two', label: 'Two quantities at once' }]} value={kind} onValueChange={(v) => {
            setKind(v);
            setStart(v === 'one' ? [0, 0.1] : [-2, 2.2]);
            setHalf(3);
          }} />
        </Row>
        {kind === 'one' ? (
          <TextField label="y′ = (use t and y)" value={slope} onChange={setSlope} problem={one.error} max={60} mono />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="x′ = (use x and y)" value={pair[0]} onChange={(v) => setPair([v, pair[1]])} problem={two.which === 0 ? two.error : null} max={60} mono />
            <TextField label="y′ = (use x and y)" value={pair[1]} onChange={(v) => setPair([pair[0], v])} problem={two.which === 1 ? two.error : null} max={60} mono />
          </div>
        )}
        <Row>
          {(kind === 'one' ? ONE : TWO).map((p, i) => <ActionButton key={p.name} onClick={() => pick(i)}>{p.name}</ActionButton>)}
        </Row>
        <Sliders>
          <LabeledSlider label="Zoom: the picture reaches from −h to h" value={half} min={1} max={12} step={0.5} displayValue={`h = ${fmt(half, 1)}`} onValueChange={setHalf} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)}>
            <ToggleButton pressed={past} onPressedChange={setPast} aria-label="Show the past as well">Show the past as well</ToggleButton>
          </PlayButtons>
        </Sliders>
        <Keep name="start across" value={start[0]} min={-12} max={12} onRestore={(v) => setStart([v, start[1]])} />
        <Keep name="start up" value={start[1]} min={-12} max={12} onRestore={(v) => setStart([start[0], v])} />
        <Callout>{say}</Callout>
        {kind === 'two' && (
          <DemoNote>
            {found.crowded
              ? 'This law stands still along a whole curve, or at more points than can be marked.'
              : found.points.length
                ? `Points of rest in the picture: ${found.points.slice(0, 6).map((p) => `(${fmt(p.x, 2)}, ${fmt(p.y, 2)}) ${HOLDS(p.kind) === true ? 'holds' : p.kind === 'saddle' ? 'is a saddle' : p.kind === 'centre' ? 'is circled' : p.kind === 'degenerate' ? 'is a borderline case' : 'gives way'}`).join(', ')}${found.points.length > 6 ? ` and ${found.points.length - 6} more` : ''}.`
                : 'No point of rest was found in this picture.'}
            {unsure && !found.crowded ? ' For the circled or borderline ones the test used here, which looks only at the straight-line part of the law, does not settle the matter.' : ''}
          </DemoNote>
        )}
        <DemoNote>Specks in fast places are slowed down so that slow ones can be seen to move. Their directions are exact. You can use + − * / ^, sin, cos, exp, log, sqrt, abs and pi.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
