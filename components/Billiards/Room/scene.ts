import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import {
  beyond, burst, closingShot, corners, FOCI, hiddenCurve, launch, place, SIZE, steady, travel, type Runner, type Shape,
} from '@/lib/billiards/light-table';
import type { Vec } from '@/lib/billiards/table';
import { createSheet, strip } from './ink';
import { createPanel } from './panel';
import { clothShape, railShape } from './rail';
import {
  BALL, BALL_FRAGMENT, BALL_VERTEX, CLOTH_FRAGMENT, CLOTH_VERTEX, CUE_FRAGMENT, CUE_VERTEX, FLOOR_FRAGMENT, FLOOR_VERTEX, RAIL_FRAGMENT,
  RAIL_VERTEX, SPARK_FRAGMENT, SPARK_VERTEX, TRAIL_FRAGMENT, TRAIL_VERTEX, WALLS_FRAGMENT,
} from './shaders';
import { ABOUT, INVITE, NAMES, TIMES } from './words';

/** Newest strokes drawn at full sharpness, and how many bounces a preview shows */
const STROKES = 240;
const PREVIEW = 7;
const SPARKS = 44;
/** Left alone for this long, the table plays by itself again, and then changes shot this often */
const PATIENCE = 45;
const TURN = 26;

interface Shot { from: Vec; dir: Vec }
interface Act {
  shape: Shape;
  shots: Shot[];
  /** How fast the balls run after a distance, in half table lengths a second */
  pace: (run: number) => number;
  sparks?: boolean;
}

/** Slow enough to watch, then faster and faster, then slow again once `full` has been run */
const swell = (slow: number, watch: number, top: number, full: number) => (run: number) => {
  const fast = Math.min(top, slow * (1 + Math.max(0, run / watch - 1) ** 1.5));
  return run < full ? fast : 2.2 + (fast - 2.2) * Math.exp(-(run - full) / 40);
};
const turned = (t: number): Vec => ({ x: Math.cos(t), y: Math.sin(t) });

const PLAIN = swell(1.5, 3.2, 62, 420);
/** The shots the table plays by itself. The first closes after 233 bounces, so its strokes lie evenly all round. */
const ACTS = {
  ellipse: (): Act => ({ shape: 'ellipse', shots: [closingShot(55, 233, -1.1)], pace: PLAIN }),
  hyperbola: (): Act => ({ shape: 'ellipse', shots: [{ from: { x: 0, y: -SIZE.b }, dir: turned(1.1027459150266843) }], pace: swell(1.7, 2, 70, 330) }),
  foci: (): Act => ({ shape: 'ellipse', shots: burst(SPARKS).map((dir) => ({ from: FOCI[0], dir })), pace: (run) => (run < 4.2 ? 0.95 : 1.5), sparks: true }),
  stadium: (): Act => ({ shape: 'stadium', shots: [0, 0.012].map((e) => ({ from: { x: -0.62, y: -0.2 }, dir: turned(0.62 + e) })), pace: (run) => (run < 520 ? Math.min(66, 2.1 * (1 + Math.max(0, run / 4.5 - 1) ** 1.8)) : 2.2) }),
  circle: (): Act => ({ shape: 'circle', shots: [{ from: { x: 0, y: -SIZE.circle }, dir: turned(0.93) }], pace: PLAIN }),
  close: (): Act => ({ shape: 'ellipse', shots: [closingShot(62, 217, 2.4)], pace: PLAIN }),
};
const ROUND = [ACTS.hyperbola, ACTS.circle, ACTS.close, ACTS.stadium, ACTS.ellipse];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.13, radius: 0.4, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.8 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.up.set(0, 0, 1);
  camera.near = 0.02;
  camera.far = 40;

  const sheet = createSheet(renderer, small ? 1536 : 2048);
  const mix = new THREE.Vector3(1, 0, 0);
  const balls = [new THREE.Vector4(), new THREE.Vector4()];
  const { shape: rail, round } = railShape();
  const uniforms = {
    uMix: { value: mix }, uRound: { value: round }, uLamp: { value: 1 }, uSheet: { value: sheet.texture }, uGain: { value: 1 },
    uBalls: { value: balls }, uPins: { value: 1 }, uFine: { value: 0 },
  };
  const solid = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, extra = {}, options: THREE.ShaderMaterialParameters = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, ...extra }, side: THREE.DoubleSide, ...options }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  solid(new THREE.PlaneGeometry(24, 24).translate(0, 0, -0.85), FLOOR_VERTEX, FLOOR_FRAGMENT);
  solid(new THREE.SphereGeometry(20, 24, 16), FLOOR_VERTEX, WALLS_FRAGMENT);
  solid(clothShape(), CLOTH_VERTEX, CLOTH_FRAGMENT);
  solid(rail, RAIL_VERTEX, RAIL_FRAGMENT);
  const spheres = balls.map((_, i) => {
    const own = { uAt: { value: new THREE.Vector3() }, uThere: { value: 0 }, uTint: { value: i ? new THREE.Color(0.16, 0.36, 0.86) : new THREE.Color(0.86, 0.76, 0.60) } };
    const mesh = solid(new THREE.SphereGeometry(1, 40, 28), BALL_VERTEX, BALL_FRAGMENT, own, { transparent: true, side: THREE.FrontSide });
    mesh.renderOrder = 3;
    return { mesh, own };
  });

  // ---- newest strokes and the preview
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
  const trailShape = strip();
  const ends = new THREE.InstancedBufferAttribute(new Float32Array((STROKES + PREVIEW) * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const inks = new THREE.InstancedBufferAttribute(new Float32Array((STROKES + PREVIEW) * 2), 2).setUsage(THREE.DynamicDrawUsage);
  trailShape.setAttribute('aEnds', ends);
  trailShape.setAttribute('aInk', inks);
  trailShape.instanceCount = STROKES + PREVIEW;
  const trail = { uScreen: { value: new THREE.Vector2() }, uWide: { value: 1 }, uRun: { value: 0 }, uTail: { value: 1 }, uHot: { value: 1 }, uAim: { value: 0 } };
  solid(trailShape, TRAIL_VERTEX, TRAIL_FRAGMENT, trail, glow).renderOrder = 1;

  const sparkShape = new THREE.BufferGeometry();
  const spots = new THREE.BufferAttribute(new Float32Array(SPARKS * 2), 2).setUsage(THREE.DynamicDrawUsage);
  sparkShape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
  sparkShape.setAttribute('aAt', spots);
  const spark = { uSize: { value: 1 }, uThere: { value: 0 } };
  const sparks = new THREE.Points(sparkShape, new THREE.ShaderMaterial({ vertexShader: SPARK_VERTEX, fragmentShader: SPARK_FRAGMENT, uniforms: spark, ...glow }));
  sparks.frustumCulled = false;
  sparks.renderOrder = 2;
  scene.add(sparks);

  // The cue points along +x, with its tip at the origin
  const stick = { uThere: { value: 0 } };
  const cue = solid(new THREE.CylinderGeometry(0.0055, 0.0145, 1.35, 20, 1).rotateZ(-Math.PI / 2).translate(-0.675, 0, 0), CUE_VERTEX, CUE_FRAGMENT, stick, { transparent: true, side: THREE.FrontSide });
  cue.renderOrder = 4;

  // ---- the balls that are running
  let act: Act | null = null;
  let runners: Runner[] = [];
  let slots: number[] = []; // where each ball's present stroke is kept
  let nextSlot = 0;
  let run = 0;
  let pace = 0;
  let there = 0;            // how much of the balls can be seen
  const forget = () => { ends.array.fill(0, 0, STROKES * 4); ends.needsUpdate = true; nextSlot = 0; };
  const begin = (r: Runner, i: number) => {
    slots[i] = nextSlot;
    nextSlot = (nextSlot + 1) % STROKES;
    const p = place(r);
    ends.setXYZW(slots[i], p.x, p.y, p.x, p.y);
    inks.setXY(slots[i], run, act?.sparks ? 0 : i);
  };
  const start = (a: Act) => {
    act = a;
    run = 0;
    trail.uRun.value = 0;
    forget();
    runners = a.shots.map(({ from, dir }) => launch(a.shape, from, dir));
    slots = [];
    runners.forEach(begin);
    inks.needsUpdate = true;
  };
  const roll = (distance: number) => {
    runners.forEach((r, i) => {
      let gone = run;
      travel(r, distance, (p, q, fresh) => {
        sheet.lay(p, q, act!.sparks ? 0 : i);
        if (fresh) {
          slots[i] = nextSlot;
          nextSlot = (nextSlot + 1) % STROKES;
          ends.setXY(slots[i], p.x, p.y);
          inks.setXY(slots[i], gone, act!.sparks ? 0 : i);
        }
        gone += Math.hypot(q.x - p.x, q.y - p.y);
        ends.setZ(slots[i], q.x);
        ends.setW(slots[i], q.y);
      });
    });
    run += distance;
    sheet.age(distance * (act!.sparks ? 4 : 1));
    ends.needsUpdate = inks.needsUpdate = true;
  };

  // ---- changing over: the light goes out, the rail takes its new shape, and the next shot begins
  let waiting: Act | null = null;
  let wait = 0;
  let shape: Shape = 'ellipse';
  const change = (a: Act) => {
    waiting = a;
    wait = a.shape === shape ? 0.8 : 1.7;
    shape = a.shape;
    panel.mark(shape);
  };
  const share = (s: Shape) => (s === shape ? 1 : 0);

  // ---- where the eye is
  /** Which way is up the screen: across the table on a wide one, along it on a tall one */
  const up = small ? 0 : Math.PI / 2;
  const high = small ? 1.18 : 1.02;
  /** The cushion where the first bounce happens, seen from close by */
  const first = closingShot(55, 233, small ? 0.42 : 1.42);
  const fits: Record<Shape, { far: number; shift: number }> = { ellipse: { far: 3, shift: 0 }, circle: { far: 3, shift: 0 }, stadium: { far: 3, shift: 0 } };
  const aim = new THREE.Vector3();
  const seat = (round_: number, lift: number, far: number) => {
    camera.position.set(aim.x - Math.cos(round_) * Math.cos(lift) * far, aim.y - Math.sin(round_) * Math.cos(lift) * far, aim.z + Math.sin(lift) * far);
    camera.lookAt(aim);
  };
  const fit = () => {
    const box = small ? { top: 0.235, bottom: 0.80, wide: 0.93 } : { top: 0.225, bottom: 0.955, wide: 0.9 };
    const spot = new THREE.Vector3();
    camera.clearViewOffset();
    for (const s of ['ellipse', 'circle', 'stadium'] as Shape[]) {
      let far = 3;
      let [low, top] = [0, 0];
      for (let k = 0; k < 8; k++) {
        aim.set(0, 0, 0);
        seat(up, high, far);
        camera.updateMatrixWorld();
        let across = 0;
        [low, top] = [1e9, -1e9];
        for (let i = 0; i < 64; i++) {
          const t = (i / 64) * 2 * Math.PI;
          const [w, h] = s === 'circle' ? [SIZE.circle, SIZE.circle] : [SIZE.a, SIZE.b];
          spot.set((w + 0.26) * Math.cos(t), (h + 0.26) * Math.sin(t), -0.05).project(camera);
          across = Math.max(across, Math.abs(spot.x));
          low = Math.min(low, spot.y);
          top = Math.max(top, spot.y);
        }
        far *= Math.max(across / box.wide, (top - low) / (2 * (box.bottom - box.top)));
      }
      const middle = 1 - (box.top + box.bottom);
      fits[s] = { far, shift: ((low + top) / 2 - middle) / 2 };
    }
  };
  const pose = (out: number, sway: number) => {
    const m = [mix.x, mix.y, mix.z];
    const all = (k: 'far' | 'shift') => (['ellipse', 'circle', 'stadium'] as Shape[]).reduce((sum, s, i) => sum + m[i] * fits[s][k], 0);
    const near = small ? 0.95 : 0.86;
    const e = smooth(out);
    aim.set(first.from.x, first.from.y, 0.02).multiplyScalar(0.94);
    // The eye follows the first ball a little
    if (runners.length === 1 && e < 1) { const p = place(runners[0]); aim.x += (p.x - aim.x) * 0.6; aim.y += (p.y - aim.y) * 0.6; }
    aim.multiplyScalar(1 - e);
    seat(up + sway + (1 - e) * (small ? 0.12 : 0.22), 0.20 + (high - 0.20) * e, near * (all('far') / near) ** e);
    // In the close view the cushion sits below the words
    const shift = all('shift') * e + (1 - e) * (small ? 0.10 : 0.13);
    camera.setViewOffset(size.w, size.h, 0, -shift * size.h, size.w, size.h);
    camera.updateMatrixWorld();
  };

  // ---- aiming
  let aiming: { from: Vec; dir: Vec; pull: number; keys: boolean } | null = null;
  let struck: { from: Vec; dir: Vec; time: number; pull: number } | null = null;
  let clock = 0;
  let free = calm;    // the opening is over, or the visitor has taken the ball
  let touched = -1e3;
  let played = 0;
  let turn = 0;
  const said: Partial<Record<string, number>> = {};
  const describe = (s: Shape, shot: Shot) => {
    const kind = hiddenCurve(s, shot.from, shot.dir);
    panel.tell(NAMES[kind]);
    return kind;
  };
  const takeOver = () => {
    if (!free) { free = true; panel.show(); }
    touched = clock;
    waiting = null;
    mix.set(share('ellipse'), share('circle'), share('stadium'));
  };
  /** Where the ball is now, or a good place for it if there are many or it lies on the wall */
  const rest = (): Vec => {
    return runners.length && runners.length < 3 ? inside(place(runners[0])) : { x: -0.45, y: -0.15 };
  };
  const inside = (p: Vec): Vec => {
    const k = beyond(shape, p);
    return k > -0.03 ? { x: p.x * 0.96, y: p.y * 0.96 } : p;
  };
  const preview = () => {
    if (!aiming) return;
    const points = corners(shape, aiming.from, aiming.dir, PREVIEW);
    let gone = 0;
    for (let i = 0; i < PREVIEW; i++) {
      const [p, q] = [points[i], points[i + 1]];
      ends.setXYZW(STROKES + i, p.x, p.y, q.x, q.y);
      inks.setXY(STROKES + i, gone, 2);
      gone += Math.hypot(q.x - p.x, q.y - p.y);
    }
    ends.needsUpdate = inks.needsUpdate = true;
    describe(shape, aiming);
  };
  const shoot = (from: Vec, dir: Vec, pull: number) => {
    const kind = describe(shape, { from, dir });
    const lines = ABOUT[kind];
    const n = said[kind] ?? 0;
    said[kind] = n + 1;
    say(lines[n % lines.length]);
    struck = { from, dir, time: clock, pull };
    aiming = null;
    touched = clock;
    const next: Act = { shape, shots: [{ from, dir }], pace: PLAIN };
    if (calm) { finish(next); return; }
    act = null;
    waiting = next;
    wait = sheet.light > 2 ? 0.3 : 0.12;
  };

  /** Run a shot through at once, for the still picture */
  const finish = (a: Act) => {
    sheet.clear();
    start(a);
    // In lengths, so that older strokes have had time to deepen in colour
    for (let i = 0; i < 40; i++) { roll((a.sparks ? 4 : 424) / 40); sheet.develop(); }
    pace = 0;
  };

  const panel = createPanel(container, small, (s) => {
    takeOver();
    aiming = null;
    change(ACTS[s]());
    describe(s, waiting!.shots[0]);
    say(ABOUT[hiddenCurve(s, waiting!.shots[0].from, waiting!.shots[0].dir)][0]);
    if (calm) { finish(waiting!); mix.set(share('ellipse'), share('circle'), share('stadium')); waiting = null; }
  });
  panel.mark('ellipse');

  // ---- the opening, one act after another
  const opening: { at: number; act: () => Act }[] = [
    { at: TIMES.gap - 0.4, act: ACTS.hyperbola },
    { at: TIMES.foci - 0.4, act: ACTS.foci },
    { at: TIMES.stadium - 1.2, act: ACTS.stadium },
    { at: TIMES.over - 1.2, act: ACTS.ellipse },
  ];
  if (calm) { finish(ACTS.ellipse()); describe('ellipse', ACTS.ellipse().shots[0]); panel.show(); }
  else {
    // The first ball starts short of the cushion, so that its first bounce is seen from close by
    const n = { x: first.from.x / SIZE.a ** 2, y: first.from.y / SIZE.b ** 2 };
    const k = (2 * (first.dir.x * n.x + first.dir.y * n.y)) / (n.x ** 2 + n.y ** 2);
    const inward = { x: first.dir.x - k * n.x, y: first.dir.y - k * n.y };
    const lead = Math.min(0.62, 0.85 * launch('ellipse', first.from, { x: -inward.x, y: -inward.y }).length);
    const from = { x: first.from.x - inward.x * lead, y: first.from.y - inward.y * lead };
    start({ shape: 'ellipse', shots: [{ from, dir: inward }], pace: (r) => (r < 1.6 ? 0.27 : Math.min(60, 0.27 + (r - 1.6) ** 1.35 * 1.1)) });
  }

  let out = calm ? 1 : 0;
  let gain = 1;
  let dim = 1;
  const flat = new THREE.Vector2();
  stage.run((dt, time) => {
    clock = time;
    if (!calm && !free) {
      const next = opening[0];
      if (next && clock > next.at) { opening.shift(); change(next.act()); }
      if (!opening.length && !waiting) { free = true; played = clock; panel.show(); describe(shape, act!.shots[0]); }
    } else if (!calm && !aiming && !waiting && clock - touched > PATIENCE && clock - played > TURN) {
      played = clock;
      const next = ROUND[turn++ % ROUND.length]();
      change(next);
      const kind = describe(next.shape, next.shots[0]);
      say(touched < 0 || turn % 3 ? INVITE : ABOUT[kind][0]);
    }

    // The light goes out while the next shot waits, or while an aim is taken
    if (waiting) {
      wait -= dt;
      sheet.wipe(Math.exp(-dt * (struck ? 14 : 5)));
      const e = 1 - Math.exp(-dt * 4.2);
      mix.lerp(new THREE.Vector3(share('ellipse'), share('circle'), share('stadium')), e);
      if (wait < 0) {
        mix.set(share('ellipse'), share('circle'), share('stadium'));
        sheet.clear();
        start(waiting);
        waiting = null;
      }
    } else if (aiming) sheet.wipe(Math.exp(-dt * 3));
    const leaving = waiting !== null && !struck;
    if (act && !aiming && !calm) {
      const want = act.pace(run);
      pace += (want - pace) * Math.min(1, dt * 6);
      if (!leaving) roll(pace * dt);
    } else if (aiming || waiting) pace = 0;
    sheet.develop();

    // The more light there is, the less of it the eye lets in, and the lower the lamp is turned
    const crowd = sheet.light / 100;
    const e = calm ? 1 : Math.min(1, dt * 3);
    gain += (((shape === 'stadium' ? 1.35 : 0.95) / (1 + 0.42 * crowd)) - gain) * e;
    dim += ((aiming ? 0.95 : 1 - 0.6 * smooth(crowd / 2.2)) - dim) * e;
    uniforms.uGain.value = gain;
    uniforms.uLamp.value = dim * (calm ? 1 : smooth(clock / 2.2));
    uniforms.uPins.value = mix.x ** 4;

    const target = calm || free || clock > 6.2 ? 1 : 0;
    out += (target - out) * (calm ? 1 : 0);
    if (!calm && target) out = Math.min(1, out + dt / (free && touched > 0 ? 2.2 : 6.5));
    pose(out, calm ? 0 : 0.035 * Math.sin(clock * 0.13) * out);
    uniforms.uFine.value = 1 - smooth((out - 0.05) / 0.4);

    // Balls that run too fast to be seen are left as a streak of light
    const seen = aiming ? 1 : leaving ? 0 : struck && waiting ? 1 : 1 / (1 + (pace / 9) ** 3);
    there += (seen - there) * (calm ? 1 : Math.min(1, dt * 9));
    spheres.forEach(({ mesh, own }, i) => {
      const shown = act?.sparks && !aiming ? 0 : i === 0 || (runners.length === 2 && !aiming && !struck) ? there : 0;
      const p = i === 0 && aiming ? aiming.from : i === 0 && struck && waiting ? struck.from : runners[i] ? place(runners[i]) : { x: 0, y: 0 };
      own.uAt.value.set(p.x, p.y, BALL);
      own.uThere.value = shown;
      mesh.visible = shown > 0.01;
      balls[i].set(p.x, p.y, 0, shown);
    });
    // Sparks that have drawn together on the long axis would blind the eye
    const apart = 1 - smooth((run - 2.4) / 1.6);
    spark.uThere.value = act?.sparks && !aiming ? there * (0.12 + 0.88 * apart) : 0;
    sparks.visible = spark.uThere.value > 0.01;
    if (sparks.visible) { runners.forEach((r, i) => { const p = place(r); spots.setXY(i, p.x, p.y); }); spots.needsUpdate = true; }

    // The cue is drawn back, strikes, and is taken away
    const from = aiming ?? struck;
    const since = struck ? clock - struck.time : 0;
    if (aiming) stick.uThere.value += (1 - stick.uThere.value) * Math.min(1, dt * 12);
    else if (struck) stick.uThere.value = 1 - smooth((since - 0.12) / 0.45);
    cue.visible = from !== null && stick.uThere.value > 0.01 && !calm;
    if (from) {
      const away = aiming ? 0.03 + Math.min(0.32, from.pull * 0.4) : (0.03 + Math.min(0.32, from.pull * 0.4)) * (1 - smooth(since / 0.1)) + smooth((since - 0.12) / 0.45) * 0.25;
      const lift = 0.10;
      cue.position.set(from.from.x - from.dir.x * (BALL + away), from.from.y - from.dir.y * (BALL + away), BALL + away * lift);
      cue.rotation.set(0, lift, Math.atan2(from.dir.y, from.dir.x), 'ZYX');
    }
    if (struck && since > 0.7) struck = null;

    trail.uRun.value = run;
    trail.uTail.value = 0.12 + pace * 0.11;
    trail.uHot.value = calm || waiting || aiming ? 0 : act?.sparks ? 0.5 * apart + 0.02 : 1.25 / (1 + pace / 25);
    trail.uAim.value += ((aiming ? 1 : 0) - trail.uAim.value) * (calm ? 1 : Math.min(1, dt * 14));
    renderer.getDrawingBufferSize(flat);
    trail.uScreen.value.copy(flat).multiplyScalar(0.5);
    const pixels = flat.y / (2 * Math.tan((camera.fov * Math.PI) / 360));
    trail.uWide.value = 0.0011 * pixels;
    spark.uSize.value = 0.075 * pixels;
  }, () => {
    camera.fov = small ? 40 : 34;
    camera.updateProjectionMatrix();
    fit();
  });

  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const spot = new THREE.Vector3();
  const onCloth = (x: number, y: number): Vec | null => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    return ray.ray.intersectPlane(floor, spot) && { x: spot.x, y: spot.y };
  };
  const take = (keys: boolean) => {
    if (aiming) { aiming.keys = keys; return aiming; }
    const from = waiting && struck ? struck.from : rest();
    const dir = runners.length === 1 && !act?.sparks ? runners[0].dir : turned(0.5);
    takeOver();
    struck = null;
    aiming = { from, dir, pull: 0.15, keys };
    say(keys ? 'Left and right turn the aim, up and down move the ball, and Enter shoots.' : 'Let go to shoot. The dots show the first few bounces.');
    return aiming;
  };
  let moved = 0; // sideways, since the finger came down
  const release = () => {
    moved = 0;
    if (!aiming || aiming.keys) return;
    if (aiming.pull > 0.04 || calm || !act) shoot(aiming.from, aiming.dir, aiming.pull);
    else aiming = null;
  };
  /** The browser took the finger to scroll the page: go on as before */
  const drop = () => {
    moved = 0;
    if (!aiming || aiming.keys) return;
    if (calm || !act) shoot(aiming.from, aiming.dir, aiming.pull);
    else aiming = null;
  };
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', drop);

  return {
    drag(dx, dy, at) {
      // A swipe that only scrolls the page barely moves sideways, and leaves the ball alone
      moved += Math.abs(dx) + Math.abs(dy);
      if (at && moved < 10 && !aiming) return;
      const a = take(!at);
      touched = clock;
      if (at) {
        const p = onCloth(at.x, at.y);
        if (!p) return;
        const back_ = { x: a.from.x - p.x, y: a.from.y - p.y };
        a.pull = Math.hypot(back_.x, back_.y);
        if (a.pull > 0.02) a.dir = steady(shape, a.from, back_);
      } else if (dx) {
        const t = Math.atan2(a.dir.y, a.dir.x) + dx * 0.0012;
        a.dir = turned(t);
      } else {
        const p = { x: a.from.x + dy * 0.0015, y: a.from.y };
        if (beyond(shape, p) < -0.03) a.from = p;
      }
      preview();
    },
    tap(x, y) {
      if (aiming?.keys) { shoot(aiming.from, aiming.dir, 0.2); return; }
      const p = onCloth(x, y);
      if (!p || beyond(shape, p) > 0.02) {
        say(p && beyond(shape, p) < 0.45 ? 'The rail. A ball leaves it at the angle it came in at, and that is the only rule here.' : INVITE);
        return;
      }
      const from = waiting && struck ? struck.from : rest();
      const dir = { x: p.x - from.x, y: p.y - from.y };
      if (Math.hypot(dir.x, dir.y) < 0.05) { say('Here is the ball. Drag back from it and let go to shoot.'); return; }
      takeOver();
      shoot(from, steady(shape, from, dir), 0.2);
    },
    dispose() {
      container.removeEventListener('pointerup', release);
      container.removeEventListener('pointercancel', drop);
      panel.dispose();
      sheet.dispose();
      stage.dispose();
    },
  };
}
