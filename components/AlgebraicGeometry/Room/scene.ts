import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { CURVES, directionOf, farFrom, onStairs, rise, stepOver, STEPS, stripTerms, type CurveId } from '@/lib/algebraic-geometry/staircase';
import { createPanel } from './panel';
import * as glsl from './shaders';
import { LIGHT, PATH, TOWER } from './shaders';
import { createShaft, createSteps, createWall } from './tower';
import { ABOVE, CHOSEN, figures, INVITE, RUN, RUN_FLAT, RUN_MEETS, RUN_TURNS, shaftWords, stepWords, STILL, TIMES } from './words';

const RAD = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pace = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

/** Where to look from: round the tower and up, in degrees; the height looked at; half the height of the view there; and the lens */
interface Pose { az: number; el: number; at: number; half: number; fov: number; low: number }
const between = (a: Pose, b: Pose, t: number): Pose => ({
  az: mix(a.az, b.az, t), el: mix(a.el, b.el, t), at: mix(a.at, b.at, t), low: mix(a.low, b.low, t),
  half: Math.exp(mix(Math.log(a.half), Math.log(b.half), t)), fov: Math.exp(mix(Math.log(a.fov), Math.log(b.fov), t)),
});

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const tall = container.clientHeight > container.clientWidth;
  const stage = createStage(container, {
    calm, glow: 0, samples: 4,
    bloom: { strength: 0.13, radius: 0.6, threshold: 1.25 },
    sharpness: { max: small ? 2 : 1.5, min: 0.75 },
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;

  // ---- what the shaders share
  const GRAIN = small ? 1536 : 2048;
  const shade = new THREE.WebGLRenderTarget(GRAIN, GRAIN, { depthTexture: new THREE.DepthTexture(GRAIN, GRAIN, THREE.UnsignedIntType) });
  shade.depthTexture!.compareFunction = THREE.LessEqualCompare;
  shade.depthTexture!.magFilter = shade.depthTexture!.minFilter = THREE.LinearFilter;
  const kept = [0, 1].map(() => new THREE.WebGLRenderTarget(LIGHT.across, LIGHT.down * LIGHT.panels, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }));
  const stone = new THREE.WebGLRenderTarget(1024, 1024, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, depthBuffer: false });
  const shared = {
    uEye: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uBeam: { value: new THREE.Vector4(0, 0.5, 0, 0.8) },
    uLift: { value: 0 }, uClock: { value: 0 }, uTerm: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uCurve: { value: new THREE.Vector2(1, -9) }, uPath: { value: 1 },
    uShade: { value: shade.depthTexture }, uShadeFrom: { value: new THREE.Matrix4() }, uLightMap: { value: kept[0].texture }, uStone: { value: stone.texture },
    uPick: { value: new THREE.Vector2(0, 0) }, uRunner: { value: new THREE.Vector4() }, uDot: { value: 2 }, uRound: { value: 0 }, uBlend: { value: 1 },
  };
  const stuff = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: shared, ...more });
  const add = <T extends THREE.Object3D>(thing: T, order: number) => { thing.frustumCulled = false; thing.renderOrder = order; scene.add(thing); return thing; };

  const steps = add(new THREE.Mesh(createSteps(), stuff(glsl.STEP_VERTEX, glsl.STEP_FRAGMENT, { side: THREE.DoubleSide })), 0);
  const shaft = add(new THREE.Mesh(createShaft(), stuff(glsl.SHAFT_VERTEX, glsl.SHAFT_FRAGMENT)), 1);
  const wall = createWall();
  add(new THREE.Mesh(wall.stone, stuff(glsl.SURFACE_VERTEX, glsl.WALL_FRAGMENT)), 2);
  add(new THREE.Mesh(wall.glass, stuff(glsl.SURFACE_VERTEX, glsl.GLASS_FRAGMENT)), 2);
  add(new THREE.Mesh(new THREE.CircleGeometry(TOWER.wall * 1.02, 96).rotateX(-Math.PI / 2), stuff(glsl.SURFACE_VERTEX, glsl.FLOOR_FRAGMENT)), 3);
  const specks = new THREE.BufferGeometry();
  const MOTES = small ? 260 : 620;
  specks.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
  specks.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: MOTES * 4 }, (_, i) => (Math.floor(i / 4) * [0.7548776662, 0.5698402910, 0.8191725134, 0.6710436067][i % 4] + 0.37) % 1), 4));
  add(new THREE.Points(specks, stuff(glsl.DUST_VERTEX, glsl.DUST_FRAGMENT, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), 4);

  // ---- pictures that are made for the others: the stone, what the sun sees, and the light that bounces
  const bench = new THREE.Scene();
  const filler = screenFiller(stuff(glsl.FILL_VERTEX, glsl.STONE_FRAGMENT, { depthTest: false }));
  const stoneMaker = filler.material as THREE.ShaderMaterial;
  const bouncer = stuff(glsl.FILL_VERTEX, glsl.BOUNCE_FRAGMENT, { depthTest: false });
  bench.add(filler);
  const draw = (what: THREE.Scene, eye: THREE.Camera, to: THREE.WebGLRenderTarget) => { renderer.setRenderTarget(to); renderer.render(what, eye); renderer.setRenderTarget(null); };
  draw(bench, camera, stone);
  filler.material = bouncer;
  const sunEye = new THREE.OrthographicCamera(-1.35, 1.35, 1.35, -1.35, 0.5, 6);
  const sunScene = new THREE.Scene();
  const dark = stuff(glsl.STEP_VERTEX, glsl.DARK_FRAGMENT, { side: THREE.DoubleSide, colorWrite: false });
  const darkShaft = stuff(glsl.SHAFT_VERTEX, glsl.DARK_FRAGMENT, { colorWrite: false });
  const [stepShade, shaftShade] = [new THREE.Mesh(steps.geometry, dark), new THREE.Mesh(shaft.geometry, darkShaft)];
  for (const m of [stepShade, shaftShade]) { m.frustumCulled = false; sunScene.add(m); }
  const castShade = () => {
    const sun = shared.uSun.value, middle = new THREE.Vector3(0, 0.5, 0);
    sunEye.position.copy(middle).addScaledVector(sun, 3);
    sunEye.lookAt(middle);
    sunEye.updateMatrixWorld();
    const half = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    shared.uShadeFrom.value.multiplyMatrices(half, new THREE.Matrix4().multiplyMatrices(sunEye.projectionMatrix, sunEye.matrixWorldInverse));
    // The shade must not be read while it is drawn
    shared.uShade.value = null;
    draw(sunScene, sunEye, shade);
    shared.uShade.value = shade.depthTexture;
  };
  let rounds = 0;
  let since = 0;
  const bounce = (times: number, least: number) => {
    for (let i = 0; i < times; i++) {
      shared.uRound.value = rounds % 4096;
      shared.uBlend.value = Math.max(least, 1 / (since + 1));
      const [from, to] = [kept[rounds % 2], kept[1 - (rounds % 2)]];
      shared.uLightMap.value = from.texture;
      draw(bench, camera, to);
      shared.uLightMap.value = to.texture;
      rounds++;
      since++;
    }
  };

  // ---- the state of things
  let id: CurveId = 'loop';
  let level = 0;
  let free = calm;
  let clock = 0;
  let lift = calm ? 1 : 0;
  let liftTo = lift;
  let next: { id: CurveId; level: number } | null = null;
  let over = 0; // 1 when seen from straight above
  let overTo = 0;
  let pick = { k: 0, on: 0, till: -1 };
  let run = -1; // how far along the path the light is, 0 to 1
  const look = { az: 0, el: 0, azTo: 0, elTo: 0 };
  const curve = () => CURVES[id][level];

  /** Places along the path, the same distance apart */
  let way: THREE.Vector3[] = [];
  let pauses: number[] = [];
  const spot = (t: number) => {
    const { r, a } = onStairs(curve(), t);
    return { x: r * Math.cos(a), z: -r * Math.sin(a), u: a / Math.PI + 0.5 };
  };
  let stops: number[] = [];
  const setCurve = (to: CurveId, at: number) => {
    id = to;
    level = at;
    const c = curve();
    const terms = stripTerms(c);
    shared.uTerm.value.forEach((v, i) => { const t = terms[i]; if (t) v.set(t.i, t.j, t.d, t.c); else v.set(0, 0, 0, 0); });
    shared.uCurve.value.set(c.reach, Math.max(-9, c.least / c.reach));
    // Even steps along the lifted path
    const fine = Array.from({ length: 1601 }, (_, i) => mix(c.from, c.to, i / 1600));
    way = fine.map((t) => { const p = spot(t); return new THREE.Vector3(p.x, rise(p.u, 1), p.z); });
    const far = [0];
    for (let i = 1; i < way.length; i++) far.push(far[i - 1] + way[i].distanceTo(way[i - 1]));
    stops = Array.from({ length: 401 }, (_, i) => { const d = (far[1600] * i) / 400; let k = far.findIndex((v) => v >= d); if (k < 1) k = 1; return mix(fine[k - 1], fine[k], (d - far[k - 1]) / Math.max(1e-9, far[k] - far[k - 1])); });
    pauses = c.through.map((t) => stops.findIndex((v) => v >= t) / 400);
  };
  setCurve('loop', 0);

  // ---- the eye
  const T = TIMES;
  const pose = (): Pose => {
    const wide = size.w / size.h;
    // Half the height of a view that shows `w` to each side
    const fit = (w: number, h: number) => Math.max(w / wide, h);
    const top: Pose = { az: -90, el: 90, at: 0, half: tall ? fit(1.08, 0) : fit(1.05, 1.30), fov: 1.4, low: tall ? 0 : 0.10 };
    const close: Pose = { ...top, half: tall ? 0.62 : 0.44, low: 0.08 };
    const home: Pose = tall ? { az: -36, el: 36, at: 0.5, half: fit(1.1, 0), fov: 46, low: -0.07 } : { az: -36, el: 35, at: 0.50, half: fit(0, 1.25), fov: 40, low: 0.13 };
    const near: Pose = tall ? { az: -30, el: 17, at: 0.62, half: fit(0.60, 0), fov: 50, low: 0 } : { az: -30, el: 15, at: 0.62, half: 0.66, fov: 46, low: 0.20 };
    if (free) {
      const p = { ...home, az: home.az + look.az, el: clamp(home.el + look.el, 7, 88) };
      return between(p, { ...top, az: -90 + look.az }, over);
    }
    let p = between(close, top, pace(clock, 2.4, 6.6));
    p = between(p, { ...home, az: -75, el: 38 }, pace(clock, T.lift + 0.9, T.lift + 6.2));
    p = between(p, near, pace(clock, T.branches - 1.4, T.branches + 4.4));
    p = between(p, top, pace(clock, T.above - 0.9, T.above + 1.9));
    p = between(p, { ...home, az: -200, el: 37 }, pace(clock, T.above + 2.5, T.above + 6.0));
    p = between(p, { ...home, el: 44, az: -62 }, pace(clock, T.cusp - 0.1, T.cusp + 4));
    return between(p, home, pace(clock, T.proof - 0.4, T.hint - 1));
  };
  const aim = () => {
    const p = pose();
    const breath = calm || p.fov < 5 ? 0 : 1;
    const az = (p.az + breath * 1.1 * Math.sin(clock * 0.11)) * RAD, el = p.el * RAD;
    const out = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az));
    const up = new THREE.Vector3(-Math.sin(el) * Math.cos(az), Math.cos(el), Math.sin(el) * Math.sin(az));
    const far = p.half / Math.tan((p.fov * RAD) / 2);
    const at = new THREE.Vector3(0, p.at, 0);
    camera.position.copy(at).addScaledVector(out, far);
    camera.up.copy(up);
    camera.lookAt(at);
    camera.fov = p.fov;
    camera.near = Math.max(0.05, far - 4.6);
    camera.far = far + 6;
    camera.updateProjectionMatrix();
    // The words need the upper part of the picture, so the middle of the view is a little lower
    camera.projectionMatrix.elements[9] += p.low;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);
    shared.uDot.value = (stage.rows / size.h) * (small ? 2.6 : 3.2);
  };

  // ---- the light in the tower
  const shine = () => {
    const t = calm ? 0 : clock;
    const az = (128 + 5 * Math.sin(t * 0.045)) * RAD, el = (50 + 1.5 * Math.sin(t * 0.031)) * RAD;
    shared.uSun.value.set(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az));
    shared.uBeam.value.set(0.20, 0.5, 0.08, 0.64);
  };

  // ---- the panel, and what the visitor may do
  const tell = () => {
    const c = id === 'touch' && level === 0;
    panel.set({ id, lift: next ? lift : liftTo, again: c && !next, above: overTo > 0.5 });
    panel.read(figures(id, level, lift), free || (clock > 1.2 && clock < T.hint));
  };
  const begin = () => {
    if (free) return;
    free = true;
    if (next) { setCurve(next.id, next.level); next = null; }
    liftTo = clock < T.lift ? 0 : 1;
    panel.controls();
  };
  const change = (to: CurveId, at: number) => {
    begin();
    run = -1;
    pick.till = -1;
    if (calm) { setCurve(to, at); lift = liftTo = 1; since = 0; } else next = { id: to, level: at };
    say(CHOSEN[to][at]);
  };
  const go = () => {
    begin();
    if (next) return;
    run = calm ? pauses[0] : 0;
    pick.till = -1;
    say(liftTo < 0.05 ? (id === 'cusp' ? RUN_TURNS : RUN_FLAT) : id === 'touch' && level === 0 ? RUN_MEETS : RUN);
  };
  const seeAbove = () => {
    begin();
    overTo = overTo > 0.5 ? 0 : 1;
    if (calm) over = overTo;
    say(overTo > 0.5 ? ABOVE : INVITE);
  };
  const setLift = (to: number) => { begin(); next = null; liftTo = clamp(to, 0, 1); if (calm) lift = liftTo; };
  const panel = createPanel(container, tall, { curve: (to) => change(to, 0), lift: setLift, again: () => change('touch', 1), above: seeAbove, run: go });
  if (calm) { panel.controls(); say(STILL); }

  /** The opening, as it goes by itself */
  const play = () => {
    const swapAt = (from: number) => pace(clock, from, from + 1.5);
    if (clock < T.cusp) { lift = pace(clock, T.lift + 0.5, T.lift + 7.4); }
    else if (clock < T.cusp + 1.5) lift = 1 - swapAt(T.cusp);
    else if (clock < T.proof + 0.2) { if (id !== 'cusp') setCurve('cusp', 0); lift = pace(clock, T.cusp + 2.4, T.cusp + 5.4); }
    else if (clock < T.proof + 1.7) lift = 1 - swapAt(T.proof + 0.2);
    else { if (id !== 'loop') setCurve('loop', 0); lift = pace(clock, T.proof + 2.1, T.proof + 5.6); }
    liftTo = lift;
    // A light runs along the path while the branches are close by, and again when the loop is seen from the side
    const runs = [T.branches + 0.4, T.above + 3.6].map((from) => (clock - from) / 5).find((v) => v > 0 && v < 1);
    run = runs ?? -1;
  };
  const swap = () => {
    const near = (at: number) => 1 - pace(Math.abs(clock - at), 0.1, 0.75);
    if (!free) return 1 - Math.max(near(T.cusp + 1.5), near(T.proof + 1.7));
    return next ? clamp(lift * 3, 0, 1) : 1;
  };

  let shown = 0;
  const still = { lift: -1, id: '', level: -1 };
  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    if (!free && clock > T.hint) { free = true; liftTo = 1; panel.controls(); }
    if (!free) play();
    else if (!calm) {
      if (next) {
        lift = Math.max(0, lift - dt * 0.75);
        if (lift <= 0) { setCurve(next.id, next.level); next = null; liftTo = 1; }
      } else lift += clamp(liftTo - lift, -dt * 0.6, dt * 0.34);
      if (run >= 0) {
        // Slowly through the old crossing
        const nearest = Math.min(...pauses.map((p) => Math.abs(p - run)));
        run += dt * mix(0.045, 0.16, smooth(nearest / 0.14));
        if (run > 1) run = -1;
      }
    }
    const soft = calm ? 1 : 1 - Math.exp(-dt * 7);
    look.az += (look.azTo - look.az) * soft;
    look.el += (look.elTo - look.el) * soft;
    over = calm ? overTo : over + clamp(overTo - over, -dt * 0.6, dt * 0.6);
    shown = calm ? 1 : mix(shown, swap(), 1 - Math.exp(-dt * 8));
    pick.on = calm ? +(pick.till > 0) : pick.on + (+(clock < pick.till) - pick.on) * (1 - Math.exp(-dt * 7));
    shared.uPick.value.set(pick.k, pick.on);
    shared.uLift.value = lift;
    shared.uClock.value = calm ? 30 : clock;
    shared.uPath.value = shown;
    if (run >= 0) {
      const k = clamp(run, 0, 1) * 400, i = Math.min(399, Math.floor(k));
      const p = spot(mix(stops[i], stops[i + 1], k - i));
      shared.uRunner.value.set(p.x, rise(p.u, lift) + TOWER.thick, p.z, smooth(run * 14) * smooth((1 - run) * 14));
    } else shared.uRunner.value.w = 0;
    shine();
    aim();
    castShade();
    // Light needs a moment to settle when something has moved
    const moved = Math.abs(lift - still.lift) > 1e-4 || id !== still.id || level !== still.level;
    Object.assign(still, { lift, id, level });
    if (moved) since = Math.min(since, 10);
    bounce(calm && since < 12 ? 60 : 1, calm ? 0.002 : 0.03);
    tell();
  }, aim);

  // ---- what lies under a finger
  const under = (x: number, y: number): { kind: 'path' | 'step' | 'shaft'; k: number } | null => {
    const from = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, -1).unproject(camera);
    const d = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 1).unproject(camera).sub(from).normalize();
    let best: { kind: 'path' | 'step' | 'shaft'; k: number; t: number } | null = null;
    const pitchAt = (u: number) => (rise(Math.min(1, u + 0.004), lift) - rise(Math.max(0, u - 0.004), lift)) / (0.008 * Math.PI);
    // Go along the ray where it is between the floor and the highest tread, until it is inside a step
    const [high, slope] = [rise(1, lift) + TOWER.thick, Math.min(d.y, -1e-3)];
    const [t0, t1] = [Math.max(0, (high - from.y) / slope), -from.y / slope];
    const nap = Math.min(0.004, (t1 - t0) / 12);
    for (let t = t0; t < Math.min(t1, t0 + 5) && !best; t += nap) {
      const [px, py, h] = [from.x + d.x * t, -(from.z + d.z * t), from.y + d.y * t];
      if (px * px + py * py > 1) continue;
      const over = stepOver(px, py);
      // The top step and the lowest have the same line
      const k = [over, STEPS - over].slice(0, over % STEPS ? 1 : 2).sort((m, n) => n - m).find((v) => { const top = rise(v / STEPS, lift) + TOWER.thick; return h <= top && h >= top - TOWER.thick; });
      if (k === undefined) continue;
      const near = farFrom(curve(), (px < 0 ? -1 : 1) * Math.hypot(px, py), directionOf(px, py), pitchAt(k / STEPS));
      best = { kind: near < PATH * 1.35 ? 'path' : 'step', k, t };
    }
    // The shaft is slender, so it may be missed by a little
    const flat = Math.hypot(d.x, d.z);
    if (lift > 0.3 && flat > 0.2) {
      const t = -(from.x * d.x + from.z * d.z) / (flat * flat), h = from.y + d.y * t - TOWER.thick;
      const miss = Math.abs(from.x * d.z - from.z * d.x) / flat;
      if (miss < 0.045 && h > -0.03 && h < rise(1, lift) + 0.16 && (!best || t < best.t + 0.02)) {
        let k = 0;
        while (k < STEPS && rise((k + 0.5) / STEPS, lift) < h) k++;
        best = { kind: 'shaft', k, t };
      }
    }
    return best;
  };
  let entered = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    const by = e.key === '+' || e.key === '=' ? 0.1 : e.key === '-' || e.key === '_' ? -0.1 : 0;
    if (by) setLift(Math.round((liftTo + by) * 10) / 10);
  };
  const touch = () => { entered = false; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerdown', touch);

  return {
    drag(dx, dy) {
      begin();
      look.azTo -= (dx / size.w) * 150;
      look.elTo = clamp(look.elTo + (dy / size.h) * 90, -28, 52);
      if (Math.abs(dy) > 3 && overTo > 0.5) { overTo = 0; if (calm) over = 0; }
    },
    tap(x, y) {
      const early = !free;
      begin();
      if (entered) { go(); return; }
      if (early) { say(INVITE); return; }
      const hit = under(x, y);
      if (!hit || next) { pick.till = -1; say(INVITE); return; }
      if (hit.kind === 'path') { go(); return; }
      pick = { k: hit.k, on: pick.on, till: clock + 9 };
      say(hit.kind === 'shaft' ? shaftWords(hit.k) : stepWords(hit.k));
    },
    hover(at) { container.style.cursor = at && free && under(at.x, at.y) ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerdown', touch);
      container.style.cursor = '';
      filler.geometry.dispose();
      for (const m of [stoneMaker, bouncer, dark, darkShaft]) m.dispose();
      for (const t of [...kept, stone, shade]) t.dispose();
      shade.depthTexture?.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
}
