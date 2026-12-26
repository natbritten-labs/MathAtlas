'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { crossing, HALF_HEIGHT, HALF_WIDTH, oneWayBars, ROOM_H, ROOM_W, roomLeft, segmentsCross, turnsOf, type Spot } from '@/lib/chaos/plane';
import { Callout, chart, clamp, disc, fmt, INK, Key, Legend, Panel, paste, picture, polyline, Stage } from '../shared/kit';

const LIMIT = 1500;
const SHORT = 0.035;
/** Turns closer together than this, running the same way, leave no way back between them. */
const LANE = 0.6;
/** Points of the path from one value on the chart to the next. */
const EVERY = 12;
const unit = ([x, y]: Spot): Spot => [(x + HALF_WIDTH) / (2 * HALF_WIDTH), (HALF_HEIGHT - y) / (2 * HALF_HEIGHT)];
/** A curve wound inwards, ready to be continued. */
const spiral = (turns: number): Spot[] => Array.from({ length: Math.round(turns * 48) }, (_, i) => {
  const a = (2 * Math.PI * i) / 48;
  const r = 1.85 - 0.3 * (a / (2 * Math.PI));
  return [1.4 * r * Math.cos(a), r * Math.sin(a)];
});
const roomFor = (path: readonly Spot[]) => roomLeft(path.map(unit), oneWayBars(path, LANE).map(([a, b]) => [unit(a), unit(b)] as const));
const shareOf = (path: readonly Spot[]) => roomFor(path).share;
/** Draw a path on a sheet of paper. It may go on for ever, but it may not cross itself. */
export function NeverCrossDemo() {
  const [path, setPath] = useState<Spot[]>(() => spiral(2.4));
  const [hit, setHit] = useState<{ at: Spot; against: boolean } | null>(null);
  const room = useMemo(() => roomFor(path), [path]);
  const turns = turnsOf(path);
  // Room left at earlier points of the path, kept so that only the new part has to be worked out.
  const past = useRef<{ from: Spot; list: { n: number; share: number }[] }>({ from: path[0], list: [] });
  const history = useMemo(() => {
    const p = past.current;
    if (p.from !== path[0]) past.current = { from: path[0], list: [] };
    const list = past.current.list.filter((h) => h.n < path.length);
    for (let n = (list[list.length - 1]?.n ?? 2 - EVERY) + EVERY; n < path.length; n += EVERY) list.push({ n, share: shareOf(path.slice(0, n)) });
    past.current.list = list;
    // What can be reached later could be reached before: this mends readings where a gap was too narrow for the grid.
    const all = [...list, { n: path.length, share: room.share }];
    for (let i = all.length - 2; i >= 0; i--) all[i] = { n: all[i].n, share: Math.max(all[i].share, all[i + 1].share) };
    return all;
  }, [path, room]);
  const image = useMemo(() => picture(ROOM_W, ROOM_H, (d) => {
    for (let i = 0; i < room.cells.length; i++) if (room.cells[i]) d.set([45, 212, 191, 84], 4 * i);
    else d.set([45, 212, 191, 0], 4 * i);
  }), [room]);
  const tip = path[path.length - 1];
  const extend = (x: number, y: number) => {
    setPath((p) => {
      const from = p[p.length - 1];
      const to: Spot = [clamp(x, -HALF_WIDTH, HALF_WIDTH), clamp(y, -HALF_HEIGHT, HALF_HEIGHT)];
      const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (d < SHORT || p.length >= LIMIT) return p;
      // Long strokes are cut into short ones, up to the first wall.
      const n = Math.ceil(d / 0.12);
      const out = p.slice();
      const bars = oneWayBars(p, LANE);
      for (let k = 1; k <= n; k++) {
        const q: Spot = [from[0] + ((to[0] - from[0]) * k) / n, from[1] + ((to[1] - from[1]) * k) / n];
        const crosses = crossing(out, q) !== null;
        if (crosses || bars.some(([a, b]) => segmentsCross(out[out.length - 1], q, a, b))) {
          setHit({ at: q, against: !crosses });
          return out;
        }
        out.push(q);
      }
      setHit(null);
      return out;
    });
  };
  const nudge = (dx: number, dy: number) => extend(tip[0] + 0.12 * dx, tip[1] + 0.12 * dy);
  return (
    <DemoFrame>
      <Stage
        label="A path that may not cross itself. Drag from its end, or use the arrow keys."
        height={(w) => (w * HALF_HEIGHT) / HALF_WIDTH}
        pointer={{
          start: (px, py, w) => {
            const k = w / (2 * HALF_WIDTH);
            extend(px / k - HALF_WIDTH, HALF_HEIGHT - py / k);
            return {};
          },
          move: (px, py, _s, w) => {
            const k = w / (2 * HALF_WIDTH);
            extend(px / k - HALF_WIDTH, HALF_HEIGHT - py / k);
          },
        }}
        onKeyDown={(e) => {
          const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
          if (!d) return;
          e.preventDefault();
          nudge(d[0], d[1]);
        }}
        draw={(ctx, w, h) => {
          const k = w / (2 * HALF_WIDTH);
          const P = ([x, y]: Spot): [number, number] => [(x + HALF_WIDTH) * k, (HALF_HEIGHT - y) * k];
          paste(ctx, image, 0, 0, w, h, true);
          const line = path.map(P);
          polyline(ctx, line, INK.one, 2.6);
          // Arrowheads show which way the flow runs along the path.
          ctx.fillStyle = INK.one;
          let since = 40;
          for (let i = 1; i < line.length; i++) {
            const [dx, dy] = [line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]];
            const d = Math.hypot(dx, dy);
            since += d;
            if (since < 80 || d < 1e-6) continue;
            since = 0;
            const [ux, uy] = [(8 * dx) / d, (8 * dy) / d];
            ctx.beginPath();
            ctx.moveTo(line[i][0] + ux, line[i][1] + uy);
            ctx.lineTo(line[i][0] - ux * 0.5 - uy * 0.7, line[i][1] - uy * 0.5 + ux * 0.7);
            ctx.lineTo(line[i][0] - ux * 0.5 + uy * 0.7, line[i][1] - uy * 0.5 - ux * 0.7);
            ctx.fill();
          }
          disc(ctx, ...P(path[0]), 4, INK.text);
          disc(ctx, ...P(tip), 6.5, INK.two);
          if (hit) {
            const [x, y] = P(hit.at);
            polyline(ctx, [[x - 6, y - 6], [x + 6, y + 6]], INK.limit, 2.5);
            polyline(ctx, [[x - 6, y + 6], [x + 6, y - 6]], INK.limit, 2.5);
          }
        }}
      />
      <Panel title="Room left as the path went on: it can only shrink">
        <Stage
          label="Share of the sheet that could still be reached, along the path"
          height={(w) => clamp(w * 0.2, 130, 170)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, 1.02 * Math.max(60, path.length)], y: [0, 1.05], yTicks: [0, 0.5, 1], yText: (v) => `${100 * v}%`, xName: 'along the path →', top: 10, bottom: 24 });
            c.curve(history.map((r) => [r.n, r.share]), INK.calm, 2.6);
            c.dot(path.length, room.share, INK.two, 5);
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>your path so far</Key>
          <Key colour={INK.two} dot>its end: drag on from here</Key>
          <Key colour={INK.calm} dot>places it can still get to</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setPath([[-2.6, -1.6], [-2.5, -1.55]]); setHit(null); }} primary>Start a new path</ActionButton>
          <ActionButton onClick={() => { setPath((p) => p.slice(0, Math.max(2, p.length - 25))); setHit(null); }} disabled={path.length < 3}>Take some back</ActionButton>
          <ActionButton onClick={() => { setPath(spiral(4)); setHit(null); }}>Wind it inwards</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(100 * room.share, 0)}%`} label="of the sheet can still be reached" />
          <DemoStat value={fmt(Math.abs(turns), 1)} label="net turns of direction so far" />
        </div>
        <Callout>
          {hit?.against
            ? 'Stop: the flow runs the other way there. Two turns side by side carry everything between them along, and nothing gets back out against it.'
            : hit
            ? 'Stop: the path would cross itself there. In a flow this cannot happen, since the crossing point would need two directions at once.'
            : path.length >= LIMIT
              ? 'The path has run out of ink. Take some back, or start again.'
              : room.share < 0.25
                ? `Only ${fmt(100 * room.share, 0)}% of the sheet is left to you. You cannot cross your own path, and you cannot slip back out between two turns, since the flow there runs the other way. What remains is to wind closer and closer to a point or a ring.`
                : `You can still reach ${fmt(100 * room.share, 0)}% of the sheet. Go round once and see what happens to it.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
