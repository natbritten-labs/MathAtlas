import * as THREE from 'three';
import { allLamps, chainOfLamps, keyOf, type Found, type Place } from '@/lib/bsd/coast';
import { getEntry } from '@/lib/bsd/catalogue';
import { negate } from '@/lib/bsd/curve';
import { lantern } from './shapes';
import { APART, inPicture, SHORES, spotOf, type Spot } from './place';
import { FLAME_FRAGMENT, FLAME_VERTEX, LANTERN_FRAGMENT, LANTERN_VERTEX, POOL_FRAGMENT, POOL_VERTEX, STREAK_FRAGMENT, STREAK_VERTEX } from './shaders';

/** How many pairs of lamps each endless shore has found, how many of them are lit at first, and how tall a lantern is */
const FOUND = 112;
export const PAIRS = 72;
export const TALL = 0.05;
/** The flame is so far above the water */
export const FLAME = 0.026 + 0.52 * TALL;
const ROOM = 1100;
/** The opening sends its first two beams between these multiples of (0, 0) */
const OPENING_START = [[7], [5], [12], [2]];

export interface Lamp {
  coast: number;
  at: Place;
  /** From the middle of its own coast */
  spot: Spot;
  seen: boolean;
  lit: boolean;
  /** When it was lit, and how bright it is just now */
  since: number;
  on: number;
}

/** Every lamp of the four shores, and the light they give */
export function createLamps(scene: THREE.Scene, uniforms: Record<string, THREE.IUniform>) {
  const all: Lamp[] = [];
  const known = new Map<string, Lamp>();
  const where = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 4), 4);
  where.setUsage(THREE.DynamicDrawUsage);
  const pools = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 3), 3);
  const copies = (from: THREE.BufferGeometry) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = from.index;
    for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, a);
    g.setAttribute('aLamp', where);
    g.instanceCount = 0;
    return g;
  };
  const square = new THREE.PlaneGeometry(2, 2);
  const [bodies, flames, streaks] = [copies(lantern()), copies(square), copies(square)];
  const glowing = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide } as const;
  const add = (g: THREE.BufferGeometry, m: THREE.ShaderMaterial, order: number) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  add(bodies, new THREE.ShaderMaterial({ vertexShader: LANTERN_VERTEX, fragmentShader: LANTERN_FRAGMENT, uniforms, side: THREE.DoubleSide }), 0);
  const sparks = add(flames, new THREE.ShaderMaterial({ vertexShader: FLAME_VERTEX, fragmentShader: FLAME_FRAGMENT, uniforms, ...glowing }), 6);
  const trails = add(streaks, new THREE.ShaderMaterial({ vertexShader: STREAK_VERTEX, fragmentShader: STREAK_FRAGMENT, uniforms, ...glowing }), 3);

  // Their light on the ground is drawn once into the plan, and again whenever a lamp changes
  const pool = new THREE.InstancedBufferGeometry();
  pool.index = square.index;
  pool.setAttribute('position', square.getAttribute('position'));
  pool.setAttribute('aSpot', pools);
  const poolScene = new THREE.Scene();
  const poolMesh = new THREE.Mesh(pool, new THREE.ShaderMaterial({ vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT, ...glowing, depthTest: false }));
  poolMesh.frustumCulled = false;
  poolScene.add(poolMesh);
  const glow = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false });
  const flat = new THREE.OrthographicCamera();

  const give = (coast: number, at: Place): Lamp => {
    const key = `${coast} ${keyOf(at)}`;
    const before = known.get(key);
    if (before) return before;
    const spot = spotOf(SHORES[coast], at);
    const lamp: Lamp = { coast, at, spot, seen: inPicture(spot) && all.length < ROOM, lit: false, since: 0, on: 0 };
    known.set(key, lamp);
    if (lamp.seen) all.push(lamp);
    return lamp;
  };
  const twin = (lamp: Lamp) => give(lamp.coast, negate(getEntry(SHORES[lamp.coast].label).curve, lamp.at)!);
  const chains: Found[][] = SHORES.map(({ label, rank }, i) => (rank ? chainOfLamps(label, FOUND, i === 1 ? OPENING_START : undefined) : allLamps(label).map((at) => ({ at, from: null }))));
  const fresh = [true, true, true, true];

  return {
    all, chains, give, twin,
    light(lamp: Lamp, now: number) {
      // A lamp that is found again flares up
      lamp.lit = true;
      lamp.since = now;
      fresh[lamp.coast] = true;
    },
    /** The opening's shore starts again from (0, 0) alone, which finds every other lamp there */
    restart(coast: number) { if (coast === 1 && !chains[1][1].from) chains[1] = chainOfLamps(SHORES[1].label, FOUND); },
    darken(coast: number) { for (const l of known.values()) if (l.coast === coast) { l.lit = false; l.on = 0; } fresh[coast] = true; },
    /** Lamps lit on a shore, with those beyond the picture */
    count: (coast: number) => { let n = 0; for (const l of known.values()) if (l.coast === coast && l.lit) n++; return n; },
    step(renderer: THREE.WebGLRenderer, now: number, calm: boolean) {
      const places = where.array as Float32Array;
      const spots = pools.array as Float32Array;
      all.forEach((l, i) => {
        const age = now - l.since;
        const on = !l.lit ? 0 : calm ? 1 : age < 0 ? 0 : Math.min(1, age / 0.5) * (1 + 0.9 * Math.exp(-age * 1.6));
        if (Math.abs(on - l.on) > 0.004) { l.on = on; fresh[l.coast] = true; }
        places.set([l.spot.x + l.coast * APART, FLAME, l.spot.z, l.on], 4 * i);
        spots.set([l.spot.x, l.spot.z, l.on], 3 * i);
      });
      bodies.instanceCount = flames.instanceCount = streaks.instanceCount = all.length;
      if (!fresh.some(Boolean)) return;
      where.needsUpdate = true;
      const before = renderer.getRenderTarget();
      const clears = renderer.autoClear;
      renderer.autoClear = false;
      for (let c = 0; c < 4; c++) {
        if (!fresh[c]) continue;
        fresh[c] = false;
        // Only this shore's lamps
        const own = new Float32Array(ROOM * 3);
        let n = 0;
        all.forEach((l, i) => { if (l.coast === c && l.on > 0.001) own.set(spots.subarray(3 * i, 3 * i + 3), 3 * n++); });
        (pools.array as Float32Array).set(own);
        pools.needsUpdate = true;
        pool.instanceCount = n;
        glow.viewport.set((c % 2) * 1024, Math.floor(c / 2) * 1024, 1024, 1024);
        glow.scissor.copy(glow.viewport);
        glow.scissorTest = true;
        renderer.setRenderTarget(glow);
        renderer.setClearColor(0, 0);
        renderer.clear(true, false, false);
        if (n) renderer.render(poolScene, flat);
        all.forEach((l, i) => spots.set([l.spot.x, l.spot.z, l.on], 3 * i));
      }
      renderer.autoClear = clears;
      renderer.setRenderTarget(before);
    },
    glow: glow.texture,
    /** The water shows its lamps by itself, so they are left out of what it mirrors */
    mirror(yes: boolean) { sparks.visible = trails.visible = !yes; },
    dispose() { glow.dispose(); pool.dispose(); (poolMesh.material as THREE.Material).dispose(); },
  };
}
