import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { seededRng } from '@/lib/crypto/random';
import { nearestFirst, Route, type Tangle } from '@/lib/optimization/tour';
import { createPanel, type Choice } from './panel';
import { Ribbon } from './ribbon';
import { cloudTexture, crackTexture, plantFirs } from './shore';
import {
  FIR_FRAGMENT, FIR_VERTEX, ICE_FRAGMENT, ICE_VERTEX, MIST_FRAGMENT, SHADOW_FRAGMENT, SHADOW_VERTEX, SKATER_FRAGMENT, SKATER_VERTEX, SPRAY_FRAGMENT, SPRAY_VERTEX,
} from './shaders';
import { SAID, TIMES } from './words';

const VIEW = 30;
const HALF = Math.tan((VIEW * Math.PI) / 360);
/** How many marks a visitor can add */
const SPARE = 700;
const CHIPS = 220;
/** When the eye leaves the ice and the whole drawing comes into sight, in seconds */
const RISE = 32.5;
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

interface Drawing { x: number[]; y: number[]; bound: number }
/** Where the eye looks, from how far, and how far it leans from straight above */
interface Shot { x: number; y: number; far: number; lean: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions, drawing: Drawing): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.05, radius: 0.35, threshold: 1.2 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 0, glow: 0,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.fov = VIEW;
  camera.near = 0.5;
  camera.far = 3000;
  camera.up.set(0, 0, 1);
  renderer.setClearColor(0x000000, 0);

  const random = seededRng(11);
  const COUNT = drawing.x.length;

  // ---- the picture
  const cloud = cloudTexture();
  const crack = crackTexture(small ? 1024 : 2048);
  const look = new THREE.Matrix3();
  const air = {
    uEye: { value: camera.position }, uLook: { value: look }, uHalf: { value: HALF }, uRows: { value: 900 }, uAspect: { value: 1 }, uTime: { value: 60 },
    uCloud: { value: cloud }, uCrack: { value: crack }, uShore: { value: new THREE.Vector3(50, 10, 90) }, uMiddle: { value: new THREE.Vector2() },
  };
  const lines = new THREE.Scene();
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const ice = {
    ...air, uRoute: { value: target.texture }, uSkater: { value: new THREE.Vector4(0, 0, 5, 0) }, uRing: { value: new THREE.Vector4(0, 0, 1, 0) },
    uCrown: { value: new THREE.Vector4(drawing.x[0] / 100, drawing.y[0] / 100 - 0.9, 3.6, 1.25) }, uVeil: { value: new THREE.Vector3(0, 0, 1e6) },
  };
  const LAID = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const;
  const ground = screenFiller(new THREE.ShaderMaterial({ vertexShader: ICE_VERTEX, fragmentShader: ICE_FRAGMENT, uniforms: ice, depthTest: false, depthWrite: false }));
  ground.renderOrder = -10;
  scene.add(ground);
  const add = (object: THREE.Mesh | THREE.Points, order: number) => {
    object.frustumCulled = false;
    object.renderOrder = order;
    scene.add(object);
    return object;
  };

  /** Two lines, so that one route can fade into another */
  const ribbons = [0, 1].map(() => new Ribbon(COUNT + SPARE, { uEye: air.uEye, uHalf: air.uHalf, uRows: air.uRows }, small ? 1.7 : 1.6));
  for (const r of ribbons) { lines.add(r.line); add(r.dots, 1); }

  const figure = {
    uAt: { value: new THREE.Vector3() }, uSize: { value: 1 }, uSeen: { value: 1 }, uBody: { value: new THREE.Matrix3() }, uPixel: { value: 0.01 }, uStride: { value: 0.9 }, uFlutter: { value: 0 }, uFar: { value: 0 }, uEye: air.uEye,
  };
  const strip = new THREE.PlaneGeometry(1, 1);
  strip.translate(0.5, 0.5, 0);
  add(new THREE.Mesh(strip, new THREE.ShaderMaterial({ vertexShader: SHADOW_VERTEX, fragmentShader: SHADOW_FRAGMENT, uniforms: figure, ...LAID })), 2);
  for (const [side, order] of [[-1, 1.5], [1, 6]]) {
    add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: SKATER_VERTEX, fragmentShader: SKATER_FRAGMENT, uniforms: { ...figure, uSide: { value: side } }, ...LAID })), order);
  }

  const chips = new THREE.BufferGeometry();
  const chipAt = new THREE.BufferAttribute(new Float32Array(CHIPS * 3), 3);
  const chipGo = new THREE.BufferAttribute(new Float32Array(CHIPS * 4).fill(-99), 4);
  chips.setAttribute('position', chipAt);
  chips.setAttribute('aChip', chipGo);
  const spray = { uClock: { value: 0 }, uRows: air.uRows };
  add(new THREE.Points(chips, new THREE.ShaderMaterial({ vertexShader: SPRAY_VERTEX, fragmentShader: SPRAY_FRAGMENT, uniforms: spray, ...LAID })), 5);

  const firs = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: FIR_VERTEX, fragmentShader: FIR_FRAGMENT, uniforms: air, ...LAID }));
  add(firs, 3);
  const mist = screenFiller(new THREE.ShaderMaterial({ vertexShader: ICE_VERTEX, fragmentShader: MIST_FRAGMENT, uniforms: air, ...LAID }));
  add(mist, 4);

  // ---- the eye
  const LEAN = small ? 30 : 35;
  let whole: Shot = { x: 0, y: 0, far: 160, lean: LEAN };
  const stand = (s: Shot) => {
    camera.position.set(s.x, s.y - s.far * Math.sin(radians(s.lean)), s.far * Math.cos(radians(s.lean)));
    camera.lookAt(s.x, s.y, 0);
    camera.updateMatrixWorld();
    look.setFromMatrix4(camera.matrixWorld);
  };
  const ray = new THREE.Vector3();
  /** The place on the ice under a point of the picture, given from −1 to 1 */
  const under = (u: number, v: number): [number, number] => {
    ray.set(u * HALF * camera.aspect, v * HALF, -1).applyMatrix3(look);
    const t = -camera.position.z / Math.min(-0.02, ray.z);
    return [camera.position.x + ray.x * t, camera.position.y + ray.y * t];
  };
  const point = new THREE.Vector3();
  /** Move back until the whole bird fits between the words and the controls, and set the shore around it */
  const frame = () => {
    const box = small ? { left: -0.92, right: 0.92, low: -0.40, high: 0.44 } : { left: -0.90, right: 0.90, low: -0.80, high: 0.45 };
    for (let k = 0; k < 14; k++) {
      stand(whole);
      let [l, r, b, t] = [9, -9, 9, -9];
      for (let i = 0; i < COUNT; i += 7) {
        point.set(drawing.x[i] / 100, drawing.y[i] / 100, 0).project(camera);
        l = Math.min(l, point.x); r = Math.max(r, point.x); b = Math.min(b, point.y); t = Math.max(t, point.y);
      }
      const grow = Math.max((r - l) / (box.right - box.left), (t - b) / (box.high - box.low));
      const metres = HALF * whole.far;
      whole = {
        ...whole,
        x: whole.x + ((l + r) / 2 - (box.left + box.right) / 2) * metres * camera.aspect,
        y: whole.y + ((b + t) / 2 - (box.low + box.high) / 2) * metres / Math.cos(radians(LEAN)),
        far: whole.far * grow,
      };
    }
    stand(whole);
    const top = under(0, 0.80)[1];
    const [wide, side] = under(1, small ? 0.60 : 0.58);
    air.uShore.value.set(top, top - side, wide - whole.x);
    air.uMiddle.value.set(whole.x, whole.y);
    const places: [number, number][] = [];
    const chance = seededRng(5);
    const scale = small ? 1.25 : 1;
    const back = under(0, 1.35)[1];
    const gap = 4.3 * scale;
    for (let x = -1.5 * wide; x < 1.5 * wide; x += gap) {
      const line = top - (top - side) * Math.pow(Math.abs(x) / (wide - whole.x), 2.4);
      for (let y = line + 3; y < back; y += gap * 1.05) {
        if (chance() < 0.24) continue;
        places.push([whole.x + x + (chance() - 0.5) * gap, y + (chance() - 0.5) * gap]);
      }
    }
    firs.geometry.dispose();
    firs.geometry = plantFirs(places, scale);
  };
  const sized = () => {
    air.uRows.value = stage.rows;
    air.uAspect.value = camera.aspect;
    target.setSize(Math.round(stage.rows * camera.aspect), Math.round(stage.rows));
    frame();
  };

  // ---- the routes. The marks are stored in the order of the best one.
  const identity = Array.from({ length: COUNT }, (_, i) => i);
  const bestOf = () => new Route(drawing.x, drawing.y, identity, COUNT + SPARE);
  const hastyOf = (r: Route) => new Route(r.x, r.y, nearestFirst(r.x, r.y, r.n), COUNT + SPARE);
  let [front, rear] = ribbons;
  let route = bestOf();
  front.show(route);
  rear.show(route);
  /** Marks have been pushed, so nothing is known any more about the shortest route */
  let pushed = false;
  let choice: Choice | null = 'best';
  let crossings = 0;

  const follow = (ribbon: Ribbon) => { ribbon.route.onSwap = ribbon.swapped; };
  const set = (ribbon: Ribbon, values: Partial<Record<'uDrawn' | 'uCut' | 'uLight' | 'uFrost' | 'uPull' | 'uTrail', number>>) => {
    for (const [name, value] of Object.entries(values)) ribbon.uniforms[name].value = value;
  };

  const panel = createPanel(container, small, (name) => choose(name));
  const tell = (length = route.length) => {
    const over = Math.ceil((length / drawing.bound - 1) * 1000) / 10;
    const known = [
      crossings ? `${crossings.toLocaleString('en-GB')} ${crossings === 1 ? 'crossing' : 'crossings'}` : '',
      pushed || length < drawing.bound ? '' : `at most ${over.toFixed(1)}% above the shortest`,
    ].filter(Boolean).join(', ') || 'No crossings';
    panel.tell(length / 100, known[0].toUpperCase() + known.slice(1));
  };

  // ---- the skater, who is somewhere between two marks
  const skater = { from: 0, to: 1, t: 0, x: 0, y: 0, way: -0.4, lean: 0, speed: 0 };
  const place = () => { [skater.x, skater.y] = front.along(skater.from, skater.to, skater.t); };
  const skate = (metres: number) => {
    let left = metres;
    for (let guard = 0; guard < 4000 && left > 0; guard++) {
      const { route: r } = front;
      if (r.next(skater.from) !== skater.to && r.prev(skater.from) !== skater.to) { skater.to = r.next(skater.from); skater.t = 0; }
      const stretch = Math.max(0.02, r.d(skater.from, skater.to) / 100);
      const rest = stretch * (1 - skater.t);
      if (left < rest) { skater.t += left / stretch; break; }
      left -= rest;
      const on = r.prev(skater.to) === skater.from ? r.next(skater.to) : r.prev(skater.to);
      [skater.from, skater.to, skater.t] = [skater.to, on, 0];
    }
  };
  /** Turn and lean the body after where the skater has gone */
  const carry = (dt: number) => {
    const [x, y] = [skater.x, skater.y];
    place();
    const gone = Math.hypot(skater.x - x, skater.y - y);
    if (gone > 1e-4 && dt > 0) {
      let turn = Math.atan2(skater.y - y, skater.x - x) - skater.way;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const step = turn * (1 - Math.exp(-dt / 0.24));
      skater.way += step;
      const lean = Math.max(-0.60, Math.min(0.60, ((step / dt) * Math.min(8, gone / dt)) / 10));
      skater.lean += (lean - skater.lean) * (1 - Math.exp(-dt / 0.35));
    }
    const [c, s, cl, sl] = [Math.cos(skater.way), Math.sin(skater.way), Math.cos(skater.lean), Math.sin(skater.lean)];
    figure.uBody.value.set(c, s, 0, -s * cl, c * cl, -sl, -s * sl, c * sl, cl);
    figure.uAt.value.set(skater.x, skater.y, 0);
    ice.uSkater.value.set(skater.x, skater.y, small ? 5 : 3.6, 1);
  };
  let chip = 0;
  let owed = 0;
  const throwChips = (dt: number, clock: number) => {
    owed += dt * 75;
    const [c, s] = [Math.cos(skater.way), Math.sin(skater.way)];
    for (; owed > 1; owed--) {
      const [back, aside] = [-0.3 - 1.5 * random(), (random() - 0.5) * 1.5 - Math.sign(skater.lean) * 0.8];
      chipAt.setXYZ(chip, skater.x - c * 0.1, skater.y - s * 0.1, 0.02);
      chipGo.setXYZW(chip, c * back - s * aside, s * back + c * aside, 0.5 + 1.7 * random(), clock - random() * dt);
      chip = (chip + 1) % CHIPS;
    }
    chipAt.needsUpdate = chipGo.needsUpdate = true;
  };

  // ---- the opening
  let hasty: Route | null = calm ? null : hastyOf(route);
  /** A crossing of two long stretches near the middle, to look at closely */
  const example = (r: Route): Tangle | null => {
    let [best, most] = [null as Tangle | null, 0];
    for (const [a, b, c, d] of r.tangles()) {
      const [p, q] = [r.d(a, b) / 100, r.d(c, d) / 100];
      const win = (r.d(a, b) + r.d(c, d) - r.d(a, c) - r.d(b, d)) / 100;
      const off = Math.hypot((r.x[a] + r.x[b] + r.x[c] + r.x[d]) / 400 - whole.x, (r.y[a] + r.y[b] + r.y[c] + r.y[d]) / 400 - whole.y);
      const score = win * Math.min(p, q, 9) * Math.exp(-off / 40) * (Math.max(p, q) > 18 ? 0.01 : 1);
      if (score > most) { most = score; best = r.next(c) === d ? [a, b, c, d] : [a, b, d, c]; }
    }
    return best;
  };
  let knot: Tangle | null = null;
  let knotAt = { x: 0, y: 0, before: 0, after: 0 };
  /** Lengths of the hasty route up to each of its marks, while it is being drawn */
  const upTo: number[] = [];
  if (hasty) {
    [front, rear] = ribbons;
    rear.show(hasty, 0);
    follow(rear);
    set(rear, { uDrawn: 0, uCut: -1, uLight: 0, uFrost: 0 });
    set(front, { uDrawn: 0, uCut: 0 });
    let sum = 0;
    hasty.visit(0).forEach((a) => { upTo.push(sum); sum += hasty!.d(a, hasty!.next(a)); });
    crossings = 0;
  }
  let opened = calm;
  let done = 0;
  let counted = 0;
  let cutFrom = -1;

  const mixShots = (a: Shot, b: Shot, t: number): Shot => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), far: a.far * Math.pow(b.far / a.far, t), lean: mix(a.lean, b.lean, t) });
  const between = (t: number, from: number, seconds: number) => { const u = Math.min(1, Math.max(0, (t - from) / seconds)); return u * u * u * (u * (6 * u - 15) + 10); };
  const eyeAt = (t: number): Shot => {
    const near: Shot = { x: skater.x + 0.5, y: skater.y + 2.4, far: small ? 17 : 15, lean: 64 };
    // Low over the ice all this time, so that the drawing does not give itself away
    const above: Shot = { x: skater.x, y: skater.y + 1, far: whole.far * 0.15, lean: 55 };
    const wing: Shot = { x: whole.x + mix(30, 12, between(t, TIMES.hasty, 8)) * (small ? 0.4 : 1), y: whole.y + 9, far: whole.far * 0.135, lean: 60 };
    const crossing: Shot = { x: knotAt.x, y: knotAt.y + 1, far: whole.far * 0.10, lean: 48 };
    const drift: Shot = { x: knotAt.x * 0.6 + whole.x * 0.4, y: knotAt.y * 0.6 + whole.y * 0.4, far: whole.far * 0.14, lean: 58 };
    let s = near;
    s = mixShots(s, above, between(t, 5.2, 7));
    s = mixShots(s, wing, between(t, TIMES.hasty - 1.4, 5));
    s = mixShots(s, crossing, between(t, TIMES.lemma - 0.6, 3));
    s = mixShots(s, drift, between(t, TIMES.untie - 0.4, 4));
    return mixShots(s, whole, between(t, RISE, 8.5));
  };

  const finish = () => {
    if (opened) return;
    opened = true;
    hasty = null;
    crossings = 0;
    set(front, { uDrawn: 1e9, uCut: 1e9, uLight: 0, uFrost: 1 });
    set(rear, { uLight: 0, uFrost: 0 });
    rear.line.visible = false;
    for (const r of ribbons) r.uniforms.uReach.value.w = 0;
    follow(front);
    panel.showNumbers(true);
    panel.showChoice();
    panel.mark('best');
    tell();
  };

  const play = (t: number, dt: number) => {
    // The skater sets off from the crown of the head
    if (cutFrom < 0) skate(dt * mix(4.4, 2.2, smooth((t - 9) / 6)));
    front.uniforms.uDrawn.value = front.uniforms.uCut.value = skater.from + skater.t;
    const reach = front.uniforms.uReach.value as THREE.Vector4;
    reach.set(skater.x, skater.y, 7 + 12 * smooth((t - 4) / 4) + 16 * between(t, TIMES.marks - 0.5, 5), 1 - 0.55 * smooth((t - TIMES.hasty) / 4) - 0.45 * smooth((t - TIMES.untie - 5) / 6));
    if (!hasty) return;

    const drawn = between(t, TIMES.hasty, 5.6);
    const lemma = smooth((t - TIMES.lemma) / 1.5) * (1 - smooth((t - TIMES.untie) / 1.5));
    const over = smooth((t - TIMES.bound + 1.2) / 2.4);
    set(rear, { uDrawn: drawn * (COUNT + 1), uLight: (0.62 - 0.40 * lemma) * (1 - over), uPull: t < TIMES.untie ? 2.2 : 0.6 });
    set(front, { uLight: 0.62 * over, uDrawn: over > 0 ? 1e9 : front.uniforms.uDrawn.value });
    panel.showNumbers(t > TIMES.hasty + 0.4);

    if (drawn < 1) { crossings = 0; panel.tell(upTo[Math.min(COUNT - 1, Math.floor(drawn * COUNT))] / 100, 'So far'); }
    else if (!counted) { counted = t; crossings = hasty.tangles().length; tell(hasty.length); }

    if (!knot && t > TIMES.lemma - 1.4) {
      knot = example(hasty);
      if (knot) {
        const [a, b, c, d] = knot;
        knotAt = { x: (hasty.x[a] + hasty.x[b] + hasty.x[c] + hasty.x[d]) / 400, y: (hasty.y[a] + hasty.y[b] + hasty.y[c] + hasty.y[d]) / 400, before: hasty.d(a, b) + hasty.d(c, d), after: hasty.d(a, c) + hasty.d(b, d) };
      }
    }
    if (knot && t > TIMES.lemma + 0.6 && t < TIMES.untie) {
      const metres = (cm: number) => (cm / 100).toFixed(1);
      const [a, b, c, d] = knot;
      if (!done) {
        rear.warm(a, b);
        rear.warm(c, d);
        panel.tell(hasty.length / 100, `These two: ${metres(knotAt.before)} m`);
        if (t > TIMES.lemma + 2.3) { hasty.swap(a, b, c, d); done = 1; }
      } else {
        rear.warm(a, c);
        rear.warm(b, d);
        panel.tell(hasty.length / 100, `These two: ${metres(knotAt.before)} m, then ${metres(knotAt.after)} m`);
      }
    }
    // One move at first, and soon hundreds in a second
    if (t > TIMES.untie && over < 0.02) {
      if (done <= 1) { hasty.lineUp(mingle(hasty.tangles())); hasty.wakeAll(random); done = 2; }
      const s = t - TIMES.untie;
      const due = 2 + 9 * (Math.exp(0.6 * s) - 1);
      let any = false;
      for (let k = 0; done < due && k < 90; k++) { if (!hasty.tidy()) break; done++; any = true; }
      if (any && t - counted > 0.12) { counted = t; crossings = hasty.tangles().length; }
      tell(hasty.length);
    }
    if (over > 0.5) { crossings = 0; tell(); }

    // The skater goes the whole way, in a few seconds instead of a quarter of an hour
    if (t > TIMES.cut) {
      if (cutFrom < 0) cutFrom = skater.from + skater.t;
      const u = Math.min(1, (t - TIMES.cut) / (TIMES.over - TIMES.cut - 0.4));
      const ease = u < 0.12 ? (u * u) / 0.24 : u - 0.06;
      const e = 1 - Math.pow(1 - ease / 0.94, 1.9);
      const s = Math.min(COUNT - 1e-3, mix(cutFrom, COUNT, e));
      skater.from = Math.floor(s);
      skater.to = (skater.from + 1) % COUNT;
      skater.t = s - skater.from;
      set(front, { uTrail: 0.02 });
      figure.uSeen.value = 1 - smooth((t - TIMES.cut - 0.2) / 0.8) * (1 - smooth((u - 0.90) / 0.08));
    }
    if (t > TIMES.over) finish();
  };
  function mingle<T>(list: T[]) {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }

  // ---- afterwards, for the visitor
  let fade: { t: number } | null = null;
  let work: 'mend' | 'untangle' | 'search' | null = null;
  let worked = 0;           // seconds since the work began
  let freeze = -1;          // how much of the line has gone from light to frost
  let clockNow = 0;
  let step = 0;

  /** Put another route on the ice, the old one fading out under it */
  const change = (next: Route, light: boolean) => {
    if (fade) { rear.line.visible = false; fade = null; }
    route = next;
    [front, rear] = [rear, front];
    rear.route.onSwap = null;
    front.show(route);
    follow(front);
    front.line.visible = true;
    set(front, { uDrawn: 1e9, uCut: light ? -1 : 1e9, uPull: 0.6 });
    freeze = -1;
    [skater.from, skater.to, skater.t] = [0, route.next(0), 0];
    if (calm) { rear.line.visible = false; set(front, { uLight: 0.62, uFrost: 1 }); return; }
    fade = { t: 0 };
  };
  const settle = () => { crossings = route.tangles().length; tell(); panel.read(); };
  const choose = (name: Choice) => {
    finish();
    say(calm && name === 'tidied' ? SAID.tidiedOnce : SAID[name]);
    work = null;
    worked = step = 0;
    if (name === 'again') { pushed = false; change(bestOf(), false); }
    if (name === 'best') {
      const next = new Route(route.x, route.y, identity, COUNT + SPARE);
      for (let i = COUNT; i < route.n; i++) next.insert(route.x[i], route.y[i]);
      while (next.tidy());
      change(next, false);
    }
    if (name === 'hasty' || name === 'tidied') {
      if (!(name === 'tidied' && choice === 'hasty')) change(hastyOf(route), true);
      if (name === 'tidied') {
        route.lineUp(mingle(route.tangles()));
        route.wakeAll(random);
        if (calm) { while (route.tidy()); front.show(route); set(front, { uCut: 1e9 }); } else work = 'untangle';
      }
    }
    choice = name === 'again' ? 'best' : name;
    panel.mark(choice);
    settle();
  };

  const metresPerPixel = () => (2 * HALF * whole.far) / size.h;
  const onIce = (x: number, y: number) => under((x / size.w) * 2 - 1, 1 - (y / size.h) * 2);
  const mend = () => {
    if (calm) { if (choice !== 'hasty') while (route.tidy()); front.show(route); settle(); return; }
    if (work !== 'untangle') { work = choice === 'hasty' ? null : 'mend'; worked = step = 0; }
    front.moved([]);
    crossings = route.tangles().length;
    tell();
  };
  // Two marks never share a place: a line through both would touch itself for ever
  const spot = (x: number, y: number) => x * 1e6 + y;
  const taken = () => { const all = new Set<number>(); for (let i = 0; i < route.n; i++) all.add(spot(route.x[i], route.y[i])); return all; };
  const addMark = (x: number, y: number) => {
    if (route.n >= COUNT + SPARE) { say(SAID.full); return false; }
    if (taken().has(spot(Math.round(x * 100), Math.round(y * 100)))) { say(SAID.taken); return false; }
    const { mark, from, to } = route.insert(x * 100, y * 100);
    front.inserted(mark, from, to);
    return true;
  };

  let gesture: { push: boolean; x: number; y: number; px: number; py: number; since: number } | null = null;
  /** The ring that the arrow keys move, in pixels */
  let ring: { x: number; y: number } | null = null;
  const showRing = (at: { x: number; y: number } | null, radius: number) => {
    if (!at) { ice.uRing.value.w = 0; return; }
    const [x, y] = onIce(at.x, at.y);
    ice.uRing.value.set(x, y, radius * metresPerPixel(), 0.55);
  };
  const BRUSH = small ? 26 : 36;
  const nearBird = (x: number, y: number) => {
    const reach = 11 * metresPerPixel() * 100;
    for (let i = 0; i < route.n; i++) if (Math.abs(route.x[i] - x * 100) < reach && Math.abs(route.y[i] - y * 100) < reach) return true;
    return false;
  };
  const push = (x: number, y: number, dx: number, dy: number) => {
    const reach = BRUSH * metresPerPixel() * 100;
    const moved: number[] = [];
    const full = taken();
    for (let i = 0; i < route.n; i++) {
      const [ox, oy] = [route.x[i] - x * 100, route.y[i] - y * 100];
      const far = (ox * ox + oy * oy) / (reach * reach);
      if (far >= 1) continue;
      const pull = (1 - far) * (1 - far) * 100;
      const [nx, ny] = [Math.round(route.x[i] + dx * pull), Math.round(route.y[i] + dy * pull)];
      if (full.has(spot(nx, ny))) continue;
      full.delete(spot(route.x[i], route.y[i]));
      full.add(spot(nx, ny));
      route.x[i] = nx;
      route.y[i] = ny;
      moved.push(i);
    }
    if (!moved.length) return;
    pushed = true;
    route.moved(moved);
    front.moved(moved);
  };

  const finger = () => {
    if (!gesture || clockNow - gesture.since < 0.25) return;
    gesture = null;
    mend();
  };

  if (calm) {
    set(front, { uDrawn: 1e9, uCut: 1e9 });
    rear.line.visible = false;
    // Where there is clear ice behind the figure: on the neck, or on the front of a wing
    const [px, py] = small ? [-1900, 1125] : [2450, 1710];
    const off = (i: number) => Math.hypot(drawing.x[i] - px, drawing.y[i] - py);
    skater.from = identity.reduce((m, i) => (off(i) < off(m) ? i : m), 0);
    skater.to = route.next(skater.from);
    skater.t = 0.4;
    place();
    skater.way = -0.15;
    skater.lean = 0.3;
    panel.showNumbers(true);
    panel.showChoice();
    panel.mark('best');
    tell();
  } else place();
  carry(0);

  stage.run((dt, clock) => {
    clockNow = clock;
    if (!calm) air.uTime.value = 60 + clock;
    if (!opened) play(clock, dt);
    else if (!calm) {
      finger();
      skate(dt * 5.5);
      figure.uSeen.value = 1;
      worked += dt;
      if (fade) {
        fade.t += dt / 0.9;
        const u = smooth(fade.t);
        set(front, { uLight: 0.62 * u, uFrost: u });
        set(rear, { uLight: 0.62 * (1 - u), uFrost: 1 - u });
        if (fade.t >= 1) { rear.line.visible = false; fade = null; }
      }
      if (work === 'untangle' && worked > 0.9) {
        const due = 9 * (Math.exp(0.72 * (worked - 0.9)) - 1);
        let more = true;
        for (let k = 0; more && step < due && k < 120; k++) { more = route.tidy(); step++; }
        if (!more) { work = 'search'; freeze = 0; }
        if (clock - counted > 0.12 || !more) { counted = clock; crossings = route.tangles().length; }
        tell();
        if (!more) panel.read();
      } else if (work === 'mend') {
        // A few moves in each picture, so that the mending can be watched
        let more = true;
        const due = worked * 45 + 40 * worked * worked * worked;
        for (let k = 0; more && step < due && k < 60; k++) { more = route.tidy(); step++; }
        if (clock - counted > 0.12 || !more) { counted = clock; crossings = route.tangles().length; }
        tell();
        if (!more && !gesture) { work = null; panel.read(); }
      } else if (work === 'search') {
        const until = performance.now() + 1.2;
        while (performance.now() < until) route.shake(random);
        tell();
      }
      if (freeze >= 0) {
        freeze += dt / 2.2;
        front.uniforms.uCut.value = freeze >= 1 ? 1e9 : freeze * (route.n + 1);
        if (freeze >= 1) freeze = -1;
      }
    }
    if (!calm) {
      carry(dt);
      figure.uStride.value += dt * 1.15;
      figure.uFlutter.value += dt * 4.6;
    }
    const shot = opened ? whole : eyeAt(clock);
    stand(shot);
    ice.uVeil.value.set(shot.x, shot.y, opened ? 1e6 : mix(shot.far * 0.62, whole.far * 1.6, between(clock, RISE, 7)));
    const zoom = smooth(Math.log(shot.far / 14) / Math.log(whole.far / 14));
    figure.uSize.value = mix(1, small ? 3.6 : 2.4, zoom);
    figure.uFar.value = zoom;
    figure.uPixel.value = (2 * HALF * camera.position.distanceTo(figure.uAt.value)) / stage.rows;
    if (!opened && shot.far < 45) throwChips(dt, clock);
    spray.uClock.value = clock;
    firs.visible = mist.visible = shot.far > whole.far * 0.3;
    for (const r of ribbons) if (r.line.visible) r.step(clock);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(lines, camera);
    renderer.setRenderTarget(null);
  }, sized);

  return {
    drag(dx, dy, at) {
      finish();
      if (!at) {
        ring = ring ?? { x: size.w * 0.62, y: size.h * 0.6 };
        ring = { x: Math.max(12, Math.min(size.w - 12, ring.x - dx)), y: Math.max(size.h * 0.24, Math.min(size.h - 90, ring.y - dy)) };
        showRing(ring, 9);
        say(SAID.keys);
        return;
      }
      ring = null;
      const [x, y] = onIce(at.x, at.y);
      if (!gesture) {
        gesture = { push: nearBird(x, y), x, y, px: at.x, py: at.y, since: clockNow };
        say(gesture.push ? SAID.pushed : SAID.drawn);
      }
      if (gesture.push) push(gesture.x, gesture.y, x - gesture.x, y - gesture.y);
      else {
        // Marks at even steps along the way of the finger
        const gap = (small ? 11 : 13) * metresPerPixel();
        const far = Math.hypot(x - gesture.x, y - gesture.y);
        if (far < gap) { gesture.since = clockNow; return; }
        for (let k = 1; k <= Math.floor(far / gap); k++) if (!addMark(gesture.x + ((x - gesture.x) * k * gap) / far, gesture.y + ((y - gesture.y) * k * gap) / far)) break;
      }
      gesture = { ...gesture, x, y, since: clockNow };
      showRing(at, gesture.push ? BRUSH : 6);
      mend();
    },
    tap(x, y) {
      const early = !opened;
      finish();
      if (early) return;
      const key = ring && Math.abs(x - size.w * 0.62) < 1 && Math.abs(y - size.h * 0.6) < 1 ? ring : null;
      const at = key ?? { x, y };
      if (addMark(...onIce(at.x, at.y))) say(SAID.added);
      mend();
    },
    hover(at) {
      if (!opened) return;
      if (ring && !at) return;
      ring = null;
      if (!at) showRing(null, 0);
      else showRing(at, nearBird(...onIce(at.x, at.y)) ? BRUSH : 6);
    },
    dispose() {
      panel.dispose();
      disposeLines();
      cloud.dispose();
      crack.dispose();
      target.dispose();
      stage.dispose();
    },
  };

  function disposeLines() {
    for (const r of ribbons) r.dispose();
  }
}
