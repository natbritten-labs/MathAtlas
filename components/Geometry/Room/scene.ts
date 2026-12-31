import * as THREE from 'three';
import { SCREEN_VERTEX, createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { ECLIPTIC_POLE, EDGE, OBLIQUITY, RAD, STARS, direction, height } from '@/lib/geometry/astrolabe';
import { LACE_HALF, THRONE, hoursTexture, laceTexture, throneTexture } from './brass';
import { readField } from './field';
import { createPanel } from './panel';
import {
  BRASS_FRAGMENT, BRASS_VERTEX, MILKY_FRAGMENT, RING_FRAGMENT, RING_VERTEX, SKY_FRAGMENT, SKY_VERTEX, STAR_FRAGMENT, STAR_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX,
} from './shaders';
import { FACTS, GLOBE, INVITE, LATITUDE, TIMES, midnight, tellStar } from './words';

const HOME = 40;          // degrees north
const REST = 43.5;        // right ascension due south when the opening ends
const LIMB = 1.8;         // outer edge of the rim, where the equator has radius 1
const PATIENCE = 14;      // left alone this long, the room picks a star by itself
const EYE = 0.9;          // distance of the eye from the middle of the globe at the end

const SIRIUS = STARS.findIndex((s) => s.name === 'Sirius');
const onBrass = (index: number) => STARS[index].dec > -OBLIQUITY;
/** Move from 0 to 1 between two times */
const span = (t: number, from: number, to: number) => smooth((t - from) / (to - from));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How the sky turns in the opening: slowly, then back by hand, then on until Sirius has risen */
function turnAt(t: number): number {
  if (t < TIMES.turn - 1) return 48 + 0.22 * t;
  const from = 48 + 0.22 * (TIMES.turn - 1);
  if (t < TIMES.turn + 2.2) return mix(from, 19.5, span(t, TIMES.turn - 1, TIMES.turn + 2.2));
  return mix(19.5, REST, span(t, TIMES.turn + 2.4, TIMES.over));
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = container.clientWidth < 900;
  const phone = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.20, radius: 0.5, threshold: 0.62 }, sharpness: { max: phone ? 2 : 1.6, min: 0.8 }, glow: 0.1,
  });
  if (!stage) return null;
  const { camera, scene, size, renderer } = stage;
  camera.near = 0.01;

  // ---- pictures that are painted once
  const milky = new THREE.WebGLRenderTarget(phone ? 2048 : 4096, phone ? 512 : 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
  milky.texture.wrapS = THREE.RepeatWrapping;
  milky.texture.anisotropy = 4;
  {
    const paint = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: MILKY_FRAGMENT, uniforms: { uAspect: { value: 1 } }, depthTest: false });
    const mesh = screenFiller(paint);
    const alone = new THREE.Scene();
    alone.add(mesh);
    renderer.setRenderTarget(milky);
    renderer.render(alone, camera);
    renderer.setRenderTarget(null);
    mesh.geometry.dispose();
    paint.dispose();
  }
  const [lace, throne, hours] = [laceTexture(phone ? 1024 : 1536), throneTexture(phone ? 640 : 896), hoursTexture(phone ? 2048 : 4096)];

  // ---- the parts
  const shared = {
    uTurn: { value: new THREE.Vector2(1, 0) }, uLat: { value: new THREE.Vector2(1, 0) }, uPlane: { value: 1 }, uTime: { value: 0 }, uLand: { value: 1 },
    uView: { value: new THREE.Vector2(1, 1) }, uCut: { value: 0 }, uHeld: { value: -1 }, uRows: { value: 1 }, uSharp: { value: 1 }, uSparkle: { value: calm ? 0 : 1 },
  };
  type Uniforms = Record<string, { value: unknown }>;
  const add = (kind: 'mesh' | 'points', geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own: Uniforms, order: number, options: THREE.ShaderMaterialParameters = {}) => {
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { ...shared, ...own }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...options,
    });
    const object = kind === 'mesh' ? new THREE.Mesh(geometry, material) : new THREE.Points(geometry, material);
    object.frustumCulled = false;
    object.renderOrder = order;
    scene.add(object);
    return object;
  };

  const sky = { uUnproject: { value: new THREE.Matrix4() }, uMilky: { value: milky.texture }, uGrid: { value: 0 }, uLight: { value: 1 }, uPixel: { value: 0.001 }, uGlitter: { value: new THREE.Vector3(0, 1, 0) }, uShine: { value: 0 } };
  const filler = new THREE.BufferGeometry();
  filler.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  add('mesh', filler, SKY_VERTEX, SKY_FRAGMENT, sky, 0, { blending: THREE.NoBlending, transparent: false });

  // Stars: the named ones, the next brightest from the catalogue, and faint ones that are made up, thicker along the Milky Way
  let seed = 7;
  const luck = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const [at, looks]: number[][] = [[], []];
  const put = (v: { x: number; y: number; z: number }, mag: number, bv: number) => { at.push(v.x, v.y, v.z); looks.push(mag, bv, luck()); };
  STARS.forEach((s) => put(direction(s.ra, s.dec), s.mag, s.bv));
  readField().forEach((s) => put(s.at, s.mag, s.bv));
  const real = at.length / 3;
  const galaxy = direction(192.86, 27.13);
  for (let left = phone ? 5000 : 14000; left > 0;) {
    const z = 2 * luck() - 1;
    const a = 2 * Math.PI * luck();
    const f = Math.sqrt(1 - z * z);
    const v = { x: f * Math.cos(a), y: f * Math.sin(a), z };
    const off = Math.asin(v.x * galaxy.x + v.y * galaxy.y + v.z * galaxy.z) / RAD;
    if (luck() > 0.12 + 0.88 * Math.exp(-((off / 10) ** 2))) continue;
    put(v, 5.2 + 1.5 * Math.sqrt(luck()), 1.5 * luck() - 0.2);
    left--;
  }
  const heaven = new THREE.BufferGeometry();
  heaven.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  heaven.setAttribute('aStar', new THREE.Float32BufferAttribute(looks, 3));
  const stars = { uFall: { value: 0 }, uSeen: { value: 1 }, uSize: { value: 1 } };
  add('points', heaven, STAR_VERTEX, STAR_FRAGMENT, stars, 2);
  // The same real stars again, on their way down to the plane
  const copy = new THREE.BufferGeometry();
  copy.setAttribute('position', heaven.getAttribute('position'));
  copy.setAttribute('aStar', heaven.getAttribute('aStar'));
  copy.setDrawRange(0, real);
  const falling = { uFall: { value: 0 }, uSeen: { value: 0 }, uSize: { value: 0.8 } };
  const pour = add('points', copy, STAR_VERTEX, STAR_FRAGMENT, falling, 8);
  // And the named ones, which stay on the brass
  const kept = new THREE.BufferGeometry();
  kept.setAttribute('position', heaven.getAttribute('position'));
  kept.setAttribute('aStar', heaven.getAttribute('aStar'));
  kept.setDrawRange(0, STARS.length);
  const landed = { uFall: { value: 2 }, uSeen: { value: 0 }, uSize: { value: 0.62 } };
  const tips = add('points', kept, STAR_VERTEX, STAR_FRAGMENT, landed, 8);

  // Threads: a quad for each star, from it to the plane and on to the pole
  const quad = [0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0];
  const strands = (points: number[], look: number[]) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(quad, 3));
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(points), 3));
    g.setAttribute('aStar', new THREE.InstancedBufferAttribute(new Float32Array(look), 4));
    g.instanceCount = points.length / 3;
    return g;
  };
  const pick = (from: number, to: number, step: number) => {
    const [p, l]: number[][] = [[], []];
    for (let i = from; i < to; i += step) { p.push(...at.slice(3 * i, 3 * i + 3)); l.push(...looks.slice(3 * i, 3 * i + 3), i); }
    return strands(p, l);
  };
  const thread = (geometry: THREE.InstancedBufferGeometry, ring: boolean) => {
    const own = { uRing: { value: new THREE.Vector4(0, 0, 1, 0) }, uOnRing: { value: ring ? 1 : 0 }, uGrow: { value: 0 }, uSeen: { value: 0 }, uWide: { value: 0.35 }, uFlow: { value: calm ? 0 : 1 } };
    const parts = [1, 0].map((below) => add('mesh', geometry, THREAD_VERTEX, THREAD_FRAGMENT, { ...own, uBelow: { value: below } }, below ? 4 : 7));
    return { own, parts };
  };
  const named = thread(pick(0, STARS.length, 1), false);
  const many = thread(pick(STARS.length, real, phone ? 7 : 4), false);
  const cone = thread(strands(Array.from({ length: 144 }, (_, i) => [(i / 144) * 2 * Math.PI, 0, 0]).flat(), Array.from({ length: 144 }, () => [2.2, 0.6, 0, -9]).flat()), true);

  // Circles of the sky
  const loop: number[] = [];
  for (let i = 0; i < 360; i++) {
    const [a, b] = [(i / 180) * Math.PI, ((i + 1) / 180) * Math.PI];
    loop.push(a, -1, 0, b, -1, 0, b, 1, 0, a, -1, 0, b, 1, 0, a, 1, 0);
  }
  const hoop = new THREE.BufferGeometry();
  hoop.setAttribute('position', new THREE.Float32BufferAttribute(loop, 3));
  const circle = (level: number, colour: [number, number, number], wide: number) => {
    const own = { uRing: { value: new THREE.Vector4(0, 0, 1, level) }, uDown: { value: 0 }, uDraw: { value: 0 }, uWide: { value: wide }, uColour: { value: new THREE.Vector3(...colour) }, tone: new THREE.Vector3(...colour) };
    const { tone, ...uniforms } = own;
    const mesh = add('mesh', hoop, RING_VERTEX, RING_FRAGMENT, uniforms, 6);
    return { ...uniforms, tone, mesh };
  };
  const tropic = Math.sin(OBLIQUITY * RAD);
  const circles = {
    equator: circle(0, [0.62, 0.74, 1.05], 0.75), cancer: circle(tropic, [0.30, 0.38, 0.62], 0.45), capricorn: circle(-tropic, [0.30, 0.38, 0.62], 0.45),
    path: circle(0, [1.35, 0.78, 0.25], 0.95), horizon: circle(0, [0.35, 0.95, 0.88], 0.95),
  };

  const brass = {
    uLace: { value: lace }, uThrone: { value: throne }, uHours: { value: hours }, uLaceHalf: { value: LACE_HALF }, uThroneBox: { value: new THREE.Vector3(THRONE.half, THRONE.foot, THRONE.high) },
    uMetal: { value: 0 }, uPlate: { value: 0 }, uSwing: { value: 0 }, uHorizon: { value: 0 }, uHeight: { value: new THREE.Vector4() },
  };
  const slab = new THREE.PlaneGeometry(4, 5.2).translate(0, 0.6, 0);
  const metal = add('mesh', slab, BRASS_VERTEX, BRASS_FRAGMENT, brass, 5, { blending: THREE.NormalBlending });

  // ---- the state of things
  let clock = 0;
  let free = calm;
  let turn = calm ? REST : turnAt(0);
  let latitude = HOME;          // as chosen
  let shownLatitude = HOME;     // as drawn, which follows
  let held = calm ? SIRIUS : -1;
  let globe = false;
  let outside = 0;              // how far the eye has gone out to see the globe
  let touched = 0;
  let picked = 0;
  let fact = 0;
  let hold = 0;                 // how strongly the chosen star is shown
  let last: { x: number; y: number } | null = null;
  let keys = false;
  let told = false;             // whether the last words gave the height of a star, which a turn makes untrue

  const panel = createPanel(container, small, HOME, (value) => { takeOver(); setLatitude(value); }, () => {
    takeOver();
    globe = !globe;
    panel.globe(globe);
    say(globe ? GLOBE : INVITE);
  });
  const setLatitude = (value: number) => {
    latitude = Math.min(60, Math.max(25, value));
    panel.latitude(latitude);
    told = false;
    say(LATITUDE);
  };
  const takeOver = () => {
    touched = clock;
    if (free) return;
    free = true;
    held = -1;
    panel.show();
  };
  const heightOf = (i: number) => height(direction(STARS[i].ra, STARS[i].dec), shownLatitude, turn);
  const risen = () => STARS.map((_, i) => i).filter((i) => onBrass(i) && STARS[i].mag < 2.3 && heightOf(i) > 3);
  if (calm) panel.show();

  // ---- where the eye is
  /** Distance from the middle of the globe, height over the plane of the equator, turn round the axis, half the view up and down, and how far down the screen the middle lies */
  interface View { away: number; rise: number; side: number; lens: number; shift: number }
  const layout = { plane: 0.44, heading: 26, final: { away: EYE, rise: 90, side: 0, lens: 0.9, shift: 0.615 } as View, globe: { away: 3.4, rise: 17, side: 0, lens: 0.46, shift: 0.6 } as View, open: { away: 0, rise: 90 - HOME, side: 0, lens: 0.9, shift: 0.8 } as View };
  const between = (a: View, b: View, t: number): View => ({
    away: mix(a.away, b.away, t), rise: mix(a.rise, b.rise, t), side: mix(a.side, b.side, t), lens: mix(a.lens, b.lens, t), shift: mix(a.shift, b.shift, t),
  });
  let view = layout.final;
  const [place, up, zenith] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const look = (v: View, heading: number) => {
    const [e, s] = [v.rise * RAD, v.side * RAD];
    place.set(Math.cos(e) * Math.sin(s), -Math.cos(e) * Math.cos(s), Math.sin(e));
    up.set(-Math.sin(e) * Math.sin(s), Math.sin(e) * Math.cos(s), Math.cos(e));
    if (heading) {
      zenith.set(0, Math.cos(shownLatitude * RAD), Math.sin(shownLatitude * RAD));
      place.applyAxisAngle(zenith, heading * RAD);
      up.applyAxisAngle(zenith, heading * RAD);
    }
    camera.fov = (2 * Math.atan(v.lens)) / RAD;
    camera.up.copy(up);
    camera.position.copy(place).multiplyScalar(v.away);
    camera.lookAt(place.multiplyScalar(v.away - 1));
    camera.setViewOffset(size.w, size.h, 0, (0.5 - v.shift) * size.h, size.w, size.h);
    camera.updateMatrixWorld();
    sky.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  };
  /** From the frame of the stars to the globe that keeps still */
  const world = (i: number, out: THREE.Vector3) => {
    const [x, y, z] = at.slice(3 * i, 3 * i + 3);
    const { x: c, y: s } = shared.uTurn.value;
    return out.set(s * x - c * y, c * x + s * y, z);
  };
  const footOf = (w: THREE.Vector3, d: number) => w.set((w.x / (1 + w.z)) * d, (w.y / (1 + w.z)) * d, d - 1);
  const spot = new THREE.Vector3();
  /** Where a point falls on the screen, or null behind the eye */
  const onScreen = (p: THREE.Vector3): { x: number; y: number } | null => {
    if (spot.copy(p).applyMatrix4(camera.matrixWorldInverse).z > -0.02) return null;
    spot.applyMatrix4(camera.projectionMatrix);
    return { x: (spot.x * 0.5 + 0.5) * size.w, y: (0.5 - spot.y * 0.5) * size.h };
  };
  const point = new THREE.Vector3();
  const tag = (name: string, p: { x: number; y: number } | null, seen: number, gold = false) => panel.tag(name, p?.x ?? 0, p?.y ?? 0, p ? seen : 0, gold);

  const ease = (dt: number, speed: number) => (calm ? 1 : 1 - Math.exp(-dt * speed));
  const FIRST = ['Sirius', 'Rigel', 'Betelgeuse', 'Aldebaran', 'Procyon'].map((n) => STARS.findIndex((s) => s.name === n));

  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    const t = free ? 1e3 : clock;
    if (!free && clock > TIMES.over) { free = true; touched = clock; picked = clock; panel.show(); }

    // ---- the sky's turn
    if (!free) {
      turn = turnAt(clock);
      held = clock > TIMES.turn + 0.8 ? SIRIUS : -1;
    } else if (!calm) {
      if (last === null) turn += dt * (clock - touched > 3 ? 0.28 : 0);
      if (clock - touched > PATIENCE && clock - picked > PATIENCE - 3) {
        picked = clock;
        // What was said was about another star
        if (touched > 0) say(INVITE);
        const list = risen();
        if (list.length) held = list[(list.indexOf(held) + 1 + Math.floor(luck() * (list.length - 1))) % list.length];
      }
    }
    shownLatitude += (latitude - shownLatitude) * ease(dt, 5);
    shared.uTurn.value.set(Math.cos(turn * RAD), Math.sin(turn * RAD));
    shared.uLat.value.set(Math.cos(shownLatitude * RAD), Math.sin(shownLatitude * RAD));
    outside += ((globe ? 1 : 0) - outside) * ease(dt, 1.7);

    // ---- the eye
    const dive = span(t, TIMES.brass + 1.3, TIMES.turn - 0.6);
    if (free) view = between(layout.final, { ...layout.globe, rise: 32, side: -14 }, outside);
    else {
      const out = span(clock, TIMES.globe - 0.6, TIMES.globe + 4.6);
      const drift = { ...layout.globe, side: -20 + 34 * span(clock, TIMES.globe, TIMES.brass + 3), rise: 15 + 13 * span(clock, TIMES.lines + 2, TIMES.circles + 3) };
      view = between(between(layout.open, drift, out), layout.final, dive);
    }
    const sway = calm ? 0 : free ? 1 - outside : dive;
    const heading = free ? 0 : layout.heading * (1 - span(clock, TIMES.globe - 1.5, TIMES.globe + 3.5));
    look({ ...view, side: view.side + sway * 0.55 * Math.sin(clock * 0.23), rise: view.rise + sway * 0.45 * Math.sin(clock * 0.17) }, heading);

    // ---- what is there
    const plane = mix(1, layout.plane, span(t, TIMES.brass, TIMES.turn - 1.6));
    shared.uPlane.value = plane;
    shared.uTime.value = calm ? 12 : clock;
    const land = free ? 1 - smooth(outside * 2.2) : Math.max(1 - span(clock, TIMES.globe - 0.4, TIMES.globe + 1.8), span(clock, TIMES.turn - 3.6, TIMES.turn - 0.4));
    shared.uLand.value = land;
    sky.uGrid.value = (1 - land) * (free ? 0.8 : span(clock, TIMES.globe + 1, TIMES.globe + 3.5));
    sky.uLight.value = calm ? 1 : smooth(clock / 2.2);
    sky.uPixel.value = (2 * view.lens) / stage.rows;
    stars.uSeen.value = (calm ? 1 : smooth(clock / 1.6)) * mix(0.72, 1, land);
    stars.uSize.value = mix(phone ? 0.62 : 0.72, phone ? 0.8 : 1, land);
    shared.uCut.value = span(t, TIMES.brass + 0.5, TIMES.brass + 2.5);

    const brassed = span(t, TIMES.brass + 2.5, TIMES.turn - 1);
    falling.uFall.value = clamp01((t - TIMES.lines - 2.6) / 5);
    falling.uSeen.value = free ? 0 : 0.9 * (1 - brassed);
    pour.visible = falling.uFall.value > 0 && falling.uSeen.value > 0.004;
    landed.uSeen.value = brassed * (0.75);
    tips.visible = brassed > 0.004;

    const lines = free ? 1 : span(clock, TIMES.lines + 0.4, TIMES.lines + 1);
    const grow = free ? 1 : clamp01((clock - TIMES.lines - 0.5) / 3.6);
    const quiet = free ? 0 : span(clock, TIMES.circles - 1, TIMES.circles + 0.5) - span(clock, TIMES.brass - 0.5, TIMES.brass + 1);
    named.own.uGrow.value = many.own.uGrow.value = grow;
    named.own.uSeen.value = lines * mix(0.40, 0.10, quiet) * mix(1, 1.45, free ? 1 - outside : dive);
    many.own.uSeen.value = lines * mix(0.16, 0.03, quiet) * (free ? 0 : 1 - span(clock, TIMES.brass + 2, TIMES.turn - 1.5));
    many.parts.forEach((m) => { m.visible = many.own.uSeen.value > 0.002; });
    named.own.uWide.value = many.own.uWide.value = 0.30 * stage.rows / size.h;

    // ---- circles
    const gone = free ? 0 : 1 - span(clock, TIMES.brass + 1.5, TIMES.brass + 4);
    const drawn = (from: number) => (free ? 1 : span(clock, TIMES.globe + from, TIMES.globe + from + 2.2));
    const pathDown = span(clock, TIMES.circles + 0.7, TIMES.circles + 2.9), landDown = span(clock, TIMES.circles + 3.4, TIMES.circles + 5.6);
    const s = Math.sin(turn * RAD), c = Math.cos(turn * RAD), n = ECLIPTIC_POLE;
    circles.path.uRing.value.set(s * n.x - c * n.y, c * n.x + s * n.y, n.z, 0);
    circles.horizon.uRing.value.set(0, shared.uLat.value.x, shared.uLat.value.y, 0);
    ([['horizon', 0.8, landDown], ['equator', 2.2, 0], ['cancer', 3.4, pathDown], ['capricorn', 3.4, pathDown], ['path', 4.0, pathDown]] as const).forEach(([key, from, down]) => {
      const ring = circles[key];
      ring.uDraw.value = drawn(from);
      ring.uDown.value = free ? 0 : down;
      const seen = free ? outside : gone;
      ring.uColour.value.copy(ring.tone).multiplyScalar(seen);
      ring.mesh.visible = seen > 0.004 && ring.uDraw.value > 0;
    });
    // While a circle comes down, the threads that carry it show the slanting cone
    const [onPath, onLand] = [bump(clock, TIMES.circles + 0.1, TIMES.circles + 3.3), bump(clock, TIMES.circles + 2.9, TIMES.circles + 6.4)];
    cone.own.uSeen.value = free ? 0 : 0.36 * Math.max(onPath, onLand);
    cone.own.uGrow.value = 2;
    cone.own.uWide.value = named.own.uWide.value;
    cone.own.uRing.value.copy(onPath > onLand ? circles.path.uRing.value : circles.horizon.uRing.value);
    cone.parts.forEach((m) => { m.visible = cone.own.uSeen.value > 0.002; });

    // ---- brass
    brass.uMetal.value = free ? 2 : clamp01((clock - TIMES.brass - 0.2) / 2.2) + span(clock, TIMES.brass + 2.2, TIMES.brass + 4);
    brass.uPlate.value = span(t, TIMES.brass + 3.2, TIMES.turn - 0.6);
    brass.uSwing.value = calm ? 0.2 : Math.sin(clock * 0.31) + 0.35 * Math.sin(clock * 0.53 + 1);
    metal.visible = brass.uMetal.value > 0;
    brass.uHorizon.value = free ? 0 : span(clock, TIMES.turn + 1.5, TIMES.turn + 3) * (1 - span(clock, TIMES.over - 2, TIMES.over));

    // ---- the chosen star
    const high = held >= 0 ? heightOf(held) : -90;
    hold += ((held >= 0 ? 1 : 0) - hold) * ease(dt, 6);
    shared.uHeld.value = held;
    brass.uHeight.value.set(Math.sin(high * RAD), hold * (held >= 0 && onBrass(held) ? 1 : 0), 0, 0);
    const reading = free ? 1 : span(clock, TIMES.turn + 1, TIMES.turn + 2);
    panel.read(held >= 0 && reading > 0 ? `${STARS[held].name}, ${Math.abs(high) < 0.5 ? 'on the horizon' : `${Math.abs(Math.round(high))}° ${high > 0 ? 'above' : 'below'} the horizon`}` : null, free ? midnight(turn) : null);
    // The sea glitters under Sirius when it is low
    world(SIRIUS, point);
    const { x: cl, y: sl } = shared.uLat.value;
    sky.uGlitter.value.set(point.x, sl * point.y - cl * point.z, cl * point.y + sl * point.z);
    sky.uShine.value = 0.5 * smooth(sky.uGlitter.value.z * 14) * (1 - smooth(sky.uGlitter.value.z * 1.6));

    // ---- names
    const early = free ? 0 : span(clock, 2.2, 3.6) * (1 - span(clock, TIMES.globe - 1, TIMES.globe));
    STARS.forEach((star, i) => {
      const mine = i === held;
      if (!mine && !(early > 0 && FIRST.includes(i))) { tag(star.name, null, 0); tag(`${star.name}#brass`, null, 0); return; }
      world(i, point);
      tag(star.name, onScreen(point), mine ? (high > -0.3 || outside > 0.5 ? hold : 0) : early);
      if (mine && onBrass(i) && brassed > 0.9) tag(`${star.name}#brass`, onScreen(footOf(point, plane)), hold, true);
    });
    const told = free ? outside : Math.max(span(clock, TIMES.globe + 3, TIMES.globe + 4.5) * (1 - span(clock, TIMES.circles - 1, TIMES.circles)), 0);
    const ringName = (name: string, ring: typeof circles.path, a: number, seen: number) => {
      const { x, y, z } = ring.uRing.value;
      const axis = new THREE.Vector3(x, y, z);
      const u = new THREE.Vector3().crossVectors(axis, Math.abs(x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
      tag(name, onScreen(u.applyAxisAngle(axis, a)), seen);
    };
    ringName('horizon', circles.horizon, 2.3, told * 0.9);
    ringName('equator', circles.equator, -2.0, told * 0.9);
    ringName('the Sun’s path', circles.path, 0.75 - (turn * RAD), told * 0.9);
    const poleSeen = free ? outside : span(clock, TIMES.lines + 0.4, TIMES.lines + 1.6) * (1 - span(clock, TIMES.brass, TIMES.brass + 1.5));
    tag('south pole of the sky', onScreen(point.set(0, 0, -1)), poleSeen * 0.95, true);
  }, () => {
    const tall = size.h > size.w * 1.05;
    const w = size.w / size.h;
    // Rim of the brass and equator of the sky, as shares of the screen's height
    const rim = tall ? Math.min(0.445 * w, 0.26) : 0.278;
    const equator = tall ? Math.max(0.36, 1.35 * rim) : 0.62;
    const lens = 0.5 / (EYE * equator);
    const q = rim / LIMB / (equator * EYE);         // seen size of the brass's equator, for an eye at distance 1
    layout.heading = tall ? 43 : 26;
    layout.plane = (q * (EYE + 1)) / (1 + q);
    const shift = tall ? (size.h < 700 ? 0.59 : 0.592) : 0.622;
    layout.final = { away: EYE, rise: 90, side: 0, lens, shift };
    layout.open = { ...layout.open, lens: tall ? 0.85 : 0.9, shift: tall ? 0.74 : 0.8 };
    // The whole plane, out to the tropic, fits the width, and the globe the height
    layout.globe = { ...layout.globe, lens: Math.max(0.47, (EDGE * 1.03) / 3.4 / w / 1.0), shift: tall ? 0.56 : 0.605 };
    shared.uRows.value = stage.rows;
    shared.uSharp.value = stage.rows / size.h;
    shared.uView.value.set(size.w * shared.uSharp.value, stage.rows);
  });

  // ---- fingers and keys
  const middle = () => ({ x: size.w / 2, y: view.shift * size.h });
  const chosen = (i: number) => {
    held = i;
    picked = clock;
    told = true;
    say(tellStar(i, heightOf(i), latitude));
  };
  /** The named star under a finger, in the sky or on the brass */
  const under = (x: number, y: number): number => {
    let [best, near] = [-1, small ? 30 : 26];
    const m = middle();
    const rim = Math.abs(view.away - EYE) < 0.05 ? (layout.final.lens ? (LIMB * shared.uPlane.value) / (EYE + 1 - shared.uPlane.value) / view.lens / 2 : 0) * size.h : 0;
    const inside = Math.hypot(x - m.x, y - m.y) < rim;
    STARS.forEach((star, i) => {
      const spots: ({ x: number; y: number } | null)[] = [];
      if (onBrass(i)) spots.push(onScreen(footOf(world(i, point), shared.uPlane.value)));
      if (!inside && (outside > 0.5 || heightOf(i) > 0)) spots.push(onScreen(world(i, point)));
      for (const p of spots) {
        if (!p) continue;
        const d = Math.hypot(p.x - x, p.y - y) + star.mag * 1.5;
        if (d < near) { near = d; best = i; }
      }
    });
    return best;
  };
  const down = () => { keys = false; last = null; };
  const lift = () => { last = null; };
  const key = () => { keys = true; };
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointerup', lift);
  container.addEventListener('pointercancel', lift);
  container.addEventListener('keydown', key, true);

  return {
    drag(dx, dy, spotNow) {
      takeOver();
      if (told) { told = false; say(INVITE); }
      if (!spotNow) {
        // Keys: sideways turns the brass, up and down moves the visitor over the Earth
        if (dx) turn -= Math.sign(dx) * 2.5;
        else setLatitude(latitude + Math.sign(dy));
        return;
      }
      const before = last ?? { x: spotNow.x - dx, y: spotNow.y - dy };
      last = { ...spotNow };
      if (outside > 0.5) { turn -= dx * 0.28; return; }
      const m = middle();
      const [a, b] = [Math.atan2(before.x - m.x, m.y - before.y), Math.atan2(spotNow.x - m.x, m.y - spotNow.y)];
      if (Math.hypot(spotNow.x - m.x, spotNow.y - m.y) < 14) return;
      turn += Math.atan2(Math.sin(b - a), Math.cos(b - a)) / RAD;
    },
    tap(x, y) {
      takeOver();
      last = null;
      if (keys) {
        const list = risen();
        if (list.length) chosen(list[(list.indexOf(held) + 1) % list.length]);
        return;
      }
      const star = under(x, y);
      if (star >= 0) { chosen(star); return; }
      const m = middle();
      held = -1;
      if (outside < 0.5 && Math.hypot(x - m.x, y - m.y) < 0.33 * size.h) { say(FACTS[fact % FACTS.length]); fact++; }
      else say(globe ? GLOBE : INVITE);
    },
    dispose() {
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('pointerup', lift);
      container.removeEventListener('pointercancel', lift);
      container.removeEventListener('keydown', key, true);
      panel.dispose();
      for (const texture of [lace, throne, hours]) texture.dispose();
      milky.dispose();
      stage.dispose();
    },
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Up and down again between two times */
const bump = (t: number, from: number, to: number) => span(t, from, from + 0.7) * (1 - span(t, to - 0.7, to));
