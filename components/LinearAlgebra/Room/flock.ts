import * as THREE from 'three';
import { seededRng } from '@/lib/crypto/random';

/** Birds to a golden line, birds in the plain straight line, and the one bird of the opening */
export const ON_LINE = 150;
const IN_ROW = 46;

/**
 * Where the birds of the round flock fly: anywhere in the unit ball, but crowded into soft folded
 * sheets, as in a real flock, and thinning out towards the edge.
 */
export function sowFlock(count: number): THREE.BufferGeometry {
  const chance = seededRng(1927);
  const at = new Float32Array(count * 3);
  const odd = new Float32Array(count * 4);
  const { sin, exp } = Math;
  for (let i = 0; i < count;) {
    const [x, y, z] = [2 * chance() - 1, 2 * chance() - 1, 2 * chance() - 1];
    const r = x * x + y * y + z * z;
    if (r > 1) continue;
    const a = x + 0.34 * sin(2.3 * y + 1.0) + 0.22 * sin(3.1 * z);
    const b = y + 0.30 * sin(2.7 * z + 0.6) + 0.20 * sin(3.7 * x + 2.0);
    const c = z + 0.32 * sin(2.1 * x + 1.7) + 0.18 * sin(4.1 * y);
    const one = sin(4.3 * a + 1.9 * b) + 0.5 * sin(6.1 * c - 2.6 * a);
    const two = sin(3.9 * b - 3.1 * c + 0.8) + 0.5 * sin(6.3 * a + 1.7 * b);
    const sheets = exp(-one * one * 13) + 0.8 * exp(-two * two * 16);
    const edge = 1 - Math.max(0, (Math.sqrt(r) - 0.72) / 0.28);
    if (chance() * 1.5 > (0.05 + sheets) * (0.07 + 0.93 * edge * edge)) continue;
    at.set([x, y, z], i * 3);
    odd.set([chance(), chance(), chance(), chance()], i * 4);
    i++;
  }
  const flock = new THREE.BufferGeometry();
  flock.setAttribute('position', new THREE.BufferAttribute(at, 3));
  flock.setAttribute('aOdd', new THREE.BufferAttribute(odd, 4));
  return flock;
}

/** The birds that are picked out. Their places on the lines are worked out as they are drawn. */
export function sowMarked(): THREE.BufferGeometry {
  const chance = seededRng(77);
  const seat: number[] = [];
  const odd: number[] = [];
  const add = (line: number, along: number, across: number) => {
    seat.push(line, along, across);
    odd.push(chance(), chance(), chance(), chance());
  };
  for (let line = 0; line < 3; line++) for (let i = 0; i < ON_LINE; i++) add(line, (i % 2 ? 1 : -1) * ((i + chance()) / ON_LINE), chance());
  for (let i = 0; i < IN_ROW; i++) add(3, 2 * ((i + 0.6 * chance()) / IN_ROW) - 1, 0);
  add(4, 0, 0);
  const marked = new THREE.BufferGeometry();
  marked.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(seat.length), 3));
  marked.setAttribute('aSeat', new THREE.Float32BufferAttribute(seat, 3));
  marked.setAttribute('aOdd', new THREE.Float32BufferAttribute(odd, 4));
  return marked;
}

/** Thin beds of reeds further out in the water */
export function plantReeds(spread: number, small: boolean): THREE.InstancedBufferGeometry {
  const chance = seededRng(5);
  const root: number[] = [];
  const lean: number[] = [];
  const plant = (across: number, away: number, tall: number) => {
    root.push(across, -away, tall, chance());
    lean.push((small ? 0.6 : 1) * (0.08 + 0.95 * (chance() - 0.42) * chance()));
  };
  const beds: [number, number, number, number][] = [
    [-0.86, small ? 4.4 : 3.2, 0.4, 150], [0.90, 4.4, 0.5, 150], [-0.60, 5.6, 0.9, 260], [0.66, 6.6, 1.3, 320], [-0.95, 9, 2.2, 380], [0.24, 14, 2.2, 260], [-0.30, 17, 2.8, 260], [0.85, 15, 4, 420],
  ];
  for (const [x, away, wide, many] of beds) {
    for (let i = 0; i < many * (small ? 0.5 : 1); i++) {
      const u = (chance() + chance() + chance()) / 1.5 - 1;
      plant(x * spread * away + u * wide, away + (chance() - 0.5) * wide * 0.5, (0.085 + 0.045 * chance()) * (1 - 0.75 * u * u));
    }
  }
  const reeds = new THREE.InstancedBufferGeometry();
  const strip: number[] = [];
  const index: number[] = [];
  const ROWS = 10;
  for (let i = 0; i <= ROWS; i++) strip.push(-1, i / ROWS, 0, 1, i / ROWS, 0);
  for (let i = 0; i < ROWS; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  reeds.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
  reeds.setIndex(index);
  // Furthest first, so that near reeds are drawn over far ones
  const order = lean.map((_, i) => i).sort((a, b) => root[a * 4 + 1] - root[b * 4 + 1]);
  reeds.setAttribute('aRoot', new THREE.InstancedBufferAttribute(new Float32Array(order.flatMap((i) => root.slice(i * 4, i * 4 + 4))), 4));
  reeds.setAttribute('aLean', new THREE.InstancedBufferAttribute(new Float32Array(order.map((i) => lean[i])), 1));
  reeds.instanceCount = lean.length;
  return reeds;
}

/** Soft noise in two channels that repeats without a seam, for clouds, trees and water */
export function cloudTexture(): THREE.DataTexture {
  const N = 256;
  const chance = seededRng(31);
  const field = new Float32Array(N * N * 2);
  for (let channel = 0; channel < 2; channel++) {
    for (let cells = 4, weight = 0.5; cells <= 64; cells *= 2, weight *= 0.52) {
      const grid = Float32Array.from({ length: cells * cells }, chance);
      const ease = (t: number) => t * t * (3 - 2 * t);
      for (let j = 0; j < N; j++) {
        const [v, fv] = [Math.floor((j * cells) / N), ease(((j * cells) / N) % 1)];
        const [row, next] = [v * cells, ((v + 1) % cells) * cells];
        for (let i = 0; i < N; i++) {
          const [u, fu] = [Math.floor((i * cells) / N), ease(((i * cells) / N) % 1)];
          const w = (u + 1) % cells;
          const low = grid[row + u] + (grid[row + w] - grid[row + u]) * fu;
          const high = grid[next + u] + (grid[next + w] - grid[next + u]) * fu;
          field[(j * N + i) * 2 + channel] += weight * (low + (high - low) * fv);
        }
      }
    }
  }
  const data = Uint8Array.from(field, (x) => Math.min(255, Math.max(0, x * 255)));
  const texture = new THREE.DataTexture(data, N, N, THREE.RGFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
