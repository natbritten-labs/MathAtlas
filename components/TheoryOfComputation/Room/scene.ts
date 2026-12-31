import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { History, writeRow } from '@/lib/computation/lamps';
import { createCart } from './cart';
import { createPanel } from './panel';
import { saltTexture } from './salt';
import { LAKE_FRAGMENT, LAKE_VERTEX, LAMP_FRAGMENT, LAMP_VERTEX } from './shaders';
import { ABOUT, counted, doing, ENDED, FIVE, INVITE, MACHINES, moment, stillRunning, TIMES } from './words';

/** Lamps drawn one by one: this many to each side and this many lines back, and a narrower strip further back */
const NEAR = { across: 75, back: 66, strip: 20, far: 112 };
const NEAR_SMALL = { across: 34, back: 48, strip: 20, far: 80 };
/** How far back the history reaches at first */
const DEPTH = 24;
/** How wide the finished pattern lies on the lake. All else about the far view is measured against it. */
const WIDTH = 60;
/** Seconds without a touch before the machine goes on by itself, and before the room says something */
const PATIENCE = 6;
const QUIET = 24;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.55, threshold: 0.8 }, sharpness: { max: small ? 2 : 1.5, min: 0.7 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.far = 900;
  const upright = () => size.w < size.h;
  const COLUMNS = small ? 1024 : 2048;
  const near0 = small ? NEAR_SMALL : NEAR;

  // ---- the history of the machine, as pictures
  const sharpest = renderer.capabilities.getMaxAnisotropy();
  const picture = (data: Uint8Array, columns: number, rows: number) => {
    const t = new THREE.DataTexture(data, columns, rows, THREE.RGFormat);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.unpackAlignment = 1;
    t.anisotropy = sharpest;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  };
  const blank = picture(new Uint8Array(2), 1, 1);
  const rowData = new Uint8Array(COLUMNS * 2);
  const row = picture(rowData, COLUMNS, 1);
  /** The same with a filament's slowness: seen close by, lamps that jump between dark and bright would flicker */
  const filament = new Float32Array(COLUMNS * 2);

  const salt = saltTexture();
  const shared = {
    uTime: { value: 0 }, uDusk: { value: new THREE.Vector2(-0.86, -0.51).normalize() }, uMeteor: { value: new THREE.Vector4(0, 0.5, 9, -0.4) },
    uSheet0: { value: blank }, uSheet1: { value: blank }, uSheet2: { value: blank },
    uSpan: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 1, 1, 0)) },
    uRow: { value: row }, uRowSpan: { value: new THREE.Vector3(0, 1, COLUMNS) },
    uNow: { value: 0 }, uLamp: { value: 1 }, uLine: { value: 1 }, uFocus: { value: 0 },
  };
  const lake = screenFiller(new THREE.ShaderMaterial({
    vertexShader: LAKE_VERTEX, fragmentShader: LAKE_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: {
      ...shared, uUnview: { value: camera.matrixWorld }, uLens: { value: new THREE.Vector2(1, 1) }, uEye: { value: camera.position }, uPixel: { value: 0.001 },
      uSalt: { value: salt }, uWoven: { value: 0 }, uCart: { value: new THREE.Vector4(0, 0, 0, 1) }, uDeep: { value: 1 }, uScale: { value: 1 },
    },
  }));
  lake.renderOrder = -1;
  scene.add(lake);
  const water = (lake.material as THREE.ShaderMaterial).uniforms;

  // ---- lamps near enough to be seen as lamps
  const places: number[] = [];
  for (let back = 0; back < near0.far; back++) {
    const across = back ? (back < near0.back ? near0.across : near0.strip) : 2 * near0.across;
    for (let i = -across; i <= across; i++) places.push(i, back);
  }
  const square = new THREE.InstancedBufferGeometry();
  square.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  square.setIndex([0, 1, 2, 0, 2, 3]);
  square.setAttribute('aPlace', new THREE.InstancedBufferAttribute(new Float32Array(places), 2));
  const near = { uShow: { value: 1 }, uReach: { value: new THREE.Vector2(near0.across, near0.back) }, uAge: { value: 16 } };
  const lamps = [-1, 1].map((mirror) => {
    const mesh = new THREE.Mesh(square, new THREE.ShaderMaterial({
      vertexShader: LAMP_VERTEX, fragmentShader: LAMP_FRAGMENT, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...shared, ...near, uMirror: { value: mirror } },
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = mirror < 0 ? 0 : 3;
    scene.add(mesh);
    return mesh;
  });
  const cart = createCart(scene, renderer);

  // ---- the run
  let chosen = FIVE;
  let machine = MACHINES[chosen];
  const histories = new Map<number, History>();
  const make = (i: number) => {
    const m = MACHINES[i];
    return new History(m.code, m.pace, m.most, COLUMNS, small ? [512, 1024] : [1023, 2047]);
  };
  const sheets: (THREE.DataTexture | null)[] = [null, null, null];
  const slots = [shared.uSheet0, shared.uSheet1, shared.uSheet2];
  const strip = () => sheets.forEach((t, i) => { t?.dispose(); sheets[i] = null; slots[i].value = blank; shared.uSpan.value[i].set(0, 1, 1, 0); });
  /** Give the finished pictures to the shaders, one at a time */
  const hang = () => {
    const i = history.sheets.findIndex((s, k) => s.done && !sheets[k]);
    if (i < 0) return;
    const s = history.sheets[i];
    slots[i].value = sheets[i] = picture(s.data, s.columns, s.lines);
    shared.uSpan.value[i].set(s.from, s.each, s.columns, s.lines);
  };
  let history = make(chosen);
  histories.set(chosen, history);
  /** The machine can be moved */
  let hung = false;
  cart.carry(machine.code);

  /** Steps taken, with a fraction for the step being taken */
  let now = 0;
  let clock = 0;
  /** Nothing runs by itself until then */
  let waitUntil = 2.6;
  let touched = -100;
  let spoken = 0;
  let about = 0;
  let restedAt = 0;
  /** A moment to go to, as a line */
  let going: number | null = null;
  /** Where the machine is drawn, in lamps; how far it has rolled; and which side of its drum faces us */
  let at = 0;
  let rolled = 0;
  let drum = 0;
  let look = 0;
  /** How far its arm reaches out to the lamp */
  let reach = 0;
  /** The first run, which the opening tells of */
  let first = true;
  let shine = 0;
  /** The stretch it goes back and forth over at speed, and which way we see it going */
  const beat = { from: 0, to: 0, way: 1, part: 0.2 };
  /** What the camera has got used to: lamps across, lines back, and the middle */
  const view = { wide: 7, deep: 1, middle: 0 };

  const pace = () => {
    const { last, stops } = history;
    if (history.walker.stopped) return 0;
    const left = last - now;
    if (machine.period) return Math.min(5, 1.2 + now * 0.05);
    if (machine.pace === 'each') return Math.min(7, 1.0 + now * 0.07);
    const coda = machine.coda ?? 0;
    if (stops && left <= coda) return Math.min(coda / 3.4, 300 + left * 1.7);
    // Past what we worked out ahead, a machine that is still running walks on for as long as you watch
    if (!stops && left <= 0) return (history.walker.hi - history.walker.lo) / 4.5;
    return 0.87 + 0.74 * Math.max(0, now - 7);
  };

  /** Go on by `dt` seconds. At speed, stop at a moment when the machine is just where the eye expects it. */
  const advance = (dt: number) => {
    const { last, stops, walker } = history;
    const coda = last - (machine.coda ?? 0);
    const end = stops ? last : Infinity;
    const before = now;
    now += pace() * dt;
    if (now >= coda && before < coda && stops) now = coda;
    now = Math.min(end, now);
    const jump = now - before, wide = walker.hi - walker.lo + 1;
    const whole = shownStep();
    if (jump < Math.max(30, wide * 0.1) || before >= coda) { history.seek(whole); return; }
    // How far it goes each way at present
    const trip = Math.min(jump, 3 * wide);
    history.seek(Math.max(walker.steps, Math.floor(now - trip)));
    let [from, to] = [Infinity, -Infinity];
    for (let i = 0; i < 48 && walker.steps < now; i++) {
      walker.run(Math.ceil(trip / 48));
      from = Math.min(from, walker.at);
      to = Math.max(to, walker.at);
    }
    beat.from = from;
    beat.to = to;
    beat.part += (beat.way * dt) / 1.9;
    if (beat.part > 0.97) beat.way = -1;
    if (beat.part < 0.03) beat.way = 1;
    const room = Math.min(2.2 * wide, coda - walker.steps - 1);
    if (room > 0) walker.run(room, Math.round(mix(from, to, Math.min(0.97, Math.max(0.03, beat.part)))), beat.way);
    now = Math.max(now, walker.steps);
  };
  /** Whole steps taken. A machine that repeats itself is shown at the same moment of an earlier round, which is the same in every way. */
  const early = () => (machine.period && now > 800 ? now - machine.period * Math.ceil((now - 800) / machine.period) : now);
  const shownStep = () => Math.floor(early() + 1e-6);

  /** Give everything the present moment */
  const show = (dt: number, quick: boolean) => {
    const w = history.walker;
    const step = early(), part = w.stopped ? 0 : step - w.steps;
    const slow = part >= 0 && part < 1;
    const next = w.next();
    // A step: look, change the lamp, then roll on and turn the drum
    const move = slow && !w.stopped ? smooth((part - 0.5) / 0.5) : 0;
    const change = slow && !w.stopped ? smooth((part - 0.3) / 0.16) : 0;
    const to = w.at + next.move * move;
    const was = at;
    at += (to - at) * (calm || (pace() < 12 && Math.abs(to - at) < 1.5) ? 1 : 1 - Math.exp(-dt * (quick || pace() > 12 ? 9 : 22)));
    rolled += Math.max(-0.5, Math.min(0.5, (at - was) * shared.uLamp.value));
    const rules = machine.code.split('_').length;
    const facing = w.stopped ? w.state : w.state + (next.state < 0 ? 0 : next.state - w.state) * smooth((part - 0.55) / 0.45) * (slow ? 1 : 0);
    if (pace() < 12 || calm) {
      // The nearest side of the drum with that rule on it
      const goal = facing + rules * Math.round((drum - facing) / rules);
      drum += (goal - drum) * (calm ? 1 : 1 - Math.exp(-dt * 14));
    } else drum += dt * 2.2;
    look += ((slow && !w.stopped ? 1 - smooth((part - 0.25) / 0.3) : 0.35) - look) * (calm ? 1 : 1 - Math.exp(-dt * 12));

    const touch = slow && !w.stopped ? smooth((part - 0.06) / 0.2) * (1 - smooth((part - 0.46) / 0.1)) : 0;
    reach += (touch - reach) * (calm || pace() < 4 ? 1 : 1 - Math.exp(-dt * 10));

    const wide = w.hi - w.lo + 1;
    let each = 1;
    while (wide + 6 > COLUMNS * each) each *= 2;
    // A short pattern lies round the start, and there the span is held still so that lamps can be followed from frame to frame
    const from = wide < 400 ? -COLUMNS / 2 : Math.floor(((w.lo + w.hi) / 2 - (each * COLUMNS) / 2) / each) * each;
    writeRow(w, { from, each }, COLUMNS, rowData);
    // The lamp being changed is part of the way there
    const lit = mix(next.lit, next.write, change), k = 2 * ((w.at - from) / each);
    if (each === 1 && !w.stopped) {
      rowData[k] = 255 * lit;
      rowData[k + 1] = mix(rowData[k + 1], 255 * next.write, change);
    }
    const close = !calm && wide < 400 && from === shared.uRowSpan.value.x;
    const warmed = close ? 1 - Math.exp(-dt * 9) : 1;
    for (let i = 0; i < rowData.length; i++) {
      filament[i] += (rowData[i] - filament[i]) * warmed;
      rowData[i] = Math.round(filament[i]);
    }
    row.needsUpdate = true;
    shared.uRowSpan.value.set(from, each, COLUMNS);
    // At speed its own lights settle to a steady glow instead of flickering
    shine += ((w.stopped ? next.lit : lit) - shine) * (calm || pace() < 4 ? 1 : 1 - Math.exp(-dt * 24 / pace()));
    shared.uNow.value = history.lineOf(Math.max(step, w.steps));
  };

  // ---- the eye
  const eye = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const [farEye, farAim, ahead] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const sway = { x: 0 };
  /** Look from `from` towards a bearing (0 is straight over the pattern, to the right is positive), tilted down by `down` */
  const facing = (from: THREE.Vector3, bearing: number, down: number, to: THREE.Vector3) => {
    ahead.set(Math.sin(bearing), -Math.tan(down), -Math.cos(bearing));
    to.copy(from).addScaledVector(ahead, 10);
  };
  const frame = (dt: number) => {
    const w = history.walker;
    const k = calm || dt === 0 ? 1 : 1 - Math.exp(-dt * 2.6);
    const lines = shared.uNow.value;
    const ease = (from: number, to: number) => Math.exp(mix(Math.log(from), Math.log(to), k));
    view.wide = ease(view.wide, Math.max(7, w.hi - w.lo + 1));
    view.deep = ease(view.deep, Math.max(1, machine.period ? Math.min(lines, 62) : lines));
    view.middle += ((w.lo + w.hi) / 2 - view.middle) * k;
    // How far out we stand: beside the machine at first, then high enough to see the whole pattern
    const out = Math.max(smooth((Math.log2(view.wide) - (upright() ? 2.9 : 3.4)) / 4.6), 0.62 * smooth((view.deep - 7) / 26));
    const lamp = Math.min(1, WIDTH / view.wide);
    /** The size of everything in the far view */
    const scale = Math.max(0.3, (view.wide * lamp) / WIDTH);
    shared.uLamp.value = lamp;
    shared.uLine.value = mix(DEPTH, (upright() ? 540 : 380) * scale, out) / Math.max(16, view.deep);
    shared.uFocus.value = mix(at, view.middle, smooth(out * 1.6));
    water.uDeep.value = near.uAge.value = Math.max(16, view.deep);
    water.uScale.value = mix(0.4, scale, out);
    const x = (at - shared.uFocus.value) * lamp;
    const grown = mix(1, upright() ? 4.6 : 2.3, out * smooth((scale - 0.3) / 0.7));

    sway.x += (Math.sin(clock * 0.09) - sway.x) * (calm ? 0 : 1 - Math.exp(-dt));
    // The opening looks along the row to the horizon, and then comes round to the front of the machine
    const round = calm || !first ? 1 : smooth((clock - TIMES.rules + 3.2) / 5);
    if (upright()) {
      eye.set(mix(x - 7.4, x - 0.35, round), mix(1.8, 1.75, round), mix(1.5, 6.4, round));
      facing(eye, mix(1.385, 0.055, round), mix(0.13, 0.14, round), aim);
      farEye.set(8 + 1.4 * sway.x, 52, 150).multiplyScalar(scale);
      facing(farEye, -0.10, 0.176, farAim);
    } else {
      eye.set(mix(x - 5.4, x - 1.35, round), mix(1.3, 1.55, round), mix(2.9, 5.1, round));
      facing(eye, mix(1.13, 0.40, round), mix(0.03, 0.115, round), aim);
      farEye.set(27 + 2.2 * sway.x, 35, 74).multiplyScalar(scale);
      facing(farEye, -0.33, 0.195, farAim);
    }
    eye.lerp(farEye, out);
    aim.lerp(farAim, out);
    camera.near = mix(0.05, 2, out * smooth(scale * 2 - 1));
    camera.updateProjectionMatrix();
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    const tall = Math.tan((camera.fov * Math.PI) / 360);
    water.uLens.value.set(tall * camera.aspect, tall);
    water.uPixel.value = (2 * tall) / stage.rows;
    near.uShow.value = smooth((lamp - 0.36) / 0.3);
    water.uWoven.value = 1 - smooth((lamp - 0.5) / 0.3);
    const lantern = 1 + (calm ? 0 : 0.05 * Math.sin(clock * 7.3) * Math.sin(clock * 3.1));
    water.uCart.value.set(x, -0.6 * grown, lantern * mix(1, 0.8, out), grown);
    cart.pose({ x, size: grown, rolled, drum, lit: shine, look, reach, lantern, far: out, beat: calm ? 0.4 : clock });
  };

  // ---- words
  const panel = createPanel(container, small, (i) => {
    if (!hung && chosen !== i && !history.ready) return;
    chosen = i;
    machine = MACHINES[i];
    if (!histories.has(i)) histories.set(i, make(i));
    history = histories.get(i)!;
    hung = false;
    strip();
    going = null;
    first = false;
    now = 0;
    [at, drum] = [0, 0];
    Object.assign(view, { wide: 7, deep: 1, middle: 0 });
    history.walker.stopped = false;
    cart.carry(machine.code);
    panel.mark(i);
    touched = spoken = clock;
    waitUntil = clock + 0.8;
    restedAt = 0;
    say(machine.about);
  });
  const tell = () => {
    const w = history.walker;
    if (machine.id === 'open' && now >= history.last) panel.tell(stillRunning(Math.floor(now / 1000) * 1000));
    else panel.tell(counted(machine.period ? Math.floor(now) : w.steps, w.ones, w.stopped));
  };

  let opened = false;
  const meteor = { next: 9 };
  stage.run((dt, time) => {
    clock = time;
    shared.uTime.value = calm ? 40 : clock;
    if (!history.ready) history.work(calm ? 40 : 6);
    if (history.known) hang();
    if (hung ? false : history.known && (!calm || history.ready)) {
      hung = true;
      history.seek(calm ? history.last : 0);
      if (calm) now = history.last;
    }
    if (!opened && (calm || clock > TIMES.stop + 1)) { opened = true; panel.show(); panel.mark(chosen); }
    if (hung && !calm) {
      if (going !== null) {
        // Glide there, faster the further it is
        const line = history.lineOf(now), left = Math.log((going + 1) / (line + 1));
        const next = Math.abs(left) < 0.004 ? going : (line + 1) * Math.exp(left * (1 - Math.exp(-dt * 7))) - 1;
        now = Math.min(history.stops ? history.last : Infinity, history.stepOf(next));
        if (next === going) { now = Math.round(now); going = null; }
        history.seek(shownStep());
      } else if (clock > waitUntil) advance(dt);
      else if (!history.walker.stopped) {
        // Held at a moment, it works on at walking pace
        now += dt * Math.max(1.2, view.wide / 9);
        now = Math.min(history.stops ? history.last : Infinity, now);
        if (clock < 3 && now > 0) now = 0;
        history.seek(shownStep());
      }
      if (history.walker.stopped && going === null) {
        restedAt ||= clock;
        // Left alone long enough, it begins again
        if (clock > TIMES.over && clock - Math.max(restedAt, touched) > (machine.pace === 'turns' ? 46 : 14)) { now = 0; restedAt = 0; first = false; history.seek(0); waitUntil = clock + 1; }
      } else restedAt = 0;
    }
    if (clock > meteor.next) {
      meteor.next = clock + 11 + 9 * Math.abs(Math.sin(clock * 12.9));
      shared.uMeteor.value.set(-0.55 + Math.sin(clock * 7.7) * 0.4, 0.36 + 0.09 * Math.sin(clock * 3.3), 0, -0.35);
    }
    if (!calm) shared.uMeteor.value.z += dt * 1.1;
    show(dt, hung && pace() > 5000);
    frame(calm ? 0 : dt);
    if (opened && hung) tell();
    if (!calm && clock > TIMES.over && clock - Math.max(touched, TIMES.over) > QUIET && clock - spoken > 13) {
      spoken = clock;
      const lines = machine.id === '5' ? ABOUT : [machine.about];
      say(about < lines.length ? lines[about] : INVITE);
      about = (about + 1) % (lines.length + 1);
    }
  }, () => {
    camera.fov = upright() ? 46 : 38;
    camera.updateProjectionMatrix();
  });

  const ray = new THREE.Raycaster();
  const ready = () => hung && (calm || clock > TIMES.stop);
  const settle = () => { touched = spoken = clock; waitUntil = clock + PATIENCE; restedAt = 0; };
  return {
    drag(dx, dy) {
      if (!ready()) return;
      settle();
      const line = going ?? history.lineOf(now);
      const last = history.stops || machine.pace === 'turns' ? history.lines : 760;
      // To the right and down pull the past towards you
      const by = -(dx + dy) / Math.min(size.w, 900);
      going = Math.max(0, Math.min(last, machine.pace === 'turns' ? (line + 3) * Math.exp(by * 3.2) - 3 : line + by * Math.min(last, 110) * 1.1));
      if (calm) { now = Math.floor(history.stepOf(going)); if (going === last) now = history.last; going = null; history.seek(shownStep()); }
    },
    tap(x, y) {
      if (!ready()) return;
      settle();
      ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
      const { origin, direction } = ray.ray;
      const line = shared.uNow.value + (direction.y < -0.01 ? (origin.z + (direction.z * origin.y) / -direction.y) / shared.uLine.value : 0);
      const w = history.walker;
      if (line > shared.uNow.value - 0.6 || line < 0) {
        const n = w.next();
        say(w.stopped ? ENDED : doing(w.state, n.lit, n.write, n.move, n.state));
        return;
      }
      const step = history.stepOf(Math.round(line));
      going = Math.round(line);
      if (calm) { now = step; going = null; history.seek(shownStep()); say(moment(step, w.ones)); return; }
      const steps = w.steps, back = now;
      // Count the lamps of that line now, and come back at once
      history.seek(step);
      say(moment(step, w.ones));
      history.seek(steps);
      now = back;
    },
    dispose() {
      panel.dispose();
      cart.dispose();
      strip();
      [blank, row, salt].forEach((t) => t.dispose());
      lamps.forEach((l) => l.geometry.dispose());
      stage.dispose();
    },
  };
}
