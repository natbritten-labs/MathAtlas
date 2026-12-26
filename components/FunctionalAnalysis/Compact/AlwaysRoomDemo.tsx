'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fits, roomLeft } from '@/lib/functional-analysis/crowds';
import { family, gramSchmidt, mix, shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { Callout, disc, fmt, INK, Key, label, Legend, line, Pair, Panel, planeOf, Shapes, SketchPad, SMALL, Stage, thumb } from '../shared/kit';

type Spot = [number, number];
const MOST = 24;
const unit = (f: Curve): Curve | null => {
  const l = size(f, 'two');
  return l > 1e-3 ? f.map((v) => v / l) : null;
};
const START: Curve[] = [1, 2, 3].map((k) => family('sines', k)[k - 1]);
export function AlwaysRoomDemo() {
  const [spots, setSpots] = useState<Spot[]>([[0.55, 0.62]]);
  const [cursor, setCursor] = useState<Spot>([0, 0]);
  const [list, setList] = useState<Curve[]>(START);
  const [f, setF] = useState<Curve>(() => shape('step'));
  const place = (x: number, y: number) => setSpots((s) => (fits(s, x, y) ? [...s, [x, y]] : s));
  const room = useMemo(() => roomLeft(spots), [spots]);
  const mine = useMemo(() => unit(f), [f]);
  const gaps = list.map((g) => (mine ? size(mix(1, mine, -1, g), 'two') : 0));
  const near = Math.min(...gaps);
  const ok = !!mine && near >= 1 - 1e-9;
  // What is left of the drawing once all the others have been taken out of it is at right angles to them all.
  const findOne = () => {
    const from = [f, ...family('sines', 60).slice(3)];
    for (const g of from) {
      const e = gramSchmidt([...list, g], undefined, 0.05).at(-1);
      if (e) return setF(e.map((v) => v * 0.6));
    }
  };
  const add = () => {
    if (!ok || !mine || list.length >= MOST) return;
    setList((l) => [...l, mine]);
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A disc of radius 1. Drop pebbles, each at least 1 from the others" tone={INK.crowd}>
          <Stage<Spot>
            label="A disc with pebbles. Click to drop one, or move the cross with the arrow keys and press Enter."
            height={(w) => Math.min(w, 340)}
            onKeyDown={(e) => {
              const d = { ArrowUp: [0, 1], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowLeft: [-1, 0] }[e.key];
              if (d) {
                e.preventDefault();
                setCursor(([x, y]) => [Math.max(-1, Math.min(1, x + 0.05 * d[0])), Math.max(-1, Math.min(1, y + 0.05 * d[1]))]);
              } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                place(...cursor);
              }
            }}
            pointer={{
              start: (px, py, w, h) => {
                const q = planeOf(w, h, 1.12).at(px, py);
                const l = Math.hypot(...q);
                const on: Spot = l > 1 && l < 1.1 ? [q[0] / l, q[1] / l] : q;
                setCursor(on);
                place(...on);
                return on;
              },
              move: () => {},
            }}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, 1.12);
              disc(ctx, v.X(0), v.Y(0), v.unit, 'rgba(56, 189, 248, 0.10)');
              ctx.save();
              ctx.beginPath();
              ctx.arc(v.X(0), v.Y(0), v.unit, 0, 7);
              ctx.clip();
              for (const [x, y] of spots) disc(ctx, v.X(x), v.Y(y), v.unit, 'rgba(251, 146, 60, 0.22)');
              ctx.restore();
              for (const [x, y] of spots) disc(ctx, v.X(x), v.Y(y), 6, INK.one);
              const [cx, cy] = [v.X(cursor[0]), v.Y(cursor[1])];
              line(ctx, cx - 6, cy, cx + 6, cy, INK.exact, 1.2);
              line(ctx, cx, cy - 6, cx, cy + 6, INK.exact, 1.2);
            }}
          />
        </Panel>
        <Panel title="Functions of length 1. Draw one at least 1 from all the others" tone={INK.one}>
          <SketchPad f={f} onDraw={setF} name="Your next function" height={() => 214} />
          <Stage
            label={`Distances from your function to the ${list.length} already placed`}
            height={() => 126}
            draw={(ctx, w, h) => {
              const wide = (w - 24) / MOST;
              const Y = (d: number) => h - 18 - (d / 2) * (h - 34);
              gaps.forEach((d, i) => {
                ctx.fillStyle = d >= 1 - 1e-9 ? INK.out : INK.gap;
                ctx.fillRect(12 + i * wide, Y(d), Math.max(2, wide - 3), h - 18 - Y(d));
              });
              line(ctx, 8, Y(1), w - 8, Y(1), INK.exact, 1.2, [5, 4]);
              label(ctx, 'distance 1', w - 10, Y(1) - 9, INK.exact, 'right', SMALL);
              label(ctx, 'distance to each function already placed', 12, h - 7, INK.dim, 'left', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <Stage
        label="The functions placed so far"
        height={() => 62}
        draw={(ctx, w, h) => {
          const wide = Math.min(74, (w - 12) / list.length);
          list.forEach((g, i) => thumb(ctx, g, 6 + i * wide, 8, wide - 5, h - 16, i > 2 ? INK.one : INK.crowd, 2.6, 1.3));
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.gap}>too close to a pebble</Key>
          <Key colour={INK.out}>far enough</Key>
          <Key colour={INK.crowd}>three waves to begin with</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => room && place(...room)} disabled={!room}>Find room in the disc</ActionButton>
          <ActionButton onClick={() => setSpots([])}>Clear the disc</ActionButton>
        </div>
        <Shapes onPick={(g) => setF(g)} only={['hill', 'step', 'saw', 'mixed']}>
          <ActionButton onClick={findOne}>Make room for it</ActionButton>
          <ActionButton primary onClick={add} disabled={!ok || list.length >= MOST}>Place this function</ActionButton>
          <ActionButton onClick={() => setList(START)}>Start again</ActionButton>
        </Shapes>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={spots.length} label="pebbles in the disc" />
          <DemoStat value={room ? 'yes' : 'no'} label="room for another?" alarming={!room} />
          <DemoStat value={list.length} label="functions placed" />
          <DemoStat value={mine ? fmt(near, 2) : '—'} label="from yours to the nearest of them" />
        </div>
        <Callout tone={room ? undefined : 'orange'}>
          {!room ? <>The disc is full with {spots.length} pebble{spots.length === 1 ? '' : 's'}. No disc can hold more than seven. </> : null}
          {ok
            ? <>There is room for your function, as there is after any number of others: take out of a new shape everything it shares with those already placed, and what remains stands at right angles to them all, at distance √2 = 1.414….</>
            : mine
              ? <>Scaled to length 1, yours is only {fmt(near, 2)} from one of the others. “Make room for it” removes what it has in common with them.</>
              : <>A function that is 0 everywhere has no direction. Draw something.</>}
        </Callout>
        <DemoNote>Before distances are taken your drawing is scaled to length 1, with length the root of the average square. With 128 samples there are only 128 directions, and the demo stops at {MOST} functions. For functions of a real variable nothing ever stops it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
