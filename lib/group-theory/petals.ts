/**
 * The groups that the opening of the module draws with, each as a list of ways to carry one brush
 * stroke to all its places: a turn about an axis, and for half of them a mirror first.
 */
import { axisAngle, cross, dot, turnGroup, unit, type SolidName, type Vec } from './solids';

export interface Copy {
  axis: Vec;
  angle: number;
  /** −1 if the stroke is reflected through the centre before it is turned */
  flip: 1 | -1;
  /** 0 to 1, the order in which the copies leave: those about the first axis go first */
  wait: number;
  /** Which of the coloured families this copy is in */
  hue: number;
}

export interface Kaleidoscope {
  /** The solid whose symmetries these are */
  name: SolidName;
  mirrors: boolean;
  /** The first corner of the solid, and how many turns there are about it */
  corner: Vec;
  about: number;
  copies: Copy[];
}

/** Every symmetry of a solid: all its turns, and with `mirrors` those that need a mirror as well */
export function kaleidoscope(name: SolidName, corner: Vec, mirrors = false): Kaleidoscope {
  const c = unit(corner);
  const { turns } = turnGroup(name);
  const list = turns.map((m) => axisAngle(m));
  const here = list.filter(({ axis, angle }) => angle < 1e-6 || length2(cross(axis, c)) < 1e-9);
  const about = here.length;
  const copies: Copy[] = [];
  for (const flip of mirrors ? ([1, -1] as const) : ([1] as const)) {
    turns.forEach((m, i) => {
      const { axis, angle } = list[i];
      const own = angle < 1e-6 || length2(cross(axis, c)) < 1e-9;
      // The corner that this copy ends up at, which decides when it leaves
      const at: Vec = [m[0] * c[0] + m[1] * c[1] + m[2] * c[2], m[3] * c[0] + m[4] * c[1] + m[5] * c[2], m[6] * c[0] + m[7] * c[1] + m[8] * c[2]];
      const away = (1 - dot(at, c)) / 2;
      copies.push({ axis, angle, flip, wait: own && flip === 1 ? 0 : 0.35 + 0.65 * away, hue: away });
    });
  }
  return { name, mirrors, corner: c, about, copies };
}

const length2 = (v: Vec) => dot(v, v);
