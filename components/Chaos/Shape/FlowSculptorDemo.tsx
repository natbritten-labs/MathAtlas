'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { dividers, edgeTurns, flowAt, HALF_HEIGHT, HALF_WIDTH, restPoints, type Piece, type PieceKind, type RestKind } from '@/lib/chaos/plane';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, clamp, disc, Grip, INK, Key, type Layer, Legend, line, pasteSpecks, PlayButtons, polyline, Stage, tags, useRunning, useSimLoop } from '../shared/kit';

const NAMES: Record<PieceKind, string> = { sink: 'Drain', source: 'Spring', whirl: 'Whirlpool', saddle: 'Crossroads' };
const REST: Record<RestKind, { colour: string; mark: string }> = { attracting: { colour: INK.calm, mark: '+1' }, centre: { colour: INK.calm, mark: '+1' }, repelling: { colour: INK.limit, mark: '+1' }, saddle: { colour: INK.two, mark: '−1' } };
const MOST = 7;
const COUNT = 700;
const TAIL = 14;
const SPECK = [103, 206, 255] as const;
const START: Piece[] = [{ kind: 'whirl', x: -1.5, y: 0.3 }, { kind: 'source', x: 0.6, y: -0.6 }, { kind: 'saddle', x: 1.5, y: 0.8 }];
/** Specks that ride the flow, each with a short tail; lost ones start again somewhere else. */
function newSpecks() {
  const rng = makeRng(3);
  return { rng, list: Array.from({ length: COUNT }, () => ({ age: rng.uniform() * 4, tail: [[(2 * rng.uniform() - 1) * HALF_WIDTH, (2 * rng.uniform() - 1) * HALF_HEIGHT]] as [number, number][] })) };
}
export function FlowSculptorDemo() {
  const [pieces, setPieces] = useState<Piece[]>(START);
  const [chosen, setChosen] = useState(0);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const specks = useRef(newSpecks());
  const layer = useRef<Layer>(null);
  const advance = (dt: number) => {
    const { rng, list } = specks.current;
    for (const s of list) {
      const [x, y] = s.tail[s.tail.length - 1];
      const [u, v] = flowAt(pieces, x, y);
      const [u2, v2] = flowAt(pieces, x + (dt / 2) * u, y + (dt / 2) * v);
      const next: [number, number] = [x + dt * u2, y + dt * v2];
      s.age += dt;
      if (s.age > 4 || Math.abs(next[0]) > HALF_WIDTH * 1.05 || Math.abs(next[1]) > HALF_HEIGHT * 1.05) {
        s.age = rng.uniform();
        s.tail = [[(2 * rng.uniform() - 1) * HALF_WIDTH, (2 * rng.uniform() - 1) * HALF_HEIGHT]];
      } else {
        s.tail.push(next);
        if (s.tail.length > TAIL) s.tail.shift();
      }
    }
    tick((n) => n + 1);
  };
  // A few steps before the first picture, so that the tails already show the flow when nothing moves.
  const warm = useRef(false);
  if (!warm.current) {
    warm.current = true;
    const { rng, list } = specks.current;
    for (const s of list)
      for (let k = 0; k < TAIL; k++) {
        const [x, y] = s.tail[s.tail.length - 1];
        const [u, v] = flowAt(pieces, x, y);
        s.tail.push([x + 0.02 * u, y + 0.02 * v]);
      }
    void rng;
  }
  useSimLoop((dt) => advance(Math.min(0.033, dt) * 0.8), running, box);
  const rests = useMemo(() => restPoints(pieces), [pieces]);
  const around = useMemo(() => edgeTurns(pieces), [pieces]);
  const [split, setSplit] = useState(true);
  const special = useMemo(() => (split ? dividers(pieces, rests) : []), [split, pieces, rests]);
  const plus = rests.filter((r) => r.index > 0).length;
  const minus = rests.length - plus;
  const move = (i: number, x: number, y: number) => setPieces((p) => p.map((q, k) => (k === i ? { ...q, x: clamp(x, -HALF_WIDTH + 0.2, HALF_WIDTH - 0.2), y: clamp(y, -HALF_HEIGHT + 0.2, HALF_HEIGHT - 0.2) } : q)));
  const add = (kind: PieceKind) => {
    const k = pieces.length;
    setPieces([...pieces, { kind, x: 1.6 * Math.cos(2.4 * k + 0.6), y: 1.1 * Math.sin(2.4 * k + 0.6) }]);
    setChosen(k);
  };
  const live = Math.min(chosen, pieces.length - 1);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A flow in the plane with its points of rest"
          height={(w) => (w * HALF_HEIGHT) / HALF_WIDTH}
          draw={(ctx, w, h) => {
            const X = (x: number) => ((x + HALF_WIDTH) / (2 * HALF_WIDTH)) * w;
            const Y = (y: number) => h - ((y + HALF_HEIGHT) / (2 * HALF_HEIGHT)) * h;
            // Tails that fade away behind the specks. A small picture needs fewer.
            const shown = specks.current.list.slice(0, Math.round(clamp(w * 0.75, 240, COUNT)));
            pasteSpecks(ctx, layer, w, h, (put, k) => {
              for (const { tail } of shown)
                for (let i = 1; i < tail.length; i++) {
                  const alpha = 255 * (0.08 + 0.92 * (i / (tail.length - 1)) ** 2);
                  const [x0, y0, x1, y1] = [X(tail[i - 1][0]), Y(tail[i - 1][1]), X(tail[i][0]), Y(tail[i][1])];
                  const n = Math.max(1, Math.ceil(k * Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
                  for (let q = 0; q < n; q++) put(x0 + ((x1 - x0) * q) / n, y0 + ((y1 - y0) * q) / n, SPECK, alpha, 1.6);
                }
            });
            for (const s of special) polyline(ctx, s.points.map(([x, y]) => [X(x), Y(y)] as [number, number]), s.out ? INK.limit : INK.two, 2, s.out ? [] : [6, 4]);
            const tag = tags(ctx, w);
            for (const r of rests) {
              const { colour, mark } = REST[r.kind];
              const [x, y] = [X(r.x), Y(r.y)];
              if (r.index < 0) {
                line(ctx, x - 6, y - 6, x + 6, y + 6, colour, 2.5);
                line(ctx, x - 6, y + 6, x + 6, y - 6, colour, 2.5);
              } else disc(ctx, x, y, 5.5, colour);
              tag(mark, x + 11, y - 12, colour);
            }
          }}
          overlay={(w, h) =>
            pieces.map((p, i) => {
              const k = w / (2 * HALF_WIDTH);
              return <Grip key={i} x={(p.x + HALF_WIDTH) * k} y={h - (p.y + HALF_HEIGHT) * k} size={i === live ? 26 : 20} colour={i === live ? INK.one : INK.old} name={`${NAMES[p.kind]} ${i + 1}`} value={`${p.x.toFixed(1)}, ${p.y.toFixed(1)}`} onMove={(x, y) => { setChosen(i); move(i, x / k - HALF_WIDTH, (h - y) / k - HALF_HEIGHT); }} onNudge={(dx, dy) => { setChosen(i); move(i, p.x + 0.05 * dx, p.y + 0.05 * dy); }} />;
            })
          }
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.calm} dot>rest that attracts, or has paths circling it</Key>
          <Key colour={INK.limit} dot>rest that repels</Key>
          <Key colour={INK.two}>crossroads (drawn as a cross)</Key>
          <Key colour={INK.one}>the piece you are holding</Key>
          {split && <Key colour={INK.two} dashed>paths that end at a crossroads: borders</Key>}
          {split && <Key colour={INK.limit}>paths that leave a crossroads</Key>}
        </Legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(NAMES) as PieceKind[]).map((k) => <ActionButton key={k} onClick={() => add(k)} disabled={pieces.length >= MOST}>+ {NAMES[k]}</ActionButton>)}
          <ActionButton onClick={() => setPieces(pieces.filter((_, i) => i !== live))} disabled={!pieces.length}>Take one away</ActionButton>
          <ActionButton onClick={() => setPieces([])} disabled={!pieces.length}>Clear</ActionButton>
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ToggleButton pressed={split} onPressedChange={setSplit}>Borders</ToggleButton>
        </PlayButtons>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={plus} label="points counted +1" />
          <DemoStat value={minus} label="points counted −1" />
          <DemoStat value={String(around).replace('-', '−')} label="turns of the arrow round the edge" />
        </div>
        <Callout>
          {!pieces.length
            ? 'An empty sheet: only a steady breeze, with no point of rest. Add a piece and see what it brings with it.'
            : plus - minus === around
            ? `Walk once round the edge and watch the arrow of the flow: it turns ${around === 0 ? 'back to where it was, 0 times round in all' : `round ${around === 1 ? 'once' : `${String(around).replace('-', '−')} times`}`}. The points inside add up to the same: ${plus} − ${minus} = ${String(plus - minus).replace('-', '−')}. Pull the pieces about as you like. Points are born and vanish in pairs, so the sum changes only when one crosses the edge.`
            : 'Two points of rest are just meeting, or one lies on the very edge, and the count of points cannot be made out. Move a piece a little.'}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
