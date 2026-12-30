import * as THREE from 'three';
import { createStage, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { atRest, chase, evenRings, evenSpokes, type Carried } from '@/lib/electromagnetism/threads';
import type { V3 } from '@/lib/electromagnetism/vec';
import { CHARGE_FRAGMENT, CHARGE_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX } from './shaders';

/** Lengths are in units that light crosses in one unit of time */
const STEP = 0.0125;
/** How far out the lines are drawn */
const REACH = 19;
const COLUMNS = Math.ceil(REACH / STEP) + 16;
const ROWS = 7;
/** What is left of an old wave after each step */
const DYING = Math.exp(-STEP);
/** The invitation, which comes back when the charge has been left alone */
const INVITE = 'Drag the charge to send out waves of your own, or tap to change how it moves.';

/** The opening, in seconds: one sudden move and another back, then shaking, then round and round */
const JERK = 5;
const BACK = 8;
const SHAKE = 10.5;
const CIRCLE = 20;
const OVER = 4;
/** Left alone for this long, the charge starts to move by itself again */
const PATIENCE = 7;

const UP = new THREE.Vector3(0, 1, 0);

type Motion = 'still' | 'shake' | 'circle' | 'hand';
/** Where the eye goes, how fast time runs (in units for each second of watching), and how stiffly the charge is held,
 * how bright its waves are drawn, and the speed it stays below, as a part of the speed of light.
 * `quiet` is how much of the lines to show between waves, and `cut` how weak a wave to leave out. */
const VIEWS: Record<Motion, { lift: number; far: number; pace: number; grip: number; bright: number; cap: number; quiet: number; cut: number }> = {
  still: { lift: 0.14, far: 11, pace: 2.3, grip: 5, bright: 1.5, cap: 0.9, quiet: 1, cut: 0 },
  shake: { lift: 0.24, far: 12.5, pace: 2.3, grip: 6, bright: 0.95, cap: 0.9, quiet: 1, cut: 0 },
  circle: { lift: 0.52, far: 14, pace: 2.3, grip: 6, bright: 1, cap: 0.9, quiet: 0, cut: 0.5 },
  hand: { lift: 0.2, far: 10.5, pace: 3, grip: 5, bright: 0.4, cap: 0.8, quiet: 0.4, cut: 0.25 },
};
/** What a tap changes to, and what it says */
const AFTER: Record<Motion, [Motion, string]> = {
  still: ['shake', 'Up and down. The waves are strongest to the sides, and none go straight up or straight down.'],
  hand: ['shake', 'Up and down. The waves are strongest to the sides, and none go straight up or straight down.'],
  shake: ['circle', 'Round in a circle. Machines called synchrotrons make X-rays by bending the paths of electrons.'],
  circle: ['still', 'It has stopped. The last wave has left it for good, and travels on without it.'],
};

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.3, radius: 0.55, threshold: 0.6 }, sharpness: { max: 1.75, min: 0.8 }, glow: 0.6,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;

  // ---- the past of the charge, one column for each step, round and round
  const values = new Float32Array(COLUMNS * ROWS * 4);
  const past = new THREE.DataTexture(values, COLUMNS, ROWS, THREE.RGBAFormat, THREE.FloatType);
  past.minFilter = past.magFilter = THREE.NearestFilter;
  let charge: Carried = atRest([0, 0, 0]);
  let steps = 0;
  /** How the waves leaving now are shown. They keep it all the way out, whatever the charge does next. */
  const look = { flat: 0, bright: 0.95, seen: 1, still: 1, quiet: 0, cut: 0, warm: new THREE.Vector3(0, 1, 0) };
  const store = (column: number) => {
    const [a, b, c] = charge.axes;
    const { flat, bright, warm, seen, still, quiet, cut } = look;
    const [x, y, z] = charge.u;
    [[...charge.r, flat], [x, y, z, seen], [...charge.a, bright], [a[0], a[1], a[2], warm.x], [b[0], b[1], b[2], warm.y], [c[0], c[1], c[2], warm.z], [still, quiet, cut, 0]]
      .forEach((row, j) => values.set(row, (j * COLUMNS + column) * 4));
  };
  for (let i = 0; i < COLUMNS; i++) store(i);

  const [rings, around, stride] = small ? [16, 48, 4] : [22, 84, 2];
  const uniforms = {
    uPast: { value: past }, uHead: { value: 0 }, uColumns: { value: COLUMNS }, uStride: { value: stride }, uStep: { value: STEP },
    uAge: { value: 0 }, uMoment: { value: 0 }, uCharge: { value: new THREE.Vector3() },
    uReach: { value: REACH }, uOut: { value: 0 }, uPixel: { value: 1 }, uFar: { value: 1 },
    uQuiet: { value: 0.3 }, uFront: { value: 0.05 }, uBack: { value: 0.08 },
    uSize: { value: 1 }, uSince: { value: 99 }, uScreen: { value: new THREE.Vector2(1, 1) },
  };
  const glow = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending };
  /** A set of lines that start out along `starts`, drawn out to `reach` */
  const bundle = (kind: number, starts: Float32Array, reach: number) => {
    const shape: number[] = [];
    const faces: number[] = [];
    for (let i = 0; i < Math.floor(reach / (STEP * stride)); i++) {
      shape.push(i, -1, 0, i, 1, 0);
      if (i) faces.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    }
    const count = starts.length / 3;
    const lines = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) lines.set([starts[3 * i], starts[3 * i + 1], starts[3 * i + 2], (i * 0.618034) % 1], 4 * i);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(shape, 3));
    geometry.setIndex(faces);
    geometry.setAttribute('aLine', new THREE.InstancedBufferAttribute(lines, 4));
    geometry.instanceCount = count;
    return new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader: THREAD_VERTEX, fragmentShader: THREAD_FRAGMENT, uniforms: { ...uniforms, uKind: { value: kind } }, side: THREE.DoubleSide, ...glow,
    }));
  };
  const silk = bundle(0, evenRings(rings, around), REACH);
  const spokes = bundle(1, evenSpokes(small ? 240 : 420), 9);
  const arms = bundle(2, evenRings(small ? 11 : 15, small ? 48 : 72, 0.32), REACH);
  const point = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: CHARGE_VERTEX, fragmentShader: CHARGE_FRAGMENT, uniforms, ...glow }));
  for (const mesh of [silk, spokes, arms, point]) { mesh.frustumCulled = false; scene.add(mesh); }

  // ---- how it is moved
  let motion: Motion = 'still';
  let phase = 0;
  let home: V3 = [0, 0, 0];
  let steady: V3 = [0, 0, 0];
  const finger = { x: 0, y: 0 };
  const hand = new THREE.Vector3();
  /** Halfway between right and up as you see them, so that a drag either way has a warm and a cool side */
  const slant = new THREE.Vector3(0, 1, 0);
  /** What it will do as soon as it has come to rest, or null */
  let next: Motion | null = null;
  const target = (): V3 => {
    const wide = Math.min(1, phase / 2);
    if (motion === 'shake') return [0, 0.46 * wide * Math.sin(phase), 0];
    if (motion === 'circle') return [0.66 * wide * Math.sin(phase), 0, 0.66 * wide * Math.cos(phase)];
    return motion === 'hand' ? steady : home;
  };
  /** Waves that left before this step belong to an earlier motion, and go dark on their way out */
  let fresh = 0;
  /** The step at which it last began to move */
  let moved = -COLUMNS;
  let wasMoving = false;
  const start = (m: Motion) => {
    motion = m;
    phase = 0;
    next = null;
    if (m !== 'still') fresh = steps;
  };
  const fade = () => {
    // Waves sent by hand cross one another, so they do not last as long either
    const oldest = motion === 'hand' ? Math.max(fresh, steps - 6 / STEP) : fresh;
    for (let step = Math.max(0, steps - COLUMNS + 1); step < oldest; step++) values[(COLUMNS + (step % COLUMNS)) * 4 + 3] *= DYING;
  };
  /**
   * A charge that is carried about comes back with its axes turned (Thomas rotation), and then the lines no longer lie
   * in level rings. So let it settle first. If its lines are askew, stop drawing for a moment and take up a level set:
   * the change leaves as a dark gap between two sets of straight lines.
   */
  const settle = () => {
    const askew = charge.axes[1][1] < 0.9995;
    const calmed = Math.hypot(...charge.v) < 0.03 && Math.hypot(charge.r[0] - home[0], charge.r[1] - home[1], charge.r[2] - home[2]) < 0.05;
    if (next && calmed && askew) look.seen -= STEP / 0.3;
    if (next && calmed && look.seen <= 0) charge = { ...atRest(charge.r), t: charge.t };
    if (next && calmed && !askew) start(next);
    if (!askew || !next) look.seen += STEP / 0.3;
    look.seen = Math.min(1, Math.max(0, look.seen));
  };
  const advance = () => {
    settle();
    phase += STEP * (motion === 'circle' ? 1.7 : 1.6);
    look.flat += ((motion === 'circle' ? 1 : 0) - look.flat) * 0.02;
    look.bright += (VIEWS[motion].bright - look.bright) * 0.05;
    const moving = Math.hypot(...charge.v) > 0.02;
    if (moving && !wasMoving) moved = steps;
    wasMoving = moving;
    look.still += ((motion === 'still' && !moving ? 1 : 0) - look.still) * 0.06;
    look.quiet += ((moving ? VIEWS[motion].quiet : 0) - look.quiet) * 0.06;
    look.cut += (VIEWS[motion].cut - look.cut) * 0.06;
    look.warm.lerp(motion === 'hand' ? slant : UP, 0.03).normalize();
    // The hand arrives in little jumps, and each would leave as a ripple of its own
    steady = steady.map((x, i) => x + (hand.getComponent(i) - x) * 0.08) as V3;
    charge = chase(charge, target(), VIEWS[motion].grip, STEP, VIEWS[motion].cap);
    steps++;
    store(steps % COLUMNS);
    fade();
  };
  const begin = (m: Motion) => { start('still'); home = [0, 0, 0]; next = m; fresh = steps; };

  /** Let `time` go by at once */
  const pass = (time: number) => { for (let i = 0; i < time / STEP; i++) advance(); };

  const eye = { turn: 0.5, lift: 0.1, far: 6, pace: 2.3 };
  const [right, up, ahead] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /** Keep the charge where it can be seen, and give the waves room to spread */
  const hold = () => hand.clampLength(0, 0.27 * eye.far);
  /** The place under the finger, on the plane through the middle that faces the eye */
  const reach = () => {
    const ray = new THREE.Vector3((2 * finger.x) / size.w - 1, 1 - (2 * finger.y) / size.h, 0.5).unproject(camera).sub(camera.position);
    hand.copy(camera.position).addScaledVector(ray, -camera.position.dot(ahead) / ray.dot(ahead));
    hold();
  };
  let owed = 0;    // time that has gone by, but not yet a whole step
  let opening = 0; // which part of the opening is next, or OVER
  let left = 0;    // when it was last touched
  let now = 0;
  let pointing = false;
  if (calm) { opening = OVER; begin('circle'); pass(1.5 * REACH); }

  stage.run((dt, clock) => {
    now = clock;
    if (opening === 0 && now > JERK) { home = [0, 0.8, 0]; opening = 1; }
    if (opening === 1 && now > BACK) { home = [0, 0, 0]; opening = 2; }
    if (opening === 2 && now > SHAKE) { begin('shake'); opening = 3; }
    if (opening === 3 && now > CIRCLE) { begin('circle'); opening = OVER; }
    if (!calm && opening === OVER && (motion === 'hand' || (motion === 'still' && !next)) && now - left > PATIENCE) {
      begin(motion === 'hand' ? 'circle' : 'shake');
      say(INVITE);
    }

    const view = VIEWS[next ?? motion];
    const ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    // Going round, the eye rises and sinks through the arms of the spiral
    const sway = motion === 'circle' && !calm ? 0.22 * Math.sin(now * 0.13) : 0;
    eye.lift += (view.lift + sway - eye.lift) * ease(0.6);
    eye.far += ((opening === 0 ? 7.5 : view.far) - eye.far) * ease(0.6);
    eye.pace += (view.pace - eye.pace) * ease(2);
    if (!calm && motion !== 'hand') eye.turn += dt * (opening < 3 ? 0.09 : 0.035);
    const far = eye.far * Math.max(1, 0.8 / camera.aspect);
    camera.position.set(Math.sin(eye.turn) * Math.cos(eye.lift), Math.sin(eye.lift), Math.cos(eye.turn) * Math.cos(eye.lift)).multiplyScalar(far);
    camera.lookAt(0, 0, 0);
    // The middle of the picture sits a little low, clear of the words
    camera.setViewOffset(size.w, size.h, 0, -size.h * 0.07, size.w, size.h);
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, ahead);
    slant.copy(right).add(up).normalize();
    if (motion === 'hand' && pointing) reach();

    if (!calm) owed += dt * eye.pace;
    while (owed >= STEP) { advance(); owed -= STEP; }
    past.needsUpdate = true;
    // Points on a line keep to the same moments from one picture to the next, so that nothing shimmers
    const head = Math.floor(steps / stride) * stride;
    uniforms.uHead.value = head % COLUMNS;
    uniforms.uMoment.value = (head / stride) % 4096;
    uniforms.uAge.value = (steps - head) * STEP + owed;
    uniforms.uCharge.value.set(...charge.r).addScaledVector(new THREE.Vector3(...charge.v), owed);
    uniforms.uOut.value = calm ? 2 * REACH : 0.5 + clock * 4;
    uniforms.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / stage.rows;
    uniforms.uFar.value = far;
    uniforms.uSince.value = (steps - moved) * STEP;
    uniforms.uSize.value = far * 0.045;
    stage.renderer.getDrawingBufferSize(uniforms.uScreen.value);
    // Leave out a set when none of it would show
    arms.visible = look.flat > 0.01 || steps - fresh < COLUMNS;
    silk.visible = look.flat < 0.99 || steps - fresh < 0.6 * COLUMNS;
    spokes.visible = look.still > 0.01 || steps - fresh < 0.5 * COLUMNS;
  });

  return {
    drag(dx, dy, at) {
      opening = OVER;
      left = now;
      if (motion !== 'hand') {
        start('hand');
        hand.set(...charge.r);
        steady = charge.r;
        say('Your movement runs outwards as a wave, at the speed of light.');
      }
      pointing = Boolean(at);
      if (at) Object.assign(finger, at);
      // Each press of an arrow key is a tug that way
      else { hand.addScaledVector(right, dx * -0.03).addScaledVector(up, dy * 0.045); hold(); }
      // With reduced motion, time only goes by while you drag
      if (calm) { if (at) reach(); pass(at ? 0.1 : 1.5); }
    },
    tap() {
      opening = OVER;
      left = now;
      const [then, words] = AFTER[next ?? motion];
      if (then === 'still') { start('still'); home = charge.r; } else begin(then);
      say(words);
      if (calm) pass(then === 'still' ? 4 : 1.5 * REACH);
    },
    dispose() {
      past.dispose();
      stage.dispose();
    },
  };
}
