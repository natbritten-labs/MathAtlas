'use client';

import React, { useMemo, useState } from 'react';
import {
  KEPLER_DENSITY,
  SIMPLE_CUBIC_DENSITY,
  BODY_CENTRED_CUBIC_DENSITY,
  RANDOM_CLOSE_PACKING_DENSITY,
  RANDOM_LOOSE_PACKING_DENSITY,
} from '@/lib/sphere-packing/constants';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The Field of Contenders
// ---------------------------------------------------------------------------
// Every arrangement anyone reaches for, on one axis. The unit cells are drawn
// by orthographic projection of the actual sphere centres — no textures, no
// WebGL — with the spheres sorted back to front and scaled so that touching
// neighbours really touch.
// ---------------------------------------------------------------------------

interface Point3 {
  x: number;
  y: number;
  z: number;
}

interface Cell {
  points: Point3[];
  edges: Array<[Point3, Point3]>;
  /** Sphere radius in the same units as the point coordinates. */
  radius: number;
}

interface Arrangement {
  id: string;
  name: string;
  short: string;
  formula: string;
  density: number;
  coordination: string;
  spheresPerCell: string;
  where: string;
  note: string;
  colour: { base: string; light: string; dark: string };
  bar: string;
}

const ROOT3 = Math.sqrt(3);
const RISE = Math.sqrt(2 / 3);

function p(x: number, y: number, z: number): Point3 {
  return { x, y, z };
}

/** The twelve edges of the unit cube spanning [0,1]³. */
function cubeEdges(): Array<[Point3, Point3]> {
  const corners: Point3[] = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) corners.push(p(x, y, z));
  const edges: Array<[Point3, Point3]> = [];
  for (let a = 0; a < corners.length; a++) {
    for (let b = a + 1; b < corners.length; b++) {
      const d =
        Math.abs(corners[a].x - corners[b].x) +
        Math.abs(corners[a].y - corners[b].y) +
        Math.abs(corners[a].z - corners[b].z);
      if (Math.abs(d - 1) < 1e-9) edges.push([corners[a], corners[b]]);
    }
  }
  return edges;
}

function cubeCorners(): Point3[] {
  const out: Point3[] = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) out.push(p(x, y, z));
  return out;
}

const SIMPLE_CUBIC_CELL: Cell = {
  points: cubeCorners(),
  edges: cubeEdges(),
  radius: 0.5,
};

const BCC_CELL: Cell = {
  points: [...cubeCorners(), p(0.5, 0.5, 0.5)],
  edges: cubeEdges(),
  radius: ROOT3 / 4,
};

const FCC_CELL: Cell = {
  points: [
    ...cubeCorners(),
    p(0.5, 0.5, 0), p(0.5, 0.5, 1),
    p(0.5, 0, 0.5), p(0.5, 1, 0.5),
    p(0, 0.5, 0.5), p(1, 0.5, 0.5),
  ],
  edges: cubeEdges(),
  radius: Math.SQRT2 / 4,
};

/** Hexagonal prism, two close-packed layers tall, with three spheres wedged inside. */
const HCP_CELL: Cell = (() => {
  const c = 2 * RISE;
  const ring = (y: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = (k * Math.PI) / 3;
      return p(Math.cos(a), y, Math.sin(a));
    });
  const bottom = ring(0);
  const top = ring(c);
  const middle = Array.from({ length: 3 }, (_, k) => {
    const a = Math.PI / 6 + (k * 2 * Math.PI) / 3;
    return p(Math.cos(a) / ROOT3, RISE, Math.sin(a) / ROOT3);
  });
  const edges: Array<[Point3, Point3]> = [];
  for (let k = 0; k < 6; k++) {
    edges.push([bottom[k], bottom[(k + 1) % 6]]);
    edges.push([top[k], top[(k + 1) % 6]]);
    edges.push([bottom[k], top[k]]);
  }
  return {
    points: [...bottom, ...top, ...middle, p(0, 0, 0), p(0, c, 0)],
    edges,
    radius: 0.5,
  };
})();

/** A deterministic jumble: spheres dropped at random, none overlapping. */
const RANDOM_CELL: Cell = (() => {
  let state = 20140810 >>> 0;
  const rng = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const points: Point3[] = [];
  const half = 1.45;
  for (let attempt = 0; attempt < 4000 && points.length < 16; attempt++) {
    const q = p((rng() * 2 - 1) * half, (rng() * 2 - 1) * half, (rng() * 2 - 1) * half);
    const clash = points.some(
      (o) => Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) < 1,
    );
    if (!clash) points.push(q);
  }
  const b = half + 0.5;
  const box: Point3[] = [];
  for (const x of [-b, b]) for (const y of [-b, b]) for (const z of [-b, b]) box.push(p(x, y, z));
  const edges: Array<[Point3, Point3]> = [];
  for (let a = 0; a < box.length; a++) {
    for (let c = a + 1; c < box.length; c++) {
      const d =
        Math.abs(box[a].x - box[c].x) +
        Math.abs(box[a].y - box[c].y) +
        Math.abs(box[a].z - box[c].z);
      if (Math.abs(d - 2 * b) < 1e-9) edges.push([box[a], box[c]]);
    }
  }
  return { points, edges, radius: 0.5 };
})();

const SLATE = { base: '#94a3b8', light: '#e2e8f0', dark: '#475569' };
const GREY = { base: '#64748b', light: '#cbd5e1', dark: '#334155' };
const AMBER = { base: '#fbbf24', light: '#fde68a', dark: '#b45309' };
const CYAN = { base: '#22d3ee', light: '#a5f3fc', dark: '#0e7490' };
const VIOLET = { base: '#a78bfa', light: '#ddd6fe', dark: '#6d28d9' };

const ARRANGEMENTS: Arrangement[] = [
  {
    id: 'sc',
    name: 'Simple cubic',
    short: 'SC',
    formula: 'π/6',
    density: SIMPLE_CUBIC_DENSITY,
    coordination: '6',
    spheresPerCell: '1',
    where: 'Polonium — the only element that crystallises this way',
    note:
      'Spheres sit on a plain grid, stacked directly on top of one another with nothing dropped into a hollow. It wastes almost half of space, and it is the arrangement everyone draws first.',
    colour: SLATE,
    bar: 'bg-slate-400',
  },
  {
    id: 'rlp',
    name: 'Random loose packing',
    short: 'RLP',
    formula: 'no closed form',
    density: RANDOM_LOOSE_PACKING_DENSITY,
    coordination: '≈ 4–6',
    spheresPerCell: 'no cell',
    where: 'Sand poured gently; grain silos before they are tamped',
    note:
      'Pour spheres in and never disturb them. Friction holds arches and voids in place, and the density it settles at depends on how you poured — this is a measurement, not a theorem.',
    colour: GREY,
    bar: 'bg-gray-400',
  },
  {
    id: 'rcp',
    name: 'Random close packing',
    short: 'RCP',
    formula: 'no closed form',
    density: RANDOM_CLOSE_PACKING_DENSITY,
    coordination: '≈ 6',
    spheresPerCell: 'no cell',
    where: 'Ball bearings in a jar after a good shake',
    note:
      'Shake the jar and the arches collapse. Around 64% the pile jams: every sphere is pinned by its neighbours and no further settling is possible without crystallising. There is no proof that 64% is a limit — it is what experiment and simulation agree on.',
    colour: AMBER,
    bar: 'bg-amber-400',
  },
  {
    id: 'bcc',
    name: 'Body-centred cubic',
    short: 'BCC',
    formula: 'π√3/8',
    density: BODY_CENTRED_CUBIC_DENSITY,
    coordination: '8',
    spheresPerCell: '2',
    where: 'Iron at room temperature, chromium, tungsten, sodium',
    note:
      'One extra sphere at the centre of every cube, touching all eight corners along the body diagonals. Denser than anything disordered, and still six percentage points short — the corner spheres never touch each other.',
    colour: CYAN,
    bar: 'bg-cyan-500',
  },
  {
    id: 'hcp',
    name: 'Hexagonal close packing',
    short: 'HCP',
    formula: 'π/√18',
    density: KEPLER_DENSITY,
    coordination: '12',
    spheresPerCell: '6',
    where: 'Magnesium, zinc, titanium, cobalt',
    note:
      'Close-packed layers stacked ABAB. Every sphere touches twelve others, and no arrangement of equal spheres in three dimensions does better — this is one of the two crystals that achieve Kepler’s number.',
    colour: VIOLET,
    bar: 'bg-violet-500',
  },
  {
    id: 'fcc',
    name: 'Face-centred cubic',
    short: 'FCC',
    formula: 'π/√18',
    density: KEPLER_DENSITY,
    coordination: '12',
    spheresPerCell: '4',
    where: 'Copper, silver, gold, aluminium, lead — and the grocer’s oranges',
    note:
      'The same layers stacked ABCABC, which hides a cube: a sphere at every corner and one at the centre of every face. The cannonball pyramid is this lattice resting on a cube face.',
    colour: VIOLET,
    bar: 'bg-violet-600',
  },
];

const CELLS: Record<string, Cell> = {
  sc: SIMPLE_CUBIC_CELL,
  bcc: BCC_CELL,
  fcc: FCC_CELL,
  hcp: HCP_CELL,
  rcp: RANDOM_CELL,
  rlp: RANDOM_CELL,
};

const AXIS_MAX = 0.8;

interface Projected {
  cx: number;
  cy: number;
  depth: number;
  index: number;
}

/**
 * Orthographic projection: yaw about the vertical axis, then a fixed tilt.
 * Depth increases toward the viewer, so painting in ascending depth order
 * puts near spheres on top.
 */
function makeProjector(yawDeg: number, tiltDeg: number, scale: number, centre: Point3) {
  const yaw = (yawDeg * Math.PI) / 180;
  const tilt = (tiltDeg * Math.PI) / 180;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  return (q: Point3) => {
    const x = q.x - centre.x;
    const y = q.y - centre.y;
    const z = q.z - centre.z;
    const rx = x * cy - z * sy;
    const rz = x * sy + z * cy;
    return {
      sx: rx * scale,
      // SVG y grows downward, so the world's up axis is negated.
      sy: (rz * st - y * ct) * scale,
      depth: y * st + rz * ct,
    };
  };
}

function centroid(points: Point3[]): Point3 {
  const sum = points.reduce(
    (acc, q) => ({ x: acc.x + q.x, y: acc.y + q.y, z: acc.z + q.z }),
    { x: 0, y: 0, z: 0 },
  );
  const n = Math.max(1, points.length);
  return { x: sum.x / n, y: sum.y / n, z: sum.z / n };
}

function CellView({ cell, colour, yaw }: { cell: Cell; colour: Arrangement['colour']; yaw: number }) {
  const gradientId = useMemo(
    () => `cell-grad-${colour.base.replace('#', '')}`,
    [colour.base],
  );

  const { spheres, edges, radius } = useMemo(() => {
    const centre = centroid([
      ...cell.points,
      ...cell.edges.flatMap(([a, b]) => [a, b]),
    ]);
    let extent = 0.001;
    for (const q of cell.points) {
      extent = Math.max(
        extent,
        Math.hypot(q.x - centre.x, q.y - centre.y, q.z - centre.z) + cell.radius,
      );
    }
    for (const [a, b] of cell.edges) {
      for (const q of [a, b]) {
        extent = Math.max(extent, Math.hypot(q.x - centre.x, q.y - centre.y, q.z - centre.z));
      }
    }
    const scale = 86 / extent;
    const project = makeProjector(yaw, 24, scale, centre);

    const projected: Projected[] = cell.points.map((q, index) => {
      const r = project(q);
      return { cx: r.sx, cy: r.sy, depth: r.depth, index };
    });
    projected.sort((a, b) => a.depth - b.depth);

    const projectedEdges = cell.edges.map(([a, b]) => {
      const pa = project(a);
      const pb = project(b);
      return { x1: pa.sx, y1: pa.sy, x2: pb.sx, y2: pb.sy };
    });

    return { spheres: projected, edges: projectedEdges, radius: cell.radius * scale };
  }, [cell, yaw]);

  return (
    <svg viewBox="-100 -100 200 200" className="w-full h-auto" role="img" aria-label="Unit cell">
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={colour.light} />
          <stop offset="55%" stopColor={colour.base} />
          <stop offset="100%" stopColor={colour.dark} />
        </radialGradient>
      </defs>
      {edges.map((e, k) => (
        <line
          key={k}
          x1={e.x1}
          y1={e.y1}
          x2={e.x2}
          y2={e.y2}
          stroke="currentColor"
          strokeWidth="0.8"
          className="text-muted-foreground"
          opacity="0.7"
        />
      ))}
      {spheres.map((s) => (
        <circle
          key={s.index}
          cx={s.cx}
          cy={s.cy}
          r={radius}
          fill={`url(#${gradientId})`}
          stroke={colour.dark}
          strokeWidth="0.5"
        />
      ))}
    </svg>
  );
}

export function LatticeComparison() {
  const [selectedId, setSelectedId] = useState('fcc');
  const [yaw, setYaw] = useState(35);

  const selected =
    ARRANGEMENTS.find((a) => a.id === selectedId) ?? ARRANGEMENTS[ARRANGEMENTS.length - 1];
  const keplerMark = (KEPLER_DENSITY / AXIS_MAX) * 100;
  const cell = CELLS[selected.id] ?? RANDOM_CELL;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border">
        <span className="text-sm font-mono text-muted-foreground">
          Fraction of space filled
        </span>
        <span className="text-xs text-muted-foreground">
          dashed line: π/√18 = {(KEPLER_DENSITY * 100).toFixed(2)}%, the proven ceiling
        </span>
      </div>

      <div className="p-4 space-y-2">
        {ARRANGEMENTS.map((a) => {
          const active = a.id === selected.id;
          return (
            <button
              key={a.id}
              onClick={() => setSelectedId(a.id)}
              className={`w-full text-left rounded-lg px-3 py-2 transition-colors ${
                active
                  ? 'bg-primary/10 ring-1 ring-violet-400 dark:ring-violet-600'
                  : 'hover:bg-muted/50'
              }`}
            >
              <div className="flex items-baseline justify-between gap-3 mb-1">
                <span className="text-sm font-medium text-foreground">
                  {a.name}
                </span>
                <span className="text-xs font-mono text-muted-foreground">
                  {a.formula}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative flex-1 h-4 rounded bg-gray-100 dark:bg-gray-900/60 overflow-hidden">
                  <div
                    className={`h-full ${a.bar} transition-[width] duration-300`}
                    style={{ width: `${(a.density / AXIS_MAX) * 100}%` }}
                  />
                  <div
                    className="absolute inset-y-0 border-l border-dashed border-gray-500 dark:border-gray-300"
                    style={{ left: `${keplerMark}%` }}
                  />
                </div>
                <span className="w-16 text-right font-mono text-sm text-foreground">
                  {(a.density * 100).toFixed(2)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,220px)_1fr] gap-4 p-4 border-t border-border">
        <div className="rounded-lg bg-muted/50 p-3">
          <CellView cell={cell} colour={selected.colour} yaw={yaw} />
          <RangeInput
            min={0}
            max={360}
            step={1}
            value={yaw}
            onChange={(e) => setYaw(Number(e.target.value))}
            className="w-full mt-2"
            aria-label="Rotate the cell"
          />
          <div className="text-[10px] text-center text-muted-foreground">
            drag to rotate — {selected.spheresPerCell === 'no cell' ? 'a sample of the pile' : 'one unit cell'}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              {selected.short}
            </div>
            <div className="text-lg font-semibold text-foreground">
              {selected.name}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <div className="font-mono text-base text-module">
                {(selected.density * 100).toFixed(2)}%
              </div>
              <div className="text-[10px] text-muted-foreground">filled</div>
            </div>
            <div>
              <div className="font-mono text-base text-foreground/80">
                {((1 - selected.density) * 100).toFixed(2)}%
              </div>
              <div className="text-[10px] text-muted-foreground">empty</div>
            </div>
            <div>
              <div className="font-mono text-base text-cyan-600 dark:text-cyan-400">
                {selected.coordination}
              </div>
              <div className="text-[10px] text-muted-foreground">touching neighbours</div>
            </div>
            <div>
              <div className="font-mono text-base text-amber-600 dark:text-amber-400">
                {selected.spheresPerCell}
              </div>
              <div className="text-[10px] text-muted-foreground">spheres per cell</div>
            </div>
          </div>

          <p className="text-sm text-foreground/80">{selected.note}</p>
          <p className="text-xs text-muted-foreground">
            <strong className="text-foreground/80">Found in:</strong>{' '}
            {selected.where}
          </p>
        </div>
      </div>

      <div className="px-4 pb-4">
        <p className="text-xs text-muted-foreground">
          The interesting number is the gap. Between what you get by accident — a poured,
          shaken pile at roughly {(RANDOM_CLOSE_PACKING_DENSITY * 100).toFixed(0)}% — and
          what you get by design lies about ten percentage points of space, and it is
          bought entirely by putting every sphere in a hollow instead of on a shoulder.
          Nothing sits above the dashed line, in this table or anywhere else: that is the
          content of the theorem.
        </p>
      </div>
    </div>
  );
}
