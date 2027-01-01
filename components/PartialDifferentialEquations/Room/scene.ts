import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { EYE, type Chameleon } from '@/lib/pdes/chameleon';
import { createPanel } from './panel';
import { branchShape, cones, domes, leafShapes, twigShapes } from './scenery';
import {
  BACK_FRAGMENT, BACK_VERTEX, BALL_FRAGMENT, BALL_VERTEX, BRANCH_FRAGMENT, BRANCH_VERTEX, CONE_FRAGMENT, CONE_VERTEX, DEPTH_FRAGMENT, FLAT_VERTEX, FOLIAGE_FRAGMENT, LEAF_FRAGMENT, LEAF_VERTEX,
  SCALE_FRAGMENT, SCALE_VERTEX, SKIN_FRAGMENT, SKIN_VERTEX,
} from './shaders';
import { createSolver } from './solver';
import { AGAIN, CM, COAT_WORDS, DROPPED, foretold, INVITE, LAWS, measured, SIZE, SPLASH, TIMES, WARMED, WIPED, type Law } from './words';

const FOV = 22;
const SIZE_FIRST = 0.27;
/** Any will do. With this one, upright bands come up on the flank. */
const SEED = 11;
const FLANK = new THREE.Vector3(0.20, 0.02, 0.28);

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const createRoom = (skin: Chameleon) => (container: HTMLElement, { calm, say }: RoomOptions): Room | null => {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.5, threshold: 1.1 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = FOV;
  const solver = createSolver(renderer, skin);

  // ---- the light. On a phone the animal climbs, and the sun turns with it.
  const roll = small ? 0.62 : 0;
  const level = new THREE.Matrix4().makeRotationZ(-roll);
  const lamps = ([[0.50, 0.66, 0.56], [-0.35, 0.05, 1.0], [-0.62, 0.55, -0.56]] as const).map((v) => new THREE.Vector3(...v).normalize());
  const [sun, fill, rim] = lamps.map((v) => v.clone());
  const sunCamera = new THREE.OrthographicCamera(-2.9, 2.9, 2.3, -2.3, 1, 14);
  const sunView = new THREE.Matrix4();
  /** The lights go round with the visitor, so that every side can be seen well */
  const shineFrom = (yaw: number) => {
    const round = new THREE.Matrix4().makeRotationY(yaw).premultiply(level);
    [sun, fill, rim].forEach((v, i) => v.copy(lamps[i]).transformDirection(round));
    sunCamera.position.copy(sun).multiplyScalar(7).add(new THREE.Vector3(0, -0.25, 0));
    sunCamera.lookAt(0, -0.25, 0);
    sunCamera.updateMatrixWorld();
    sunView.multiplyMatrices(sunCamera.projectionMatrix, sunCamera.matrixWorldInverse);
  };
  shineFrom(0);
  const shade = new THREE.WebGLRenderTarget(small ? 1280 : 2048, small ? 1024 : 1624);
  shade.depthTexture = new THREE.DepthTexture(shade.width, shade.height, THREE.UnsignedIntType);

  const foliage = new THREE.WebGLRenderTarget(1024, 640, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping });
  const paint = new THREE.Scene();
  const painter = screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: FOLIAGE_FRAGMENT, uniforms: { uSize: { value: new THREE.Vector2(1024, 640) } }, depthTest: false }));
  paint.add(painter);
  renderer.setRenderTarget(foliage);
  renderer.render(paint, camera);
  renderer.setRenderTarget(null);
  painter.geometry.dispose();
  (painter.material as THREE.Material).dispose();

  const shared = {
    uState: solver.state, uPlace: { value: solver.place }, uWay: { value: solver.way },
    uGaze: { value: [new THREE.Matrix3(), new THREE.Matrix3()] }, uHead: { value: new THREE.Matrix3() }, uBreath: { value: new THREE.Vector2() }, uSway: { value: 0 },
    uSocket: { value: new THREE.Vector4(...EYE.at, EYE.radius) },
    uShow: { value: 1 }, uWarm: { value: 0 }, uScale: { value: new THREE.Vector4() },
    uShade: { value: shade.depthTexture }, uSunView: { value: sunView },
    uSun: { value: sun }, uFill: { value: fill }, uRim: { value: rim }, uEye: { value: new THREE.Vector3() }, uTime: { value: 0 },
    uFoliage: { value: foliage.texture }, uWindow: { value: new THREE.Vector3(0.9, 0, 0) }, uAspect: { value: 1 }, uRoll: { value: 0 },
  };
  const backdrop = screenFiller(new THREE.ShaderMaterial({ vertexShader: BACK_VERTEX, fragmentShader: BACK_FRAGMENT, uniforms: shared, depthWrite: false }));
  backdrop.renderOrder = -1;
  scene.add(backdrop);

  const whole = new THREE.Group();
  const cast = new THREE.Group();
  scene.add(whole);
  const shadows = new THREE.Scene();
  shadows.add(cast);
  const put = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, casts: boolean, side: THREE.Side = THREE.FrontSide) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: shared, vertexShader, fragmentShader, side }));
    mesh.frustumCulled = false;
    whole.add(mesh);
    if (casts) {
      const dark = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: shared, vertexShader, fragmentShader: DEPTH_FRAGMENT, side: THREE.DoubleSide }));
      dark.frustumCulled = false;
      cast.add(dark);
    }
    return mesh;
  };
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.BufferAttribute(skin.points, 3));
  body.setIndex(new THREE.BufferAttribute(skin.triangles, 1));
  put(body, SKIN_VERTEX, SKIN_FRAGMENT, true);
  put(domes(skin.scales, skin.corners, small ? 6 : 8), SCALE_VERTEX, SCALE_FRAGMENT, false);
  put(cones(skin.spines, skin.spineCorners), CONE_VERTEX, CONE_FRAGMENT, true);
  for (const g of [branchShape(), ...twigShapes()]) put(g, BRANCH_VERTEX, BRANCH_FRAGMENT, true);
  put(leafShapes(), LEAF_VERTEX, LEAF_FRAGMENT, true, THREE.DoubleSide);
  const ball = new THREE.SphereGeometry(0.046, 32, 20);
  const balls = [0, 1].map(() => put(ball, BALL_VERTEX, BALL_FRAGMENT, false));

  // ---- the view
  const look = { yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0 };
  const view = { x: 0, y: 0, high: 1 };
  const places = { flank: { x: 0, y: 0, high: 1 }, warm: { x: 0, y: 0, high: 1 }, head: { x: 0, y: 0, high: 1 }, all: { x: 0, y: 0, high: 1 } };
  let middle = 0.5;
  const measure = () => {
    const shape = size.w / size.h;
    const [above, below] = small ? [228, 246] : [size.h * 0.255, 138];
    middle = (above + size.h - below) / 2 / size.h;
    const free = 1 - (above + below) / size.h;
    // How much of the animal must fit, along the screen and up it
    const [wide, tall] = small ? [4.12, 3.75] : [4.55, 1.86];
    places.all.high = Math.max(wide / shape, tall / free);
    Object.assign(places.all, small ? { x: -0.10, y: -0.28 } : { x: -0.07, y: -0.30 });
    const near = small ? 1.15 : 1;
    Object.assign(places.flank, { x: FLANK.x - 0.05, y: FLANK.y, high: 0.44 * near });
    Object.assign(places.warm, { x: FLANK.x, y: FLANK.y + 0.02, high: 0.86 * near });
    Object.assign(places.head, { x: 1.34, y: 0.17, high: 1.78 * near });
  };
  /** Where the opening looks: the flank, a little back for the warm spot, the eye, and then everything */
  const course = (t: number) => {
    const { flank, warm, head, all } = places;
    const legs = [[flank, warm, 4, TIMES.heat + 1], [warm, head, TIMES.two - 1.5, TIMES.two + 2.5], [head, all, TIMES.great - 1, TIMES.turing - 0.5]] as const;
    let now = { ...flank };
    for (const [from, to, a, b] of legs) {
      if (t < a) break;
      const s = smooth((t - a) / (b - a));
      now = { x: mix(from.x, to.x, s), y: mix(from.y, to.y, s), high: from.high * (to.high / from.high) ** s };
      if (to.high > from.high * 1.8) {
        // While the view widens, what it looks at moves with the same share
        const share = (now.high - from.high) / (to.high - from.high);
        now.x = mix(from.x, to.x, share);
        now.y = mix(from.y, to.y, share);
      }
    }
    if (t < TIMES.heat) now.x += 0.05 * (1 - t / TIMES.heat);
    return now;
  };
  const [right, up, out] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)].map((v) => v.transformDirection(level));
  const setCamera = () => {
    const far = view.high / (2 * Math.tan((FOV * Math.PI) / 360));
    const [cy, sy, cp, sp] = [Math.cos(look.yaw), Math.sin(look.yaw), Math.cos(look.pitch), Math.sin(look.pitch)];
    const way = new THREE.Vector3().addScaledVector(right, sy * cp).addScaledVector(up, sp).addScaledVector(out, cy * cp);
    const at = new THREE.Vector3(view.x, view.y, 0);
    camera.position.copy(at).addScaledVector(way, far + 0.25);
    camera.up.copy(up);
    camera.lookAt(at);
    camera.near = 0.3;
    camera.far = 60;
    camera.setViewOffset(size.w, size.h, 0, -(middle - 0.5) * size.h, size.w, size.h);
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);
    shared.uWindow.value.set(0.86, look.yaw * 0.22 + (view.x - places.all.x) * 0.03, look.pitch * 0.25);
  };

  // ---- touching the skin
  const ray = new THREE.Raycaster();
  const aim = (px: number, py: number) => { ray.setFromCamera(new THREE.Vector2((px / size.w) * 2 - 1, 1 - (py / size.h) * 2), camera); return ray.ray; };
  const inverse = new THREE.Matrix4();
  /** The place on the skin under the finger, and the way the skin faces there */
  const touch = (px: number, py: number): { at: THREE.Vector3; way: THREE.Vector3 } | null => {
    const { origin: o, direction: d } = aim(px, py).clone().applyMatrix4(inverse.copy(whole.matrixWorld).invert());
    const { points: p, triangles: t } = skin;
    let best = Infinity;
    let face = -1;
    for (let f = 0; f < t.length; f += 3) {
      const [a, b, c] = [3 * t[f], 3 * t[f + 1], 3 * t[f + 2]];
      const [ax, ay, az] = [p[a] - o.x, p[a + 1] - o.y, p[a + 2] - o.z];
      // Most triangles are far from the ray
      const along = ax * d.x + ay * d.y + az * d.z;
      if (along > best || ax * ax + ay * ay + az * az - along * along > 0.006) continue;
      const [ux, uy, uz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
      const [vx, vy, vz] = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
      const [hx, hy, hz] = [d.y * vz - d.z * vy, d.z * vx - d.x * vz, d.x * vy - d.y * vx];
      const det = ux * hx + uy * hy + uz * hz;
      if (det < 1e-10) continue;
      const s = -(ax * hx + ay * hy + az * hz) / det;
      const [qx, qy, qz] = [-(ay * uz - az * uy), -(az * ux - ax * uz), -(ax * uy - ay * ux)];
      const r = (d.x * qx + d.y * qy + d.z * qz) / det;
      if (s < 0 || r < 0 || s + r > 1) continue;
      const far = (vx * qx + vy * qy + vz * qz) / det;
      if (far > 0 && far < best) { best = far; face = f; }
    }
    if (face < 0) return null;
    const i = 3 * t[face];
    return { at: new THREE.Vector3(o.x, o.y, o.z).addScaledVector(d, best), way: new THREE.Vector3(skin.normals[i], skin.normals[i + 1], skin.normals[i + 2]) };
  };

  // ---- what happens
  const out0 = new THREE.Vector3(0, 0, 1);
  let clock = 0;
  let free = calm;
  let law: Law = 'pattern';
  let seed = SEED;
  let sown = false;
  let gap: number | null = null;
  let asked = 0;
  let splashed = 0;
  const panel = createPanel(container, small, {
    law(to) {
      begin();
      law = to;
      solver.set({ law });
      if (to === 'heat') solver.dab(FLANK, out0, 0.20, [0, 0, 1.25, 0], 0);
      if (to === 'wave') solver.dab(FLANK, out0, 0.11, [0, 0, 1.1, 0], 0);
      if (calm && to !== 'pattern') solver.run(0.8, 1e4);
      refresh();
      say(LAWS.find(([kind]) => kind === to)![3]);
    },
    coat(to) {
      begin();
      backToPattern();
      solver.set({ coat: to });
      // The others grow out of whatever is there. A labyrinth comes only out of plain skin.
      if (to === 'labyrinth') solver.begin(++seed, 0, 0.35);
      gap = null;
      refresh();
      if (calm) settle();
      say(COAT_WORDS[to][1]);
    },
    size(to) { begin(); backToPattern(); solver.set({ size: to }); gap = null; refresh(); if (calm) settle(); say(SIZE); },
    again() { begin(); backToPattern(); sow(++seed); refresh(); if (calm) settle(); say(AGAIN); },
  });
  const backToPattern = () => { law = 'pattern'; solver.set({ law }); };
  const refresh = () => {
    panel.set(law, solver.coat, solver.size);
    shared.uScale.value.set(...solver.levels, law === 'wave' ? 12 : 0);
    shared.uWarm.value = law === 'heat' || (!free && clock < TIMES.two + 2) ? 1 : 0;
  };
  const sow = (from: number) => { solver.begin(from, free && !calm ? 0.35 : 1.6, free ? 0.4 : 0.35); gap = null; asked = calm ? 1.3 : 0; sown = true; };
  /** Lets the pattern grow to its end at once */
  const settle = () => { for (let i = 0; i < 40; i++) solver.run(5, 1e4); };
  const begin = () => {
    if (free) return;
    free = true;
    if (!sown) { backToPattern(); sow(SEED); }
    refresh();
    panel.show();
  };
  solver.set({ coat: 'stripes', size: SIZE_FIRST });
  sow(SEED);
  if (calm) { settle(); } else { sown = false; solver.begin(SEED, 0, 0); law = 'heat'; solver.set({ law }); }
  refresh();
  if (calm) panel.show();

  const happen = (dt: number) => {
    if (!free) {
      // The warm spot is put on over a moment, as if by a fingertip
      if (clock > TIMES.heat + 0.6 && clock < TIMES.heat + 1.6) solver.dab(FLANK, out0, 0.17, [0, 0, dt * 1.5, 0], 0);
      if (!sown && clock > TIMES.two) { backToPattern(); refresh(); sow(SEED); }
      if (clock > TIMES.over) begin();
    }
    const most = small ? 34 : 60;
    if (law === 'pattern') {
      // The mixture’s own clock: slow while the first patches show, and then quicker
      const rate = !free ? mix(8, 17, smooth((clock - TIMES.great + 1) / 3)) : solver.coat === 'labyrinth' ? 30 : 10;
      solver.run(calm ? 0 : dt * rate, most);
    } else solver.run(calm ? 0 : dt, most);
    shared.uShow.value += ((law === 'pattern' ? 1 : 0) - shared.uShow.value) * (calm ? 1 : Math.min(1, dt * 3.5));
    asked += dt;
    if (free && law === 'pattern' && asked > 1.4) { asked = 0; void solver.measure().then((cm) => { gap = cm; }); }
    const [, , formula] = LAWS.find(([kind]) => kind === law)!;
    if (law === 'pattern') panel.read(foretold(solver.size * CM), measured(gap === null ? null : gap * CM));
    else panel.read(formula, law === 'heat' ? 'It evens out' : 'It runs and returns');
  };

  // ---- slow life
  const gaze = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.3, 0.1, -1)];
  let pointer: { x: number; y: number } | null = null;
  const turn = new THREE.Quaternion();
  const live = (dt: number) => {
    const t = calm ? 2.2 : clock;
    const breath = Math.sin(t * 1.25) + 0.25 * Math.sin(t * 2.5 + 0.6);
    shared.uBreath.value.set(0.0075 * breath, 0.010 * (0.5 + 0.5 * Math.sin(t * 2.1 + 1)));
    shared.uSway.value = Math.sin(t * 0.5);
    const nod = 0.022 * Math.sin(t * 0.37) + 0.012 * Math.sin(t * 0.83);
    shared.uHead.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, 0.03 * Math.sin(t * 0.29 + 1), nod)));
    whole.rotation.z = calm ? 0 : 0.0065 * Math.sin(t * 0.62);
    whole.position.y = calm ? 0 : 0.010 * Math.sin(t * 0.62 + 0.8);
    whole.updateMatrixWorld();
    cast.rotation.copy(whole.rotation);
    cast.position.copy(whole.position);

    [1, -1].forEach((side, k) => {
      const eye = new THREE.Vector3(EYE.at[0], EYE.at[1], side * EYE.at[2]);
      const want = new THREE.Vector3();
      const you = k === 0 && (calm || clock > TIMES.turing - 1.5);
      if (you) {
        // At the finger if there is one, and else at you, with a glance aside now and then
        want.copy(camera.position);
        if (pointer) { const r = aim(pointer.x, pointer.y); r.at((r.origin.distanceTo(eye) * 0.80), want); }
        else if (!calm && clock % 13 > 11.2 && free) want.add(new THREE.Vector3(6 * Math.sin(Math.floor(clock / 13) * 2.4), 3 * Math.cos(Math.floor(clock / 13) * 1.7), 0));
        want.sub(eye).normalize();
      } else {
        const beat = Math.floor(t / 2.7 + k * 0.5);
        want.set(0.75 * Math.sin(beat * 2.4 + k), 0.45 * Math.sin(beat * 1.7 + 2 * k), side).normalize();
      }
      const most = 0.80;
      if (want.z * side < most) { const flat = Math.hypot(want.x, want.y) || 1; const s = Math.sqrt(1 - most * most) / flat; want.set(want.x * s, want.y * s, side * most); }
      gaze[k].lerp(want, calm ? 1 : 1 - Math.exp(-dt * 7)).normalize();
      turn.setFromUnitVectors(new THREE.Vector3(0, 0, side), gaze[k]);
      shared.uGaze.value[k].setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(turn));
      // The head carries the ball along
      const neck = new THREE.Vector3(0.98, 0, 0);
      balls[k].position.copy(eye).addScaledVector(gaze[k], EYE.radius - 0.039).sub(neck).applyMatrix3(shared.uHead.value).add(neck);
      balls[k].quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), gaze[k]);
    });
  };

  stage.run((dt, time) => {
    clock = calm ? 0 : time;
    shared.uTime.value = calm ? 0 : clock;
    happen(dt);
    const ease = calm ? 1 : 1 - Math.exp(-dt * 6);
    look.yaw += (look.yawTo - look.yaw) * ease;
    look.pitch += (look.pitchTo - look.pitch) * ease;
    const want = free ? places.all : course(clock);
    const f = calm || !free ? 1 : 1 - Math.exp(-dt * 2);
    for (const k of ['x', 'y', 'high'] as const) view[k] += (want[k] - view[k]) * f;
    setCamera();
    shineFrom(look.yaw);
    live(dt);
    if (!free) panel.dim((clock - TIMES.over + 3) / 3);
    renderer.setRenderTarget(shade);
    renderer.clear();
    renderer.render(shadows, sunCamera);
    renderer.setRenderTarget(null);
  }, () => {
    measure();
    shared.uAspect.value = size.w / size.h;
    if (free) Object.assign(view, places.all);
  });

  // ---- the visitor
  let drawing = false;
  let entered = false;
  const keys = (e: KeyboardEvent) => { entered = e.key === 'Enter' || e.key === ' '; };
  const press = (e: PointerEvent) => {
    const box = container.getBoundingClientRect();
    drawing = touch(e.clientX - box.left, e.clientY - box.top) !== null;
  };
  const release = () => { drawing = false; };
  container.addEventListener('pointerdown', press);
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);
  container.addEventListener('keydown', keys);

  return {
    drag(dx, dy, at) {
      begin();
      if (at) pointer = at;
      if (at && drawing) {
        const on = touch(at.x, at.y);
        if (!on) return;
        if (law === 'pattern') { solver.dab(on.at, on.way, small ? 0.26 : 0.21, [0, 0, 0, 0], 1); gap = null; say(WIPED); }
        else if (law === 'heat') { solver.dab(on.at, on.way, 0.11, [0, 0, 0.16, 0], 0); say(WARMED); }
        else if (clock - splashed > 0.07 || calm) { splashed = clock; solver.dab(on.at, on.way, 0.09, [0, 0, 0.28, 0], 0); say(SPLASH); }
        return;
      }
      look.yawTo -= (dx / size.w) * (small ? 3.2 : 4.2);
      look.pitchTo = clamp(look.pitchTo + (dy / size.h) * 1.6, -0.45, 0.75);
      say(INVITE);
    },
    tap(px, py) {
      const early = !free;
      begin();
      if (early) { say(INVITE); return; }
      const on = touch(px, py) ?? (entered ? { at: FLANK, way: out0 } : null);
      entered = false;
      if (!on) { say(INVITE); return; }
      if (law === 'pattern') { solver.dab(on.at, on.way, 0.09, [1.6, 0, 0, 0], 0); say(DROPPED); }
      else if (law === 'heat') { solver.dab(on.at, on.way, 0.16, [0, 0, 1.2, 0], 0); say(WARMED); }
      else { solver.dab(on.at, on.way, 0.10, [0, 0, 1.2, 0], 0); say(SPLASH); }
      if (calm) solver.run(law === 'pattern' ? 6 : 0.5, 4000);
    },
    hover(at) {
      pointer = at;
      container.style.cursor = at && free && touch(at.x, at.y) ? 'crosshair' : '';
    },
    dispose() {
      container.removeEventListener('pointerdown', press);
      container.removeEventListener('pointerup', release);
      container.removeEventListener('pointercancel', release);
      container.removeEventListener('keydown', keys);
      container.style.cursor = '';
      panel.dispose();
      solver.dispose();
      shade.depthTexture?.dispose();
      shade.dispose();
      foliage.dispose();
      cast.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose(); });
      stage.dispose();
    },
  };
};
