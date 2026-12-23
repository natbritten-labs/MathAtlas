import { cube, solid, rotate, slice, combine, loop, sphere, project, type Shape, type Point } from './geometry';

export const diagonal = [0, 0, 0, 45, (Math.atan(1 / Math.sqrt(2)) * 180) / Math.PI, 30];
export const mazeKinds = ['open', 'maze', 'path'];
export function initial(kind: string) {
  const angles = ['tip', 'middle', 'truncated'].includes(kind) ? [...diagonal] : [0, 0, 0, 0, 0, 0];
  if (kind === 'unknot') angles[3] = 90;
  if (kind === 'torus' || kind === 'great') angles[3] = 35;
  if (kind === 'order') {
    angles[0] = 55;
    angles[3] = 40;
  }
  if (kind.startsWith('s') && kind.length === 2) angles[3] = 24;
  return {
    angles,
    mode:
      kind === 'stereo'
        ? 2
        : ['box', 'cell', 'corner', 'bridges', 'open', 'maze', 'path', 'order'].includes(kind) ||
            /^s\d$/.test(kind)
          ? 1
          : 0,
    yaw: ['square', 'flat', 'pair'].includes(kind) ? 0 : 28,
    pitch: ['square', 'flat', 'pair'].includes(kind) ? 0 : -19,
    height: kind === 'tip' ? 0.75 : kind === 'truncated' ? 0.25 : kind === 'pair' ? -0.8 : 0,
    amount: kind === 'unknot' ? 1 : kind === 'lift' || kind === 'torus' ? 0.5 : kind === 'shell' ? 0.05 : 0,
    cell: 7,
    room: 0,
    dimension: kind === 'five' ? 5 : 8,
    turn: kind === 'double' ? 25 : 45,
    reverse: false,
  };
}
export type State = ReturnType<typeof initial>;
export const gray = Array.from({ length: 16 }, (_, i) => i ^ (i >> 1));
export function maze(kind: string): Shape {
  const { points, edges } = solid(1);
  if (kind === 'path') return { points, edges: gray.slice(1).map((v, i) => [gray[i], v]) };
  if (kind === 'maze')
    return { points, edges: edges.filter(([a, b]) => (a < 8 && b >= 8 ? a === 5 : b === 15 ? a === 11 : true)) };
  return solid(1);
}
export function moves(shape: Shape, room: number) {
  return shape.edges.filter((e) => e.includes(room)).map(([a, b]) => (a === room ? b : a));
}
export function view(kind: string, s: State) {
  const { angles, mode, height: h, amount: t, turn, dimension: n } = s;
  let shape = solid(1),
    label = '',
    smooth = false,
    fixed = false;
  let a = angles;
  if (kind === 'square' || kind === 'cube') shape = cube(kind === 'square' ? 2 : 3);
  if (/^s\d$/.test(kind)) shape = solid(Number(kind[1]));
  if (kind === 'cell' || kind === 'corner' || kind === 'bridges') {
    const bit = 1 << (s.cell >> 1);
    shape = {
      points: shape.points,
      edges: shape.edges.filter(([i, j]) =>
        kind === 'corner'
          ? i === 0
          : kind === 'bridges'
            ? (i ^ j) === 8
            : [i, j].every((k) => Number(!!(k & bit)) === s.cell % 2),
      ),
    };
    label =
      kind === 'cell' ? '8 vertices · 12 edges' : kind === 'corner' ? '4 incident edges' : '8 parallel edges';
  }
  if (mazeKinds.includes(kind)) shape = maze(kind);
  if (kind === 'order' && s.reverse) {
    shape = {
      ...shape,
      points: shape.points.map((p) =>
        angles.reduceRight(
          (q, v, i) =>
            rotate(
              q,
              angles.map((_, j) => (i === j ? v : 0)),
            ),
          p,
        ),
      ),
    };
    a = [];
  }
  if (['double', 'left', 'right', 'conjugate'].includes(kind)) {
    const x = kind === 'conjugate' ? 0 : turn,
      y = kind === 'right' ? -turn : kind === 'left' ? turn : 2 * turn;
    a = [x, 0, 0, 0, 0, y];
    label = 'XY ' + Math.round(x) + '° · ZW ' + Math.round(y) + '°';
  }
  if (['slice', 'tip', 'middle', 'truncated'].includes(kind)) {
    shape = slice(a, h);
    a = [];
    fixed = true;
    if (!shape.points.length) label = 'Empty section';
  }
  if (kind === 'flat' || kind === 'pair') {
    smooth = fixed = true;
    const centers = kind === 'pair' ? [-0.42, 0.42] : [0];
    shape = combine(
      centers.flatMap((z) => {
        const d = h - z,
          r = Math.sqrt(Math.max(0, 1 - d * d));
        return Math.abs(d) > 1
          ? []
          : [loop((u) => [z * 1.4 + 0.55 * r * Math.cos(u), 0.55 * r * Math.sin(u), 0, z])];
      }),
    );
    label =
      kind === 'flat'
        ? 'Radius ' + Math.sqrt(1 - h * h).toFixed(3)
        : shape.points.length === 128
          ? '1 circle'
          : '2 circles';
  }
  if (kind === 'sphere') {
    shape = sphere(h);
    smooth = fixed = true;
    label = 'Radius ' + Math.sqrt(1 - h * h).toFixed(3);
  }
  if (kind === 'great') {
    shape = combine([
      loop((u) => [Math.cos(u), Math.sin(u), 0, 0]),
      loop((u) => [0, 0, Math.cos(u), Math.sin(u)]),
    ]);
    smooth = true;
    label = 'Two unit circles';
  }
  if (kind === 'torus') {
    const r = Math.sqrt(t),
      b = Math.sqrt(1 - t);
    const p = (x: number, y: number): Point => [
      r * Math.cos(x),
      r * Math.sin(x),
      b * Math.cos(y),
      b * Math.sin(y),
    ];
    shape = combine(
      Array.from({ length: 20 }, (_, i) =>
        loop((u) => (i % 2 ? p(u, (i * Math.PI) / 10) : p((i * Math.PI) / 10, u)), 64),
      ),
    );
    smooth = true;
    label = 'Radii ' + r.toFixed(2) + ' · ' + b.toFixed(2);
  }
  if (['trefoil', 'lift', 'unknot'].includes(kind)) {
    shape = loop((u) => {
      const r = ((1 - t) * (2 + Math.cos(3 * u))) / 3;
      return [
        r * Math.cos(2 * u),
        r * Math.sin(2 * u),
        ((1 - t) * Math.sin(3 * u)) / 3 + t * Math.cos(u),
        t * Math.sin(u),
      ];
    }, 240);
    smooth = true;
    label = 'Deformation ' + Math.round(t * 100) + '%';
  }
  if (['five', 'eight', 'shell'].includes(kind)) shape = cube(n);
  const turned = shape.points.map((p) => rotate(p, a));
  const pole = mode === 2 && turned.some((p) => Math.hypot(...p) - p[3] < 1e-9);
  const projected = turned.map((p) => project(p, mode));
  const radius = fixed ? 1.25 : Math.max(0.2, ...projected.map((p) => Math.hypot(p[0], p[1], p[2])));
  const points = projected.map(([x, y, z, w]) =>
    rotate([x / radius, y / radius, z / radius, w], [0, s.yaw, s.pitch]),
  );
  if (kind === 'shell') {
    const inner = points.map(([x, y, z]): Point => [x * (1 - 2 * t), y * (1 - 2 * t), z * (1 - 2 * t), 1]);
    return {
      points: [...points.map(([x, y, z]): Point => [x, y, z, -1]), ...inner],
      edges: [
        ...shape.edges,
        ...shape.edges.map(([i, j]): [number, number] => [i + points.length, j + points.length]),
      ],
      label: ((1 - 2 * t) ** n * 100).toFixed(1) + '% volume remains',
      smooth,
    };
  }
  return {
    points: pole ? [] : points,
    edges: pole ? [] : shape.edges,
    smooth,
    label: pole
      ? 'At projection pole · turn slightly'
      : label || points.length + ' vertices · ' + shape.edges.length + ' edges',
  };
}
