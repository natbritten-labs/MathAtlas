import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { crossing, roundness, settle, signedArea, spread, type Flow } from '@/lib/geometric-flows/agate';
import { POINTS, SHAPES, wildLine, type Shape } from '@/lib/geometric-flows/wild-lines';
import { createFielder, MARGIN, type Field } from './field';
import { createLines, momentOf } from './lines';
import { paintBands, type Stone } from './palette';
import { createPanel } from './panel';
import { LEDGE_FRAGMENT, PICTURE_FRAGMENT, PICTURE_VERTEX, SHOW_FRAGMENT, SHOW_VERTEX, SKY_FRAGMENT, SKY_VERTEX, SLAB_FRAGMENT, SLAB_VERTEX, SOLID_VERTEX } from './shaders';
import { solve } from './solve';
import { bandWords, CHOSEN, CROSSED, DRAW, figures, INVITE, SHORT, STILL, TIMES } from './words';

const FOV = 26;
const THICK = 0.13;
/** How high above the ledge the stand holds a stone */
const LIFT = 0.03;
/** Seconds from the first line to the last, when the visitor lets it grow */
const GROWING = 11;
/** Where Enter stops, as shares of the line’s time */
const STEPS = [0.02, 0.1, 0.25, 0.45, 0.65, 0.85, 0.97];
const OVAL = { x: 1.72, y: 1.12 };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A little slower at both ends than in between */
const pace = (w: number) => 0.45 * w + 0.55 * w * w * (3 - 2 * w);

/** Repeatable random numbers for the noise */
function grains(): THREE.DataTexture {
  let s = 7;
  const data = Uint8Array.from({ length: 256 * 256 * 4 }, () => ((s = (s * 1103515245 + 12345) % 2147483648) / 8388608) & 255);
  const t = new THREE.DataTexture(data, 256, 256, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Size and footing of a stone in the room */
function standing(flow: Flow, high: number, wide: number) {
  const p = flow.lines;
  const n = 2 * flow.count;
  let [x0, x1, y0, y1] = [9, -9, 9, -9];
  for (let i = 0; i < n; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  const size = Math.min(high / (y1 - y0), wide / (x1 - x0));
  const low: number[] = [];
  let grip = 0;
  for (let i = 0; i < n; i += 2) if (p[i + 1] < y0 + 0.05) low.push(p[i]);
  const foot = low.reduce((a, b) => a + b, 0) / low.length;
  for (let i = 0; i < n; i += 2) if (p[i + 1] < y0 + 0.1 && Math.abs(p[i] - foot) < 0.4) grip = Math.max(grip, Math.abs(p[i] - foot));
  const last = p.subarray(2 * (flow.times.length - 1) * flow.count);
  const middle = (c: number) => last.reduce((sum, v, i) => sum + (i % 2 === c ? v : 0), 0) / flow.count;
  return {
    size, x: (-size * (x0 + x1)) / 2, y: LIFT + size * (0.03 - y0), foot: foot * size, grip: grip * size,
    eye: new THREE.Vector2(middle(0), middle(1)),
  };
}

export const createRoom = (first: Flow) => (container: HTMLElement, { calm, say }: RoomOptions): Room | null => {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.13, radius: 0.7, threshold: 0.85 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = FOV;
  const tall = container.clientWidth / container.clientHeight < 0.8;
  let gone = false;

  const fielder = createFielder(renderer);
  const noise = grains();
  const flows = new Map<Stone, Flow>([['coast', first]]);
  const pictures = new Map<Stone, { target: THREE.WebGLRenderTarget; half: THREE.Vector2 }>();
  const tables = new Map<Stone, THREE.DataTexture>();
  const bandsOf = (s: Stone) => { const t = tables.get(s) ?? paintBands(s); tables.set(s, t); return t; };

  // ---- what the stone shaders share
  const stoneUniforms = () => ({
    uArrival: { value: null as THREE.Texture | null }, uEdge: { value: null as THREE.Texture | null }, uBands: { value: null as THREE.Texture | null }, uNoise: { value: noise },
    uHalf: { value: new THREE.Vector2(1, 1) }, uNow: { value: 0 }, uVeil: { value: 0 }, uLight: { value: 1 },
    uLamp: { value: new THREE.Vector2() }, uEyeAt: { value: new THREE.Vector2() }, uOval: { value: new THREE.Vector2(OVAL.x, OVAL.y) }, uBlank: { value: 0 },
  });
  const over = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const dusk = { value: 1 };
  const eye = { value: new THREE.Vector3() };
  const light = { value: 1 };

  // ---- a flat picture of a stone, with the light behind it
  const flat = stoneUniforms();
  const painter = screenFiller(new THREE.ShaderMaterial({ vertexShader: PICTURE_VERTEX, fragmentShader: PICTURE_FRAGMENT, uniforms: flat, depthTest: false, depthWrite: false }));
  const easel = new THREE.Scene();
  easel.add(painter);
  const paint = (stone: Stone, field: Field, from: Partial<Record<keyof typeof flat, { value: unknown }>>) => {
    let to = pictures.get(stone);
    if (!to || !to.half.equals(field.half)) {
      to?.target.dispose();
      const wide = small ? 512 : 768;
      const long = Math.max(field.half.x, field.half.y);
      to = {
        half: field.half.clone(),
        target: new THREE.WebGLRenderTarget(Math.round((wide * field.half.x) / long), Math.round((wide * field.half.y) / long), {
          type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
        }),
      };
      pictures.set(stone, to);
    }
    Object.assign(flat.uArrival, { value: field.arrival.texture });
    Object.assign(flat.uEdge, { value: field.edge.texture });
    flat.uHalf.value.copy(field.half);
    Object.assign(flat.uBands, { value: bandsOf(stone) });
    for (const k of ['uNow', 'uVeil', 'uLight', 'uBlank'] as const) flat[k].value = (from[k]?.value as number | undefined) ?? (k === 'uLight' ? 1 : 0);
    flat.uLamp.value.copy((from.uLamp?.value as THREE.Vector2 | undefined) ?? new THREE.Vector2(0.25, 0.25));
    flat.uEyeAt.value.copy(standing(flows.get(stone)!, 1, 1).eye);
    renderer.setRenderTarget(to.target);
    renderer.render(easel, camera);
    renderer.setRenderTarget(null);
    return to;
  };

  // ---- the evening and the ledge
  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms: { uUnproject: { value: new THREE.Matrix4() }, uDusk: dusk, uLow: { value: 0 } }, depthTest: false, depthWrite: false }));
  sky.renderOrder = -2;
  scene.add(sky);
  const solid = (geometry: THREE.BufferGeometry, metal: number, order: number) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader: SOLID_VERTEX, fragmentShader: LEDGE_FRAGMENT, depthTest: false, depthWrite: false, transparent: metal > 0,
      uniforms: { uEye: eye, uDusk: dusk, uLight: light, uMetal: { value: metal }, uShown: { value: 1 }, uNoise: { value: noise } },
    }));
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  /** Where the ledge meets the window. Towards the room it goes on under the visitor. */
  const WINDOW = -5;
  solid(new THREE.PlaneGeometry(40, 20).rotateX(-Math.PI / 2).translate(0, 0, WINDOW + 10), 0, -1);

  // ---- the stones that stand around, each with its mirror picture and its light on the ledge
  const plane = new THREE.PlaneGeometry(1, 1);
  const lying = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  // A stand of dark metal: a thin plate, and pegs that hold the stone from behind and in front
  const peg = (x: number, z: number, high: number) => new THREE.CylinderGeometry(0.009, 0.009, high, 12).translate(x, high / 2 + 0.02, z);
  const frame = [
    mergeGeometries([new THREE.BoxGeometry(0.52, 0.02, 0.28).translate(0, 0.01, 0), peg(-0.14, -0.095, 0.16), peg(0.14, -0.095, 0.16)])!,
    mergeGeometries([peg(-0.14, 0.095, 0.11), peg(0.14, 0.095, 0.11)])!,
  ];
  const actor = (order: number, main: boolean) => {
    const show = (mode: number) => {
      const mesh = new THREE.Mesh(mode === 2 ? lying : plane, new THREE.ShaderMaterial({
        vertexShader: SHOW_VERTEX, fragmentShader: SHOW_FRAGMENT, ...over,
        uniforms: { uPicture: { value: null as THREE.Texture | null }, uBlur: { value: new THREE.Vector2() }, uBright: { value: 1 }, uMode: { value: mode }, uEye: eye, uFoot: { value: 0.5 }, uShown: { value: 1 }, uWide: { value: new THREE.Vector2(1, 1) } },
      }));
      mesh.renderOrder = mode === 2 ? 0 : mode === 1 ? 1 : order + 1;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    };
    return { front: main ? null : show(0), mirror: show(1), cast: show(2), rods: [solid(frame[0], 1, order), solid(frame[1], 1, order + 3)] };
  };
  type Actor = ReturnType<typeof actor>;
  interface Place { x: number; z: number; size: number; yaw: number }
  const place = (a: Actor, at: Place, picture: { target: THREE.WebGLRenderTarget; half: THREE.Vector2 }, s: ReturnType<typeof standing>, blur: number, bright: number, shown = 1) => {
    const [w, h] = [2 * picture.half.x * s.size, 2 * picture.half.y * s.size];
    const middle = s.y * 1;
    for (const mesh of [a.front, a.mirror, a.cast]) {
      if (!mesh) continue;
      const u = (mesh.material as THREE.ShaderMaterial).uniforms;
      u.uPicture.value = picture.target.texture;
      u.uWide.value.set(w, h);
      u.uBright.value = bright;
      u.uShown.value = shown;
      u.uFoot.value = 0.5 + s.foot / w;
      mesh.visible = shown > 0.004;
      mesh.rotation.y = at.yaw;
      if (mesh === a.cast) { mesh.position.set(at.x + s.x, 0.002, at.z); mesh.scale.set(w, 1, h * 0.95); u.uBlur.value.set(0.012 + blur, 0.13); }
      else if (mesh === a.mirror) { mesh.position.set(at.x + s.x, -middle, at.z); mesh.scale.set(w, -h, 1); u.uBlur.value.set(0.012 + blur, 0.07); }
      else { mesh.position.set(at.x + s.x, middle, at.z); mesh.scale.set(w, h, 1); u.uBlur.value.set(blur, 0); }
    }
    for (const b of a.rods) { b.position.set(at.x + s.x + s.foot, 0, at.z); const k = Math.sqrt(at.size); b.scale.set(clamp(s.grip / 0.15, 0.45 * k, 1.1 * k), k, k); b.rotation.y = at.yaw; (b.material as THREE.ShaderMaterial).uniforms.uShown.value = a.front ? shown : 1; }
  };

  const PLACES: Place[] = tall
    ? [{ x: -1.25, z: -2.6, size: 0.62, yaw: 0.1 }, { x: 1.3, z: -2.9, size: 0.62, yaw: -0.1 }, { x: -2.5, z: -5.8, size: 0.66, yaw: 0.1 }, { x: 2.6, z: -6, size: 0.66, yaw: -0.1 }, { x: 0.1, z: -5.2, size: 0.66, yaw: 0 }]
    : [{ x: -2.15, z: -1.4, size: 0.58, yaw: 0.2 }, { x: 2.2, z: -1.3, size: 0.56, yaw: -0.2 }, { x: -3.05, z: -2.9, size: 0.84, yaw: 0.3 }, { x: 3.15, z: -3.0, size: 0.80, yaw: -0.3 }, { x: -2.55, z: -0.45, size: 0.30, yaw: 0.25 }];
  const slots: Shape[] = ['flower', 'spiral', 'leaf', 'letter', 'star'];
  /** The one shape that is not standing around: it is in front, or waits while a drawn line has its place */
  let spare: Shape = 'coast';
  const others = PLACES.map((at, i) => ({ at, actor: actor(at.z > 0 ? 36 : 2 + 4 * PLACES.filter((p) => p.z < at.z).length, false), i }));
  others.forEach(({ actor: a }) => { for (const b of a.rods) b.visible = false; });

  // ---- the large stone
  const own = { ...stoneUniforms(), uFrom: { value: new THREE.Vector3() }, uThick: { value: THICK }, uFront: { value: 1 }, uFlash: { value: 0 }, uSpan: { value: new THREE.Vector2(1, 1) } };
  const hero = { stone: 'coast' as Stone, flow: first, field: null as Field | null, s: standing(first, 1, 1), actor: actor(30, true) };
  const slab = new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: SLAB_VERTEX, fragmentShader: SLAB_FRAGMENT, uniforms: own, ...over }));
  slab.renderOrder = 31;
  slab.frustumCulled = false;
  const body = new THREE.Group();
  const lines = createLines(POINTS, 0.002);
  body.add(slab, ...lines.meshes);
  lines.meshes.forEach((m) => { m.renderOrder = 32; });
  scene.add(body);
  const HIGH = 2;
  const WIDE = tall ? 2.3 : 3.3;
  /** Where the stone stands, easing to its proper place after a drawing */
  const pose = { size: 1, x: 0, y: 0 };
  let dirty = true;
  const stand = (stone: Stone, flow: Flow) => {
    hero.field?.dispose();
    Object.assign(hero, { stone, flow, field: fielder.make(flow, small ? 1536 : 2560), s: standing(flow, HIGH, WIDE) });
    const { field, s } = hero;
    own.uArrival.value = field!.arrival.texture;
    own.uEdge.value = field!.edge.texture;
    own.uHalf.value.copy(field!.half);
    own.uBands.value = bandsOf(stone);
    own.uEyeAt.value.copy(s.eye);
    own.uBlank.value = 0;
    own.uSpan.value.copy(field!.half).multiplyScalar(2);
    Object.assign(pose, { size: s.size, x: s.x, y: s.y });
    dirty = true;
  };
  stand('coast', first);

  /** The others arrive one at a time, so that no frame waits long */
  const turnOf = (s: Shape) => (s === 'coast' && tall ? 0.3 : 0);
  const fetchFlow = async (s: Shape) => {
    const had = flows.get(s);
    if (had) return had;
    const flow = await solve(wildLine(s, POINTS, turnOf(s)));
    flows.set(s, flow);
    return flow;
  };
  const portrait = (s: Stone) => {
    const flow = flows.get(s)!;
    const field = fielder.make(flow, small ? 640 : 1024);
    paint(s, field, {});
    field.dispose();
  };
  const fill = async () => {
    for (const s of SHAPES) {
      if (s === 'coast') continue;
      await fetchFlow(s);
      await new Promise(requestAnimationFrame);
      if (gone) return;
      if (hero.stone !== s) portrait(s);
    }
  };
  void fill();

  // ---- the state of the room
  let clock = 0;
  let free = calm;
  let words = INVITE;
  const tell = (line: string) => { words = line; say(line); };
  const view = { time: calm ? 1 : 0, playing: false, w: 0, veil: 0, line: 0, arrows: 0, drawn: 2, light: 1, front: 1, flash: 0, wide: 0, close: 0, around: calm ? 1 : 0, picked: false };
  const look = { yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0 };
  /** Goes dark, changes the stone, and comes back */
  const swap = { at: 1, then: null as null | (() => void) };
  const draft = { on: false, held: false, points: [] as number[], closed: false };
  let request = 0;

  const ramp = (from: number, long: number) => smooth((clock - from) / long);
  const film = () => {
    const { dark, line, rule, grow, end, wide, home, over: done } = TIMES;
    const black = ramp(dark - 0.6, 1.3);
    view.close = 1 - ramp(dark - 0.2, 2.6);
    view.time = clock < dark + 0.5 ? 1 : pace(clamp((clock - grow) / (end - grow), 0, 1));
    view.veil = 0;
    view.drawn = clock < line ? -0.01 : clock > line + 4.3 ? 2 : smooth((clock - line) / 4.2) * 1.005;
    view.line = ramp(line - 0.2, 0.4) * (1 - ramp(end - 0.3, 0.5));
    view.arrows = ramp(rule, 1.4) * (1 - ramp(grow - 0.3, 1.2));
    const on = ramp(end - 1.2, 2.2);
    view.light = clock < grow ? mix(1, 0.07, black) : mix(mix(0.07, 0.46, ramp(grow, 2.5)), 1, on);
    view.front = mix(1, 1.5, black * (1 - on));
    view.flash = clock > end - 0.3 ? smooth((clock - end + 0.3) / 0.3) * Math.exp(-Math.max(0, clock - end) * 1.5) : 0;
    view.wide = ramp(wide - 0.8, 3.6) * (1 - ramp(home, done - home));
    view.around = ramp(wide - 2.2, 3);
  };
  const live = (dt: number) => {
    const ease = (from: number, to: number, rate: number) => (calm ? to : from + (to - from) * (1 - Math.exp(-dt * rate)));
    if (view.playing) {
      view.w = Math.min(1, view.w + dt / GROWING);
      view.time = pace(view.w);
      if (view.w >= 1) { view.playing = false; view.flash = 1; }
    }
    const growing = view.playing;
    const part = !growing && !view.picked && view.time < 0.999;
    view.flash = !calm ? view.flash * Math.exp(-dt * 1.5) : draft.on && draft.closed ? view.flash : 0;
    view.veil = ease(view.veil, view.picked ? 1 : part ? 0.20 : 0, 5);
    view.line = ease(view.line, draft.on ? (draft.points.length ? 1 : 0) : view.time < 0.999 ? 1 : 0, 6);
    view.arrows = ease(view.arrows, 0, 5);
    view.drawn = 2;
    view.light = ease(view.light, draft.on ? 0.10 : growing ? 0.55 : 1, 2.2);
    view.front = ease(view.front, draft.on ? 1.7 : growing ? 1.3 : 1, 2.2);
    view.wide = ease(view.wide, 0, 1.2);
    view.close = ease(view.close, 0, 1.6);
    view.around = ease(view.around, draft.on ? 0.25 : 1, 1.6);
  };

  let pixel = 400;
  const aim = () => {
    const { s } = hero;
    const half = Math.tan((FOV * Math.PI) / 360);
    const fits = Math.max(2.12 / (tall ? 0.38 : 0.565), (tall ? 2.44 : 3.7) / camera.aspect) / 2 / half;
    const [wideAway, wideUp] = tall ? [1.5, 0.16] : [1.65, 0.07];
    const k = smooth(view.close);
    const drift = calm ? 0 : clock;
    const near = { x: s.x + s.size * (tall ? 0.42 : 0.80 + 0.025 * drift), y: s.y + s.size * (tall ? 0.52 - 0.02 * drift : 0.20 - 0.018 * drift) };
    const middle = LIFT + HIGH / 2;
    const away = Math.exp(mix(Math.log(mix(fits, fits * wideAway, view.wide)), Math.log(tall ? 2.6 : 2.0), k));
    const [x, y] = [mix(0, near.x, k), mix(middle - 0.08 * view.wide, near.y, k)];
    const sway = calm ? 0 : 0.02 * Math.sin(clock * 0.16);
    const lift = mix(mix(0.19, 0.19 + wideUp, view.wide), 0.02, k);
    camera.position.set(x + away * Math.sin(sway), y + away * Math.sin(lift), away * Math.cos(lift));
    camera.near = 0.05;
    camera.far = 60;
    camera.lookAt(x, y, 0);
    camera.setViewOffset(size.w, size.h, 0, -size.h * mix(tall ? -0.045 : 0.022, tall ? 0.03 : 0.09, k), size.w, size.h);
    camera.updateMatrixWorld();
    eye.value.copy(camera.position);
    pixel = size.h / 2 / half / away;
    const behind = (sky.material as THREE.ShaderMaterial).uniforms;
    behind.uLow.value = camera.position.y / (camera.position.z - WINDOW);
    const m = behind.uUnproject.value as THREE.Matrix4;
    m.copy(camera.projectionMatrix).multiply(new THREE.Matrix4().copy(camera.matrixWorldInverse).setPosition(0, 0, 0)).invert();
  };

  let seen = momentOf(first, 0);
  const old = { now: -1, light: -1, veil: -1, lamp: 9 };
  const draw = (dt: number) => {
    const ease = calm ? 1 : 1 - Math.exp(-dt * 5);
    look.yaw += ((draft.on ? 0 : look.yawTo) - look.yaw) * ease;
    look.pitch += ((draft.on ? 0 : look.pitchTo) - look.pitch) * ease;
    if (swap.at < 1) {
      const before = swap.at;
      swap.at = calm ? 1 : Math.min(1, swap.at + dt / 0.75);
      if (before < 0.5 && swap.at >= 0.5) { swap.then?.(); swap.then = null; }
    }
    const shade = smooth(Math.abs(swap.at - 0.5) * 2);
    aim();
    const settleDown = calm ? 1 : 1 - Math.exp(-dt * 2);
    if (!draft.on) for (const k of ['size', 'x', 'y'] as const) pose[k] += (hero.s[k] - pose[k]) * settleDown;
    const sway = calm || draft.on ? 0 : 0.045 * Math.sin(clock * 0.31) * (1 - view.close);
    body.position.set(pose.x, pose.y, 0);
    body.scale.setScalar(pose.size);
    body.rotation.set(look.pitch - 0.02, look.yaw + sway, 0);
    // However it leans, its foot stays in the block
    const foot = draft.on ? new THREE.Vector3(0, LIFT - pose.y, 0) : new THREE.Vector3(hero.s.foot, LIFT - hero.s.y, 0);
    const low = foot.y;
    foot.applyEuler(body.rotation);
    body.position.y += low - foot.y;
    body.updateMatrixWorld();
    own.uFrom.value.copy(camera.position);
    body.worldToLocal(own.uFrom.value);
    own.uThick.value = THICK / pose.size;
    own.uNow.value = view.time >= 0.9999 ? -1 : Math.sqrt(1 - view.time);
    own.uVeil.value = view.veil;
    own.uLight.value = view.light * shade;
    own.uFront.value = view.front * shade * 0.9;
    own.uFlash.value = view.flash;
    own.uLamp.value.set(0.30 - 2.6 * (look.yaw + sway) + (calm ? 0 : 0.10 * Math.sin(clock * 0.19)), 0.26 + 2.2 * look.pitch);
    light.value = own.uLight.value;
    dusk.value = mix(0.75, 1, view.around) * (1 - 0.3 * view.close);

    if (!draft.on) {
      seen = momentOf(hero.flow, view.time);
      if (view.line > 0.003) lines.lay(seen.line, 6.5 / (pixel * pose.size));
      if (view.arrows > 0.003) lines.point(seen.line, smooth(view.arrows));
    }
    lines.show(view.line * shade * (view.picked ? 1 : 0.85), view.arrows, view.drawn);

    const moved = Math.abs(old.now - own.uNow.value) + Math.abs(old.light - own.uLight.value) + Math.abs(old.veil - own.uVeil.value) + 0.1 * Math.abs(old.lamp - own.uLamp.value.x);
    if (dirty || moved > 0.002) {
      paint(hero.stone, hero.field!, own);
      Object.assign(old, { now: own.uNow.value, light: own.uLight.value, veil: own.uVeil.value, lamp: own.uLamp.value.x });
      dirty = false;
    }
    const here = pictures.get(hero.stone)!;
    place(hero.actor, { x: 0, z: 0, size: 1, yaw: look.yaw + sway }, here, { ...hero.s, ...pose, foot: foot.x }, 0, 1, draft.on ? 0 : 1);
    for (const b of hero.actor.rods) b.position.z = foot.z;
    const soft = mix(0.017, 0.003, view.wide);
    others.forEach(({ at, actor: a, i }) => {
      const s = slots[i];
      const picture = pictures.get(s);
      const flow = flows.get(s);
      // On a tall screen there is no room for the last one until the view widens
      const there = view.around * (i === 4 && tall ? smooth(view.wide * 2) : 1);
      const on = !!picture && !!flow && there > 0.004 && s !== hero.stone;
      for (const m of [a.front!, a.mirror, a.cast, ...a.rods]) m.visible = on;
      if (!on) return;
      place(a, at, picture, standing(flow, 2 * at.size, 2.1 * at.size), soft * (i > 1 ? 1.5 : 1), there * mix(0.8, 0.95, view.wide), there);
    });
  };

  const report = () => {
    const begin0 = { length: hero.flow.lengths[0], area: hero.flow.areas[0] };
    panel.set(draft.on ? 'drawn' : hero.stone, view.time, view.playing);
    panel.read(figures(view.time, seen.length / begin0.length, seen.area / begin0.area, view.time > 0.999 ? 1 : roundness(seen.area, seen.length)), !draft.on && (free || clock > TIMES.grow));
  };

  // ---- the visitor
  const begin = () => {
    if (free) return;
    free = true;
    panel.show();
    panel.dim(1);
    if (clock < TIMES.end + 1) { view.time = 1; view.picked = false; }
  };
  const play = () => { Object.assign(view, { w: 0, time: 0, playing: true, picked: false, veil: 0 }); };
  const change = (then: () => void) => {
    if (calm) { then(); return; }
    swap.then = then;
    // Already going dark, or start from however light it is now
    if (swap.at >= 0.5) swap.at = 1 - swap.at;
  };
  const undraw = () => {
    if (!draft.on) return;
    draft.on = draft.held = false;
    draft.points = [];
    container.style.touchAction = '';
  };
  const choose = async (stone: Stone) => {
    begin();
    const mine = ++request;
    if (stone === 'drawn') {
      if (draft.on) return;
      tell(DRAW);
      change(() => {
        draft.on = true;
        draft.points = [];
        draft.closed = false;
        view.playing = false;
        container.style.touchAction = 'none';
        own.uBlank.value = 1;
        const scale = Math.min(HIGH / (2 * OVAL.y), WIDE / (2 * OVAL.x)) * 0.94;
        own.uSpan.value.set(2 * (OVAL.x + MARGIN), 2 * (OVAL.y + MARGIN));
        Object.assign(pose, { size: scale, x: 0, y: LIFT + OVAL.y * scale });
      });
      return;
    }
    const flow = await fetchFlow(stone);
    if (gone || mine !== request) return;
    tell(CHOSEN[stone]);
    change(() => {
      undraw();
      const i = slots.indexOf(stone);
      if (i >= 0) { slots[i] = spare; spare = stone; }
      // Its last picture was taken in the dark
      if (i >= 0) portrait(slots[i]);
      stand(stone, flow);
      if (calm) Object.assign(view, { time: 1, playing: false, picked: false }); else play();
    });
  };
  const panel = createPanel(container, small, calm, {
    choose: (stone) => void choose(stone),
    time(to) {
      begin();
      if (draft.on) return;
      Object.assign(view, { time: to, playing: false, picked: false, w: 0 });
    },
    grow() {
      begin();
      if (draft.on) return;
      if (view.playing) { view.playing = false; return; }
      if (view.time > 0.995 || view.picked) { play(); return; }
      // Go on from where the slider is
      let [a, b] = [0, 1];
      for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (pace(m) < view.time) a = m; else b = m; }
      Object.assign(view, { w: a, playing: true });
    },
  });
  if (calm) { panel.show(); panel.dim(1); say(STILL); }

  /** The place on the face of the stone under the finger, in units of the line */
  const onFace = (x: number, y: number) => {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const from = body.worldToLocal(ray.ray.origin.clone());
    const to = body.worldToLocal(ray.ray.origin.clone().add(ray.ray.direction));
    const t = -from.z / (to.z - from.z);
    return { x: from.x + t * (to.x - from.x), y: from.y + t * (to.y - from.y) };
  };
  const local = (e: PointerEvent) => { const box = container.getBoundingClientRect(); return onFace(e.clientX - box.left, e.clientY - box.top); };
  const sketch = () => { if (draft.points.length >= 4) lines.lay(spread(draft.points, Math.min(POINTS, draft.points.length / 2)), 6.5 / (pixel * pose.size), false); };
  const finishDrawing = async () => {
    draft.held = false;
    const raw = draft.points;
    const box = [0, 1].map((c) => { const v = raw.filter((_, i) => i % 2 === c); return Math.max(...v) - Math.min(...v); });
    if (raw.length < 24 || Math.max(...box) < 0.35) { draft.points = []; tell(SHORT); return; }
    const even = spread(raw, POINTS);
    const meets = crossing(even);
    lines.lay(even, 6.5 / (pixel * pose.size));
    if (meets || Math.abs(signedArea(even)) < 0.05) {
      if (meets) { own.uEyeAt.value.set(...meets); view.flash = 1.6; }
      tell(meets ? CROSSED : SHORT);
      draft.closed = true;
      return;
    }
    const line = settle(even);
    const mine = ++request;
    const flow = await solve(line);
    if (gone || mine !== request) return;
    const area = signedArea(even);
    const k = Math.sqrt(Math.PI / Math.abs(area));
    const from = area > 0 ? 0 : 2 * POINTS - 2;
    const was = { ...pose };
    flows.set('drawn', flow);
    tell(CHOSEN.drawn);
    change(() => {
      undraw();
      stand('drawn', flow);
      // Begin exactly where it was drawn, and ease to the middle
      if (!calm) Object.assign(pose, { size: was.size / k, x: was.x + was.size * (even[from] - line[0] / k), y: was.y + was.size * (even[from + 1] - line[1] / k) });
      if (calm) Object.assign(view, { time: 1, playing: false, picked: false }); else play();
    });
  };
  const down = (e: PointerEvent) => {
    if (!draft.on || !e.isPrimary) return;
    const p = local(e);
    draft.held = true;
    draft.closed = false;
    draft.points = [p.x, p.y];
    view.flash = 0;
  };
  const moved = (e: PointerEvent) => {
    if (!draft.held || !e.isPrimary) return;
    for (const each of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const p = local(each);
      const n = draft.points.length;
      const [x, y] = [clamp(p.x, -OVAL.x * 0.97, OVAL.x * 0.97), clamp(p.y, -OVAL.y * 0.97, OVAL.y * 0.97)];
      if (Math.hypot(x - draft.points[n - 2], y - draft.points[n - 1]) > 0.012) draft.points.push(x, y);
    }
    sketch();
  };
  const up = (e: PointerEvent) => { if (draft.held && e.isPrimary) void finishDrawing(); };
  // Enter has no place on the stone, so it goes through the moments one by one
  let entered = false;
  const keys = (e: KeyboardEvent) => { entered = e.key === 'Enter' || e.key === ' '; };
  container.addEventListener('keydown', keys, true);
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointermove', moved);
  container.addEventListener('pointerup', up);
  container.addEventListener('pointercancel', up);

  stage.run((dt, now) => {
    clock = calm ? 1e3 : now;
    if (!free && clock > TIMES.over) begin();
    if (free) live(dt); else { film(); panel.dim((clock - TIMES.grow + 1) / 2); }
    draw(dt);
    report();
  });

  const project = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h }; };
  const neighbour = (x: number, y: number) => others.find(({ at, actor: a }) => {
    if (!a.front?.visible) return false;
    const [m, side] = [project(at.x, at.size + 0.1, at.z), project(at.x + at.size, at.size + 0.1, at.z)];
    return Math.hypot(x - m.x, y - m.y) < Math.abs(side.x - m.x);
  });
  /** When the line first came by this place of the stone, as a share of its time, or null for plain rock */
  const momentAt = (x: number, y: number) => {
    const p = onFace(x, y);
    const { half, arrival } = hero.field!;
    const [u, v] = [(p.x / half.x + 1) / 2, (p.y / half.y + 1) / 2];
    if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return null;
    const out = new Uint16Array(4);
    renderer.readRenderTargetPixels(arrival, Math.floor(u * arrival.width), Math.floor(v * arrival.height), 1, 1, out);
    const [left, , , there] = Array.from(out, THREE.DataUtils.fromHalfFloat);
    return there > 0.5 ? 1 - left * left : null;
  };

  return {
    drag(dx, dy) {
      if (draft.on) return;
      begin();
      look.yawTo = clamp(look.yawTo + (dx / size.w) * 1.5, -0.62, 0.62);
      look.pitchTo = clamp(look.pitchTo + (dy / size.h) * 0.9, -0.28, 0.28);
    },
    tap(x, y) {
      if (draft.on) { say(words); return; }
      const early = !free;
      begin();
      const at = entered ? (STEPS.find((t) => t > view.time + 1e-6) ?? STEPS[0]) : early && clock < TIMES.end ? null : momentAt(x, y);
      if (at === null) {
        const beside = neighbour(x, y);
        if (beside) { void choose(slots[beside.i]); return; }
        Object.assign(view, { time: 1, playing: false, picked: false });
        tell(INVITE);
        return;
      }
      entered = false;
      Object.assign(view, { time: at, playing: false, picked: true });
      const m = momentOf(hero.flow, at);
      tell(bandWords(at, m.length / hero.flow.lengths[0], m.area / hero.flow.areas[0], m.bends));
    },
    hover(at) { container.style.cursor = !at || !free ? '' : draft.on ? 'crosshair' : neighbour(at.x, at.y) ? 'pointer' : ''; },
    dispose() {
      gone = true;
      container.removeEventListener('keydown', keys, true);
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('pointermove', moved);
      container.removeEventListener('pointerup', up);
      container.removeEventListener('pointercancel', up);
      container.style.cursor = container.style.touchAction = '';
      hero.field?.dispose();
      for (const { target } of pictures.values()) target.dispose();
      painter.geometry.dispose();
      (painter.material as THREE.Material).dispose();
      fielder.dispose();
      noise.dispose();
      for (const t of tables.values()) t.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
};
