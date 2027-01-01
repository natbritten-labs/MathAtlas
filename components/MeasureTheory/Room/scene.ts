import * as THREE from 'three';
import type { Letter } from '@/lib/measure-theory/freegroup';
import { createStage, screenFiller, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { arriving, homes, leaving, lowest, mix, pace, parting, type Spot3 } from './course';
import { BASE, createDust, createThread, made, STARTS, WALK } from './dust';
import { createPanel, type View } from './panel';
import { BALLS, LEAF_FRAGMENT, LEAF_VERTEX, MOTE_FRAGMENT, MOTE_VERTEX, PLAIN_VERTEX, SCENE_FRAGMENT, SCENE_VERTEX, STONE_BAKE, VEILS } from './shaders';
import { createSprig } from './sprig';
import { CLOSING, covering, deepSay, DOUBLING, DUST, grainSay, grams, INVITE, KNIFE, shownSay, STILL, TIMES, turnedSay, weighed } from './words';
import { cutInTwo, layers } from '@/lib/measure-theory/doubling';

const FOV = 30;
const TAN = Math.tan((FOV * Math.PI) / 360);
const KNOT = new THREE.Vector3(0.3010, 0.7225, 0.6225).normalize();
/** Where the two cut faces look when the halves lie open: one at the viewer, one at the window */
const FACES = [new THREE.Vector3(-0.20, 0.36, 0.91).normalize(), new THREE.Vector3(-0.86, 0.10, 0.50).normalize()];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const four = <T,>(f: (l: Letter) => T) => ([0, 1, 2, 3] as Letter[]).map(f);
/** Seconds for one fruit to become two when the visitor asks for it */
const PARTING = 10;

interface Ball { at: Spot3; solid: number; dim: number; spin: THREE.Quaternion; knife: [number, number, number, number] }
const WHOLE_BALL: Ball['knife'] = [0, 0, 1, -2];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.5, threshold: 1.1 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 0, glow: 0,
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  camera.fov = FOV;
  const places = homes(small);
  const deepest = small ? 8 : 9;

  // ---- what never changes: stone, light, leaf
  const stoneTarget = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, depthBuffer: false });
  {
    const bake = screenFiller(new THREE.ShaderMaterial({ vertexShader: PLAIN_VERTEX, fragmentShader: STONE_BAKE, depthTest: false }));
    bake.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const one = new THREE.Scene();
    one.add(bake);
    renderer.setRenderTarget(stoneTarget);
    renderer.render(one, camera);
    renderer.setRenderTarget(null);
    bake.geometry.dispose();
    (bake.material as THREE.Material).dispose();
  }
  const sun = new THREE.Vector3(-0.76, 0.56, 0.33).normalize();
  const sunU = new THREE.Vector3(0, 1, 0).cross(sun).normalize();
  const sunV = sun.clone().cross(sunU);
  const shared = {
    uBall: { value: Array.from({ length: BALLS }, () => new THREE.Vector4()) }, uVeil: { value: Array.from({ length: VEILS }, () => new THREE.Vector4()) },
    uSun: { value: sun }, uSunU: { value: sunU }, uSunV: { value: sunV }, uPane: { value: new THREE.Vector4() }, uEye: { value: new THREE.Vector3() },
    uRows: { value: 1 }, uClock: { value: 0 }, uNight: { value: 0 }, uSize: { value: small ? 0.0088 : 0.0052 },
  };
  const ground = {
    ...shared, uStone: { value: stoneTarget.texture }, uSpin: { value: Array.from({ length: BALLS }, () => new THREE.Matrix3()) },
    uKnife: { value: Array.from({ length: BALLS }, () => new THREE.Vector4(0, 0, 1, -2)) }, uDim: { value: new Array<number>(BALLS).fill(1) },
    uPixel: { value: 0.001 }, uBeam: { value: 1 }, uEdge: { value: small ? 2.3 : 1.55 }, uUnproject: { value: new THREE.Matrix4() },
  };
  const filler = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCENE_VERTEX, fragmentShader: SCENE_FRAGMENT, uniforms: ground, depthTest: false, depthWrite: false }));
  filler.renderOrder = -1;
  scene.add(filler);
  const sprig = small ? createSprig(-0.35, 1.55, 0.34, 0.62) : createSprig(-3.05, 0.98, 0.24, 0.72);
  for (const flat of [1, 0]) {
    const mesh = new THREE.Mesh(sprig, new THREE.ShaderMaterial({ vertexShader: LEAF_VERTEX, fragmentShader: LEAF_FRAGMENT, uniforms: { ...shared, uFlat: { value: flat } }, transparent: true, side: THREE.DoubleSide, depthTest: !flat, depthWrite: !flat }));
    mesh.frustumCulled = false;
    mesh.renderOrder = flat ? 0 : 1;
    scene.add(mesh);
  }
  const motes = new THREE.BufferGeometry();
  const count = small ? 110 : 260;
  motes.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: 3 * count }, (_, i) => {
    const u = ((Math.floor(i / 3) + 1) * [0.754877666, 0.569840296, 0.438579][i % 3]) % 1;
    return [(u - 0.5) * (small ? 5 : 10), u * 4.6, (u - 0.6) * 5][i % 3];
  }), 3));
  motes.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: count }, (_, i) => (i * 0.618034) % 1), 1));
  const air = new THREE.Points(motes, new THREE.ShaderMaterial({ vertexShader: MOTE_VERTEX, fragmentShader: MOTE_FRAGMENT, uniforms: shared, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  air.frustumCulled = false;
  air.renderOrder = 5;
  scene.add(air);

  const dust = createDust(deepest);
  const clouds = dust.points(shared);
  scene.add(...clouds);
  const thread = createThread(shared);
  scene.add(thread.points);
  thread.lay(STARTS[0], WALK);

  // ---- where things stand, and where they are going
  let free = calm;
  let clock = 0;
  const want = {
    view: 'fruits' as View, level: 1, subject: 0, shown: [true, true, true, true], turned: [false, false, false, false],
    depth: deepest, knife: 0,
  };
  const now = {
    level: calm ? 1 : 0, loose: calm ? 1 : 0, dust: 0, bare: 0, open: 0, knife: 0, grow: deepest, starts: STARTS.length,
    alpha: [1, 1, 1, 1], part: [0, 0, 0, 0], flush: [0, 0, 0, 0], aside: [0, 0, 0, 0], skin: 0,
    thread: 0, done: 0, wide: 0, close: 0, night: 0,
  };
  const spins = Array.from({ length: 4 }, () => new THREE.Quaternion());
  const spinning = { slot: 0, x: 0, y: 0 };
  const look = { azim: 0, elev: 0, azimTo: 0, elevTo: 0 };
  let picked = false;

  /** The opening as a film: everything depends on the time alone */
  const film = (t: number) => {
    const T = TIMES;
    now.open = pace(t, T.cut + 0.9, T.cut + 2.7) * (1 - pace(t, T.point - 1.3, T.point - 0.1));
    now.close = pace(t, T.point - 0.7, T.point + 1.8) * (1 - pace(t, T.proof - 1.6, T.proof + 0.9));
    const back = pace(t, T.proof - 1.5, T.proof + 0.2);
    now.dust = pace(t, T.many, T.many + 0.5) * (1 - pace(t, T.proof - 0.1, T.proof + 0.8));
    // The skin gives way only when the grains cover it
    now.bare = pace(t, T.many + 2.6, T.many + 5.0) * (1 - pace(t, T.proof - 0.5, T.proof + 0.6));
    now.skin = pace(t, T.proof - 0.8, T.proof + 0.3);
    now.night = pace(t, T.point, T.point + 1.8) * (1 - back);
    now.done = clamp((t - T.point - 1.3) / 0.86, 0, 5);
    now.thread = pace(t, T.point + 0.5, T.point + 1.3) * (1 - pace(t, T.many + 2.6, T.many + 4));
    now.grow = clamp((t - T.many - 0.1) / 0.62, 0, deepest);
    now.starts = t < T.many ? 0 : 1 + 7 * pace(t, T.many + 2.2, T.many + 4.2);
    const lift = T.lift;
    const apart = pace(t, lift, lift + 1.7) * (1 - back);
    now.wide = apart;
    now.part = [pace(t, lift + 1.9, lift + 3.6) * (1 - back), 0, 0, 0];
    now.flush = [pace(t, lift + 3.2, lift + 4.2) * (1 - back), 0, 0, 0];
    now.aside = [apart, mix(-apart, apart, pace(t, lift + 4.3, lift + 5.6)), -apart, -apart];
    now.alpha = [1, 1, 1, 1];
    now.level = clamp((t - T.proof - 1.1) / (T.over - T.proof - 1.6), 0, 1);
    now.loose = 1;
    want.level = 1;
  };
  const ease = (from: number, to: number, rate: number, dt: number) => (calm ? to : Math.abs(to - from) < 0.0005 ? to : from + (to - from) * (1 - Math.exp(-dt * rate)));
  const travel = (dt: number) => {
    const inside = want.view !== 'fruits';
    // A closer look waits until the fruits have come to rest, and the fruits wait until they are whole again
    const resting = Math.abs(now.level - want.level) < 1e-6;
    const whole = now.dust < 0.02 && now.bare < 0.02 && now.open < 0.02;
    const step = dt / PARTING;
    if (calm) now.level = want.level;
    else if (whole && !inside) now.level += clamp(want.level - now.level, -step * 1.3, step);
    else if (!resting) now.level += clamp(Math.round(now.level) - now.level, -step * 3, step * 3);
    const settled = Math.abs(now.level - Math.round(now.level)) < 1e-6;
    now.loose = ease(now.loose, settled && now.level === 1 && !inside ? 1 : 0, 1.4, dt);
    const ready = settled && (now.loose < 0.03 || want.subject === 0 || now.level !== 1);
    now.dust = ease(now.dust, want.view === 'dust' && ready && now.open < 0.1 ? 1 : 0, 2.6, dt);
    now.bare = ease(now.bare, now.dust > 0.6 ? 1 : 0, 2.6, dt);
    now.open = ease(now.open, want.view === 'knife' && ready && now.dust < 0.1 ? 1 : 0, 2.8, dt);
    now.close = ease(now.close, inside ? 1 : 0, 2.0, dt);
    now.night = ease(now.night, want.view === 'dust' ? 0.8 : 0, 2.2, dt);
    now.knife = ease(now.knife, want.knife / 10, 7, dt);
    now.wide = ease(now.wide, 0, 2, dt);
    now.skin = ease(now.skin, 0, 4, dt);
    now.grow = calm ? want.depth : now.grow + clamp(want.depth - now.grow, -dt * 3.2, dt * 1.6);
    now.starts = ease(now.starts, STARTS.length, 4, dt);
    for (let l = 0; l < 4; l++) {
      now.alpha[l] = ease(now.alpha[l], want.shown[l] ? 1 : 0, 4, dt);
      now.part[l] = ease(now.part[l], want.turned[l] ? 1 : 0, 2.1, dt);
      now.flush[l] = ease(now.flush[l], want.turned[l] && now.part[l] > 0.9 ? 1 : 0, 3, dt);
      now.aside[l] = ease(now.aside[l], 0, 2.5, dt);
    }
    now.thread = ease(now.thread, picked && want.view === 'dust' ? 1 : 0, 5, dt);
    now.done = calm ? thread.turns : Math.min(thread.turns, now.done + dt * 2.4);
    if (!settled) for (const q of spins) q.slerp(new THREE.Quaternion(), 1 - Math.exp(-dt * 3));
  };

  const matrix = new THREE.Matrix4();
  const spinMatrix = (q: THREE.Quaternion) => new THREE.Matrix3().setFromMatrix4(matrix.makeRotationFromQuaternion(q));
  let balls: Ball[] = [];
  let halves: Ball[] = [];
  let middle: Spot3 = [0, 1, 0];

  const arrange = () => {
    const stageTwo = now.level > 1;
    const s = stageTwo ? now.level - 1 : now.level;
    const [from, to] = stageTwo ? [places[1], places[2]] : [places[0], places[1]];
    // The second fruit takes its time: at rest its two pieces hover just short of meeting
    const breath = calm ? 0 : Math.sin(clock * 0.42);
    const late = stageTwo ? s : Math.min(s, 1 - now.loose * (0.098 - 0.030 * breath));
    const around = places[Math.round(now.level)];
    const subject = Math.min(want.subject, around.length - 1);
    // The others step aside, dust and all, while one is looked into
    const clear = (at: Spot3): Spot3 => (at === around[subject] || !free ? at : [at[0] + Math.sign(at[0] - around[subject][0]) * (now.night * (small ? 2.8 : 0.9) + now.open * 1.7), at[1], at[2]]);
    balls = [];
    for (const [j, home] of from.entries()) {
      if (leaving(s) > 0.001) balls.push({ at: home, solid: leaving(s), dim: 1, spin: spins[from.length === 1 ? 0 : j], knife: WHOLE_BALL });
      for (const c of [0, 1]) {
        const t = c ? late : s;
        const goal = clear(to[2 * j + c]);
        if (arriving(t) > 0.001) balls.push({ at: goal, solid: arriving(t), dim: 1, spin: spins[2 * j + c], knife: WHOLE_BALL });
        const busy = s > 0 && t < 1;
        for (const l of [2 * c, 2 * c + 1] as Letter[]) {
          const p = parting(l, t, home, goal, small, stageTwo ? 0.55 : 1);
          const turning = spins[from.length === 1 ? 0 : j].clone().slerp(spins[2 * j + c], pace(t, 0.5, 0.8));
          dust.pose(j, l, spinMatrix(turning), p.part, p.at, busy ? p.alpha : 0, 0, p.gold);
        }
      }
      if (!stageTwo) four((l) => dust.pose(1, l, new THREE.Matrix3(), 0, [0, 1, 0], 0, 0, 0));
    }
    if (now.level === 0) { balls = [{ at: places[0][0], solid: 1, dim: 1, spin: spins[0], knife: WHOLE_BALL }]; four((l) => dust.pose(0, l, new THREE.Matrix3(), 0, [0, 1, 0], 0, 0, 0)); }
    halves = [];
    middle = around[subject];
    const own = balls.find((b) => b.at === middle);
    if (own && now.dust + now.bare > 0.001) {
      // The dust of the fruit that is looked into lies in the second cloud
      own.solid = 1 - pace(now.bare, 0.05, 0.95);
      const spin = spinMatrix(own.spin);
      const rise = now.bare * 0.16;
      // Where all four colours lie together, they begin to look like the skin again
      const together = 0.34 * Math.min(...now.alpha) * (1 - Math.max(...now.part)) * (1 - Math.max(...now.aside));
      for (const l of [0, 1, 2, 3] as Letter[]) {
        const at: Spot3 = [middle[0] + now.aside[l] * (small ? 0.35 : 1.24), middle[1] + rise + (small ? (now.aside[l] + now.wide) * 1.14 : 0), middle[2]];
        dust.pose(1, l, spin, now.part[l], at, now.alpha[l] * pace(now.dust, 0, 0.9), now.flush[l], Math.max(now.skin, together));
      }
    }
    for (const b of balls) if (b !== own) {
      b.dim = (1 - 0.78 * now.night) * (1 - 0.4 * now.open);
    }
    if (own && !free) own.dim = 1 - 0.55 * now.night;
    if (own && now.open > 0.002) {
      const open = now.open;
      const d = now.knife;
      halves = FACES.map((face, i) => {
        const turned = new THREE.Quaternion().setFromUnitVectors(KNOT.clone().multiplyScalar(i ? -1 : 1), face);
        const keep = i ? 1 : -1;
        const floor = -lowest(face.y, i ? -d : d);
        const reach = (i ? 1 : -1) * (small ? 0.72 : 1.16);
        return {
          ...own, at: [middle[0] + open * (reach + (small ? 0 : 0.35)), mix(middle[1], floor, open), middle[2] + open * (i ? -0.40 : small ? 0.35 : -0.15)] as Spot3,
          spin: own.spin.clone().slerp(turned, open), knife: [KNOT.x * keep, KNOT.y * keep, KNOT.z * keep, d * keep] as Ball['knife'],
        };
      });
      balls = [...balls.filter((b) => b !== own), ...halves];
    }
  };

  /** Where the camera stands: what it looks at, and from how far */
  const frame = () => {
    const narrow = size.w / size.h;
    const fit = (wide: number) => Math.max(wide / (2 * TAN * narrow), 1);
    const shots = small ? [[0, 1.15, fit(4.0)], [0.1, 1.25, fit(4.35)], [0, 1.1, fit(5.1)]] : [[0, 1.26, Math.max(9.9, fit(7.2))], [0.05, 1.24, Math.max(10.0, fit(7.8))], [0, 1.25, fit(11.6)]];
    const i = Math.min(1, Math.floor(now.level)), t = now.level - i;
    const away = shots[i].map((v, k) => mix(v, shots[i + 1][k], pace(t, 0.1, 0.9)));
    const bump = Math.sin(Math.PI * clamp(t / 0.94, 0, 1)) ** 2;
    away[2] += bump * (small ? 2.0 : 1.9);
    away[1] += bump * (small ? 0.9 : 0.42);
    const nearer = want.view === 'knife' || (!free && now.open > 0) ? (small ? fit(3.7) : 7.6) : small ? fit(free ? 2.95 : 2.5) : 6.5;
    const close = [middle[0] + (small ? 0 : 0.35) * now.open, middle[1] + 0.12 + (small ? 1.5 : 0) * now.wide, mix(nearer, small ? fit(3.2) : 8.3, now.wide)];
    const [x, y, far] = away.map((v, k) => mix(v, close[k], now.close));
    const azim = look.azim + 0.07 + (calm ? 0 : 0.018 * Math.sin(clock * 0.11));
    const elev = clamp(mix(small ? 0.20 : 0.155, 0.12, now.close) + look.elev + (calm ? 0 : 0.006 * Math.sin(clock * 0.17)), 0.03, 0.7);
    const z = mix(0, middle[2], now.close);
    camera.position.set(x + far * Math.cos(elev) * Math.sin(azim), y + far * Math.sin(elev), z + far * Math.cos(elev) * Math.cos(azim));
    camera.near = 0.1;
    camera.lookAt(x, y, z);
    camera.setViewOffset(size.w, size.h, 0, -size.h * (small ? (free && want.view === 'dust' ? -0.07 : 0) * now.close : 0.045), size.w, size.h);
    camera.updateMatrixWorld();
  };

  const draw = () => {
    arrange();
    frame();
    const eye = camera.position;
    shared.uEye.value.copy(eye);
    const away = (at: Spot3) => Math.hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z);
    balls.sort((p, q) => away(q.at) - away(p.at));
    for (let i = 0; i < BALLS; i++) {
      const b = balls[i];
      shared.uBall.value[i].set(...(b ? b.at : [0, -9, 0] as Spot3), b ? b.solid : 0);
      if (!b) continue;
      ground.uSpin.value[i].copy(spinMatrix(b.spin)).transpose();
      ground.uKnife.value[i].set(...b.knife);
      ground.uDim.value[i] = b.dim;
    }
    dust.clouds.forEach((own, j) => own.uShow.value.forEach((show, l) => {
      const at = own.uAt.value[l];
      shared.uVeil.value[4 * j + l].set(at.x, at.y, at.z, 0.24 * show.x * (now.grow / deepest));
    }));
    const many = clamp(now.level - 1, 0, 1);
    const wide = mix(small ? 2.3 : 2.35, small ? 3.0 : 3.5, many);
    shared.uPane.value.set(0.05, mix(0.80, 0.62, many), wide, mix(2.66, 3.5, many));
    shared.uNight.value = now.night;
    const parted = now.level % 1;
    ground.uBeam.value = 1 + 1.1 * pace(parted, 0.05, 0.35) * (1 - pace(parted, 0.7, 1)) * (1 - now.close);
    shared.uRows.value = stage.rows / (2 * TAN);
    ground.uPixel.value = (2 * TAN) / stage.rows;
    ground.uUnproject.value.copy(camera.projectionMatrix).multiply(matrix.copy(camera.matrixWorldInverse).setPosition(0, 0, 0)).invert();
    // Four fruits share the grains, half of the starting points for each pair
    const halved = now.level > 1 && now.level < 2;
    dust.geometry.setDrawRange(0, halved ? dust.total / 2 : dust.total);
    dust.clouds.forEach((own, j) => {
      const looked = j === 1 && now.dust + now.bare > 0.001;
      own.uGrow.value = looked || (!free && j === 1) ? now.grow : deepest;
      own.uStarts.value = looked ? now.starts : STARTS.length;
      const seen = own.uShow.value.some((show) => show.x > 0.004);
      clouds[2 * j].visible = clouds[2 * j + 1].visible = seen;
    });
    thread.points.visible = now.thread > 0.01;
    if (thread.points.visible) {
      thread.head(now.done);
      const holder = free ? spins[want.subject] : spins[0];
      thread.own.uTurnAll.value.copy(spinMatrix(holder)).multiply(BASE);
      thread.own.uMiddle.value.set(middle[0], middle[1] + now.bare * 0.16, middle[2]);
      thread.own.uAlpha.value = now.thread;
    }
  };

  const onScreen = (at: Spot3) => {
    const v = new THREE.Vector3(...at).project(camera);
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h };
  };
  const radius = (at: Spot3) => size.h / (2 * TAN * Math.hypot(camera.position.x - at[0], camera.position.y - at[1], camera.position.z - at[2]));

  const tell = () => {
    panel.set({ view: want.view, level: want.level, shown: want.shown, turned: want.turned, depth: want.depth, knife: want.knife });
    const grains = (n: number) => n.toLocaleString('en');
    const places = STARTS.length * (2 * 3 ** want.depth - 1);
    if (want.view === 'dust') panel.read(want.depth ? `${STARTS.length} starting points, up to ${want.depth} ${want.depth === 1 ? 'turn' : 'turns'}: ${grains(places)} places` : `${STARTS.length} starting points, no turn yet`, want.depth ? covering(want.depth, STARTS.length, want.shown, want.turned) : '', free);
    else if (want.view === 'knife') panel.read(...weighed(want.knife), free);
    else panel.read(['One fruit', 'Two fruits from one', 'Four fruits from one'][want.level], want.level ? 'Pieces turned and moved, none of them stretched' : 'Nothing has been moved yet', free);
    const shown = now.open > 0.9 && halves.length ? (now.open - 0.9) * 10 : 0;
    const parts = cutInTwo(Math.round(now.knife * 10));
    [0, 1].forEach((i) => {
      if (!shown) { panel.tag(i, '', 0, 0, 0); return; }
      const at = halves[i].at;
      const p = onScreen([at[0] + (i ? 0.1 : -0.15), 0, at[2] + 1.0]);
      panel.tag(i, grams(parts[i]), p.x, Math.min(p.y + (small ? 16 : 12), size.h - (small ? 235 : 145)), shown);
    });
  };

  const begin = () => {
    if (free) return;
    free = true;
    // Whatever the film was doing, go on from there to the two fruits
    want.subject = 0;
    want.level = 1;
    now.level = clock < TIMES.proof ? 0 : now.level;
    if (clock < TIMES.many) { now.grow = deepest; now.starts = STARTS.length; }
    panel.show();
    panel.dim(1);
  };
  const forget = () => { picked = false; };
  const enter = (view: View, subject = want.subject) => {
    want.subject = Math.min(subject, places[want.level].length - 1);
    want.view = view;
    forget();
  };
  const turnSay = (l: number) => say(turnedSay(l, !want.turned[l]));
  const panel = createPanel(container, small, deepest, {
    count(level) {
      const before = want.level;
      begin();
      want.view = 'fruits';
      want.level = level;
      want.subject = 0;
      forget();
      say(level === 1 && before === 1 ? CLOSING : DOUBLING[level]);
    },
    view(to) {
      begin();
      if (want.view === to) { enter('fruits'); say(INVITE); return; }
      enter(to);
      say(to === 'dust' ? DUST : KNIFE);
    },
    show(l) { want.shown[l] = !want.shown[l]; forget(); say(shownSay(l, want.shown[l], layers(want.shown, want.turned)[l] > 0)); },
    turn(l) { want.turned[l] = !want.turned[l]; want.shown[l] = true; forget(); turnSay(l); },
    depth(to) { want.depth = to; forget(); say(deepSay(to)); },
    knife(to) { want.knife = to; say(KNIFE); },
  });
  if (calm) { panel.show(); panel.dim(1); say(STILL); }

  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    if (!free && clock > TIMES.over) begin();
    shared.uClock.value = calm ? 7 : clock;
    const soft = calm ? 1 : 1 - Math.exp(-dt * 6);
    look.azim += (look.azimTo - look.azim) * soft;
    look.elev += (look.elevTo - look.elev) * soft;
    if (!calm && free && Math.abs(spinning.x) + Math.abs(spinning.y) > 1e-4) {
      spin(spinning.slot, spinning.x * dt, spinning.y * dt);
      spinning.x *= Math.exp(-dt * 2.2);
      spinning.y *= Math.exp(-dt * 2.2);
    }
    if (free) travel(dt); else film(clock);
    draw();
    tell();
    if (!free) panel.dim((clock - TIMES.point) / 2);
  });

  // ---- the visitor
  const spin = (slot: number, x: number, y: number) => {
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    spins[slot].premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), x)).premultiply(new THREE.Quaternion().setFromAxisAngle(right, y)).normalize();
  };
  /** The fruit under the finger */
  const under = (x: number, y: number) => {
    const around = places[Math.round(now.level)];
    let found = -1, best = Infinity;
    around.forEach((at, i) => {
      if (want.view !== 'fruits' && i !== want.subject) return;
      const p = onScreen(at);
      const far = Math.hypot(p.x - x, p.y - y) / radius(at);
      if (far < 1.08 && far < best) { best = far; found = i; }
    });
    return found;
  };
  let held = -1;
  let entered = false;
  const down = (e: PointerEvent) => {
    const box = container.getBoundingClientRect();
    held = under(e.clientX - box.left, e.clientY - box.top);
    spinning.x = spinning.y = 0;
    entered = false;
  };
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    const by = e.key === '+' || e.key === '=' ? 1 : e.key === '-' ? -1 : 0;
    if (!by || want.view === 'fruits') return;
    if (want.view === 'dust') { want.depth = clamp(want.depth + by, 0, deepest); forget(); say(deepSay(want.depth)); } else want.knife = clamp(want.knife + by, -7, 7);
  };
  container.addEventListener('pointerdown', down);
  container.addEventListener('keydown', keys);

  return {
    drag(dx, dy, at) {
      begin();
      const slot = at ? held : want.view === 'fruits' ? (want.level ? 1 : 0) : want.subject;
      if (slot < 0 || want.view === 'knife') {
        look.azimTo = clamp(look.azimTo - (dx / size.w) * 1.1, -0.45, 0.45);
        look.elevTo = clamp(look.elevTo + (dy / size.h) * 0.8, -0.08, 0.4);
        return;
      }
      const k = 1 / radius(places[Math.round(now.level)][slot] ?? middle);
      spin(slot, dx * k, dy * k);
      spinning.slot = slot;
      spinning.x = clamp(dx * k * 22, -2.4, 2.4);
      spinning.y = clamp(dy * k * 22, -2.4, 2.4);
    },
    tap(x, y) {
      const early = !free;
      begin();
      if (early) { say(INVITE); return; }
      if (want.view === 'knife') { say(KNIFE); return; }
      // The keyboard always means a fruit, wherever it lies
      const on = entered ? Math.max(under(x, y), 0) : under(x, y);
      if (want.view === 'fruits') {
        // A grain of the fruit that is still closing
        const veil = now.level === 1 && now.loose > 0.5 ? dust.nearest(0, x, y, 9, camera, size) : null;
        if (veil && on === 1) { say(grainSay(made(dust.table, veil.word).reverse(), veil.first === 2)); return; }
        if (on < 0) { say(INVITE); return; }
        enter('dust', on);
        say(DUST);
        return;
      }
      const grain = on >= 0 && now.dust > 0.5 ? dust.nearest(1, x, y, 26, camera, size) : null;
      if (!grain) { forget(); say(DUST); return; }
      const word = made(dust.table, grain.word);
      const turned = want.turned[grain.first] ?? false;
      // A turned grain lies where its word leads without the last turn
      thread.lay(STARTS[grain.start], turned ? word.slice(0, -1) : word);
      picked = true;
      now.done = 0;
      say(grainSay([...word].reverse(), turned));
    },
    hover(at) { container.style.cursor = at && free && under(at.x, at.y) >= 0 ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('keydown', keys);
      container.style.cursor = '';
      stoneTarget.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
}
