import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { dryAbove, rockFrom, survey } from '@/lib/abc/tide';
import { createBirds } from './birds';
import { createField } from './field';
import { createPanel } from './panel';
import { FLOOR, heightOf, levelOf, toStones, type Stone } from './place';
import { FLOOR_FRAGMENT, FLOOR_VERTEX, SHAFT_FRAGMENT, SKY_FRAGMENT, SKY_VERTEX, TEXTURE_FRAGMENT, TEXTURE_VERTEX, WATER_FRAGMENT, WATER_VERTEX } from './shaders';
import { count, DIVING, drawnSaid, figuresOf, FURTHER, NEAREST, NEEDS, RISING, rockSaid, seaSaid, SHARED, STILL, tagOf, TIMES, TOO_HARD, WHOLE } from './words';

const RAD = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the eye is: over the sea (or under it, when `over` is negative), and which way it looks, in degrees */
interface Pose { x: number; z: number; over: number; right: number; down: number }
const KEYS = ['x', 'z', 'over', 'right', 'down'] as const;
const between = (a: Pose, b: Pose, t: number): Pose => Object.fromEntries(KEYS.map((k) => [k, mix(a[k], b[k], t)])) as unknown as Pose;
const pose = (x: number, z: number, over: number, right: number, down: number): Pose => ({ x, z, over, right, down });

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, glow: 0, samples: 4,
    bloom: { strength: 0.26, radius: 0.55, threshold: 1.25 },
    sharpness: small ? { max: 1.75, min: 1 } : { max: 1.5, min: 0.75 },
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = small ? 52 : 35;
  camera.near = 0.02;
  camera.far = 420;

  // ---- the rocks
  const { hits, ordinary } = survey();
  const dry = toStones(hits);
  const drowned = toStones(ordinary);
  const all = [...dry, ...drowned];
  let mine: Stone | null = null;
  const find = (c: number, a: number, among: Stone[]) => among.find(({ rock }) => rock.c === BigInt(c) && rock.a === BigInt(a))!;
  const nine = find(9, 1, dry);
  const thirty = find(9, 4, drowned);
  const tallest = dry[0];

  // ---- the place
  const texture = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  texture.texture.anisotropy = 8;
  const drawing = screenFiller(new THREE.ShaderMaterial({ vertexShader: TEXTURE_VERTEX, fragmentShader: TEXTURE_FRAGMENT, depthTest: false, depthWrite: false }));
  renderer.setRenderTarget(texture);
  renderer.render(new THREE.Scene().add(drawing), new THREE.OrthographicCamera());
  renderer.setRenderTarget(null);
  drawing.geometry.dispose();
  (drawing.material as THREE.Material).dispose();

  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const sunAt = (small ? 19.5 : 28.7) * RAD;
  const shared: Record<string, THREE.IUniform> = {
    uTex: { value: texture.texture }, uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uSea: { value: 0 }, uDay: { value: 0 }, uPass: { value: 0 }, uUnder: { value: 0 }, uPixel: { value: 0.001 },
    uSun: { value: new THREE.Vector3(Math.sin(sunAt), 0.045, -Math.cos(sunAt)).normalize() }, uWet: { value: 0 },
  };
  const unproject = { value: new THREE.Matrix4() };
  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms: { ...shared, uUnproject: unproject }, depthTest: false, depthWrite: false }));
  sky.renderOrder = -1;
  scene.add(sky);
  const sheet = (vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...own }, side: THREE.DoubleSide, ...more }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const wet = { uMirror: { value: mirror.texture }, uView: { value: new THREE.Vector2(1, 1) }, uBend: { value: 1000 } };
  const water = sheet(WATER_VERTEX, WATER_FRAGMENT, wet, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  water.renderOrder = 2;
  const floor = sheet(FLOOR_VERTEX, FLOOR_FRAGMENT, {}, {});
  const shaftsOwn = { uFrom: { value: new THREE.Vector2(0.4, 1.6) }, uVeil: { value: 0 }, uAspect: { value: 1 } };
  const shafts = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: SHAFT_FRAGMENT, uniforms: { ...shared, ...shaftsOwn }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  shafts.renderOrder = 5;
  scene.add(shafts);
  const field = createField(scene, shared, all.length + 1, small);
  const birds = createBirds(scene, shared, new THREE.Vector3(tallest.x, tallest.tip, tallest.z));

  // ---- what is going on
  /** So far in front of a place, looking a little to the right of straight out, with that place at `across` (−1 to 1) on the screen */
  const facing = (at: { x: number; z: number }, far: number, right: number, across: number, over: number, down: number): Pose => {
    const turn = right * RAD + Math.atan(across * Math.tan((camera.fov * RAD) / 2) * (size.w / size.h));
    return pose(at.x - far * Math.sin(turn), at.z + far * Math.cos(turn), over, right, down);
  };
  size.w = Math.max(1, container.clientWidth);
  size.h = Math.max(1, container.clientHeight);
  const REST: Pose = small ? facing(tallest, 15.4, 14.7, -0.15, 1.9, 2.5) : facing(tallest, 15.6, 23, -0.34, 1.75, 1.6);
  let clock = 0;
  let free = calm;
  let goal: Pose = REST;
  let eye: Pose = REST;
  let chosen: Stone | null = null;
  /** Height of the sea now, and where it is going */
  const sea = { now: 0, to: 0 };
  let wetTop = 0;

  /** Cover and uncover rocks as the sea moves, and remember when each went under */
  const moveSea = (to: number) => {
    if (to > sea.now && !calm) for (const s of all) if (s.tip > sea.now && s.tip <= to) s.sunk = clock;
    if (to < sea.now) for (const s of all) if (s.tip > to) s.sunk = -99;
    sea.now = to;
  };

  /** The eye in front of a rock, close enough to see it well */
  const before = (s: Stone): Pose => {
    const under = s.tip < sea.to;
    const shown = clamp(s.tip - (under ? FLOOR : sea.to), 0.10, under ? 1.6 : 9);
    const d = Math.max(under ? 2.6 : 0.7, shown * (small ? 2.6 : 3.05) + 0.3);
    const over = under ? Math.min(-0.25, s.tip - sea.to + 0.15) : Math.max(0.10, shown * 0.34);
    const middle = under ? s.tip - sea.to - 0.25 : shown * 0.64;
    return facing(s, d, small ? 8 : 12, 0, over, Math.atan2(over - middle, d) / RAD);
  };

  // ---- the opening
  const ahead = (p: Pose, by: number, over: number, down: number): Pose => ({ ...p, x: p.x + by * Math.sin(p.right * RAD), z: p.z - by * Math.cos(p.right * RAD), over, down });
  const first = before(nine);
  const close = small ? facing(tallest, 1.15, 16, -0.1, 0.085, -3.0) : facing(tallest, 1.0, 24, -0.22, 0.075, -3.0);
  /** Among the small sums there is open water to look through */
  const DEEP = facing(thirty, 2.7, 10, small ? 0 : -0.25, thirty.tip + 0.05, -4);
  const ROAD: [number, Pose][] = [
    [0, { ...ahead(first, -0.5, first.over, first.down), right: first.right + 7 }],
    [TIMES.dive - 1.2, first],
    [TIMES.dive + 1.8, DEEP],
    [TIMES.height, facing(thirty, 2.2, 7, small ? 0 : -0.2, thirty.tip + 0.02, -6)],
    [TIMES.rise - 0.8, pose(thirty.x - 1.2, thirty.z - 1.8, -1.9, 14, -12)],
    [TIMES.rise + 3.6, ahead(REST, -4, 2.9, 4.5)],
    [TIMES.tide + 1, REST],
    [TIMES.tide + 4.2, ahead(REST, 5, 1.2, 0)],
    [TIMES.last + 0.8, close],
    [TIMES.fall - 0.4, ahead(close, 0.06, close.over, close.down)],
    [TIMES.end, REST],
  ];
  const filmed = (t: number): Pose => {
    const i = ROAD.findIndex(([at]) => at > t);
    if (i < 0) return REST;
    if (i === 0) return ROAD[0][1];
    const [[a, p], [b, q]] = [ROAD[i - 1], ROAD[i]];
    return between(p, q, smooth((t - a) / (b - a)));
  };
  /** The tide: an even rise, slower for the last few, and a fall */
  const LAST = 1.6272;
  const tideAt = (t: number) => {
    const s = t - TIMES.tide - 0.6;
    const up = s < 0 ? 1 : s < 6.2 ? 1 + 0.60 * (s / 6.2) : mix(1.60, LAST, smooth((s - 6.2) / 1.6));
    return mix(up, 1, smooth((t - TIMES.fall + 0.2) / (TIMES.end - TIMES.fall - 0.4)));
  };
  const dayAt = (t: number) => 0.10 + 0.16 * smooth(t / 12) + 0.24 * smooth((t - TIMES.rise) / 5) + 0.50 * smooth((t - TIMES.tide) / 8);

  /** From here on the visitor leads */
  const begin = () => {
    if (free) return;
    free = true;
    goal = REST;
    sea.to = 0;
    panel.show(true);
  };

  // ---- the camera
  const behind = new THREE.PerspectiveCamera();
  behind.matrixWorldAutoUpdate = false;
  const flip = new THREE.Matrix4();
  const spin = new THREE.Matrix4();
  const turnSky = (viewMatrix: THREE.Matrix4) => unproject.value.copy(camera.projectionMatrix).multiply(spin.copy(viewMatrix).setPosition(0, 0, 0)).invert();
  let under = false;
  const place = (dt: number) => {
    if (!free) eye = filmed(clock);
    else if (calm) eye = { ...goal };
    else eye = between(eye, goal, 1 - Math.exp(-dt * 2.0));
    let { x, z } = eye;
    const y = sea.now + eye.over;
    // The eye goes round a rock, not through it
    if (free) for (const s of all) {
      const room = s.wide * 1.35 + 0.14;
      if (s.tip < y - 0.05 || Math.abs(s.x - x) > room || Math.abs(s.z - z) > room) continue;
      const [dx, dz] = [x - s.x, z - s.z];
      const d = Math.hypot(dx, dz) || 1e-3;
      if (d < room) { x = s.x + (dx / d) * room; z = s.z + (dz / d) * room; }
    }
    const sway = calm ? 0 : Math.sin(clock * 0.13);
    const [r, d] = [(eye.right + 0.35 * sway) * RAD, (eye.down + 0.10 * Math.sin(clock * 0.21) * (calm ? 0 : 1)) * RAD];
    camera.position.set(x + 0.02 * sway * Math.min(1, Math.abs(eye.over)), y, z);
    camera.lookAt(camera.position.x + Math.sin(r) * Math.cos(d), y - Math.sin(d), camera.position.z - Math.cos(r) * Math.cos(d));
    camera.updateMatrixWorld();
    under = eye.over < 0;
    shared.uUnder.value = under ? 1 : 0;
    shared.uSea.value = sea.now;
    shared.uEye.value.copy(camera.position);
    shared.uPixel.value = (2 * Math.tan((camera.fov * RAD) / 2)) / stage.rows;
    wet.uBend.value = stage.rows / 2 / Math.tan((camera.fov * RAD) / 2);
    wet.uView.value.set(Math.round((size.w * stage.rows) / size.h), Math.round(stage.rows));
    shaftsOwn.uAspect.value = size.w / size.h;
    shaftsOwn.uVeil.value = calm ? 0 : Math.exp(-Math.pow(eye.over * 7, 2)) * (Math.abs(goal.over) < 0.2 && free ? 0 : 1);
    if (!free && clock > TIMES.tide) shaftsOwn.uVeil.value = 0;
    shafts.visible = under || shaftsOwn.uVeil.value > 0.01;
    floor.visible = under;
  };
  /** What the water mirrors: the same place, seen from as far below the surface */
  const reflect = () => {
    if (under) { turnSky(camera.matrixWorldInverse); return; }
    const [w, h] = [Math.round(wet.uView.value.x / 2), Math.round(wet.uView.value.y / 2)];
    if (mirror.width !== w || mirror.height !== h) mirror.setSize(w, h);
    behind.projectionMatrix.copy(camera.projectionMatrix);
    behind.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    flip.makeScale(1, -1, 1).setPosition(0, 2 * sea.now, 0);
    behind.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, flip);
    behind.matrixWorld.copy(behind.matrixWorldInverse).invert();
    turnSky(behind.matrixWorldInverse);
    shared.uPass.value = 1;
    water.visible = false;
    field.mirror(true);
    const veil = shafts.visible;
    shafts.visible = false;
    renderer.setRenderTarget(mirror);
    renderer.render(scene, behind);
    renderer.setRenderTarget(null);
    shafts.visible = veil;
    field.mirror(false);
    water.visible = true;
    shared.uPass.value = 0;
    turnSky(camera.matrixWorldInverse);
  };

  const v = new THREE.Vector3();
  const onScreen = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h, front: v.z < 1 };
  };

  const tell = () => {
    const level = levelOf(sea.now);
    const left = dryAbove(hits, level + 1e-9);
    const shownAt = free ? levelOf(sea.to) : level;
    panel.set(shownAt, free ? goal.over < 0 : under);
    if (chosen) panel.read(tagOf(chosen.rock), figuresOf(chosen.rock), `Quality ${chosen.rock.quality.toFixed(4)}`);
    else panel.read(`${count(left)} of ${count(hits.length)} rocks are dry`, `Sea level ${level.toFixed(2)}`, 'Counted among the rare sums drawn here');
  };
  const tags = () => {
    if (!free) {
      const p = onScreen(nine.x, heightOf(1), nine.z);
      const t = onScreen(nine.x, nine.tip, nine.z);
      const off = small ? 0 : size.w * 0.20;
      const on = smooth((clock - 1.5) / 1) * (1 - smooth((clock - TIMES.dive + 0.6) / 0.6));
      panel.tag(0, '1 + 8 = 9', t.x + off, mix(t.y, p.y, 0.38), on);
      panel.tag(1, '2 × 3 = 6', small ? p.x : t.x + off, small ? mix(t.y, p.y, 0.6) : mix(t.y, p.y, 0.38) + 38, on * smooth((clock - TIMES.product - 1) / 0.8));
      if (clock > TIMES.dive) {
        const q = onScreen(thirty.x, thirty.tip, thirty.z);
        panel.tag(0, '4 + 5 = 9\n2 × 3 × 5 = 30', q.x + (small ? 0 : size.w * 0.17), q.y + size.h * 0.09, smooth((clock - TIMES.dive - 2) / 0.8) * (1 - smooth((clock - TIMES.height) / 0.8)) * (q.front ? 1 : 0));
      }
      return;
    }
    panel.tag(1, '', 0, 0, 0);
    if (!chosen) { panel.tag(0, '', 0, 0, 0); return; }
    const p = onScreen(chosen.x, chosen.tip, chosen.z);
    panel.tag(0, tagOf(chosen.rock), p.x, Math.max(p.y - 30, size.h * (small ? 0.33 : 0.28)), p.front && p.x > -40 && p.x < size.w + 40 ? 1 : 0);
  };
  const told = say;

  // ---- what a visitor can do
  const go = (to: Pose) => { goal = to; };
  const show = (s: Stone, move = true) => {
    chosen = s;
    if (move) go(before(s));
    told(rockSaid(s.rock, levelOf(sea.to), s === mine ? 'own' : 'drawn'));
  };
  const setSea = (level: number) => {
    begin();
    sea.to = heightOf(clamp(Math.round(level * 200) / 200, 1, 1.65));
    if (calm) moveSea(sea.to);
    // The rocks are counted from above
    if (goal.over < 0) { chosen = null; go(REST); }
    told(seaSaid(levelOf(sea.to), dryAbove(hits, levelOf(sea.to) + 1e-9)));
  };
  const dive = () => {
    begin();
    chosen = null;
    if (goal.over < 0) { go({ ...goal, z: Math.min(goal.z + 2, 4), over: 1.3, down: 1 }); told(RISING); return; }
    go({ ...DEEP, over: DEEP.over - sea.to });
    told(DIVING);
  };
  const near = () => { begin(); chosen = null; go(small ? pose(0.7, 1.9, 1.1, 0, 4) : pose(0.9, 1.2, 0.95, 0, 3)); told(NEAREST); };
  const further = () => { begin(); chosen = null; go({ ...goal, over: Math.max(goal.over, 1.5), z: goal.z < -165 ? REST.z : goal.z - 8, right: 0, down: 0.5 }); told(FURTHER); };
  const whole = () => { begin(); chosen = null; sea.to = 0; if (calm) moveSea(0); go(REST); told(WHOLE); };
  const own = (one: string, two: string) => {
    begin();
    const [a, b] = [one, two].map((s) => s.replace(/[\s,.]/g, ''));
    if (!/^\d{1,12}$/.test(a) || !/^\d{1,12}$/.test(b) || +a < 1 || +b < 1) { told(NEEDS); return; }
    const made = rockFrom(BigInt(a), BigInt(b));
    if (!made) { told(TOO_HARD); return; }
    if ('shared' in made) { told(SHARED(made.shared)); return; }
    const there = all.find(({ rock }) => rock.c === made.rock.c && rock.a === made.rock.a && rock !== mine?.rock);
    if (mine) all.splice(all.indexOf(mine), 1);
    mine = null;
    if (!there) { [mine] = toStones([made.rock], all); all.push(mine); }
    show(there ?? mine!);
  };
  /** The next rock that is dry, by height */
  const walk = (by: number) => {
    begin();
    const left = Math.max(1, dryAbove(hits, levelOf(sea.to)));
    const i = chosen ? dry.indexOf(chosen) : -1;
    show(dry[(((i < 0 ? (by > 0 ? 0 : -1) : i + by) % left) + left) % left]);
  };

  const far = dry.filter(({ rock }) => rock.c >= BigInt(1e6)).length;
  const panel = createPanel(container, small, drawnSaid(hits.length - far, far, ordinary.length), {
    sea: setSea, dive, near, further, whole, own, tall: () => { begin(); show(tallest); },
  });
  if (calm) { panel.show(true); say(STILL); }

  let counted = false;
  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    shared.uTime.value = calm ? 40 : clock;
    if (!free) {
      moveSea(heightOf(tideAt(clock)));
      if (!counted && clock > TIMES.rise + 2) { counted = true; panel.show(false); }
      if (clock > TIMES.end + 0.3) begin();
    } else if (!calm) moveSea(Math.abs(sea.to - sea.now) < 1e-4 ? sea.to : sea.now + clamp((sea.to - sea.now) * (1 - Math.exp(-dt * 2.6)), -2.4 * dt, 2.4 * dt));
    shared.uDay.value = free ? (calm ? 1 : shared.uDay.value + (1 - shared.uDay.value) * (1 - Math.exp(-dt * 1.2))) : dayAt(clock);
    // Stone dries slowly after the sea has gone down
    wetTop = Math.max(sea.now, calm ? 0 : wetTop - dt * 0.35);
    shared.uWet.value = wetTop;
    place(dt);
    field.update(all, camera, stage.rows, sea.now, under, free ? chosen : null, clock);
    birds.step(camera.position, sea.now, under);
    reflect();
    tags();
    tell();
  });

  // ---- the visitor
  const nearest = (x: number, y: number, within: number) => {
    let best: Stone | null = null;
    let score = Infinity;
    const perUnit = size.h / 2 / Math.tan((camera.fov * RAD) / 2);
    for (const s of all) {
      if (!under && s.tip < sea.now) continue;
      const far_ = camera.position.distanceTo(v.set(s.x, camera.position.y, s.z));
      if (under && far_ > 22) continue;
      const tip = onScreen(s.x, s.tip, s.z);
      if (!tip.front) continue;
      const foot = onScreen(s.x, under ? s.tip - 1.5 : sea.now, s.z);
      const half = (s.wide * perUnit) / far_;
      const off = Math.hypot(Math.max(0, Math.abs(x - tip.x) - half), Math.max(0, tip.y - y, y - foot.y));
      if (off > within) continue;
      // What lies under the finger first, and of those the nearest
      const rank = off * 30 + far_;
      if (rank < score) { score = rank; best = s; }
    }
    return best;
  };
  let entered = false;
  let touching = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === '+' || k === '=') setSea(levelOf(sea.to) + 0.02);
    else if (k === '-') setSea(levelOf(sea.to) - 0.02);
    else if (k === '.') walk(1);
    else if (k === ',') walk(-1);
    else if (k === 'd') dive();
    else if (k === 'n') near();
    else if (k === 't') { begin(); show(tallest); }
    else if (k === 'f') further();
    else if (k === 'w' || k === 'escape') whole();
    else if (k === 'y') { e.preventDefault(); begin(); panel.own(); }
  };
  const pressed = (e: PointerEvent) => { touching = e.pointerType === 'touch'; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerdown', pressed);

  return {
    drag(dx, dy) {
      begin();
      const pace = clamp(Math.abs(goal.over) * 5 + 2, 3, 14);
      // Along the picture and into it, whichever way the eye is turned
      const [side, on] = [-(dx / size.w) * pace * 1.3, (dy / size.h) * pace];
      const [sin, cos] = [Math.sin(goal.right * RAD), Math.cos(goal.right * RAD)];
      const z = clamp(goal.z - on * cos + side * sin, -190, 4);
      const half = 0.55 * (3.2 - 1.75 * Math.min(z - 8, 0));
      go({ ...goal, x: clamp(goal.x + side * cos + on * sin, -half, half), z });
    },
    tap(x, y) {
      const early = !free;
      begin();
      const key = entered;
      entered = false;
      if (key) { walk(1); return; }
      if (early) { told(WHOLE); return; }
      const s = nearest(x, y, touching ? 24 : 12);
      if (s) show(s);
      else { chosen = null; told(under ? DIVING : WHOLE); }
    },
    hover(at) { container.style.cursor = at && free && nearest(at.x, at.y, 8) ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerdown', pressed);
      container.style.cursor = '';
      panel.dispose();
      birds.dispose();
      texture.dispose();
      mirror.dispose();
      stage.dispose();
    },
  };
}
