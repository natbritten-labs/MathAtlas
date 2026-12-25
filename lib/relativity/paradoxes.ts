import { gamma, measuredIn, type Event2 } from './minkowski';

/**
 * The ladder and the barn, in the barn's frame. The barn fills −width ≤ x ≤ 0. The front of the ladder
 * reaches the far door at x = 0 when t = 0. If that door stays shut, the news runs back along the ladder
 * at the speed of light (nothing could be stiffer), and each part stops when it hears.
 */
export interface Ladder {
  /** Length of the ladder at rest, width of the barn, speed. */
  length: number;
  width: number;
  beta: number;
  crash: boolean;
}
/** When and where the part a fraction s back from the front comes to rest. */
export function stopsAt({ length, beta }: Ladder, s: number): Event2 {
  const t = (s * length) / (gamma(beta) * (1 + beta));
  return { x: -t, t };
}
/** The rear of the ladder passes the near door. */
export function rearEnters(l: Ladder): Event2 {
  const short = l.length / gamma(l.beta);
  if (l.crash) {
    // It may never get in at all.
    const stop = stopsAt(l, 1);
    if (stop.x <= -l.width) return { x: -l.width, t: Infinity };
  }
  return { x: -l.width, t: (short - l.width) / l.beta };
}
/** Where a part of the ladder is, in a frame moving at f, when that frame's clocks read `now`. */
export function partAt(l: Ladder, s: number, f: number, now: number): { x: number; stopped: boolean } {
  const x0 = (-s * l.length) / gamma(l.beta);
  const moving = measuredIn(f, now, x0, l.beta);
  if (!l.crash) return { x: moving.x, stopped: false };
  const stop = stopsAt(l, s);
  if (moving.here.t <= stop.t) return { x: moving.x, stopped: false };
  return { x: measuredIn(f, now, stop.x, 0).x, stopped: true };
}
/** Length of the crushed ladder at the moment its rear stops. */
export const crushed = ({ length, beta }: Ladder) => length * Math.sqrt((1 - beta) / (1 + beta));

/**
 * A letter at w times light speed (in the sender's frame) to a friend at x = d + βt, answered at w times
 * light speed in the friend's frame. When the answer is back, by the sender's clock; the letter left at 0.
 */
export function telegraph(d: number, beta: number, w: number): { read: Event2; answered: Event2 } | null {
  if (w <= beta) return null;
  const t = d / (w - beta);
  const read = { x: d + beta * t, t };
  return { read, answered: { x: 0, t: t + (read.x * (1 - beta * w)) / (w - beta) } };
}
/** The friend must recede faster than this for the answer to arrive before the letter was sent. */
export const answerSpeed = (w: number) => (2 * w) / (1 + w * w);

/** One moment of a sweeping lamp: the light left at `t` in direction θ from straight ahead. */
export interface Beam {
  t: number;
  theta: number;
}
/** Spots of light now on a wall at distance D (light-seconds), with the speeds at which they move along it. */
export function spotsOnWall(history: readonly Beam[], now: number, D: number): { x: number; v: number }[] {
  const out: { x: number; v: number }[] = [];
  for (let i = 1; i < history.length; i++) {
    const a = history[i - 1];
    const b = history[i];
    const ta = a.t + D / Math.cos(a.theta);
    const tb = b.t + D / Math.cos(b.theta);
    if ((ta <= now) === (tb <= now)) continue;
    const u = (now - ta) / (tb - ta);
    const xa = D * Math.tan(a.theta);
    const xb = D * Math.tan(b.theta);
    out.push({ x: xa + u * (xb - xa), v: (xb - xa) / (tb - ta) });
  }
  return out;
}
