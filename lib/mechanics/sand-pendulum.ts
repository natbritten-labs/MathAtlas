/**
 * The pendulum that draws in sand, for the room that opens the module: a bob
 * on a long wire, pouring sand on a floor that can turn.
 *
 * The wire may be Y-shaped: two wires come down from the ceiling and join, and
 * a single one hangs from the knot. Across the Y the whole length swings;
 * along it only the part below the knot does. With the knot at the ceiling
 * this is an ordinary (spherical) pendulum. The motion is exact for swings of
 * any size, with a drag of −γv on the bob as in the "Oscillations" lesson.
 *
 * SI units. x runs along the Y and y across it, in axes fixed in the hall;
 * the floor turns under them, anticlockwise positive.
 */
import { G_EARTH, rk4Step } from './integrators';
import { type Vec2, rotate2, vec2 } from './vec';

export interface Rig {
  /** From the ceiling to the tip of the bob. */
  length: number;
  /** From the knot to the tip of the bob; the same as `length` for a single wire. */
  lower: number;
  /** γ, per second. The size of the swing falls as e^(−γt/2). */
  damping: number;
}

/** The angle across the Y, the angle along it, and their rates. */
export type Swing = number[];

export interface Bob {
  p: Vec2;
  v: Vec2;
  /** Height of the tip above its lowest point, and how fast that grows. */
  rise: number;
  climb: number;
}

/** Height of the tip above the floor when the bob hangs at rest, m. */
export const CLEARANCE = 0.04;
/** Sand poured, m³/s. */
export const FLOW = 4.2e-6;

export function stepSwing(rig: Rig, s: Swing, h: number): Swing {
  const { lower, damping } = rig;
  const upper = rig.length - lower;
  return rk4Step((_, y, out) => {
    const [across, along, acrossRate, alongRate] = [y[0], y[1], y[2], y[3]];
    const reach = upper + lower * Math.cos(along);
    out[0] = acrossRate;
    out[1] = alongRate;
    out[2] = (2 * lower * Math.sin(along) * alongRate * acrossRate - G_EARTH * Math.sin(across)) / reach - damping * acrossRate;
    out[3] = (-Math.sin(along) * (reach * acrossRate * acrossRate + G_EARTH * Math.cos(across))) / lower - damping * alongRate;
  }, 0, s, h);
}

export function bobAt(rig: Rig, [across, along, acrossRate, alongRate]: Swing): Bob {
  const reach = rig.length - rig.lower + rig.lower * Math.cos(along);
  const reachRate = -rig.lower * Math.sin(along) * alongRate;
  return {
    p: vec2(rig.lower * Math.sin(along), reach * Math.sin(across)),
    v: vec2(rig.lower * Math.cos(along) * alongRate, reachRate * Math.sin(across) + reach * Math.cos(across) * acrossRate),
    rise: rig.length - reach * Math.cos(across),
    climb: reach * Math.sin(across) * acrossRate - reachRate * Math.cos(across),
  };
}

/** The swing that has the bob above the point p with horizontal velocity v. */
export function swingFrom(rig: Rig, p: Vec2, v: Vec2 = vec2()): Swing {
  const along = Math.asin(p.x / rig.lower);
  const reach = rig.length - rig.lower + rig.lower * Math.cos(along);
  const across = Math.asin(p.y / reach);
  const alongRate = v.x / (rig.lower * Math.cos(along));
  const reachRate = -p.x * alongRate;
  return [across, along, (v.y - reachRate * Math.sin(across)) / (reach * Math.cos(across)), alongRate];
}

/** Kinetic and potential energy for each kilogram of the bob, J. */
export function swingEnergy(rig: Rig, s: Swing): number {
  const { v, rise, climb } = bobAt(rig, s);
  return 0.5 * (v.x * v.x + v.y * v.y + climb * climb) + G_EARTH * rise;
}

/** Time a grain takes to fall from the tip. It leaves with the velocity of the bob. */
export function fallTime({ rise, climb }: Bob): number {
  return (climb + Math.sqrt(climb * climb + 2 * G_EARTH * (CLEARANCE + rise))) / G_EARTH;
}

/** Everything that moves. */
export interface Drawing {
  swing: Swing;
  /** Angle the floor has turned through, and its rate, rad and rad/s. */
  floor: number;
  turning: number;
  /** Where the last grain to leave will land, in axes that turn with the floor. */
  spot: Vec2 | null;
}

/** Sand laid evenly from one point of the floor to another, in m and m³. */
export interface Stroke {
  from: Vec2;
  to: Vec2;
  volume: number;
  /** How long after it left the bob it lands, s. */
  fall: number;
}

/** Where a grain that leaves now will land on the floor, which goes on turning while it falls. */
function landing(rig: Rig, d: Drawing): Vec2 {
  const bob = bobAt(rig, d.swing);
  const fall = fallTime(bob);
  return rotate2(vec2(bob.p.x + bob.v.x * fall, bob.p.y + bob.v.y * fall), -(d.floor + d.turning * fall));
}

/** Move everything on by h, and say where the sand that leaves meanwhile will land. */
export function stepDrawing(rig: Rig, d: Drawing, h: number): Stroke {
  const from = d.spot ?? landing(rig, d);
  d.swing = stepSwing(rig, d.swing, h);
  d.floor += d.turning * h;
  d.spot = landing(rig, d);
  return { from, to: d.spot, volume: FLOW * h, fall: fallTime(bobAt(rig, d.swing)) };
}
