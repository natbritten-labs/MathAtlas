import * as THREE from 'three';
import { mulberry32 } from '@/lib/rl/random';
import { GRAIN } from '@/lib/functions/pile';
import { FLOOR, groundAt, type Heap } from './layout';
import { TILE_FRAGMENT, TILE_VERTEX } from './shaders';

const smoothly = (t: number) => t * t * (3 - 2 * t);

/** Cloudiness that repeats: two soft sums of ripples, one single ripple, and speckle */
export function noiseTexture(): THREE.DataTexture {
  const side = 256;
  const data = new Uint8Array(side * side * 4);
  const random = mulberry32(7);
  const ripple = (cells: number) => {
    const grid = Float32Array.from({ length: cells * cells }, () => random());
    return (x: number, y: number) => {
      const [u, v] = [(x / side) * cells, (y / side) * cells];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [s, t] = [smoothly(u - i), smoothly(v - j)];
      const at = (a: number, b: number) => grid[(b % cells) * cells + (a % cells)];
      return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
    };
  };
  const cloud = () => [4, 8, 16, 32, 64].map(ripple);
  const [one, two, single, speck] = [cloud(), cloud(), ripple(32), ripple(128)];
  const sum = (c: ReturnType<typeof cloud>, x: number, y: number) => c.reduce((s, r, k) => s + r(x, y) * 0.5 ** k, 0) / 1.9375;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const spread = (v: number) => 255 * Math.min(1, Math.max(0, (v - 0.5) * 1.5 + 0.5));
    data.set([spread(sum(one, x, y)), spread(sum(two, x, y)), 255 * single(x, y), 255 * speck(x, y)], (y * side + x) * 4);
  }
  const t = new THREE.DataTexture(data, side, side, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Four trees, built up from leaves: how lit each leaf is, and what it covers */
export function treeTexture(): THREE.CanvasTexture {
  const size = 512;
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [size * 4, size];
  const ink = sheet.getContext('2d')!;
  const random = mulberry32(11);
  ink.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const x0 = (k + 0.5) * size;
    const lean = (random() - 0.5) * 50;
    const [wide, high, middle] = [[172, 128, 178], [120, 168, 200], [196, 112, 168], [146, 150, 190]][k];
    // Clumps of leaves fill a crown that is fuller above than below
    const clumps = Array.from({ length: 30 }, () => {
      const [a, r] = [random() * 6.283, Math.sqrt(random())];
      const [u, v] = [Math.cos(a) * r, Math.sin(a) * r];
      const big = 30 + 26 * random();
      return { u, v, x: x0 + lean * 0.5 + u * (wide - 30) * (v > 0 ? 1 - 0.25 * v : 1), y: middle + v * (high - 26), w: big * 1.25, h: big * 0.86 };
    });
    for (const c of clumps.slice(0, 9)) {
      ink.strokeStyle = 'rgb(34 0 0)';
      ink.lineWidth = 5 + 5 * random();
      ink.beginPath();
      ink.moveTo(x0, size);
      ink.quadraticCurveTo(x0 + lean * 0.5, size * 0.66, c.x, c.y);
      ink.stroke();
    }
    const leaves = clumps.flatMap((c) => Array.from({ length: 420 }, () => {
      const [a, r] = [random() * 6.283, Math.sqrt(random()) * (0.82 + 0.3 * random())];
      const [u, v] = [Math.cos(a) * r, Math.sin(a) * r];
      const lit = 0.40 - 0.20 * u - 0.24 * v - 0.17 * c.u - 0.24 * c.v + (random() - 0.5) * 0.34;
      return { x: c.x + u * c.w, y: c.y + v * c.h, lit: Math.min(1, Math.max(0, lit)), order: lit + 0.25 * random() };
    })).sort((p, q) => p.order - q.order);
    for (const d of leaves) {
      ink.fillStyle = `rgb(${Math.round(255 * d.lit)} 0 0)`;
      ink.beginPath();
      ink.ellipse(d.x, d.y, 2.6 + random() * 3.2, 1.3 + random() * 1.5, random() * 3, 0, 6.3);
      ink.fill();
    }
    // Low bushes round the foot
    for (let i = 0; i < 1500; i++) {
      const u = (random() + random() + random()) / 1.5 - 1;
      const up = random() * (46 + 26 * Math.sin(u * 9 + k * 2)) * (1 - u * u);
      ink.fillStyle = `rgb(${Math.round(255 * Math.max(0, 0.06 + up * 0.005 - 0.10 * u + 0.12 * random()))} 0 0)`;
      ink.beginPath();
      ink.ellipse(x0 + u * 205, size - up, 2.6 + random() * 3, 1.4 + random() * 1.6, random() * 3, 0, 6.3);
      ink.fill();
    }
  }
  const t = new THREE.CanvasTexture(sheet);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** What each square of the first row holds, for the rim of the board */
export function countsTexture(): { texture: THREE.CanvasTexture; write(heaps: Heap[]): void } {
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [2048, 112];
  const ink = sheet.getContext('2d')!;
  const texture = new THREE.CanvasTexture(sheet);
  texture.anisotropy = 8;
  return {
    texture,
    write(heaps) {
      ink.fillStyle = '#000';
      ink.fillRect(0, 0, 2048, 112);
      ink.fillStyle = '#fff';
      ink.font = 'italic 74px Georgia, serif';
      ink.textAlign = 'center';
      heaps.slice(0, 8).forEach((h, i) => { if (h.onBoard) ink.fillText(h.grains.toString(), (i + 0.5) * 256, 82); });
      texture.needsUpdate = true;
    },
  };
}

/** A tile of loose rice, 128 mm wide, that fits on to itself on every side */
export function grainTile(renderer: THREE.WebGLRenderer, grain: THREE.BufferGeometry): THREE.WebGLRenderTarget {
  const random = mulberry32(3);
  const [at, lie]: number[][] = [[], []];
  const TILE = 0.128;
  for (let i = 0; i < 4200; i++) {
    const layer = i / 4200;
    const [x, z] = [(random() - 0.5) * TILE, (random() - 0.5) * TILE];
    const way = [random() * 6.283, (random() - 0.5) * 0.9, random() * 6.283];
    const over = (v: number) => (v > TILE / 2 - GRAIN.long ? [0, -TILE] : v < GRAIN.long - TILE / 2 ? [0, TILE] : [0]);
    for (const dx of over(x)) for (const dz of over(z)) { at.push(x + dx, 0.0008 + 0.0046 * layer * (0.55 + 0.45 * random()), z + dz); lie.push(...way); }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.index = grain.index;
  g.setAttribute('position', grain.getAttribute('position'));
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3));
  g.setAttribute('aLie', new THREE.InstancedBufferAttribute(new Float32Array(lie), 3));
  g.instanceCount = at.length / 3;
  const target = new THREE.WebGLRenderTarget(1024, 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
  const material = new THREE.ShaderMaterial({ vertexShader: TILE_VERTEX, fragmentShader: TILE_FRAGMENT, side: THREE.DoubleSide, blending: THREE.NoBlending });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const clear = renderer.getClearColor(new THREE.Color());
  const alpha = renderer.getClearAlpha();
  renderer.setClearColor(0x808000, 0.5);
  renderer.setRenderTarget(target);
  renderer.render(scene, new THREE.Camera());
  renderer.setRenderTarget(null);
  renderer.setClearColor(clear, alpha);
  g.dispose();
  material.dispose();
  return target;
}

/** Everything that stands about for scale, at its true size: a village, lone farms and a bowl of celadon */
export function thingsGeometry(heaps: Heap[]): THREE.BufferGeometry {
  const [at, side, colour]: number[][] = [[], [], []];
  const random = mulberry32(21);
  const put = (g: THREE.BufferGeometry, paint: [number, number, number], place: THREE.Matrix4) => {
    const flat = (g.index ? g.toNonIndexed() : g).applyMatrix4(place);
    at.push(...flat.getAttribute('position').array);
    side.push(...flat.getAttribute('normal').array);
    for (let i = 0; i < flat.getAttribute('position').count; i++) colour.push(...paint);
    flat.dispose();
    g.dispose();
  };
  const facet = (corners: number[][]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
    g.computeVertexNormals();
    return g;
  };
  const house = (x: number, far: number, big: number) => {
    const turn = new THREE.Matrix4().makeRotationY(random() * 0.9 - 0.45 + (random() < 0.3 ? 1.57 : 0)).setPosition(x, groundAt(x, far) + 0.1, -far);
    const [w, d, h] = [4.6 * big * (0.8 + 0.5 * random()), 3.1 * big, 3.0 * big];
    const wall = new THREE.BoxGeometry(2 * w, h + 1, 2 * d);
    put(wall, [0.42, 0.40, 0.32], turn.clone().multiply(new THREE.Matrix4().setPosition(0, h / 2 - 0.5, 0)));
    // A hipped roof with wide eaves; the whole house is 5.5 m high when `big` is 1
    const [W, D, top, ridge] = [w + 0.9 * big, d + 0.9 * big, 5.5 * big, w * 0.55];
    const c = [[-W, h, D], [W, h, D], [W, h, -D], [-W, h, -D], [-ridge, top, 0], [ridge, top, 0]];
    const roof = facet([0, 1, 5, 0, 5, 4, 1, 2, 5, 2, 3, 4, 2, 4, 5, 3, 0, 4].map((i) => c[i]));
    put(roof, [0.060, 0.085, 0.085], turn);
    for (const s of [-1, 1]) if (random() < 0.75) put(new THREE.PlaneGeometry(0.9 * big, 1.1 * big), [2.1, 1.05, 0.34], turn.clone().multiply(new THREE.Matrix4().setPosition(s * w * 0.45, h * 0.5, d + 0.03)));
  };
  const free = (x: number, far: number, room: number) => heaps.every((h) => Math.hypot(h.x - x, h.z + far) > h.r * 1.6 + room);
  for (let i = 0, left = 46; i < 2000 && left > 0; i++) {
    const [x, far] = [70 + (random() - 0.5) * 260, 505 + (random() - 0.5) * 240];
    if (!free(x, far, 9)) continue;
    house(x, far, 0.85 + 0.3 * random());
    left--;
  }
  for (let i = 0, left = 150; i < 4000 && left > 0; i++) {
    const far = 900 * 24 ** random();
    const x = (random() - 0.5) * far * 1.1;
    if (!free(x, far, 15)) continue;
    for (let k = 0; k < 3; k++) house(x + (k - 1) * 17, far + random() * 24, 0.9 + 0.5 * random());
    left -= 3;
  }
  const lathe = (points: [number, number][]) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  const bowl = heaps[13];
  put(lathe([[0, 0.004], [0.026, 0.004], [0.027, 0], [0.031, 0], [0.032, 0.008], [0.050, 0.022], [0.060, 0.042], [0.0645, 0.060], [0.063, 0.061], [0.058, 0.043], [0.047, 0.024], [0.02, 0.013], [0, 0.012]]), [0.20, 0.37, 0.335], new THREE.Matrix4().setPosition(bowl.x + 0.085, FLOOR, bowl.z - 0.15));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(side, 3));
  g.setAttribute('aColour', new THREE.Float32BufferAttribute(colour, 3));
  return g;
}

/** Trees along the banks, 5 to 14 m high. Near the terrace they keep to the sides. */
export function treePlaces(heaps: Heap[], many: number): { at: Float32Array; kind: Float32Array } {
  const random = mulberry32(5);
  const [at, kind]: number[][] = [[], []];
  for (let i = 0; i < 60_000 && kind.length < many * 2; i++) {
    const far = 60 * 130 ** random();
    const a = (random() - 0.5) * 2.6;
    if (far < 420 && Math.abs(a) < 0.72 - 0.0009 * far) continue;
    // They grow in groves
    if (Math.sin(far ** 0.5 * 1.7 + a * 9) + Math.sin(a * 31 + Math.log(far) * 8) < 0.35 + random() * 0.9) continue;
    const [x, f] = [far * Math.sin(a), far * Math.cos(a)];
    if (!heaps.every((h) => Math.hypot(h.x - x, h.z + f) > h.r * 1.55 + 4)) continue;
    const tall = 5 + 9 * random();
    at.push(x, groundAt(x, f), -f);
    kind.push(tall, Math.floor(random() * 4) + 0.02 + 0.95 * random());
  }
  return { at: new Float32Array(at), kind: new Float32Array(kind) };
}
