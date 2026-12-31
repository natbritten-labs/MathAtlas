import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { blow, light, metricOf, outline, POINTS, press, settle, stoke, type Firing, type Shape } from '@/lib/poincare/workshop';
import { createBursts } from './burst';
import { createPanel } from './panel';
import { BACK_FRAGMENT, BACK_VERTEX, BALLS, BENCH_FRAGMENT, BENCH_VERTEX, BUBBLES, GLASS_FRAGMENT, GLASS_VERTEX } from './shaders';
import { createShow, MOST, type Drawn, type Show } from './show';
import { createCaught, createThread, RING } from './thread';
import { BENCH, createWorkplace } from './workplace';
import * as say from './words';

const { TIMES, CUTTING } = say;

const STRING: [number[], number[]] = [[0.51, 0.93, 0.53, 0.76, 0.37], [0.15, 0.13, 0.1, 0.05]];
const KINDS: { name: string; bulbs: number[]; necks: number[] }[] = [
  { name: 'String', bulbs: STRING[0], necks: STRING[1] },
  { name: 'Dumbbell', bulbs: [0.95, 0.62], necks: [0.14] },
  { name: 'Peanut', bulbs: [0.9, 0.7], necks: [0.35] },
];
/** Seconds to the last cut when the visitor sets a piece going, and before it starts */
const PACE = 6.5;
const WAIT = 1.1;
const SUN = new THREE.Vector3(-0.5, 0.62, -0.55).normalize();

/** A little flow first, so that a piece begins as one soft lump */
const soften = (bulbs: number[], necks: number[]) => settle(blow(bulbs, necks), 0.007);
const between = (a: number, b: number) => a + (b - a) * Math.random();
function anyPiece(): Shape {
  const n = 2 + Math.floor(4 * Math.random());
  const large = Math.floor(n * Math.random());
  const bulbs = Array.from({ length: n }, (_, i) => (i === large ? between(0.8, 1) : between(0.34, 0.78)));
  return soften(bulbs, bulbs.slice(1).map((_, i) => between(0.05, 0.16) * (Math.min(bulbs[i], bulbs[i + 1]) / 0.5)));
}

export function createRoom(container: HTMLElement, { calm, say: tell }: RoomOptions): Room | null {
  const tall = container.clientHeight > 1.1 * container.clientWidth;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.2, radius: 0.5, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.75, min: 0.8 }, samples: 4, glow: 0.2,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  /** The ring is smaller on a phone, to stand clear of the glass */
  const hoop = tall ? 0.72 : 1;
  const place = createWorkplace(renderer, small);

  // ---- what every shader knows
  const balls = Array.from({ length: BALLS }, () => new THREE.Vector4());
  const dyes = Array.from({ length: BALLS }, () => new THREE.Vector4());
  const kin = Array.from({ length: BALLS }, () => new THREE.Vector2());
  const ringAt = new THREE.Vector4();
  const ringAxis = new THREE.Vector3();
  const shared = {
    uRoom: { value: place.sharp }, uSoft: { value: place.soft }, uBench: { value: place.bench }, uCaustic: { value: place.caustic },
    uBall: { value: balls }, uDye: { value: dyes }, uKin: { value: kin }, uRing: { value: ringAt }, uRingAxis: { value: ringAxis }, uRingThick: { value: RING.thick * hoop },
    uSun: { value: SUN }, uFlicker: { value: 1 }, uLamp: { value: 1 }, uTime: { value: 0 }, uFlare: { value: new THREE.Vector4() },
  };
  const add = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  add(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ vertexShader: BACK_VERTEX, fragmentShader: BACK_FRAGMENT, uniforms: shared, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth }));
  const top = new THREE.PlaneGeometry(2 * BENCH.wide, 18).rotateX(-Math.PI / 2).translate(0, 0, 9 - 2.75);
  add(top, new THREE.ShaderMaterial({ vertexShader: BENCH_VERTEX, fragmentShader: BENCH_FRAGMENT, uniforms: shared }));

  // ---- the glass
  const rows = new Float32Array(4 * (POINTS + 1) * MOST);
  const outlines = new THREE.DataTexture(rows, POINTS + 1, MOST, THREE.RGBAFormat, THREE.FloatType);
  const own = () => ({
    uTurn: { value: new THREE.Matrix3() }, uCentre: { value: new THREE.Vector3() }, uSize: { value: 1 }, uGlow: { value: 1 }, uOwn: { value: 0 }, uShear: { value: 0 }, uTint: { value: new THREE.Color() },
    uBubble: { value: Array.from({ length: BUBBLES }, () => new THREE.Vector4()) },
  });
  const [along, round] = small ? [180, 80] : [220, 112];
  const skin = new THREE.PlaneGeometry(1, 2 * Math.PI, along, round).translate(0.5, Math.PI, 0);
  const glass = Array.from({ length: MOST }, (_, i) => {
    const uniforms = { ...shared, ...own(), uOutline: { value: outlines }, uRow: { value: i }, uLong: { value: 1 } };
    const mesh = add(skin, new THREE.ShaderMaterial({ vertexShader: GLASS_VERTEX, fragmentShader: GLASS_FRAGMENT, uniforms, side: THREE.BackSide }));
    mesh.matrixAutoUpdate = false;
    return { mesh, uniforms };
  });
  const ringUniforms = { ...shared, ...own(), uTube: { value: new THREE.Vector2(RING.wide, RING.thick) } };
  const ring = add(new THREE.TorusGeometry(RING.wide, RING.thick, 40, 120), new THREE.ShaderMaterial({ defines: { RING: 1 }, vertexShader: GLASS_VERTEX, fragmentShader: GLASS_FRAGMENT, uniforms: ringUniforms }));
  ring.matrixAutoUpdate = false;
  ringUniforms.uGlow.value = 0;
  ringUniforms.uOwn.value = -9;
  ringUniforms.uTint.value.setRGB(0.66, 0.9, 0.88, THREE.LinearSRGBColorSpace);
  const marks = Array.from({ length: 64 }, () => [between(-0.42, 0.42), between(0.1, 0.8), between(0, 2 * Math.PI), 0.007 + 0.022 * Math.random() ** 2]);

  const noose = createThread(SUN);
  const caughtThread = createThread(SUN);
  const caught = createCaught();
  const bursts = createBursts();
  scene.add(noose.mesh, caughtThread.mesh, ...bursts.meshes);

  // ---- what is happening
  let shape = soften(...STRING);
  let preview: Drawn | null = null;
  let firing: Firing | null = light(shape);
  let show: Show | null = null;
  let kind = 0;
  let beat = 0;
  let playing = false;
  let rewinding = false;
  /** Seconds until a piece that has been let go is set going, or null */
  let wait: number | null = calm ? 0 : null;
  let opening = !calm;
  let clock = 0;
  let quiet = 0;
  let told = 0;
  let announced = true;
  let drawn: Drawn[] = [];
  const axis = new THREE.Vector3();
  const start = new THREE.Vector3();
  const turned = { across: 0, up: 0 };
  let held: { x: number; side: number; perp: number; at: { x: number; y: number }; glass: boolean } | null = null;
  let touch = false;
  /** Where the keyboard's fingers are along the glass */
  let finger: number | null = null;
  let loop: { id: number; from: number; to: number; age: number; tilt: number; wait: number } | null = calm ? null : { id: 0, from: -0.835, to: -1, age: 0, tilt: 0.05, wait: TIMES.pull };
  const PULL = 2.7;

  const model = () => {
    const metric = metricOf(shape);
    const drawnShape = metric && outline(metric);
    if (!drawnShape || !firing) return;
    const data = Float32Array.from(drawnShape.data, (v, i) => (i % 3 === 0 ? v / drawnShape.size ** 2 : i % 3 === 1 ? v / drawnShape.size : v));
    preview = { track: firing.tracks[0], data, length: drawnShape.length / drawnShape.size, size: drawnShape.size, truly: drawnShape.size, at: start, roundness: 0, glow: 1, tint: new THREE.Color(1, 0.5, 0.1), rank: -1 };
  };
  model();

  const panel = createPanel(container, tall, KINDS.map((k) => k.name), {
    piece(which) { begin(soften(KINDS[which].bulbs, KINDS[which].necks), which); },
    fresh() { begin(anyPiece(), -1); },
    loops() { touched(); pull(); tell(say.LOOPS); },
    play() {
      touched();
      if (!show) return;
      if (!playing && beat >= show.length - 0.01) { beat = 0; announced = false; }
      playing = !playing;
    },
    time(share) { touched(); if (show) { beat = share * show.length; playing = rewinding = false; announced = true; } },
  });

  const touched = () => {
    quiet = 0;
    if (opening) { opening = announced = false; panel.show(); tell(say.INVITE); }
  };
  const begin = (next: Shape, which: number) => {
    touched();
    shape = next;
    kind = which;
    firing = light(shape);
    show = null;
    beat = 0;
    finger = null;
    loop = null;
    playing = rewinding = false;
    wait = calm ? 0 : WAIT;
    announced = false;
    model();
    tell(say.NEW);
  };
  /** After a hand has changed the glass */
  const reshaped = () => {
    firing = light(shape);
    show = null;
    beat = 0;
    playing = false;
    kind = -1;
    loop = null;
    announced = false;
    model();
    tell(say.SHAPING);
  };
  const largest = () => drawn.reduce((a, b) => (b.size > a.size ? b : a), drawn[0]);
  /** Lays a loop round a piece at height x (−1 to 1) and pulls it off the nearer end. The ring gets one too. */
  const pull = (piece = largest(), x = -0.12) => {
    if (piece) loop = { id: piece.track.piece.id, from: x, to: x < 0 ? -1 : 1, age: 0, tilt: 0.12, wait: 0.7 };
    caught.throwOn();
  };

  // ---- the eye
  const target = new THREE.Vector3();
  const seen = { centre: new THREE.Vector3(), wide: 1, high: 1 };
  const frame = () => {
    // Everything there is, as wide as it looks from the front
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    for (const d of drawn) {
      const long = Math.max(0, 0.5 * d.length - 1) * d.size;
      const r = Math.min(1, 0.5 * d.length) * d.size;
      for (const s of [-1, 1]) {
        p.copy(d.at).addScaledVector(axis, s * long);
        p.x *= 1 + 0.12 * p.z; // what is nearer looks larger
        box.expandByPoint(p.addScalar(r)).expandByPoint(p.subScalar(2 * r));
      }
    }
    if (tall) box.expandByPoint(p.set(-1.08, 0.1, 0)).expandByPoint(p.set(1.3, 1, 0));
    else box.expandByPoint(p.set(-2.1, 0, 0)).expandByPoint(p.set(2.1, 1.9, 0));
    // The ring stands at the right, a little forward
    const right = box.max.x;
    if (!tall) box.expandByPoint(p.set(right + 1.42, 0.1, 0)).expandByPoint(p.set(box.min.x - 0.2, 0.1, 0));
    box.getCenter(seen.centre);
    if (!tall) seen.centre.y = Math.max(0.86, seen.centre.y * 0.8);
    seen.centre.z = 0;
    box.getSize(p);
    seen.wide = p.x;
    seen.high = p.y;
    // How much of the screen the words and the buttons leave free
    const [free, middle] = tall ? [0.45, 0.485] : [0.6, 0.6];
    camera.fov = 28;
    const t = Math.tan((14 * Math.PI) / 180);
    const far = Math.max(seen.high / (2 * t * free), seen.wide / (2 * t * camera.aspect * 0.95)) + (tall ? 0.6 : 0);
    const up = (tall ? 0.1 : 0.135) + turned.up;
    target.copy(seen.centre);
    target.y += (middle - 0.5) * 2 * t * far;
    camera.position.set(Math.sin(turned.across) * Math.cos(up), Math.sin(up), Math.cos(turned.across) * Math.cos(up)).multiplyScalar(far).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (tall) ringPlace.set(0.93, 0.42, 0.45); else ringPlace.set(right + 0.38, 0.64, 0.95);
  };
  const ringPlace = new THREE.Vector3();

  const ray = new THREE.Raycaster();
  const aim = (x: number, y: number) => ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
  /** The piece under a place on the screen, and where along it, −1 to 1 */
  const under = (x: number, y: number): { piece: Drawn; x: number } | null => {
    aim(x, y);
    let best: { piece: Drawn; x: number; far: number } | null = null;
    const p = new THREE.Vector3();
    for (const d of drawn) {
      const reach = 0.5 * d.length * d.size + 0.1;
      const middle = p.subVectors(d.at, ray.ray.origin).dot(ray.ray.direction);
      for (let k = 0; k <= 90; k++) {
        const far = middle + reach * (k / 45 - 1);
        ray.ray.at(far, p).sub(d.at);
        const z = p.dot(axis) / d.size;
        const share = z / d.length + 0.5;
        if (share < 0 || share > 1) continue;
        const q = d.data[3 * Math.round(share * POINTS)];
        // Fingers are wide, so a little beside the glass counts too
        if (Math.sqrt(Math.max(0, p.lengthSq() / d.size ** 2 - z * z)) < Math.sqrt(q) + 0.05) {
          if (!best || far < best.far) best = { piece: d, x: 2 * share - 1, far };
          break;
        }
      }
    }
    return best;
  };
  const onRing = (x: number, y: number) => {
    aim(x, y);
    return ray.ray.distanceToPoint(ringPlace) < (RING.wide + RING.thick) * hoop;
  };
  /** The axis of the whole piece on the screen: along it from −1 to 1, and beside it in pixels */
  const onAxis = (at: { x: number; y: number }) => {
    const half = 0.5 * (preview?.length ?? 1) * (preview?.size ?? 1);
    const [a, b] = [-half, half].map((s) => {
      const v = start.clone().addScaledVector(axis, s).project(camera);
      return new THREE.Vector2(((v.x + 1) * size.w) / 2, ((1 - v.y) * size.h) / 2);
    });
    const d = b.clone().sub(a);
    const long = d.length();
    d.divideScalar(long);
    const [px, py] = [at.x - a.x, at.y - a.y];
    return { x: (2 * (px * d.x + py * d.y)) / long - 1, perp: px * d.y - py * d.x, unit: long / (2 * half) };
  };

  const down = (e: PointerEvent) => {
    const box = container.getBoundingClientRect();
    const at = { x: e.clientX - box.left, y: e.clientY - box.top };
    touch = e.pointerType === 'touch';
    held = { x: 0, side: 1, perp: 0, at, glass: under(at.x, at.y) !== null };
  };
  const up = () => {
    if (held?.glass && wait === null && beat === 0 && !show && !opening) { wait = calm ? 0 : WAIT; finger = null; }
    held = null;
  };
  container.addEventListener('pointerdown', down);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  /** Back to the whole piece first. True once it is there. */
  const whole = () => {
    wait = null;
    playing = false;
    if (beat > 0 && calm) beat = 0;
    if (beat > 0) { rewinding = true; loop = null; return false; }
    return true;
  };

  // ---- drawing
  const turn = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const spun = new THREE.Quaternion();
  const FORWARD = new THREE.Vector3(0, 0, 1);
  const put = (now: number) => {
    let used = 0;
    glass.forEach(({ mesh, uniforms }, i) => {
      const d = drawn[i];
      mesh.visible = d !== undefined;
      if (!d) return;
      const { id } = d.track.piece;
      for (let k = 0; k <= POINTS; k++) for (let c = 0; c < 3; c++) rows[4 * (i * (POINTS + 1) + k) + c] = d.data[3 * k + c];
      quaternion.setFromUnitVectors(FORWARD, axis).multiply(spun.setFromAxisAngle(FORWARD, 0.17 * now));
      const at = d.at.clone();
      if (d.rank >= 0 && !calm) at.y += 0.018 * (1 - d.glow * 0.5) * Math.sin(0.7 * now + 2.1 * id);
      mesh.matrix.compose(at, quaternion, new THREE.Vector3().setScalar(d.size));
      uniforms.uTurn.value.setFromMatrix4(turn.makeRotationFromQuaternion(quaternion));
      uniforms.uCentre.value.copy(at);
      uniforms.uSize.value = d.size;
      uniforms.uGlow.value = d.glow;
      uniforms.uOwn.value = id;
      uniforms.uShear.value = 0.9 * Math.sin(0.13 * now + id) + 0.10 * beat;
      uniforms.uLong.value = d.length;
      uniforms.uTint.value.copy(d.tint);
      uniforms.uBubble.value.forEach((b, k) => {
        const [z, r, a, s] = marks[(7 * id + k) % marks.length];
        const wide = Math.sqrt(d.data[3 * Math.round((z + 0.5) * POINTS)]);
        b.set(r * wide * Math.cos(a), r * wide * Math.sin(a), z * d.length, Math.min(s, 0.3 * wide));
      });
      // Every bulb is a ball to the light
      for (let k = 1; k < POINTS && used < BALLS; k++) {
        const q = d.data[3 * k];
        if (q < d.data[3 * k - 3] || q <= d.data[3 * k + 3]) continue;
        balls[used].set(0, 0, 0, 0).copy(new THREE.Vector4(...at.clone().addScaledVector(axis, (k / POINTS - 0.5) * d.length * d.size).toArray(), Math.sqrt(q) * d.size));
        dyes[used].set(d.tint.r, d.tint.g, d.tint.b, d.glow);
        kin[used].set(id, d.data[3 * k + 2]);
        used++;
      }
    });
    for (let i = used; i < BALLS; i++) balls[i].w = 0;
    outlines.needsUpdate = true;

    ringAxis.set(Math.sin(-0.5 + 0.22 * Math.sin(0.23 * now)), 0.30, Math.cos(-0.5 + 0.22 * Math.sin(0.23 * now))).normalize();
    quaternion.setFromUnitVectors(FORWARD, ringAxis);
    const float = ringPlace.clone();
    if (!calm) float.y += 0.02 * Math.sin(0.55 * now);
    ring.matrix.compose(float, quaternion, new THREE.Vector3().setScalar(hoop));
    ringUniforms.uSize.value = hoop;
    ringUniforms.uTurn.value.setFromMatrix4(turn.makeRotationFromQuaternion(quaternion));
    ringUniforms.uCentre.value.copy(float);
    ringAt.set(float.x, float.y, float.z, RING.wide * hoop);
    caughtThread.mesh.matrix.copy(ring.matrix);
  };

  const lay = (dt: number) => {
    const marked = finger !== null && preview && beat === 0;
    const id = marked ? 0 : loop?.id;
    const i = drawn.findIndex((d) => d.track.piece.id === id);
    const d = drawn[i];
    if (!d || (!loop && !marked)) { noose.lay(0, 0, () => {}); if (loop && loop.age > 0.2) loop = null; return; }
    let x = finger ?? 0;
    let tilt = 0;
    if (!marked && loop) {
      loop.age += dt;
      const s = Math.min(1, Math.max(0, loop.age - loop.wait) / PULL);
      const go = s * s * (3 - 2 * s) * 0.6 + 0.4 * s;
      // Near a pole the way round falls with the square root, so this closes evenly
      x = loop.to + (loop.from - loop.to) * (1 - go) ** 1.7;
      tilt = loop.tilt * (1 - go);
      if (s >= 1) { loop = null; noose.lay(0, 0, () => {}); return; }
    }
    const thick = (0.0125 * Math.min(1, 8 * (1 - Math.abs(x)) + 0.35)) / d.size;
    noose.mesh.matrix.copy(glass[i].mesh.matrix);
    noose.lay(1, thick, (share, at, out) => {
      const a = 2 * Math.PI * share;
      const h = Math.min(0.9999, Math.max(-0.9999, x + (tilt * Math.cos(a - 0.4) + 0.25 * tilt * Math.sin(3 * a)) * Math.min(1, 6 * (1 - Math.abs(x)))));
      const u = (h / 2 + 0.5) * POINTS;
      const k = Math.min(POINTS - 1, Math.floor(u));
      const f = u - k;
      const r = Math.sqrt(Math.max(0, d.data[3 * k] + f * (d.data[3 * k + 3] - d.data[3 * k])));
      const lean = d.data[3 * k + 1] + f * (d.data[3 * k + 4] - d.data[3 * k + 1]);
      at.set(r * Math.cos(a), r * Math.sin(a), (h * d.length) / 2);
      out.set(2 * at.x, 2 * at.y, -lean).normalize();
    });
  };

  const report = () => {
    const pieces = drawn.length;
    const cuts = pieces - 1;
    let neck = Infinity;
    let least = 1;
    for (const d of drawn) {
      least = Math.min(least, d.roundness);
      // A place that is thinner than something on both sides
      let before = 0;
      let low = Infinity;
      for (let k = 1; k < POINTS; k++) {
        const r = Math.sqrt(d.data[3 * k]) * d.truly;
        if (r > before) { if (low < 0.93 * before && low < 0.93 * r) { neck = Math.min(neck, low); before = r; low = Infinity; } if (low === Infinity) before = r; }
        if (r < 0.93 * before) { low = Math.min(low, r); if (r > low / 0.93) { neck = Math.min(neck, low); before = r; low = Infinity; } }
      }
    }
    panel.tell(say.pieces(pieces, cuts), Number.isFinite(neck) ? say.neckIs(neck) : say.roundIs(least));
    panel.clock(show ? beat / show.length : 0, playing);
    panel.mark(kind);
  };

  stage.run((dt, time) => {
    const now = calm ? 7 : time;
    clock += dt;
    quiet += dt;
    // The flow is worked out a little in every picture
    if (firing && !show && (opening || wait !== null) && stoke(firing, calm ? 40 : opening ? 5 : 8)) show = createShow(firing, tall, opening ? CUTTING : PACE);
    if (wait !== null) {
      wait = Math.max(0, wait - dt);
      if (show && wait === 0) {
        wait = null;
        if (calm) { beat = show.length; if (!announced) tell(say.ended(show.leaves.length)); announced = true; } else playing = true;
      }
    }
    if (opening && show && clock > TIMES.flow && beat === 0) playing = true;
    if (opening && clock > TIMES.over - 0.4) { opening = false; panel.show(); }
    if (rewinding && show) {
      beat = Math.max(0, beat - dt * Math.max(12, show.length / 0.8));
      if (beat === 0) { rewinding = false; if (!held) wait = finger === null ? WAIT : 2.2; }
    } else if (playing && show) {
      beat = Math.min(show.length, beat + dt);
      if (beat >= show.length) {
        playing = false;
        if (!announced) tell(say.ended(show.leaves.length));
        announced = true;
        quiet = 0;
      }
    }
    // Left alone, it talks, pulls a loop now and then, and in the end takes a new piece
    if (!calm && !opening && !playing && !held && wait === null && beat > 0 && quiet > 17) {
      quiet = 0;
      if (told % 4 === 3) { begin(anyPiece(), -1); announced = true; } else { pull(); }
      tell(say.ABOUT[told++ % say.ABOUT.length]);
    }

    const sway = calm ? 0 : Math.sin(0.19 * now);
    if (tall) { start.set(-0.42, 0.5 * (preview?.length ?? 1) * (preview?.size ?? 1) + 0.05, 0); axis.set(0.10 + 0.03 * sway, -1, -0.24 + 0.08 * sway).normalize(); }
    else { start.set(-0.12, 1.42, 0); const a = 0.5 + 0.13 * sway; axis.set(Math.cos(a), -0.13, -Math.sin(a)).normalize(); }
    if (show && beat > 0) drawn = show.at(beat, start, axis);
    else drawn = preview ? [preview] : [];
    // Hung upright, the glass can grow longer than the space under it
    let lift = 0;
    if (tall) for (const d of drawn) for (let k = 0; k <= POINTS; k += 4) {
      const low = d.at.y + ((k / POINTS - 0.5) * d.length * axis.y - Math.sqrt(d.data[3 * k] * (1 - axis.y ** 2))) * d.size;
      lift = Math.max(lift, 0.04 - low);
    }
    if (lift > 0) drawn = drawn.map((d) => ({ ...d, at: d.at.clone().setY(d.at.y + lift) }));
    frame();
    shared.uFlicker.value = calm ? 1 : 1 + 0.05 * Math.sin(7.1 * now) * Math.sin(2.3 * now) + 0.03 * Math.sin(17 * now);
    shared.uTime.value = now;
    shared.uLamp.value = 1 + 0.3 * (show ? show.done(beat) : 0);
    const flare = bursts.show(show && beat > 0 ? show.partings(beat, start, axis, lift) : []);
    shared.uFlare.value.copy(flare);
    put(now);
    lay(dt);
    if (opening && clock > TIMES.ring - 0.4 && !caught.on) caught.throwOn();
    if (!opening && !caught.on) { caught.throwOn(); if (calm) for (let k = 0; k < 400; k++) caught.pull(); }
    if (caught.on) {
      if (!opening || clock > TIMES.catch) caught.pull();
      caughtThread.lay(opening ? smooth((clock - TIMES.ring + 0.4) / 0.6) : 1, 0.0115, caught.point);
    }
    report();
  });
  if (calm) panel.show();

  return {
    drag(dx, dy, at) {
      if (!at) {
        // The keyboard: along the glass, and in or out
        touched();
        if (!whole()) { if (finger === null) finger = 0; return; }
        if (finger === null) finger = 0;
        if (dx) finger = Math.min(0.9, Math.max(-0.9, finger - dx / 400));
        else if (press(shape, finger, dy / 160)) reshaped();
        wait = calm ? 0 : 2.2;
        return;
      }
      if (!held?.glass) {
        turned.across = Math.min(0.7, Math.max(-0.7, turned.across - dx * 0.0035));
        turned.up = Math.min(0.42, Math.max(-0.08, turned.up + dy * 0.0028));
        quiet = 0;
        return;
      }
      touched();
      if (!whole()) { held.side = 0; return; }
      const here = onAxis(at);
      if (held.side === 0 || held.perp === 0) { held.side = here.perp < 0 ? -1 : 1; held.perp = here.perp; held.x = here.x; }
      // On a wide touch screen a finger only moves sideways: left presses in, right swells
      const sideways = touch && !tall;
      const pushed = sideways ? dx / 260 : (held.side * (here.perp - held.perp)) / here.unit;
      held.perp = here.perp;
      if (!sideways) held.x += 0.12 * (here.x - held.x);
      if (press(shape, held.x, 1.7 * pushed)) reshaped();
    },
    tap(x, y) {
      const hit = under(x, y);
      if (hit) {
        const { piece } = hit;
        touched();
        if (show && piece.rank >= 0 && piece.roundness > 0.97) {
          const whole3 = show.leaves.reduce((sum, k) => sum + show!.sizes[k.piece.id] ** 3, 0);
          tell(say.tellBall(piece.size ** 3 / whole3, piece.track.piece.ended ?? 0, piece.rank));
        } else tell(say.tellHot);
        pull(piece, Math.abs(hit.x) < 0.1 ? -0.1 : hit.x);
      } else if (onRing(x, y)) {
        touched();
        caught.throwOn();
        tell(say.RING);
      } else {
        touched();
        if (!show) return;
        if (playing) { playing = false; tell(say.PAUSED); } else if (beat < show.length) { playing = true; wait = null; } else pull();
      }
    },
    hover(at) { container.style.cursor = at && (under(at.x, at.y) || onRing(at.x, at.y)) ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      panel.dispose();
      bursts.dispose();
      outlines.dispose();
      place.dispose();
      stage.dispose();
    },
  };
}
