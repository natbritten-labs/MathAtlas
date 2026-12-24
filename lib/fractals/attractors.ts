/** The flows and plane maps shown in the lessons on attractors. Their order is part of shared links, so add new ones at the end. */

export interface Flow {
  name: string;
  description: string;
  params: Record<string, number>;
  derivative: (
    x: number,
    y: number,
    z: number,
    params: Record<string, number>
  ) => [number, number, number];
  /** A start from which the orbit settles onto the attractor. */
  start: [number, number, number];
  /** A time step small enough for rk4. */
  step: number;
  /** The equations, one line each. */
  equations: string[];
}

const lorenzAttractor: Flow = {
  name: 'Lorenz',
  description: 'Edward Lorenz, 1963: three equations left over from a model of convection.',
  params: { sigma: 10, rho: 28, beta: 8 / 3 },
  derivative: (x, y, z, { sigma, rho, beta }) => [
    sigma * (y - x),
    x * (rho - z) - y,
    x * y - beta * z,
  ],
  start: [1, 1, 20],
  step: 0.005,
  equations: ['x′ = σ(y − x)', 'y′ = x(ρ − z) − y', 'z′ = xy − βz'],
};

const rosslerAttractor: Flow = {
  name: 'Rössler',
  description: 'Otto Rössler, 1976: one fold and a single product of variables.',
  params: { a: 0.2, b: 0.2, c: 5.7 },
  derivative: (x, y, z, { a, b, c }) => [
    -y - z,
    x + a * y,
    b + z * (x - c),
  ],
  start: [1, 1, 0],
  step: 0.01,
  equations: ['x′ = −y − z', 'y′ = x + ay', 'z′ = b + z(x − c)'],
};

const chenAttractor: Flow = {
  name: 'Chen',
  description: 'Guanrong Chen and Tetsushi Ueta, 1999: a relative of Lorenz’s system.',
  params: { a: 40, b: 3, c: 28 },
  derivative: (x, y, z, { a, b, c }) => [
    a * (y - x),
    (c - a) * x - x * z + c * y,
    x * y - b * z,
  ],
  start: [1, 1, 20],
  step: 0.002,
  equations: ['x′ = a(y − x)', 'y′ = (c − a)x − xz + cy', 'z′ = xy − bz'],
};

const aizawaAttractor: Flow = {
  name: 'Aizawa',
  description: 'A sphere with a tube through its axis, usually credited to Yoji Aizawa.',
  params: { a: 0.95, b: 0.7, c: 0.6, d: 3.5, e: 0.25, f: 0.1 },
  derivative: (x, y, z, { a, b, c, d, e, f }) => [
    (z - b) * x - d * y,
    d * x + (z - b) * y,
    c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x,
  ],
  start: [0.1, 0, 0],
  step: 0.01,
  equations: ['x′ = (z − b)x − dy', 'y′ = dx + (z − b)y', 'z′ = c + az − z³/3 − (x² + y²)(1 + ez) + fzx³'],
};

const thomasAttractor: Flow = {
  name: 'Thomas',
  description: 'René Thomas, 1999: the same rule for all three variables, taken in turn.',
  // The value 0.208186 often quoted is where chaos sets in, and its exponent is barely above zero.
  params: { b: 0.18 },
  derivative: (x, y, z, { b }) => [
    Math.sin(y) - b * x,
    Math.sin(z) - b * y,
    Math.sin(x) - b * z,
  ],
  start: [1, 0, 0.5],
  step: 0.03,
  equations: ['x′ = sin y − bx', 'y′ = sin z − by', 'z′ = sin x − bz'],
};

const halvorsenAttractor: Flow = {
  name: 'Halvorsen',
  description: 'Three identical arms: turning x, y and z about changes nothing.',
  // The value 1.89 often quoted settles to a closed loop (largest exponent zero); at 1.4 the motion is chaotic.
  params: { a: 1.4 },
  derivative: (x, y, z, { a }) => [
    -a * x - 4 * y - 4 * z - y * y,
    -a * y - 4 * z - 4 * x - z * z,
    -a * z - 4 * x - 4 * y - x * x,
  ],
  start: [-1.5, -1.5, 0.5],
  step: 0.004,
  equations: ['x′ = −ax − 4y − 4z − y²', 'y′ = −ay − 4z − 4x − z²', 'z′ = −az − 4x − 4y − x²'],
};

const dadrasAttractor: Flow = {
  name: 'Dadras',
  description: 'Sara Dadras and Hamid Reza Momeni, 2009.',
  params: { a: 3, b: 2.7, c: 1.7, d: 2, e: 9 },
  derivative: (x, y, z, { a, b, c, d, e }) => [
    y - a * x + b * y * z,
    c * y - x * z + z,
    d * x * y - e * z,
  ],
  start: [1, 1, 0],
  step: 0.005,
  equations: ['x′ = y − ax + byz', 'y′ = cy − xz + z', 'z′ = dxy − ez'],
};

const sprottAttractor: Flow = {
  name: 'Sprott',
  description: 'After case B of Julien Clinton Sprott’s 1994 search for the simplest chaotic flows, with a friction term added.',
  params: { a: 0.4, b: 1.0 },
  derivative: (x, y, z, { a, b }) => [
    y * z,
    x - y,
    b - x * y - a * z,
  ],
  start: [0.1, 0.1, 0.1],
  step: 0.01,
  equations: ['x′ = yz', 'y′ = x − y', 'z′ = b − xy − az'],
};

export interface PlaneMap {
  name: string;
  description: string;
  params: Record<string, number>;
  iterate: (
    x: number,
    y: number,
    params: Record<string, number>
  ) => [number, number];
  equations: string[];
}

const henonMap: PlaneMap = {
  name: 'Hénon',
  description: 'Michel Hénon, 1976: one fold and one squeeze, the simplest map with a strange attractor in the plane.',
  params: { a: 1.4, b: 0.3 },
  iterate: (x, y, { a, b }) => [
    1 - a * x * x + y,
    b * x,
  ],
  equations: ['x → 1 − ax² + y', 'y → bx'],
};

const cliffordMap: PlaneMap = {
  name: 'Clifford',
  description: 'A formula made for its looks, named after Clifford Pickover.',
  params: { a: -1.4, b: 1.6, c: 1.0, d: 0.7 },
  iterate: (x, y, { a, b, c, d }) => [
    Math.sin(a * y) + c * Math.cos(a * x),
    Math.sin(b * x) + d * Math.cos(b * y),
  ],
  equations: ['x → sin(ay) + c cos(ax)', 'y → sin(bx) + d cos(by)'],
};

const deJongMap: PlaneMap = {
  name: 'De Jong',
  description: 'Peter de Jong’s formula, printed in Scientific American in 1987.',
  params: { a: 1.641, b: 1.902, c: 0.316, d: 1.525 },
  iterate: (x, y, { a, b, c, d }) => [
    Math.sin(a * y) - Math.cos(b * x),
    Math.sin(c * x) - Math.cos(d * y),
  ],
  equations: ['x → sin(ay) − cos(bx)', 'y → sin(cx) − cos(dy)'],
};

const tinkerbellMap: PlaneMap = {
  name: 'Tinkerbell',
  description: 'A quadratic map of the plane: z² with a tilt.',
  params: { a: 0.9, b: -0.6013, c: 2.0, d: 0.5 },
  iterate: (x, y, { a, b, c, d }) => [
    x * x - y * y + a * x + b * y,
    2 * x * y + c * x + d * y,
  ],
  equations: ['x → x² − y² + ax + by', 'y → 2xy + cx + dy'],
};

// Collection exports
export const ATTRACTORS_3D = [
  lorenzAttractor,
  rosslerAttractor,
  chenAttractor,
  aizawaAttractor,
  thomasAttractor,
  halvorsenAttractor,
  dadrasAttractor,
  sprottAttractor,
];

/** One step of the Ikeda map, light going round a ring of mirrors with a nonlinear material in its path (Kensuke Ikeda 1979, in a real form). */
const ikedaMap: PlaneMap = {
  name: 'Ikeda',
  description: 'Laser light going round a ring of mirrors, through a material whose effect depends on how bright it is: Kensuke Ikeda, 1979.',
  params: { a: 0.9 },
  iterate: (x, y, { a }) => {
    const t = 0.4 - 6 / (1 + x * x + y * y);
    const [c, s] = [Math.cos(t), Math.sin(t)];
    return [1 + a * (x * c - y * s), a * (x * s + y * c)];
  },
  equations: ['t = 0.4 − 6/(1 + x² + y²)', 'x → 1 + a(x cos t − y sin t)', 'y → a(x sin t + y cos t)'],
};

export const ATTRACTORS_2D = [
  henonMap,
  cliffordMap,
  deJongMap,
  tinkerbellMap,
  ikedaMap,
];

