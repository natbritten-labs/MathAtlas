import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import type { Combed } from '@/lib/algebraic-topology/fields';
import { ground, RING, TWO, upAt, type Winds, type World } from '@/lib/algebraic-topology/winds';
import { add, scale, type Vec } from '@/lib/polytopes/vec';
import { mulberry32 } from '@/lib/statistics/random';
import { AIR, SHADERS, shadersFor, STROKES, WHIRLS } from './shaders';

/** How far each world reaches from its middle */
export const REACH: Record<World, number> = { ball: 1, ring: RING.wide + RING.tube, two: TWO.apart + TWO.wide + TWO.tube };
/** Clouds are noise read where the air was up to this many seconds ago. Three such maps of different age melt into each other. */
const LIFE = 20;
const BEAT = 1 / 15;
const CUBE = 128;
const BROAD = 640;

const camera = new THREE.Camera();
const plain = { depthTest: false, depthWrite: false } as const;

/** Draws a full sheet with one material after another, without touching the picture on the screen */
function createPress(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const sheet = screenFiller(new THREE.ShaderMaterial());
  (sheet.material as THREE.Material).dispose();
  scene.add(sheet);
  return {
    print(material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget, layer = 0) {
      sheet.material = material;
      renderer.setRenderTarget(to, layer);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    },
    dispose() { sheet.geometry.dispose(); },
  };
}
export function createCube(renderer: THREE.WebGLRenderer) {
  const cube = new THREE.WebGL3DRenderTarget(CUBE, CUBE, CUBE, { depthBuffer: false, type: THREE.HalfFloatType });
  Object.assign(cube.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const press = createPress(renderer);
  const material = new THREE.ShaderMaterial({ ...SHADERS.cube, ...plain, uniforms: { uLayer: { value: 0 } } });
  for (let z = 0; z < CUBE; z++) {
    cube.texture.generateMipmaps = z === CUBE - 1;
    material.uniforms.uLayer.value = (z + 0.5) / CUBE;
    press.print(material, cube, z);
  }
  material.dispose();
  press.dispose();
  return cube;
}

/** Everything the graphics card keeps for one world: its ground, its wind, the maps of where the air has been, and its clouds */
export function createWorld(renderer: THREE.WebGLRenderer, kind: World, net: Combed, cube: THREE.Texture, size: { map: number; cloud: number; threads: number }) {
  const shaders = shadersFor(kind);
  const press = createPress(renderer);
  const exact = renderer.extensions.has('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType;
  const target = (rows: number, type: THREE.TextureDataType, small = false) => new THREE.WebGLRenderTarget(rows * 2, rows, { type, depthBuffer: false, minFilter: small ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: small });
  const places = target(size.map, exact);
  const wind = target(256, THREE.HalfFloatType);
  const land = target(Math.round(size.cloud * 1.15), THREE.HalfFloatType, true);
  const broad = target(BROAD, THREE.HalfFloatType);
  const clouds = target(size.cloud, THREE.HalfFloatType, true);
  const maps = [0, 1, 2].map(() => ({ now: target(size.map, exact), next: target(size.map, exact), age: 0, last: 0, shift: new THREE.Vector3() }));
  const rng = mulberry32(112);
  const fresh = (m: (typeof maps)[number]) => m.shift.set(rng() * 9, rng() * 9, rng() * 9);

  // --- The sheets: where on the ground each of their points lies
  {
    const { points, normals, faces } = net.s;
    const [at, side]: number[][] = [[], []];
    // Near the rim of a sheet the triangles are cut smaller, so that the sheet goes evenly a little past it
    const lay = (corners: Vec[], ups: Vec[], s: number, cuts: number) => {
      const low = Math.min(...ups.map((n) => s * n[2]));
      if (cuts && low < 0.3 && Math.max(...ups.map((n) => s * n[2])) > -0.5) {
        const mid = corners.map((p, i) => ground(kind, scale(add(p, corners[(i + 1) % 3]), 0.5)));
        const up = mid.map((p) => upAt(kind, p));
        for (let i = 0; i < 3; i++) lay([corners[i], mid[i], mid[(i + 2) % 3]], [ups[i], up[i], up[(i + 2) % 3]], s, cuts - 1);
        lay(mid, up, s, cuts - 1);
      } else if (low > -0.25) for (const p of corners) { at.push(...p); side.push(s); }
    };
    // The whole triangles lie underneath, so that no gap shows where small ones meet large ones
    for (const cuts of [0, 2]) for (const s of [1, -1]) for (const face of faces) lay(face.map((v) => points[v]), face.map((v) => normals[v]), s, cuts);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geometry.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
    const material = new THREE.ShaderMaterial({ ...shaders.places, ...plain, side: THREE.DoubleSide, uniforms: { uSize: { value: new THREE.Vector2(size.map * 2, size.map) } } });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    renderer.setRenderTarget(places);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    geometry.dispose();
    material.dispose();
    const painting = new THREE.ShaderMaterial({ ...shaders.land, ...plain, uniforms: { uPlaces: { value: places.texture }, uCube: { value: cube } } });
    press.print(painting, land);
    painting.dispose();
  }

  const fours = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());
  const stream = new THREE.ShaderMaterial({ ...shaders.wind, ...plain, uniforms: {
    uPlaces: { value: places.texture }, uStream: { value: new THREE.Vector4() }, uWhirl: { value: fours(WHIRLS) },
    uTurn: { value: Array.from({ length: WHIRLS }, () => new THREE.Vector2()) }, uStroke: { value: fours(STROKES) }, uAlong: { value: fours(STROKES) },
    uWhirls: { value: 0 }, uStrokes: { value: 0 },
  } });
  const carrying = new THREE.ShaderMaterial({ ...shaders.carry, ...plain, uniforms: {
    uPlaces: { value: places.texture }, uWind: { value: wind.texture }, uFrom: { value: null }, uStep: { value: 0 }, uFresh: { value: 0 },
  } });
  const spreading = new THREE.ShaderMaterial({ ...shaders.broad, ...plain, uniforms: {
    uPlaces: { value: places.texture }, uWind: { value: wind.texture }, uMap0: { value: null }, uMap1: { value: null }, uMap2: { value: null },
    uCube: { value: cube }, uWeight: { value: new THREE.Vector3() }, uShift: { value: maps.map((m) => m.shift) }, uLate: { value: new THREE.Vector3() },
  } });
  const forming = new THREE.ShaderMaterial({ ...shaders.cloud, ...plain, uniforms: {
    uPlaces: { value: places.texture }, uWind: { value: wind.texture }, uBroad: { value: broad.texture }, uCube: { value: cube }, uClock: { value: 0 }, uCover: { value: 0 },
  } });
  const sky = new THREE.ShaderMaterial({ ...shaders.world, ...plain, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: {
    uLand: { value: land.texture }, uCloud: { value: clouds.texture }, uCube: { value: cube }, uBack: { value: new THREE.Matrix3() }, uEye: { value: new THREE.Vector3() },
    uSun: { value: new THREE.Vector3() }, uLens: { value: new THREE.Vector2() }, uReach: { value: REACH[kind] + AIR }, uPixel: { value: 1e-3 },
    uNear: { value: 0 }, uRound: { value: new THREE.Vector4() }, uClear: { value: 0 }, uPatch: { value: new THREE.Vector4(0, 0, 1, 1) },
  } });
  const globe = screenFiller(sky);

  // --- Threads of wind
  const LONG = 18;
  const strand = new THREE.InstancedBufferGeometry();
  {
    const place: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= LONG; i++) {
      place.push(i / LONG, -1, i / LONG, 1);
      if (i < LONG) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    const seeds = new Float32Array(size.threads * 4);
    const { points } = net.s;
    for (let i = 0; i < size.threads; i++) seeds.set([...points[Math.floor(rng() * points.length)].map((x) => x + 0.05 * (rng() - 0.5)), rng()], i * 4);
    strand.setAttribute('aPlace', new THREE.Float32BufferAttribute(place, 2));
    strand.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(place.length / 2 * 3), 3));
    strand.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    strand.setIndex(index);
    strand.instanceCount = size.threads;
  }
  const silk = new THREE.ShaderMaterial({ ...shaders.threads, ...plain, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: {
    uWind: { value: wind.texture }, uTime: { value: 0 }, uPixels: { value: new THREE.Vector2() }, uThick: { value: 1 }, uThreads: { value: 0 }, uEye: { value: new THREE.Vector3() },
  } });
  const threads = new THREE.Mesh(strand, silk);
  threads.frustumCulled = false;

  let clock = 0;
  let due = 0;
  let turn = 0;
  let half = 0;
  const setWinds = (w: Winds) => {
    const u = stream.uniforms;
    u.uStream.value.set(w.spin, w.bands, w.lean, w.single);
    u.uWhirls.value = Math.min(WHIRLS, w.whirls.length);
    w.whirls.slice(0, WHIRLS).forEach((x, i) => { u.uWhirl.value[i].set(x.at[0], x.at[1], x.at[2], x.width); u.uTurn.value[i].set(x.turn, x.spread); });
    u.uStrokes.value = Math.min(STROKES, w.strokes.length);
    w.strokes.slice(0, STROKES).forEach((x, i) => { u.uStroke.value[i].set(x.at[0], x.at[1], x.at[2], x.width); u.uAlong.value[i].set(x.along[0], x.along[1], x.along[2], x.hold); });
    press.print(stream, wind);
  };
  const carry = (m: (typeof maps)[number]) => {
    const step = clock - m.last;
    m.last = clock;
    m.age += step;
    const again = m.age >= LIFE;
    if (again) { m.age -= LIFE; fresh(m); }
    carrying.uniforms.uFrom.value = m.now.texture;
    carrying.uniforms.uStep.value = step;
    carrying.uniforms.uFresh.value = again ? 1 : 0;
    press.print(carrying, m.next);
    [m.now, m.next] = [m.next, m.now];
  };
  const advance = (dt: number) => {
    clock += dt;
    due += dt;
    while (due >= BEAT) {
      due -= BEAT;
      turn = (turn + 1) % 3;
      carry(maps[turn]);
    }
  };
  maps.forEach((m, i) => {
    fresh(m);
    carrying.uniforms.uFresh.value = 1;
    press.print(carrying, m.now);
    m.age = (i * LIFE) / 3;
  });
  const form = (cover: number, whole: boolean) => {
    const u = spreading.uniforms;
    maps.forEach((m, i) => {
      u[`uMap${i}`].value = m.now.texture;
      u.uWeight.value.setComponent(i, Math.sin((Math.PI * Math.min(LIFE, m.age + clock - m.last)) / LIFE) ** 2);
      u.uLate.value.setComponent(i, clock - m.last);
    });
    forming.uniforms.uCover.value = cover;
    forming.uniforms.uClock.value = clock;
    half = 1 - half;
    const keep = renderer.autoClear;
    renderer.autoClear = false;
    // One sheet in each picture is enough for clouds
    for (const [material, to] of [[spreading, broad], [forming, clouds]] as const) {
      to.scissorTest = !whole;
      to.scissor.set(half * to.height, 0, to.height, to.height);
      press.print(material, to);
    }
    renderer.autoClear = keep;
  };

  return {
    globe, threads, setWinds, advance, form,
    sky: sky.uniforms, silk: silk.uniforms,
    /** Lets the wind blow for a while, unseen */
    warm(seconds: number) { for (let t = 0; t < seconds; t += 3 * BEAT) { clock += 3 * BEAT; maps.forEach(carry); } },
    dispose() {
      for (const t of [places, wind, land, broad, clouds, ...maps.flatMap((m) => [m.now, m.next])]) t.dispose();
      for (const m of [stream, carrying, spreading, forming, sky, silk]) m.dispose();
      globe.geometry.dispose();
      strand.dispose();
      press.dispose();
    },
  };
}
