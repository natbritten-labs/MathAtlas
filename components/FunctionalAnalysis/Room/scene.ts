import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { seededRng } from '@/lib/crypto/random';
import { along, atRest, gridOver, heightAt, nearer, onRim, stepSheet, veilEnergy, type Cloth, type Grid, type Heights } from '@/lib/functional-analysis/veil';
import { hemOf, hoopOf, meshOf, raised } from './frame';
import { createPanel } from './panel';
import {
  BACKDROP_FRAGMENT, COPIED, FAR_SILK_FRAGMENT, GHOST, GROUND_FRAGMENT, HEM_FRAGMENT, HEM_VERTEX, MOTE_FRAGMENT, MOTE_VERTEX, NIGHT_FRAGMENT, SCREEN, SHADED, SHEER_FRAGMENT, SHEER_VERTEX, SILK_FRAGMENT, SILK_VERTEX, SMOOTHED, SOLID_FRAGMENT, SOLID_VERTEX,
} from './shaders';
import { AMONG, CRUSHED, MANY, PAIR, SHAPES, startFrom, type Start } from './starts';
import { bodyOf, layOut, reach, TALL, WIDE, type Finger } from './things';
import { countWords, energyWords, halfWords, moved, SAID, STILL, TIMES, touching } from './words';

const VIEW = 26;
const HALF = Math.tan((VIEW * Math.PI) / 360);
const CLOTH: Cloth = { taut: 11, air: 4.2, ripple: 0.05 };
const FRAME = { least: 0.05, most: 0.95, now: 0.30 }, WEIGHT = { least: 0, most: 4, now: 0.8 };
/** One more layer than there are sheets, for the faint second sheet */
const LAYERS = MANY.length + 1;
/** Ruby, amber, emerald, sapphire, amethyst, turquoise, rose */
const JEWELS: [number, number, number][] = [[0.95, 0.05, 0.13], [1.00, 0.46, 0.04], [0.03, 0.60, 0.26], [0.05, 0.19, 0.95], [0.48, 0.11, 0.85], [0.03, 0.62, 0.72], [1.00, 0.25, 0.42]];
/** How much of the light one of the many sheets stops, seen from straight above, and the faint second sheet */
const FILL = 0.019, HALVES = 0.024, FAINT = 0.06;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number, from: number, seconds: number) => { const u = Math.min(1, Math.max(0, (t - from) / seconds)); return u * u * u * (u * (6 * u - 15) + 10); };

/** Where the eye looks, from how far, and from which side */
interface Shot { x: number; y: number; z: number; far: number; turn: number; tilt: number }
const between = (a: Shot, b: Shot, t: number): Shot => ({
  x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), far: a.far * Math.pow(b.far / a.far, t), turn: mix(a.turn, b.turn, t), tilt: mix(a.tilt, b.tilt, t),
});
/** A sheet on its way: where it is, how fast, and room for the calculation */
class Sheet {
  u: Heights; speed: Heights; room: { was: Heights; push: Heights };
  constructor(private g: Grid, start: Heights) {
    this.u = start.slice();
    const empty = () => new Float64Array(start.length);
    this.speed = empty();
    this.room = { was: empty(), push: empty() };
  }
  step(land: Heights, weight: number, dt: number, sweeps: number) { stepSheet(this.g, this.u, this.speed, land, weight, CLOTH, dt, sweeps, this.room); }
  put(a: Heights, b: Heights, t: number) { along(a, b, t, this.u); this.speed.fill(0); }
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > container.clientWidth * 1.05;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, { calm, bloom: { strength: 0.03, radius: 0.35, threshold: 1.0 }, sharpness: { max: small ? 2 : 1.5, min: 0.7 }, samples: 4, glow: 0.25 });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  renderer.getContext().getExtension('OES_texture_float_linear');
  camera.fov = VIEW;
  camera.near = 0.3;
  camera.far = 60;
  renderer.setClearColor(0x050302, 1);

  // ---- the sheet and what is under it
  const things = (tall ? TALL : WIDE).map((t) => ({ ...t }));
  const [WIDTH, DEPTH] = tall ? [3.2, 3.9] : [5.0, 3.1];
  const g = gridOver(WIDTH, DEPTH, tall ? 210 : 306, true), c = gridOver(WIDTH, DEPTH, tall ? 80 : 120, true);
  let high = FRAME.now, weight = WEIGHT.now;
  const rim = (x: number, y: number) => high + raised(g, x, y);
  const empty = (of: Grid) => new Float64Array(of.nx * of.ny);
  const look = new Float32Array(g.nx * g.ny * 4);
  /** Under the sheet: the things, and the things with a finger among them */
  const [bare, land, bareC] = [empty(g), empty(g), empty(c)];
  let finger: Finger | null = null;
  const lay = () => {
    layOut(g, things, null, bare);
    // A narrow top can slip between the places of the coarse grid, so each takes the highest point near it
    const part = (g.nx - 1) / (c.nx - 1), near = Math.ceil(part / 2);
    for (let j = 1; j < c.ny - 1; j++) for (let i = 1; i < c.nx - 1; i++) {
      const [x, y] = [Math.round(i * part), Math.min(g.ny - 2, Math.round((c.y0 + j * c.h - g.y0) / g.h))];
      let top = 0;
      for (let b = Math.max(1, y - near); b <= Math.min(g.ny - 2, y + near); b++) for (let a = Math.max(1, x - near); a <= Math.min(g.nx - 2, x + near); a++) top = Math.max(top, bare[b * g.nx + a]);
      bareC[j * c.nx + i] = top;
    }
    layOut(g, things, finger, land, look);
  };
  lay();
  const landOf = (x: number, y: number) => heightAt(g, bare, x, y), landOfC = (x: number, y: number) => heightAt(c, bareC, x, y);
  const rest = atRest(g, landOf, rim, weight, 2e-6), restC = atRest(c, landOfC, rim, weight, 2e-6);
  let unsettled = 0;
  let least = veilEnergy(g, rest, weight), leastC = veilEnergy(c, restC, weight);
  const main = new Sheet(g, rest);
  const layers = Array.from({ length: LAYERS }, () => new Sheet(c, restC));
  const start = (of: Grid, shape: (x: number, y: number) => number) => startFrom(of, of === g ? rest : restC, rim, shape);

  // ---- the same as pictures
  const float = (data: Float32Array, of: Grid, format: THREE.PixelFormat) => {
    const t = new THREE.DataTexture(data, of.nx, of.ny, format, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const sheetData = new Float32Array(g.nx * g.ny * 2);
  const sheetMap = float(sheetData, g, THREE.RGFormat), lookMap = float(look, g, THREE.RGBAFormat);
  const layerData = new Float32Array(c.nx * c.ny * LAYERS);
  const layerMap = new THREE.DataArrayTexture(layerData, c.nx, c.ny, LAYERS);
  layerMap.format = THREE.RedFormat;
  layerMap.type = THREE.FloatType;
  const picture = (w: number, h: number) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const smoothed = picture(g.nx * 2, g.ny * 2), copied = picture(g.nx, g.ny), shaded = picture(g.nx, g.ny);
  const box = { value: new THREE.Vector4(g.x0, g.y0, WIDTH, (g.ny - 1) * g.h) };
  const shared = {
    uBox: box, uCells: { value: new THREE.Vector2(g.nx, g.ny) }, uSheet: { value: sheetMap }, uSmooth: { value: smoothed.texture }, uThings: { value: copied.texture }, uShade: { value: shaded.texture },
    uLook: { value: lookMap }, uDay: { value: 1 }, uVeil: { value: 1 },
  };
  const maps = ([[SMOOTHED, smoothed], [COPIED, copied], [SHADED, shaded]] as const).map(([fragmentShader, to]) => {
    const only = new THREE.Scene();
    only.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN, fragmentShader, uniforms: shared, depthTest: false, depthWrite: false })));
    return { only, to };
  });

  /** What does not let light through. It is drawn first, by itself, and the silk then looks through to it. */
  const solid = new THREE.Scene();
  const behind = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const through = { uBehind: { value: behind.texture }, uScreen: { value: new THREE.Vector2(4, 4) }, uPixel: { value: 0.001 } };
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, order: number, to: THREE.Scene = scene) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    to.add(mesh);
    return mesh;
  };
  const night = { uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uAhead: { value: new THREE.Vector3() }, uDay: shared.uDay };
  solid.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN, fragmentShader: NIGHT_FRAGMENT, uniforms: night, depthTest: false, depthWrite: false })));
  solid.children[0].renderOrder = -1;
  const lens = { uHalf: { value: HALF }, uAspect: { value: 1 }, uReach: { value: new THREE.Vector2(camera.near, camera.far) } };
  scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN, fragmentShader: BACKDROP_FRAGMENT, uniforms: { ...through, ...lens }, depthFunc: THREE.AlwaysDepth })));
  const peaks = Array.from({ length: 8 }, () => new THREE.Vector4());
  const feet = Array.from({ length: 8 }, () => new THREE.Vector4());
  const ground = new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX, fragmentShader: GROUND_FRAGMENT, uniforms: { ...shared, uFeet: { value: feet }, uCount: { value: things.length } } });
  add(new THREE.PlaneGeometry(40, 24), ground, 1, solid).rotation.x = -Math.PI / 2;
  const bodies = things.map((t) => add(bodyOf(t.kind), new THREE.ShaderMaterial({
    vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT, side: THREE.DoubleSide,
    uniforms: { ...shared, uColour: { value: new THREE.Vector3(...t.colour) }, uKind: { value: t.kind === 'cone' ? 1 : t.kind === 'shell' ? 2 : 0 }, uWarm: { value: 0 } },
  }), 0, solid));
  const standThings = () => things.forEach((t, i) => {
    bodies[i].position.set(t.x, 0, t.y);
    bodies[i].rotation.y = -t.turn;
    bodies[i].scale.setScalar(t.size * 0.992);
    const r = reach(t);
    const foot = t.kind === 'ball' ? [-0.02, 0.22 * t.size] : t.kind === 'vase' ? [0.19, 0.07] : [r * 0.94, 0.06];
    feet[i].set(t.x, t.y, foot[0], foot[1]);
    peaks[i].set(t.x, t.y, r, t.kind === 'shell' ? 0 : 4);
  });
  const wood = new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT, uniforms: { ...shared, uColour: { value: new THREE.Vector3(0.26, 0.115, 0.055) }, uKind: { value: 3 }, uWarm: { value: 0 } }, side: THREE.DoubleSide });
  const hoop = add(hoopOf(g), wood, 0, solid);
  const LAID = { transparent: true, premultipliedAlpha: true, side: THREE.DoubleSide, depthWrite: false } as const;
  /** Laid over the things without changing how far away the picture takes them to be */
  const KEPT = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  const drape = { uCover: { value: 1 }, uDay: shared.uDay }, hemShape = hemOf(g, small ? 900 : 1500);
  // The far side goes with the things and leaves their distances alone, the near side comes after the silk
  const hems = [solid, scene].map((to, front) => add(hemShape, new THREE.ShaderMaterial({
    vertexShader: HEM_VERTEX, fragmentShader: HEM_FRAGMENT, uniforms: { ...drape, uFront: { value: front } }, ...LAID,
    ...KEPT,
  }), 10, to));
  const standFrame = () => {
    for (const o of [hoop, ...hems]) o.position.y = high;
    onRim(g, (k, x, y) => { main.u[k] = rest[k] = rim(x, y); });
    onRim(c, (k, x, y) => { restC[k] = rim(x, y); for (const l of layers) l.u[k] = restC[k]; });
  };
  standThings();
  standFrame();

  const silk = { ...shared, ...through, uPeaks: { value: peaks }, uCount: { value: things.length }, uColours: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(things[i]?.colour ?? [0, 0, 0]))) }, uCover: { value: 1 }, uShow: { value: 0 }, uHot: { value: -9 } };
  const cloth = meshOf(g);
  // Transparent in name only, so that it is drawn in its turn, after the things
  const silkDepth = add(cloth, new THREE.ShaderMaterial({ vertexShader: SILK_VERTEX, fragmentShader: 'varying vec2 vAt; void main() { vec2 q = 2.0 * vAt - 1.0; if (dot(q, q) > 1.0) discard; gl_FragColor = vec4(0.0); }', uniforms: shared, transparent: true, colorWrite: false, side: THREE.DoubleSide }), 6);
  const silkFace = add(cloth, new THREE.ShaderMaterial({ vertexShader: SILK_VERTEX, fragmentShader: SILK_FRAGMENT, uniforms: silk, ...LAID }), 7);
  const silkFar = add(cloth, new THREE.ShaderMaterial({ vertexShader: SILK_VERTEX, fragmentShader: FAR_SILK_FRAGMENT, uniforms: silk, ...LAID, ...KEPT }), 9, solid);
  // Parts of the many sheets behind the silk are seen through it, and the others in front of it
  const sheerMesh = new THREE.InstancedBufferGeometry();
  const plain = meshOf(c, small ? 1 : 2);
  sheerMesh.setAttribute('position', plain.getAttribute('position'));
  sheerMesh.setAttribute('uv', plain.getAttribute('uv'));
  sheerMesh.setIndex(plain.getIndex());
  sheerMesh.instanceCount = LAYERS;
  const tints = new THREE.InstancedBufferAttribute(new Float32Array(LAYERS * 4), 4);
  for (let i = 0; i < LAYERS; i++) tints.setXYZW(i, ...(i === GHOST ? [0.80, 0.90, 1.0] as [number, number, number] : JEWELS[i]), 0);
  sheerMesh.setAttribute('aTint', tints);
  const [sheerUnder, sheerOver] = [7.5, 8].map((order) => add(sheerMesh, new THREE.ShaderMaterial({
    vertexShader: SHEER_VERTEX, fragmentShader: SHEER_FRAGMENT, ...LAID, depthFunc: order === 8 ? THREE.LessEqualDepth : THREE.GreaterDepth,
    uniforms: { ...through, uSmooth: shared.uSmooth, uSeen: { value: order === 8 ? 1 : 0.62 }, uLayers: { value: layerMap }, uBox: box, uCells: { value: new THREE.Vector2(c.nx, c.ny) }, uDay: shared.uDay, uOver: { value: order === 8 ? 1 : 0 } },
  }), order));

  const random = seededRng(4);
  const MOTES = small ? 70 : 150, specks = new THREE.BufferGeometry();
  specks.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: MOTES * 3 }, (_, i) => [(random() - 0.5) * 8, 0.2 + random() * 2.6, (random() - 0.6) * 5][i % 3]), 3));
  specks.setAttribute('aMote', new THREE.BufferAttribute(Float32Array.from({ length: MOTES * 4 }, () => 1 + 5 * random()), 4));
  const dust = { uClock: { value: 0 }, uRows: { value: 900 }, uDay: shared.uDay };
  const motes = new THREE.Points(specks, new THREE.ShaderMaterial({ vertexShader: MOTE_VERTEX, fragmentShader: MOTE_FRAGMENT, uniforms: dust, transparent: true, premultipliedAlpha: true, depthWrite: false }));
  motes.frustumCulled = false;
  motes.renderOrder = 11;
  scene.add(motes);

  const upload = () => {
    for (let k = 0; k < main.u.length; k++) { sheetData[2 * k] = main.u[k]; sheetData[2 * k + 1] = Math.sqrt(Math.max(0, main.u[k] - land[k])); }
    sheetMap.needsUpdate = true;
  };
  const uploadLayers = () => {
    layers.forEach((l, i) => { if (tints.getW(i) > 0.002) layerData.set(l.u, i * l.u.length); });
    // The sheets also need to know where they will come to rest
    layerData.set(restC, GHOST * restC.length);
    layerMap.needsUpdate = true;
  };
  const clearness = (i: number, a: number) => { if (tints.getW(i) !== a) { tints.setW(i, a); tints.needsUpdate = true; } };

  // ---- the eye
  let whole: Shot = { x: 0, y: 0.5, z: 0, far: 12, turn: tall ? 0.10 : 0.06, tilt: tall ? 0.46 : 0.20 };
  const home = { turn: whole.turn, tilt: whole.tilt };
  const stand = (s: Shot) => {
    camera.position.set(s.x + s.far * Math.sin(s.turn) * Math.cos(s.tilt), s.y + s.far * Math.sin(s.tilt), s.z + s.far * Math.cos(s.turn) * Math.cos(s.tilt));
    camera.lookAt(s.x, s.y, s.z);
    camera.updateMatrixWorld();
  };
  /** The things by themselves, as the eye sees them now */
  const lookBehind = () => {
    const { value: screen } = through.uScreen;
    renderer.getDrawingBufferSize(screen);
    if (behind.width !== screen.x || behind.height !== screen.y) behind.setSize(screen.x, screen.y);
    through.uPixel.value = (2 * HALF) / screen.y;
    lens.uAspect.value = camera.aspect;
    camera.matrixWorld.extractBasis(night.uRight.value, night.uUp.value, night.uAhead.value);
    night.uRight.value.multiplyScalar(HALF * camera.aspect);
    night.uUp.value.multiplyScalar(HALF);
    night.uAhead.value.negate();
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(behind);
    renderer.render(solid, camera);
    renderer.setRenderTarget(before);
  };
  const point = new THREE.Vector3(), rightward = new THREE.Vector3(), upward = new THREE.Vector3();
  /** Move back until the hoop and the tops of the things fit between the words and the controls */
  const sized = () => {
    dust.uRows.value = stage.rows;
    const frame = small ? { left: -0.99, right: 0.99, low: -0.36, high: 0.47 } : { left: -0.95, right: 0.95, low: -0.78, high: 0.44 };
    const must = Array.from({ length: 24 }, (_, i) => { const [x, y] = [g.x0 * Math.cos((i * Math.PI) / 12), g.y0 * Math.sin((i * Math.PI) / 12)]; return [x, FRAME.now + raised(g, x, y), y]; });
    must.push([things[0].x, things[0].size * 1.705, things[0].y]);
    for (let k = 0; k < 12; k++) {
      stand(whole);
      let [l, r, b, t] = [9, -9, 9, -9];
      for (const [x, y, z] of must) { point.set(x, y, z).project(camera); l = Math.min(l, point.x); r = Math.max(r, point.x); b = Math.min(b, point.y); t = Math.max(t, point.y); }
      const grow = Math.max((r - l) / (frame.right - frame.left), (t - b) / (frame.high - frame.low)), metres = HALF * whole.far;
      rightward.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(((l + r) / 2 - (frame.left + frame.right) / 2) * metres * camera.aspect);
      upward.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(((b + t) / 2 - (frame.low + frame.high) / 2) * metres);
      whole = { ...whole, x: whole.x + rightward.x + upward.x, y: whole.y + rightward.y + upward.y, z: whole.z + rightward.z + upward.z, far: whole.far * grow };
    }
  };

  // ---- what is going on
  let opened = calm;
  let shown = false, lifted = false, veil = 1, show = 0, ghost = 0, cover = 1;
  /** The silk is being carried by hand to a start. Afterwards it is let go, or held. */
  let carried: { from: Heights; to: Heights; t: number; seconds: number; hold: number } | null = null;
  let crowd: { t: number; to: Heights[]; main: Heights } | null = null;
  let crowdSeen = 0;
  let wantGhost = false;
  let quiet = 0, gust = 9;
  let clockNow = 0;
  let halves: [string, string] | null = null;

  const panel = createPanel(container, tall, FRAME, WEIGHT, {
    start: (kind) => begin(kind),
    many() {
      finish();
      drop();
      say(SAID.many);
      if (calm) { stillMany(); return; }
      crowd = { t: 0, to: MANY.map((shape) => start(c, shape)), main: start(g, AMONG) };
      for (const l of layers) l.put(restC, restC, 0);
    },
    show() { finish(); shown = !shown; say(shown ? SAID.show : SAID.hide); panel.mark(shown, lifted); still(); },
    lift() {
      finish();
      lifted = !lifted;
      crowd = null;
      say(lifted ? SAID.lift : SAID.lower);
      panel.mark(shown, lifted);
      wantGhost = false;
      if (lifted) carry(start(g, SHAPES.dome()), 1.4, 1e9);
      else { carried = null; }
      still();
    },
    frame(to) { finish(); high = to; standFrame(); changed(); say(SAID.frame); still(); },
    weight(to) { finish(); weight = to; changed(); say(SAID.weight); still(); },
  });
  const carry = (to: Heights, seconds: number, hold: number) => { carried = { from: main.u.slice(), to, t: 0, seconds, hold }; };
  /** Let everything that is being held go */
  const drop = () => { carried = null; if (lifted) { lifted = false; panel.mark(shown, lifted); } };
  const begin = (kind: Start) => {
    finish();
    drop();
    crowd = null;
    say(SAID[kind]);
    const to = start(g, SHAPES[kind]());
    if (calm) { main.u.set(to); ghostly(FAINT); paint(); tell(); return; }
    carry(to, 0.9, 0.35);
    wantGhost = true;
  };
  const changed = () => { unsettled = 400; };
  const ghostly = (a: number) => { layers[GHOST].put(restC, restC, 0); clearness(GHOST, a); };
  /** With reduced motion every answer is a finished picture */
  const still = () => {
    if (!calm) return;
    for (let i = 0; i < LAYERS; i++) clearness(i, 0);
    main.u.set(atRest(g, landOf, rim, weight, 2e-6));
    rest.set(main.u);
    restC.set(atRest(c, landOfC, rim, weight, 2e-6));
    [least, leastC] = [veilEnergy(g, rest, weight), veilEnergy(c, restC, weight)];
    unsettled = 0;
    if (lifted) main.u.set(start(g, SHAPES.dome()));
    [veil, show, cover] = [lifted ? 0 : 1, shown ? 1 : 0, lifted ? 0 : 1];
    paint();
    tell();
  };
  const stillMany = () => {
    MANY.forEach((shape, i) => { layers[i].u.set(start(c, shape)); clearness(i, FILL); });
    clearness(GHOST, 0);
    main.u.set(start(g, AMONG));
    cover = 1;
    paint();
    panel.record('Eight sheets', 'each one is a whole function');
  };

  const touched = () => {
    const met = new Set<number>();
    for (let k = 0; k < bare.length; k++) if (look[4 * k + 2] >= 0 && main.u[k] - land[k] < 2e-4) met.add(look[4 * k + 2]);
    return met.size;
  };
  let met = { at: -9, count: 0 };
  const tell = () => {
    if (halves) { panel.record(...halves); return; }
    if (lifted) { panel.record(`${things.length} things`, 'with the silk taken away'); return; }
    if (crowd) {
      const most = layers.slice(0, MANY.length).reduce((m, l) => Math.max(m, veilEnergy(c, l.u, weight) - leastC), veilEnergy(g, main.u, weight) - least);
      panel.record(energyWords(most), 'for the sheet with the most');
      return;
    }
    if (clockNow - met.at > 0.2 || calm) met = { at: clockNow, count: touched() };
    panel.record(energyWords(veilEnergy(g, main.u, weight) - least), countWords(met.count, things.length));
  };

  const paint = () => {
    shared.uVeil.value = veil;
    silk.uShow.value = show;
    silk.uCover.value = cover;
    drape.uCover.value = Math.min(1, veil);
    silkDepth.visible = silkFace.visible = silkFar.visible = cover > 0.01;
    for (const h of hems) h.visible = veil > 0.01;
    let sheerest = 0;
    for (let i = 0; i < LAYERS; i++) sheerest = Math.max(sheerest, tints.getW(i));
    sheerUnder.visible = sheerest > 0.002;
    sheerOver.visible = sheerUnder.visible && cover > 0.01;
    upload();
    if (sheerUnder.visible) uploadLayers();
    const before = renderer.getRenderTarget();
    for (const { only, to } of maps) { renderer.setRenderTarget(to); renderer.render(only, camera); }
    renderer.setRenderTarget(before);
  };

  // ---- the opening
  const first = things.findIndex((t) => t.name === 'large ball');
  const scripted = calm ? null : {
    high: start(g, (x, y) => 1.25 + 0.12 * Math.sin(2.1 * x + 1) * Math.cos(1.7 * y)), crushed: start(g, CRUSHED),
    pair: PAIR.map((shape) => start(c, shape)), pairG: PAIR.map((shape) => start(g, shape)), half: empty(g), among: start(g, AMONG), mean: 0, many: MANY.map((shape) => start(c, shape)),
  };
  const halfC = empty(c);
  if (scripted) {
    main.u.set(scripted.high);
    scripted.mean = scripted.pairG.reduce((m, u) => m + veilEnergy(g, u, weight) / 2, 0);
    along(scripted.pair[0], scripted.pair[1], 0.5, halfC);
  }
  let handed = -1;
  /** Those that start lower also go faster, so that the sheets stay apart on the way */
  const pace = (i: number) => 1.1 - 0.03 * i;
  const eyeAt = (t: number): Shot => {
    const near: Shot = { x: things[first].x - 0.45, y: 1.08, z: things[first].y, far: small ? 8.2 : 6.2, turn: 0.42 - 0.02 * t, tilt: 0.20 };
    const lean: Shot = { ...whole, far: whole.far * (small ? 1.02 : 0.93), turn: whole.turn - (small ? 0.04 : 0.10) };
    const back: Shot = { ...whole, y: whole.y + 0.06, far: whole.far * 1.03, turn: whole.turn + 0.03, tilt: whole.tilt - 0.07 };
    let s = between(near, lean, ease(t, TIMES.whole - 0.8, 4.8));
    s = between(s, { ...whole, turn: whole.turn + (small ? 0.02 : 0.06) }, ease(t, TIMES.again - 1, 9));
    s = between(s, back, ease(t, TIMES.many - 2, 4));
    return between(s, whole, ease(t, TIMES.one - 1.2, 6));
  };
  const play = (t: number, dt: number) => {
    const s = scripted!;
    halves = null;
    if (t < TIMES.again) { main.step(land, weight, dt * mix(0.07, 1, ease(t, 1, 9)), 9); }
    else if (t < TIMES.half) {
      const up = ease(t, TIMES.again, 1.5), go = TIMES.again + 2.5;
      if (t < go) main.put(rest, s.crushed, up);
      else main.step(land, weight, dt * mix(0.10, 0.75, ease(t, go, 2)), 9);
      ghost = ease(t, TIMES.again + 0.2, 1) * (1 - ease(t, TIMES.half - 1.3, 1.2));
      layers[GHOST].put(restC, restC, 0);
      clearness(GHOST, FAINT * ghost);
      cover = 1;
      tell();
    } else if (t < TIMES.many) {
      const lift = ease(t, TIMES.half, 2), go = 0.5 * ease(t, TIMES.half + 2.2, 2);
      clearness(GHOST, 0);
      [0, 1].forEach((i) => { layers[i].put(restC, s.pair[i], lift); clearness(i, HALVES * smooth((t - TIMES.half) / 0.8)); });
      along(s.pairG[0], s.pairG[1], go, s.half);
      main.put(rest, s.half, lift);
      cover = 1;
      if (t > TIMES.half + 3.2) halves = halfWords(veilEnergy(g, main.u, weight) - least, s.mean - least);
      if (halves) tell(); else panel.record('', '');
    } else {
      const spread = ease(t, TIMES.many, 2.4), go = TIMES.many + 2.9;
      if (handed < 0) { handed = 0; crowd = { t: 0, to: [], main: s.among }; }
      for (let i = 0; i < MANY.length; i++) {
        if (t < go) { if (i < 2) layers[i].put(s.pair[i], s.many[i], spread); else layers[i].put(halfC, s.many[i], spread); }
        else layers[i].step(bareC, weight, dt * pace(i) * mix(0.05, 0.40, ease(t, go, 6)), 7);
      }
      const gone = ease(t, TIMES.many, 1.2), home = ease(t, TIMES.one - 0.6, 3);
      for (let i = 0; i < MANY.length; i++) clearness(i, mix(i < 2 ? HALVES : 0, FILL, gone) * (1 - home));
      // The silk itself is one of them, and the last to come down
      if (t < go) main.put(s.half, s.among, spread); else main.step(land, weight, dt * mix(0.045, 0.36, ease(t, go, 6)), 9);
      cover = 1;
      if (t > TIMES.one + 1.6) crowd = null;
      tell();
    }
    if (t > TIMES.over) finish();
  };
  const finish = () => {
    if (opened) return;
    opened = true;
    halves = crowd = null;
    for (let i = 0; i < LAYERS; i++) clearness(i, 0);
    main.speed.fill(0);
    panel.controls();
    tell();
  };

  /** A breath of air under the silk now and then. It always comes back. */
  const breathe = () => {
    const [x, y] = [(random() - 0.5) * WIDTH * 0.7, (random() - 0.5) * DEPTH * 0.7];
    for (let j = 1, k = 0; j < g.ny - 1; j++) for (let i = 1; i < g.nx - 1; i++) {
      k = j * g.nx + i;
      const [a, b] = [(g.x0 + i * g.h - x) / 0.9, (g.y0 + j * g.h - y) / 0.9];
      main.speed[k] += 1.5 * Math.exp(-a * a - b * b);
    }
  };
  const live = (dt: number) => {
    if (unsettled > 0) {
      const off = Math.max(nearer(g, rest, bare, weight, 10), nearer(c, restC, bareC, weight, 10));
      unsettled = off < 2e-6 ? 0 : unsettled - 1;
      [least, leastC] = [veilEnergy(g, rest, weight), veilEnergy(c, restC, weight)];
    }
    if (crowd) {
      crowd.t += dt;
      const { t, to } = crowd;
      for (let i = 0; i < MANY.length; i++) {
        if (t < 2.6) layers[i].put(restC, to[i], ease(t, 0, 2));
        else layers[i].step(bareC, weight, dt * pace(i) * mix(0.08, 0.5, ease(t, 2.6, 4)), 7);
      }
      if (t < 2.6) main.put(rest, crowd.main, ease(t, 0, 2)); else main.step(land, weight, dt * mix(0.07, 0.44, ease(t, 2.6, 4)), 9);
      if (t > 8.6) crowd = null;
    } else if (carried) {
      const way = carried;
      way.t += dt;
      if (way.t < way.seconds + way.hold) main.put(way.from, way.to, ease(way.t, 0, way.seconds));
      else carried = null;
    } else main.step(land, weight, dt, 9);
    crowdSeen += ((crowd ? 1 : 0) - crowdSeen) * (1 - Math.exp(-dt * 3));
    for (let i = 0; i < MANY.length; i++) clearness(i, crowdSeen < 0.01 ? 0 : FILL * crowdSeen);

    const above = veilEnergy(g, main.u, weight) - least;
    quiet = carried || finger || crowd || above > 0.004 ? 0 : quiet + dt;
    if (quiet > 1.2) wantGhost = false;
    if (quiet > gust && !shown) { breathe(); quiet = 0; gust = 8 + 7 * random(); }
    const follow = 1 - Math.exp(-dt * 4);
    ghost += ((wantGhost ? 1 : 0) - ghost) * follow;
    if (ghost > 0.01) ghostly(FAINT * ghost); else clearness(GHOST, 0);
    veil += ((lifted ? 0 : 1) - veil) * follow;
    show += ((shown ? 1 : 0) - show) * follow;
    cover = veil;
    tell();
  };

  // ---- the hand
  const ray = new THREE.Raycaster(), spot = new THREE.Vector2();
  /** What lies under a point of the picture: a thing, the silk, or neither */
  const pick = (x: number, y: number): { x: number; y: number; z: number; thing: number; silk: boolean } | null => {
    ray.setFromCamera(spot.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    /** Which side of the silk the eye is on, known once the line of sight is between the edges */
    let over: boolean | null = null;
    for (let t = 2; t < 30; t += 0.02) {
      const p = { x: o.x + d.x * t, y: o.z + d.z * t, z: o.y + d.y * t };
      if (p.z < 0) return null;
      if ((p.x / g.x0) ** 2 + (p.y / g.y0) ** 2 >= 1) { over = null; continue; }
      const k = Math.round((p.y - g.y0) / g.h) * g.nx + Math.round((p.x - g.x0) / g.h);
      const [cloth, body, id] = [main.u[k], bare[k], look[4 * k + 2]];
      over ??= p.z > cloth;
      if (!lifted && over !== p.z > cloth) return { ...p, thing: cloth - body < 0.012 && id >= 0 ? id : -1, silk: true };
      if (p.z < body && id >= 0) return { ...p, thing: id, silk: false };
    }
    return null;
  };
  let hold: { kind: 'thing'; id: number; x: number; y: number; z: number } | { kind: 'silk'; x: number; y: number; from: number; aim: number } | { kind: 'look' } | null = null;
  const plane = new THREE.Plane(), hit = new THREE.Vector3();
  const onLevel = (x: number, y: number, z: number): { x: number; y: number } | null => {
    ray.setFromCamera(spot.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    return ray.ray.intersectPlane(plane.set(upward.set(0, 1, 0), -z), hit) ? { x: hit.x, y: hit.z } : null;
  };
  const shove = (id: number, x: number, y: number) => {
    const keepIn = (t: typeof things[number]) => {
      const [a, b] = [-g.x0 - reach(t) - 0.08, -g.y0 - reach(t) - 0.08], out = Math.hypot(t.x / a, t.y / b);
      if (out > 1) { t.x /= out; t.y /= out; }
    };
    Object.assign(things[id], { x, y });
    keepIn(things[id]);
    // Things do not pass through one another: the one that is held pushes the rest aside
    for (let n = 0; n < 24; n++) for (let i = 0; i < things.length; i++) for (let j = 0; j < i; j++) {
      const [a, b] = [things[i], things[j]], [dx, dy] = [a.x - b.x, a.y - b.y], far = Math.hypot(dx, dy) || 1e-3, over = reach(a) + reach(b) + 0.02 - far;
      if (over <= 0) continue;
      const share = i === id ? 0 : j === id ? 1 : 0.5;
      a.x += (dx / far) * over * share; a.y += (dy / far) * over * share;
      b.x -= (dx / far) * over * (1 - share); b.y -= (dy / far) * over * (1 - share);
      keepIn(a);
      keepIn(b);
    }
    standThings();
    lay();
    lookMap.needsUpdate = true;
    changed();
  };
  const point_ = (f: Finger | null) => { finger = f; layOut(g, things, finger, land, look); lookMap.needsUpdate = true; };
  const letGo = () => {
    hold = null;
    silk.uHot.value = -9;
    for (const b of bodies) (b.material as THREE.ShaderMaterial).uniforms.uWarm.value = 0;
    if (finger) { point_(null); if (calm) still(); }
  };
  const down = (e: PointerEvent) => { if (e.isPrimary) letGo(); };
  for (const type of ['pointerdown', 'pointerup', 'pointercancel'] as const) container.addEventListener(type, down);
  /** A push from below that lasts only a moment */
  const poke = (x: number, y: number) => {
    for (let j = 1; j < g.ny - 1; j++) for (let i = 1; i < g.nx - 1; i++) {
      const d = ((g.x0 + i * g.h - x) ** 2 + (g.y0 + j * g.h - y) ** 2) / 0.10;
      if (d < 9) main.speed[j * g.nx + i] += 5.5 * Math.exp(-d);
    }
  };

  if (calm) {
    panel.controls();
    say(STILL);
    still();
  }
  let swing = 0;
  stage.run((dt, clock) => {
    clockNow = clock;
    if (!calm) {
      shared.uDay.value = 1 + 0.05 * Math.sin(clock * 0.21) + 0.03 * Math.sin(clock * 0.37 + 1);
      dust.uClock.value = clock;
      if (opened) { if (hold?.kind === 'silk' && finger) point_({ ...finger, top: finger.top + (hold.aim - finger.top) * (1 - Math.exp(-dt * 14)), x: finger.x + (hold.x - finger.x) * (1 - Math.exp(-dt * 20)), y: finger.y + (hold.y - finger.y) * (1 - Math.exp(-dt * 20)) }); live(dt); } else play(clock, dt);
      swing += dt;
      paint();
    }
    const shot = opened ? whole : eyeAt(clock);
    stand(calm || !opened ? shot : { ...shot, turn: shot.turn + 0.025 * Math.sin(swing * 0.13) });
    lookBehind();
  }, () => { sized(); if (calm) paint(); });

  return {
    drag(dx, dy, at) {
      finish();
      if (!hold) {
        const seen = at ? pick(at.x - dx, at.y - dy) : null;
        if (seen && seen.thing >= 0) { hold = { kind: 'thing', id: seen.thing, x: things[seen.thing].x - seen.x, y: things[seen.thing].y - seen.y, z: seen.z }; say(moved(things[seen.thing].name)); }
        else if (seen?.silk) {
          if (carried || crowd) { drop(); crowd = null; }
          const from = heightAt(g, main.u, seen.x, seen.y);
          hold = { kind: 'silk', x: seen.x, y: seen.y, from, aim: from + 0.35 };
          point_({ x: seen.x, y: seen.y, top: from });
          say(SAID.pull);
        } else hold = { kind: 'look' };
      }
      if (hold.kind === 'look' || !at) {
        whole = { ...whole, turn: Math.max(home.turn - 0.9, Math.min(home.turn + 0.9, whole.turn - dx * 0.004)), tilt: Math.max(0.10, Math.min(1.25, whole.tilt + dy * 0.004)) };
        if (!at) hold = null;
        return;
      }
      if (hold.kind === 'thing') {
        silk.uHot.value = hold.id;
        (bodies[hold.id].material as THREE.ShaderMaterial).uniforms.uWarm.value = 1;
        const to = onLevel(at.x, at.y, hold.z);
        if (to) shove(hold.id, to.x + hold.x, to.y + hold.y);
        if (calm) still();
        return;
      }
      const metres = (2 * HALF * whole.far) / size.h;
      rightward.setFromMatrixColumn(camera.matrixWorld, 0);
      hold.x += rightward.x * dx * metres;
      hold.y += rightward.z * dx * metres;
      const out = Math.hypot(hold.x / (g.x0 + 0.35), hold.y / (g.y0 + 0.35));
      if (out > 1) { hold.x /= out; hold.y /= out; }
      hold.aim = Math.max(0.1, Math.min(2.3, hold.aim - dy * metres * 1.1));
      if (calm) { point_({ x: hold.x, y: hold.y, top: hold.aim }); main.u.set(atRest(g, (x, y) => heightAt(g, land, x, y), rim, weight, 2e-5)); paint(); tell(); }
    },
    tap(x, y) {
      const early = !opened;
      finish();
      if (early) return;
      const seen = pick(x, y);
      if (!seen) return;
      if (seen.thing >= 0) { say(seen.silk ? touching(things[seen.thing].name) : `The ${things[seen.thing].name}. Drag it about, and the silk follows.`); silk.uHot.value = seen.thing; if (!seen.silk) return; }
      else if (seen.silk) say(SAID.free);
      if (calm) { paint(); return; }
      carried = null;
      poke(seen.x, seen.y);
    },
    hover(at) {
      if (!opened || hold) return;
      const seen = at ? pick(at.x, at.y) : null, id = seen?.thing ?? -9;
      silk.uHot.value = id < 0 ? -9 : id;
      bodies.forEach((b, i) => { (b.material as THREE.ShaderMaterial).uniforms.uWarm.value = i === id ? 1 : 0; });
    },
    dispose() {
      for (const type of ['pointerdown', 'pointerup', 'pointercancel'] as const) container.removeEventListener(type, down);
      panel.dispose();
      for (const { only, to } of maps) { only.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); to.dispose(); }
      for (const t of [sheetMap, lookMap, layerMap]) t.dispose();
      plain.dispose();
      behind.dispose();
      disposeObject3D(solid);
      stage.dispose();
    },
  };
}
