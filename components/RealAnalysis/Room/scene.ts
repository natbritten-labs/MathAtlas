import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { crestAt, placeOf, powerOf, ROUGH, smoothSlope, type Rough } from '@/lib/real-analysis/dunes';
import { shift, spotNumber, spotOf, type Spot } from '@/lib/real-analysis/microscope';
import { createLand, fill, landUniforms, type Dune, type Point, type Which } from './land';
import { DUNE_FRAGMENT, DUNE_VERTEX, GRAIN_FRAGMENT, GRAIN_VERTEX, PLAIN_FRAGMENT, PLAIN_VERTEX, RULE_FRAGMENT, RULE_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from './shaders';
import { ALL_WAVES, createPanel } from './panel';
import { aboutRough, INVITE, ON_ROUGH, ON_SMOOTH, RULER, SHAPES, slopeWords, STILL, TIMES, timesWords } from './words';

const FOV = 30;
const START = { smooth: spotOf(-0.42), rough: placeOf('102020202210201021200002221001') };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const LN3 = Math.log(3);
const LN10 = Math.log(10);
/** Powers of ten that the slider goes in */
const DEEPEST = 30;

/** A net of points: across from −1 to 1, and `rows` values the other way */
function net(columns: number, rows: number[]): THREE.BufferGeometry {
  const place = new Float32Array((columns + 1) * rows.length * 3);
  const index = new Uint32Array(columns * (rows.length - 1) * 6);
  let [p, q] = [0, 0];
  rows.forEach((r, j) => {
    for (let i = 0; i <= columns; i++) {
      place.set([-1 + (2 * i) / columns, r, 0], p);
      p += 3;
      if (i === columns || j === rows.length - 1) continue;
      const a = j * (columns + 1) + i;
      index.set([a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1], q);
      q += 6;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(place, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}
const steps = (from: number, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
/** The crowding k for which points are `near` as dense in the middle as they would be, evenly spread over `reach` */
function crowd(reach: number, near: number): number {
  const want = Math.min(1, near / reach);
  if (want > 0.999) return 0.02;
  let [a, b] = [0.02, 20];
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (m / Math.sinh(m) > want) a = m; else b = m; }
  return a;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.12, radius: 0.5, threshold: 1.0 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  camera.fov = FOV;

  /** The sun climbs a little while one is in among the dunes */
  const sun = { rest: new THREE.Vector3(-0.90, 0.27, -0.10), near: new THREE.Vector3(-0.80, 0.42, 0.40) };
  const land = createLand(small
    ? [{ scale: 1.7, middle: [-0.15, 2.0], heading: -0.75, bend: [0.26, 1, -0.5] }, { scale: 1.5, middle: [0.12, -2.0], heading: 0.1, bend: [0.08, 1, 0.3] }]
    : [{ scale: 2.45, middle: [-1.5, -0.45], heading: -0.98, bend: [0.30, 1, -0.5] }, { scale: 1.58, middle: [1.72, -0.2], heading: 0.12, bend: [0.07, 1, 0.3] }]);

  const air = { uSun: { value: new THREE.Vector3() }, uMist: { value: 0 }, uTime: { value: 0 } };
  const shared = {
    ...landUniforms(), ...air, uGround: { value: new THREE.Vector4() }, uZoom: { value: new THREE.Vector2(1, 1) },
    uEye: { value: new THREE.Vector3() }, uLevel: { value: 0 }, uFarShade: { value: 0 }, uPixel: { value: 0.001 }, uBlow: { value: 1 }, uSharp: { value: 1 },
  };
  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms: { ...air, uUnproject: { value: new THREE.Matrix4() }, uMoon: { value: new THREE.Vector3(small ? 0.10 : 0.325, small ? 0.19 : 0.112, -0.9).normalize() } }, depthWrite: false, depthTest: false }));
  sky.renderOrder = -1;
  scene.add(sky);
  const add = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const duneNet = net(small ? 760 : 1400, steps(-1, 1, small ? 150 : 200));
  const grains = new THREE.BufferGeometry();
  const many = small ? 5000 : 14000;
  grains.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: 3 * many }, (_, i) => ((Math.floor(i / 3) + 1) * [0.754877666, 0.569840296, 0.438579][i % 3]) % 1), 3));
  const dunes = ([0, 1] as Which[]).map((which) => {
    const own = { ...shared, uWhich: { value: which }, uSpread: { value: new THREE.Vector4() }, uReach: { value: new THREE.Vector3() }, uRock: { value: which as number }, uSlide: { value: 0 } };
    const body = add(duneNet, new THREE.ShaderMaterial({ vertexShader: DUNE_VERTEX, fragmentShader: DUNE_FRAGMENT, uniforms: own, side: THREE.DoubleSide }));
    const veil = new THREE.Points(grains, new THREE.ShaderMaterial({
      vertexShader: GRAIN_VERTEX, fragmentShader: GRAIN_FRAGMENT, uniforms: own, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    veil.frustumCulled = false;
    scene.add(veil);
    veil.renderOrder = 2;
    return { body, veil, own };
  });
  const plain = add(net(260, steps(-1, 1, 260)), new THREE.ShaderMaterial({ vertexShader: PLAIN_VERTEX, fragmentShader: PLAIN_FRAGMENT, uniforms: shared, side: THREE.DoubleSide }));

  /** A rule of light and the two places that it joins */
  const gold = new THREE.Vector4(1.7, 1.25, 0.62, 1);
  const pixels = { value: new THREE.Vector2(1, 1) };
  const strokes = [0, 1, 2].map(() => {
    const own = { uFromTo: { value: new THREE.Vector4() }, uPixels: pixels, uWide: { value: 1 }, uInk: { value: gold.clone() } };
    const mesh = add(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: RULE_VERTEX, fragmentShader: RULE_FRAGMENT, uniforms: own, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
    }));
    mesh.renderOrder = 4;
    return { mesh, own };
  });

  let rough: Rough = ROUGH;
  let clock = 0;
  let free = calm;
  /** Where the picture is: which dune, how near (0 stands back and sees both), and how far in, as a natural logarithm */
  const at = { which: 1 as Which, near: 0, deep: 0, centre: [START.smooth, START.rough] as [Spot, Spot], off: { x: 0, y: 0, z: 0 }, speed: 0 };
  const want = { near: 0, deep: 0, next: null as null | { which: Which; centre: Spot; deep: number } };
  const look = { yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0, lift: 0 };
  /** In the opening, the waves are added one after another */
  const part = (k: number) => (free || k === 0 ? 1 : smooth((clock - TIMES.build - 1.25 * Math.min(k - 1, 4) - 0.12 * Math.max(0, k - 5)) / 1.1));
  /** The far end of the ruler, as a distance on the map. From one place it goes to the next through the air. */
  const ruler = { long: 0.85, to: 0, from: 0, since: 1, seen: 0 };
  const rest: Point = small ? { x: 0, y: 0.75, z: 0 } : { x: 0.05, y: 0.62, z: 0 };
  let seen: Dune[] = [];
  let pixel = 100;
  const upOf = () => Math.exp(at.deep * (at.which === 0 ? 1 : powerOf(rough)));

  const pace = (x: number, [a, b]: [number, number]) => smooth((x - a) / (b - a));
  /** The opening as a film: everything depends on the time alone */
  const film = (t: number) => {
    at.off.x = at.off.y = at.off.z = 0;
    if (t < TIMES.out + 1.6) {
      at.which = 0;
      const way = pace(t, [TIMES.dive - 0.4, TIMES.ruler]) - pace(t, [TIMES.out - 1.2, TIMES.out + 1.6]);
      at.deep = 6.9 * way;
      at.near = smooth(way * 3);
    } else {
      at.which = 1;
      const go = clamp((t - TIMES.flight) / (TIMES.back - 0.3 - TIMES.flight), 0, 1);
      // An even fall, with a soft start and a soft end
      const ramp = 0.10;
      const even = go < ramp ? (go * go) / (2 * ramp) : go > 1 - ramp ? 1 - ramp - ((1 - go) * (1 - go)) / (2 * ramp) : go - ramp / 2;
      const home = pace(t, [TIMES.back, TIMES.over - 0.4]);
      at.deep = (0.35 * pace(t, [TIMES.build - 1, TIMES.build + 1]) + 14.3 * (even / (1 - ramp))) * (1 - home);
      at.near = Math.max(0, pace(t, [TIMES.out + 1.6, TIMES.build + 0.6]) - smooth((home - 0.72) / 0.28));
    }
  };
  const travel = (dt: number) => {
    const before = at.deep;
    if (!free) { film(clock); at.speed = dt > 0 ? (at.deep - before) / dt : 0; return; }
    if (want.next && at.near < 0.03 && at.deep < 0.03) {
      const { which, centre, deep } = want.next;
      at.which = which;
      at.centre[which] = centre;
      Object.assign(want, { near: 1, deep, next: null });
    }
    if (calm) {
      if (want.next) { at.near = at.deep = 0; travel(dt); return; }
      at.near = want.near;
      at.deep = want.deep;
      at.off.x = at.off.y = at.off.z = 0;
      return;
    }
    const aim = clamp((want.deep - at.deep) * 2.2, -3.6, 1.7);
    at.speed += (aim - at.speed) * (1 - Math.exp(-dt * 5));
    at.deep = Math.max(0, at.deep + at.speed * dt);
    at.near += (want.near - at.near) * (1 - Math.exp(-dt * (want.near > at.near ? 1.9 : at.deep < 1.2 ? 2.6 : 0.2)));
    for (const { own } of dunes) {
      own.uSlide.value *= Math.exp(at.speed * dt);
      if (Math.abs(own.uSlide.value) > 400) own.uSlide.value = 0;
    }
    const settle = Math.exp(-dt * 3.2);
    at.off.x *= settle;
    at.off.y *= settle;
    at.off.z *= settle;
  };

  const draw = (dt: number) => {
    const { which, deep } = at;
    // Far in, the place must be held exactly, or the picture would fly off
    const near = 1 - (1 - at.near) * Math.exp(-1.5 * deep);
    const along = Math.exp(deep);
    const up = upOf();
    const places = at.centre.map((c, i) => land.onMap(i as Which, spotNumber(c), rough, part));
    const f = places[which];
    const focus = { x: mix(rest.x, f.x, near), y: mix(rest.y, f.y, near), z: mix(rest.z, f.z, near) };
    // the camera: in front of the crest, which runs across the picture
    const turn = land.heading(which, spotNumber(at.centre[which]));
    const narrow = size.w / size.h < 0.8;
    const reach = mix(small ? 13 : 8.6, narrow ? 7 : which === 0 ? 4.6 : 4.9, near);
    const aside = mix(0, -turn + (which === 0 ? -0.5 * Math.tanh(4 * smoothSlope(spotNumber(at.centre[0]))) : 0.16), near) + look.yaw + (calm ? 0 : 0.012 * Math.sin(clock * 0.13));
    let lift = mix(small ? 0.135 : 0.142, which === 0 ? 0.36 : 0.13, near) + look.pitch;
    pixel = (size.h * 0.5) / Math.tan((FOV * Math.PI) / 360) / reach;
    seen = ([0, 1] as Which[]).map((i) => {
      const p = places[i];
      const { off } = at;
      const home = i === which
        ? { x: (1 - near) * (p.x - rest.x) * along + off.x, y: (1 - near) * (p.y - rest.y) * up + off.y, z: (1 - near) * (p.z - rest.z) * along + off.z }
        : { x: (p.x - focus.x) * along, y: (p.y - focus.y) * up, z: (p.z - focus.z) * along };
      const d = land.see(i, at.centre[i], home, along, up, pixel, rough, part);
      const shown = i === which || deep < 2.6;
      fill(shared, i, shown ? d : { ...d, ends: [1, -1] });
      const own = dunes[i].own;
      const [left, right] = [Math.min(110, -d.ends[0]), Math.min(110, d.ends[1])].map((v) => Math.max(v, 0.01));
      own.uSpread.value.set(left, right, crowd(left, 4.5), crowd(right, 4.5));
      const wide = Math.min(130, 7 * along);
      own.uReach.value.set(wide, 5 + Math.log(wide), 0);
      dunes[i].body.visible = dunes[i].veil.visible = shown;
      return d;
    });
    plain.visible = deep < 3.4;
    shared.uGround.value.set(focus.x, focus.z, focus.y, 1 - smooth((deep - 0.6) / 1.6));
    shared.uZoom.value.set(along, up);
    dunes[1].own.uRock.value = 0.25 + 0.75 * part(2) * (rough.waves > 2 ? 1 : 0);
    shared.uLevel.value = deep / LN3 - Math.floor(deep / LN3);
    shared.uMist.value += (smooth((Math.abs(at.speed) - 1.9) / 2.4) - shared.uMist.value) * (calm ? 1 : 1 - Math.exp(-dt * 4));
    // Rise above whatever stands in the way
    for (; lift < 1.2; lift += 0.02) {
      let clear = true;
      for (let t = 0.15; t <= 1.01 && clear; t += 0.085) {
        const r = reach * t;
        const [x, y, z] = [r * Math.cos(lift) * Math.sin(aside), r * Math.sin(lift) + 0.05, r * Math.cos(lift) * Math.cos(aside)];
        clear = land.over(seen[which], x, z) < y - 0.12 * t;
      }
      if (clear) break;
    }
    look.lift = calm || look.lift === 0 ? lift : look.lift + (lift - look.lift) * (1 - Math.exp(-dt * 3));
    shared.uFarShade.value = smooth((deep - 0.5) / 2) * which;
    air.uSun.value.lerpVectors(sun.rest, sun.near, near * which).normalize();
    const [cl, sl] = [Math.cos(look.lift), Math.sin(look.lift)];
    camera.position.set(reach * cl * Math.sin(aside), reach * sl, reach * cl * Math.cos(aside));
    camera.near = 0.05;
    camera.far = 300;
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(size.w, size.h, 0, -size.h * (small ? mix(-0.055, -0.03, near) : mix(0.118, 0.075, near)), size.w, size.h);
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);
    shared.uSharp.value = stage.rows / size.h;
    shared.uPixel.value = (2 * Math.tan((FOV * Math.PI) / 360)) / stage.rows;
    const m = (sky.material as THREE.ShaderMaterial).uniforms.uUnproject.value as THREE.Matrix4;
    m.copy(camera.projectionMatrix).multiply(new THREE.Matrix4().copy(camera.matrixWorldInverse).setPosition(0, 0, 0)).invert();
  };

  const onScreen = (p: Point) => {
    const v = new THREE.Vector3(p.x, p.y, p.z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h, front: v.z < 1 };
  };
  const measureAlong = () => land.scale(at.which) * Math.exp(at.deep);
  /** The slope of the ruler for a far end at this distance on the map, before any stretching */
  const slopeTo = (far: number) => {
    const u = far * measureAlong();
    return (crestAt(seen[at.which].lens, u) / u) * (Math.exp(at.deep) / upOf());
  };
  let slope = 0;
  const lay = (dt: number) => {
    const wide = measureAlong();
    const shown = at.deep > 1 && Math.abs(at.speed) < 2.1 && at.near > 0.9 && (free || clock > TIMES.dive) ? 1 : 0;
    ruler.seen += (shown - ruler.seen) * (calm ? 1 : 1 - Math.exp(-dt * 4));
    const u = ruler.to * wide;
    if (!(u > ruler.long * 0.55 && u < ruler.long * 1.75)) {
      // Thirds of thirds of one length, so that the same places come back on the way out
      const step = Math.round(Math.log(ruler.long / (wide * 1.1)) / LN3);
      ruler.from = ruler.to || 1.1 * 3 ** step;
      ruler.to = 1.1 * 3 ** step;
      ruler.since = 0;
    }
    ruler.since += dt;
    const s = calm ? 1 : smooth(ruler.since / 0.55);
    const d = seen[at.which];
    const point = (far: number) => land.crest(d, clamp(far * wide, -60, 60));
    const [a, b0, b1] = [land.crest(d, 0), point(ruler.from), point(ruler.to)];
    const b = { x: mix(b0.x, b1.x, s), y: mix(b0.y, b1.y, s), z: mix(b0.z, b1.z, s) };
    const beyond = (t: number) => onScreen({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
    const long = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const more = 0.9 / Math.max(long, 0.05);
    const [p, q, pa, pb] = [beyond(-more), beyond(1 + more), beyond(0), beyond(1)];
    const k = shared.uSharp.value;
    const alpha = ruler.seen * (p.front && q.front ? 1 : 0);
    pixels.value.set(size.w * k, size.h * k);
    [[p, q], [pa, pa], [pb, pb]].forEach(([from, to], i) => {
      const { mesh, own } = strokes[i];
      mesh.visible = alpha > 0.01;
      own.uFromTo.value.set(from.x * k, (size.h - from.y) * k, to.x * k, (size.h - to.y) * k);
      own.uWide.value = (i ? 4.2 : 1.35) * k;
      own.uInk.value.copy(gold).setW(alpha);
    });
    if (s > 0.6 && ruler.to > 0) slope = slopeTo(ruler.to);
    ends = { far: pb, near: pa };
    const label = { x: clamp(pb.x + 30, 90, size.w - 90), y: clamp(pb.y + 46, size.h * 0.27, size.h - (small ? 320 : 190)) };
    panel.tag(`slope ${slopeWords(slope)}`, label.x, label.y, alpha * smooth((s - 0.75) / 0.25));
  };
  let ends = { far: { x: 0, y: 0, front: false }, near: { x: 0, y: 0, front: false } };

  const tell = () => {
    const times = timesWords(Math.exp(at.deep));
    const inside = at.near > 0.5 && at.deep > 0.2;
    panel.set({ place: want.next ? (want.next.which ? 'rough' : 'smooth') : want.near < 0.5 ? 'both' : at.which ? 'rough' : 'smooth', shape: rough.shape, depth: want.deep / LN10, ruler: ruler.long, a: rough.a, waves: Math.min(rough.waves, ALL_WAVES) }, times);
    if (inside) panel.read(`${times} times closer`, `Heights stretched ${timesWords(upOf())} times`, '', true);
    else panel.read(small ? 'In front, smooth. Behind, rough.' : 'Left, smooth. Right, rough.', 'Both crests are unbroken lines.', '', free);
  };

  const begin = () => {
    if (free) return;
    free = true;
    Object.assign(want, { near: at.near > 0.5 ? 1 : 0, deep: at.deep, next: null });
    panel.show();
    panel.dim(1);
  };
  const back = () => { want.next = null; want.near = 0; want.deep = 0; };
  const fly = (which: Which, centre: Spot, deep: number) => {
    if (which !== at.which && (at.near > 0.03 || at.deep > 0.03)) { back(); want.next = { which, centre, deep }; return; }
    at.which = which;
    at.centre[which] = centre;
    Object.assign(want, { near: 1, deep, next: null });
  };
  const change = (to: Partial<Rough>) => {
    begin();
    rough = { ...rough, ...to };
    say(to.shape && rough.waves === Infinity ? SHAPES[to.shape] : aboutRough(rough));
  };
  const panel = createPanel(container, small, DEEPEST, {
    place(to) {
      begin();
      if (to === 'both') { back(); say(INVITE); return; }
      const which = to === 'smooth' ? 0 : 1;
      fly(which, at.centre[which], 3 * LN10);
      say(which ? ON_ROUGH : ON_SMOOTH(slopeWords(smoothSlope(spotNumber(at.centre[0])))));
    },
    shape: (shape) => change({ shape }),
    depth(to) { begin(); want.deep = to * LN10; if (to > 0.1) want.near = 1; else want.near = 0; },
    ruler(to) { begin(); ruler.long = to; ruler.to = 0; say(RULER); if (at.deep < 1 && !want.next) fly(at.which, at.centre[at.which], 2 * LN10); },
    height: (a) => change({ a }),
    waves: (n) => change({ waves: n >= ALL_WAVES ? Infinity : n }),
  });
  if (calm) { panel.show(); panel.dim(1); say(STILL); }

  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    if (!free && clock > TIMES.over) { begin(); Object.assign(want, { near: 0, deep: 0 }); }
    shared.uTime.value = calm ? 7 : clock;
    const ease = calm ? 1 : 1 - Math.exp(-dt * 6);
    look.yaw += (look.yawTo - look.yaw) * ease;
    look.pitch += (look.pitchTo - look.pitch) * ease;
    travel(dt);
    draw(dt);
    lay(dt);
    tell();
    if (!free) panel.dim((clock - TIMES.dive) / 2);
  });

  // ---- the visitor
  /** The place of a crest nearest to the finger */
  const nearest = (x: number, y: number) => {
    let best = { far: Infinity, which: 1 as Which, u: 0 };
    for (const i of [0, 1] as Which[]) {
      if (!dunes[i].body.visible) continue;
      const d = seen[i];
      const [from, to] = [Math.max(d.ends[0] * 0.93, -9), Math.min(d.ends[1] * 0.93, 9)];
      for (let k = 0; k <= 700; k++) {
        const u = from + ((to - from) * k) / 700;
        const p = onScreen(land.crest(d, u));
        const far = Math.hypot(p.x - x, p.y - y);
        if (p.front && far < best.far) best = { far, which: i, u };
      }
    }
    return best;
  };
  const moveTo = (u: number) => {
    const { which } = at;
    const p = land.crest(seen[which], u);
    const from = land.crest(seen[which], 0);
    at.centre[which] = shift(at.centre[which], u / measureAlong());
    dunes[which].own.uSlide.value += u;
    at.off.x += p.x - from.x;
    at.off.y += p.y - from.y;
    at.off.z += p.z - from.z;
    ruler.to = 0;
  };
  const inside = () => at.near > 0.6;
  let holding = false;
  let entered = false;
  const fingers = new Map<number, { x: number; y: number }>();
  let apart = 0;
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const nearer = (by: number) => {
    begin();
    want.deep = clamp(want.deep + by, 0, DEEPEST * LN10);
    want.near = want.deep > 0.05 ? 1 : 0;
  };
  const down = (e: PointerEvent) => {
    const box = container.getBoundingClientRect();
    const p = { x: e.clientX - box.left, y: e.clientY - box.top };
    fingers.set(e.pointerId, p);
    if (fingers.size === 2) apart = gap();
    holding = ruler.seen > 0.5 && Math.hypot(p.x - ends.far.x, p.y - ends.far.y) < (e.pointerType === 'touch' ? 34 : 22);
  };
  const moved = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return;
    const box = container.getBoundingClientRect();
    fingers.set(e.pointerId, { x: e.clientX - box.left, y: e.clientY - box.top });
    if (fingers.size !== 2) return;
    const now = gap();
    if (apart > 10 && now > 10) nearer(Math.log(now / apart) * 1.5);
    apart = now;
  };
  const up = (e: PointerEvent) => { fingers.delete(e.pointerId); holding = false; };
  const wheel = (e: WheelEvent) => {
    // The wheel scrolls the page, unless one is in among the dunes or pinches on a touchpad
    if (!e.ctrlKey && !(inside() && want.near === 1)) return;
    e.preventDefault();
    nearer(-clamp(e.deltaY, -60, 60) * (e.ctrlKey ? 0.03 : 0.008));
  };
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    if (e.key === '+' || e.key === '=') nearer(LN3);
    if (e.key === '-') nearer(-LN3);
  };
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointermove', moved);
  container.addEventListener('pointerup', up);
  container.addEventListener('pointercancel', up);
  container.addEventListener('wheel', wheel, { passive: false });
  container.addEventListener('keydown', keys);

  return {
    drag(dx, dy, where) {
      begin();
      if (fingers.size > 1) return;
      if (holding && where) {
        const d = seen[at.which];
        let best = { far: Infinity, u: 1 };
        for (let u = 0.12; u < 3; u += 0.01) { const far = Math.abs(onScreen(land.crest(d, u)).x - where.x); if (far < best.far) best = { far, u }; }
        ruler.long = best.u;
        ruler.from = ruler.to = best.u / measureAlong();
        ruler.since = 1;
        say(RULER);
        return;
      }
      look.pitchTo = clamp(look.pitchTo + (dy / size.h) * 0.9, -0.1, 0.6);
      if (inside()) moveTo(clamp(-dx / pixel, -1, 1));
      else look.yawTo = clamp(look.yawTo - (dx / size.w) * 1.4, -0.55, 0.55);
    },
    tap(x, y) {
      const early = !free;
      begin();
      const on = nearest(x, y);
      const key = entered;
      entered = false;
      if (early && !key && on.far > 70) { say(INVITE); return; }
      if (!key && on.far > 70) { say(inside() ? (at.which ? ON_ROUGH : RULER) : INVITE); return; }
      if (inside() && on.which === at.which) {
        if (!key) moveTo(on.u);
        want.deep = Math.min(DEEPEST * LN10, want.deep + 2 * LN3);
        want.near = 1;
      } else {
        const centre = shift(at.centre[on.which], on.u / (land.scale(on.which) * Math.exp(at.deep)));
        fly(on.which, centre, 3 * LN10);
      }
      say(on.which ? (rough.waves === Infinity && rough.a * rough.b >= 1 ? ON_ROUGH : aboutRough(rough)) : ON_SMOOTH(slopeWords(smoothSlope(spotNumber(want.next?.centre ?? at.centre[0])))));
    },
    hover(where) { container.style.cursor = where && free && nearest(where.x, where.y).far < 40 ? 'zoom-in' : ''; },
    dispose() {
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('pointermove', moved);
      container.removeEventListener('pointerup', up);
      container.removeEventListener('pointercancel', up);
      container.removeEventListener('wheel', wheel);
      container.removeEventListener('keydown', keys);
      container.style.cursor = '';
      panel.dispose();
      stage.dispose();
    },
  };
}
