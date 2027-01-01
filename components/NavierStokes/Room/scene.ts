import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { carryRings, closedCurve, ringPoints, type Ring, type Vec3 } from '@/lib/navier-stokes/rings';
import { BODIES, createDye } from './dye';
import { WATER_FRAGMENT, WATER_VERTEX } from './dyeShaders';
import { createPanel } from './panel';
import { createWater, type Water } from './water';
import { HEAD_ON_THICK, INVITE, OVER, SAID, THICKNESS, TURN, WATER_SAID, type Meeting } from './words';

/** The tank is this far from its middle to the top, the floor and the far walls, and half as far to the sides */
const HALF = 5.5;
/** Two equal rings that meet head on are mirror images, so there one side is enough, in a box only as wide as the disc needs */
const DISC = { half: 4, across: 2 };
/** The time of one step, for a disc and for the whole tank. Half of its work is done at once, and half in the next picture. */
const TICK = { disc: 0.016, tank: 0.03 };
/** Lengths are in radii of the first rings. A ring of strength 3.6 moves at about one radius in a unit of time. */
const STRENGTH = 3.6;
const CORE = 0.13;
/** Two ideal rings are handed over to the equations when they are this far from the middle */
const HANDOVER = 1.15;
/** The two set out from here, and take this long to the handover */
const FAR = 4;
const NEARLY = 3.45;
/** How long after that the crown of small rings is at its best */
const CROWN = 4.4;
const FRICTION = [0.0003, 0.0008, 0.008];
const PACES = [0, 0.1, 0.35, 0.9];
/** How uneven the two rings are, as a part of their radius */
const ROUGH = { shared: 0.1, own: 0.02 };
const SHARED = [9];
const OWN = [5, 7, 11, 13];
const PIECES = 128;
const MOST_PIECES = 4 * PIECES;
/** How strong the dye looks. The exposure goes up as the dye spreads and thins. */
const DYE = { early: 0.1, late: 0.16 };
const CRIMSON = 0;
const BLUE = 1;

interface Shot { at: Vec3; axis: Vec3; radius: number; strength: number; colour: number }
interface Pose { way: Vec3; up: Vec3; away: number; at: Vec3 }

/**
 * From the second clock to the time in the water, counted from the handover: [seconds, time]. It never begins
 * again: once the crown has opened, time almost stands still, and the resting view goes on from there.
 */
const COURSE: [number, number][] = [[0, -NEARLY], [1, -NEARLY], [6, -2.7], [14.5, -1.1], [19, 0.3], [23.8, 2.7], [27, 3.55], [33, CROWN - 0.15], [38, CROWN - 0.05], [OVER, CROWN + 0.05]];
function along(course: readonly [number, number][], t: number): number {
  const last = course.length - 1;
  if (t >= course[last][0]) return course[last][1];
  const slope = (i: number) => (i <= 0 || i >= last ? 0 : (course[i + 1][1] - course[i - 1][1]) / (course[i + 1][0] - course[i - 1][0]));
  let i = 0;
  while (i < last - 1 && t > course[i + 1][0]) i++;
  const w = course[i + 1][0] - course[i][0];
  const s = Math.max(0, (t - course[i][0]) / w);
  const [s2, s3] = [s * s, s * s * s];
  return (2 * s3 - 3 * s2 + 1) * course[i][1] + (s3 - 2 * s2 + s) * w * slope(i) + (3 * s2 - 2 * s3) * course[i + 1][1] + (s3 - s2) * w * slope(i + 1);
}

const MEETING_SHOTS: Record<Exclude<Meeting, 'Head on'>, Shot[]> = {
  Leapfrog: [
    { at: [0, 0, -3.6], axis: [0, 0, 1], radius: 0.85, strength: 3.2, colour: CRIMSON },
    { at: [0, 0, -2.6], axis: [0, 0, 1], radius: 0.85, strength: 3.2, colour: BLUE },
  ],
  Offset: [
    { at: [-1.7, 0, 0.55], axis: [1, 0, 0], radius: 0.95, strength: 3.6, colour: CRIMSON },
    { at: [1.7, 0, -0.55], axis: [-1, 0, 0], radius: 0.95, strength: 3.6, colour: BLUE },
  ],
  Crossing: [
    { at: [0, -1.5, -1.5], axis: [0, Math.SQRT1_2, Math.SQRT1_2], radius: 0.95, strength: 3.6, colour: CRIMSON },
    { at: [0, -1.5, 1.5], axis: [0, Math.SQRT1_2, -Math.SQRT1_2], radius: 0.95, strength: 3.6, colour: BLUE },
  ],
  Three: [0, 1, 2].map((i) => {
    const a = (2 * Math.PI * i) / 3 - Math.PI / 2;
    return { at: [0, -2.05 * Math.sin(a), -2.05 * Math.cos(a)], axis: [0, Math.sin(a), Math.cos(a)], radius: 0.9, strength: 3.6, colour: i === 1 ? BLUE : CRIMSON } as Shot;
  }),
};

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = container.clientWidth < 700;
  // Hundreds of layers of dye lie over each other, so each pixel costs a good deal
  const stage = createStage(container, {
    calm, bloom: { strength: 0, radius: 0.1, threshold: 2 }, sharpness: { max: small ? 1.8 : 1.2, min: 0.6 }, glow: 0,
  });
  if (!stage) return null;
  const { renderer, camera, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  const fine = small ? 160 : 256;
  const disc = createWater(renderer, [fine / 4, fine, fine], (2 * DISC.half) / fine, true);
  // The whole tank is only needed for other meetings, and when you stir a crown
  const coarse = small ? 128 : 192;
  let tank: Water | null = null;
  const whole = () => (tank ??= createWater(renderer, [coarse / 2, coarse, coarse], (2 * HALF) / coarse, false));
  let water = disc;
  const perBody = small ? 2 : 4;
  const dye = createDye(renderer, perBody);

  // ---- the picture: the dye first, then the light through it
  const sheets = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, count: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const dyed = new THREE.Scene();
  dyed.add(dye.mesh);
  const light = {
    uDepth: { value: sheets.textures[0] }, uLight: { value: sheets.textures[1] }, uAspect: { value: 1 }, uClock: { value: 0 }, uThick: { value: DYE.early },
    uPan: { value: new THREE.Vector2() }, uCamera: { value: camera.matrixWorld }, uLens: { value: new THREE.Vector3(0.3, 0, 10) }, uBlur: { value: 0 },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: WATER_VERTEX, fragmentShader: WATER_FRAGMENT, uniforms: light, depthTest: false, depthWrite: false,
  })));

  // ---- launching rings
  const curve = new THREE.DataTexture(new Float32Array(4 * MOST_PIECES), MOST_PIECES, 1, THREE.RGBAFormat, THREE.FloatType);
  const piece = new THREE.DataTexture(new Float32Array(4 * MOST_PIECES), MOST_PIECES, 1, THREE.RGBAFormat, THREE.FloatType);
  let seed = 7;
  const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const waves = (numbers: readonly number[], most: number) => {
    const parts = numbers.map((n) => [n, most * (0.6 + 0.8 * chance()), 2 * Math.PI * chance()]);
    return (angle: number) => parts.reduce((sum, [n, high, from]) => sum + high * Math.cos(n * angle + from), 0);
  };
  /**
   * No real ring is quite round. These small waves are all that the crown grows from. Two rings out of equal
   * nozzles have `shared` waves in the same places, and each has a few of its `own`.
   */
  const launch = (shots: (Shot & { core: number })[], shared: number, own: number) => {
    finish();
    const both = waves(SHARED, shared);
    const alike = waves(OWN, own);
    shots.forEach((s, k) => {
      const other = shared ? alike : waves(OWN, own);
      const { middles, pieces } = closedCurve(ringPoints(s.at, s.axis, s.radius, PIECES, (a) => { const b = shared && k ? Math.PI - a : a; return both(b) + other(b); }));
      const scale = s.strength / (4 * Math.PI);
      for (let i = 0; i < PIECES; i++) {
        const at = 4 * (k * PIECES + i);
        (curve.image.data as Float32Array).set([...middles[i], s.core], at);
        (piece.image.data as Float32Array).set([pieces[i][0] * scale, pieces[i][1] * scale, pieces[i][2] * scale, 0], at);
      }
    });
    curve.needsUpdate = piece.needsUpdate = true;
    water.launch(curve, piece, shots.length * PIECES);
    look(true);
  };

  // ---- the dye's strength, body by body: [colour, now, wanted]
  const bodies = Array.from({ length: BODIES }, () => ({ colour: CRIMSON, ink: 0, wanted: 0, pace: 1 }));
  const pour = (n: number, colour: number, pace: number) => { bodies[n] = { colour, ink: 0, wanted: 1, pace }; };
  let free = 0; // the next body for a new ring

  // ---- time in the water
  let ideal: Ring[] | null = null; // two rings on one axis, before the equations are needed
  let boxTime = -1; // since the equations took over, or −1
  let owed = 0;
  let halfway = false; // the water has been carried, and the pressure has not pushed yet
  const finish = () => { if (halfway) water.settle(); halfway = false; };
  let friction = 1;
  let energy = 0; // all that was put in
  let firstSpin = 0;
  let seen = { energy: 0, spin: 0 };
  let current: Meeting = 'Head on';

  let run = 0; // which filling of the tank a measurement belongs to
  let gone = false;
  let wait = 0;
  let asking = 0;
  /** See how the water is doing. `added`: a ring has just been launched, and its energy counts as put in. */
  const look = (added: boolean) => {
    const mine = run;
    asking++;
    water.measure().then((found) => {
      asking--;
      if (gone || mine !== run) return;
      if (added) { energy += Math.max(0, found.energy - seen.energy); firstSpin ||= found.spin; }
      seen = found;
      if (firstSpin) panel.tell(Math.min(1, found.energy / energy), found.spin / firstSpin);
    }, () => { asking--; });
  };
  /** An empty tank. `one`: two equal rings will meet head on. */
  const clear = (one: boolean) => {
    run++;
    halfway = false;
    water = one ? disc : whole();
    water.still();
    bodies.forEach((b) => { b.ink = b.wanted = 0; });
    ideal = null;
    boxTime = -1;
    owed = energy = firstSpin = 0;
    seen = { energy: 0, spin: 0 };
    seed = 7;
    free = 0;
  };
  const headOn = (from: number) => {
    clear(true);
    current = 'Head on';
    ideal = [-1, 1].map((side) => ({ x: side * from, radius: 1, circulation: -side * STRENGTH, core: CORE }));
    [CRIMSON, BLUE].forEach((colour, k) => {
      const side = k ? 1 : -1;
      for (const half of [0, 1]) {
        const n = 2 * k + half;
        dye.puff(n, [side * from, 0, 0], [-side, 0, 0], { radius: 1, tubes: half ? 0 : perBody, skirt: half === 1 });
        pour(n, colour, 0.9);
      }
    });
    free = 4;
  };
  const meet = (m: Exclude<Meeting, 'Head on'>) => {
    clear(false);
    current = m;
    const shots = MEETING_SHOTS[m].map((s) => ({ ...s, core: CORE }));
    launch(shots, 0, 0.012);
    boxTime = 0;
    shots.forEach((s, k) => {
      for (const half of shots.length > 2 ? [0] : [0, 1]) {
        const n = shots.length > 2 ? k : 2 * k + half;
        const alone = shots.length > 2;
        dye.puff(n, s.at, s.axis, { radius: s.radius, tubes: alone ? perBody / 2 : half ? 0 : perBody, skirt: half === 1 });
        pour(n, s.colour, 2);
      }
    });
    free = shots.length > 2 ? 3 : 4;
  };
  /** Let some time go by in the water */
  const pass = (time: number) => {
    let left = time;
    while (left > 1e-9) {
      const dt = Math.min(left, TICK.tank / 2);
      left -= dt;
      if (ideal) {
        ideal = carryRings(ideal, dt, FRICTION[friction]);
        if (Math.abs(ideal[0].x) < HANDOVER) {
          launch(ideal.map((r) => ({ at: [r.x, 0, 0], axis: [Math.sign(r.circulation), 0, 0], radius: r.radius, strength: STRENGTH, colour: 0, core: r.core })), ROUGH.shared, ROUGH.own);
          ideal = null;
          boxTime = 0;
        } else { dye.drift(dt, water, ideal); continue; }
      }
      if (boxTime < 0) continue;
      boxTime += dt;
      owed += dt;
      const step = water === disc ? TICK.disc : TICK.tank;
      for (; owed >= step / 2; owed -= step / 2) {
        if (halfway) water.settle(); else water.carry(step, FRICTION[friction]);
        halfway = !halfway;
      }
      dye.drift(dt, water, null);
    }
  };

  // ---- where we look from
  const basis = new THREE.Matrix4();
  const turned = (pose: Pose) => {
    const z = new THREE.Vector3(...pose.way).normalize();
    const x = new THREE.Vector3(...pose.up).cross(z).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
  };
  const view = { turn: new THREE.Quaternion(), away: 10, at: new THREE.Vector3() };
  const from = { turn: new THREE.Quaternion(), away: 10, at: new THREE.Vector3() };
  let to: Pose;
  let going = 1;
  let takes = 1;
  // We go slowly round the axis of the disc, whatever else the view is doing
  let round = 0;
  let orbit = 0.014;
  const roundX = new THREE.Quaternion();
  const AXIS = new THREE.Vector3(1, 0, 0);
  const settleRound = () => {
    roundX.setFromAxisAngle(AXIS, round);
    view.turn.premultiply(roundX);
    view.at.applyQuaternion(roundX);
    round = 0;
  };
  const go = (pose: Pose, seconds: number) => {
    settleRound();
    from.turn.copy(view.turn);
    from.away = view.away;
    from.at.copy(view.at);
    to = pose;
    going = 0;
    takes = seconds;
    if (!seconds) { view.turn.copy(turned(pose)); view.away = pose.away; view.at.set(...pose.at); going = 1; }
  };
  const fit = (wide: number) => wide * (small ? 2.1 : Math.max(1, (1.6 * container.clientHeight) / container.clientWidth));
  // A phone is narrow, so there the crown leans over more
  const crownPose = (): Pose => (small
    ? { way: [0.52, 0.10, 0.85], up: [0.80, 0.55, 0], away: 26.5, at: [0, 0, 0.5] }
    : { way: [0.42, 0.10, 0.9], up: [0.97, 0.2, 0], away: fit(12), at: [0, 0, 0.9] });
  const SIDE_ON: Pose = { way: [0.12, 0.2, 1], up: [0, 1, 0], away: fit(11.5), at: [0, 0, 0] };
  const POSES: Record<Exclude<Meeting, 'Head on'>, Pose> = {
    Leapfrog: { way: [-0.85, 0.28, 0.45], up: [0, 1, 0], away: 10.5, at: [0, 0, 0] },
    Offset: { way: [0.35, 0.35, 0.87], up: [0, 1, 0], away: 10.5, at: [0, 0, 0] },
    Crossing: { way: [-0.9, 0.25, 0.3], up: [0, 1, 0], away: 12.5, at: [0, -0.35, 0] },
    Three: { way: [-0.92, 0.2, 0.35], up: [0, 1, 0], away: 13, at: [0, 0, 0] },
  };
  // These grow or travel, so after a while we stand back: [time in the water, where to]
  const BACK: Partial<Record<Meeting, [number, Pose]>> = {
    Offset: [2.6, { ...POSES.Offset, away: 14 }],
    Crossing: [2.6, { ...POSES.Crossing, away: 15.5, at: [0, calm ? 0 : 0.9, 0] }],
    Three: [4.2, { ...POSES.Three, away: 17.5 }],
  };
  const nudge = new THREE.Quaternion();
  const axisOf = new THREE.Vector3();
  const turnBy = (x: number, y: number) => {
    view.turn.multiply(nudge.setFromAxisAngle(axisOf.set(0, 1, 0), -x)).multiply(nudge.setFromAxisAngle(axisOf.set(1, 0, 0), -y)).normalize();
    going = 1;
  };
  go({ way: [0.55, 0.28, 0.9], up: [0, 1, 0], away: small ? 11 : fit(10), at: [-3.9, 0, 0] }, 0);

  // ---- what you do
  let opening = !calm;
  let shooting = true;
  let pace = 2;
  let chosen = false; // the visitor has set the speed of time
  let idle = 0;
  let veiled = calm; // a still picture shows its dye when it is finished
  let opposite = false; // two rings are on their way, seen from the side, and we have still to go round to where the crown is seen best
  let held = false; // the visitor has turned the tank since this meeting began
  let debt = 0; // time still to go by at once, for a still picture
  const panel = createPanel(container, small, {
    meet(m) { begin(m); say(said(m)); },
    thickness(i) { friction = i; touched(); say(WATER_SAID[THICKNESS[i]]); },
    pace(i) { pace = i; chosen = true; touched(); },
    shoot(on) { shooting = on; say(on ? INVITE : TURN); },
    again() { begin(current); say(said(current)); },
  });
  panel.thickness(friction);
  panel.pace(pace);
  const finishOpening = () => {
    if (!opening) return;
    opening = false;
    orbit = 0.014;
    panel.showFacts(true);
    panel.showControls();
  };
  const touched = () => { finishOpening(); idle = 0; };
  /** Fill the tank for this meeting, and go to where it is seen best */
  const fill = (m: Meeting) => {
    held = false;
    orbit = 0.014;
    veiled = calm;
    opposite = !calm && m === 'Head on';
    if (m === 'Head on') { headOn(FAR); go(calm ? crownPose() : SIDE_ON, calm ? 0 : 1.6); } else {
      meet(m);
      const pose = (calm && BACK[m]?.[1]) || POSES[m];
      go({ ...pose, away: fit(pose.away) }, calm ? 0 : 1.6);
    }
  };
  const said = (m: Meeting) => (m === 'Head on' && THICKNESS[friction] === 'thick' ? HEAD_ON_THICK : SAID[m]);
  const begin = (m: Meeting) => {
    touched();
    chosen = false;
    pace = 2;
    panel.pace(pace);
    panel.meeting(m);
    fill(m);
    if (calm) debt = m === 'Head on' ? CROWN + NEARLY : 3;
  };
  panel.meeting(current);

  // ---- a ring of your own
  const ray = new THREE.Raycaster();
  const sheet = new THREE.Plane();
  const spot = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const middle = new THREE.Vector3();
  const place = (x: number, y: number): Vec3 => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    camera.getWorldDirection(ahead);
    sheet.setFromNormalAndCoplanarPoint(ahead, middle.copy(view.at).applyQuaternion(roundX));
    if (!ray.ray.intersectPlane(sheet, spot)) spot.set(0, 0, 0);
    const edge = HALF - 1.1;
    return [THREE.MathUtils.clamp(spot.x, 0.9 - HALF / 2, HALF / 2 - 0.9), THREE.MathUtils.clamp(spot.y, -edge, edge), THREE.MathUtils.clamp(spot.z, -edge, edge)];
  };
  let nextColour = CRIMSON;
  const RADIUS = 0.62;
  const aimed = (a: Vec3, b: Vec3): Shot | null => {
    const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const far = Math.hypot(...d);
    if (far < 0.25) return null;
    return { at: a, axis: [d[0] / far, d[1] / far, d[2] / far], radius: RADIUS, strength: 1.6 + 1.3 * Math.min(far, 3.4), colour: nextColour };
  };
  const shoot = (shot: Shot) => {
    touched();
    // The ring needs the box of water, even if the first two are still on their way to it
    if (boxTime < 0) { headOn(HANDOVER + 0.01); pass(0.02); go(crownPose(), calm ? 0 : 2); }
    // Your ring spoils the symmetry, so now the whole tank has to be worked out
    if (water === disc) { finish(); whole().takeOver(disc); water = whole(); }
    launch([{ ...shot, core: CORE }], 0, 0.01);
    dye.puff(free, shot.at, shot.axis, { radius: shot.radius, tubes: perBody / 2, skirt: false });
    pour(free, shot.colour, 4);
    free = (free + 1) % BODIES;
    // Keep one body of dye ready for the ring after this one
    bodies[free].wanted = 0;
    bodies[free].pace = 0.7;
    nextColour = 1 - nextColour;
    if (calm) debt = 1.3;
    else if (!chosen) { pace = 2; panel.pace(pace); }
  };
  let drawn: { a: { x: number; y: number }; b: { x: number; y: number } } | null = null;
  const onto = (p: Vec3) => {
    spot.set(...p).project(camera);
    return `${(((spot.x + 1) / 2) * size.w).toFixed(1)} ${(((1 - spot.y) / 2) * size.h).toFixed(1)}`;
  };
  const showAim = () => {
    const shot = drawn && aimed(place(drawn.a.x, drawn.a.y), place(drawn.b.x, drawn.b.y));
    if (!shot || !drawn) { panel.aim(null); return; }
    const end = place(drawn.b.x, drawn.b.y);
    const rim = ringPoints(shot.at, shot.axis, shot.radius, 40).map(onto);
    const [ax, ay] = onto(shot.at).split(' ').map(Number);
    const [bx, by] = onto(end).split(' ').map(Number);
    const a = Math.atan2(by - ay, bx - ax);
    const barb = (turn: number) => `${(bx - 13 * Math.cos(a + turn)).toFixed(1)} ${(by - 13 * Math.sin(a + turn)).toFixed(1)}`;
    panel.aim(`M${rim.join('L')}ZM${ax} ${ay}L${bx} ${by}M${barb(0.5)}L${bx} ${by}L${barb(-0.5)}`, shot.colour === CRIMSON ? '#a3122c' : '#1c3fae');
  };
  const release = (e: Event) => {
    if (drawn && e.type === 'pointerup') {
      const shot = aimed(place(drawn.a.x, drawn.a.y), place(drawn.b.x, drawn.b.y));
      if (shot) shoot(shot);
    }
    drawn = null;
    panel.aim(null);
  };
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);

  /** How fast time runs when nobody has chosen: on to the crown, then hardly at all, then on */
  const rate = () => {
    if (!chosen && current === 'Head on' && boxTime < 0) return 0.9;
    if (chosen || current !== 'Head on' || idle < 8) return PACES[pace];
    const near = Math.abs(boxTime - CROWN - 0.2) / 0.45;
    return 0.008 + 0.4 * smooth(near - 0.4);
  };
  let told = COURSE[0][1];
  const course = (dt: number, clock: number) => {
    const at = clock - 0.2;
    if (at < 0) return;
    const just = (when: number) => at > when && at - dt <= when;
    if (!ideal && boxTime < 0) headOn(FAR);
    const now = along(COURSE, at);
    pass(Math.max(0, now - told));
    told = now;
    if (ideal && at < 9) view.at.set(THREE.MathUtils.lerp(view.at.x, ideal[0].x + 0.15, 1 - Math.exp(-dt * 4)), 0, 0);
    if (just(9)) go(SIDE_ON, 6.5);
    if (just(16.5)) go(small ? { ...crownPose(), way: [0.65, 0.12, 0.75], away: 17 } : { ...crownPose(), way: [0.58, 0.12, 0.8], away: fit(9) }, 7.5);
    // Close, and slowly past the small rings as they come away, and then back
    if (just(24.5)) go(small ? { ...crownPose(), away: 23.5 } : { way: [0.34, 0.06, 0.94], up: [0.98, 0.15, 0], away: fit(7.4), at: [0.15, -0.4, 1.2] }, 7);
    if (just(25)) panel.showFacts(true);
    if (just(35)) go(crownPose(), 9);
    orbit = 0.02 + 0.04 * smooth((at - 22) / 4) * (1 - smooth((at - 34) / 8));
    if (at > OVER) finishOpening();
  };
  if (calm) { headOn(FAR); debt = CROWN + NEARLY; go(crownPose(), 0); panel.showFacts(true); panel.showControls(); }

  let fading = 0;
  stage.run((dt, clock) => {
    idle += dt;
    if (opening) course(dt, clock);
    else if (calm) {
      // Everything at once, a little in each picture so that nothing stalls
      if (debt > 0) { const now = Math.min(debt, 0.2); pass(now); debt -= now; } else veiled = false;
    } else {
      const before = boxTime;
      pass(dt * rate());
      if (opposite && !held && (!ideal || ideal[0].x > -2)) { opposite = false; go(crownPose(), 6); }
      const back = BACK[current];
      if (back && !held && before < back[0] && boxTime >= back[0]) go({ ...back[1], away: fit(back[1].away) }, 5);
      // It never runs out: when the water has gone quiet, it begins again
      if (!chosen && idle > 14 && boxTime > 13) {
        if (!fading) bodies.forEach((b) => { b.wanted = 0; b.pace = 0.6; });
        fading += dt;
        if (fading > 1.8) { if (held) { if (current === 'Head on') headOn(FAR); else meet(current); } else fill(current); fading = 0; }
      } else fading = 0;
    }
    bodies.forEach((b, n) => {
      b.ink = calm ? (veiled ? 0 : b.wanted) : b.ink + THREE.MathUtils.clamp(b.wanted - b.ink, -dt * b.pace, dt * b.pace);
      dye.ink(n, b.colour === CRIMSON ? smooth(b.ink) : 0, b.colour === BLUE ? smooth(b.ink) : 0, 1 - smooth((boxTime - 0.2) / 1.6));
    });
    if (going < 1) {
      going = Math.min(1, going + dt / takes);
      const s = smooth(going);
      view.turn.slerpQuaternions(from.turn, turned(to), s);
      view.away = THREE.MathUtils.lerp(from.away, to.away, s);
      view.at.lerpVectors(from.at, axisOf.set(...to.at), s);
    }
    if (!calm && !drawn && current === 'Head on' && (!opening || clock > 16)) round += dt * orbit;
    roundX.setFromAxisAngle(AXIS, round);
    camera.quaternion.copy(view.turn).premultiply(roundX);
    camera.position.set(0, 0, view.away).applyQuaternion(view.turn).add(view.at).applyQuaternion(roundX);
    camera.updateMatrixWorld();
    (dye.look.uSun.value as THREE.Vector3).set(-0.55, 0.72, 0.42).normalize().applyQuaternion(camera.quaternion);
    dye.look.uMiddle.value = view.away;
    dye.look.uCrown.value = water === disc;
    light.uPan.value.set(0.22 * Math.atan2(camera.matrixWorld.elements[8], camera.matrixWorld.elements[10]), 0.1 * camera.matrixWorld.elements[9]);
    light.uLens.value.set(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), 2 * (small ? 0.035 : 0.05), view.away * (water === disc ? 0.8 : 1));
    light.uBlur.value = water === disc && boxTime > 0 ? 0.013 * smooth((boxTime - 1) / 1.5) : 0;
    if (drawn) showAim();
    wait -= dt;
    if (boxTime >= 0 && wait < 0 && !asking) { look(false); wait = 0.4; }

    light.uThick.value = THREE.MathUtils.lerp(DYE.early, current === 'Head on' ? DYE.late : 0.2, smooth((boxTime - 1) / 4.5));
    light.uClock.value = calm ? 0 : clock;
    const [w, h] = [Math.round(size.w * renderer.getPixelRatio()), Math.round(size.h * renderer.getPixelRatio())];
    if (sheets.width !== w || sheets.height !== h) sheets.setSize(w, h);
    renderer.setRenderTarget(sheets);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(dyed, camera);
    renderer.setRenderTarget(null);
  }, () => {
    light.uAspect.value = size.w / size.h;
    camera.fov = 34;
    // A little below the middle, clear of the words
    camera.setViewOffset(size.w, size.h, 0, -(small ? 0.035 : 0.05) * size.h, size.w, size.h);
  });

  return {
    drag(dx, dy, at) {
      if (at && shooting) {
        drawn ??= { a: { x: at.x - dx, y: at.y - dy }, b: at };
        drawn.b = at;
        idle = 0;
        return;
      }
      touched();
      held = true;
      turnBy(dx * 0.006, dy * 0.006);
    },
    tap(x, y) {
      // From the nearer side, towards the place you touched
      const side = x < size.w / 2 ? -1 : 1;
      const b = place(x, y);
      const a = place(x + side * size.w * 0.22, y + size.h * 0.06);
      const shot = aimed(a, b) ?? aimed(b, place(size.w / 2, size.h * 0.55));
      if (shot) { shoot({ ...shot, strength: 4.2 }); say(shot.colour === CRIMSON ? 'A crimson ring. It carries itself along, and everything it passes stirs it.' : 'A blue ring. It carries itself along, and everything it passes stirs it.'); }
    },
    dispose() {
      gone = true;
      container.removeEventListener('pointerup', release);
      container.removeEventListener('pointercancel', release);
      panel.dispose();
      dye.dispose();
      disc.dispose();
      tank?.dispose();
      sheets.dispose();
      curve.dispose();
      piece.dispose();
      stage.dispose();
    },
  };
}
