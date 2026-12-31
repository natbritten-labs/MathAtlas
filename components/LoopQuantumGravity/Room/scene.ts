import * as THREE from 'three';
import { createStage, SCREEN_VERTEX, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { add, cross, dot, norm, normalize, scale, sub, vec, type Vec3 } from '@/lib/loop-quantum-gravity/geometry';
import { CELL_METRES, foldHeight, nearestRings, RING_RADIUS, ringFrame, RINGS, sheetCrossings, shownPlace, type Fold, type Pull, type Shape, type Sheet } from '@/lib/loop-quantum-gravity/weave';
import { createPanel } from './panel';
import { CROSSING_FRAGMENT, CROSSING_VERTEX, MOST_FOLDS, MOST_PULLS, TABLE, WEAVE_FRAGMENT } from './shaders';
import { fact, tellPull, TIMES } from './words';

/** The most stars there is room for */
const MOST_CROSSINGS = 700;
/** How far out the reader can go, in powers of ten as they look */
const FAR = 8.5;
/** From here on out, the counter runs faster than the picture */
const TRUE = 2.5;
/** The bar's length in metres, as a power of ten, at this distance. Up to TRUE it is to scale. */
const metresAt = (out: number) => -34 + out + ((34 - FAR) * Math.max(0, out - TRUE) ** 2) / (FAR - TRUE) ** 2;
/** Shortest fold there is, in cubes */
const SHORTEST = 13;
/** How deep under the surface of the cloth the resting view is */
const DEPTH = 11;
/** The eye looks along a diagonal of the cube, where the weave shows its pattern */
const AXIS = normalize(vec(1, 1, 1));
/** How far the first layer of rings, those that face the eye, stands before the middle of the picture */
const FRONT = 0.3;
/** Below this height no ring is missing: the lowest point of the first layer that is left out */
const WHOLE = 0.02;
/** Half the thickness of the wire, which is only for show: the threads of the theory have none */
const WIRE = 0.04;
const SMALLEST_SHEET = 0.08;
const ONE_HALF = 0.17;

/** A place where a thread near the middle of the picture runs steeply through the sheet, for the opening to look at */
function oneCrossing(): Vec3 {
  const rest = vec(0, -DEPTH, 0);
  let best = { score: -Infinity, at: rest };
  for (const ring of RINGS) for (let i = 0; i < 27; i++) {
    const cube = vec((i % 3) - 1, (Math.floor(i / 3) % 3) - 1 - DEPTH, Math.floor(i / 9) - 1);
    const [u, v] = ringFrame(ring.normal);
    for (let k = 0; k < 24; k++) {
      const [c, s] = [Math.cos((k * Math.PI) / 12), Math.sin((k * Math.PI) / 12)];
      const at = add(add(ring.centre, cube), scale(add(scale(u, c), scale(v, s)), RING_RADIUS));
      const steep = Math.abs(dot(add(scale(u, -s), scale(v, c)), AXIS));
      const d = sub(at, rest);
      const high = dot(d, AXIS);
      const aside = norm(sub(d, scale(AXIS, high)));
      const score = steep - 0.4 * aside - (high > 0.4 || high < 0.1 ? 2 : 0) - (dot(add(ring.centre, sub(cube, rest)), AXIS) > FRONT ? 9 : 0);
      if (score > best.score) best = { score, at };
    }
  }
  return best.at;
}

/** Nearer than among the rings, to look at one crossing */
const CLOSE = -0.42;

/** How far out the opening is, at moments in between moved smoothly */
const JOURNEY: [number, number][] = [
  [0, FAR], [TIMES.fall - 1, FAR - 0.25], [12.7, 2.35], [20.5, 0], [TIMES.steps - 0.4, 0], [TIMES.steps + 2.4, CLOSE], [TIMES.away - 0.6, CLOSE], [TIMES.back - 0.3, 3.1], [TIMES.back + 0.4, 3.1], [TIMES.over + 1, 0],
];
function journey(clock: number): number {
  const i = JOURNEY.findIndex(([at]) => at > clock);
  if (i < 0) return 0;
  const [[t0, a], [t1, b]] = [JOURNEY[i - 1], JOURNEY[i]];
  // Each stretch meets the next at the mean of their speeds, or at rest where the way turns back
  const speed = (k: number) => {
    if (k <= 0 || k >= JOURNEY.length - 1) return 0;
    const before = (JOURNEY[k][1] - JOURNEY[k - 1][1]) / (JOURNEY[k][0] - JOURNEY[k - 1][0]);
    const after = (JOURNEY[k + 1][1] - JOURNEY[k][1]) / (JOURNEY[k + 1][0] - JOURNEY[k][0]);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const span = t1 - t0;
  const s = (clock - t0) / span;
  const [s2, s3] = [s * s, s * s * s];
  return (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * span * speed(i - 1) + (3 * s2 - 2 * s3) * b + (s3 - s2) * span * speed(i);
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > 1.1 * container.clientWidth;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.1, radius: 0.3, threshold: 0.95 }, sharpness: { max: small ? 1.75 : 1.35, min: 0.7 }, glow: 0.35,
  });
  if (!stage) return null;
  const { camera, scene, size } = stage;

  // ---- the eye
  /** Tangent of half the angle of view: wide over the cloth, long among the rings, where it keeps their pattern straight */
  const lensAt = (inside: number) => (tall ? 0.36 : 0.231) + ((tall ? 0.2 : 0.15) - (tall ? 0.36 : 0.231)) * inside;
  let lens = lensAt(1);
  /** Half the height of the picture, in cubes, among the rings */
  const HALF = tall ? 2.45 : 1.8;
  const PITCH = Math.asin(1 / Math.sqrt(3));

  /** The picture's middle lies a little below the screen's, clear of the words */
  const DROP = tall ? 0.1 : 0.12;

  const table = new THREE.Data3DTexture(nearestRings(TABLE), TABLE, TABLE, TABLE);
  table.wrapS = table.wrapT = table.wrapR = THREE.RepeatWrapping;
  table.needsUpdate = true;
  const four = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());
  const three3 = (v: Vec3) => new THREE.Vector3(v.x, v.y, v.z);
  const uniforms = {
    uAspect: { value: 1 }, uTable: { value: table }, uCentres: { value: RINGS.map((r) => three3(r.centre)) }, uNormals: { value: RINGS.map((r) => three3(r.normal)) },
    uFolds: { value: four(MOST_FOLDS) }, uTurns: { value: new Array<number>(MOST_FOLDS).fill(0) }, uFoldCount: { value: 0 }, uSway: { value: 0 },
    uPullCount: { value: 0 }, uPullAt: { value: four(MOST_PULLS) }, uPullBy: { value: four(MOST_PULLS) }, uPullGone: { value: new Array<number>(MOST_PULLS).fill(0) },
    uEye: { value: new THREE.Vector3() }, uView: { value: new THREE.Matrix3() }, uLens: { value: lens }, uPixel: { value: 0.001 }, uSize: { value: 1 },
    uAperture: { value: 0.022 }, uAxis: { value: three3(AXIS) }, uRest: { value: new THREE.Vector3() }, uShown: { value: new THREE.Vector3() }, uFront: { value: 9 }, uInside: { value: 0 }, uWire: { value: WIRE }, uTime: { value: 0 }, uDawn: { value: 1 },
    uSteps: { value: small ? 90 : 100 },
    uSheetAt: { value: new THREE.Vector3() }, uSheetN: { value: new THREE.Vector3() }, uSheetU: { value: new THREE.Vector3() }, uSheetV: { value: new THREE.Vector3() }, uSheetHalf: { value: 1 }, uSheet: { value: 0 },
  };
  const weave = screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX.replace('position.y);', `position.y + ${DROP.toFixed(3)});`), fragmentShader: WEAVE_FRAGMENT, uniforms, depthTest: false, depthWrite: false,
  }));
  scene.add(weave);

  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const places = new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST_CROSSINGS), 4).setUsage(THREE.DynamicDrawUsage);
  quad.setAttribute('aAt', places);
  quad.instanceCount = 0;
  const starry = { ...uniforms, uScale: { value: 1 }, uGain: { value: 0 } };
  const stars = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    vertexShader: CROSSING_VERTEX, fragmentShader: CROSSING_FRAGMENT, uniforms: starry, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  stars.frustumCulled = false;
  stars.renderOrder = 1;
  scene.add(stars);

  // ---- where things are
  let clock = 0;
  let out = calm ? 0 : FAR;
  let outWanted: number | null = null;
  let eye = vec(0, 0, 0);
  let [right, up, back] = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)];
  let focus = vec(0, 0, 0);
  const ONE = oneCrossing();
  const shape: Shape = { folds: [], sway: 0, pulls: [] };

  const foldsAt = (distance: number, time: number): Fold[] => {
    const seen = Math.max(distance, 9);
    const folds: Fold[] = [];
    const first = Math.max(0, Math.floor(Math.log2((0.07 * seen) / SHORTEST)));
    for (let k = first; folds.length < MOST_FOLDS; k++) {
      const long = SHORTEST * 2 ** k;
      const q = long / seen;
      if (q > 4.8) break;
      const much = smooth((q - 0.07) / 0.2) * (1 - smooth((q - 1.8) / 3));
      if (much > 0) folds.push({ wave: (2 * Math.PI) / long, height: (0.028 + 0.022 * smooth((distance - 12) / 40)) * long * much * (0.75 + 0.6 * Math.exp(-q)), turn: 1.0 + 0.34 * Math.sin(2.1 * k), phase: 1.9 * k + 0.9 + (k % 2 ? 0.16 : -0.21) * time });
    }
    return folds;
  };

  /** 0 to 1: the eye turns to one crossing and comes close */
  let close = 0;
  const look = (time: number) => {
    const inside = 1 - smooth(out / 1.15);
    lens = lensAt(inside);
    const distance = (HALF * 10 ** out) / lens;
    shape.folds = foldsAt((HALF * 10 ** out) / 0.231, time);
    shape.sway = 0.3 * time;
    // It only drifts a little about the diagonal
    const pitch = PITCH + 0.022 * Math.sin(0.11 * time + 1);
    const yaw = Math.PI / 4 + 0.035 * Math.sin(0.083 * time);
    const rest = vec(0, -DEPTH * inside, 0);
    focus = vec(0, foldHeight(shape.folds, 0, 0) + rest.y, 0);
    uniforms.uRest.value.set(0, rest.y, 0);
    uniforms.uShown.value.set(0, focus.y, 0);
    uniforms.uFront.value = FRONT + 1.2 * distance * (1 - inside);
    uniforms.uInside.value = smooth((inside - 0.35) / 0.6);
    if (close > 0) focus = add(focus, scale(sub(shownPlace(shape, ONE), focus), close));
    back = vec(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    right = normalize(cross(vec(0, 1, 0), back));
    up = cross(back, right);
    eye = add(focus, scale(back, distance));
    uniforms.uSize.value = distance;
    uniforms.uLens.value = lens;
    uniforms.uPixel.value = (2 * lens) / stage.rows;
    uniforms.uEye.value.set(eye.x, eye.y, eye.z);
    uniforms.uView.value.set(right.x, up.x, back.x, right.y, up.y, back.y, right.z, up.z, back.z);
    camera.position.copy(uniforms.uEye.value);
    camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(three3(right), three3(up), three3(back)));
    camera.near = 0.2;
    camera.far = 90;
    camera.fov = (Math.atan(lens) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = DROP;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  };
  /** The place under a point of the screen, as far off as the middle of the picture */
  const under = (x: number, y: number): Vec3 => {
    const sx = ((2 * x) / size.w - 1) * camera.aspect * lens;
    const sy = (1 - (2 * y) / size.h + DROP) * lens;
    return add(focus, scale(add(scale(right, sx), scale(up, sy)), (HALF * 10 ** out) / lens));
  };

  // ---- the sheet of light, whose place is kept relative to the focus
  const ROOM = tall ? 1.0 : 1.7;
  const REST = tall ? 0.8 : 1.15;
  const halfOf = (share: number) => SMALLEST_SHEET + (ROOM - SMALLEST_SHEET) * share;
  const shareOf = (half: number) => (half - SMALLEST_SHEET) / (ROOM - SMALLEST_SHEET);
  const TILT = 0.5;
  const sheet: Sheet & { place: Vec3; wanted: Vec3; tilt: number; tiltWanted: number; halfWanted: number } = {
    centre: vec(0, 0, 0), normal: vec(0, 1, 0), u: vec(1, 0, 0), v: vec(0, 0, 1), half: REST,
    place: vec(0, 0, 0), wanted: vec(0, 0, 0), tilt: TILT, tiltWanted: TILT, halfWanted: REST,
  };
  /** The sheet rests a little low, clear of the words */
  const HANG = vec(0, tall ? 0 : -0.12, 0);
  let light = 0;
  const born = new Map<string, number>();
  let crossings = 0;

  const turnSheet = (time: number) => {
    const tilt = sheet.tilt + (calm ? 0 : 0.03 * Math.sin(0.23 * time));
    // Its lower edge comes towards the eye
    const [across, rise] = [vec(Math.SQRT1_2, 0, -Math.SQRT1_2), vec(-1 / Math.sqrt(6), 2 / Math.sqrt(6), -1 / Math.sqrt(6))];
    const [c, s] = [Math.cos(0.2), Math.sin(0.2)];
    sheet.u = sub(scale(across, c), scale(rise, s));
    sheet.v = sub(scale(add(scale(across, s), scale(rise, c)), Math.cos(tilt)), scale(AXIS, Math.sin(tilt)));
    sheet.normal = cross(sheet.u, sheet.v);
  };
  /** The sheet stays as deep as the weave is whole: further out, some rings are left out of the picture */
  const keepIn = (centre: Vec3, middle: Vec3) => {
    const reach = sheet.half * (Math.abs(dot(sheet.u, AXIS)) + Math.abs(dot(sheet.v, AXIS)));
    return sub(centre, scale(AXIS, Math.max(0, dot(sub(centre, middle), AXIS) + reach - WHOLE)));
  };

  const cutSheet = () => {
    // Only what is in the picture counts: a pull can bring rings through the sheet that are left out of it
    const front = uniforms.uFront.value + 0.1 + dot(vec(0, uniforms.uRest.value.y, 0), AXIS);
    const found = light > 0.02 ? sheetCrossings(shape, sheet).filter(({ ring }) => dot(ring, AXIS) < front) : [];
    const old = new Map(born);
    born.clear();
    crossings = found.length;
    quad.instanceCount = Math.min(MOST_CROSSINGS, found.length);
    found.slice(0, MOST_CROSSINGS).forEach(({ key, at }, i) => {
      const since = old.get(key) ?? clock;
      born.set(key, since);
      places.setXYZW(i, at.x, at.y, at.z, calm ? 9 : clock - since);
    });
    places.needsUpdate = true;
    starry.uGain.value = light;
    starry.uScale.value = size.h / (2 * lens);
  };

  // ---- pulling
  interface Held extends Pull { free: number | null; from: Vec3; strength: number }
  let pulls: Held[] = [];
  let held: Held | null = null;
  let countBefore = 0;
  let countPulled = 0;
  let toSay: { at: number; line: () => string } | null = null;
  const longest = tall ? 0.75 : 1;
  const grab = (at: Vec3): Held => {
    const pull: Held = { at, from: at, by: vec(0, 0, 0), hold: 1, ripple: 0, gone: 0, free: null, strength: 1 };
    pulls = [...pulls.slice(-(MOST_PULLS - 1)), pull];
    return pull;
  };
  const letGo = () => {
    if (!held) return;
    held.free = clock;
    held = null;
    if (light > 0.5) { const [a, b] = [countBefore, countPulled]; toSay = { at: clock + (calm ? 0 : 0.7), line: () => tellPull(a, b) }; }
  };
  const swing = () => {
    pulls = pulls.filter((p) => {
      if (p.free === null) return true;
      const t = clock - p.free;
      p.hold = Math.exp(-2.1 * t) * Math.cos(8.5 * t);
      p.ripple = 0.17 * smooth(t / 0.25) * Math.exp(-0.75 * t);
      p.gone = 2.7 * t;
      return !calm && t < 6;
    });
    shape.pulls = pulls;
  };
  container.addEventListener('pointerup', letGo);
  container.addEventListener('pointercancel', letGo);

  const barCubes = 1e-34 / CELL_METRES;
  const panel = createPanel(container, tall, (barCubes * container.clientHeight) / (2 * HALF), {
    size(share) { sheet.halfWanted = halfOf(share); },
    distance(share) { outWanted = FAR * share; },
  });
  if (calm) { panel.showRead(); panel.showControls(); }
  let shown = false;
  let told = 0;

  const ease = (dt: number, rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
  stage.run((dt, time) => {
    clock = time;
    const still = calm ? 0 : clock;
    if (outWanted !== null) out += (outWanted - out) * ease(dt, 2.2);
    else if (!calm) out = journey(Math.max(0, clock));
    const opening = !calm && clock < TIMES.over && outWanted === null;
    close = opening ? smooth((clock - TIMES.steps + 0.4) / 2.8) * (1 - smooth((out - 0.3) / 0.6)) : 0;
    if (clock > TIMES.back) close = 0;
    look(calm ? 6 : clock);
    swing();
    pulls.forEach((p, i) => {
      uniforms.uPullAt.value[i].set(p.at.x, p.at.y, p.at.z, p.hold);
      uniforms.uPullBy.value[i].set(p.by.x, p.by.y, p.by.z, p.ripple);
      uniforms.uPullGone.value[i] = p.gone;
    });
    uniforms.uPullCount.value = pulls.length;
    shape.folds.forEach((f, i) => {
      uniforms.uFolds.value[i].set(Math.cos(f.turn) * f.wave, Math.sin(f.turn) * f.wave, f.height, f.phase);
      uniforms.uTurns.value[i] = f.turn;
    });
    uniforms.uFoldCount.value = shape.folds.length;
    uniforms.uSway.value = shape.sway;

    // The sheet comes in from behind, goes through the rings and stays
    const near = 1 - smooth((out - 0.25) / 0.6);
    light = near * (calm ? 1 : smooth((clock - TIMES.sheet) / 1.6));
    sheet.tilt += (sheet.tiltWanted - sheet.tilt) * ease(dt, 4);
    turnSheet(still);
    if (opening) {
      const come = 1 - smooth((clock - TIMES.sheet) / 6);
      sheet.place = scale(sheet.normal, -1.5 * come);
      sheet.halfWanted = REST + (ONE_HALF - REST) * close;
      sheet.half = sheet.halfWanted;
    } else {
      sheet.half += (sheet.halfWanted - sheet.half) * ease(dt, 6);
      sheet.place = add(sheet.place, scale(sub(sheet.wanted, sheet.place), ease(dt, 2.6)));
    }
    const drift = calm ? 0 : 0.07 * Math.sin(0.31 * clock);
    const middle = vec(0, uniforms.uShown.value.y, 0);
    const wide = keepIn(add(middle, add(add(sheet.place, HANG), scale(sheet.normal, drift))), middle);
    sheet.centre = close > 0 ? add(wide, scale(sub(shownPlace(shape, ONE), wide), close)) : wide;
    uniforms.uSheetAt.value.set(sheet.centre.x, sheet.centre.y, sheet.centre.z);
    uniforms.uSheetN.value.set(sheet.normal.x, sheet.normal.y, sheet.normal.z);
    uniforms.uSheetU.value.set(sheet.u.x, sheet.u.y, sheet.u.z);
    uniforms.uSheetV.value.set(sheet.v.x, sheet.v.y, sheet.v.z);
    uniforms.uSheetHalf.value = sheet.half;
    uniforms.uSheet.value = light;
    cutSheet();
    if (held) countPulled = crossings;

    uniforms.uTime.value = calm ? 6 : clock;
    uniforms.uDawn.value = calm ? 1 : smooth(clock / 2.4);
    if (!calm && clock > TIMES.fall - 0.6) panel.showRead();
    if (!shown && (calm || clock > TIMES.over)) { shown = true; panel.showControls(); }
    panel.scale(metresAt(out));
    panel.crossings(light > 0.6 ? crossings : null);
    if (opening || outWanted === null || Math.abs(outWanted - out) < 0.01) panel.place(shareOf(sheet.halfWanted), (outWanted ?? out) / FAR);
    if (toSay && clock >= toSay.at) { say(toSay.line()); toSay = null; }
  }, () => { uniforms.uAspect.value = camera.aspect; });

  const ready = () => calm || clock > 20.5;
  return {
    drag(dx, dy, at) {
      if (!ready() || out > 0.8) return;
      if (!at) {
        sheet.tiltWanted = Math.min(1.1, Math.max(-1.1, sheet.tiltWanted - dx * 0.003));
        const along = Math.min(1.6, Math.max(-1.6, dot(sheet.wanted, sheet.normal) + dy * 0.004));
        const now = dot(sheet.wanted, sheet.normal);
        sheet.wanted = add(sheet.wanted, scale(sheet.normal, along - now));
        return;
      }
      if (!held) {
        held = grab(under(at.x - dx, at.y - dy));
        countBefore = crossings;
        toSay = null;
      }
      const by = sub(under(at.x, at.y), held.from);
      const long = norm(by);
      // The further it is pulled, the harder it holds
      held.by = long < 1e-6 ? by : scale(by, (longest * Math.tanh(long / longest)) / long);
      held.at = add(held.from, held.by);
    },
    tap(x, y) {
      if (!ready() || out > 0.8) return;
      const place = under(x, y);
      sheet.wanted = sub(place, add(focus, HANG));
      if (!calm) {
        const pull = grab(place);
        pull.by = scale(normalize(add(up, scale(back, 0.6))), 0.4);
        pull.free = clock;
      }
      const n = told++;
      toSay = { at: clock + (calm ? 0 : 1.2), line: () => fact(n) };
    },
    dispose() {
      container.removeEventListener('pointerup', letGo);
      container.removeEventListener('pointercancel', letGo);
      panel.dispose();
      table.dispose();
      stage.dispose();
    },
  };
}
