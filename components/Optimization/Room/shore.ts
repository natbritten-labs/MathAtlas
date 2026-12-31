import * as THREE from 'three';
import { seededRng } from '@/lib/crypto/random';

/** Soft noise in four channels that repeats without a seam */
export function cloudTexture(): THREE.DataTexture {
  const N = 256;
  const chance = seededRng(83);
  const data = new Float32Array(N * N * 4);
  for (let c = 0; c < 4; c++) {
    let strength = 0.5;
    for (let cells = 4; cells <= 64; cells *= 2, strength *= 0.55) {
      const grid = Float32Array.from({ length: cells * cells }, () => chance() - 0.5);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const [u, v] = [(i * cells) / N, (j * cells) / N];
        const [x, y] = [Math.floor(u), Math.floor(v)];
        const [fx, fy] = [u - x, v - y].map((f) => f * f * (3 - 2 * f));
        const at = (p: number, q: number) => grid[(q % cells) * cells + (p % cells)];
        data[(j * N + i) * 4 + c] += strength * ((at(x, y) * (1 - fx) + at(x + 1, y) * fx) * (1 - fy) + (at(x, y + 1) * (1 - fx) + at(x + 1, y + 1) * fx) * fy);
      }
    }
  }
  const texture = new THREE.DataTexture(Uint8Array.from(data, (v) => Math.max(0, Math.min(255, 128 + v * 235))), N, N);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** White fractures in dark ice: long ones that wander and fork, drawn on a sheet that repeats */
export function crackTexture(size: number): THREE.CanvasTexture {
  const chance = seededRng(20);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, size, size);
  pen.lineCap = 'round';
  const crack = (x: number, y: number, way: number, length: number, wide: number, deep: number) => {
    const points = [[x, y]];
    const step = size / 90;
    for (let gone = 0; gone < length; gone += step) {
      way += (chance() - 0.5) * 0.16;
      if (chance() < 0.07) way += (chance() - 0.5) * 0.8;
      x += Math.cos(way) * step;
      y += Math.sin(way) * step;
      points.push([x, y]);
      if (deep < 3 && chance() < 0.055) crack(x, y, way + (chance() < 0.5 ? 1 : -1) * (0.5 + 0.7 * chance()), (length - gone) * (0.25 + 0.45 * chance()), wide * 0.6, deep + 1);
    }
    for (const [dx, dy] of [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i * size, j * size]))) {
      points.slice(1).forEach(([px, py], i) => {
        const left = 1 - i / points.length;
        pen.strokeStyle = `rgb(255 255 255 / ${0.30 + 0.60 * left})`;
        pen.lineWidth = Math.max(0.5, wide * (0.35 + 0.65 * left));
        pen.beginPath();
        pen.moveTo(points[i][0] + dx, points[i][1] + dy);
        pen.lineTo(px + dx, py + dy);
        pen.stroke();
      });
    }
  };
  for (let i = 0; i < 7; i++) crack(chance() * size, chance() * size, chance() * 6.28, size * (0.55 + 0.7 * chance()), size / 900, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

const WHORLS = 13;

/** Firs on the given places, those at the back first, each whorl of branches over the one below */
export function plantFirs(places: [number, number][], scale: number): THREE.InstancedBufferGeometry {
  const chance = seededRng(7);
  const trees = places.slice().sort((a, b) => b[1] - a[1]);
  const fir: number[] = [];
  const whorl: number[] = [];
  for (const [x, y] of trees) {
    const high = (9 + 9 * chance() ** 1.4) * scale;
    const wide = high * (0.185 + 0.045 * chance());
    for (let k = 0; k < WHORLS; k++) {
      fir.push(x, y, high, wide);
      whorl.push(k / (WHORLS - 1), chance(), Math.round(7 + 5 * chance()));
    }
  }
  const quad = new THREE.PlaneGeometry(2, 2);
  const firs = new THREE.InstancedBufferGeometry();
  firs.index = quad.index;
  firs.setAttribute('position', quad.attributes.position);
  firs.setAttribute('aFir', new THREE.InstancedBufferAttribute(new Float32Array(fir), 4));
  firs.setAttribute('aWhorl', new THREE.InstancedBufferAttribute(new Float32Array(whorl), 3));
  firs.instanceCount = trees.length * WHORLS;
  return firs;
}
