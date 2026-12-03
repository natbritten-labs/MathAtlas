/**
 * Strange attractor definitions and utilities
 *
 * Each attractor is defined by a system of differential equations
 * that produce beautiful, chaotic trajectories.
 */

export interface AttractorParams {
  name: string;
  description: string;
  params: Record<string, number>;
  derivative: (
    x: number,
    y: number,
    z: number,
    params: Record<string, number>
  ) => [number, number, number];
  defaultScale: number;
  defaultCenter: [number, number, number];
}

/**
 * Lorenz Attractor - The butterfly that started chaos theory
 */
const lorenzAttractor: AttractorParams = {
  name: 'Lorenz',
  description: 'The butterfly that started chaos theory (1963)',
  params: { sigma: 10, rho: 28, beta: 8 / 3 },
  derivative: (x, y, z, { sigma, rho, beta }) => [
    sigma * (y - x),
    x * (rho - z) - y,
    x * y - beta * z,
  ],
  defaultScale: 0.5,
  defaultCenter: [0, 0, 25],
};

/**
 * Rössler Attractor - Simpler cousin of Lorenz
 */
const rosslerAttractor: AttractorParams = {
  name: 'Rössler',
  description: 'A simpler chaotic attractor discovered in 1976',
  params: { a: 0.2, b: 0.2, c: 5.7 },
  derivative: (x, y, z, { a, b, c }) => [
    -y - z,
    x + a * y,
    b + z * (x - c),
  ],
  defaultScale: 0.15,
  defaultCenter: [0, 0, 0],
};

/**
 * Chen Attractor - Double-scroll attractor
 */
const chenAttractor: AttractorParams = {
  name: 'Chen',
  description: 'A double-scroll attractor (1999)',
  params: { a: 40, b: 3, c: 28 },
  derivative: (x, y, z, { a, b, c }) => [
    a * (y - x),
    (c - a) * x - x * z + c * y,
    x * y - b * z,
  ],
  defaultScale: 0.3,
  defaultCenter: [0, 0, 20],
};

/**
 * Aizawa Attractor - Beautiful torus-like structure
 */
const aizawaAttractor: AttractorParams = {
  name: 'Aizawa',
  description: 'A torus-like attractor with intricate structure',
  params: { a: 0.95, b: 0.7, c: 0.6, d: 3.5, e: 0.25, f: 0.1 },
  derivative: (x, y, z, { a, b, c, d, e, f }) => [
    (z - b) * x - d * y,
    d * x + (z - b) * y,
    c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x,
  ],
  defaultScale: 2,
  defaultCenter: [0, 0, 0],
};

/**
 * Thomas Attractor - Cyclically symmetric
 */
const thomasAttractor: AttractorParams = {
  name: 'Thomas',
  description: 'A cyclically symmetric attractor',
  params: { b: 0.208186 },
  derivative: (x, y, z, { b }) => [
    Math.sin(y) - b * x,
    Math.sin(z) - b * y,
    Math.sin(x) - b * z,
  ],
  defaultScale: 1.5,
  defaultCenter: [0, 0, 0],
};

/**
 * Halvorsen Attractor - Twisted structure
 */
const halvorsenAttractor: AttractorParams = {
  name: 'Halvorsen',
  description: 'A twisted, looping attractor',
  params: { a: 1.89 },
  derivative: (x, y, z, { a }) => [
    -a * x - 4 * y - 4 * z - y * y,
    -a * y - 4 * z - 4 * x - z * z,
    -a * z - 4 * x - 4 * y - x * x,
  ],
  defaultScale: 0.4,
  defaultCenter: [0, 0, 0],
};

/**
 * Dadras Attractor
 */
const dadrasAttractor: AttractorParams = {
  name: 'Dadras',
  description: 'A flowing, ribbon-like attractor',
  params: { a: 3, b: 2.7, c: 1.7, d: 2, e: 9 },
  derivative: (x, y, z, { a, b, c, d, e }) => [
    y - a * x + b * y * z,
    c * y - x * z + z,
    d * x * y - e * z,
  ],
  defaultScale: 0.3,
  defaultCenter: [0, 0, 0],
};

/**
 * Sprott Attractor (variant B)
 */
const sprottAttractor: AttractorParams = {
  name: 'Sprott',
  description: 'One of many minimal chaotic flows by J.C. Sprott',
  params: { a: 0.4, b: 1.0 },
  derivative: (x, y, z, { a, b }) => [
    y * z,
    x - y,
    b - x * y - a * z,
  ],
  defaultScale: 1.5,
  defaultCenter: [0, 0, 0],
};

// 2D Attractors (Map iterations, not ODEs)

/**
 * Hénon Map - Classic 2D strange attractor
 */
export interface Map2DParams {
  name: string;
  description: string;
  params: Record<string, number>;
  iterate: (
    x: number,
    y: number,
    params: Record<string, number>
  ) => [number, number];
  defaultScale: number;
  defaultCenter: [number, number];
}

const henonMap: Map2DParams = {
  name: 'Hénon',
  description: 'Classic 2D strange attractor (1976)',
  params: { a: 1.4, b: 0.3 },
  iterate: (x, y, { a, b }) => [
    1 - a * x * x + y,
    b * x,
  ],
  defaultScale: 3,
  defaultCenter: [0, 0],
};

/**
 * Clifford Attractor - Beautiful 2D patterns
 */
const cliffordMap: Map2DParams = {
  name: 'Clifford',
  description: 'Elegant curves with sine/cosine (Clifford Pickover)',
  params: { a: -1.4, b: 1.6, c: 1.0, d: 0.7 },
  iterate: (x, y, { a, b, c, d }) => [
    Math.sin(a * y) + c * Math.cos(a * x),
    Math.sin(b * x) + d * Math.cos(b * y),
  ],
  defaultScale: 3,
  defaultCenter: [0, 0],
};

/**
 * De Jong Attractor
 */
const deJongMap: Map2DParams = {
  name: 'De Jong',
  description: 'Swirling patterns with sine functions',
  params: { a: 1.641, b: 1.902, c: 0.316, d: 1.525 },
  iterate: (x, y, { a, b, c, d }) => [
    Math.sin(a * y) - Math.cos(b * x),
    Math.sin(c * x) - Math.cos(d * y),
  ],
  defaultScale: 3,
  defaultCenter: [0, 0],
};

/**
 * Tinkerbell Map
 */
const tinkerbellMap: Map2DParams = {
  name: 'Tinkerbell',
  description: 'A chaotic map with complex boundary',
  params: { a: 0.9, b: -0.6013, c: 2.0, d: 0.5 },
  iterate: (x, y, { a, b, c, d }) => [
    x * x - y * y + a * x + b * y,
    2 * x * y + c * x + d * y,
  ],
  defaultScale: 10,
  defaultCenter: [-0.5, -0.5],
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

export const ATTRACTORS_2D = [
  henonMap,
  cliffordMap,
  deJongMap,
  tinkerbellMap,
];

/**
 * RK4 integration step for 3D ODE attractors
 */
export function rk4Step3D(
  x: number,
  y: number,
  z: number,
  dt: number,
  derivative: (x: number, y: number, z: number, params: Record<string, number>) => [number, number, number],
  params: Record<string, number>
): [number, number, number] {
  const [k1x, k1y, k1z] = derivative(x, y, z, params);
  const [k2x, k2y, k2z] = derivative(
    x + (k1x * dt) / 2,
    y + (k1y * dt) / 2,
    z + (k1z * dt) / 2,
    params
  );
  const [k3x, k3y, k3z] = derivative(
    x + (k2x * dt) / 2,
    y + (k2y * dt) / 2,
    z + (k2z * dt) / 2,
    params
  );
  const [k4x, k4y, k4z] = derivative(
    x + k3x * dt,
    y + k3y * dt,
    z + k3z * dt,
    params
  );

  return [
    x + (dt * (k1x + 2 * k2x + 2 * k3x + k4x)) / 6,
    y + (dt * (k1y + 2 * k2y + 2 * k3y + k4y)) / 6,
    z + (dt * (k1z + 2 * k2z + 2 * k3z + k4z)) / 6,
  ];
}
