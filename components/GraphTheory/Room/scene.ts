import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { BRIDGES, finish, oddLands, openBridges, standing, STUCK_WALKS, wander, type Walk } from '@/lib/graph-theory/konigsberg';
import { linkDegrees, type Link } from '@/lib/graph-theory/routes';
import { CROSSINGS, deck, DOORSTEP, LIGHTS, planMap, QUAY, REACH, shore, SITES, streetsBetween, thread, type Flat } from './plan';
import * as glsl from './shaders';
import { buildTown, FLAME, lampsOn, walker as makeWalker } from './town';
import * as words from './words';
import { CUE } from './words';

const FOV = 24;
const MOON = new THREE.Vector3(-0.72, 0.6, -0.36).normalize();
/** How long the lantern waits, left alone, before it sets off by itself, and between its walks */
const REST = 14;
const PAUSE = 5;
/** How fast the lantern goes for the visitor, and by itself */
const BRISK = 2.1;
const EASY = 1.2;

interface View { at: [number, number, number]; far: number; az: number; el: number }
const WIDE: View = { at: [-0.4, 0, 0.04], far: 14.4, az: 0.15, el: 0.65 };
const GRAPH: View = { at: [0.2, 0.55, -0.15], far: 19.5, az: 0, el: 0.8 };

/** One stretch of the walker's way: over land, or over a bridge */
interface Leg { points: THREE.Vector3[]; long: number; crossing: number; forward: boolean; land: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.45, threshold: 0.75 }, sharpness: { max: 1.75, min: 0.6 }, glow: 0.05,
  });
  if (!stage) return null;
  const { renderer, camera, size } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const vectors = (n: number, make: (i: number) => THREE.Vector3) => Array.from({ length: n }, (_, i) => make(i));

  // ---- the city
  const town = buildTown();
  const u = {
    uEye: { value: new THREE.Vector3() }, uMoon: { value: MOON }, uMoonView: { value: new THREE.Matrix4() },
    uMoonMap: { value: null as THREE.Texture | null }, uHeights: { value: null as THREE.Texture | null }, uWarm: { value: null as THREE.Texture | null },
    uPlan: { value: null as THREE.Texture | null }, uMirrorMap: { value: null as THREE.Texture | null },
    uFlame: { value: new THREE.Vector3() }, uFlameOn: { value: 1 }, uWalker: { value: new THREE.Vector4() },
    uStrollers: { value: vectors(glsl.STROLLERS, () => new THREE.Vector3(0, -9, 0)) },
    uFrom: { value: CROSSINGS.map((c) => new THREE.Vector3(c.a[0], QUAY + 0.13, c.a[1])) }, uTo: { value: CROSSINGS.map((c) => new THREE.Vector3(c.b[0], QUAY + 0.13, c.b[1])) },
    uLit: { value: CROSSINGS.map(() => new THREE.Vector2()) }, uPrints: { value: CROSSINGS.map(() => new THREE.Vector2()) }, uThere: { value: CROSSINGS.map((_, k) => (k < SITES ? 1 : 0)) },
    uFade: { value: 1 }, uRise: { value: 0 }, uFeast: { value: 0 }, uSpread: { value: 0 }, uPulse: { value: [0, 0, 0, 0] },
    uTime: { value: 0 }, uNear: { value: 0 }, uHaze: { value: 13 }, uHover: { value: -1 }, uMirror: { value: 0 }, uPixels: { value: new THREE.Vector2(1, 1) }, uScale: { value: 1 }, uFine: { value: 1 },
  };
  const world = new THREE.Scene();
  const skin = new THREE.ShaderMaterial({ vertexShader: glsl.CITY_VERTEX, fragmentShader: glsl.CITY_FRAGMENT, uniforms: u, side: THREE.DoubleSide, blending: THREE.NoBlending });
  const solid = (geometry: THREE.BufferGeometry) => {
    const mesh = new THREE.Mesh(geometry, skin);
    mesh.frustumCulled = false;
    world.add(mesh);
    return mesh;
  };
  solid(town.land.geometry());
  const bridges = town.bridges.map((b, k) => {
    const mesh = solid(b.geometry());
    mesh.visible = k < SITES;
    return mesh;
  });
  const figure = makeWalker().geometry();
  const person = solid(figure);
  const others = Array.from({ length: glsl.STROLLERS }, () => solid(figure));

  // ---- what the light needs to know about the city, drawn once
  const target = (w: number, h: number, options: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...options });
  const heights = target(2048, 2048, { format: THREE.RedFormat });
  const moonMap = target(4096, 4096, { format: THREE.RedFormat, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const warm = target(1024, 1024, { depthBuffer: false });
  const picture = target(4, 4, { samples: 4 });
  const mirror = target(4, 4, { samples: 4 });
  const above = new THREE.OrthographicCamera(REACH, -REACH, REACH, -REACH, 0.1, 20);
  above.position.set(0, 10, 0);
  above.up.set(0, 0, 1);
  above.lookAt(0, 0, 0);
  const moonEye = new THREE.OrthographicCamera(-10.5, 10.5, 9, -9, 2, 26);
  moonEye.position.copy(MOON).multiplyScalar(14);
  moonEye.lookAt(0, 0, 0);
  const plain = (fragmentShader: string) => new THREE.ShaderMaterial({ vertexShader: glsl.PLACE_VERTEX, fragmentShader, side: THREE.DoubleSide });
  const measure = { height: plain(glsl.HEIGHT_FRAGMENT), depth: plain(glsl.DEPTH_FRAGMENT) };
  const draw = (into: THREE.WebGLRenderTarget, scene: THREE.Scene, eye: THREE.Camera, clear: number) => {
    renderer.setRenderTarget(into);
    renderer.setClearColor(new THREE.Color(clear, clear, clear), 1);
    renderer.clear();
    renderer.render(scene, eye);
    renderer.setRenderTarget(null);
  };
  const survey = () => {
    const seen = [person, ...others, ...(water ? [water] : []), ...loose].map((o) => [o, o.visible] as const);
    seen.forEach(([o]) => { o.visible = false; });
    world.overrideMaterial = measure.height;
    draw(heights, world, above, 0);
    world.overrideMaterial = measure.depth;
    draw(moonMap, world, moonEye, 1);
    world.overrideMaterial = null;
    seen.forEach(([o, v]) => { o.visible = v; });
  };
  const loose: THREE.Object3D[] = [];
  let water: THREE.Mesh | null = null;
  survey();
  moonEye.updateMatrixWorld();
  u.uMoonView.value.multiplyMatrices(moonEye.projectionMatrix, moonEye.matrixWorldInverse);
  u.uHeights.value = heights.texture;
  u.uMoonMap.value = moonMap.texture;
  {
    const quads = new THREE.InstancedBufferGeometry();
    quads.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    quads.setAttribute('aLamp', new THREE.InstancedBufferAttribute(new Float32Array(town.glows.flatMap((g) => [...g.at, g.reach])), 4));
    quads.setAttribute('aForce', new THREE.InstancedBufferAttribute(new Float32Array(town.glows.flatMap((g) => [g.strength, 1 - g.hidden])), 2));
    quads.instanceCount = town.glows.length;
    const splats = new THREE.Scene();
    const mesh = new THREE.Mesh(quads, new THREE.ShaderMaterial({ vertexShader: glsl.SPLAT_VERTEX, fragmentShader: glsl.SPLAT_FRAGMENT, uniforms: { uHeights: u.uHeights }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthTest: false, depthWrite: false }));
    mesh.frustumCulled = false;
    splats.add(mesh);
    draw(warm, splats, above, 0);
    disposeObject3D(splats);
  }
  u.uWarm.value = warm.texture;
  const MAP = 448;
  const plan = new THREE.DataTexture(Uint16Array.from(planMap(MAP), THREE.DataUtils.toHalfFloat), MAP, MAP, THREE.RGBAFormat, THREE.HalfFloatType);
  plan.minFilter = plan.magFilter = THREE.LinearFilter;
  plan.needsUpdate = true;
  u.uPlan.value = plan;

  const flat = new THREE.BufferGeometry();
  flat.setAttribute('position', new THREE.Float32BufferAttribute([-30, 0, -8, 30, 0, -8, 30, 0, 8, -30, 0, -8, 30, 0, 8, -30, 0, 8], 3));
  u.uMirrorMap.value = mirror.texture;
  water = new THREE.Mesh(flat, new THREE.ShaderMaterial({ vertexShader: glsl.WATER_VERTEX, fragmentShader: glsl.WATER_FRAGMENT, uniforms: u, side: THREE.DoubleSide, blending: THREE.NoBlending }));
  water.frustumCulled = false;
  world.add(water);

  // ---- points and threads of light
  const adding = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  {
    const [from, to, look]: number[][] = [[], [], []];
    const add = (a: readonly number[], tag: number, b: readonly number[], w: number, r: number, s: number, sort: number) => {
      from.push(a[0], a[1], a[2], tag);
      to.push(b[0], b[1], b[2], w);
      look.push(r, s, sort, 0);
    };
    let r = 0;
    const next = () => (r = (r + 0.61803398875) % 1);
    for (const g of town.glows) if (!g.hidden) add(g.at, 0, [0, 0, 0], 0, next(), 0.16, 0);
    CROSSINGS.forEach((c, k) => {
      const long = Math.hypot(c.a[0] - c.b[0], c.a[1] - c.b[1]);
      const [dx, dz] = [(c.b[0] - c.a[0]) / long, (c.b[1] - c.a[1]) / long];
      for (const [t, s] of lampsOn(c)) add([c.a[0] + dx * long * t + dz * s * 0.104, deck(c, t) + 0.139, c.a[1] + dz * long * t - dx * s * 0.104], k, thread(c, t + s * 0.012), t, next(), 0.13, 1);
    });
    const EMBERS = small ? 420 : 700;
    town.windows.forEach((list, land) => {
      for (let i = 0; i < EMBERS; i++) {
        const at = list[Math.floor(next() * list.length)];
        const q = next();
        add(at, land, LIGHTS[land], 0.03 + 0.24 * q ** 1.6, (i * 0.7548776662) % 1, 0.012 + 0.009 * q, 2);
      }
      add(LIGHTS[land], land, LIGHTS[land], 0, 0, 1.15, 3);
    });
    add([0, 0, 0], 0, [0, 0, 0], 0, 0, 0.3, 4);
    for (let i = 0; i < 230; i++) add([i / 230, 2 * next() - 1, i % 2 ? 1 : -1], 0, [0, 0, 0], 0, (i * 0.7548776662) % 1, 0.17, 5);
    for (let i = 0; i < glsl.STROLLERS; i++) add([0, 0, 0], i, [0, 0, 0], 0, 0, 0.15, 6);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((from.length / 4) * 3), 3));
    geometry.setAttribute('aFrom', new THREE.Float32BufferAttribute(from, 4));
    geometry.setAttribute('aTo', new THREE.Float32BufferAttribute(to, 4));
    geometry.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 4));
    const sparks = new THREE.Points(geometry, new THREE.ShaderMaterial({ vertexShader: glsl.SPARK_VERTEX, fragmentShader: glsl.SPARK_FRAGMENT, uniforms: u, ...adding }));
    sparks.frustumCulled = false;
    loose.push(sparks);
  }
  const threads = (() => {
    const PARTS = 72;
    const [position, from, fromNext, toNext, along]: number[][] = [[], [], [], [], []];
    const index: number[] = [];
    CROSSINGS.forEach((c, k) => {
      const low = (t: number) => [c.a[0] + (c.b[0] - c.a[0]) * t, deck(c, Math.min(1, Math.max(0, t))) + 0.139, c.a[1] + (c.b[1] - c.a[1]) * t];
      for (let strand = 0; strand < 4; strand++) for (let i = 0; i <= PARTS; i++) {
        const t = i / PARTS;
        const at = position.length / 3;
        for (const side of [-1, 1]) {
          position.push(...thread(c, t));
          toNext.push(...thread(c, t + 0.01));
          from.push(...low(t));
          fromNext.push(...low(t + 0.01));
          along.push(t, side, k, strand);
        }
        if (i < PARTS) index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(index);
    for (const [name, list, n] of [['position', position, 3], ['aFrom', from, 3], ['aFromNext', fromNext, 3], ['aToNext', toNext, 3], ['aAlong', along, 4]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: glsl.THREAD_VERTEX, fragmentShader: glsl.THREAD_FRAGMENT, uniforms: u, side: THREE.DoubleSide, depthTest: false, ...adding }));
    mesh.frustumCulled = false;
    loose.push(mesh);
    return mesh;
  })();
  world.add(...loose);

  // ---- the lens, and snow in front of it
  const lens = {
    uPicture: { value: picture.texture }, uPixels: u.uPixels, uFocus: { value: 2 }, uOpen: { value: 1 }, uMost: { value: 8 }, uShow: { value: calm ? 1 : 0 }, uWords: { value: new THREE.Vector4(0, 0.7, 0.5, 0.25) },
    uTime: u.uTime, uBox: { value: new THREE.Vector3(3, 3, 3) }, uMiddle: { value: new THREE.Vector3() }, uScale: u.uScale, uFade: u.uFade, uFlame: u.uFlame, uFlameOn: u.uFlameOn,
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: glsl.LENS_VERTEX, fragmentShader: glsl.LENS_FRAGMENT, uniforms: lens, depthTest: false, depthWrite: false })));
  {
    const n = small ? 900 : 1700;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    geometry.setAttribute('aFlake', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, () => Math.random()), 4));
    const flakes = new THREE.Points(geometry, new THREE.ShaderMaterial({ vertexShader: glsl.FLAKE_VERTEX, fragmentShader: glsl.FLAKE_FRAGMENT, uniforms: lens, depthTest: false, ...adding }));
    flakes.frustumCulled = false;
    flakes.renderOrder = 1;
    stage.scene.add(flakes);
  }

  // ---- the walk
  let now = 0;
  let hand = calm;            // the visitor has the lantern
  let site = 0;               // where the eighth bridge stands, 0 for none
  let walk: Walk = STUCK_WALKS[0];
  let legs: Leg[] = [];
  let gone = 0;               // how far along the first leg
  let pace = 1;
  let speed = 0;
  let touched = 0;            // when the visitor last did something
  let alone = false;          // the lantern is walking by itself
  let hint = 0;
  let risen = 0;              // 1 when the graph is wanted
  let told = true;            // whether the end of this walk has been announced
  let rested = 0;             // when the walker last stopped
  const spot = { at: new THREE.Vector3(), aim: 0, land: 3, crossing: -1, t: 0 };
  const links = (): Link[] => [...BRIDGES.map((b) => b.ends), ...(site ? [CROSSINGS[site].ends] : [])];
  /** Bridge number k of the walk, as a place in CROSSINGS */
  const place = (k: number) => (k < SITES ? k : site);
  const flatten = (p: THREE.Vector3): Flat => [p.x, p.z];
  const lay = (points: THREE.Vector3[], crossing: number, forward: boolean, land: number): Leg => ({ points, long: points.slice(1).reduce((l, p, i) => l + p.distanceTo(points[i]), 0), crossing, forward, land });
  /** Add the way to bridge k, and over it */
  const cross = (k: number) => {
    const all = links();
    const land = standing(all, walk);
    const c = CROSSINGS[place(k)];
    const forward = c.ends[0] === land;
    const last = legs[legs.length - 1];
    const from = last ? last.points[last.points.length - 1] : spot.at;
    const door = forward ? c.a : c.b;
    const way = streetsBetween(flatten(from), door).map(([x, z]) => new THREE.Vector3(x, QUAY, z));
    legs.push(lay([from.clone(), ...way], -1, true, land));
    const steps = Array.from({ length: 13 }, (_, i) => { const t = forward ? i / 12 : 1 - i / 12; return new THREE.Vector3(c.a[0] + (c.b[0] - c.a[0]) * t, deck(c, t), c.a[1] + (c.b[1] - c.a[1]) * t); });
    legs.push(lay(steps, place(k), forward, c.ends[forward ? 1 : 0]));
    walk = { start: walk.start, crossed: [...walk.crossed, k] };
    told = false;
  };
  const begin = (land: number, at: Flat = DOORSTEP[land]) => {
    walk = { start: land, crossed: [] };
    legs = [];
    gone = speed = 0;
    told = true;
    rested = now;
    for (const list of [u.uLit.value, u.uPrints.value]) list.forEach((v) => v.set(0, 0));
    spot.at.set(at[0], QUAY, at[1]);
    spot.land = land;
    spot.crossing = -1;
  };
  /** Set off on a whole walk, to be over after so many seconds, or at an easy pace */
  const follow = (w: Walk, seconds: number | null, at?: Flat) => {
    begin(w.start, at);
    w.crossed.forEach(cross);
    if (seconds) pace = legs.reduce((l, g) => l + g.long, 0) / seconds;
  };

  const shift = new THREE.Vector3();
  const lit = (leg: Leg, t: number) => {
    const [lo, hi] = leg.forward ? [0, t] : [1 - t, 1];
    u.uLit.value[leg.crossing].set(lo, hi);
    u.uPrints.value[leg.crossing].set(lo, hi);
  };
  const advance = (dt: number) => {
    if (!legs.length) { speed = 0; return; }
    speed = calm ? Infinity : speed + (pace - speed) * Math.min(1, dt * 4);
    let step = speed * dt;
    while (legs.length) {
      const leg = legs[0];
      // In the graph there is no land to cross, only lights to pass through
      const quick = leg.crossing < 0 && u.uRise.value > 0.6 ? 7 : 1;
      if (gone + step * quick < leg.long) {
        gone += step * quick;
        break;
      }
      step = Math.max(0, step - (leg.long - gone) / quick);
      gone = 0;
      legs.shift();
      spot.at.copy(leg.points[leg.points.length - 1]);
      spot.land = leg.land;
      spot.crossing = -1;
      if (leg.crossing >= 0) lit(leg, 1);
      rested = now;
      if (!legs.length) return;
    }
    const leg = legs[0];
    let left = gone;
    for (let i = 1; i < leg.points.length; i++) {
      const [a, b] = [leg.points[i - 1], leg.points[i]];
      const l = a.distanceTo(b);
      if (left <= l && l > 0) {
        spot.at.lerpVectors(a, b, left / l);
        shift.subVectors(b, a);
        const aim = Math.atan2(shift.x, shift.z);
        const turn = Math.atan2(Math.sin(aim - spot.aim), Math.cos(aim - spot.aim));
        spot.aim += turn * Math.min(1, dt * 10);
        break;
      }
      left -= l;
    }
    spot.crossing = leg.crossing;
    if (leg.crossing >= 0) {
      const t = gone / leg.long;
      lit(leg, t);
      spot.t = leg.forward ? t : 1 - t;
    } else spot.land = leg.land;
  };

  // ---- other people, each keeping to one piece of land
  const strollers = Array.from({ length: glsl.STROLLERS }, (_, i) => ({ land: [0, 1, 2, 3, 0, 1, 2][i], way: [] as Flat[], at: [...DOORSTEP[[0, 1, 2, 3, 0, 1, 2][i]]] as [number, number], aim: 0, pace: 0.075 + 0.012 * i }));
  const errand = (land: number): Flat => {
    const ends = CROSSINGS.flatMap((c) => (c.ends[0] === land ? [c.a] : c.ends[1] === land ? [c.b] : []));
    return ends[Math.floor(Math.random() * ends.length)];
  };
  const stroll = (dt: number) => strollers.forEach((s, i) => {
    if (!s.way.length) s.way = streetsBetween(s.at, errand(s.land)).slice(1);
    const to = s.way[0];
    if (to) {
      const [dx, dz] = [to[0] - s.at[0], to[1] - s.at[1]];
      const l = Math.hypot(dx, dz);
      if (l < 0.02) s.way.shift();
      else {
        s.at[0] += (dx / l) * s.pace * dt;
        s.at[1] += (dz / l) * s.pace * dt;
        const aim = Math.atan2(dx, dz);
        s.aim += Math.atan2(Math.sin(aim - s.aim), Math.cos(aim - s.aim)) * Math.min(1, dt * 4);
      }
    }
    // They keep to the side of the street
    const [sx, sz] = [s.at[0] + Math.cos(s.aim) * 0.045, s.at[1] - Math.sin(s.aim) * 0.045];
    others[i].position.set(sx, QUAY + 0.003 * Math.abs(Math.sin(now * 5 + i)), sz);
    others[i].rotation.y = s.aim;
    others[i].updateMatrixWorld();
    u.uStrollers.value[i].set(...FLAME).applyMatrix4(others[i].matrixWorld);
  });
  strollers.forEach((s) => {
    const way = streetsBetween(s.at, errand(s.land));
    // Nobody else is near the bridge where it all begins
    s.at = s.land === 3 ? [5.7, 0] : [...way[Math.floor(way.length / 2)]] as [number, number];
  });

  // ---- words, numbers and buttons
  const TEXT = 'font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(2 4 10),0 0 12px rgb(2 4 10)';
  const element = (css: string, hidden = true) => {
    const e = document.createElement('div');
    if (hidden) e.setAttribute('aria-hidden', 'true');
    e.style.cssText = css;
    container.append(e);
    return e;
  };
  const parts = [element('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(36rem,100vw) 7rem at 50% calc(100% - 4.6rem),rgb(2 4 10/.7),rgb(2 4 10/.4) 55%,transparent)')];
  const counts = LIGHTS.map(() => element(`position:absolute;left:0;top:0;pointer-events:none;font:italic 2rem/1 Georgia,serif;font-variant-numeric:lining-nums;color:#fff;text-shadow:0 0 4px rgb(2 4 10),0 0 14px rgb(2 4 10),0 0 14px rgb(2 4 10);opacity:0;transition:opacity .7s`));
  const panel = element(`position:absolute;left:0;right:0;bottom:4.2rem;display:flex;flex-direction:column;gap:.5rem;align-items:center;pointer-events:none;${TEXT};transition:opacity 1.2s;opacity:${calm ? 1 : 0}`, false);
  parts.push(...counts, panel);
  const tally = document.createElement('div');
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:.45rem;justify-content:center;font-size:.95rem;max-width:min(100vw,34rem);padding:0 .5rem';
  panel.append(tally, row);
  const button = (act: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'pointer-events:auto;cursor:pointer;white-space:nowrap;border-radius:99px;padding:.34rem .85rem;background:rgb(2 4 10/.62);border:1px solid rgb(255 255 255/.18);font:inherit;color:inherit';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => { take(); act(); });
    row.append(b);
    return b;
  };
  const tell = (line: string) => { say(line); hint = now + 13; };

  /** The visitor takes over from the opening, or from the lantern when it walks by itself */
  const take = () => {
    touched = now;
    if (!hand) {
      hand = true;
      panel.style.opacity = '1';
      risen = 0;
      begin(3);
      pace = BRISK;
    }
    if (alone) {
      pace = BRISK;
      // Let it finish the bridge it is on, and forget the rest of its plan
      alone = false;
      const ahead = legs.filter((l) => l.crossing >= 0).length;
      const on = legs[0]?.crossing >= 0;
      if (ahead > 1 || (ahead && !on)) {
        walk = { start: walk.start, crossed: walk.crossed.slice(0, walk.crossed.length - ahead + (on ? 1 : 0)) };
        legs = on ? legs.slice(0, 1) : [];
        told = true;
      }
    }
  };
  const degrees = () => linkDegrees(4, links());
  const build = (where: number) => {
    if (site) { bridges[site].visible = false; u.uThere.value[site] = 0; }
    site = where;
    if (site) { bridges[site].visible = true; u.uThere.value[site] = 1; bridges[site].position.y = calm ? 0 : -0.4; }
    bridges.forEach((b) => b.updateMatrixWorld());
    const y = site ? bridges[site].position.y : 0;
    if (site) { bridges[site].position.y = 0; bridges[site].updateMatrixWorld(); }
    survey();
    if (site) bridges[site].position.y = y;
    begin(site ? oddLands(links())[0] : 3);
    pace = BRISK;
    tell(site ? words.built(CROSSINGS[site].ends, oddLands(links())) : words.seven);
  };
  const again = button(() => { begin(walk.start); pace = BRISK; tell(words.beginning(walk.start, degrees()[walk.start])); });
  again.textContent = 'Start again';
  const eighth = button(() => {
    if (!site) { build(11); return; }
    const start = oddLands(links())[0];
    follow({ start, crossed: finish(links(), { start, crossed: [] })! }, 13);
    tell(words.showing);
  });
  const back = button(() => build(0));
  back.textContent = 'Back to seven';
  const other = button(() => { risen = risen ? 0 : 1; tell(risen ? words.graph : words.INVITE); });
  const label = () => {
    const show = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
    // While the lantern is under way, count only the bridges behind it
    const ahead = legs.filter((l) => l.crossing >= 0).length;
    show(tally, words.crossedSoFar(walk.crossed.length - ahead, links().length));
    show(eighth, site ? 'Show a way' : 'Build a bridge');
    show(other, risen ? 'See the city' : 'See the graph');
    back.style.display = site ? '' : 'none';
  };

  /** Try to cross bridge k, or say why not */
  const attempt = (k: number) => {
    const all = links();
    const at = standing(all, walk);
    const ends = all[k];
    if (walk.crossed.includes(k)) { tell(words.usedUp(k)); return; }
    if (!ends.includes(at)) {
      if (walk.crossed.length) { tell(words.wrongBank(k, ends, at)); return; }
      // The walk has not begun, so it can begin at the near end of this bridge
      begin(ends[0], CROSSINGS[place(k)].a);
    }
    cross(k);
    const to = standing(links(), walk);
    tell(words.crossing(k, to, degrees()[to]));
  };
  /** The lantern has come to a stop: say how things stand */
  const arrive = () => {
    told = true;
    const all = links();
    if (walk.crossed.length === all.length) {
      if (!alone) tell(words.done(walk.start, standing(all, walk)));
      return;
    }
    if (alone) return;
    const at = standing(all, walk);
    if (!openBridges(all, walk).length) {
      const dark = all.flatMap((_, k) => (walk.crossed.includes(k) ? [] : [k]));
      tell(words.stuckAt(at, degrees()[at], dark, oddLands(all).length > 2));
    } else if (site && !finish(all, walk) && finish(all, { start: walk.start, crossed: walk.crossed.slice(0, -1) })) tell(words.lost);
  };

  // ---- the eye
  const eye = { at: new THREE.Vector3(), far: 1.5, az: 1.1, el: 0.2 };
  const turned = { az: 0, el: 0, toAz: 0, toEl: 0 };
  const aim = new THREE.Vector3();
  let first = true;
  const look = (dt: number) => {
    const tall = size.w < 0.85 * size.h;
    camera.fov = tall ? 33 : FOV;
    const wide = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const opening = !hand && now < CUE.back;
    let view = u.uRise.value > 0.02 && risen ? GRAPH : WIDE;
    // Room for the buttons under the graph
    if (view === WIDE && site === CROSSINGS.length - 1) view = { ...WIDE, at: [-0.95, 0, 0.04], far: 15.4 };
    if (view === GRAPH && hand) view = { ...GRAPH, at: [0.2, 0.55, 0.3], far: 21 };
    if (tall) view = risen && view !== WIDE ? { at: [0.3, 0.4, 0], far: 30, az: 0, el: 1.0 } : { at: [-0.35, 0, 0.1], far: 26.5, az: 0.1, el: 0.92 };
    else view = { ...view, far: view.far * Math.max(1, 1.5 / camera.aspect) };
    const rate = (r: number) => (calm || first ? 1 : 1 - Math.exp(-dt * r));
    if (opening) {
      // Close behind the lantern, with the cathedral ahead
      const t = smooth(now / CUE.back);
      aim.set(spot.at.x - 0.13, QUAY + 0.075, spot.at.z - 0.02);
      eye.at.lerp(aim, rate(5));
      eye.far = (tall ? 1.1 : 0.95) + 0.5 * t;
      eye.az = 1.22 - 0.2 * t;
      eye.el = 0.2 + 0.05 * t;
    } else {
      // Draw back slowly at first
      const r = hand ? 1.6 : Math.min(0.95, 0.12 + 0.28 * Math.max(0, now - CUE.back));
      eye.at.lerp(aim.set(...view.at), rate(r));
      eye.far *= (view.far / eye.far) ** rate(r * 0.9);
      eye.az += (view.az - eye.az) * rate(r * 0.8);
      eye.el += (view.el - eye.el) * rate(r);
    }
    first = false;
    turned.az += (turned.toAz - turned.az) * (calm ? 1 : 1 - Math.exp(-dt * 7));
    turned.el += (turned.toEl - turned.el) * (calm ? 1 : 1 - Math.exp(-dt * 7));
    const az = eye.az + turned.az + (calm || opening ? 0 : 0.05 * Math.sin(now * 0.11));
    const el = Math.min(1.35, Math.max(0.12, eye.el + turned.el));
    camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(eye.far).add(eye.at);
    camera.near = 0.08;
    camera.far = 90;
    camera.lookAt(eye.at);
    // The middle of the picture sits a little low, clear of the words
    camera.setViewOffset(size.w, size.h, 0, -size.h * 0.055, size.w, size.h);
    camera.updateMatrixWorld();
    u.uEye.value.copy(camera.position);
    u.uScale.value = picture.height / (2 * wide);
    u.uFine.value = Math.max(1, stage.rows / size.h) ** 0.7;
    const near = smooth((6 - eye.far) / 4.5);
    u.uNear.value = near;
    u.uHaze.value = Math.max(13, eye.far - 0.5);
    // A fast lens near by, and a gentle one far away, wide enough to make it look like a model
    lens.uFocus.value = opening ? camera.position.distanceTo(u.uFlame.value) : eye.far;
    lens.uMost.value = (stage.rows / 900) * (4 + 13 * near);
    lens.uOpen.value = (1.1 * near + (1 - near) * eye.far * 2.1) * (1 - 0.75 * u.uRise.value);
    lens.uBox.value.setScalar(Math.max(1.6, eye.far * 0.62));
    lens.uMiddle.value.copy(eye.at).addScaledVector(camera.position.clone().sub(eye.at).normalize(), eye.far * 0.32);
    // Where RoomFrame puts the title and its line, in pixels
    const top = Math.max(68, 0.075 * size.h);
    const [high, broad] = [size.w < 640 ? 150 : 128, Math.min(size.w, 760)];
    lens.uWords.value.set(0, 1 - (2 * (top + high / 2)) / size.h, (broad / size.w) * 1.05, (high / size.h) * 1.12);
  };

  const project = (p: readonly number[] | THREE.Vector3) => {
    const v = (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2])).project(camera);
    return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h };
  };
  /** The bridge under the finger, as a number in the walk, or −1 */
  const bridgeAt = (x: number, y: number, most: number) => {
    let [best, least] = [-1, most];
    links().forEach((_, k) => {
      const c = CROSSINGS[place(k)];
      for (let i = 1; i < 20; i++) {
        const t = i / 20;
        if (risen && (t < 0.12 || t > 0.88)) continue;
        const p = project(risen ? thread(c, t) : [c.a[0] + (c.b[0] - c.a[0]) * t, deck(c, t) + 0.04, c.a[1] + (c.b[1] - c.a[1]) * t]);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < least) [best, least] = [k, d];
      }
    });
    return best;
  };
  const ray = new THREE.Vector3();
  /** The ground under the finger, or the house in front of it */
  const groundAt = (x: number, y: number) => {
    ray.set((2 * x) / size.w - 1, 1 - (2 * y) / size.h, 0.5).unproject(camera).sub(camera.position);
    let at: Flat = [0, 0];
    for (const h of [0.42, 0.34, 0.26, 0.18, QUAY]) {
      const t = (h - camera.position.y) / ray.y;
      at = [camera.position.x + ray.x * t, camera.position.z + ray.z * t];
      if (shore(at).inland > (h > QUAY ? 0.14 : 0)) return { at, land: shore(at).land };
    }
    return { at, land: -1 };
  };

  // ---- the opening
  const SHOW: [number, () => void][] = [
    [CUE.set, () => { follow(STUCK_WALKS[0], null, CROSSINGS[6].b); pace = 0.215; }],
    [CUE.back - 0.5, () => { pace = legs.reduce((l, g) => l + g.long, -gone) / (CUE.stuck - CUE.back + 0.2); }],
    [CUE.again, () => { follow(STUCK_WALKS[1], CUE.rise - CUE.again - 1.6); }],
    [CUE.rise, () => { risen = 1; begin(3); }],
    [CUE.walk, () => { follow(STUCK_WALKS[0], CUE.city - CUE.walk - 2.4); }],
    [CUE.city, () => { take(); }],
  ];
  let cue = 0;
  begin(3, CROSSINGS[6].b);
  spot.aim = -Math.PI / 2;
  if (calm) follow(STUCK_WALKS[0], null);

  const ORDER = [2, 0, 1, 3]; // the lights are counted in this order
  const numbers = () => {
    const all = links();
    const counting = !hand && now >= CUE.count && now < CUE.city - 0.6;
    const walking = !hand && now >= CUE.walk;
    // During the walk, show how many bridges each place has left
    const used = legs.filter((l) => l.crossing >= 0).length;
    const behind = walking ? walk.crossed.slice(0, walk.crossed.length - used) : [];
    const deg = linkDegrees(4, all);
    behind.forEach((k) => all[k].forEach((v) => deg[v]--));
    const narrow = size.w < 640;
    counts.forEach((e, land) => {
      const turn = now - CUE.count - 0.6 - 1.25 * ORDER.indexOf(land);
      const on = hand ? risen && u.uRise.value > 0.8 : counting && turn > 0;
      e.style.opacity = on ? '1' : '0';
      const text = String(deg[land]);
      if (e.textContent !== text) e.textContent = text;
      const passing = spot.land === land && spot.crossing < 0 && legs.length && u.uRise.value > 0.9 ? 0.8 : 0;
      const pulse = Math.max(passing, !hand && turn > 0 && turn < 1.2 ? Math.sin((turn / 1.2) * Math.PI) : 0);
      const list = u.uPulse.value;
      list[land] += (pulse - list[land]) * 0.15;
      const p = project([LIGHTS[land][0], LIGHTS[land][1] + 0.2, LIGHTS[land][2]]);
      e.style.transform = `translate(${Math.min(p.x, size.w - 52)}px,${p.y}px) translate(${narrow && land === 3 ? '-30%' : land === 2 ? '-190%' : land === 1 ? '-50%' : '90%'},${land === 1 ? '70%' : narrow && land === 3 ? '-125%' : land ? '-20%' : '-45%'})`;
    });
  };

  stage.run((dt, clock) => {
    now = clock;
    while (!hand && cue < SHOW.length && now >= SHOW[cue][0]) SHOW[cue++][1]();
    if (hand && !panel.style.opacity.startsWith('1')) panel.style.opacity = '1';
    // Left alone, the lantern goes for a walk of its own
    if (hand && !calm && !legs.length && now - Math.max(touched, rested) > (alone ? PAUSE + (u.uFeast.value > 0.5 ? 9 : 0) : REST)) {
      alone = true;
      const all = links();
      const start = site ? oddLands(all)[Math.floor(Math.random() * 2)] : Math.floor(Math.random() * 4);
      const next = site ? { start, crossed: finish(all, { start, crossed: [] })! } : wander(all, start, Math.random);
      follow(next, null);
      pace = EASY;
    }
    if (hint && now > hint) { say(words.INVITE); hint = 0; }
    advance(dt);
    if (hand && !legs.length && !told) arrive();
    label();

    const ease = (rate: number) => (calm ? 1 : Math.min(1, dt * rate));
    // The city sinks into the dark while the lights rise out of it, and the other way round
    const goal = risen - u.uRise.value;
    u.uRise.value += calm ? goal : Math.sign(goal) * Math.min(Math.abs(goal), dt / (hand ? 3.2 : risen ? 6.5 : 4));
    u.uFade.value = 1 - smooth((u.uRise.value - 0.04) / 0.62);
    const all = walk.crossed.length === links().length && !legs.length;
    u.uFeast.value += ((all ? 1 : 0) - u.uFeast.value) * ease(1.5);
    u.uSpread.value = all ? (calm ? 20 : u.uSpread.value + dt * 1.5) : u.uFeast.value < 0.02 ? 0 : u.uSpread.value;
    if (site) {
      const b = bridges[site];
      b.position.y += (0 - b.position.y) * ease(2.6);
      b.updateMatrixWorld();
    }
    threads.visible = u.uRise.value > 0.001;

    // The walker
    const k = smooth((u.uRise.value - 0.25) / 0.6);
    const bob = legs.length && !calm ? Math.min(1, speed * 5) : 0;
    const gait = legs.length ? gone * Math.PI / 0.021 : 0;
    person.position.copy(spot.at);
    person.position.y += 0.0022 * bob * Math.abs(Math.sin(gait));
    person.rotation.set(0.05 * bob, spot.aim, 0.03 * bob * Math.sin(gait));
    person.updateMatrixWorld();
    person.visible = u.uFade.value > 0.1;
    u.uFlame.value.set(FLAME[0], FLAME[1], FLAME[2] + 0.0016 * Math.sin(gait) * bob).applyMatrix4(person.matrixWorld);
    if (k > 0) u.uFlame.value.lerp(aim.set(...(spot.crossing >= 0 ? thread(CROSSINGS[spot.crossing], spot.t) : LIGHTS[spot.land])), k);
    const resting = !hand && now > CUE.rise && now < CUE.walk ? 0 : 1;
    u.uFlameOn.value += (resting - u.uFlameOn.value) * ease(2);
    u.uWalker.value.set(spot.at.x, spot.at.z, spot.at.y, 0);
    if (!calm || first) stroll(calm ? 0 : dt);

    look(dt);
    numbers();
    u.uTime.value = calm ? 40 : now;
    lens.uShow.value = calm ? 1 : smooth(now / 2.2);

    // The city in the river, then the city
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 60);
    u.uMirror.value = 1;
    water!.visible = false;
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(world, camera);
    u.uMirror.value = 0;
    water!.visible = true;
    renderer.setRenderTarget(picture);
    renderer.clear();
    renderer.render(world, camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 1);
    renderer.autoClear = true;
  }, () => {
    const [w, h] = [Math.max(4, Math.round(stage.rows * (size.w / size.h))), Math.max(4, Math.round(stage.rows))];
    picture.setSize(w, h);
    mirror.setSize(Math.ceil(w * 0.6), Math.ceil(h * 0.6));
    u.uPixels.value.set(w, h);
  });

  return {
    drag(dx, dy) {
      turned.toAz -= dx * 0.005;
      turned.toEl = Math.min(0.5, Math.max(-0.42, turned.toEl + dy * 0.004));
      touched = Math.max(touched, now);
    },
    hover(at) {
      u.uHover.value = at && hand ? place(bridgeAt(at.x, at.y, 22)) : -1;
    },
    tap(x, y) {
      const early = !hand;
      take();
      if (early) { hint = 0; return; }
      // The Enter key arrives as a tap at just this place, and means the next bridge
      if (x === container.clientWidth * 0.62 && y === container.clientHeight * 0.6) {
        const next = finish(links(), walk)?.[0] ?? openBridges(links(), walk)[0];
        if (next === undefined) { begin(walk.start); tell(words.beginning(walk.start, degrees()[walk.start])); } else attempt(next);
        return;
      }
      const k = bridgeAt(x, y, small ? 26 : 24);
      if (k >= 0) { attempt(k); return; }
      const all = links();
      const at = standing(all, walk);
      const { at: ground, land: under } = groundAt(x, y);
      let land = under;
      if (risen) {
        land = LIGHTS.findIndex((l) => { const p = project(l); return Math.hypot(p.x - x, p.y - y) < 60; });
        if (land < 0) { tell(words.graph); return; }
      }
      if (land < 0) {
        // On the water: build where there is room, nearest to the finger
        const away = (n: number) => {
          const { a, b } = CROSSINGS[n];
          const t = Math.min(1, Math.max(0, ((ground[0] - a[0]) * (b[0] - a[0]) + (ground[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
          return Math.hypot(ground[0] - a[0] - t * (b[0] - a[0]), ground[1] - a[1] - t * (b[1] - a[1]));
        };
        build(CROSSINGS.map((_, n) => n).slice(SITES).reduce((best, n) => (away(n) < away(best) ? n : best)));
        return;
      }
      const open = openBridges(all, walk);
      if (!walk.crossed.length || !open.length) { begin(land); tell(words.beginning(land, degrees()[land])); return; }
      const way = open.find((n) => all[n].includes(land) && land !== at);
      if (way === undefined) { if (land !== at) tell(words.noWay(at, land)); return; }
      attempt(way);
    },
    dispose() {
      parts.forEach((e) => e.remove());
      for (const t of [heights, moonMap, warm, picture, mirror]) t.dispose();
      plan.dispose();
      measure.height.dispose();
      measure.depth.dispose();
      disposeObject3D(world);
      stage.dispose();
    },
  };
}
