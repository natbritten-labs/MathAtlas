/**
 * The mathematics behind the Hopf room.
 *
 * A point of the three-sphere is a pair of complex numbers (z₁, z₂) with |z₁|² + |z₂|² = 1, stored as
 * [Re z₁, Im z₁, Re z₂, Im z₂]. The Hopf map sends it to a point of the ordinary sphere, and all the
 * points e^{is}(z₁, z₂) land on the same place: they are its circle.
 *
 * Multiplying every pair by one SU(2) matrix turns the three-sphere. It carries circles to circles, and
 * on the ordinary sphere below it is an ordinary rotation. So rolling the ball turns four-dimensional space.
 */
export type Vec3 = [number, number, number];
export type Pair = [number, number, number, number];
/** The matrix [[a, b], [−b̄, ā]], stored as [Re a, Im a, Re b, Im b] */
export type Turn = [number, number, number, number];

export const STILL: Turn = [1, 0, 0, 0];

/** The Hopf map */
export function hopfMap([a, b, c, d]: Pair): Vec3 {
  return [2 * (a * c + b * d), 2 * (b * c - a * d), a * a + b * b - c * c - d * d];
}

/** One point of the three-sphere above the given point of the sphere */
export function lift([x, y, z]: Vec3): Pair {
  const first = Math.sqrt(Math.max(0, (1 + z) / 2));
  const second = Math.sqrt(Math.max(0, (1 - z) / 2));
  const angle = Math.atan2(y, x);
  return [first * Math.cos(angle), first * Math.sin(angle), second, 0];
}

export function applyTurn([p, q, r, s]: Turn, [a, b, c, d]: Pair): Pair {
  return [
    p * a - q * b + r * c - s * d,
    p * b + q * a + r * d + s * c,
    -(r * a + s * b) + p * c + q * d,
    -(r * b - s * a) + p * d - q * c,
  ];
}

/** Do `first`, then `second`. The result is kept at unit length so rounding never builds up. */
export function compose(second: Turn, first: Turn): Turn {
  // The first column of a matrix [[a, b], [−b̄, ā]] is (a, −b̄), and it determines the rest.
  const [a, b, c, d] = applyTurn(second, [first[0], first[1], -first[2], first[3]]);
  const size = Math.hypot(a, b, c, d);
  return [a / size, b / size, -c / size, d / size];
}

export const undo = ([p, q, r, s]: Turn): Turn => [p, -q, -r, -s];

/** The turn of four-dimensional space that rotates the ball about `axis` */
export function turnAbout(axis: Vec3, angle: number): Turn {
  const size = Math.hypot(...axis);
  if (size < 1e-12) return STILL;
  const c = Math.cos(angle / 2);
  const s = Math.sin(angle / 2) / size;
  return [c, s * axis[2], -s * axis[1], s * axis[0]];
}

/** Where a turn carries a point of the ball */
export const turnPoint = (turn: Turn, point: Vec3): Vec3 => hopfMap(applyTurn(turn, lift(point)));

/** Stereographic projection from (0, 0, 0, 1) into ordinary space */
export const project = ([a, b, c, d]: Pair): Vec3 => [a / (1 - d), b / (1 - d), c / (1 - d)];

/** The circle over a point, seen in ordinary space */
export function circleOver(point: Vec3, count: number, turn: Turn = STILL): Vec3[] {
  const [a, b, c, d] = applyTurn(turn, lift(point));
  return Array.from({ length: count }, (_, k) => {
    const s = ((k + 0.5) / count) * 2 * Math.PI;
    const [x, y] = [Math.cos(s), Math.sin(s)];
    return project([a * x - b * y, a * y + b * x, c * x - d * y, c * y + d * x]);
  });
}

export function onSphere(height: number, longitude: number): Vec3 {
  const r = Math.sqrt(Math.max(0, 1 - height * height));
  return [r * Math.cos(longitude), r * Math.sin(longitude), height];
}

/** The room's colours, around the ball: brass, coral, violet, blue, ice and cream */
const PALETTE = ['#f2a33a', '#f0564f', '#c13f9a', '#6a45e8', '#2f7df6', '#4fc0e0', '#ffd56b'];
const LINEAR = PALETTE.map((hex) =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }),
);

/** Colour of a point on the ball and of its circle, in linear light */
export function colourOf([x, y, z]: Vec3): Vec3 {
  // The seam between colours leans with height, so shells inside one another never line up.
  const turn = Math.atan2(y, x) / (2 * Math.PI) + 0.18 * z + 2;
  const place = (turn % 1) * LINEAR.length;
  const i = Math.floor(place);
  const f = (place - i) ** 2 * (3 - 2 * (place - i));
  const from = LINEAR[i % LINEAR.length];
  const to = LINEAR[(i + 1) % LINEAR.length];
  return [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * f) as Vec3;
}

export interface Fibre {
  point: Vec3;
  /** Seconds into the opening when its circle starts to grow */
  birth: number;
}

/** The two points that open the room */
export const FIRST = onSphere(0.12, -0.9);
export const SECOND = onSphere(0.12, 1.1);

/**
 * The circles that fill the room, in the order they appear: one, a second, the ring through both (whose
 * circles make a torus), then a ribbon winding from pole to pole.
 */
export function fillSpace(detail: number): Fibre[] {
  const fibres: Fibre[] = [
    { point: FIRST, birth: 0.9 },
    { point: SECOND, birth: 3.6 },
  ];
  const ring = Math.round(56 * detail);
  for (let k = 1; k < ring; k++) {
    fibres.push({ point: onSphere(0.12, -0.9 + (k / ring) * 2 * Math.PI), birth: 6.6 + (k / ring) * 2.2 });
  }
  const bands = [0.95, 0.78, 0.5, -0.3, -0.62];
  bands.forEach((height, band) => {
    const count = Math.round((26 + 34 * Math.sqrt(1 - height * height)) * detail);
    for (let k = 0; k < count; k++) {
      const along = k / count;
      // Each band is left open for part of the way round, so you can see the ones inside it.
      fibres.push({
        point: onSphere(height + 0.05 * Math.sin(2 * Math.PI * along), band * 0.95 + along * 1.5 * Math.PI),
        birth: 9.6 + band * 0.45 + along * 1.6,
      });
    }
  });
  fibres.push({ point: [0, 0, 1], birth: 9.4 }, { point: [0, 0, -1], birth: 12.4 });
  return fibres;
}
