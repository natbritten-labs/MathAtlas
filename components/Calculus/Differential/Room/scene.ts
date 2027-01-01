import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { STANDS, makeTrack, reshape, speedAt, twoPointSlope, type Stand } from '@/lib/calculus/coaster';
import { LAMP, MIDDLE, PIER, Route, car, lamps, people, rails, stalls, sticks, strip } from './build';
import { createPanel } from './panel';
import { BEAM_FRAGMENT, BEAM_VERTEX, LAMP_FRAGMENT, LAMP_VERTEX, PEOPLE_FRAGMENT, PEOPLE_VERTEX, READINGS, SOLID_FRAGMENT, SOLID_VERTEX, STICK_FRAGMENT, STICK_VERTEX, WIRE_FRAGMENT, WIRE_VERTEX, WORLD_FRAGMENT, WORLD_VERTEX } from './shaders';
import * as words from './words';

const { TIMES } = words;
/** The level wire hangs at 7.2 m. A slope of 1 is 4.4 m up from it, and a bend of 1 is 20 m. */
const HANG = { level: 7.2, slope: 4.4, bend: 20 };
/** The ride is shown slower than it would be */
const PACE = 0.62;
/** Metres a second on the way back, which is not part of the graph */
const BACK = 15;
/** Where the opening looks closely, where it stops at a top, and at the shelf */
const CLOSE = 22.4, TOP = 70, SHELF = 86;
/** Where the car stands in a picture that does not move */
const STILL = 66.6;
/** The gap between two points, at its widest and when it counts as closed */
const WIDEST = 16, CLOSED = 0.01;

/** A window on the plane of the graph: its middle, its width, and where the eye stands in front of it. The picture stays parallel to that plane, so slopes on the screen are true. */
interface Shot { x: number; y: number; wide: number; ex: number; ey: number; far: number }
const KEYS = ['x', 'y', 'wide', 'ex', 'ey', 'far'] as const;
const mixShots = (a: Shot, b: Shot, t: number) => Object.fromEntries(KEYS.map((k) => [k, a[k] + (b[k] - a[k]) * t])) as unknown as Shot;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.5, threshold: 0.85 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  const invite = small ? words.INVITE_SMALL : words.INVITE;

  // ---- the track
  let stands: readonly Stand[] = STANDS;         // what has been asked for
  let shown: readonly Stand[] = STANDS;          // and how far it has got
  let track = makeTrack(shown);
  const long = track.to;
  const route = new Route(track);
  const readings = new Float32Array(READINGS * 4);
  const curve = new THREE.DataTexture(readings, READINGS, 1, THREE.RGBAFormat, THREE.FloatType);
  const note = () => {
    for (let i = 0; i < READINGS; i++) { const x = (long * i) / (READINGS - 1); readings.set([track.f(x), track.df(x), track.ddf(x), 0], i * 4); }
    curve.needsUpdate = true;
  };
  note();
  const slopeY = (x: number) => HANG.level + HANG.slope * track.df(x);

  // ---- the picture
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const shared = {
    uCurve: { value: curve }, uLong: { value: long }, uHang: { value: new THREE.Vector3(HANG.level, HANG.slope, HANG.bend) },
    uFlip: { value: 1 }, uEye: { value: new THREE.Vector3() }, uTime: { value: 20 }, uRide: { value: 0 }, uNear: { value: 0 }, uSoft: { value: 0.001 },
    uLamp: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector3(1, 0, 0) }, uBeam: { value: 0 }, uLit: { value: new THREE.Vector2(-1, -1) },
  };
  const own = { uMirror: { value: mirror.texture }, uBack: { value: new THREE.Matrix4() }, uTall: { value: 1 }, uAcross: { value: 1 } };
  const put = <M extends THREE.Object3D>(mesh: M, order = 0) => { mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); return mesh; };
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true } as const;
  const world = put(screenFiller(new THREE.ShaderMaterial({ vertexShader: WORLD_VERTEX, fragmentShader: WORLD_FRAGMENT, uniforms: { ...shared, ...own }, depthWrite: false })), -10);

  const solid = new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT, uniforms: shared, side: THREE.DoubleSide });
  const rail = rails(route, long);
  put(new THREE.Mesh(rail.geometry, solid));
  put(new THREE.Mesh(stalls(), solid));
  const { body, riders } = car();
  const coach = put(new THREE.Group());
  for (const m of [new THREE.Mesh(body, solid), new THREE.Mesh(riders, solid)]) { m.frustumCulled = false; coach.add(m); }
  const timber = sticks(route, long);
  put(new THREE.Mesh(timber.geometry, new THREE.ShaderMaterial({ vertexShader: STICK_VERTEX, fragmentShader: STICK_FRAGMENT, uniforms: shared, side: THREE.DoubleSide })));
  put(new THREE.Mesh(people([
    [-5.5, 5, 1.76, 1, 0], [-4.6, 5.3, 1.66, -1, 1], [35.4, 100, 1.80, 0.5, 0], [36.2, 100.4, 1.68, -0.6, 1], [37.0, 99.7, 1.10, 0.2, 0], [73.6, 97, 1.76, -0.7, 0], [107, 8, 1.68, 0.8, 1], [133, 3, 1.74, 0.5, 0],
  ]), new THREE.ShaderMaterial({ vertexShader: PEOPLE_VERTEX, fragmentShader: PEOPLE_FRAGMENT, uniforms: shared, side: THREE.DoubleSide, ...over })), 1);

  const wire = (which: number, parts: number) => {
    const uniforms = { ...shared, uWhich: { value: which }, uSeen: { value: 1 }, uRail: { value: new THREE.Vector4() } };
    const mesh = put(new THREE.Mesh(strip(parts), new THREE.ShaderMaterial({ vertexShader: WIRE_VERTEX, fragmentShader: WIRE_FRAGMENT, uniforms, side: THREE.DoubleSide, ...over })), 2);
    return { mesh, uniforms };
  };
  wire(3, 1);
  wire(2, 640);
  wire(1, 640);
  const secant = wire(4, 1);
  const plumb = wire(4, 1);

  const lampStuff = (glare: number) => new THREE.ShaderMaterial({ vertexShader: LAMP_VERTEX, fragmentShader: LAMP_FRAGMENT, uniforms: { ...shared, uGlare: { value: glare } }, side: THREE.DoubleSide, ...over });
  const every = (step: number, f: (x: number) => Parameters<typeof lamps>[0][0]) => Array.from({ length: Math.round(long / step) + 1 }, (_, i) => f(i * step));
  const warm = (x: number, y: number, z: number, r: number): Parameters<typeof lamps>[0][0] => [x, y, z, LAMP.warm, r, (x * 0.37) % 1];
  // Out of focus behind the place of the closest look. The eye looks up from the sand, so whatever lies farther back must hang higher.
  const behind = track.f(CLOSE) + 0.1 * (track.f(CLOSE) - 2.6);
  const blurred = Array.from({ length: 30 }, (_, i): Parameters<typeof lamps>[0][0] => {
    const [a, b, c] = [0.7549, 0.5698, 0.3247].map((k) => (0.5 + i * k) % 1);
    return i < 16
      ? [CLOSE - 2.6 + 6.2 * a, behind - 2.6 + 3.8 * b, -6, LAMP.blurred, 0.05 + 0.10 * c, (i * 0.381) % 1]
      : [CLOSE - 0.45 + 1.3 * a, behind - 0.25 + 0.85 * b, -6, LAMP.blurred, 0.025 + 0.05 * c, (i * 0.381) % 1];
  });
  put(new THREE.Mesh(lamps([
    ...every(1, (x) => [x, 0, 0, LAMP.track, 0.12, 0]),
    ...every(4, (x) => [x, HANG.level, 0, LAMP.white, 0.09, 0.55]),
    ...every(1, (x) => [x, 0, 0.02, LAMP.bend, 0.17, 0]),
    ...every(1, (x) => [x, 0, 0.04, LAMP.slope, 0.25, 0]),
    ...[-14.5, -8.2, 139.5, 146].flatMap((x) => [-1.6, -0.55, 0.55, 1.6].map((d) => warm(x + d, 2.35, -23, 0.11))),
    ...blurred,
    ...Array.from({ length: 14 }, (_, i) => warm(PIER, 10.2, 52 - i * 18, 0.45)),
  ]), lampStuff(5)), 3);
  // The lamp that belongs to the car’s place, two white points, and a mark on a hill that can be pulled
  const few = lamps([[0, 0, 0.1, LAMP.slope, 0, 0], [0, 0, 0.2, LAMP.white, 0, 3.2], [0, 0, 0.2, LAMP.white, 0, 3.2], [0, 0, 0.2, LAMP.white, 0, 1.3]]);
  put(new THREE.Mesh(few, lampStuff(6)), 5);
  const setLamp = (i: number, x: number, y: number, r: number) => {
    few.attributes.iLamp.setX(i, x);
    few.attributes.iLamp.setY(i, y);
    few.attributes.iSize.setX(i, r);
    few.attributes.iLamp.needsUpdate = few.attributes.iSize.needsUpdate = true;
  };
  put(new THREE.Mesh(strip(90), new THREE.ShaderMaterial({ vertexShader: BEAM_VERTEX, fragmentShader: BEAM_FRAGMENT, uniforms: { ...shared, uReach: { value: 190 } }, side: THREE.DoubleSide, ...over })), 4);

  // ---- what happens
  let clock = 0;
  let free = calm;
  let told = 0;
  let u = calm ? STILL : 5;                       // the car’s place along the ring of track
  let mode: 'ride' | 'hold' = 'hold';
  let glide: { from: number; to: number; at: number; lasts: number } | null = null;
  let idle = 0;
  let beam = calm ? 1 : 0;
  let wantBeam = beam;
  let lit = calm ? long + 2 : -1;
  let amber = -1;
  let wantAmber = false;
  let aboard = 0;                                // 0 on the sand, 1 in the car
  let wantAboard = false;
  let two: { at: number; gap: number; way: 1 | -1; by: 'itself' | 'hand' | 'done' } | null = null;
  let held: { kind: 'car' } | { kind: 'hill'; i: number; lift: number } | null = null;
  let hover = -1;
  const speeches = words.opening(track.df(CLOSE));

  const panel = createPanel(container, container.clientWidth < 1100, calm, {
    ride() { begin(); toggle(); },
    aboard() { begin(); setAboard(!wantAboard); say(wantAboard ? words.ABOARD : words.ASHORE); },
    level() { begin(); toLevel(); },
    two() { begin(); if (two) { two = null; say(invite); } else pair(); },
    second() { begin(); second(!wantAmber); say(wantAmber ? words.SECOND : words.SECOND_OFF); },
    about() { begin(); say(words.ABOUT); },
    pull(by) { begin(); pull(by); },
    gap(share) { if (two) { two.by = 'hand'; two.gap = gapOf(share); idle = 0; } },
  });
  const gapOf = (share: number) => CLOSED * (WIDEST / CLOSED) ** share;
  const shareOf = (gap: number) => Math.log(gap / CLOSED) / Math.log(WIDEST / CLOSED);

  const stop = () => { mode = 'hold'; glide = null; idle = 0; panel.riding(false); };
  const go = () => { mode = 'ride'; glide = null; two = null; panel.riding(true); };
  const toggle = () => { if (mode === 'ride') stop(); else { go(); say(words.RIDING); } };
  const setAboard = (yes: boolean) => { wantAboard = yes; if (yes) two = null; if (calm) aboard = yes ? 1 : 0; panel.aboard(yes); };
  const second = (yes: boolean) => { wantAmber = yes; if (calm) amber = yes ? long + 2 : -1; panel.second(yes); };
  /** Take the car to x, the shorter way round */
  const glideTo = (x: number) => {
    stop();
    two = null;
    let to = x;
    if (to - u > route.round / 2) to -= route.round;
    if (u - to > route.round / 2) to += route.round;
    if (calm) { u = x; return; }
    glide = { from: u, to, at: clock, lasts: Math.max(0.5, Math.min(1.7, Math.abs(to - u) / 45)) };
  };
  const place = () => (glide ? ((glide.to % route.round) + route.round) % route.round : u);
  const toLevel = () => {
    const here = place();
    const next = track.levels.find((l) => l.x > here + 0.2) ?? track.levels[0];
    glideTo(next.x);
    say(words.LEVEL[next.kind]);
  };
  const pair = () => {
    if (!route.onGraph(u)) { glideTo(60); u = 60; }
    stop();
    if (wantAboard) setAboard(false);
    u = Math.max(0.5, Math.min(long - 0.5, u));
    two = { at: clock, gap: WIDEST, way: u + WIDEST > long ? -1 : 1, by: calm ? 'hand' : 'itself' };
    if (calm) two.gap = 6;
    say(words.TWO);
  };
  const nearestStand = (x: number) => stands.slice(1, -1).reduce((b, s, i) => (Math.abs(s.x - x) < Math.abs(stands[b].x - x) ? i + 1 : b), 1);
  const reshaped = () => {
    track = makeTrack(shown);
    route.set(track);
    note();
    rail.rewrite();
    timber.rewrite();
  };
  const pull = (by: number) => {
    const i = nearestStand(route.onGraph(u) ? u : 60);
    if (mode === 'ride') stop();
    const before = stands[i].h;
    // Close to the height of a neighbour there is a small forbidden step, so try a longer pull as well
    stands = [1.5, 2.6].map((d) => reshape(stands, i, before + by * d)).find((s) => (s[i].h - before) * by > 0.01) ?? stands;
    if (calm) { shown = stands; reshaped(); }
    hover = i;
    say(words.PULLED);
  };

  /** The visitor has touched something: the opening is over */
  const begin = () => {
    idle = 0;
    if (free) return;
    free = true;
    wantBeam = 1;
    lit = Math.max(lit, 0);
    wantAboard = false;
    panel.show();
    go();
  };

  // ---- views
  const phone = () => size.w / size.h < 0.8;
  /** The resting picture: the ground at a fixed height on the screen, and as much of the track as fits */
  const rest = (): Shot => {
    const narrow = phone();
    const ground = narrow ? 0.545 : 0.672;
    const top = narrow ? 0.255 : 0.262;
    const scale = Math.min(narrow ? size.w / 66 : size.w / 149, ((ground - top) * size.h) / 36.5);
    const wide = size.w / scale;
    const tall = size.h / scale;
    const reach = Math.max(0, (long + 12 - wide) / 2);
    const follow = calm ? (narrow ? 56 : 64) : route.onGraph(u) ? u : 64 + (64 - u + long) * 0.5;
    const x = 64 + Math.max(-reach, Math.min(reach, follow - 64));
    const sway = calm ? 0 : Math.sin(clock * 0.11) * 5;
    return { x, y: (ground - 0.5) * tall, wide, ex: x - (narrow ? 5 : 13) + sway, ey: 2.6, far: narrow ? 120 : 170 };
  };
  const shot = rest();
  const middle = { x: shot.x };                  // on a narrow screen the view follows the car, calmly
  /** A closer window about a place, with that place at `down` of the way down the screen */
  const about = (x: number, y: number, wide: number, down: number, far: number): Shot => {
    const tall = (wide * size.h) / size.w;
    return { x, y: y + (down - 0.5) * tall, wide, ex: x - wide * 0.09, ey: Math.min(y, 2.6 + wide * 0.02), far };
  };
  /** Width of the closest look, in metres */
  const NEAREST = small ? 1.1 : 1.7;
  const story = (t: number): Shot => {
    const wide = rest();
    const into = smooth((t - TIMES.near + 0.2) / 5.0) * (1 - smooth((t - TIMES.lamp - 1.4) / 3.6));
    if (into > 0) {
      // One unbroken zoom: the width shrinks by the same share each moment, and the place itself stays put
      const w = wide.wide * (NEAREST / wide.wide) ** into;
      const near = about(CLOSE + 0.28 * NEAREST, track.f(CLOSE + 0.28 * NEAREST), NEAREST, 0.57, 60);
      const s = (w - NEAREST) / (wide.wide - NEAREST);
      const out = mixShots(near, wide, s);
      out.wide = w;
      out.ey = near.ey + (wide.ey - near.ey) * smooth(s * 1.4);
      return out;
    }
    const narrow = phone();
    const pair_ = about(78, 0, narrow ? 50 : 92, narrow ? 0.60 : 0.74, 135);
    pair_.ey = 2.6;
    return mixShots(wide, pair_, smooth((t - TIMES.top + 2.2) / 3.4) * (1 - smooth((t - TIMES.over + 1.6) / 3.4)));
  };

  const inBetween = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  const level = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const facing = new THREE.Matrix4();
  const aim = (dt: number) => {
    const tall = (shot.wide * size.h) / size.w;
    const frame = { l: (shot.x - shot.wide / 2 - shot.ex) / shot.far, r: (shot.x + shot.wide / 2 - shot.ex) / shot.far, t: (shot.y + tall / 2 - shot.ey) / shot.far, b: (shot.y - tall / 2 - shot.ey) / shot.far };
    camera.position.set(shot.ex, shot.ey, shot.far);
    camera.quaternion.identity();
    aboard += ((wantAboard ? 1 : 0) - aboard > 0 ? 1 : -1) * Math.min(Math.abs((wantAboard ? 1 : 0) - aboard), dt / 1.9);
    const on = smooth(aboard);
    if (on > 0) {
      // The eye rides along just outside the car, on the side of the beach, a little above it. It always looks level,
      // and the picture slides up or down instead, so that the horizon never leaves it.
      const { way } = route.spot(u);
      const narrow = phone();
      const ahead = new THREE.Vector3(way.x, 0, way.z).normalize();
      const aside = new THREE.Vector3(-ahead.z, 0, ahead.x);
      const steep = way.y / Math.hypot(way.x, way.z);
      inBetween.at.copy(shared.uLamp.value).addScaledVector(ahead, narrow ? -7.2 : -8.2).addScaledVector(aside, narrow ? 2.9 : 4.4);
      inBetween.at.y += 2.5 - 0.5 * steep;
      const turn = narrow ? -0.24 : -0.16;
      inBetween.turn.setFromAxisAngle(up, Math.atan2(-ahead.x, -ahead.z) - turn);
      // Faster looks wider
      const fast = route.onGraph(u) ? smooth((speedAt(track, u) - 4) / 14) : 0.6;
      const tall_ = (narrow ? 1.75 : 1.36) + 0.30 * fast;
      const across = (tall_ * size.w) / size.h / 2;
      const horizon = (narrow ? 0.42 : 0.415) + 0.135 * Math.tanh(1.3 * steep);
      const riding = { l: -across, r: across, t: horizon * tall_, b: (horizon - 1) * tall_ };
      for (const k of ['l', 'r', 't', 'b'] as const) frame[k] += (riding[k] - frame[k]) * on;
      // Nearly all of the distance is covered early, so that the last part is a landing
      const near = 1 - (1 - on) ** 2.2;
      camera.position.lerp(inBetween.at, near);
      camera.quaternion.copy(level).slerp(inBetween.turn, smooth((aboard - 0.25) / 0.75));
    }
    shared.uRide.value = on;
    shared.uNear.value = 1 - smooth((shot.wide - 5) / 16);
    const near = 0.2;
    camera.updateMatrixWorld();
    camera.projectionMatrix.makePerspective(frame.l * near, frame.r * near, frame.t * near, frame.b * near, near, 5000);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    own.uBack.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
    own.uTall.value = frame.t - frame.b;
    own.uAcross.value = frame.r - frame.l;
    shared.uSoft.value = own.uTall.value / size.h;
    shared.uEye.value.copy(camera.position);
  };
  const seen = (x: number, y: number) => {
    const p = new THREE.Vector3(x, y, 0).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    return { x: (p.x * 0.5 + 0.5) * size.w, y: (0.5 - p.y * 0.5) * size.h };
  };
  /** The place on the plane of the graph under a place on the screen */
  const under = (px: number, py: number) => ({ x: shot.x + (px / size.w - 0.5) * shot.wide, y: shot.y + ((0.5 - py / size.h) * shot.wide * size.h) / size.w });

  // ---- the car
  const roll = (dt: number, pace: number) => {
    if (route.onGraph(u)) {
      const along = Math.hypot(1, track.df(u));
      u += (speedAt(track, u) * pace * dt) / along;
    } else u += BACK * pace * dt;
    if (u >= route.round) u -= route.round;
  };
  const seat = () => {
    const nose = route.spot(u);
    const tail = route.spot(u - 3.4 / Math.hypot(1, route.onGraph(u) ? track.df(u) : 0));
    const x = nose.at.clone().sub(tail.at).normalize();
    const z = new THREE.Vector3(-x.z, 0, x.x).normalize();
    const y = z.clone().cross(x);
    // The lamp hangs at the near side of the car, on the blue edge
    const side = new THREE.Vector3(-nose.way.z, 0, nose.way.x).normalize();
    const lamp = nose.at.clone().addScaledVector(side, -MIDDLE);
    facing.makeBasis(x, y, z);
    coach.quaternion.setFromRotationMatrix(facing);
    coach.position.copy(lamp);
    shared.uLamp.value.copy(lamp);
    shared.uWay.value.copy(nose.way);
  };

  // ---- the opening
  const happen = (dt: number) => {
    const t = clock;
    while (told < speeches.length && t >= speeches[told][0]) { say(told === speeches.length - 1 ? invite : speeches[told][1]); told++; }
    if (t < TIMES.ride - 0.1) u = 5 + (CLOSE - 5) * smooth(t / (TIMES.near - 0.4));
    else {
      const goal = t < TIMES.shelf - 1.3 ? TOP : t < TIMES.over - 0.8 ? SHELF : Infinity;
      // The brakes: slower over the last metres, and then the exact place
      const left = goal - u;
      roll(dt, PACE * Math.min(1, smooth((t - TIMES.ride + 0.1) / 1.2), left === Infinity ? 1 : Math.max(0.02, Math.sqrt(Math.max(0, left) / 11))));
      if (u > goal - 0.03) u = Math.min(u, goal);
    }
    wantBeam = t > TIMES.lamp - 0.1 ? 1 : 0;
    // The first lamps come on while the view draws back
    lit = t < TIMES.lamp + 2.8 ? -1 : Math.min(u + 0.4, -1 + (t - TIMES.lamp - 2.8) * 9);
    wantAboard = t > TIMES.ride + 0.1 && u < 49 && t < TIMES.name - 0.4;
    Object.assign(shot, story(t));
    if (t > TIMES.over) { free = true; panel.show(); go(); }
  };

  const play = (dt: number) => {
    idle += dt;
    if (glide) {
      const k = smooth((clock - glide.at) / glide.lasts);
      u = glide.from + (glide.to - glide.from) * k;
      if (k >= 1) { u = glide.to; glide = null; }
      u = ((u % route.round) + route.round) % route.round;
    } else if (mode === 'ride' && !calm) roll(dt, PACE);
    else if (!calm && idle > 18 && !held) { go(); say(words.RIDING); }
    lit += (long + 2 - lit > 0 ? 1 : 0) * Math.min(long + 2 - lit, dt * 26);
    const f = calm ? 1 : 1 - Math.exp(-dt * 2.4);
    const want = rest();
    middle.x += (want.x - middle.x) * f;
    want.x = middle.x;
    for (const k of KEYS) shot[k] += (want[k] - shot[k]) * (k === 'x' ? (Math.abs(shot.wide - want.wide) < 1 ? 1 : f) : f);
  };

  // ---- two points
  const twins = () => {
    if (!two) { secant.uniforms.uSeen.value = 0; setLamp(1, 0, 0, 0); setLamp(2, 0, 0, 0); panel.two(null); return; }
    if (two.by === 'itself') {
      const k = Math.max(0, (clock - two.at - 1.6) / 6.5);
      two.gap = gapOf(1 - smooth(k));
      if (k >= 1) { two.by = 'done'; say(words.MET(track.df(u))); }
    }
    const room = two.way > 0 ? long - u : u;
    const gap = Math.min(two.gap, room) * two.way;
    const slope = twoPointSlope(track, u, gap);
    const run = 1 / Math.hypot(1, slope);
    const [from, to] = [Math.min(0, gap) - 9 * run, Math.max(0, gap) + 9 * run];
    const y = track.f(u);
    secant.uniforms.uRail.value.set(u + from, y + slope * from, u + to, y + slope * to);
    secant.uniforms.uSeen.value = 1;
    setLamp(1, u, y, 0.42);
    setLamp(2, u + gap, track.f(u + gap), 0.42);
    const apart = Math.abs(gap);
    panel.two({ share: shareOf(two.gap), words: apart < 0.995 ? `${Math.round(apart * 100)} cm apart` : `${apart.toFixed(1)} m apart` });
  };

  // ---- words on the picture
  const PINK = 'rgb(251 182 220)', BLUE = 'rgb(150 220 255)';
  const tags = () => {
    const out: Parameters<typeof panel.tag>[0] = [];
    const ashore = 1 - smooth(aboard * 3);
    const slopeTag = (x: number, text: string, strength: number, id = 'slope') => {
      const m = track.df(x);
      const p = seen(x, slopeY(x));
      // On the side from which the pink line bends away
      const aside = Math.max(-1, Math.min(1, track.ddf(x) * 25)) * (m >= -0.02 ? -1 : 1) * (small ? 30 : 44);
      out.push({ id, words: text, x: p.x + aside, y: p.y + (m >= -0.02 ? -26 : 26), seen: strength * ashore, colour: PINK });
    };
    if (!free) {
      const line = smooth((clock - TIMES.lamp - 0.2) / 0.6) * (1 - smooth((clock - TIMES.ride + 0.5) / 0.6));
      if (line > 0) {
        const p = seen(CLOSE, track.f(CLOSE));
        out.push({ id: 'line', words: `slope ${words.number(track.df(CLOSE))}`, x: p.x, y: p.y - (small ? 74 : 92) - 60 * shared.uNear.value, seen: line, colour: '#fff' });
        if (clock > TIMES.lamp + 4) slopeTag(CLOSE, words.number(track.df(CLOSE)), smooth((clock - TIMES.lamp - 4.4) / 0.6) * (1 - smooth((clock - TIMES.ride + 0.5) / 0.6)));
      }
      const over_ = 1 - smooth((clock - TIMES.over + 1.4) / 0.8);
      const shelf = smooth((u - SHELF + 1.6) / 1.2) * over_;
      // While the car is on its way to the shelf, a lone zero at the top could be taken for the one the caption speaks of
      const top = smooth((clock - TIMES.top - 0.4) / 0.6) * over_ * Math.max(shelf, 1 - smooth((clock - TIMES.shelf + 0.5) / 0.5));
      if (top > 0) slopeTag(TOP, 'top: 0', top, 'top');
      if (shelf > 0) slopeTag(SHELF, 'shelf: 0', shelf, 'shelf');
    } else if ((mode === 'hold' || held) && route.onGraph(u)) {
      const x = u;
      const fresh = glide ? 0 : 1;
      if (fresh && !two) slopeTag(x, `slope ${words.number(track.df(x))}`, 1);
      if (fresh) {
        const p = seen(x, track.f(x));
        const text = two ? `rail’s slope ${words.number(twoPointSlope(track, x, Math.min(two.gap, two.way > 0 ? long - x : x) * two.way), 3)}` : `height ${track.f(x).toFixed(1)} m`;
        out.push({ id: 'high', words: text, x: p.x - (two ? 0 : 46), y: Math.max(size.h * (small ? 0.27 : 0.25), p.y - (two ? 62 : 46)), seen: ashore, colour: two ? '#fff' : BLUE });
      }
    }
    panel.tag(out);
  };
  let wait = 0;
  const report = () => {
    if (!route.onGraph(u)) { panel.read('', 'On the way back', 'This part is behind the graph, and nothing is measured.'); return; }
    const x = u, m = track.df(x);
    const moving = mode === 'ride' && !calm;
    const at = track.levels.find((l) => Math.abs(l.x - x) < 0.05);
    if (two) {
      const gap = Math.min(two.gap, two.way > 0 ? long - x : x) * two.way;
      const [a, b] = two.way > 0 ? [x, x + gap] : [x + gap, x];
      panel.read(`Rail’s slope ${words.number(twoPointSlope(track, x, gap), 3)}`, `Settles at ${words.number(m, 3)}`, words.measured(track.f(b) - track.f(a), Math.abs(gap)));
      return;
    }
    // On the first climb, and on a hill too high for the car’s own motion
    const pulledAlong = x < STANDS[1].x + 0.5 ? 'The chain' : speedAt(track, x) < 3.51 ? 'A motor' : '';
    const speed = `${speedAt(track, x).toFixed(0)} m/s`;
    panel.read(`Height ${track.f(x).toFixed(1)} m`, `Slope ${words.number(m)}${at ? `, a ${at.kind}` : ''}`,
      moving ? `Speed ${speed}, shown slower. ${pulledAlong ? `${pulledAlong} sets that, not the slope.` : 'That comes from how far the car has dropped, not from the slope.'}`
        : wantAmber ? `The slope changes by ${words.number(track.ddf(x), 3)} for each metre along. Amber has its own scale.`
          : `${at ? 'Level' : walkStart(words.walk(m))}. Riding through here: ${speed}, ${pulledAlong ? `set by ${pulledAlong.toLowerCase()}` : 'from the drop so far'}.`);
  };
  const walkStart = (s: string) => s[0].toUpperCase() + s.slice(1);

  stage.run((dt, time) => {
    clock = time;
    if (!calm) shared.uTime.value = 20 + clock;
    if (free) play(dt); else happen(dt);
    if (shown !== stands) {
      const f = 1 - Math.exp(-dt * 11);
      const next = shown.map((s, i) => ({ x: s.x, h: s.h + (stands[i].h - s.h) * f }));
      shown = next.every((s, i) => Math.abs(s.h - stands[i].h) < 0.004) ? stands : next;
      reshaped();
    }
    const dim = two && Math.min(two.gap, 1) > 0.05 ? 0.22 : 1;
    beam += (wantBeam * dim - beam) * (calm ? 1 : 1 - Math.exp(-dt * 3.2));
    shared.uBeam.value = beam;
    amber = wantAmber ? Math.min(long + 2, Math.max(0, amber) + dt * 60) : calm ? -1 : Math.max(-1, amber - dt * 120);
    shared.uLit.value.set(lit, amber);
    seat();
    aim(dt);
    twins();
    const here = route.onGraph(u) && lit > u && !two;
    setLamp(0, u, 0, here ? 0.44 : 0);
    plumb.uniforms.uSeen.value = here && mode === 'hold' ? 0.30 : 0;
    plumb.uniforms.uRail.value.set(Math.min(u, long), slopeY(Math.min(u, long)), Math.min(u, long) + 1e-4, track.f(Math.min(u, long)));
    const mark = held?.kind === 'hill' ? held.i : hover;
    if (mark > 0 && free && aboard < 0.1) setLamp(3, stands[mark].x, track.f(stands[mark].x), 0.34);
    else setLamp(3, 0, 0, 0);
    tags();
    if (free && (wait -= dt) <= 0) { wait = mode === 'ride' ? 0.15 : 0.05; report(); }

    // The same things upside down, for the wet sand to show
    shared.uFlip.value = -1;
    world.visible = false;
    renderer.setRenderTarget(mirror);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    world.visible = true;
    shared.uFlip.value = 1;
  }, () => {
    const share = small ? 0.75 : 0.62;
    const ratio = stage.rows / size.h;
    mirror.setSize(Math.max(4, Math.round(size.w * ratio * share)), Math.max(4, Math.round(size.h * ratio * share)));
    if (free) { Object.assign(shot, rest()); middle.x = shot.x; }
  });
  if (calm) { panel.show(); panel.riding(false); say(words.STILL); }

  // ---- the visitor
  let entered = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'l') { begin(); toLevel(); }
    if (key === 'r' && !calm) { begin(); toggle(); }
    if (key === 'a') { begin(); setAboard(!wantAboard); say(wantAboard ? words.ABOARD : words.ASHORE); }
    if (key === 'i') { begin(); say(words.ABOUT); }
    if (key === 't') { begin(); pair(); }
    if (key === 's') { begin(); second(!wantAmber); say(wantAmber ? words.SECOND : words.SECOND_OFF); }
    if (e.key === 'Escape') {
      begin();
      container.focus();
      stands = STANDS;
      if (calm) { shown = stands; reshaped(); u = STILL; }
      two = null;
      second(false);
      setAboard(false);
      if (calm) stop(); else go();
      say(calm ? words.STILL : invite);
    }
  };
  const lift = () => { held = null; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerup', lift);
  container.addEventListener('pointercancel', lift);
  /** The stand whose top or bottom lies under a place on the screen */
  const standAt = (px: number, py: number) => {
    if (aboard > 0.1) return -1;
    return stands.findIndex((s, i) => {
      if (i === 0 || i === stands.length - 1) return false;
      const p = seen(s.x, track.f(s.x));
      return Math.hypot(p.x - px, p.y - py) < 30;
    });
  };
  const moveTo = (x: number) => { stop(); u = Math.max(0, Math.min(long, x)); };

  return {
    hover(at) {
      if (held) return;
      hover = at && free ? standAt(at.x, at.y) : -1;
      container.style.cursor = hover > 0 ? 'ns-resize' : '';
    },
    drag(dx, dy, at) {
      const early = !free;
      begin();
      if (early) say(invite);
      if (!at) {
        // The arrow keys: left and right along the track, up and down for the nearest hill
        if (dy) pull(dy > 0 ? 1 : -1);
        else { const x = route.onGraph(u) ? u : 64; moveTo(x - dx / 30); if (two) two.by = 'hand'; else say(words.DRAWN); }
        return;
      }
      if (!held) {
        const car_ = seen(u, route.onGraph(u) ? track.f(u) : -99);
        const i = Math.hypot(car_.x - at.x, car_.y - at.y) < 26 && mode === 'hold' ? -1 : standAt(at.x - dx, at.y - dy);
        // A finger on glass can only draw the car along
        if (i > 0 && Math.abs(dy) >= Math.abs(dx)) { held = { kind: 'hill', i, lift: stands[i].h - under(at.x, at.y).y }; if (mode === 'ride') stop(); say(words.PULLED); }
        else { held = { kind: 'car' }; if (!early && !two) say(words.DRAWN); if (aboard < 0.1 && !route.onGraph(u)) moveTo(under(at.x, at.y).x); }
      }
      if (held.kind === 'hill') { stands = reshape(stands, held.i, under(at.x, at.y).y + held.lift); return; }
      const x = route.onGraph(u) ? u : 64;
      moveTo(x + (aboard > 0.5 ? (dx / size.w) * 30 : (dx / size.w) * shot.wide));
    },
    tap(px, py) {
      const early = !free;
      begin();
      hover = -1;
      if (early) { say(invite); entered = false; return; }
      if (entered) { entered = false; toLevel(); return; }
      if (aboard > 0.5) { if (mode === 'ride') stop(); else go(); say(route.onGraph(u) ? words.placed(track.df(u)) : words.FAR); return; }
      const x = Math.max(0, Math.min(long, under(px, py).x));
      // A tap close to a level place means that place
      const close = track.levels.find((l) => (Math.abs(l.x - x) * size.w) / shot.wide < 9);
      glideTo(close?.x ?? x);
      say(close ? words.LEVEL[close.kind] : words.placed(track.df(x)));
    },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerup', lift);
      container.removeEventListener('pointercancel', lift);
      container.style.cursor = '';
      panel.dispose();
      mirror.dispose();
      curve.dispose();
      stage.dispose();
    },
  };
}
