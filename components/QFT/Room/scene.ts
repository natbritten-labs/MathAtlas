import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { alignment, findVortices, rubbing, waveRate, type Vortex } from '@/lib/qft/needles';
import { HALF, needleShape, PITCH, RISE, WIDE } from './needle';
import { createPanel } from './panel';
import {
  NEEDLE_FRAGMENT, NEEDLE_VERTEX, PAGE_VERTEX, PARTS_FRAGMENT, STEP_FRAGMENT, TABLE_FRAGMENT, TABLE_VERTEX,
} from './shaders';
import { ABOUT_WAVES, INVITE, TIMES } from './words';

/** One step of the rule, in its own units of time */
const DT = 0.2;
/** How fast a tap swings the needles, for waves fifteen needles long, and how fast the opening does, for longer ones */
const SWING = waveRate((2 * Math.PI) / 15, 0);
const SLOW = waveRate((2 * Math.PI) / 22, 0);
const COLD = 0.03;
const HOT = 1.6;
/** Colder than this, a vortex sticks between the needles of the grid. At this temperature it still wanders, and finds its opposite. */
const COOL = 0.25;
/** Which way the eye looks across the grid, so that its rows never lie along the screen */
const LOOK = 1.17;
/** Left alone for this long, the table is warmed and cooled again */
const PATIENCE = 30;
/** And in the meantime a small wave starts somewhere, this often */
const BREATH = 8;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.045, radius: 0.25, threshold: 1 }, sharpness: { max: small ? 2 : 1.5, min: 0.8 }, samples: 4, glow: 0.2,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.up.set(0, 0, 1);
  camera.near = 0.1;
  camera.far = 3000;

  // ---- the needles, on a grid with its edges joined
  const side = small ? 224 : 320;
  const sheet = (type: THREE.TextureDataType, soft: boolean) => {
    const t = new THREE.WebGLRenderTarget(side, side, {
      type, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: soft,
      minFilter: soft ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: soft ? THREE.LinearFilter : THREE.NearestFilter,
    });
    t.texture.anisotropy = soft ? 8 : 1;
    return t;
  };
  let [now, next] = [sheet(THREE.FloatType, false), sheet(THREE.FloatType, false)];
  const parts = [1, 2, 3].map(() => sheet(THREE.HalfFloatType, true));
  const step = new THREE.ShaderMaterial({
    vertexShader: PAGE_VERTEX, fragmentShader: STEP_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: {
      uState: { value: now.texture }, uSize: { value: side }, uSeed: { value: 0 }, uDt: { value: DT }, uKeep: { value: 1 }, uNoise: { value: 0 },
      uMagnet: { value: new THREE.Vector4() }, uPoke: { value: new THREE.Vector4(0, 0, 0, 1) },
    },
  });
  const split = new THREE.ShaderMaterial({
    vertexShader: PAGE_VERTEX, fragmentShader: PARTS_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uState: { value: now.texture }, uFirst: { value: 1 } },
  });
  const page = screenFiller(step);
  const desk = new THREE.Scene();
  desk.add(page);
  const paint = (material: THREE.Material, onto: THREE.WebGLRenderTarget) => {
    page.material = material;
    renderer.setRenderTarget(onto);
    renderer.render(desk, camera);
    renderer.setRenderTarget(null);
  };

  // ---- what you see
  const [right, ahead] = [new THREE.Vector2(Math.sin(LOOK), -Math.cos(LOOK)), new THREE.Vector2(Math.cos(LOOK), Math.sin(LOOK))];
  /** A direction, given by how far round from the right of the screen it is, and how high */
  const towards = (round: number, high: number) => new THREE.Vector3(
    (right.x * Math.cos(round) + ahead.x * Math.sin(round)) * Math.cos(high),
    (right.y * Math.cos(round) + ahead.y * Math.sin(round)) * Math.cos(high), Math.sin(high));
  const uniforms = {
    uState: { value: now.texture }, uParts0: { value: parts[0].texture }, uParts1: { value: parts[1].texture }, uParts2: { value: parts[2].texture }, uSize: { value: side },
    uWindow: { value: towards(2.2, 0.5) }, uLamp: { value: towards(0.32, 0.4) },
    uSteel: { value: new THREE.Color(0.17, 0.27, 0.72) }, uBright: { value: new THREE.Color(1.0, 0.97, 0.93) }, uPixel: { value: 1 }, uShift: { value: new THREE.Vector2() },
    uRight: { value: right }, uAhead: { value: ahead }, uAim: { value: new THREE.Vector2() }, uFar: { value: 1 }, uLit: { value: 1e4 },
    uMelt: { value: new THREE.Vector2(55, 110) }, uClose: { value: 0 }, uDawn: { value: 1 }, uGain: { value: 1 }, uMark: { value: new THREE.Vector4(0, 0, 1, 0) },
    uHalf: { value: HALF }, uWide: { value: WIDE }, uRise: { value: RISE }, uPitch: { value: PITCH }, uCover: { value: 0.075 },
  };
  const table = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShaderMaterial({ vertexShader: TABLE_VERTEX, fragmentShader: TABLE_FRAGMENT, uniforms }));
  const shape = needleShape();
  /** The needles, or their faint reflection in the lacquer, which lies as far below it as they stand above */
  const crowd = (mirror: number) => {
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      vertexShader: NEEDLE_VERTEX, fragmentShader: NEEDLE_FRAGMENT, uniforms: { ...uniforms, uMirror: { value: mirror } }, transparent: true, side: THREE.DoubleSide,
      ...(mirror < 0 ? { depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending } : {}),
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = mirror < 0 ? 1 : 2;
    return mesh;
  };
  table.frustumCulled = false;
  scene.add(table, crowd(-1), crowd(1));

  /** The eye: `out` runs from 0, close to one needle, to 1, over the whole table. `visit` takes it down to a vortex. */
  const view = small ? { near: 2.7, far: 46, low: 0.6, high: 0.66, visit: 21, down: 0.62 } : { near: 1.62, far: 46, low: 0.5, high: 0.43, visit: 17, down: 0.4 };
  const aim = new THREE.Vector3();
  /** How far the whole picture has moved over the table. The grid has no end, so the same needles serve everywhere. */
  const over = new THREE.Vector2();
  const pose = (out: number, sway: number, visit: number) => {
    const wide = view.near * (view.far / view.near) ** out;
    const far = wide * (view.visit / wide) ** visit;
    const lift = view.low + (view.high - view.low) * out + (view.down - view.high) * visit;
    const round = LOOK + sway;
    // The needle it began with ends up low in the picture
    const on = 0.12 * far * smooth(out) * (1 - visit);
    aim.set(over.x + ahead.x * on, over.y + ahead.y * on, 0.12 * (1 - out));
    uniforms.uShift.value.set(Math.round(over.x), Math.round(over.y));
    camera.position.set(aim.x - Math.cos(round) * Math.cos(lift) * far, aim.y - Math.sin(round) * Math.cos(lift) * far, aim.z + Math.sin(lift) * far);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    uniforms.uAim.value.set(aim.x, aim.y);
    uniforms.uFar.value = far;
  };
  const place = () => {
    const seen: number[] = [];
    const held = over.clone();
    over.set(0, 0);
    const frustum = new THREE.Frustum();
    const views = (calm ? [[1, 0]] : [[0, 0], [0.2, 0], [0.4, 0], [0.6, 0], [0.8, 0], [1, 0], [1, 0.5], [1, 1]]).flatMap(([out, visit]) => [-0.06, 0.06].map((sway) => {
      pose(out, sway, visit);
      return { frustum: frustum.clone().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), eye: camera.position.clone() };
    }));
    const ball = new THREE.Sphere(new THREE.Vector3(), 1.2);
    const reach = uniforms.uMelt.value.y;
    for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
      ball.center.set(x, y, 0.1);
      if (views.some((v) => v.eye.distanceTo(ball.center) < reach && v.frustum.intersectsSphere(ball))) seen.push(x, y);
    }
    shape.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(seen), 2));
    shape.instanceCount = seen.length / 2;
    over.copy(held);
  };

  // ---- time
  const weather = { friction: 0.5, temperature: 0.25, pace: 3 };
  const seed = Math.floor(Math.random() * 2 ** 31);
  let steps = 0;
  let owed = 0;
  const poke = { left: 0, time: 0, strength: 0, rate: SWING };
  /** Swing the needles round a place to and fro. This sends out rings. */
  const swing = (x: number, y: number, strength: number, rate = SWING, times = 2) => {
    step.uniforms.uPoke.value.set(x, y, 0, 3);
    Object.assign(poke, { left: (2 * Math.PI * times) / rate, time: 0, strength, rate });
  };
  const advance = () => {
    const u = step.uniforms;
    const { keep, noise } = rubbing(weather.friction, weather.temperature, DT);
    u.uKeep.value = keep;
    u.uNoise.value = noise;
    u.uSeed.value = (seed + steps++) >>> 0;
    poke.left -= DT;
    poke.time += DT;
    u.uPoke.value.z = poke.left > 0 ? poke.strength * Math.sin(poke.rate * poke.time) : 0;
    u.uState.value = now.texture;
    paint(step, next);
    [now, next] = [next, now];
  };
  const develop = () => {
    split.uniforms.uState.value = uniforms.uState.value = now.texture;
    parts.forEach((p, i) => { split.uniforms.uFirst.value = 2 * i + 1; paint(split, p); });
  };

  // ---- counting: now and then the whole table is read back
  const values = new Float32Array(side * side * 4);
  const angle = new Float32Array(side * side);
  let vortices: Vortex[] = [];
  let reading = false;
  let gone = false;
  const survey = () => {
    for (let i = 0; i < angle.length; i++) angle[i] = values[4 * i];
    vortices = findVortices({ width: side, height: side, angle });
  };
  const count = () => {
    if (reading) return;
    reading = true;
    renderer.readRenderTargetPixelsAsync(now, 0, 0, side, side, values).then(() => {
      reading = false;
      if (gone) return;
      survey();
      panel.tell(vortices.length / 2, alignment({ width: side, height: side, angle }));
      follow();
    }, () => { reading = false; });
  };
  const near = (d: number) => d - side * Math.round(d / side);
  /** The vortex you tapped, on the table and not on the grid */
  let marked: { x: number; y: number; winding: number } | null = null;
  /** The vortex the eye goes down to in the opening */
  let visiting: { x: number; y: number; winding: number } | null = null;
  let tapped = 0;
  let tellEnd = 0; // when to say that it has gone, leaving time to read the words before
  const nearest = (x: number, y: number, within: number, winding?: number) => {
    let best: { x: number; y: number; winding: number } | null = null;
    for (const v of vortices) {
      if (winding && v.winding !== winding) continue;
      const [dx, dy] = [near(v.x - x), near(v.y - y)];
      if (Math.hypot(dx, dy) < within) { within = Math.hypot(dx, dy); best = { x: x + dx, y: y + dy, winding: v.winding }; }
    }
    return best;
  };
  /** How far a place is from the nearest vortex, leaving out one that is there */
  const room = (x: number, y: number, but?: Vortex) => vortices.reduce((d, v) => (v === but ? d : Math.min(d, Math.hypot(near(v.x - x), near(v.y - y)))), side);
  /** The vortex to visit: one well away from the others, and not far from the middle of the picture */
  const choose = (within: number) => {
    let [best, most]: [Vortex | null, number] = [null, 0];
    for (const v of vortices) {
      const good = Math.min(40, room(v.x, v.y, v)) - 0.5 * Math.hypot(near(v.x - aim.x), near(v.y - aim.y)) * (40 / within);
      if (v.winding > 0 && (!best || good > most)) [best, most] = [v, good];
    }
    return best && { x: aim.x + near(best.x - aim.x), y: aim.y + near(best.y - aim.y), winding: best.winding };
  };
  /** Send slow rings out from a place in the picture that is calm */
  const ripple = () => {
    let [x, y, most] = [aim.x, aim.y, -1];
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 3; j++) {
      const [across, along] = [i * 0.09 * Math.min(1.6, camera.aspect) * uniforms.uFar.value, j * 0.07 * uniforms.uFar.value];
      const [u, v] = [aim.x + right.x * across + ahead.x * along, aim.y + right.y * across + ahead.y * along];
      const free = Math.min(30, room(u, v)) - 0.12 * Math.hypot(across, along);
      if (free > most) [x, y, most] = [u, v, free];
    }
    swing(x, y, 0.42, SLOW, 3);
  };
  const follow = () => {
    if (visiting) visiting = nearest(visiting.x, visiting.y, 9, visiting.winding);
    if (!marked) return;
    if (weather.temperature > 0.6) { marked = null; return; }
    const found = nearest(marked.x, marked.y, 9, marked.winding);
    if (!found) tellEnd = Math.max(clock, tapped + 5);
    marked = found;
  };

  let clock = 0;
  let touched = TIMES.over;
  let mine = false; // the visitor has set the temperature
  let turned = -100; // when they last did. For a while friction is higher, so that the needles soon take up the new temperature.
  let warming = 0;  // when the table began to be warmed again
  const panel = createPanel(container, small, (t) => {
    const was = weather.temperature;
    weather.temperature = t;
    mine = true;
    turned = clock;
    warming = 0;
    touched = clock;
    if (t > 0.95 && was <= 0.95) say('Hot enough for vortices to come loose by themselves. On a very large table this begins at a temperature of about 0.89.');
    if (t < 0.6 && was >= 0.6) say('Cooler again. Vortices stay in tight pairs or vanish, and patches of agreement grow.');
  });

  const settle = (dt: number) => {
    if (calm) return;
    const towardsWeather = (friction: number, temperature: number, pace: number, rate: number) => {
      const e = 1 - Math.exp(-dt * rate);
      weather.friction += (friction - weather.friction) * e;
      if (!mine) weather.temperature += (temperature - weather.temperature) * e;
      weather.pace += (pace - weather.pace) * e;
    };
    if (warming) {
      const t = clock - warming;
      if (t < 5) towardsWeather(0.5, HOT, 12, 1.5);
      else if (t < 14) towardsWeather(0.4, t < 12 ? COOL : COLD, 45, 1.2);
      else { warming = 0; touched = clock; say(INVITE); }
    } else if (clock < TIMES.apart) return;
    else if (clock < TIMES.cool) towardsWeather(0.5, HOT, 9, 1);
    else if (clock < TIMES.meet - 1.5) towardsWeather(0.6, clock < TIMES.meet - 3.5 ? COOL : COLD, 26, 1.2);
    else if (clock < TIMES.wave - 2) towardsWeather(0.7, COLD, 5, 2);
    else if (clock < TIMES.wave + 1) towardsWeather(0.3, clock < TIMES.wave ? COOL : COLD / 3, 90, 3);
    else towardsWeather(clock - turned < 6 ? 0.3 : 0.012, COLD / 3, 24, 4);
  };

  const smoothly = new THREE.Vector2();
  let chosen = false;
  let waved = false;
  let shown = false;
  let read = 0;
  let breath = TIMES.over;
  stage.run((dt, time) => {
    clock = time;
    const out = calm ? 1 : smooth((clock - TIMES.apart + 1) / 8.5);
    if (!calm && !chosen && clock > TIMES.meet - 2) { chosen = true; visiting = choose(45); if (visiting) smoothly.copy(visiting as THREE.Vector2Like); }
    const visit = calm || !chosen ? 0 : smooth((clock - TIMES.meet + 2) / 3.5) * (1 - smooth((clock - TIMES.wave + 3) / 4));
    if (visiting) smoothly.lerp(visiting as THREE.Vector2Like, Math.min(1, dt * 1.5));
    if (chosen && clock < TIMES.wave) over.copy(smoothly).multiplyScalar(smooth((clock - TIMES.meet + 2) / 3.5));
    pose(out, calm ? 0 : 0.05 * Math.sin(clock * 0.11), visit);
    uniforms.uClose.value = 1 - smooth((out - 0.05) / 0.4);
    // The wide view is lit more strongly than the needles close by
    uniforms.uGain.value = 1 + 0.45 * smooth((out - 0.5) / 0.5);
    // The first needle has the light to itself, and then the light spreads
    uniforms.uLit.value = calm ? 1e4 : 0.9 + 500 * smooth((clock - TIMES.apart + 0.5) / 8) ** 3;
    uniforms.uDawn.value = calm ? 1 : smooth(clock / 2);
    settle(dt);
    if (!shown && (calm || clock > TIMES.over)) { shown = true; panel.show(); }
    if (!waved && !calm && clock > TIMES.wave + 1.8) { waved = true; ripple(); }
    if (!calm && !mine && !warming && clock > TIMES.over && clock - touched > PATIENCE) {
      warming = clock;
      marked = null;
      say('The table is warmed and cooled again. Nothing decides beforehand which direction it will settle on.');
    }
    if (!calm && !warming && clock - Math.max(breath, touched) > BREATH) {
      breath = clock;
      const [across, along] = [(Math.random() - 0.5) * 0.8 * camera.aspect, Math.random() * 0.8 - 0.3].map((d) => d * uniforms.uFar.value);
      swing(aim.x + right.x * across + ahead.x * along, aim.y + right.y * across + ahead.y * along, 0.3);
    }
    if (!calm || clock - touched < 4) {
      owed = Math.min(owed + dt * weather.pace, 9 * DT);
      while (owed >= DT) { advance(); owed -= DT; }
    }
    develop();
    if (clock - read > 0.3) { read = clock; count(); }
    if (tellEnd && clock > tellEnd) { tellEnd = 0; say('It met a vortex of the other kind, and both are gone.'); }
    const m = uniforms.uMark.value;
    if (marked) { m.x += (marked.x - m.x) * Math.min(1, dt * 8); m.y += (marked.y - m.y) * Math.min(1, dt * 8); }
    m.w += ((marked ? 1 : 0) - m.w) * (calm ? 1 : Math.min(1, dt * 5));
    m.z = 3;
    uniforms.uPixel.value = stage.rows / (2 * Math.tan((camera.fov * Math.PI) / 360));
    panel.follow(weather.temperature);
  }, () => {
    camera.fov = small ? 44 : 38;
    camera.updateProjectionMatrix();
    place();
  });

  // The table starts out with every needle pointing the same way
  const lay = new THREE.ShaderMaterial({
    vertexShader: PAGE_VERTEX, fragmentShader: 'uniform float uAngle; void main() { gl_FragColor = vec4(uAngle, 0.0, 0.0, 1.0); }',
    uniforms: { uAngle: { value: LOOK - 1.1 } }, depthTest: false, depthWrite: false,
  });
  paint(lay, now);
  lay.dispose();
  if (calm) {
    Object.assign(weather, { friction: 0.8, temperature: HOT });
    for (let i = 0; i < 400; i++) advance();
    Object.assign(weather, { friction: 0.2, temperature: COOL });
    // Wait until few vortices are left, and look at one that has plenty of room
    for (let round = 0; round < 36 && (!vortices.length || vortices.length > 4); round++) {
      for (let i = 0; i < 400; i++) advance();
      renderer.readRenderTargetPixels(now, 0, 0, side, side, values);
      survey();
    }
    Object.assign(weather, { friction: 0.5, temperature: 0.002 });
    for (let i = 0; i < 150; i++) advance();
    renderer.readRenderTargetPixels(now, 0, 0, side, side, values);
    survey();
    Object.assign(weather, { friction: 0.012, temperature: COLD / 3, pace: 24 });
    const good = choose(1e4);
    if (good) over.set(good.x, good.y).addScaledVector(right, small ? 1 : 9).addScaledVector(ahead, small ? -4 : -5);
  }

  const ray = new THREE.Raycaster();
  const flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const spot = new THREE.Vector3();
  const onTable = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    return ray.ray.intersectPlane(flat, spot);
  };
  let turnOfPhrase = 0;
  let letGo = 0;
  let explained = false;
  const magnet = step.uniforms.uMagnet.value as THREE.Vector4;
  /** Hold the magnet here. It is taken away when it has not moved for a moment. */
  const hold = (x: number, y: number) => {
    magnet.set(x, y, 4, uniforms.uFar.value * 0.14);
    touched = clock;
    clearTimeout(letGo);
    letGo = window.setTimeout(() => {
      magnet.z = 0;
      if (explained || !nearest(magnet.x, magnet.y, 4, 1)) return;
      explained = true;
      say('The needles all pointed at your magnet, so they turn once round it. That is a vortex. They come and go in opposite pairs, so somewhere there is a partner.');
    }, 350);
  };

  return {
    drag(dx, dy, at) {
      warming = 0;
      if (at) {
        const p = onTable(at.x, at.y);
        if (p && p.distanceTo(camera.position) < 400) hold(p.x, p.y);
        return;
      }
      // The arrow keys carry the magnet about, starting from the middle
      if (!magnet.z) magnet.set(aim.x, aim.y, 0, 1);
      const reach = 0.0012 * uniforms.uFar.value;
      hold(magnet.x + (-right.x * dx + ahead.x * dy) * reach, magnet.y + (-right.y * dx + ahead.y * dy) * reach);
    },
    tap(x, y) {
      const p = onTable(x, y);
      if (!p || p.distanceTo(camera.position) > 400) return;
      warming = 0;
      tellEnd = 0;
      const found = nearest(p.x, p.y, 0.09 * p.distanceTo(camera.position));
      if (found) {
        marked = found;
        tapped = clock;
        if (!calm) touched = clock;
        uniforms.uMark.value.x = found.x;
        uniforms.uMark.value.y = found.y;
        say(found.winding > 0
          ? 'A vortex. Go once round it, and the needles turn once the same way as you. Its winding number is +1.'
          : 'An antivortex. Go once round it, and the needles turn once against you. Its winding number is −1.');
        return;
      }
      marked = null;
      touched = clock;
      swing(p.x, p.y, 0.5);
      say(ABOUT_WAVES[turnOfPhrase++ % ABOUT_WAVES.length]);
    },
    dispose() {
      gone = true;
      clearTimeout(letGo);
      panel.dispose();
      [now, next, ...parts].forEach((t) => t.dispose());
      [step, split].forEach((m) => m.dispose());
      page.geometry.dispose();
      stage.dispose();
    },
  };
}
