import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { bobAt, CLEARANCE, type Drawing, type Rig, stepDrawing, type Stroke, swingEnergy, swingFrom } from '@/lib/mechanics/sand-pendulum';
import { type Vec2, length2, rotate2, scale2, vec2 } from '@/lib/mechanics/vec';
import { FIGURES, type Figure, FLOORS, LENGTH, PERIOD, WIRES } from './figures';
import { FLASHES, FLAT_VERTEX, HALL_FRAGMENT, POUR_FRAGMENT, POUR_VERTEX, SLIDE_FRAGMENT, SPAN } from './shaders';
import { HINT, PUSH_AT, TURN_AT } from './words';

/** γ, per second. Over 85 swings the bob comes down to a little over a third of its first swing. */
const DAMPING = 0.0024;
/** Below this share of the first energy a drawing is finished */
const SPENT = 0.13;
/** How much faster than life the finished opening runs */
const FAST = 18;
/** Seconds of the pendulum's time between the places where the bob lingers */
const FLASH = 0.3;
/** Strokes sent to the graphics card at once */
const BATCH = 1024;
/** The farthest the bob can be pulled, m */
const PULL = 1.02;
/** The first line lies across the light, so that it throws a shadow */
const FIRST = (-35 * Math.PI) / 180;
/** Seconds for the bar to rise, sweep half a turn and sink */
const RISE = 0.35, SWEEP = 2.3;

interface View { at: THREE.Vector3; round: number; up: number; far: number; follow: number }
const view = (x: number, y: number, z: number, round: number, up: number, far: number, follow: number): View => ({
  at: new THREE.Vector3(x, y, z), round: (round * Math.PI) / 180, up: (up * Math.PI) / 180, far, follow,
});

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.04, radius: 0.2, threshold: 0.95 }, sharpness: { max: 1.75, min: 0.7 }, glow: 0.15,
  });
  if (!stage) return null;
  const { renderer } = stage;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cells = Math.min(small ? 2560 : 4096, renderer.capabilities.maxTextureSize);

  // ---- the sand: its depth in mm, kept on the graphics card
  const sheet = () => new THREE.WebGLRenderTarget(cells, cells, {
    type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8,
  });
  let sand = sheet();
  let spare = sheet();
  const strokes = new THREE.InstancedBufferGeometry();
  strokes.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
  strokes.setIndex([0, 1, 2, 0, 2, 3]);
  const lines = new THREE.InstancedBufferAttribute(new Float32Array(BATCH * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const loads = new THREE.InstancedBufferAttribute(new Float32Array(BATCH * 2), 2).setUsage(THREE.DynamicDrawUsage);
  strokes.setAttribute('aLine', lines);
  strokes.setAttribute('aSand', loads);
  const pouring = new THREE.Mesh(strokes, new THREE.ShaderMaterial({
    vertexShader: POUR_VERTEX, fragmentShader: POUR_FRAGMENT, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  pouring.frustumCulled = false;
  const slide = { uSand: { value: sand.texture }, uSteep: { value: 0.65 * (SPAN / cells) * 1000 }, uArm: { value: new THREE.Vector3(1, 0, 0) } };
  const sliding = screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: SLIDE_FRAGMENT, uniforms: slide, depthTest: false, depthWrite: false }));
  const pourScene = new THREE.Scene().add(pouring);
  const slideScene = new THREE.Scene().add(sliding);
  const flat = new THREE.Camera();

  /** The part of the floor where sand may still be moving, and until when */
  const loose = { x0: 1, y0: 1, x1: 0, y1: 0 };
  let recent: { p: Vec2; until: number }[] = [];
  let count = 0;
  const paint = (scene: THREE.Scene, to: THREE.WebGLRenderTarget) => {
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(to);
    renderer.render(scene, flat);
    renderer.setRenderTarget(null);
    renderer.autoClear = clear;
  };
  const wipe = () => {
    for (const s of [sand, spare]) {
      s.scissorTest = false;
      renderer.setRenderTarget(s);
      renderer.setClearColor(0, 0);
      renderer.clear();
    }
    renderer.setRenderTarget(null);
    recent = [];
  };
  const pour = () => {
    if (!count) return;
    strokes.instanceCount = count;
    lines.needsUpdate = loads.needsUpdate = true;
    // The slide that follows makes the smaller copies
    sand.texture.generateMipmaps = false;
    sand.scissorTest = false;
    paint(pourScene, sand);
    sand.texture.generateMipmaps = true;
    count = 0;
  };
  const settle = (all: boolean) => {
    const pad = 24;
    const px = (v: number) => Math.round((v / SPAN + 0.5) * cells);
    if (all) spare.scissorTest = false;
    else {
      const [x0, y0] = [Math.max(0, px(loose.x0) - pad), Math.max(0, px(loose.y0) - pad)];
      const [x1, y1] = [Math.min(cells, px(loose.x1) + pad), Math.min(cells, px(loose.y1) + pad)];
      spare.scissorTest = true;
      spare.scissor.set(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    }
    slide.uSand.value = sand.texture;
    paint(slideScene, spare);
    [sand, spare] = [spare, sand];
  };

  // ---- the picture
  const tip = new THREE.Vector3();
  const flashes = Array.from({ length: FLASHES }, () => new THREE.Vector4(0, 0, 0, 0));
  const uniforms = {
    uAspect: { value: 1 }, uSand: { value: sand.texture }, uEye: { value: new THREE.Vector3() }, uLook: { value: new THREE.Matrix3() },
    uTan: { value: 0.36 }, uPixel: { value: 0.001 }, uTexel: { value: SPAN / cells }, uShow: { value: 0 }, uTurn: { value: new THREE.Vector2(1, 0) },
    uLamp: { value: new THREE.Vector3() }, uTip: { value: tip }, uFlash: { value: flashes }, uFast: { value: 0 }, uHook: { value: new THREE.Vector3(0, 0, LENGTH + CLEARANCE) },
    uLand: { value: new THREE.Vector3() }, uPour: { value: 0 }, uTime: { value: 0 }, uArm: { value: new THREE.Vector4(1, 0, 0, 0) },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: HALL_FRAGMENT, uniforms, depthTest: false, depthWrite: false })));

  // ---- the pendulum
  let wire = 0;
  let floor = 0;
  const rig = (): Rig => ({ length: LENGTH, lower: LENGTH / WIRES[wire].ratio ** 2, damping: DAMPING });
  const rate = () => ((FLOORS[floor].degrees / 180) * Math.PI) / PERIOD;
  const table: Drawing = { swing: swingFrom(rig(), rotate2(vec2(-1, 0), FIRST)), floor: 0, turning: 0, spot: null };
  let time = 0; // s of the pendulum's time since this drawing began
  let first = swingEnergy(rig(), table.swing);
  let limit = Infinity; // s after which there is sand enough
  let ride = 0; // the angle we have been carried round with the floor
  let pace = 1;
  let open = true; // the nozzle
  let figure = 0;
  type State = 'swing' | 'rest' | 'carry' | 'held';
  let state: State = 'swing';
  let since = 0; // s in this state
  let goal: Figure | null = null;
  let hold = vec2(); // where the bob is while it is carried or held
  let pull = vec2(); // where the hand is
  const trail: { p: Vec2; at: number }[] = [];
  let keys = 0; // when a pull from the keyboard lets go
  const arm = { on: false, t: 0, angle: 0 };
  let now = 0;
  let hand = calm; // the opening is over
  let pushed = false;
  let hint = 0;

  /** The sand is loaded in layers: pale, then blue, pale again, then gold. The colour tells when it fell. */
  const tone = (t: number) => {
    const n = (t / PERIOD) % 30;
    const layer = (from: number, to: number) => smooth(n - from) * smooth(to - n);
    return layer(9, 17) - layer(22, 28);
  };
  /** Sand never runs quite evenly. This averages to one. */
  const flutter = (t: number) => 1 + 0.26 * Math.sin(67 * t) + 0.22 * Math.sin(29.3 * t + 1) + 0.18 * Math.sin(7.9 * t + 2);
  /** Where the bob was a little while ago */
  const lately: { p: Vec2; rise: number; at: number }[] = [];
  let flash = 0;
  /** Sand on its way down */
  const falling: (Stroke & { due: number; tone: number })[] = [];
  let age = 0;
  let spot = vec2(); // where sand is landing now, on the floor
  const lay = (h: number) => {
    const s = stepDrawing(rig(), table, h);
    time += h;
    age += h;
    if (age > flash) {
      flash = age + FLASH;
      const { p, rise } = bobNow();
      lately.push({ p, rise, at: now });
      if (lately.length > FLASHES) lately.shift();
    }
    if (open) falling.push({ ...s, volume: s.volume * flutter(time), due: age + s.fall, tone: tone(time) });
    land();
  };
  const land = () => {
    let landed = 0;
    while (landed < falling.length && falling[landed].due <= age) {
      const { from, to, volume, tone: second } = falling[landed++];
      lines.array.set([from.x, from.y, to.x, to.y], count * 4);
      loads.array.set([volume, second], count * 2);
      recent.push({ p: to, until: now + 1.2 });
      spot = to;
      if (++count === BATCH) pour();
    }
    if (landed) falling.splice(0, landed);
  };
  /** A small figure fills up sooner, and a line drawn over and over grows into a wall that the bob would hit */
  const ready = (p: Vec2, v: Vec2) => {
    const size = length2(p);
    const thin = !FLOORS[floor].degrees && Math.abs(p.x * v.y - p.y * v.x) * PERIOD < 0.04 * 2 * Math.PI * size * size;
    limit = PERIOD * (thin ? Math.max(2, 40 * size) : 400 * size * size);
    first = Math.max(swingEnergy(rig(), table.swing), 1e-4);
    time = 0;
  };
  const spent = () => time > limit || swingEnergy(rig(), table.swing) < SPENT * first;
  const begin = (f: Figure) => {
    wire = f.wire;
    floor = f.floor;
    table.swing = swingFrom(rig(), f.from, f.push);
    table.turning = rate();
    table.spot = null;
    ready(f.from, f.push);
    open = true;
  };
  /** Without motion: the whole drawing at once */
  const finishNow = () => {
    wipe();
    falling.length = 0;
    for (let i = 0; i < 60000 && !spent(); i++) {
      lay(0.025);
      if (i % 700 === 699) { pour(); settle(true); }
    }
    pour();
    for (let i = 0; i < 24; i++) settle(true);
    recent = [];
    const { p, rise } = bobNow();
    place(tip, p, rise);
  };
  const sweep = () => { if (!arm.on) { arm.on = true; arm.t = 0; } };
  const enter = (s: State) => { state = s; since = 0; };
  /** Take hold of the bob, shut the nozzle and clear the floor */
  const grab = (s: 'carry' | 'held') => {
    if (state === 'swing' || state === 'rest') hold = bobAt(rig(), table.swing).p;
    // Our own axes become those of the hall again, so that a Y hangs the same way for every figure
    hold = rotate2(hold, -ride);
    table.floor -= ride;
    ride = 0;
    open = false;
    age += 1;
    land();
    if (!calm) sweep();
    enter(s);
  };
  /** Sweep the floor and draw something else */
  const draw = (f: Figure) => {
    goal = f;
    say(f.words);
    hint = calm ? 0 : now + 14;
    if (calm) { begin(f); finishNow(); light(); } else grab('carry');
  };
  const next = () => {
    figure = (figure + 1) % FIGURES.length;
    draw(FIGURES[figure]);
  };

  // ---- words and buttons
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(35rem,98vw) 10.5rem at 50% max(7.2rem,calc(7.5svh + 3rem)),rgb(4 5 12/.8),rgb(4 5 12/.7) 45%,rgb(4 5 12/.36) 70%,transparent),linear-gradient(to top,rgb(4 5 12/.7),transparent 9rem)';
  container.appendChild(shade);
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.3rem;display:grid;justify-items:center;gap:.55rem;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.82);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);transition:opacity 1.2s;opacity:0';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'font-variant-numeric:lining-nums tabular-nums;text-align:center;padding:0 .5rem';
  const pacing = document.createElement('div');
  const colours = document.createElement('div');
  colours.textContent = 'Colour shows when the sand fell: pale, blue, pale, gold';
  colours.style.cssText = `font-size:.9rem;color:rgb(255 255 255/.62);transition:opacity 1.2s;opacity:${calm ? 1 : 0}`;
  readout.append(pacing, colours);
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.6rem;visibility:hidden';
  panel.append(readout, row);
  /** On a wide screen the words stand to the left and the buttons to the right, clear of the figure */
  const arrange = () => {
    const wide = stage.size.w > 1150;
    readout.style.textAlign = wide ? 'left' : 'center';
    Object.assign(panel.style, wide
      ? { display: 'flex', justifyContent: 'space-between', alignItems: 'center', bottom: '1.6rem', padding: '0 5.4rem 0 5rem' }
      : { display: 'grid', justifyContent: 'normal', alignItems: 'normal', bottom: '4.3rem', padding: '0' });
  };
  container.appendChild(panel);
  const button = (press: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'pointer-events:auto;cursor:pointer;white-space:nowrap;border-radius:99px;padding:.4rem .95rem;background:rgb(4 5 12/.55);border:1px solid rgb(255 255 255/.18);font:inherit;font-size:.95rem;color:rgb(255 255 255/.82)';
    // The room must not take a press on a button for a tap on the floor
    for (const type of ['pointerdown', 'pointerup', 'pointermove', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', press);
    row.appendChild(b);
    return b;
  };
  const wireButton = button(() => {
    const to = (wire + 1) % WIRES.length;
    const f: Figure = {
      ...FIGURES.find((g) => g.wire === to)!, floor,
      words: to === 0
        ? 'A single wire. The bob takes ten seconds for a swing in any direction.'
        : `Two wires now join ${Math.round(LENGTH / WIRES[to].ratio ** 2)} metres above the floor, so the bob swings ${to === 1 ? 'twice along the Y for each swing' : 'three times along the Y for every two'} across it.`,
    };
    draw(f);
  });
  const floorButton = button(() => {
    floor = (floor + 1) % FLOORS.length;
    if (goal && state === 'carry') goal = { ...goal, floor };
    const { degrees } = FLOORS[floor];
    say(degrees === 0
      ? 'The floor has stopped. The lines no longer fan out.'
      : degrees < 20
        ? `The floor turns once in ${span((360 / degrees) * PERIOD)}. That is ${Math.round(86164 / ((360 / degrees) * PERIOD) / 10) * 10} times as fast as the Earth.`
        : `The floor turns once in ${span((360 / degrees) * PERIOD)}, and you ride round with it. To you it is the swing that turns.`);
    hint = now + 14;
    if (calm) { begin({ ...FIGURES[figure], wire, floor }); finishNow(); }
    light();
  });
  const span = (s: number) => (s < 150 ? `${Math.round(s / 10) * 10} seconds` : `${(Math.round(s / 30) / 2).toString().replace('.5', '½')} minutes`);
  const light = () => { wireButton.textContent = WIRES[goal?.wire ?? wire].name; floorButton.textContent = FLOORS[floor].name; };
  const tell = () => {
    const text = state === 'held' ? 'Let go to start the swing'
      : pace < 1.5 ? 'Ten seconds a swing' : `Ten seconds a swing, shown ${Math.round(pace)} times faster`;
    if (!calm && pacing.textContent !== text) pacing.textContent = text;
    // From about the time the first blue sand falls
    if (now > 20) colours.style.opacity = '1';
  };
  light();

  // ---- the camera
  const VIEWS: [number, View][] = [
    [0, view(-0.030, 0, 0.018, -66, 14, 0.155, 1)],
    [4.5, view(-0.07, 0, 0.036, -74, 13, 0.28, 1)],
    [8.5, view(-0.10, 0, 0.045, -80, 15, 0.40, 1)],
    [14, view(0, 0.05, 0, -87, 26, 2.2, 0.1)],
    [22, view(0, -0.13, 0, -90, 37, 2.52, 0)],
  ];
  const HOME_AT = VIEWS[VIEWS.length - 1][0];
  const eye = uniforms.uEye.value;
  const look = { right: new THREE.Vector3(), up: new THREE.Vector3(), ahead: new THREE.Vector3() };
  const followed = new THREE.Vector3();
  /** Where the camera is on its way through the opening, s. It hurries home once the visitor takes over. */
  let shot = calm ? HOME_AT : 0;
  const aim = (bob: THREE.Vector3, dt: number) => {
    shot = Math.min(HOME_AT, shot + dt * (hand ? 9 : 1));
    const aspect = stage.size.w / stage.size.h;
    let i = 0;
    while (i < VIEWS.length - 2 && shot > VIEWS[i + 1][0]) i++;
    const [[t0, p], [t1, q]] = [VIEWS[i], VIEWS[i + 1]];
    const s = smooth((shot - t0) / (t1 - t0));
    const mix = (u: number, v: number) => u + (v - u) * s;
    // A tall screen needs more distance for the same width, and more height so that the floor fills it
    const wide = smooth((shot - 8.5) / 5.5);
    const narrow = Math.max(1, 1.04 / aspect);
    const far = Math.exp(mix(Math.log(p.far), Math.log(q.far))) * (1 + (narrow - 1) * wide + (aspect < 1 ? 0.25 * (1 - wide) : 0));
    const up = mix(p.up, q.up) + (aspect < 1 ? 0.33 * wide : 0);
    // A slow drift keeps the grains twinkling
    const drift = calm ? 0 : smooth((shot - 14) / 8);
    const round = mix(p.round, q.round) + drift * 0.07 * Math.sin(now * 0.16);
    followed.lerp(bob, calm ? 1 : 1 - Math.exp(-dt * 14));
    const follow = mix(p.follow, q.follow);
    const at = new THREE.Vector3().lerpVectors(p.at, q.at, s).multiply(new THREE.Vector3(Math.min(1, aspect * aspect), 1, 1)).add(new THREE.Vector3(followed.x * follow, followed.y * follow, 0));
    look.ahead.set(-Math.cos(round) * Math.cos(up), -Math.sin(round) * Math.cos(up), -Math.sin(up));
    look.right.set(-Math.sin(round), Math.cos(round), 0);
    look.up.crossVectors(look.right, look.ahead);
    eye.copy(at).addScaledVector(look.ahead, -far);
    uniforms.uLook.value.set(
      look.right.x, look.up.x, look.ahead.x,
      look.right.y, look.up.y, look.ahead.y,
      look.right.z, look.up.z, look.ahead.z,
    );
  };
  /** The place on the floor under a place on the screen, in the axes of the hall */
  const floorAt = (x: number, y: number): Vec2 => {
    const u = ((2 * x) / stage.size.w - 1) * (stage.size.w / stage.size.h) * uniforms.uTan.value;
    const v = (1 - (2 * y) / stage.size.h) * uniforms.uTan.value;
    const d = look.ahead.clone().addScaledVector(look.right, u).addScaledVector(look.up, v);
    const t = d.z < -0.02 ? -eye.z / d.z : 20;
    const p = rotate2(vec2(eye.x + d.x * t, eye.y + d.y * t), ride);
    const r = length2(p);
    return r > PULL ? scale2(p, PULL / r) : p;
  };

  const letGo = () => {
    if (state !== 'held') return;
    const at = performance.now();
    const then = trail.find((s) => at - s.at < 110);
    const end = trail[trail.length - 1];
    let v = vec2();
    if (then && end && end.at > then.at) v = scale2(vec2(end.p.x - then.p.x, end.p.y - then.p.y), 0.16 / ((end.at - then.at) / 1000));
    const fast = length2(v);
    if (fast > 0.36) v = scale2(v, 0.36 / fast);
    trail.length = 0;
    table.swing = swingFrom(rig(), hold, v);
    table.turning = rate();
    table.spot = null;
    ready(hold, v);
    open = !arm.on;
    if (calm) { open = true; finishNow(); }
    enter('swing');
    say(fast > 0.05
      ? 'You let go with a sideways push, so the bob goes round as well as to and fro.'
      : FLOORS[floor].degrees ? 'You let go without a push. It swings through the middle every time, while the floor turns under it.' : 'You let go without a push, so it swings to and fro over one line.');
    hint = now + 10;
  };
  container.addEventListener('pointerup', letGo);
  container.addEventListener('pointercancel', letGo);

  const place = (out: THREE.Vector3, p: Vec2, rise: number) => {
    const q = rotate2(p, -ride);
    return out.set(q.x, q.y, CLEARANCE + rise);
  };
  const bobNow = () => bobAt(rig(), table.swing);
  if (calm) { begin(FIGURES[0]); light(); }

  stage.run((dt, clock) => {
    now = clock;
    since += dt;
    if (!hand && clock > 27.5) hand = true;
    row.style.visibility = hand ? 'visible' : 'hidden';
    panel.style.opacity = calm || clock > 1.5 ? '1' : '0';

    // ---- how fast time runs
    const target = hand ? FAST : 1 + 5 * smooth((clock - 5.5) / 3.5) + (FAST - 6) * smooth((clock - 12) / 7);
    pace += (target - pace) * Math.min(1, dt * 1.5);

    if (!calm) {
      if (state === 'swing' || state === 'rest') {
        const span1 = dt * pace;
        const n = Math.ceil(span1 / 0.025);
        const turning = rate();
        for (let i = 0; i < n; i++) {
          const h = span1 / n;
          // The push comes at the end of a swing, where the bob stands still
          if (!hand && !pushed && clock > PUSH_AT) {
            const { p, v } = bobNow();
            if (length2(v) < 0.025) {
              pushed = true;
              const kick = rotate2(vec2(0, (0.24 * 2 * Math.PI) / PERIOD), FIRST);
              table.swing = swingFrom(rig(), p, kick);
            }
          }
          if (!hand && clock > TURN_AT && !floor) { floor = 1; light(); }
          table.turning += (turning - table.turning) * Math.min(1, h / 12);
          if (FLOORS[floor].ride) ride += table.turning * h;
          lay(h);
        }
        const after = bobNow();
        place(tip, after.p, after.rise);
        if (state === 'swing' && hand && spent()) { open = false; enter('rest'); }
        if (state === 'rest' && since > 6) next();
        const l = rotate2(spot, table.floor - ride);
        uniforms.uLand.value.set(l.x, l.y, 0);
      } else {
        // The floor goes on turning while the bob is carried
        const turn = rate() * dt * pace * 0.4;
        table.floor += turn;
        if (FLOORS[floor].ride) ride += turn;
        const to = state === 'held' ? pull : goal!.from;
        const k = 1 - Math.exp(-dt * (state === 'held' ? 14 : 2.6));
        hold = vec2(hold.x + (to.x - hold.x) * k, hold.y + (to.y - hold.y) * k);
        place(tip, hold, 0.5 * (length2(hold) ** 2) / LENGTH);
        if (state === 'carry' && !arm.on && since > 2.4) { begin({ ...goal!, from: hold }); enter('swing'); light(); }
        if (state === 'held' && keys && clock > keys) { keys = 0; letGo(); }
      }
      uniforms.uTime.value = time % 512;
      uniforms.uPour.value += ((open && (state === 'swing') ? 1 : 0) - uniforms.uPour.value) * Math.min(1, dt * 12);
      const fast = (uniforms.uFast.value = smooth((pace - 2.5) / 5));
      flashes.forEach((f, i) => {
        const seen = lately[i];
        if (!seen) return;
        const q = rotate2(seen.p, -ride);
        f.set(q.x, q.y, CLEARANCE + seen.rise, 0.42 * fast * smooth((shot - 9.5) / 4) * Math.exp((seen.at - clock) / 0.13));
      });
    }

    // ---- the bar
    slide.uArm.value.z = 0;
    if (arm.on) {
      const was = smooth((arm.t - RISE) / SWEEP);
      arm.t += dt;
      const is = smooth((arm.t - RISE) / SWEEP);
      const angle = arm.angle + is * Math.PI;
      slide.uArm.value.set(Math.cos(angle), Math.sin(angle), (is - was) * Math.PI);
      const sink = smooth((arm.t - RISE - SWEEP) / RISE);
      uniforms.uArm.value.set(Math.cos(angle), Math.sin(angle), 0.013 * smooth(arm.t / RISE) * (1 - sink), 0.0075 * Math.min(1, is * 5) * (1 - sink));
      if (arm.t > 2 * RISE + SWEEP) {
        arm.on = false;
        uniforms.uArm.value.z = uniforms.uArm.value.w = 0;
        if (state === 'swing') { open = true; table.spot = null; time = 0; }
      }
    }

    if (count) pour();
    if (arm.on) settle(true);
    else if (recent.length) {
      loose.x0 = loose.y0 = 9;
      loose.x1 = loose.y1 = -9;
      for (const { p } of recent) {
        loose.x0 = Math.min(loose.x0, p.x); loose.x1 = Math.max(loose.x1, p.x);
        loose.y0 = Math.min(loose.y0, p.y); loose.y1 = Math.max(loose.y1, p.y);
      }
      // Fresh sand needs a few steps to come to rest, and in the slow opening there is time for them
      for (let i = pace < 8 ? 10 : 1; i > 0; i--) settle(false);
      let gone = 0;
      while (gone < recent.length && recent[gone].until < now) gone++;
      if (gone) recent.splice(0, gone);
    }
    uniforms.uSand.value = sand.texture;

    if (hint && clock > hint) { hint = 0; say(HINT); }
    const turned = table.floor - ride;
    uniforms.uTurn.value.set(Math.cos(turned), Math.sin(turned));
    // The lamp starts beside the first line and goes round behind the figure, then wanders a little
    const lampAt = 2.72 + 0.16 * (1 - smooth((shot - 7) / 16)) + (calm ? 0 : 0.12 * Math.sin(clock * 0.07));
    uniforms.uLamp.value.set(2.6 * Math.cos(lampAt), 2.6 * Math.sin(lampAt), 0.46 + 0.16 * smooth((shot - 9) / 12));
    uniforms.uShow.value = calm ? 1 : smooth(clock / 2.2);
    aim(tip, dt);
    tell();
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    uniforms.uAspect.value = aspect;
    arrange();
    uniforms.uPixel.value = (2 * uniforms.uTan.value) / stage.rows;
  });

  wipe();
  followed.copy(place(new THREE.Vector3(), bobNow().p, 0));
  if (calm) finishNow();

  return {
    drag(dx, dy, at) {
      if (state !== 'held') {
        hand = true;
        grab('held');
        pull = hold;
      }
      if (at) {
        pull = floorAt(at.x, at.y);
        trail.push({ p: pull, at: performance.now() });
        if (trail.length > 60) trail.shift();
        keys = 0;
      } else {
        const by = rotate2(vec2(-dx / 300, dy / 300), ride);
        pull = vec2(pull.x + by.x, pull.y + by.y);
        const r = length2(pull);
        if (r > PULL) pull = scale2(pull, PULL / r);
        keys = now + 0.9;
      }
      if (calm) hold = pull;
    },
    tap() {
      hand = true;
      next();
    },
    dispose() {
      container.removeEventListener('pointerup', letGo);
      container.removeEventListener('pointercancel', letGo);
      shade.remove();
      panel.remove();
      sand.dispose();
      spare.dispose();
      strokes.dispose();
      (pouring.material as THREE.Material).dispose();
      sliding.geometry.dispose();
      (sliding.material as THREE.Material).dispose();
      stage.dispose();
    },
  };
}
