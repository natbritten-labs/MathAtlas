'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Ant, HIGHWAY, LONGER, Rounds, TEN_SQUARES } from '@/lib/cellular-automata/ant';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, OptionGroup, PlayButtons, Stats, count, rgb, useCanvas, useSimLoop, useStill, useTick, drawCells } from '../shared/Kit';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';

type Start = 'empty' | 'ten' | 'nine' | 'random' | 'own';
type Cells = readonly (readonly [number, number])[];
const MOST = 20_000_000;
const EDGE = rgb(INK.live);

export function LangtonsAnt() {
  const [start, setStart] = useState<Start>('ten');
  const [without, setWithout] = useState(0);
  const [seed, setSeed] = useState(1);
  const [own, setOwn] = useState<Cells>([]);
  const [round, setRound] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(9);
  const [cursor, setCursor] = useState<[number, number] | undefined>();
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const squares: Cells = useMemo(() => {
    if (start === 'ten') return TEN_SQUARES;
    if (start === 'nine') return TEN_SQUARES.filter((_, i) => i !== without);
    if (start === 'own') return own;
    if (start === 'empty') return [];
    const r = mulberry(seed * 13);
    return Array.from({ length: 10 }, () => [Math.floor(r() * 15) - 7, Math.floor(r() * 15) - 7] as const);
  }, [start, without, seed, own]);
  const make = () => {
    const ant = new Ant(squares);
    return { squares, round, ant, highway: 0, rounds: new Rounds(ant) };
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.squares !== squares || held.current.round !== round) held.current = make();
  const r = held.current;
  const over = r.ant.steps >= MOST || (r.highway > 0 && r.ant.steps > r.highway + 40_000);
  useSimLoop(
    () => {
      const until = performance.now() + 9;
      let left = 2 ** speed;
      while (left > 0 && performance.now() < until && r.ant.steps < MOST) {
        const n = Math.min(left, 256);
        for (let k = 0; k < n; k++) {
          r.ant.step(1);
          r.rounds.look(r.ant);
          if (!r.highway && r.ant.matching >= HIGHWAY) r.highway = r.ant.steps - r.ant.matching;
        }
        left -= n;
      }
      redraw();
    },
    running && !over,
    box,
  );
  const view = useRef({ x0: 0, y0: 0, zoom: 1 });
  const ref = useCanvas(
    (ctx, w, h) => {
      const b = r.ant.box;
      const pad = 6;
      const zoom = Math.min(16, w / (b.x1 - b.x0 + 1 + 2 * pad), h / (b.y1 - b.y0 + 1 + 2 * pad));
      const s = Math.max(1, Math.ceil(0.6 / zoom));
      const nw = Math.ceil(w / zoom / s) + 1;
      const nh = Math.ceil(h / zoom / s) + 1;
      const x0 = Math.floor((b.x0 + b.x1 + 1) / 2 - w / zoom / 2);
      const y0 = Math.floor((b.y0 + b.y1 + 1) / 2 - h / zoom / 2);
      view.current = { x0, y0, zoom };
      drawCells(ctx, nw, nh, (i, data, at) => {
        const [cx, cy] = [x0 + (i % nw) * s, y0 + Math.floor(i / nw) * s];
        let n = 0;
        for (let q = 0; q < s; q++) for (let p = 0; p < s; p++) n += r.ant.get(cx + p, cy + q);
        const v = n ? 0.35 + 0.65 * Math.sqrt(n / (s * s)) : 0;
        data[at] = 12 + (EDGE[0] - 12) * v;
        data[at + 1] = 12 + (EDGE[1] - 12) * v;
        data[at + 2] = 28 + (EDGE[2] - 28) * v;
      }, { x: 0, y: 0, w: nw * s * zoom, h: nh * s * zoom });
      if (zoom >= 7) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        for (let x = 0; x < w; x += zoom) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
        for (let y = 0; y < h; y += zoom) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
        ctx.stroke();
      }
      if (cursor) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect((cursor[0] - x0) * zoom - 1, (cursor[1] - y0) * zoom - 1, zoom + 2, zoom + 2);
      }
      const [ax, ay] = [(r.ant.x + 0.5 - x0) * zoom, (r.ant.y + 0.5 - y0) * zoom];
      const u = Math.max(5, zoom * 0.45);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate((r.ant.heading * Math.PI) / 2);
      ctx.fillStyle = INK.warn;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -u);
      ctx.lineTo(u * 0.8, u * 0.8);
      ctx.lineTo(-u * 0.8, u * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
    [tick, squares, round, cursor],
  );
  /** Drawing is for the start: it puts the ant back. */
  const turn = (x: number, y: number) => {
    if (Math.abs(x) > 60 || Math.abs(y) > 60) return null;
    const has = squares.some((c) => c[0] === x && c[1] === y);
    setOwn(has ? squares.filter((c) => c[0] !== x || c[1] !== y) : [...squares, [x, y]]);
    setStart('own');
    setRunning(false);
    return {};
  };
  const drag = useSinglePointerDrag<object>({
    onStart: (e) => {
      const q = e.currentTarget.getBoundingClientRect();
      const v = view.current;
      return turn(Math.floor(v.x0 + (e.clientX - q.left) / v.zoom), Math.floor(v.y0 + (e.clientY - q.top) / v.zoom));
    },
    onMove: () => {},
  });
  const onKeyDown = (e: React.KeyboardEvent) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (move) setCursor(([x, y] = [0, 0]) => [Math.max(-60, Math.min(60, x + move[0])), Math.max(-60, Math.min(60, y + move[1]))]);
    else if ((e.key === 'Enter' || e.key === ' ') && cursor) turn(cursor[0], cursor[1]);
    else return;
    e.preventDefault();
  };
  const n = squares.length;
  const trips = r.rounds.steps;
  /** Rounds in a row, up to now, that were longer than the one before last by the same amount. */
  let steady = 0;
  while (steady < trips.length - 2 && trips[trips.length - 1 - steady] - trips[trips.length - 3 - steady] === LONGER) steady++;
  const go = (s: Start) => {
    setStart(s);
    setRunning(true);
  };
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background }}>
        <canvas ref={ref} role="application" aria-label="The squares an ant has turned black, and the ant. Arrow keys choose a square, Enter changes it." tabIndex={0} onKeyDown={onKeyDown} onBlur={() => setCursor(undefined)} className="block w-full" style={{ height: 420, touchAction: 'pinch-zoom', cursor: 'crosshair' }} {...drag} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Start" value={start} onValueChange={go} options={[{ value: 'ten', label: 'The ten squares' }, { value: 'nine', label: 'Take one away' }, { value: 'empty', label: 'Empty plane' }, { value: 'random', label: 'Ten at random' }, ...(start === 'own' ? [{ value: 'own' as const, label: 'Yours' }] : [])]} />
        <PlayButtons running={running && !over} onToggle={() => { if (over) { setRound(round + 1); setRunning(true); } else setRunning(!running); }} onReset={() => setRound(round + 1)} resetLabel="Back to the start">
          {start === 'nine' && <ActionButton onClick={() => setWithout((without + 1) % 10)}>Take away another one</ActionButton>}
          {start === 'random' && <ActionButton onClick={() => setSeed(seed + 1)}>Other squares</ActionButton>}
        </PlayButtons>
        <LabeledSlider label="Steps per frame" min={0} max={17} value={speed} displayValue={count(2 ** speed)} onValueChange={setSpeed} />
        <Stats>
          <DemoStat value={count(n)} label="black squares at the start" />
          <DemoStat value={count(r.ant.steps)} label="steps" />
          <DemoStat value={count(r.ant.black)} label="black squares now" />
          <DemoStat value={r.highway ? count(r.highway) : 'none yet'} label="highway begins at step" />
        </Stats>
        <DemoCallout>
          {r.highway
            ? `From about step ${count(r.highway)} the ant repeats the same 104 steps and builds a straight road. ${start === 'nine' ? `So square number ${without + 1} of the ten was needed to prevent it.` : start === 'empty' ? 'For decades it seemed that every start with finitely many black squares ends like this.' : ''}`
            : start === 'ten'
              ? steady
                ? `The ant walks round an ever larger square. Round ${count(trips.length)} took ${count(trips[trips.length - 1])} steps, exactly ${LONGER} more than the round before last, and so it has gone for ${count(steady)} rounds. If it always goes on like this, no highway ever comes. That is claimed, with a proof in Lean. Running the ant could never show it.`
                : 'From these ten squares, it is claimed, no highway ever comes. Watch what the ant does instead.'
              : r.ant.steps >= MOST
                ? `No highway in ${count(MOST)} steps, where this page stops. That proves nothing about the steps to come.`
                : r.ant.steps < 500 ? 'On a white square the ant turns right, on a black one left. It switches the colour and steps forward.' : 'So far there is only a jumble.'}
        </DemoCallout>
        <DemoNote>The plane is unlimited. Black squares are drawn in amber on the dark ground. Tap a square to change the start, which puts the ant back. A highway is reported once the same 104 turns have come {count(HIGHWAY / 104)} times running.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
