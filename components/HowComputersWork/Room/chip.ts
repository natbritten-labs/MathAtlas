import * as THREE from 'three';
import { arrivals, PAD, type AdderChip, type Layer, type Shape } from '@/lib/computers/adder-chip';
import { seeded } from '@/lib/computers/adders';

/** What a box is made of. The shaders know these numbers. */
const STUFF: Record<Layer, number> = { well: 0, n: 1, p: 2, poly: 3, contact: 4, via1: 4, via2: 4, via3: 4, m1: 5, m2: 6, m3: 7, m4: 8 };
const [CHANNEL, PAD_TOP, UPPER] = [9, 10, 11];
/** Bottom and top of each layer. Heights are stretched, so that the layers can be told apart. */
const LEVEL: Record<Layer, [number, number]> = {
  well: [-0.1, 0.04], n: [0, 0.24], p: [0, 0.24], poly: [0, 0.8], contact: [0.2, 1.35], m1: [1.35, 1.85], via1: [1.8, 2.7], m2: [2.7, 3.25], via2: [3.2, 4.2], m3: [4.2, 4.8], via3: [4.7, 6], m4: [6, 6.75],
};
/** How high tiles are in the map of heights: a mark of their own, because only one copy of the circuit has them */
export const TILE = 7.4;
/** Tallest height the relief map can hold */
export const RELIEF = 8;

interface Box { low: [number, number, number]; high: [number, number, number]; stuff: number; net: number; carry?: boolean; from: [number, number, number, number] }

function boxGeometry(boxes: Box[]): THREE.InstancedBufferGeometry {
  const cube = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', cube.getAttribute('position'));
  g.setAttribute('normal', cube.getAttribute('normal'));
  // Nobody sees the undersides
  g.setIndex(Array.from(cube.getIndex()!.array).filter((_, i) => i < 30));
  const put = (name: string, size: number, of: (b: Box) => number[]) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(boxes.flatMap(of)), size));
  put('aLow', 3, (b) => b.low);
  put('aHigh', 3, (b) => b.high);
  put('aFrom', 4, (b) => b.from);
  put('aStuff', 3, (b) => [b.stuff, b.net, Number(b.carry ?? false)]);
  g.instanceCount = boxes.length;
  return g;
}

/** A tile with a 0 or a 1 on it */
const padLike = (s: Shape) => s.layer === 'm4' && s.x1 - s.x0 > 2 * PAD - 0.01 && s.y1 - s.y0 > 2 * PAD - 0.01;

/** The adder as boxes, with what each needs to light up when its signal arrives */
export function adderBoxes(chip: AdderChip, nets: string[]): THREE.InstancedBufferGeometry {
  const reached = arrivals(chip);
  const longest = new Map<string, number>();
  chip.shapes.forEach((s, i) => { const r = reached[i]; if (r) longest.set(s.net, Math.max(longest.get(s.net) ?? 0, r.far + Math.max(s.x1 - s.x0, s.y1 - s.y0) / 2)); });
  const carries = new Set(chip.cells.filter((c) => c.kind === 'OR').map((c) => c.id));
  // The well is only a tint in the silicon, and the ground draws it
  const boxes: Box[] = chip.shapes.flatMap((s, i) => {
    if (s.layer === 'well') return [];
    let [z0, z1] = LEVEL[s.layer];
    // Wires of one layer that cross at a corner would flicker if their tops were level
    const longer = s.x1 - s.x0 - (s.y1 - s.y0);
    z1 += Math.abs(longer) < 1e-6 ? 0.024 : longer > 0 ? 0.012 : 0;
    const isPad = padLike(s);
    if (isPad) { z0 -= 0.1; z1 += 0.15; }
    const r = reached[i];
    const pace = 1 / Math.max(14, longest.get(s.net) ?? 0);
    return [{
      carry: carries.has(s.net), low: [s.x0, s.y0, z0], high: [s.x1, s.y1, z1], stuff: isPad ? PAD_TOP : STUFF[s.layer], net: r ? nets.indexOf(s.net) : -1,
      from: r ? [r.x, r.y, r.far * pace, pace] : [0, 0, 0, 0],
    }];
  });
  // Where a gate line crosses silicon, the channel: it lights up when it conducts
  for (const t of chip.transistors) {
    const half = t.type === 'n' ? 1.3 : 1.65;
    for (const side of [-1, 1]) {
      const x = t.x + side * 0.235;
      boxes.push({ low: [x - 0.065, t.y - half, 0.1], high: [x + 0.065, t.y + half, 0.34], stuff: CHANNEL, net: nets.indexOf(t.gate), from: [t.x, t.y, 0.8, t.type === 'n' ? 1 : -1] });
    }
  }
  return boxGeometry(boxes);
}

/** One step of the pit cut down through the upper wiring */
export const PIT = [
  { z: 126, thick: 7, wide: 4.6, pitch: 12, along: 0, x: 170, y: 130 },
  { z: 152, thick: 10, wide: 8, pitch: 20, along: 1, x: 220, y: 172 },
  { z: 188, thick: 16, wide: 15, pitch: 36, along: 0, x: 292, y: 232 },
  { z: 232, thick: 24, wide: 28, pitch: 66, along: 1, x: 390, y: 312 },
] as const;
/** The top of the chip */
export const TOP = 257;

/** The upper layers of wiring around the pit, thicker the higher they are, as on real chips */
export function upperBoxes(): THREE.InstancedBufferGeometry {
  const rand = seeded(12);
  const boxes: Box[] = [];
  PIT.forEach((step, k) => {
    const next = PIT[Math.min(k + 1, 3)];
    const [reach, side] = step.along ? [next.y + 260, next.x + 260] : [next.x + 260, next.y + 260];
    const [holeAlong, holeSide] = step.along ? [step.y, step.x] : [step.x, step.y];
    const put = (across: number, a: number, b: number) => {
      const w = step.wide / 2;
      const [lo, hi]: [number, number][] = step.along ? [[across - w, a], [across + w, b]] : [[a, across - w], [b, across + w]];
      boxes.push({ low: [...lo, step.z], high: [...hi, step.z + step.thick], stuff: UPPER, net: -1, from: [0, 0, k, 0] });
    };
    for (let c = -Math.floor(side / step.pitch); c * step.pitch < side; c++) {
      const across = c * step.pitch;
      const cut = Math.abs(across) < holeSide;
      for (const [from, to] of cut ? [[-reach, -holeAlong], [holeAlong, reach]] : [[-reach, reach]]) {
        // Wires end where they have arrived, so there are gaps, but not at the lip of the pit
        let a = from;
        while (a < to) {
          let b = a + step.pitch * (6 + 26 * rand());
          if (k === 3 || to - b < step.pitch * 5) b = to;
          put(across, a, b);
          // Vias down to the layer below
          if (k) {
            const below = PIT[k - 1];
            for (let v = Math.ceil(a / below.pitch); v * below.pitch < b; v++) {
              if (rand() > 0.16) continue;
              const [x, y] = step.along ? [across, v * below.pitch] : [v * below.pitch, across];
              if (Math.abs(x) < below.x + 6 && Math.abs(y) < below.y + 6) continue;
              const r = below.wide * 0.34;
              boxes.push({ low: [x - r, y - r, below.z + below.thick], high: [x + r, y + r, step.z], stuff: UPPER, net: -1, from: [0, 0, k, 0] });
            }
          }
          a = b + step.pitch * 0.5;
        }
      }
    }
  });
  return boxGeometry(boxes);
}

const TINT: Record<Layer, [number, number, number]> = {
  well: [30, 14, 62], n: [16, 66, 92], p: [92, 28, 92], poly: [58, 50, 66], contact: [120, 116, 110], via1: [120, 116, 110], via2: [120, 116, 110], via3: [120, 116, 110],
  m1: [150, 74, 52], m2: [190, 106, 66], m3: [205, 150, 84], m4: [225, 184, 116],
};

/** The adder seen from straight above: its colour, and how high the top is, for shadows and for copies far away */
export function reliefMap(chip: AdderChip, across: number): { colour: THREE.DataTexture; height: THREE.DataTexture } {
  const down = Math.round((across * chip.height) / chip.width);
  const data = new Uint8Array(across * down * 4);
  for (let i = 0; i < data.length; i += 4) { data[i] = 12; data[i + 1] = 10; data[i + 2] = 38; }
  const tall = new Uint8Array(across * down);
  const order = chip.shapes.filter((s) => s.layer !== 'well').map((s) => ({ s, z: padLike(s) ? TILE : LEVEL[s.layer][1] })).sort((a, b) => a.z - b.z);
  for (const { s, z } of order) {
    const [i0, i1] = [s.x0, s.x1].map((x) => Math.round((x / chip.width + 0.5) * across));
    const [j0, j1] = [s.y0, s.y1].map((y) => Math.round((y / chip.height + 0.5) * down));
    const [r, g, b] = TINT[s.layer];
    // One copy reaches past the edge of its cell, into the next
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const at = ((j + down) % down) * across + ((i + across) % across);
      tall[at] = (z / RELIEF) * 255;
      if (z === TILE) continue;
      const k = at * 4;
      data[k] = r; data[k + 1] = g; data[k + 2] = b; data[k + 3] = Math.max(0, (z / RELIEF) * 255);
    }
  }
  const t = new THREE.DataTexture(data, across, down, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  // Shadows need the heights unblended: half way between a wire and the floor there is nothing
  const height = new THREE.DataTexture(tall, across, down, THREE.RedFormat);
  height.wrapS = height.wrapT = THREE.RepeatWrapping;
  height.unpackAlignment = 1;
  height.needsUpdate = true;
  return { colour: t, height };
}

/** Half the width and height of the whole chip */
export const DIE = { x: 13000, y: 9600 };

/**
 * An invented floor plan. Red: how far apart the fine lines are. Green: what kind of block, from
 * plain to memory to logic. Blue: how bright. Alpha: which way the fine lines run.
 */
export function floorPlan(): THREE.DataTexture {
  const [W, H] = [1300, 960];
  const data = new Uint8Array(W * H * 4);
  const fill = (x0: number, y0: number, x1: number, y1: number, v: number[]) => {
    for (let j = Math.max(0, Math.round(y0)); j < Math.min(H, Math.round(y1)); j++) for (let i = Math.max(0, Math.round(x0)); i < Math.min(W, Math.round(x1)); i++) data.set(v, (j * W + i) * 4);
  };
  fill(0, 0, W, H, [90, 0, 0, 255]);
  /** Split a block again and again, with a thin street between the halves */
  const split = (x0: number, y0: number, x1: number, y1: number, rand: () => number, depth: number, least: number) => {
    const [w, h] = [x1 - x0, y1 - y0];
    if (depth === 0 || (w < least && h < least) || (depth < 3 && rand() < 0.16)) {
      const memory = rand() < 0.4;
      // Logic is much the same everywhere. Each memory has a pattern of its own.
      if (memory) fill(x0, y0, x1, y1, [[30, 100, 170, 225][Math.floor(rand() * 4)], 128, 150 + 105 * rand(), rand() < 0.7 ? 255 : 0]);
      else fill(x0, y0, x1, y1, [112 + 34 * rand(), 255, 90 + 90 * rand(), 255]);
      return;
    }
    const at = 0.3 + 0.4 * rand();
    const gap = depth > 3 ? 2 : 1;
    if (w > h * (0.7 + 0.6 * rand())) { const m = x0 + w * at; split(x0, y0, m - gap, y1, rand, depth - 1, least); split(m + gap, y0, x1, y1, rand, depth - 1, least); }
    else { const m = y0 + h * at; split(x0, y0, x1, m - gap, rand, depth - 1, least); split(x0, m + gap, x1, y1, rand, depth - 1, least); }
  };
  /** Paint one block again somewhere else, turned over if asked: chips repeat what works */
  const copy = (x0: number, y0: number, w: number, h: number, x: number, y: number, flipX: boolean, flipY: boolean) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const from = ((y0 + (flipY ? h - 1 - j : j)) * W + x0 + (flipX ? w - 1 - i : i)) * 4;
      data.copyWithin(((y + j) * W + x + i) * 4, from, from + 4);
    }
  };
  // Eight copies of one unit, four along the top and four along the bottom, with memory and the rest between
  const [bw, bh, x0, y0] = [282, 282, 74, 56];
  split(x0, y0, x0 + bw, y0 + bh, seeded(41), 6, 26);
  for (let k = 0; k < 8; k++) if (k) copy(x0, y0, bw, bh, x0 + (k % 4) * (bw + 8), k < 4 ? y0 : H - y0 - bh, k % 2 === 1, k >= 4);
  const rand = seeded(9);
  for (let k = 0; k < 6; k++) fill(74 + k * 194, 350, 74 + k * 194 + 182, 474, [110 + 24 * (k % 2), 128, 190, 0]);
  split(74, 486, 700, 610, rand, 6, 34);
  split(712, 486, W - 74, 610, rand, 5, 40);
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
