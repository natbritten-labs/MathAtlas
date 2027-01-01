import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { equationOf, travel, type Miss, type TwoSkies } from '@/lib/schanuel/two-skies';
import { flightPath } from './flight';
import { createPanel, GOLD, ROSE, type Side } from './panel';
import { CLOUD_FRAGMENT, CLOUD_VERTEX, GRID, LIGHT_FRAGMENT, LIGHT_VERTEX, STAR_FRAGMENT, STAR_VERTEX } from './shaders';
import { CROWD, REACH, type Deep, type Delivery, type Message } from './sky.worker';
import {
  ABOUT_E, ABOUT_PI, degreeWords, EMPTY, equationText, gapText, LANDS, missWords, placeText, starWords, STILL, TIMES, WAITING, WHOLE, WINDING,
} from './words';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Where the eye looks, half the height it sees, how far it leans back from straight above, and how far it has walked round */
interface View { x: number; y: number; half: number; lean: number; turn: number }
interface Flight { from: View; to: View; begin: number; end: number; way: (u: number) => [number, number, number] }
const EYE = 1 / Math.tan((20 * Math.PI) / 180);
/** From here on down the stars round e and π come from their own lists */
const DEEP = 3e-5;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.15, radius: 0.55, threshold: 0.85 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, glow: 0.25,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  const upright = container.clientWidth / container.clientHeight < 0.8;
  camera.near = 0.02;
  camera.far = 400;

  // ---- what the shaders share
  const shared: Record<string, THREE.IUniform> = {
    uWind: { value: 0 }, uLift: { value: 0 }, uFocus: { value: new THREE.Vector2() }, uScale: { value: 1 }, uCell: { value: new Int32Array(2) }, uRest: { value: new THREE.Vector2() },
    uPixel: { value: 1 }, uGain: { value: 1 }, uSize: { value: small ? 1.5 : 1.7 }, uDegree: { value: 0 }, uTime: { value: 0 }, uLimit: { value: small ? 9 : 12 },
  };
  const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthWrite: false, depthTest: false } as const;
  const material = (vertexShader: string, fragmentShader: string, second: boolean, own: Record<string, THREE.IUniform> = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, ...ADD, side: THREE.DoubleSide, defines: second ? { SECOND: 1 } : {}, uniforms: { ...shared, ...own } });
  const put = <T extends THREE.Object3D>(thing: T): T => { thing.frustumCulled = false; scene.add(thing); return thing; };
  const gold = { uSeen: { value: 0 } };
  const rose = { uSeen: { value: 0 } };
  const deepSeen = { uSeen: { value: 0 } };

  // ---- the skies, once the worker has found them
  let sky: TwoSkies | null = null;
  let near: Miss[] = [];
  let arrived = 0;
  const wells: Partial<Record<'e' | 'pi', THREE.BufferGeometry>> = {};
  const starField = (from: Int32Array, to: Int32Array, kind: Float32Array) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((from.length / 2) * 3), 3));
    g.setAttribute('aFrom', new THREE.BufferAttribute(from, 2));
    g.setAttribute('aTo', new THREE.BufferAttribute(to, 2));
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 4));
    return g;
  };
  const settle = ({ sky: all, near: pairs, crowd }: Delivery) => {
    sky = all;
    near = pairs;
    const ids: number[] = [];
    for (let i = 0; i < all.count; i++) if ([all.from[2 * i], all.from[2 * i + 1], all.to[2 * i], all.to[2 * i + 1]].every((v) => Math.abs(v) < 15.9)) ids.push(i);
    const whole = (list: Float64Array) => Int32Array.from(ids.flatMap((i) => [Math.round(list[2 * i] * GRID), Math.round(list[2 * i + 1] * GRID)]));
    const kind = Float32Array.from(ids.flatMap((i) => [all.burden[i], all.degree[i], all.from[2 * i + 1] ? 0 : 1, (Math.sin(i * 12.9898) * 43758.5453) % 1 * 0.5 + 0.5]));
    const field = starField(whole(all.from), whole(all.to), kind);
    const painted = new THREE.DataTexture(crowd, CROWD.wide, CROWD.high, THREE.RedFormat);
    painted.minFilter = painted.magFilter = THREE.LinearFilter;
    painted.needsUpdate = true;
    const [nu, nv] = [72, 300];
    const sheet = new THREE.BufferGeometry();
    const spots = new Float32Array((nu + 1) * (nv + 1) * 2);
    const faces: number[] = [];
    for (let v = 0, k = 0; v <= nv; v++) for (let u = 0; u <= nu; u++, k++) {
      spots.set([((2 * u) / nu - 1) * REACH[0], ((2 * v) / nv - 1) * REACH[1]], 2 * k);
      if (u < nu && v < nv) faces.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
    }
    sheet.setAttribute('position', new THREE.BufferAttribute(new Float32Array((spots.length / 2) * 3), 3));
    sheet.setAttribute('aZ', new THREE.BufferAttribute(spots, 2));
    sheet.setIndex(faces);
    const paint = { uCrowd: { value: painted }, uReach: { value: new THREE.Vector2(...REACH) } };
    for (const [second, seen] of [[false, gold], [true, rose]] as const) {
      put(new THREE.Mesh(sheet, material(CLOUD_VERTEX, CLOUD_FRAGMENT, second, { ...paint, uSeen: { get value() { return seen.uSeen.value * clouds; }, set value(_) {} } })));
      put(new THREE.Points(field, material(STAR_VERTEX, STAR_FRAGMENT, second, seen)));
    }
    panel.read(`${all.count.toLocaleString('en-GB')} algebraic numbers`, 'and where the exponential takes them');
  };
  let clouds = 0.1;
  /** Stars round e or π, placed from there. They keep their looks at every depth. */
  const wellMaterial = new THREE.ShaderMaterial({
    ...ADD, uniforms: { ...shared, ...deepSeen },
    vertexShader: /* glsl */ `
      attribute vec3 aFar;
      uniform float uScale; uniform float uPixel; uniform float uSeen; uniform float uTime;
      varying vec3 vColour; varying float vSpread; varying float vSpike;
      void main() {
        vec4 eye = modelViewMatrix * vec4(aFar.xy / uScale, 0.0, 1.0);
        gl_Position = projectionMatrix * eye;
        float level = aFar.z / uScale;
        float lot = fract(sin(dot(fract(aFar.xy / aFar.z), vec2(12.9898, 78.233))) * 43758.5453);
        float r = clamp((0.9 + 5.0 * lot * lot * lot * lot) * pow(level, 0.3), 0.6, 9.0);
        vSpike = smoothstep(5.0, 11.0, r);
        vSpread = mix(3.2, 9.0, vSpike);
        gl_PointSize = 2.0 * r * vSpread * uPixel;
        vColour = mix(vec3(1.0, 0.60, 0.22), vec3(1.0, 0.82, 0.56), lot) * uSeen * smoothstep(0.22, 0.8, level) * (0.55 + 0.45 * lot) * (aFar.y == 0.0 ? 0.55 : 1.0) * (1.0 + 0.2 * sin(uTime * (1.0 + lot) + lot * 90.0));
        if (uSeen < 0.002) gl_PointSize = 0.0;
      }
    `,
    fragmentShader: STAR_FRAGMENT,
  });
  const well = put(new THREE.Points(new THREE.BufferGeometry(), wellMaterial));
  well.visible = false;
  const dig = (at: 'e' | 'pi', stars: Deep) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(stars.length), 3));
    g.setAttribute('aFar', new THREE.BufferAttribute(stars, 3));
    wells[at] = g;
    if (place === at) { well.geometry = g; well.visible = true; }
  };

  // ---- lights placed by hand
  const LIGHTS = 110;
  const lit = { at: new Float32Array(LIGHTS * 3), light: new Float32Array(LIGHTS * 4), tint: new Float32Array(LIGHTS * 3) };
  const lightField = new THREE.BufferGeometry();
  const lightParts = [['position', lit.at, 3], ['aLight', lit.light, 4], ['aTint', lit.tint, 3]] as const;
  for (const [name, list, n] of lightParts) lightField.setAttribute(name, new THREE.BufferAttribute(list, n).setUsage(THREE.DynamicDrawUsage));
  put(new THREE.Points(lightField, material(LIGHT_VERTEX, LIGHT_FRAGMENT, false)));
  let used = 0;
  const light = (kind: number, x: number, y: number, radius: number, bright: number, tint: readonly [number, number, number] = [1, 1, 1]) => {
    if (used >= LIGHTS || bright < 0.003) return;
    lit.at.set([(x - eye.x) / eye.half, (y - eye.y) / eye.half, 0.002], used * 3);
    lit.light.set([kind, radius, bright, 0], used * 4);
    lit.tint.set(tint, used * 3);
    used++;
  };

  // ---- where the eye is
  const view = (x: number, y: number, half: number, lean = 0, turn = 0): View => ({ x, y, half, lean, turn });
  const REST = upright ? view(0.95, -0.1, 3.1, 0.42, 0.10) : view(0.95, 0.06, 2.15, 0.62, 0.16);
  const FIRST = upright ? view(0.72, 0.4, 1.95, 0.1, -0.05) : view(0.72, 0.52, 0.82, 0.22, -0.08);
  const WIDE_VIEW = upright ? view(0, 0.1, 3.0, 0.08, 0) : view(0, 0.06, 1.75, 0.12, 0);
  const HELIX = upright ? view(0.5, -0.2, 5.6, 1.0, 0.4) : view(0.3, -0.15, 3.25, 1.08, 0.5);
  let eye: View = { ...(calm ? REST : FIRST) };
  let flight: Flight | null = null;
  let over = calm;
  let place: 'sky' | 'e' | 'pi' = 'sky';
  let now = 0;
  /** The gentlest way to fly from one view to another: out, across and in */
  const fly = (to: View, begin: number, seconds: number, rho = 1.1) => {
    if (calm) { eye = { ...to }; return; }
    const from = { ...eye };
    flight = { from, to, begin, end: begin + seconds, way: flightPath([from.x, from.y, from.half], [to.x, to.y, to.half], rho) };
  };
  const look = () => {
    if (flight) {
      const raw = clamp((now - flight.begin) / (flight.end - flight.begin), 0, 1);
      const u = raw * raw * raw * (raw * (raw * 6 - 15) + 10);
      const { from, to } = flight;
      const [x, y, half] = raw === 1 ? [to.x, to.y, to.half] : flight.way(u);
      eye = { x, y, half, lean: from.lean + (to.lean - from.lean) * u, turn: from.turn + (to.turn - from.turn) * u };
      if (raw === 1) flight = null;
    }
    const sway = calm ? 0 : 1;
    const turn = eye.turn + sway * 0.045 * Math.sin(now * 0.13);
    const lean = Math.max(0, eye.lean + sway * 0.03 * Math.sin(now * 0.17 + 1));
    // Up on the screen stays away from the eye, whichever way it has walked round
    camera.position.set(Math.sin(turn) * Math.sin(lean) * EYE, -Math.cos(turn) * Math.sin(lean) * EYE, Math.cos(lean) * EYE);
    camera.up.set(-Math.sin(turn), Math.cos(turn), 0);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    // The middle of the picture sits a little below the middle of the screen, clear of the words
    camera.projectionMatrix.elements[9] = upright ? 0.02 : 0.11;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    const [cx, cy] = [Math.round(eye.x * GRID), Math.round(eye.y * GRID)];
    shared.uCell.value[0] = cx;
    shared.uCell.value[1] = cy;
    shared.uRest.value.set(eye.x - cx / GRID, eye.y - cy / GRID);
    shared.uFocus.value.set(eye.x, eye.y);
    shared.uScale.value = eye.half;
    shared.uPixel.value = stage.rows / size.h;
    shared.uGain.value = (2.1 / eye.half) ** (eye.half < 2.1 ? 0.62 : 1.3) * (size.h / 900) * 1.45;
    shared.uLimit.value = (small ? 10 : 15) + (small ? 6 : 9) * smooth(-Math.log10(eye.half) - 1);
  };
  const spot = new THREE.Vector3();
  const pixel = (x: number, y: number, high = 0) => {
    spot.set((x - eye.x) / eye.half, (y - eye.y) / eye.half, high / eye.half).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h };
  };
  const ray = new THREE.Vector3();
  /** The place in the plane under a point of the screen, if the plane is there */
  const planeAt = (x: number, y: number): [number, number] | null => {
    ray.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position);
    if (ray.z > -1e-3) return null;
    const k = -camera.position.z / ray.z;
    return [eye.x + (camera.position.x + k * ray.x) * eye.half, eye.y + (camera.position.y + k * ray.y) * eye.half];
  };

  // ---- the winding
  let wind = calm ? 1 : 0;
  let windGoal = 1;
  let degree = 0;
  const TALL = 1.15;
  const lift = (t: number) => TALL * Math.sin(Math.PI * Math.pow(t, 1.4)) ** 2;
  let picked: { i: number; near: number; gap: number; since: number } | null = null;
  let pair: (Miss & { since: number }) | null = null;

  // ---- the opening, one flight after another
  const steps: { at: number; go: () => void }[] = [
    { at: TIMES.back - 0.3, go: () => fly(WIDE_VIEW, now, 5.2) },
    { at: TIMES.wind, go: () => fly(HELIX, now, 4.2) },
    { at: TIMES.wind + 5.2, go: () => fly({ ...REST, half: REST.half * 1.1 }, now, 3.8) },
    { at: TIMES.dive, go: () => visit(0, 4.6) },
    { at: TIMES.again, go: () => visit(1, 4.6) },
    { at: TIMES.one, go: () => { pair = null; fly(view(upright ? 0.5 : 0.62, 0.02, upright ? 1.5 : 0.62, 0.3, 0.05), now, 3); } },
    { at: TIMES.dark, go: () => fly(view(0, Math.PI - 0.3, 1.25, 0.5, 0), now, 2.8) },
    { at: TIMES.minus - 0.2, go: () => fly(view(-1, 0, 0.5, 0.2, 0), now, 2.4) },
    { at: TIMES.rest, go: () => fly(REST, now, 4) },
  ];
  let step = 0;
  /** Go down to where a travelled star almost hits another */
  const visit = (which: number, seconds: number) => {
    if (!sky || !near.length) return;
    const m = near[which % near.length];
    pair = { ...m, since: now + (calm ? -10 : seconds - 0.6) };
    const [ax, ay, bx, by] = [sky.to[2 * m.z], sky.to[2 * m.z + 1], sky.from[2 * m.near], sky.from[2 * m.near + 1]];
    fly(view((ax + bx) / 2, (ay + by) / 2, m.gap * (upright ? 3.2 : 1.9), 0.12, 0), now, seconds);
  };

  const panel = createPanel(container, small, {
    wind(to) { finish(); leave(); windGoal = wind = to; if (eye.half < 1) fly(REST, now, 1.6); say(WINDING); },
    miss() {
      finish();
      if (!sky) { say(WAITING); return; }
      leave();
      windGoal = 1;
      const m = near[tour % near.length];
      say(missWords(equationText(equationOf(sky, m.z)), equationText(equationOf(sky, m.near)), m.gap));
      visit(tour++ % near.length, 4.2);
    },
    show(what) {
      finish();
      if (!sky) { say(WAITING); return; }
      leave();
      windGoal = 1;
      place = what;
      const g = wells[what];
      if (g) { well.geometry = g; well.visible = true; }
      fly(view(what === 'e' ? Math.E : Math.PI, 0, calm ? 0.02 : 1e-12, 0.1, 0), now, 24, 0.9);
      say(what === 'e' ? ABOUT_E : ABOUT_PI);
    },
    degree() {
      finish();
      degree = (degree + 1) % 6;
      shared.uDegree.value = degree;
      let all = 0;
      if (sky) for (let i = 0; i < sky.count; i++) if (!degree || Math.min(5, sky.degree[i]) === degree) all++;
      say(sky ? degreeWords(degree, all) : WAITING);
    },
    zoom(by) { finish(); closer(by); },
    whole() { finish(); leave(); windGoal = 1; degree = 0; shared.uDegree.value = 0; fly(REST, now, 2.8); say(WHOLE); },
  });
  let tour = 2; // the opening shows the first two
  const leave = () => { pair = picked = null; if (place !== 'sky') { place = 'sky'; } };
  const finish = () => {
    if (over) return;
    over = true;
    if (flight) flight = null;
    windGoal = 1;
    pair = null;
    panel.show();
    if (eye.half < 0.2 || now < TIMES.over) fly(REST, now, 2.2);
  };
  const LEAST = 2e-6;
  const closer = (by: number, at?: { x: number; y: number }) => {
    flight = null;
    const held = at && planeAt(at.x, at.y);
    const before = eye.half;
    eye.half = clamp(eye.half * Math.exp(by), place === 'sky' ? LEAST : 1e-12, 9);
    if (held && place === 'sky') {
      const k = eye.half / before;
      eye.x = held[0] + (eye.x - held[0]) * k;
      eye.y = held[1] + (eye.y - held[1]) * k;
    }
  };
  const move = (dx: number, dy: number) => {
    flight = null;
    if (place !== 'sky') { place = 'sky'; if (eye.half < 1e-4) eye.half = 1e-4; }
    const k = (2 * eye.half) / size.h;
    const [u, v] = [-dx * k, (dy * k) / Math.max(0.5, Math.cos(eye.lean))];
    const [c, s] = [Math.cos(eye.turn), Math.sin(eye.turn)];
    eye.x = clamp(eye.x + c * u - s * v, -12, 14);
    eye.y = clamp(eye.y + s * u + c * v, -12, 12);
  };

  /** The star nearest to a point of the screen, of either sky. Bright ones are easier to hit. */
  const starAt = (x: number, y: number): number => {
    if (!sky) return -1;
    let [best, least] = [-1, small ? 30 : 24];
    for (let i = 0; i < sky.count; i++) {
      if (degree && Math.min(5, sky.degree[i]) !== degree) continue;
      for (const wound of [false, true]) {
        const [px, py] = wound ? (wind > 0.999 ? [sky.to[2 * i], sky.to[2 * i + 1]] : travel(sky.from[2 * i], sky.from[2 * i + 1], wind)) : [sky.from[2 * i], sky.from[2 * i + 1]];
        if (Math.abs(px - eye.x) > 4 * eye.half || Math.abs(py - eye.y) > 4 * eye.half) continue;
        const s = pixel(px, py, wound ? (lift(wind) * sky.from[2 * i + 1]) / (1 + Math.abs(sky.from[2 * i + 1]) / 9) : 0);
        const d = Math.hypot(s.x - x, s.y - y) + Math.min(14, sky.burden[i] * 0.45);
        if (d < least) [best, least] = [i, d];
      }
    }
    return best;
  };
  const choose = (i: number) => {
    if (!sky) return;
    const [x, y] = [sky.to[2 * i], sky.to[2 * i + 1]];
    let [other, gap] = [0, Infinity];
    for (let k = 0; k < sky.count; k++) {
      const d = Math.hypot(sky.from[2 * k] - x, sky.from[2 * k + 1] - y);
      if (d < gap) [other, gap] = [k, d];
    }
    pair = null;
    picked = { i, near: other, gap, since: now };
    say(i === 0 ? LANDS : starWords(placeText(sky.from[2 * i], sky.from[2 * i + 1]), equationText(equationOf(sky, i)), placeText(x, y), gap));
  };

  // ---- stars on their way
  const wanderers = [0, 1, 2].map((k) => ({ i: -1, begin: -1 - k * 1.7 }));
  const PALE = [1, 0.74, 0.42] as const;
  const PINK = [1, 0.34, 0.62] as const;
  /** One star on its path, with a tail */
  const trail = (x: number, y: number, t: number, bright: number) => {
    for (let k = 0; k < 24; k++) {
      const s = t - k * 0.011;
      if (s <= 0 || s > 1) continue;
      const [px, py] = travel(x, y, s);
      const fade = (1 - k / 24) ** 2;
      light(0, px, py, k ? 7 * fade + 3 : 17, bright * (k ? 0.30 * fade : 1), [PALE[0], PALE[1] + (PINK[1] - PALE[1]) * s, PALE[2] + (PINK[2] - PALE[2]) * s]);
    }
  };
  const travellers = () => {
    if (!sky || calm) return;
    if (picked) {
      const t = ((now - picked.since) % 5) / 2.6;
      trail(sky.from[2 * picked.i], sky.from[2 * picked.i + 1], smooth(t) * 0.999, smooth(t * 8) * smooth((1.5 - t) * 3));
      return;
    }
    if (!over || eye.half < 0.9 || wind < 0.999) return;
    for (const w of wanderers) {
      const t = (now - w.begin) / 4.2;
      if (t > 1.25 || w.i < 0) {
        w.i = 1 + Math.floor(Math.random() ** 2 * Math.min(900, sky.count - 1));
        w.begin = now + Math.random() * 1.6;
        continue;
      }
      if (t > 0 && Math.hypot(sky.from[2 * w.i], sky.from[2 * w.i + 1]) < 5) trail(sky.from[2 * w.i], sky.from[2 * w.i + 1], smooth(t) * 0.999, 0.5 * smooth(t * 6) * smooth((1.25 - t) * 4));
    }
  };

  // ---- words in the picture
  const tag = (k: number, said: string, x: number, y: number, seen: number, colour: string, side?: Side, off?: number) => {
    const s = pixel(x, y);
    const inside = s.x > -20 && s.x < size.w + 20 && s.y > size.h * (small ? 0.3 : 0.25) && s.y < size.h - 20;
    panel.tag(k, said, s.x, s.y, inside ? seen : 0, colour, side, off);
  };
  const during = (from: number, to: number) => (over ? 0 : smooth((now - from) / 0.9) * smooth((to - now) / 0.7));
  const words = () => {
    for (let k = 0; k < 6; k++) panel.tag(k, '', 0, 0, 0, GOLD);
    if (!over && now < TIMES.back + 2.5) {
      const a = during(1.2, TIMES.back + 1.2);
      tag(0, 'x² = 2', Math.SQRT2, 0, a, GOLD, 'over');
      tag(1, 'x = 1', 1, 0, a, GOLD, 'under');
      tag(2, 'x² + 1 = 0', 0, 1, a, GOLD, 'right');
      tag(3, '2x = 1', 0.5, 0, a, GOLD, 'over');
      return;
    }
    if (pair && sky) {
      const a = smooth((now - pair.since) / 0.8) * (over ? 1 : smooth(((now < TIMES.again ? TIMES.again : TIMES.one) + 0.1 - now) / 0.4));
      const [ax, ay, bx, by] = [sky.to[2 * pair.z], sky.to[2 * pair.z + 1], sky.from[2 * pair.near], sky.from[2 * pair.near + 1]];
      tag(0, equationText(equationOf(sky, pair.near)), bx, by, a, GOLD, by > ay ? 'over' : 'under', 34);
      tag(1, `e^{z}, where ${equationText(equationOf(sky, pair.z)).replaceAll('x', 'z')}`, ax, ay, a, ROSE, by > ay ? 'under' : 'over', 34);
      tag(2, `They miss by ${gapText(pair.gap)}`, (ax + bx) / 2, Math.min(ay, by), a, 'rgb(255 255 255/.92)', 'under', small ? 76 : 88);
      return;
    }
    if (place !== 'sky') {
      tag(0, place === 'e' ? 'e' : 'π', place === 'e' ? Math.E : Math.PI, 0, smooth((1 - eye.half) * 2), place === 'e' ? ROSE : 'rgb(255 255 255/.9)', 'under');
      return;
    }
    if (picked && sky) {
      const { i } = picked;
      const [x, y] = [sky.from[2 * i], sky.from[2 * i + 1]];
      const [u, v] = [sky.to[2 * i], sky.to[2 * i + 1]];
      const above = pixel(x, y).y < pixel(u, v).y;
      tag(0, equationText(equationOf(sky, i)), x, y, 1, GOLD, above ? 'over' : 'under');
      if (wind > 0.99) tag(1, placeText(u, v), u, v, 1, ROSE, above ? 'under' : 'over');
      return;
    }
    if (!over) {
      const one = during(TIMES.one + 1.4, TIMES.dark + 0.4);
      tag(0, '0', 0, 0, one, GOLD, 'corner');
      tag(1, 'e^{0} = 1', 1, 0, one, GOLD, 'corner');
      tag(2, 'iπ', 0, Math.PI, during(TIMES.dark + 1.6, TIMES.minus + 1.2), 'rgb(255 255 255/.92)', 'over');
      tag(3, 'e^{iπ} = −1', -1, 0, during(TIMES.minus + 1.2, TIMES.rest + 0.6), GOLD, 'corner');
    }
    if (over && wind > 0.99 && eye.half > 0.3) tag(4, 'e^{0} = 1', 1, 0, 0.9, 'rgb(255 240 225)', 'corner');
  };

  const lights = () => {
    used = 0;
    const breathe = calm ? 1 : 1 + 0.07 * Math.sin(now * 0.9);
    // Where 0 lands on 1
    const met = over ? smooth(wind * 40 - 39) : smooth((now - TIMES.one - 3.4) / 0.9) * (now < TIMES.dark ? 1 : 0.75);
    const wideEnough = smooth((eye.half - 0.02) * 8);
    light(2, 1, 0, (small ? 120 : 190) * (eye.half < 1 ? 1.15 : 1), met * breathe * wideEnough);
    if (!over) {
      const t = (now - TIMES.one - 1.5) / 2.2;
      if (t > 0 && t < 1.2) trail(0, 0, smooth(t) * 0.999, smooth(t * 6) * smooth((1.2 - t) * 5) * 1.3);
      const dark = during(TIMES.dark + 1.2, TIMES.minus + 0.9);
      light(1, 0, Math.PI, 17, dark * 0.7, [0.8, 0.86, 1]);
      const u = (now - TIMES.minus + 0.6) / 2.1;
      if (u > 0 && u < 1.25) { const [x, y] = travel(0, Math.PI, smooth(u)); light(1, x, y, 15, 0.5 * smooth((1.25 - u) * 4), [0.8, 0.86, 1]); }
    }
    if (place === 'e') { light(0, Math.E, 0, 30, smooth((0.01 - eye.half) * 200), PINK); light(0, Math.E, 0, 9, smooth((0.01 - eye.half) * 200), [1, 0.9, 0.95]); }
    if (place !== 'sky') light(1, place === 'e' ? Math.E : Math.PI, 0, 17, 0.35, [0.8, 0.86, 1]);
    if (picked && sky) {
      light(1, sky.from[2 * picked.i], sky.from[2 * picked.i + 1], 13, 0.6, PALE);
      if (wind > 0.99) light(1, sky.to[2 * picked.i], sky.to[2 * picked.i + 1], 13, 0.6, PINK);
    }
    travellers();
    for (const [name, , n] of lightParts) {
      const a = lightField.getAttribute(name) as THREE.BufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, used * n);
      a.needsUpdate = true;
    }
    lightField.setDrawRange(0, used);
  };

  const worker = new Worker(new URL('./sky.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: m }: MessageEvent<Message>) => {
    if (m.kind === 'sky') settle(m.data);
    else dig(m.at, m.stars);
  };
  worker.postMessage(small);

  // ---- hands
  const fingers = new Map<number, { x: number; y: number }>();
  let apart = 0;
  let pinched = -Infinity;
  const inBox = (e: PointerEvent | WheelEvent) => { const box = container.getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top }; };
  const down = (e: PointerEvent) => {
    fingers.set(e.pointerId, inBox(e));
    if (fingers.size === 2) { const [a, b] = [...fingers.values()]; apart = Math.hypot(a.x - b.x, a.y - b.y); }
  };
  const moved = (e: PointerEvent) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const to = inBox(e);
    const [dx, dy] = [to.x - finger.x, to.y - finger.y];
    Object.assign(finger, to);
    if (fingers.size !== 2) return;
    e.stopPropagation();
    const [a, b] = [...fingers.values()];
    const wide = Math.hypot(a.x - b.x, a.y - b.y);
    finish();
    move(dx / 2, dy / 2);
    if (apart > 20) closer(Math.log(apart / Math.max(wide, 20)), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    apart = wide;
  };
  const up = (e: PointerEvent) => {
    if (fingers.size > 1) pinched = performance.now();
    fingers.delete(e.pointerId);
  };
  // Two fingers must not scroll or enlarge the page
  const two = (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); };
  const wheel = (e: WheelEvent) => {
    // The wheel alone scrolls the page. A pinch on a trackpad comes as a turn of the wheel with Ctrl held.
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    finish();
    closer(clamp(e.deltaY, -60, 60) * 0.01, inBox(e));
  };
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const press = (button: string) => container.querySelector<HTMLButtonElement>(`button[aria-label="${button}"]`)?.click();
    if (key === '+' || key === '=') { finish(); closer(-0.3); }
    else if (key === '-') { finish(); closer(0.3); }
    else if (key === 'n') press('Find a near miss');
    else if (key === 'e') press('Show e');
    else if (key === 'p') press('Show π');
    else if (key === 'd') press('Choose the highest power in the equations');
    else if (key === 'escape') press('Whole sky');
    else if (key === ',' || key === '.') {
      finish();
      leave();
      windGoal = wind = clamp(Math.round((wind + (key === ',' ? -0.04 : 0.04)) * 100) / 100, 0, 1);
      if (eye.half < 1) fly(REST, now, 1.6);
      say(WINDING);
    }
  };
  container.addEventListener('pointerdown', down, true);
  container.addEventListener('pointermove', moved, true);
  container.addEventListener('pointerup', up, true);
  container.addEventListener('pointercancel', up, true);
  container.addEventListener('touchmove', two, { passive: false });
  container.addEventListener('wheel', wheel, { passive: false });
  container.addEventListener('keydown', keys, true);

  if (calm) { panel.show(); say(STILL); }
  stage.run((dt, clock) => {
    now = clock;
    if (sky) arrived = calm ? 1 : Math.min(1, arrived + dt / 1.6);
    if (!over) {
      while (step < steps.length && clock >= steps[step].at) steps[step++].go();
      const t = clamp((clock - TIMES.wind - 0.3) / 8.2, 0, 1);
      wind = 1 - (1 - smooth(t)) ** 1.9;
      if (clock > TIMES.end) { over = true; panel.show(); }
    } else if (wind !== windGoal) wind += clamp(windGoal - wind, -dt * 0.4, dt * 0.4);
    shared.uTime.value = calm ? 0 : clock;
    look();
    shared.uWind.value = wind;
    shared.uLift.value = lift(wind);
    // For the dives to e and π the sky makes way for the lists round those numbers
    const deep = place === 'sky' ? 0 : smooth((Math.log10(0.05) - Math.log10(eye.half)) / 1.2);
    const shallow = place === 'sky' ? 1 : smooth(Math.log10(eye.half / DEEP) / 1.5);
    deepSeen.uSeen.value = deep;
    well.visible = deep > 0.002 && !!wells[place === 'e' ? 'e' : 'pi'];
    const alone = over ? 1 : 1 - 0.94 * during(TIMES.dark + 0.8, TIMES.rest + 0.5);
    gold.uSeen.value = arrived * shallow * (wind > 0 ? 1 - (0.62 * lift(wind)) / TALL : 1);
    rose.uSeen.value = arrived * shallow * smooth(wind * 7) * alone;
    clouds = degree ? 0 : 0.16 * smooth((eye.half - 0.15) * 1.2);
    panel.set(wind, degree);
    lights();
    words();
  });

  return {
    drag(dx, dy) { finish(); if (pair) pair = null; move(dx, dy); },
    tap(x, y) {
      // Fingers lifted from a pinch are no tap
      if (performance.now() - pinched < 400) return;
      finish();
      if (!sky) { say(WAITING); return; }
      if (place !== 'sky') return;
      const i = starAt(x, y);
      if (i < 0) { picked = null; say(EMPTY); } else choose(i);
    },
    dispose() {
      worker.terminate();
      container.removeEventListener('pointerdown', down, true);
      container.removeEventListener('pointermove', moved, true);
      container.removeEventListener('pointerup', up, true);
      container.removeEventListener('pointercancel', up, true);
      container.removeEventListener('touchmove', two);
      container.removeEventListener('wheel', wheel);
      container.removeEventListener('keydown', keys, true);
      panel.dispose();
      for (const g of Object.values(wells)) g?.dispose();
      stage.dispose();
    },
  };
}
