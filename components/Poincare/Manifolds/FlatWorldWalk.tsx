'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  edgeCrossings,
  hasCell,
  nearestImage,
  walkUnwrapped,
  worldDistance,
  wrap,
  type FlatWorld,
  type V2,
} from '@/lib/poincare/charts';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INK, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { START, cellMap, drawEdgeMarks, drawRoom, drawWalker, type ToScreen } from './flatWorldDraw';

/**
 * Walk in a flat world: a walker in a square room whose edges are glued (plane, cylinder, torus,
 * Klein bottle, projective plane). The first picture is the map of the room from above; the second
 * is what the walker sees, the unwrapped plane tiled with copies of the room, in which the walker
 * always walks in a straight line. All positions come from `wrap` in lib/poincare/charts.
 */

const WORLDS: { value: FlatWorld; label: string }[] = [
  { value: 'plane', label: 'Plane' },
  { value: 'cylinder', label: 'Cylinder' },
  { value: 'torus', label: 'Torus' },
  { value: 'klein', label: 'Klein bottle' },
  { value: 'projective', label: 'Projective plane' },
];

const SPEED = 0.32; // room widths per second
const TURN_RATE = 2.2; // radians per second
const TURN_STEP = Math.PI / 12;
const STEP = 0.08;
const TRAIL_KEEP = 2000;
const START_ANGLE = Math.atan2(0.45, 1);
const HOME_RADIUS = 0.05;
const AWAY_RADIUS = 0.2;

const ABOUT: Record<FlatWorld, string> = {
  plane:
    'The plane: nothing is glued, so the room is just a patch of an endless flat floor. Walk away and you never come back, and the walker sees only one copy of the room, getting smaller as you leave.',
  cylinder:
    'The cylinder: walk off the left or right edge and you come back through the other, the same way round; the top and bottom are walls. The walker sees a single row of copies of the room.',
  torus:
    'The torus: every edge is glued straight to the opposite one. The walker sees copies of the room in every direction, a grid of them, and in the copy ahead can see its own back.',
  klein:
    'The Klein bottle: top and bottom are glued straight, but crossing the left or right edge brings you back flipped top to bottom. Every other column of copies is a mirror image.',
  projective:
    'The projective plane: both pairs of edges are glued with a flip, so crossing any edge mirrors you, and two different flips in a row make a half turn. Each corner of the room meets only one copy of itself, so those two points are not quite flat.',
};

interface Walker {
  P: V2;
  theta: number;
}

const START_WALKER: Walker = { P: START, theta: START_ANGLE };

/** Square view of the room for a canvas of the given size. */
function roomView(width: number, height: number, world: FlatWorld) {
  const pad = world === 'plane' ? 0.7 : 0.14;
  const size = Math.min(width, height) - 8;
  const s = size / (1 + 2 * pad);
  const x0 = (width - size) / 2 + pad * s;
  const y0 = (height + size) / 2 - pad * s;
  const to: ToScreen = (p) => [x0 + p[0] * s, y0 - p[1] * s];
  const from = (x: number, y: number): V2 => [(x - x0) / s, (y0 - y) / s];
  return { to, from, s, pad };
}

/** View of the unwrapped plane centred on the walker. */
function planeView(width: number, height: number, centre: V2, reach: number) {
  const s = Math.min(width, height) / (2 * reach);
  const to: ToScreen = (p) => [width / 2 + (p[0] - centre[0]) * s, height / 2 - (p[1] - centre[1]) * s];
  const from = (x: number, y: number): V2 => [centre[0] + (x - width / 2) / s, centre[1] - (y - height / 2) / s];
  return { to, from, s };
}

export function FlatWorldWalk() {
  const [world, setWorld] = useState<FlatWorld>('torus');
  const [walker, setWalker] = useState<Walker>(START_WALKER);
  const [walking, setWalking] = useState(false);
  const [target, setTarget] = useState<V2 | null>(null);
  const [crossings, setCrossings] = useState(0);
  const [away, setAway] = useState(false);
  const [reach, setReach] = useState(2.5);
  const [keysHeld, setKeysHeld] = useState(false);
  const keys = useRef({ up: false, left: false, right: false });
  const trail = useRef<V2[]>([START]);
  const [trailVersion, setTrailVersion] = useState(0);

  const H: V2 = useMemo(() => [Math.cos(walker.theta), Math.sin(walker.theta)], [walker.theta]);
  const tile = useMemo(() => wrap(world, walker.P, H), [world, walker.P, H]);
  const fromStart = worldDistance(world, tile.p, START);
  const unwrapped = Math.hypot(walker.P[0] - START[0], walker.P[1] - START[1]);
  const home = away && fromStart < HOME_RADIUS;

  const reset = (w: FlatWorld = world) => {
    setWorld(w);
    setWalker(START_WALKER);
    setTarget(null);
    setWalking(false);
    setCrossings(0);
    setAway(false);
    trail.current = [START];
    setTrailVersion((v) => v + 1);
  };

  /** Move from the current walker to `next`, keeping count of crossings and the trail. */
  const moveTo = (next: Walker) => {
    const n = edgeCrossings(world, walker.P, next.P);
    if (n) setCrossings((c) => c + n);
    const t = trail.current;
    t.push(next.P);
    if (t.length > TRAIL_KEEP) t.splice(0, t.length - TRAIL_KEEP);
    const d = worldDistance(world, wrap(world, next.P).p, START);
    if (d > AWAY_RADIUS) setAway(true);
    setWalker(next);
    setTrailVersion((v) => v + 1);
  };

  useAnimationLoop(
    (dt) => {
      let theta = walker.theta;
      const turn = (keys.current.left ? 1 : 0) - (keys.current.right ? 1 : 0);
      theta += turn * TURN_RATE * dt;
      let dist = 0;
      if (target) {
        const dx = target[0] - walker.P[0];
        const dy = target[1] - walker.P[1];
        const l = Math.hypot(dx, dy);
        if (l < 1e-3) {
          setTarget(null);
        } else {
          theta = Math.atan2(dy, dx);
          dist = Math.min(l, SPEED * dt);
          if (l <= SPEED * dt) setTarget(null);
        }
      } else if (walking || keys.current.up) {
        dist = SPEED * dt;
      }
      if (dist === 0 && theta === walker.theta) return;
      moveTo({ P: walkUnwrapped(world, walker.P, [Math.cos(theta), Math.sin(theta)], dist), theta });
    },
    walking || target !== null || keysHeld,
  );

  const turnBy = (a: number) => {
    setTarget(null);
    setWalker((w) => ({ ...w, theta: w.theta + a }));
  };
  const stepForward = () => {
    setTarget(null);
    moveTo({ ...walker, P: walkUnwrapped(world, walker.P, H, STEP) });
  };

  const onKey = (down: boolean) => (e: React.KeyboardEvent) => {
    const k = e.key;
    const map: Record<string, 'up' | 'left' | 'right'> = { ArrowUp: 'up', w: 'up', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
    const which = map[k];
    if (!which) return;
    e.preventDefault();
    if (down) setTarget(null);
    keys.current[which] = down;
    setKeysHeld(keys.current.up || keys.current.left || keys.current.right);
  };
  const onBlur = () => {
    keys.current = { up: false, left: false, right: false };
    setKeysHeld(false);
  };

  const roomRef = useCanvas(
    (ctx, width, height) => {
      const { to, s } = roomView(width, height, world);
      if (world === 'plane') {
        // the endless floor round the room
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        for (let k = -3; k <= 7; k++) {
          const a = to([k / 4, -1]);
          const b = to([k / 4, 2]);
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
          const c = to([-1, k / 4]);
          const d = to([2, k / 4]);
          ctx.beginPath();
          ctx.moveTo(c[0], c[1]);
          ctx.lineTo(d[0], d[1]);
          ctx.stroke();
        }
      }
      drawRoom(ctx, to);
      drawEdgeMarks(ctx, to, world);
      // the trail, broken where it crosses an edge
      ctx.save();
      ctx.strokeStyle = INK.loop;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      const pts = trail.current;
      for (let k = 1; k < pts.length; k++) {
        const a = wrap(world, pts[k - 1]);
        const b = wrap(world, pts[k]);
        if (a.cell[0] !== b.cell[0] || a.cell[1] !== b.cell[1]) continue;
        const p = to(a.p);
        const q = to(b.p);
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
      }
      ctx.restore();
      if (target) {
        const t = to(wrap(world, target).p);
        ctx.strokeStyle = INK.accent;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(t[0], t[1], 8, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const c = to(tile.p);
      const inside = c[0] > 6 && c[0] < width - 6 && c[1] > 6 && c[1] < height - 6;
      if (inside) {
        drawWalker(ctx, to, tile.p, tile.h, tile.mirrored, Math.max(6, Math.min(10, 0.03 * s)));
      } else {
        const x = Math.max(14, Math.min(width - 14, c[0]));
        const y = Math.max(14, Math.min(height - 14, c[1]));
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, 'walker, off the map', x, y + (y > height / 2 ? -14 : 14), INK.accent, x > width / 2 ? 'right' : 'left');
      }
    },
    [world, tile, target, trailVersion],
  );

  const seeRef = useCanvas(
    (ctx, width, height) => {
      const { to, s } = planeView(width, height, walker.P, reach);
      const w = world;
      const i0 = Math.floor(walker.P[0] - reach * (width / Math.min(width, height))) - 1;
      const i1 = Math.floor(walker.P[0] + reach * (width / Math.min(width, height))) + 1;
      const j0 = Math.floor(walker.P[1] - reach * (height / Math.min(width, height))) - 1;
      const j1 = Math.floor(walker.P[1] + reach * (height / Math.min(width, height))) + 1;
      // what lies outside the copies: the empty plane, or the cylinder's walls
      if (w === 'cylinder') {
        const top = to([0, 1])[1];
        const bottom = to([0, 0])[1];
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        if (top > 0) ctx.fillRect(0, 0, width, top);
        if (bottom < height) ctx.fillRect(0, bottom, width, height - bottom);
      }
      if (w === 'plane') {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        for (let i = i0 * 4; i <= i1 * 4; i++) {
          const x = to([i / 4, 0])[0];
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let j = j0 * 4; j <= j1 * 4; j++) {
          const y = to([0, j / 4])[1];
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      }
      const walkerPx = Math.max(4, Math.min(9, 0.03 * s));
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          if (!hasCell(w, i, j)) continue;
          const map = cellMap(w, i, j, to);
          const here = i === tile.cell[0] && j === tile.cell[1];
          drawRoom(ctx, map, { home: here, faded: !here });
          if (!here) drawWalker(ctx, map, tile.p, tile.h, tile.mirrored, walkerPx * 0.8);
          const mirrored = (i !== tile.cell[0] || j !== tile.cell[1]) && wrap(w, [i + 0.5, j + 0.5]).mirrored !== tile.mirrored;
          if (mirrored && s > 70) {
            const [x, y] = to([i + 0.5, j + 0.96]);
            label(ctx, 'mirror image', x, y, INK.dim, 'center');
          }
        }
      }
      // the straight path in the unwrapped plane
      const pts = trail.current;
      if (pts.length > 1) {
        ctx.save();
        ctx.strokeStyle = INK.loop;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((p, k) => {
          const q = to(p);
          if (k === 0) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
        });
        ctx.stroke();
        ctx.restore();
      }
      if (target) {
        const t = to(target);
        ctx.strokeStyle = INK.accent;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(t[0], t[1], 8, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // the walker itself, in the middle, never mirrored in its own eyes
      const c = to(walker.P);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c[0], c[1], walkerPx + 5, 0, 2 * Math.PI);
      ctx.stroke();
      drawWalker(ctx, to, walker.P, H, false, walkerPx);
    },
    [world, walker, H, tile, reach, target, trailVersion],
  );

  const tapRoom = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const { from } = roomView(r.width, r.height, world);
    let q = from(x, y);
    if (world === 'plane') {
      setTarget(q);
      return;
    }
    if (world === 'cylinder') q = [q[0], Math.max(0, Math.min(1, q[1]))];
    q = wrap(world, q).p;
    setTarget(nearestImage(world, walker.P, q).point);
  };
  const tapSee = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const q = planeView(r.width, r.height, walker.P, reach).from(x, y);
    setTarget(world === 'cylinder' ? [q[0], Math.max(0, Math.min(1, q[1]))] : q);
  };

  const status = home
    ? tile.mirrored
      ? 'Home again, but mirror-reversed: the pennant is on the other hand, though the walker never turned over. Only a non-orientable world can do this.'
      : `Home again after ${crossings} edge crossing${crossings === 1 ? '' : 's'}, having walked ${unwrapped.toFixed(2)} room widths in a straight line in the unwrapped plane.`
    : tile.mirrored
      ? 'The walker is now mirror-reversed: its pennant is on its right hand, and its own left turns look clockwise on the map. Cross the twisted edge again to undo it.'
      : null;

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <figure className="m-0">
          <figcaption className="px-3 pt-2 text-xs text-muted-foreground">The world, mapped from above</figcaption>
          <canvas
            ref={roomRef}
            tabIndex={0}
            onKeyDown={onKey(true)}
            onKeyUp={onKey(false)}
            onBlur={onBlur}
            onPointerDown={tapRoom}
            className="h-[300px] w-full cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Map of the room from above with the walker. Tap to send the walker there; arrow keys steer."
          />
        </figure>
        <figure className="m-0 border-t sm:border-l sm:border-t-0">
          <figcaption className="px-3 pt-2 text-xs text-muted-foreground">What the walker sees</figcaption>
          <canvas
            ref={seeRef}
            tabIndex={0}
            onKeyDown={onKey(true)}
            onKeyUp={onKey(false)}
            onBlur={onBlur}
            onPointerDown={tapSee}
            className="h-[300px] w-full cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="The walker’s view: copies of the room in every direction it can see. Tap to walk there; arrow keys steer."
          />
        </figure>
      </div>
      <DemoControls>
        <OptionGroup aria-label="World" options={WORLDS} value={world} onValueChange={(w) => reset(w)} />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={walking} onPressedChange={(on) => { setTarget(null); setWalking(on); }}>
            {walking ? 'Stop walking' : 'Walk'}
          </ToggleButton>
          <ActionButton onClick={() => turnBy(TURN_STEP)}>Turn left</ActionButton>
          <ActionButton onClick={() => turnBy(-TURN_STEP)}>Turn right</ActionButton>
          <ActionButton onClick={stepForward} disabled={walking}>
            Step forward
          </ActionButton>
          <ActionButton onClick={() => reset()}>Reset walker</ActionButton>
        </div>
        <LabeledSlider
          label="How far the walker sees"
          value={reach}
          min={1}
          max={4}
          step={0.25}
          displayValue={`${reach.toFixed(2)} room widths`}
          onValueChange={setReach}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={tile.mirrored ? 'mirrored' : 'normal'} label="handedness" tone={tile.mirrored ? 'rose' : 'emerald'} />
          <DemoStat value={crossings} label="edge crossings" />
          <DemoStat value={home ? 'yes' : away ? 'not yet' : 'at the start'} label="come home?" tone={home ? 'emerald' : undefined} />
          <DemoStat value={`${fromStart.toFixed(2)} / ${unwrapped.toFixed(2)}`} label="from the start: in the world / unwrapped" />
        </div>
        <DemoCallout tone={home && !tile.mirrored ? 'emerald' : tile.mirrored ? 'rose' : undefined}>{status ?? ABOUT[world]}</DemoCallout>
        <Legend>
          <Key colour={INK.accent}>the walker (white pennant on its left hand)</Key>
          <Key colour={INK.loop}>its path</Key>
          <Key colour={INK.surface}>the room</Key>
          <Key colour="#e2e8f0">L-shaped house: shows mirror images</Key>
        </Legend>
        <DemoNote>
          Tap either picture to walk there (on the map, by the shortest way), or click a picture and steer with the arrow keys. Edges with the same colour are glued,
          arrows matching. In the second picture the walker always walks in a straight line; each square is a copy of the room, and the ringed walker is the real one.
          Distances are in room widths.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
