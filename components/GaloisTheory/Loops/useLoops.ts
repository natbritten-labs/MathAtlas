import { useReducer, useRef, type RefObject } from 'react';
import { abs, add, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { arrival, carry, type Coefs } from '@/lib/galois/monodromy';
import { useSimLoop, type P2 } from '../shared/kit';

export interface Closed { path: Complex[]; perm: number[]; tag: string | null }
interface Live { t: Complex; roots: Complex[]; path: Complex[]; trails: P2[][]; blocked: boolean; away: boolean; queue: Complex[]; at: number; speed: number; tag: string | null }
const HOME = 0.05;
/** One number t moves in the plane, by hand or along a given path, and the roots of its equation follow. */
export function useLoops({ at, base, start, box, scale: size = 1, onClose, onStep }: {
  at: (t: Complex) => Coefs;
  base: Complex;
  start: readonly Complex[];
  box: RefObject<Element | null>;
  /** The size of the picture, for steps and for how near counts as home. */
  scale?: number;
  onClose?: (loop: Closed) => void;
  onStep?: (from: Complex, to: Complex) => boolean;
}) {
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const fresh = (): Live => ({ t: base, roots: start.slice(), path: [base], trails: start.map((z) => [[z.re, z.im]]), blocked: false, away: false, queue: [], at: 0, speed: 1, tag: null });
  const ref = useRef<Live | null>(null);
  const given = useRef({ base, start });
  if (!ref.current || given.current.base !== base || given.current.start !== start) { ref.current = fresh(); given.current = { base, start }; }
  const live = ref.current;
  /** Moves in small steps; false when two roots would meet on the way. */
  const go = (to: Complex): boolean => {
    const from = live.t;
    const n = Math.max(1, Math.ceil(abs(sub(to, from)) / (0.02 * size)));
    for (let i = 1; i <= n; i++) {
      const next = i === n ? to : add(scale(from, 1 - i / n), scale(to, i / n));
      const r = carry(at(live.t), at(next), live.roots);
      if (!r || onStep?.(live.t, next) === false) { live.blocked = true; return false; }
      live.roots = r;
      live.t = next;
      live.path.push(next);
      r.forEach((z, k) => {
        const l = live.trails[k];
        const e = l[l.length - 1];
        if (Math.hypot(z.re - e[0], z.im - e[1]) > 0.006) l.push([z.re, z.im]);
        if (l.length > 1500) l.splice(0, l.length - 1500);
      });
    }
    live.blocked = false;
    return true;
  };
  const rest = () => { live.trails = live.roots.map((z) => [[z.re, z.im]]); live.path = [live.t]; };
  const close = () => {
    if (live.t !== base) go(base);
    const perm = arrival(start, live.roots);
    live.away = false;
    if (perm) onClose?.({ path: live.path.slice(), perm, tag: live.tag });
  };
  const running = live.queue.length > 0;
  const advance = (length: number) => {
    let left = length;
    while (left > 0 && live.at < live.queue.length) {
      const to = live.queue[live.at];
      left -= Math.max(1e-6, abs(sub(to, live.t)));
      if (!go(to)) { live.queue = []; break; }
      live.at++;
    }
    if (live.queue.length && live.at >= live.queue.length) { live.queue = []; close(); }
  };
  useSimLoop((dt) => { advance(dt * live.speed * size); draw(); }, running, box);
  return {
    live, running, redraw: draw,
    /** By hand. A path that comes back near its start is closed. */
    drag: (to: Complex) => {
      if (live.queue.length) { live.queue = []; live.away = true; }
      if (!live.away && live.path.length < 2) { rest(); live.tag = null; }
      const far = abs(sub(to, base));
      if (live.away && far < HOME * size) { if (go(to)) close(); } else {
        if (!live.away && far > 2.4 * HOME * size) live.away = true;
        go(to);
      }
      draw();
    },
    /** Starts from home with the roots in their first places. */
    play: (path: readonly Complex[], tag: string | null = null, speed = 1) => { Object.assign(live, fresh(), { queue: path.slice(1), at: 0, speed, tag }); draw(); },
    finish: () => { advance(1e9); draw(); },
    speed: (v: number) => { live.speed = v; },
    reset: () => { Object.assign(live, fresh()); draw(); },
  };
}
