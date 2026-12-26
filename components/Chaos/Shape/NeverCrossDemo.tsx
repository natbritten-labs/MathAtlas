'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { crossing, HALF_HEIGHT, HALF_WIDTH, oneWayBars, ROOM_H, ROOM_W, roomLeft, turnsOf, type Spot } from '@/lib/chaos/plane';
import { Callout, clamp, disc, fmt, INK, Key, Legend, paste, picture, polyline, Stage } from '../shared/kit';

const LIMIT = 1500;
const SHORT = 0.035;
/** Turns closer together than this, running the same way, leave no way back between them. */
const LANE = 0.6;
const unit = ([x, y]: Spot): Spot => [(x + HALF_WIDTH) / (2 * HALF_WIDTH), (HALF_HEIGHT - y) / (2 * HALF_HEIGHT)];
/** A curve wound inwards, ready to be continued. */
const spiral = (turns: number): Spot[] => Array.from({ length: Math.round(turns * 48) }, (_, i) => {
  const a = (2 * Math.PI * i) / 48;
  const r = 1.85 - 0.3 * (a / (2 * Math.PI));
  return [1.4 * r * Math.cos(a), r * Math.sin(a)];
});
/** Draw a path on a sheet of paper. It may go on for ever, but it may not cross itself. */
export function NeverCrossDemo() {
  const [path, setPath] = useState<Spot[]>(() => spiral(2.4));
  const [hit, setHit] = useState<Spot | null>(null);
  const room = useMemo(() => roomLeft(path.map(unit), oneWayBars(path, LANE).map(([a, b]) => [unit(a), unit(b)] as const)), [path]);
  const turns = turnsOf(path);
  const image = useMemo(() => picture(ROOM_W, ROOM_H, (d) => {
    for (let i = 0; i < room.cells.length; i++) if (room.cells[i]) d.set([45, 212, 191, 64], 4 * i);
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
      for (let k = 1; k <= n; k++) {
        const q: Spot = [from[0] + ((to[0] - from[0]) * k) / n, from[1] + ((to[1] - from[1]) * k) / n];
        if (crossing(out, q) !== null) {
          setHit(q);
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
          paste(ctx, image, 0, 0, w, h);
          polyline(ctx, path.map(P), INK.one, 2.4);
          disc(ctx, ...P(path[0]), 4, INK.text);
          disc(ctx, ...P(tip), 6.5, INK.two);
          if (hit) {
            const [x, y] = P(hit);
            polyline(ctx, [[x - 6, y - 6], [x + 6, y + 6]], INK.limit, 2.5);
            polyline(ctx, [[x - 6, y + 6], [x + 6, y - 6]], INK.limit, 2.5);
          }
        }}
      />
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
          {hit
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
