'use client';

import React, { useCallback, useRef, useState, type RefObject } from 'react';
import { FACES, NORMAL, SOLVED, STICKERS, doMoves, moveText, type Face, type Move } from '@/lib/group-theory/cube';
import { inverse, type Perm } from '@/lib/group-theory/perm';
import { UPRIGHT, add, apply, combine, cross, dot, scale, tidy, turn, undo, type Mat3, type Vec } from '@/lib/group-theory/solids';
import { ActionButton, INK, blend, mark, useStill } from '../shared/kit';
import { Space, TILTED } from '../shared/Space';
import { drawGround, inOutline, lit, project, type Spot, type View } from '../shared/perspective';

const PAINT: Record<Face, string> = { U: '#f8fafc', D: '#facc15', F: '#22c55e', B: '#3b82f6', R: '#ef4444', L: '#fb923c' };
const PLASTIC = '#111827';
/** Half the width of a small cube, in the units of the scene. */
const HALF = 0.235;
/** How far to push a sticker for a quarter-turn, in widths of a small cube. A sticker on the rim of a layer travels 2.4, and a little less is easier on the hand. */
const TRAVEL = 2;

interface Live {
  face: Face;
  /** Clockwise quarter-turns so far. */
  angle: number;
  /** Where it is heading, or null while it is held. */
  goal: number | null;
  hand: boolean;
}
export interface Cube {
  /** Sticker i of the solved cube is now in place state[i]. */
  state: Perm;
  /** Turns made since the cube was last put into a position. */
  log: Move[];
  /** Turns still waiting to be made. */
  waiting: number;
  play: (moves: readonly Move[]) => void;
  /** A turn made by hand: it takes the place of any that are waiting. */
  press: (move: Move) => void;
  put: (p: Perm) => void;
  stop: () => void;
  step: (dt: number) => boolean;
  now: RefObject<Perm>;
  live: RefObject<Live | null>;
  finish: () => void;
  /** Take hold of a layer. */
  hold: (face: Face) => void;
}

/** A cube that makes its turns one after another. `rate` is in quarter-turns a second. `onHand` runs whenever a hand takes over. */
export function useCube(start: Perm = SOLVED, { rate = 3.2, onHand }: { rate?: number; onHand?: () => void } = {}): Cube {
  const now = useRef<Perm>(start);
  const live = useRef<Live | null>(null);
  const queue = useRef<Move[]>([]);
  const [state, setState] = useState<Perm>(start);
  const [log, setLog] = useState<Move[]>([]);
  const [waiting, setWaiting] = useState(0);
  const still = useStill();
  const settings = useRef({ rate, onHand, still });
  settings.current = { rate, onHand, still };

  const commit = useCallback(() => {
    const l = live.current;
    if (!l) return;
    live.current = null;
    const quarters = (((l.goal ?? Math.round(l.angle)) % 4) + 4) % 4;
    if (!quarters) return;
    const move: Move = { face: l.face, quarters: quarters as 1 | 2 | 3 };
    now.current = doMoves([move], now.current);
    setState(now.current);
    setLog((old) => [...old, move]);
  }, []);
  const clear = () => {
    queue.current = [];
    setWaiting(0);
  };
  const finish = useCallback(() => {
    clear();
    commit();
  }, [commit]);
  const hold = useCallback((face: Face) => {
    finish();
    settings.current.onHand?.();
    live.current = { face, angle: 0, goal: null, hand: true };
  }, [finish]);
  return {
    state, log, waiting, now, live, finish, hold,
    press: useCallback((move) => {
      hold(move.face);
      live.current!.goal = move.quarters === 3 ? -1 : move.quarters;
    }, [hold]),
    stop: useCallback(clear, []),
    play: useCallback((moves) => {
      queue.current.push(...moves);
      setWaiting(queue.current.length);
    }, []),
    put: useCallback((p) => {
      clear();
      live.current = null;
      now.current = p;
      setState(p);
      setLog([]);
    }, []),
    step: useCallback((dt) => {
      const { rate: speed, still: jump } = settings.current;
      if (!live.current) {
        const next = queue.current.shift();
        if (!next) return false;
        setWaiting(queue.current.length);
        live.current = { face: next.face, angle: 0, goal: next.quarters === 3 ? -1 : next.quarters, hand: false };
      }
      const l = live.current;
      if (l.goal === null) return true;
      const d = l.goal - l.angle;
      const reach = (l.hand ? Math.max(5, speed) : speed) * dt;
      if (jump || Math.abs(d) <= reach) commit();
      else l.angle += Math.sign(d) * reach;
      return true;
    }, [commit]),
  };
}

const AXES: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const layerTurn = (l: Live | null): Mat3 => (l ? turn(NORMAL[l.face], (-l.angle * Math.PI) / 2) : UPRIGHT);
const CUBIES: Vec[] = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z): Vec => [x, y, z]))).filter((c) => c.some((v) => v !== 0));
const placeAt = new Map(STICKERS.map((s, i) => [`${s.at.join()}|${s.facing.join()}`, i]));

/** A quadrilateral with rounded corners. */
function rounded(ctx: CanvasRenderingContext2D, q: readonly Spot[], t: number) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = [q[(i + 3) % 4], q[i], q[(i + 1) % 4]];
    const [sx, sy] = [b.x + (a.x - b.x) * t, b.y + (a.y - b.y) * t];
    if (i) ctx.lineTo(sx, sy);
    else ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(b.x, b.y, b.x + (c.x - b.x) * t, b.y + (c.y - b.y) * t);
  }
  ctx.closePath();
}

export interface CubeLook {
  /** 0 leaves a sticker as it is, 1 fades it into the dark. */
  fade?: (place: number) => number;
  colour?: (place: number) => string | null;
  letters?: boolean;
}

/** The cube puzzle. Dragging a sticker turns its layer; dragging anywhere else turns the whole cube. */
export function CubeView({
  cube, height = 420, label, look = {}, onPick, over, turnRef, locked = false, spin = 0, scaleBy = 0.37,
}: {
  cube: Cube;
  height?: number;
  label: string;
  look?: CubeLook;
  onPick?: (place: number) => void;
  /** Drawn on top. `at` gives the place on the canvas of a point in the cube, where the small cubes are one apart. */
  over?: (ctx: CanvasRenderingContext2D, at: (p: Vec) => Spot, view: View) => void;
  turnRef?: RefObject<Mat3>;
  /** Layers cannot be turned by hand. */
  locked?: boolean;
  spin?: number;
  scaleBy?: number;
}) {
  const own = useRef<Mat3>(TILTED);
  const orientation = turnRef ?? own;
  const shown = useRef<{ place: number; outline: Spot[] }[]>([]);
  const pick = (x: number, y: number) => [...shown.current].reverse().find((s) => inOutline(x, y, s.outline))?.place ?? -1;

  const draw = (ctx: CanvasRenderingContext2D, view: View) => {
    drawGround(ctx, view, INK.chosen, 0.1);
    const live = cube.live.current;
    const from = inverse(cube.now.current);
    const m = layerTurn(live);
    const n = live ? NORMAL[live.face] : NORMAL.R;
    const k = n.findIndex((v) => v !== 0);
    const side = n[k];
    // The eye, seen from the cube and from the layer that is turning, in widths of a small cube.
    const eye = scale(apply(undo(view.turn), [0, 0, 5]), 1 / (2 * HALF));
    const eyeLayer = apply(undo(m), eye);
    const inLayer = (c: Vec) => !!live && c[k] === side;
    const far = (c: Vec) => {
      const e = inLayer(c) ? eyeLayer : eye;
      return AXES.reduce((s, _, i) => (i === k ? s : s + Math.abs(c[i] - e[i])), 0);
    };
    const order = [...CUBIES].sort((a, b) => Math.abs(b[k] - eye[k]) - Math.abs(a[k] - eye[k]) || far(b) - far(a));
    const next: typeof shown.current = [];
    const turning = live && Math.abs(live.angle - Math.round(live.angle)) > 1e-3;
    for (const c of order) {
      const moving = inLayer(c);
      const e = moving ? eyeLayer : eye;
      for (let i = 0; i < 3; i++) for (const sgn of [-1, 1]) {
        const outer = c[i] === sgn;
        // Inner sides show only in the gap beside a turning layer.
        if (!outer && !(turning && i === k)) continue;
        if (sgn * e[i] < sgn * c[i] + 0.5) continue;
        const f = scale(AXES[i], sgn);
        const [u, v] = [AXES[(i + 1) % 3], AXES[(i + 2) % 3]];
        const corner = (a: number, b: number, up: number): Spot => {
          const p = add(add(c, scale(f, 0.5 + up)), add(scale(u, a), scale(v, b)));
          return project(view, scale(moving ? apply(m, p) : p, 2 * HALF));
        };
        const square = (r: number, up = 0) => [corner(-r, -r, up), corner(r, -r, up), corner(r, r, up), corner(-r, r, up)];
        const body = square(0.5);
        const normal = apply(view.turn, moving ? apply(m, f) : f);
        rounded(ctx, body, 0.12);
        ctx.fillStyle = lit(PLASTIC, normal);
        ctx.fill();
        ctx.strokeStyle = '#030712';
        ctx.lineWidth = 1;
        ctx.stroke();
        if (!outer) continue;
        const place = placeAt.get(`${c.join()}|${f.join()}`)!;
        next.push({ place, outline: body });
        const face = place < 48 ? STICKERS[from[place]].face : STICKERS[place].face;
        const fade = look.fade?.(place) ?? 0;
        const colour = look.colour?.(place) ?? PAINT[face];
        rounded(ctx, square(0.42, 0.012), 0.24);
        ctx.fillStyle = blend(blend(lit(colour, normal, 1.15), colour, 0.45), '#1a2234', 0.86 * fade);
        ctx.fill();
        if (look.letters || place >= 48) {
          const o = corner(0, 0, 0.012);
          mark(ctx, face, o.x, o.y, Math.max(10, view.scale * HALF * 0.62 * Math.max(0.5, normal[2])), fade > 0.5 ? 'rgba(226, 232, 240, 0.35)' : 'rgba(2, 6, 23, 0.72)');
        }
      }
    }
    shown.current = next;
    over?.(ctx, (p) => project(view, scale(p, 2 * HALF)), view);
  };

  return (
    <Space
      height={height}
      scale={scaleBy}
      turnRef={orientation}
      spin={spin}
      touch="grab"
      label={label}
      frame={cube.step}
      draw={draw}
      onTap={onPick && ((x, y) => {
        const place = pick(x, y);
        if (place >= 0) onPick(place);
      })}
      onGrab={locked ? undefined : (x, y, view) => {
        const place = pick(x, y);
        if (place < 0) return null;
        const { at, facing } = STICKERS[place];
        const here = add(at, scale(facing, 0.5));
        const o = project(view, scale(here, 2 * HALF));
        const ways = AXES.filter((a) => dot(a, facing) === 0).map((t) => {
          const p = project(view, scale(add(here, scale(t, 0.1)), 2 * HALF));
          return { t, x: (p.x - o.x) * 10, y: (p.y - o.y) * 10 };
        });
        let way: { gx: number; gy: number; sign: number } | 'whole' | null = null;
        let last = [x, y];
        // Quarter-turns a second, so that a flick carries the layer on.
        let speed = 0;
        let then = performance.now();
        return {
          move: (px, py) => {
            const [dx, dy] = [px - x, py - y];
            if (!way) {
              if (Math.hypot(dx, dy) < 8) return;
              const along = (w: (typeof ways)[number]) => Math.abs(dx * w.x + dy * w.y) / Math.max(1e-6, Math.hypot(w.x, w.y));
              const w = along(ways[0]) > along(ways[1]) ? ways[0] : ways[1];
              // Pushing the sticker along t turns the cube about facing × t.
              const axis = cross(facing, w.t);
              const layer = Math.round(dot(axis, at));
              if (!layer) way = 'whole';
              else {
                const face = FACES.find((f) => dot(NORMAL[f], axis) === layer)!;
                // Seen nearly edge on, a side of the cube is only a few pixels wide: do not let the layer run away.
                const size = Math.max(w.x * w.x + w.y * w.y, (0.5 * view.scale * 2 * HALF) ** 2);
                way = { gx: w.x / size, gy: w.y / size, sign: -layer };
                cube.hold(face);
                then = performance.now();
              }
            }
            if (way === 'whole') {
              const s = 2.6 / Math.max(180, Math.min(view.width, view.height));
              orientation.current = tidy(combine(combine(orientation.current, turn([0, 1, 0], (px - last[0]) * s)), turn([1, 0, 0], (py - last[1]) * s)));
              last = [px, py];
            } else if (cube.live.current) {
              const l = cube.live.current;
              const angle = Math.max(-2, Math.min(2, (way.sign * (dx * way.gx + dy * way.gy)) / TRAVEL));
              const time = performance.now();
              const dt = Math.max(0.004, (time - then) / 1000);
              speed += (1 - Math.exp(-dt / 0.04)) * ((angle - l.angle) / dt - speed);
              [l.angle, then] = [angle, time];
            }
          },
          end: () => {
            const l = cube.live.current;
            if (!l || l.goal !== null) return;
            const flick = performance.now() - then < 90 ? Math.max(-0.45, Math.min(0.45, 0.16 * speed)) : 0;
            l.goal = Math.max(-2, Math.min(2, Math.round(l.angle + flick)));
          },
        };
      }}
      onKey={(key) => {
        const face = FACES.find((f) => f === key.toUpperCase());
        if (!face || locked) return false;
        cube.press({ face, quarters: key === face ? 3 : 1 });
        return true;
      }}
    />
  );
}

/** A button for each quarter-turn, for those who would rather press than drag. */
export function TurnButtons({ cube }: { cube: Cube }) {
  return (
    <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
      {FACES.flatMap((face) => ([1, 3] as const).map((quarters) => (
        <ActionButton key={face + quarters} onClick={() => cube.press({ face, quarters })}>{moveText({ face, quarters })}</ActionButton>
      )))}
    </div>
  );
}
