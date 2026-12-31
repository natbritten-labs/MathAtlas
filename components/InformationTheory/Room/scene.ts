import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { codeMessage, type MessageCode } from '@/lib/information-theory/mobile';
import { createHanging, Rows, type Space } from './hanging';
import { createPanel } from './panel';
import { LETTERS, makePlates, sheet } from './plates';
import { BACK_FRAGMENT, BACK_VERTEX, LINE_FRAGMENT, LINE_VERTEX, PLATE_FRAGMENT, PLATE_VERTEX, SIGN_FRAGMENT, SIGN_VERTEX } from './shaders';
import { describeLetter, describeMessage, describeRod, describeStart, EMPTY, FACTS, INVITE, JANE_EYRE, READY, TIMES } from './words';

const VIEW = 34;
const HALF = Math.tan((VIEW * Math.PI) / 360);
/** Where the eye stands to see the whole mobile, and how high the horizon is: −1 is the foot of the picture */
const EYE = new THREE.Vector3(0, 1.7, 13);
const HORIZON = -0.36;
const BACK = -5.2;
/** Left alone for this long, it reads out the code of a letter by itself, and then this often */
const PATIENCE = 26;
const TURN = 12;

interface Look { eye: THREE.Vector3; to: THREE.Vector3; rise: number }

/** A round tube of length 1, that the vertex shader lays from one point to another */
function tube(rounds: number, along: number) {
  const [position, index]: [number[], number[]] = [[], []];
  for (let i = 0; i <= along; i++) for (let k = 0; k <= rounds; k++) {
    const a = (k / rounds) * Math.PI * 2;
    position.push(i / along, Math.cos(a), Math.sin(a));
    if (i < along && k < rounds) { const at = i * (rounds + 1) + k; index.push(at, at + 1, at + rounds + 1, at + 1, at + rounds + 2, at + rounds + 1); }
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}

const RING_VERTEX = LINE_VERTEX.replace('attribute vec4 aFrom;', 'attribute vec4 aAt; attribute float aYaw;').replace('attribute vec4 aTo;', '')
  .replace(/void main\(\) \{[\s\S]*\}/, `void main() {
    float c = cos(aYaw), s = sin(aYaw);
    vec3 q = position * aAt.w;
    vec3 p = aAt.xyz + vec3(q.x * c + q.z * s, q.y, -q.x * s + q.z * c);
    vNormal = vec3(normal.x * c + normal.z * s, normal.y, -normal.x * s + normal.z * c);
    vPlace = p; vPaint = aPaint; vThin = 1.0;
    p.y *= uFlip;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`);
const BENCH_VERTEX = /* glsl */ `
  attribute vec4 aPaint;
 
  uniform float uFlip;
  varying vec3 vPlace; varying vec3 vNormal; varying vec4 vPaint; varying float vThin;
  void main() {
    vPlace = position; vNormal = normal; vPaint = aPaint; vThin = 1.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(position.x, position.y * uFlip, position.z, 1.0);
  }`;

/** An oak bench on two steel legs, for scale */
function bench(x: number, z: number) {
  const [position, normal, paint, index]: number[][] = [[], [], [], []];
  const box = (w: number, h: number, d: number, at: [number, number, number], colour: number[]) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const start = position.length / 3;
    const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i) + at[0], p.getY(i) + at[1], p.getZ(i) + at[2]);
      normal.push(n.getX(i), n.getY(i), n.getZ(i));
      paint.push(...colour, 0);
    }
    index.push(...Array.from(g.getIndex()!.array, (i) => i + start));
    g.dispose();
  };
  const oak = [0.40, 0.235, 0.115];
  for (const k of [-1.5, -0.5, 0.5, 1.5]) box(2.5, 0.055, 0.115, [x, 0.435, z + k * 0.125], oak);
  for (const k of [-0.9, 0.9]) box(0.05, 0.41, 0.42, [x + k, 0.205, z], [0.02, 0.02, 0.024]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('aPaint', new THREE.Float32BufferAttribute(paint, 4));
  geometry.setIndex(index);
  return geometry;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const [wide, tall] = [Math.max(1, container.clientWidth), Math.max(1, container.clientHeight)];
  const small = Math.min(wide, tall) < 560;
  const upright = tall > wide * 1.1;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.5, threshold: 1.9 }, sharpness: { max: small ? 2 : 1.5, min: 0.7 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.fov = VIEW;
  camera.near = 0.1;
  camera.far = 60;

  // ---- where the mobile may hang: under the words and over the buttons
  const across = (EYE.z * HALF * wide) / tall;
  const height = (down: number) => EYE.y + (1 - 2 * down - HORIZON) * EYE.z * HALF;
  const metre = tall / (2 * HALF * EYE.z);
  const space: Space = upright
    ? { metre, aloft: true, width: across * 1.88, top: height(0.29), bottom: height(0.735), reach: 4.6, floor: across * 1.05 }
    : { metre, aloft: false, width: across * 1.66, top: height(0.265), bottom: height(0.865), reach: 5.3, floor: Math.min(6.4, across * 1.2) };
  const middle = (space.top + space.bottom) / 2;

  // ---- the light: sun through tall windows behind us, and a fainter window on the other side
  const sunWay = new THREE.Vector3(-0.30, 0.33, 1).normalize();
  const skyWay = new THREE.Vector3(0.46, 0.20, 1).normalize();
  const span = upright ? [Math.max(4.4, across * 2.6), 6.4] : [15, 8.6];
  const lamps = [sunWay, skyWay].map((way, i) => {
    const eye = new THREE.OrthographicCamera(-span[0] / 2, span[0] / 2, span[1] / 2, -span[1] / 2, 0.1, 40);
    eye.position.copy(way).multiplyScalar(16).add(new THREE.Vector3(0, middle - 0.5, 0));
    eye.lookAt(0, middle - 0.5, 0);
    eye.updateMatrixWorld();
    // Across and up the picture from 0 to 1, and metres from the light
    const view = new THREE.Matrix4().makeScale(1 / span[0], 1 / span[1], -1).setPosition(0.5, 0.5, 0).multiply(eye.matrixWorldInverse);
    const texels = (small ? 1024 : 2048) >> i;
    const map = new THREE.WebGLRenderTarget(texels, Math.round((texels * span[1]) / span[0]), {
      type: THREE.HalfFloatType, format: THREE.RGFormat, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    });
    return { eye, view, map, texels };
  });

  const { letters, edges, plates } = makePlates();
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 });
  const light = {
    uSunMap: { value: lamps[0].map.texture }, uSkyMap: { value: lamps[1].map.texture }, uSunView: { value: lamps[0].view }, uSkyView: { value: lamps[1].view },
    uSunWay: { value: sunWay }, uSkyWay: { value: skyWay }, uSunSpan: { value: new THREE.Vector2(...span) }, uSkySpan: { value: new THREE.Vector2(...span) },
    uDusk: { value: upright ? new THREE.Vector2(0.575, 0.74) : new THREE.Vector2(0.60, 0.81) }, uRows: { value: 900 }, uWords: { value: upright ? new THREE.Vector2(0.715, 0.755) : new THREE.Vector2(0.735, 0.775) }, uSunSize: { value: lamps[0].texels },
    uEye: { value: camera.position }, uLetters: { value: letters }, uEdges: { value: edges }, uPixel: { value: 0.001 },
  };
  const backdrop = {
    ...light, uUnproject: { value: new THREE.Matrix4() }, uMirror: { value: mirror.texture }, uPixels: { value: new THREE.Vector2(1, 1) }, 
    uRoom: { value: new THREE.Vector3(upright ? -across * 1.42 - 0.2 : -8.4, BACK, upright ? 40 : across * 1.4 - 1.9) },
  };
  const back = screenFiller(new THREE.ShaderMaterial({ vertexShader: BACK_VERTEX, fragmentShader: BACK_FRAGMENT, uniforms: backdrop, depthTest: false, depthWrite: false }));
  back.renderOrder = -10;
  scene.add(back);

  // ---- everything that hangs is drawn four times: for the eye, upside down for the floor, and from both lights
  const below = new THREE.Scene();
  const shades = lamps.map(() => new THREE.Scene());
  const things = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, order = 0) => {
    const make = (into: THREE.Scene, flip: number, from: THREE.Matrix4 | null) => {
      const material = new THREE.ShaderMaterial({
        vertexShader, fragmentShader, side: THREE.DoubleSide, uniforms: { ...light, uFlip: { value: flip }, uLeast: { value: from ? 0 : small ? 0.75 : 0.62 }, uFromLight: { value: from } },
        defines: from ? { FROM_LIGHT: 1 } : {}, transparent: !from,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      into.add(mesh);
    };
    make(scene, 1, null);
    make(below, -1, null);
    lamps.forEach((l, i) => make(shades[i], 1, l.view));
  };
  const lines = new Rows(tube(small ? 6 : 8, 8), 240, [['aFrom', 4], ['aTo', 4], ['aPaint', 4]]);
  const sheets = new Rows(sheet(), 26, [['aPlace', 4], ['aTurn', 4], ['aLetter', 4], ['aPaint', 4], ['aMore', 2]]);
  const torus = new THREE.TorusGeometry(1, 0.2, 6, 16);
  const ringShape = new THREE.InstancedBufferGeometry();
  ringShape.setAttribute('position', torus.getAttribute('position'));
  ringShape.setAttribute('normal', torus.getAttribute('normal'));
  ringShape.setIndex(torus.getIndex());
  const rings = new Rows(ringShape, 120, [['aAt', 4], ['aYaw', 1], ['aPaint', 4]]);
  const FROM = 'uniform mat4 uFromLight;\n';
  things(sheets.geometry, PLATE_VERTEX, FROM + PLATE_FRAGMENT, 1);
  things(lines.geometry, LINE_VERTEX, FROM + LINE_FRAGMENT, 2);
  things(rings.geometry, RING_VERTEX, FROM + LINE_FRAGMENT, 2);
  if (!upright) things(bench(-across * 0.27, -3.1), BENCH_VERTEX, FROM + LINE_FRAGMENT);
  const square = new THREE.InstancedBufferGeometry();
  square.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  square.setIndex([0, 1, 2, 0, 2, 3]);
  const signs = new Rows(square, 64, [['aAt', 4], ['aKind', 3]]);
  const view = { value: new THREE.Vector2(1, 1) };
  const sign = new THREE.Mesh(square, new THREE.ShaderMaterial({ vertexShader: SIGN_VERTEX, fragmentShader: SIGN_FRAGMENT, uniforms: { uLetters: light.uLetters, uWords: light.uWords, uRows: light.uRows, uView: view }, transparent: true, depthTest: false, depthWrite: false }));
  sign.frustumCulled = false;
  sign.renderOrder = 5;
  scene.add(sign);

  // ---- the message, and the hanging of it
  const hanging = createHanging(plates, space, calm, lines, sheets, rings, signs);
  const opening = codeMessage(JANE_EYRE)!;
  let message: MessageCode = opening;
  let clock = 0;
  let free = calm;
  let touched = -1e3;
  let played = 0;
  let shown = 0;
  let told = 0;
  let nextLetter = 0;
  const from = (start: number, gaps: number[], slow: number, quick: number) => {
    let at = start;
    const join = gaps.map((g) => { const now = at; at += g; return now; });
    return { join, takes: gaps.map((_, i) => quick + (slow - quick) * 0.62 ** i) };
  };
  const gaps = (n: number, slow: number, quick: number, less: number) => Array.from({ length: n }, (_, i) => quick + slow * less ** i);
  const E_AT = new THREE.Vector3(upright ? 0 : 0.25, 2.55, 3);
  hanging.startWith('E', E_AT, TIMES.floor - 0.9);
  hanging.hang(opening, 0, { gather: [-1, 0], ...from(TIMES.join + 1.2, gaps(opening.joins.length, 2.6, 0.2, 0.58), 2.6, 1.25) });

  /** What to say when the new mobile hangs, and not before */
  let pending: { words: string } | null = null;
  /** The letter whose small branch the eye goes in to see */
  let close: { letter: string; from: number } | null = null;
  const read = (letter: string | null, step = 0.42) => {
    hanging.read(letter, clock, step);
    const tiny = letter && hanging.pieces.length > 1 && plates[LETTERS.indexOf(letter)].size.tall * hanging.plate(LETTERS.indexOf(letter)).scale * space.metre < (small ? 36 : 40);
    close = tiny ? { letter, from: clock + 0.8 } : null;
  };

  const panel = createPanel(container, small, (text, ready) => {
    const m = codeMessage(text);
    begin();
    touched = clock;
    if (!m) { say(EMPTY); return; }
    message = m;
    nextLetter = 0;
    panel.mark(ready);
    close = null;
    panel.hideSums();
    pending = { words: ready >= 0 ? READY[ready].words : describeMessage(m) };
    say(describeStart(m));
    const n = m.joins.length;
    hanging.hang(m, clock, { gather: [clock + 0.25, clock + 1.5], ...from(clock + 1.7, gaps(n, n < 8 ? 0.5 : 0.7, n < 8 ? 0.45 : 0.13, 0.7), 1.6, 1.15) });
    if (calm) arrive();
  });
  const arrive = () => { if (!pending) return; panel.tell(message); panel.showSums(); say(pending.words); pending = null; };
  const begin = () => { if (!free) { free = true; panel.showSums(); panel.showChoice(); panel.mark(0); } };
  panel.tell(opening);

  const cues: { at: number; go: () => void }[] = [
    { at: TIMES.path + 1.6, go: () => read('E', 0.5) },
    { at: TIMES.path + 4.4, go: () => read('Z', 0.26) },
    { at: TIMES.count - 1.7, go: () => read(null) },
    { at: TIMES.count, go: () => panel.showSums() },
    { at: TIMES.over, go: begin },
  ];
  if (calm) { panel.showSums(); panel.showChoice(); panel.mark(0); }

  // ---- the eye: by the letter E, over the floor, down by the two lightest, and back for the whole mobile
  const whole: Look = { eye: EYE.clone(), to: new THREE.Vector3(0, EYE.y, 0), rise: HORIZON };
  const near: Look = { eye: new THREE.Vector3(0, 2.35, 3 + (upright ? 3.9 : 4.0)), to: new THREE.Vector3(0, 2.35, 0), rise: upright ? -0.10 : -0.25 };
  const over: Look = { eye: new THREE.Vector3(0, upright ? 5.0 : 4.4, upright ? 5.2 : 7.4), to: new THREE.Vector3(0, upright ? 0.2 : 0.35, upright ? -0.7 : -0.3), rise: -0.16 };
  const pair: Look = { eye: new THREE.Vector3(), to: new THREE.Vector3(), rise: -0.1 };
  const [eye, to, one, other] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const branch: Look = { eye: new THREE.Vector3(), to: new THREE.Vector3(), rise: -0.22 };
  let nearness = 0;
  let settled = calm ? 1 : 0;
  const pose = (dt: number) => {
    // Follow the first two plates as they leave the floor
    one.copy(hanging.plate(LETTERS.indexOf(opening.joins[0].left!.symbol!)).at);
    other.copy(hanging.plate(LETTERS.indexOf(opening.joins[0].right!.symbol!)).at);
    one.add(other).multiplyScalar(0.5);
    pair.to.copy(one).add(other.set(0, 0.06, 0));
    pair.eye.copy(pair.to).add(other.set(-0.3, 0.75, upright ? 3.4 : 2.5));
    if (free) settled = Math.min(1, settled + dt / 2.5);
    const legs: [Look, number][] = [[over, smooth((clock - TIMES.floor + 0.8) / 3.2)], [pair, smooth((clock - TIMES.join + 0.6) / 2.6)], [whole, Math.max(smooth(settled), smooth((clock - TIMES.join - 4.6) / 5.0))]];
    eye.copy(near.eye);
    to.copy(near.to);
    let rise = near.rise;
    for (const [look, t] of calm ? [[whole, 1] as [Look, number]] : legs) { eye.lerp(look.eye, t); to.lerp(look.to, t); rise += (look.rise - rise) * t; }
    // In to the smallest plates, and out again
    const inside = close && clock > close.from ? 1 : 0;
    nearness = calm ? (close ? 1 : 0) : Math.max(0, Math.min(1, nearness + (inside ? dt : -dt) / 2.4));
    if (close) {
      const r = hanging.branch(close.letter, one);
      const away = Math.max(r / (HALF * 0.60), r / (HALF * 0.84 * camera.aspect));
      const e = nearness === 0 || calm ? 1 : Math.min(1, dt * 2.5);
      branch.eye.lerp(other.set(one.x, one.y, one.z + away), e);
      branch.to.copy(branch.eye).setZ(branch.eye.z - 13);
    }
    if (nearness > 0) { const t = smooth(nearness); eye.lerp(branch.eye, t); to.lerp(branch.to, t); rise += (branch.rise - rise) * t; }
    camera.position.copy(eye);
    if (!calm) camera.position.x += 0.12 * Math.sin(clock * 0.11);
    camera.lookAt(to);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // Slide the picture up or down, as a view camera does, so that the walls stay upright
    camera.projectionMatrix.elements[9] -= rise;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    backdrop.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  };

  const sized = () => {
    const scale = small ? 0.35 : 0.5;
    mirror.setSize(Math.max(2, Math.round(size.w * scale)), Math.max(2, Math.round(size.h * scale)));
    view.value.set(size.w, size.h);
    // In a window that has become narrower, step back until the whole mobile is in sight again
    whole.eye.z = EYE.z * Math.min(2.4, Math.max(1, (across * size.h) / (EYE.z * HALF * size.w)));
  };
  const clear = new THREE.Color(0, 0, 0);
  const before = renderer.autoClear;

  stage.run((dt, time) => {
    clock = time;
    if (!free) while (cues[0] && clock > cues[0].at) cues.shift()!.go();
    else if (!calm && clock - touched > PATIENCE && clock - played > TURN && clock > hanging.complete + 2) {
      // Left alone, it goes on reading codes, common letters and rare ones by turns
      played = clock;
      shown++;
      if (shown % 3 === 0) { read(null); say(INVITE); } else readNext();
    }
    if (pending && clock > hanging.complete) arrive();
    pose(dt);
    light.uPixel.value = (2 * HALF) / size.h;
    light.uRows.value = stage.rows;
    backdrop.uPixels.value.set((stage.rows / size.h) * size.w, stage.rows);
    hanging.place(dt, clock, light.uPixel.value, camera.position);

    renderer.setClearColor(clear, 0);
    renderer.autoClear = true;
    lamps.forEach((l, i) => { renderer.setRenderTarget(l.map); renderer.render(shades[i], l.eye); });
    renderer.setRenderTarget(mirror);
    renderer.render(below, camera);
    renderer.setRenderTarget(null);
    renderer.autoClear = before;
  }, sized);

  // ---- what a finger can do
  const flat = new THREE.Vector3();
  const place = (p: THREE.Vector3) => { flat.copy(p).project(camera); return [((flat.x + 1) / 2) * size.w, ((1 - flat.y) / 2) * size.h]; };
  const pixels = (p: THREE.Vector3) => size.h / (2 * HALF * camera.position.distanceTo(p));
  const plateAt = (x: number, y: number) => {
    let [found, best] = [null as (typeof hanging.pieces)[number] | null, 1];
    for (const p of hanging.pieces) {
      const s = p.hung.node.symbol;
      if (s === undefined) continue;
      const n = hanging.plate(LETTERS.indexOf(s));
      const [px, py] = place(n.at);
      const far = Math.hypot(px - x, py - y) / Math.max(small ? 22 : 17, 0.62 * n.scale * pixels(n.at));
      if (far < best) { best = far; found = p; }
    }
    return found;
  };
  const rodAt = (x: number, y: number) => {
    let [found, best] = [null as (typeof hanging.pieces)[number] | null, small ? 16 : 11];
    for (const p of hanging.pieces) for (const k of p.kids ?? []) {
      const [ax, ay] = place(p.at);
      const [bx, by] = place(k.end);
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      const far = Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y);
      if (far < best) { best = far; found = p; }
    }
    return found;
  };
  const tell = (letter: string) => { read(letter, message.codes[letter].length > 5 ? 0.26 : 0.4); say(describeLetter(message, letter)); };
  const readNext = () => {
    const order = [...message.counts].sort((a, b) => b.prob - a.prob);
    // Common, rare, common, rare
    const i = nextLetter++ % order.length;
    tell(order[i % 2 ? order.length - 1 - (i >> 1) : i >> 1].symbol);
  };
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && free && !pending) { touched = clock; read(null); say(INVITE); } };
  container.addEventListener('keydown', escape);
  let grip: { piece: ReturnType<typeof plateAt>; since: number } | null = null;

  return {
    drag(dx, _dy, at) {
      begin();
      const now = performance.now();
      if (!at) { hanging.turn(dx * 0.006); touched = clock; return; }
      if (!grip || now - grip.since > 260) {
        grip = { piece: calm ? null : plateAt(at.x, at.y), since: now };
        if (!pending) say(FACTS[told++ % FACTS.length]);
      }
      grip.since = now;
      if (grip.piece) hanging.push(grip.piece, Math.max(-60, Math.min(60, dx)) / 90);
      else hanging.turn(dx * 0.0055);
      touched = clock;
    },
    tap(x, y) {
      begin();
      touched = played = clock;
      if (clock < hanging.complete && !calm) return;
      // Enter on the keyboard always taps in the same place: it goes from letter to letter instead
      if (x === container.clientWidth * 0.62 && y === container.clientHeight * 0.6) { readNext(); return; }
      const hit = plateAt(x, y);
      if (hit) { tell(hit.hung.node.symbol!); return; }
      read(null);
      const rod = rodAt(x, y);
      if (rod) say(describeRod(rod.kids![0].hung.node.prob, rod.kids![1].hung.node.prob));
      else say(INVITE);
    },
    dispose() {
      container.removeEventListener('keydown', escape);
      panel.dispose();
      for (const s of [below, ...shades]) s.traverse((o) => { ((o as THREE.Mesh).material as THREE.Material | undefined)?.dispose(); });
      for (const t of [mirror, ...lamps.map((l) => l.map)]) t.dispose();
      letters.dispose();
      edges.dispose();
      torus.dispose();
      stage.dispose();
    },
  };
}
