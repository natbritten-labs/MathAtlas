/** The pieces on the table: how each one is thrown, and what is painted on it */
import type { Vessel } from '@/lib/topology/porcelain';
import type { Painter } from './patterns';

export interface Piece {
  vessel: Vessel;
  /** How large it is against the first cup */
  scale: number;
  /** Paints the outside, `tall` high from the foot to the rim */
  paint: (p: Painter, tall: number) => void;
}

const ears = (x: number, y: number, a: number, b: number, tube: number, lean = 0) => [-1, 1].map((s) => ({ x: x * s, y, a, b, tube, lean: lean * s }));

/** The cup comes first */
export const COLLECTION: Piece[] = [
  {
    scale: 1,
    vessel: {
      name: 'cup', profile: [[0, 0.27], [0.05, 0.27], [0.09, 0.25], [0.16, 0.33], [0.3, 0.43], [0.55, 0.49], [0.8, 0.52], [1, 0.565]],
      wall: 0.034, floor: 0.09, handles: [{ x: 0.6, y: 0.5, a: 0.4, b: 0.28, tube: 0.055, lean: 0.1 }],
    },
    paint: (p, tall) => {
      p.rings(0.035);
      p.panels(0.13, 0.15, 0.13);
      p.rings(0.3);
      p.scroll(0.33, tall - 0.2, 0.46, 'lotus');
      p.rings(tall - 0.18);
      p.fret(tall - 0.155, 0.07);
      p.rings(tall - 0.06);
      p.ring(tall - 0.004, 0.008);
    },
  },
  {
    scale: 1,
    vessel: {
      name: 'jug', profile: [[0, 0.27], [0.06, 0.27], [0.1, 0.25], [0.2, 0.335], [0.34, 0.42], [0.5, 0.465], [0.65, 0.468], [0.8, 0.43], [0.95, 0.355], [1.05, 0.305], [1.17, 0.285], [1.4, 0.35]],
      wall: 0.045, floor: 0.1, handles: [{ x: 0.5, y: 0.82, a: 0.33, b: 0.34, tube: 0.06 }],
    },
    paint: (p, tall) => {
      p.rings(0.04);
      p.panels(0.12, 0.16, 0.13);
      p.rings(0.3);
      p.scroll(0.33, 0.98, 0.5, 'rosette');
      p.rings(1);
      p.collar(tall - 0.3, 0.2, 0.2);
      p.rings(tall - 0.28);
      p.scales(tall - 0.26, 3, 0.055);
      p.rings(tall - 0.05);
    },
  },
  {
    scale: 0.95,
    vessel: {
      name: 'bowl', profile: [[0, 0.25], [0.05, 0.25], [0.08, 0.24], [0.14, 0.36], [0.25, 0.5], [0.4, 0.6], [0.55, 0.66]],
      wall: 0.032, floor: 0.09, handles: [],
    },
    paint: (p, tall) => {
      p.rings(0.035);
      p.scales(0.16, 11, 0.085);
      p.rings(tall - 0.11);
      p.net(tall - 0.09, 0.06);
      p.ring(tall - 0.02, 0.006);
    },
  },
  {
    scale: 1.05,
    vessel: {
      name: 'vase', profile: [[0, 0.24], [0.08, 0.22], [0.28, 0.25], [0.5, 0.31], [0.72, 0.385], [0.9, 0.428], [1.05, 0.432], [1.18, 0.39], [1.28, 0.3], [1.37, 0.19], [1.45, 0.14], [1.56, 0.19]],
      wall: 0.04, floor: 0.1, handles: [],
    },
    paint: (p, tall) => {
      p.rings(0.04);
      p.panels(0.07, 0.26, 0.16);
      p.rings(0.36);
      p.scroll(0.4, 1.12, 0.62, 'rosette');
      p.rings(1.15);
      p.collar(1.42, 0.25, 0.27);
      p.rings(1.44);
      p.fret(1.5, 0.06);
      p.ring(tall - 0.03, 0.008);
    },
  },
  {
    scale: 1,
    vessel: {
      name: 'ginger jar', profile: [[0, 0.3], [0.08, 0.3], [0.18, 0.35], [0.3, 0.425], [0.45, 0.475], [0.6, 0.49], [0.74, 0.475], [0.86, 0.42], [0.95, 0.335], [1.02, 0.26], [1.08, 0.238], [1.16, 0.24]],
      wall: 0.045, floor: 0.1, handles: [],
    },
    paint: (p, tall) => {
      p.rings(0.035);
      p.fret(0.06, 0.07);
      p.rings(0.16);
      p.ice(0.19, 1.08, 0.075);
      p.rings(1.11);
      p.net(tall - 0.14, 0.09);
      p.ring(tall - 0.02, 0.007);
    },
  },
  {
    scale: 0.92,
    vessel: {
      name: 'two-handled cup', profile: [[0, 0.27], [0.05, 0.27], [0.09, 0.25], [0.16, 0.34], [0.3, 0.44], [0.55, 0.49], [0.8, 0.5], [0.95, 0.54]],
      wall: 0.036, floor: 0.09, handles: ears(0.6, 0.5, 0.38, 0.26, 0.055, 0.08),
    },
    paint: (p, tall) => {
      p.rings(0.035);
      p.ice(0.14, tall - 0.16, 0.085);
      p.rings(tall - 0.13);
      p.net(tall - 0.11, 0.07);
      p.ring(tall - 0.015, 0.008);
    },
  },
  {
    scale: 1.05,
    vessel: {
      name: 'two-handled jar', profile: [[0, 0.24], [0.06, 0.24], [0.1, 0.22], [0.2, 0.3], [0.32, 0.385], [0.46, 0.445], [0.6, 0.465], [0.73, 0.445], [0.85, 0.375], [0.94, 0.285], [1.03, 0.22], [1.15, 0.2], [1.3, 0.27]],
      slump: [[0, 0.42], [0.3, 0.45], [0.6, 0.465], [0.9, 0.44], [1.3, 0.34]],
      wall: 0.045, floor: 0.1, handles: ears(0.45, 0.9, 0.22, 0.22, 0.05),
    },
    paint: (p, tall) => {
      p.rings(0.035);
      p.panels(0.1, 0.2, 0.15);
      p.rings(0.33);
      p.scroll(0.36, 0.92, 0.5, 'lotus');
      p.rings(0.95);
      p.collar(1.2, 0.2, 0.2);
      p.rings(1.22);
      p.scales(1.25, 3, 0.05);
      p.ring(tall - 0.02, 0.007);
    },
  },
  {
    scale: 1,
    vessel: {
      name: 'pretzel', profile: [[0, 0.1], [1, 0.1]], wall: 0, floor: 0, join: 0.14,
      handles: [{ x: -0.35, y: 0.86, a: 0.31, b: 0.31, tube: 0.115 }, { x: 0.35, y: 0.86, a: 0.31, b: 0.31, tube: 0.115 }, { x: 0, y: 0.35, a: 0.27, b: 0.22, tube: 0.115 }],
    },
    paint: () => {},
  },
  {
    scale: 0.95,
    vessel: {
      name: 'mug', profile: [[0, 0.36], [0.05, 0.37], [0.5, 0.365], [0.95, 0.365]],
      wall: 0.04, floor: 0.08, handles: [{ x: 0.42, y: 0.48, a: 0.3, b: 0.27, tube: 0.06 }],
    },
    paint: (p, tall) => {
      p.rings(0.03);
      p.scales(0.06, 14, 0.085);
      p.rings(tall - 0.18);
      p.fret(tall - 0.155, 0.08);
      p.rings(tall - 0.045);
    },
  },
  {
    scale: 0.92,
    vessel: {
      name: 'ewer', profile: [[0, 0.25], [0.06, 0.24], [0.13, 0.17], [0.22, 0.21], [0.36, 0.33], [0.5, 0.39], [0.64, 0.38], [0.8, 0.29], [0.95, 0.18], [1.12, 0.135], [1.3, 0.16], [1.45, 0.24]],
      wall: 0.036, floor: 0.2, handles: [{ x: 0.37, y: 0.88, a: 0.32, b: 0.34, tube: 0.047 }],
    },
    paint: (p, tall) => {
      p.rings(0.04);
      p.rings(0.16);
      p.scroll(0.21, 0.82, 0.46, 'rosette');
      p.rings(0.85);
      p.panels(0.88, 0.32, 0.15);
      p.rings(1.24);
      p.scales(1.27, 5, 0.05);
      p.rings(tall - 0.03);
    },
  },
  {
    scale: 0.7,
    vessel: {
      name: 'tea bowl', profile: [[0, 0.22], [0.05, 0.22], [0.08, 0.21], [0.15, 0.3], [0.35, 0.42], [0.62, 0.48]],
      wall: 0.034, floor: 0.09, handles: [],
    },
    paint: (p, tall) => {
      p.rings(0.035);
      p.panels(0.11, 0.17, 0.14);
      p.rings(0.3);
      p.scroll(0.32, tall - 0.06, 0.34, 'rosette');
      p.rings(tall - 0.04);
    },
  },
];
