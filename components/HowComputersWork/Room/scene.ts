import * as THREE from 'three';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { adderChip, GATE_TICKS, PAD, padNet, type AdderChip, type Cell, type Transistor } from '@/lib/computers/adder-chip';
import { seeded } from '@/lib/computers/adders';
import { busValue } from '@/lib/computers/circuits';
import { LogicSim, type Logic } from '@/lib/computers/logic';
import { adderBoxes, DIE, floorPlan, PIT, reliefMap, TOP, upperBoxes } from './chip';
import { BOX_FRAGMENT, BOX_VERTEX, DIE_FRAGMENT, FLAT_VERTEX, GLOW_FRAGMENT, GROUND_FRAGMENT, TABLE_FRAGMENT } from './shaders';

const BITS = 4;
/** How long a gate takes in the picture, in seconds. Real ones take a few trillionths. */
const GATE = 0.55;
const TICK = GATE / GATE_TICKS;
/** The rest of the wait after a signal has crossed its wiring is the next gate making up its mind */
const SWIFT = GATE * 0.8;
/** The dive: when it starts, when it reaches the transistors, and when we see the whole adder */
const [DIVE, LAND, RISE, WHOLE] = [6.2, 14, 19, 23.4];
/** Sums for the opening: when, and which */
const SCRIPT: [number, number, number][] = [[12.4, 5, 2], [14.8, 6, 7], [17.2, 15, 0], [22.4, 15, 1]];
/** How steeply we look down at the adder, on a wide screen and on a tall one */
const STEEP = [0.84, 1.04];
/** From the middle of an answer to the number that says what it is worth */
const LABEL = 4.1;
const THICK = 900; // of the chip itself
const DIE_AT = [2500, 5400];

/** One copy of the circuit, working away on its own numbers */
class Adder {
  readonly sim: LogicSim;
  private asked = 0;       // the tick at which the numbers last changed
  private last = 0;        // the tick at which any signal last did
  private answered = 0;    // and a digit of the answer
  a = 0;
  b = 0;
  constructor(chip: AdderChip, private readonly nets: number[], private readonly answers: Set<number>, private readonly table: Float32Array, private readonly row: number, a: number, b: number) {
    this.sim = new LogicSim(chip.circuit);
    this.put(a, b, 0);
    this.sim.run();
    this.asked = this.last = this.sim.time;
    nets.forEach((k, i) => { const v = this.sim.values[k]; table.set([v, v, -1e3, 0], (row * nets.length + i) * 4); });
  }
  private put(a: number, b: number, at: number) {
    this.a = a;
    this.b = b;
    for (const [id, v] of Object.entries({ ...busValue('A', BITS, a), ...busValue('B', BITS, b) })) if (this.sim.get(id) !== v) this.sim.set(id, v as Logic, at);
  }
  add(a: number, b: number, now: number) {
    this.asked = this.last = this.answered = Math.max(this.sim.time, Math.floor(now / TICK)) + 1;
    this.put(a, b, this.asked);
  }
  /** Let the gates work until now. True when a signal changed. */
  advance(now: number): boolean {
    const until = Math.floor(now / TICK);
    let changed = false;
    while (this.sim.busy && this.sim.nextTime! <= until) {
      const at = this.sim.nextTime!;
      this.sim.run({ until: at });
      this.nets.forEach((k, i) => {
        const o = (this.row * this.nets.length + i) * 4;
        const v = this.sim.values[k];
        if (this.table[o] === v) return;
        this.table[o + 1] = this.table[o];
        this.table[o] = v;
        this.table[o + 2] = at * TICK;
        this.last = at;
        if (this.answers.has(k)) this.answered = at;
        changed = true;
      });
    }
    return changed;
  }
  ready(now: number) { return !this.sim.busy && now > this.last * TICK + SWIFT; }
  /** How many gates one after another it took */
  get steps() { return Math.round((this.answered - this.asked) / GATE_TICKS); }
}

const PLACES = ['ones', 'twos', 'fours', 'eights'];
const RULE = { AND: 'gives 1 only when both of its inputs are 1', OR: 'gives 1 when either of its inputs is 1', XOR: 'gives 1 when its two inputs differ' };
const NAME = { AND: 'an AND gate', OR: 'an OR gate', XOR: 'an exclusive OR gate' };

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, { calm, bloom: { strength: 0.24, radius: 0.6, threshold: 0.7 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, samples: 4, glow: 0.12 });
  if (!stage) return null;
  const { renderer, scene, camera } = stage;

  // ---- the circuit, and copies of it all round
  const chip = adderChip(BITS);
  const gates = chip.circuit.gates;
  const nets = gates.filter((g) => g.kind !== 'OUTPUT' && g.kind !== 'CONST0').map((g) => g.id); // ground is always 0
  const netAt = nets.map((id) => gates.findIndex((g) => g.id === id));
  const answers = new Set(chip.pads.filter((p) => p.id[0] === 'S').map((p) => gates.findIndex((g) => g.id === padNet(p.id, BITS))));
  const middle = (Math.max(...chip.pads.map((p) => p.y)) + Math.min(...chip.pads.map((p) => p.y))) / 2;
  const [columns, rows] = small ? [1, 2] : [2, 2];
  const places: [number, number][] = [[0, 0]];
  for (let j = -rows; j <= rows; j++) for (let i = -columns; i <= columns; i++) if (i || j) places.push([i * chip.width, j * chip.height]);
  const table = new Float32Array(nets.length * places.length * 4);
  const signals = new THREE.DataTexture(table, nets.length, places.length, THREE.RGBAFormat, THREE.FloatType);
  const rand = seeded(23);
  const number = () => Math.floor(rand() * 16);
  const adders = places.map((_, k) => new Adder(chip, netAt, answers, table, k, k ? number() : calm ? 13 : 0, k ? number() : calm ? 7 : 0));
  signals.needsUpdate = true;
  const main = adders[0];

  // ---- what the shaders share
  const wells = chip.shapes.filter((s) => s.layer === 'well');
  const relief = reliefMap(chip, small ? 1536 : 2560);
  const plan = floorPlan();
  const glowSize = [chip.width * 1.5, chip.height * 1.7];
  const glow = new THREE.WebGLRenderTarget(1024, Math.round((1024 * glowSize[1]) / glowSize[0]), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const shared = {
    uEye: { value: camera.position }, uSun: { value: new THREE.Vector3(0, 0.5, 0.8) },
    uNets: { value: signals }, uSwift: { value: SWIFT }, uNow: { value: 0 },
    uRelief: { value: relief.colour }, uTall: { value: relief.height }, uGlow: { value: glow.texture }, uGlowBox: { value: new THREE.Vector4(0, middle, 1 / glowSize[0], 1 / glowSize[1]) },
    uCell: { value: new THREE.Vector2(chip.width, chip.height) }, uPool: { value: new THREE.Vector4(0, middle, 60, 0.1) },
    uMiddle: { value: new THREE.Vector2(0, middle) }, uWell: { value: new THREE.Vector4(...wells.flatMap((w) => [w.y0, w.y1])) },
    uTurn: { value: 0 }, uPick: { value: new THREE.Vector4() }, uPicked: { value: 0 },
    uPlan: { value: plan }, uDie: { value: new THREE.Vector4(DIE_AT[0], DIE_AT[1], DIE.x, DIE.y) }, uHole: { value: new THREE.Vector2() }, uDrop: { value: THICK },
    uModel: { value: new THREE.Vector2((columns + 0.5) * chip.width, (rows + 0.5) * chip.height) },
  };
  const material = (vertexShader: string, fragmentShader: string) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: shared });
  const boxes = adderBoxes(chip, nets);
  const copies = (fragment: string, group: THREE.Object3D, count: number) => places.slice(0, count).map(([x, y], k) => {
    const m = new THREE.ShaderMaterial({ vertexShader: BOX_VERTEX, fragmentShader: fragment, uniforms: { ...shared, uShift: { value: new THREE.Vector2(x, y) }, uTile: { value: k } } });
    const mesh = new THREE.Mesh(boxes, m);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  });
  const circuit = new THREE.Group();
  copies(BOX_FRAGMENT, circuit, places.length);
  const lights = new THREE.Scene();
  copies(GLOW_FRAGMENT, lights, places.length);
  const over = new THREE.OrthographicCamera(-glowSize[0] / 2, glowSize[0] / 2, glowSize[1] / 2, -glowSize[1] / 2, 1, 40);
  over.position.set(0, middle, 20);

  const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  const wide = PIT[3];
  const ground = new THREE.Mesh(plane(2 * wide.x + 900, 2 * wide.y + 900), material(FLAT_VERTEX, GROUND_FRAGMENT));
  const upper = new THREE.Mesh(upperBoxes(), new THREE.ShaderMaterial({ vertexShader: BOX_VERTEX, fragmentShader: BOX_FRAGMENT, uniforms: { ...shared, uShift: { value: new THREE.Vector2() }, uTile: { value: 0 } } }));
  const slab = new THREE.BoxGeometry(2 * DIE.x, 2 * DIE.y, THICK).translate(DIE_AT[0], DIE_AT[1], TOP - THICK / 2);
  const die = new THREE.Mesh(slab, material(FLAT_VERTEX, DIE_FRAGMENT));
  const bench = new THREE.Mesh(plane(3e5, 3e5).translate(0, 0, TOP - THICK), material(FLAT_VERTEX, TABLE_FRAGMENT));
  scene.add(circuit, ground, upper, die, bench);
  for (const m of [ground, upper, die, bench]) m.frustumCulled = false;

  // ---- words: the sum, and a button for each bit for those who use keys
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  const dim = (size: string, at: string, most: number) => `radial-gradient(${size} at 50% ${at},rgb(4 5 12/${most}),rgb(4 5 12/${most * 0.9}) 40%,rgb(4 5 12/${most * 0.62}) 62%,rgb(4 5 12/${most * 0.25}) 82%,transparent)`;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(32rem,86vw) 9rem', 'max(8.3rem,calc(7.5svh + 4rem))', 0.78)},${dim('min(15rem,70vw) 5rem', 'calc(100% - 3.6rem)', 0.93)}`;
  const answer = document.createElement('div');
  answer.style.cssText = 'position:absolute;left:0;right:0;bottom:4.2rem;text-align:center;pointer-events:none;font:italic 1.25rem/1.4 Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(255 255 255/.85);text-shadow:0 0 6px rgb(4 5 12),0 0 14px rgb(4 5 12);transition:opacity 1.2s;opacity:0';
  container.append(shade, answer);
  const inputs = chip.pads.filter((p) => p.id[0] !== 'S');
  const keys = [...inputs].sort((p, q) => (p.id[0] === q.id[0] ? Number(q.id[1]) - Number(p.id[1]) : p.id < q.id ? -1 : 1)).map((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'position:absolute;width:2.6rem;height:2.6rem;margin:-1.3rem;border-radius:8px;background:none;border:0;pointer-events:none;outline-color:rgb(255 255 255/.8)';
    b.addEventListener('keydown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); flip(p.id); });
    container.append(b);
    return { b, p };
  });

  // What each column is worth, beside its answer
  const worth = chip.pads.filter((p) => p.id[0] === 'S').map((p) => {
    const label = document.createElement('div');
    label.setAttribute('aria-hidden', 'true');
    label.textContent = String(2 ** Number(p.id[1]));
    label.style.cssText = 'position:absolute;width:3rem;margin:-.7rem -1.5rem;text-align:center;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;font-variant-numeric:lining-nums;color:rgb(255 255 255/.55);text-shadow:0 0 6px rgb(4 5 12);transition:opacity .8s;opacity:0';
    container.append(label);
    return { label, p };
  });

  let now = calm ? 1e3 : 0;
  let rushing = false;     // a tap during the opening hurries it along
  let ahead = 0;           // and by how much, so far
  let hintAt = Infinity;   // when to go back to saying what you can do
  let nextAt = calm ? Infinity : 36; // when it next adds two numbers by itself
  let step = calm ? SCRIPT.length : 0;
  let told: string | null = null; // what to say when the sum is ready
  const HINT = 'Tap a 0 or a 1 to change the numbers. Tap a gate or a transistor to see what it does. Drag to move the light.';
  const words = (line: string, seconds = 12) => { say(line); hintAt = now + seconds; };
  /** What the pads show, and only when it is ready */
  const write = () => {
    const text = `${main.a} + ${main.b} = ${calm || main.ready(now) ? main.a + main.b : '…'}`;
    if (answer.textContent !== text) {
      answer.textContent = text;
      for (const { b, p } of keys) {
        const place = Number(p.id[1]);
        const bit = ((p.id[0] === 'A' ? main.a : main.b) >> place) & 1;
        b.setAttribute('aria-label', `${p.id[0] === 'A' ? 'First' : 'Second'} number, ${PLACES[place]}: ${bit}. Press to change it.`);
      }
    }
  };
  const settle = () => { for (;;) { if (!main.sim.busy) break; main.advance(1e9); } for (let i = 0; i < nets.length; i++) { table[i * 4 + 1] = table[i * 4]; table[i * 4 + 2] = -1e3; } };
  const flip = (id: string) => {
    const place = Number(id[1]);
    const bit = 1 << place;
    let [a, b] = [main.a, main.b];
    if (id[0] === 'A') a ^= bit; else b ^= bit;
    const on = ((id[0] === 'A' ? a : b) & bit) > 0;
    main.add(a, b, now);
    if (calm) settle();
    signals.needsUpdate = true;
    pick.wanted = 0;
    nextAt = now + 30;
    step = SCRIPT.length;
    const did = `You changed the ${PLACES[place]} bit of the ${id[0] === 'A' ? 'first' : 'second'} number to ${on ? 1 : 0}.`;
    if (calm) words(`${did} Now ${a} + ${b} = ${a + b}.`);
    else { words(`${did} The change is passing through the gates.`, 14); told = ''; }
  };

  // ---- where you look from
  const view = { turn: 0, lift: 0, turning: 0, lifting: 0 };
  const pick = { x: 0, y: 0, zoom: 0.42, wanted: 0, at: 0, until: 0 };
  const at = new THREE.Vector3();
  let away = 1; // how far the eye is from what it looks at
  let far = 120;     // how far back to stand to see all of the adder
  let aim = [0, middle]; // and where to look
  let upright = false;
  const place = (clock: number, dt: number) => {
    const t = calm ? 1e3 : clock;
    const down = smooth((t - DIVE) / (LAND - DIVE));
    const rise = smooth((t - RISE) / (WHOLE - RISE));
    const start = upright ? 78000 : 54500;
    const close = upright ? 40 : 34;
    // Halving the distance takes the same time all the way down
    let dist = Math.exp(Math.log(start) + (Math.log(close) - Math.log(start)) * down) * (1 - 0.05 * smooth(t / DIVE) * (1 - down));
    const k = Math.min(1, Math.max(0, (dist - close) / (start - close)));
    dist *= Math.pow((far * (1 + (calm ? 0 : 0.035 * Math.sin(Math.max(0, t - WHOLE) * 0.13)))) / close, rise);
    pick.at += (pick.wanted - pick.at) * Math.min(1, calm ? 1 : dt * 2.6);
    dist *= Math.pow(pick.zoom, pick.at);
    // First the middle of the chip, then the ones column, then all of it
    const from = chip.cells.find((c) => c.id === 'fa0_p')!;
    const [cx, cy] = [(from.x0 + from.x1) / 2, (from.y0 + from.y1) / 2 - 3];
    let [x, y] = [cx + (aim[0] - cx) * rise, cy + (aim[1] - cy) * rise];
    x += (pick.x - x) * pick.at;
    y += (pick.y - y) * pick.at;
    x += (DIE_AT[0] - x) * k;
    y += (DIE_AT[1] + (upright ? 0 : 1900) - y) * k;
    const drift = calm ? 0 : 1;
    const base = upright ? Math.PI / 2 : 0;
    // The adder turns to face us on the way down
    const turn = base + view.turn + (0.52 - 0.02 * t * (1 - down)) * (1 - down) * (upright ? 0.5 : 1) + 0.30 * down * (1 - rise) + drift * 0.05 * Math.sin(t * 0.17) * rise;
    const steep = STEEP[+upright];
    const lift = Math.min(1.35, Math.max(0.55, (0.70 + (0.86 - 0.70) * down + 0.25 * Math.sin(Math.PI * down) + (steep - 0.86) * rise + view.lift * Math.max(rise, 0.3) + drift * 0.02 * Math.sin(t * 0.23) * rise)));
    camera.position.set(x + dist * Math.cos(lift) * Math.sin(turn), y - dist * Math.cos(lift) * Math.cos(turn), dist * Math.sin(lift) + TOP * k);
    camera.up.set(0, 0, 1);
    camera.lookAt(x, y, TOP * k);
    camera.near = Math.max(1, dist * 0.06);
    camera.far = dist * 7 + 3000;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    away = dist;
    // The pit opens as we come near
    const open = smooth((9000 - dist) / 5500);
    shared.uHole.value.set(wide.x * open, wide.y * open);
    upper.visible = ground.visible = circuit.visible = dist < 9000;
    const p = shared.uPool.value;
    p.set(x, y, 40 + 34 * rise + 5e3 * k + dist * 0.25 * (1 - rise), 0.10);
    // The lamp stands across the circuit from us, so that metal shines in our direction
    const swing = calm ? 0.12 : 0.16 * Math.sin(t * 0.21 + 0.6) + (1 - down) * (0.30 * Math.sin(t * 0.33) - 0.1);
    const la = turn + Math.PI - view.turn * 2.1 + swing;
    const lh = Math.min(1.45, Math.max(0.35, lift - view.lift * 1.9 + (calm ? 0.06 : 0.10 * Math.sin(t * 0.13)) - 0.30 * (1 - down)));
    shared.uSun.value.set(Math.cos(lh) * Math.sin(la), -Math.cos(lh) * Math.cos(la), Math.sin(lh)).normalize();
  };

  stage.run((dt, ran) => {
    if (rushing && now < SCRIPT[3][0] - 0.4) ahead += dt * 6; else rushing = false;
    const clock = ran + ahead;
    now = clock;
    if (!calm) {
      while (step < SCRIPT.length && clock >= SCRIPT[step][0]) { main.add(SCRIPT[step][1], SCRIPT[step][2], clock); step++; }
      if (clock > nextAt) { nextAt = clock + 9.5; main.add(number(), number(), clock); }
      if (clock > LAND) adders.forEach((a, k) => { if (k && a.ready(clock) && rand() < dt * 0.22) a.add(number(), number(), clock); });
      let moved = false;
      for (const a of adders) if (a.advance(clock)) moved = true;
      if (moved) signals.needsUpdate = true;
      if (told === '' && main.ready(clock)) {
        told = null;
        const n = main.steps;
        words(n > 0 ? `${main.a} + ${main.b} = ${main.a + main.b}. The answer was ready after ${n} gate delay${n === 1 ? '' : 's'}.` : `${main.a} + ${main.b} = ${main.a + main.b}.`, 9);
      }
      if (pick.wanted && clock > pick.until) pick.wanted = 0;
      if (clock > hintAt) { hintAt = Infinity; say(HINT); }
    }
    answer.style.opacity = calm || clock > SCRIPT[3][0] ? '1' : '0';
    write();
    view.turn = Math.min(0.75, Math.max(-0.75, view.turn + view.turning * dt));
    view.lift = Math.min(0.32, Math.max(-0.35, view.lift + view.lifting * dt));
    view.turning *= Math.exp(-dt * 3.2);
    view.lifting *= Math.exp(-dt * 3.2);
    shared.uNow.value = clock;
    place(clock, dt);
    shared.uPicked.value = smooth(pick.at) * 0.85;
    const follow = (e: HTMLElement, x: number, y: number) => {
      at.set(x, y, 6).project(camera);
      e.style.left = `${(at.x + 1) * 50}%`;
      e.style.top = `${(1 - at.y) * 50}%`;
    };
    for (const { b, p } of keys) follow(b, p.x, p.y);
    for (const { label, p } of worth) {
      follow(label, p.x, p.y - LABEL);
      label.style.opacity = calm || (clock > SCRIPT[3][0] + 1 && !pick.wanted) ? '1' : '0';
    }
    if (circuit.visible) {
      renderer.setRenderTarget(glow);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(lights, over);
      renderer.setRenderTarget(null);
    }
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    upright = aspect < 0.85;
    camera.fov = upright ? 46 : 30;
    shared.uTurn.value = upright ? 1 : 0;
    // Step back and to the side until all the pads are where there is room for them
    const [low, high, half] = upright ? [-0.70, 0.40, 0.92] : [-0.72, 0.35, 0.94];
    const trial = new THREE.PerspectiveCamera(camera.fov, aspect, 1, 1000);
    trial.up.set(0, 0, 1);
    aim = [0, middle];
    far = 120;
    const lift = STEEP[+upright];
    for (let k = 0; k < 30; k++) {
      const back = far * Math.cos(lift);
      trial.position.set(aim[0] + (upright ? back : 0), aim[1] - (upright ? 0 : back), far * Math.sin(lift));
      trial.lookAt(aim[0], aim[1], 0);
      trial.updateMatrixWorld();
      const seen = chip.pads.flatMap((p) => [p.id[0] === 'S' ? -LABEL - 0.8 : -PAD, PAD].map((d) => at.set(p.x + Math.max(d, -PAD), p.y + d, 5).project(trial).clone()));
      const [x0, x1, y0, y1] = [Math.min(...seen.map((v) => v.x)), Math.max(...seen.map((v) => v.x)), Math.min(...seen.map((v) => v.y)), Math.max(...seen.map((v) => v.y))];
      const tan = Math.tan((camera.fov * Math.PI) / 360) * far;
      const [across, up] = [((x0 + x1) / 2) * tan * aspect, ((y0 + y1 - low - high) / 2) * tan / Math.sin(lift)];
      if (upright) { aim[1] += across * 0.7; aim[0] -= up * 0.7; } else { aim[0] += across * 0.7; aim[1] += up * 0.7; }
      far *= Math.pow(Math.max((x1 - x0) / (2 * half), (y1 - y0) / (high - low)), 0.7);
    }
  });

  const ray = new THREE.Raycaster();
  const under = (x: number, y: number, z: number) => {
    ray.setFromCamera(new THREE.Vector2((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    const s = (z - o.z) / d.z;
    return [o.x + d.x * s, o.y + d.y * s];
  };
  const value = (net: string) => main.sim.get(net);
  const show = (x: number, y: number, zoom: number, box: [number, number, number, number]) => {
    Object.assign(pick, { x, y, zoom, wanted: 1, until: now + 12 });
    shared.uPick.value.set(...box);
    if (!calm) nextAt = Math.max(nextAt, now + 16);
  };
  const tellGate = (c: Cell) => {
    show((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, 0.42, [c.x0, c.y0 - 2, c.x1, c.y1 + 2]);
    const [a, b] = c.inputs.map(value);
    words(`This is ${NAME[c.kind]}. It ${RULE[c.kind]}. Its inputs are ${a} and ${b}, so it gives ${value(c.id)}.`);
  };
  const tellTransistor = (t: Transistor) => {
    show(t.x, t.y, 0.24, [t.x - 0.6, t.y - 2, t.x + 0.6, t.y + 2]);
    const v = value(t.gate);
    const on = v === (t.type === 'n' ? 1 : 0);
    words(`This transistor is a switch that closes when its wire is ${t.type === 'n' ? 1 : 0}. The wire is ${v} now, so the switch is ${on ? 'closed and lets current through' : 'open'}.`);
  };

  return {
    drag(dx, dy) {
      const [x, y] = [-dx * 0.0022, dy * 0.0018];
      view.turn = Math.min(0.75, Math.max(-0.75, view.turn + x));
      view.lift = Math.min(0.32, Math.max(-0.35, view.lift + y));
      if (!calm) { view.turning = x * 16; view.lifting = y * 16; }
    },
    tap(x, y) {
      if (!calm && now < WHOLE - 1) { rushing = true; return; }
      // A pad, if the finger is on or near one
      const [px, py] = under(x, y, 6.8);
      const pixels = stage.size.h / (2 * Math.tan((camera.fov * Math.PI) / 360) * away);
      const reach = Math.max(PAD, 27 / pixels);
      const from = (p: { x: number; y: number }) => Math.max(Math.abs(p.x - px), Math.abs(p.y - py));
      const pad = chip.pads.reduce((best, p) => (from(p) < from(best) ? p : best));
      if (from(pad) < reach) {
        if (pad.id[0] !== 'S') { flip(pad.id); return; }
        const n = Number(pad.id[1]);
        words(`This is the ${[...PLACES, 'sixteens'][n]} bit of the answer. It is ${value(padNet(pad.id, BITS))}, and it is worth ${2 ** n} when it is 1.`);
        return;
      }
      const [gx, gy] = under(x, y, 1.5);
      const gap = (c: Cell) => Math.hypot(Math.max(c.x0 - gx, 0, gx - c.x1), Math.max(c.y0 - gy, 0, gy - c.y1));
      const cell = chip.cells.reduce((best, c) => (gap(c) < gap(best) ? c : best));
      if (gap(cell) > 14) { pick.wanted = 0; words(HINT, 1e3); return; }
      const [sx, sy] = under(x, y, 0.3);
      const near = chip.transistors.filter((t) => t.cell === cell.id).find((t) => Math.abs(t.x - sx) < 0.6 && Math.abs(t.y - sy) < 2);
      if (near) tellTransistor(near); else tellGate(cell);
    },
    dispose() {
      shade.remove();
      answer.remove();
      for (const { b } of keys) b.remove();
      for (const { label } of worth) label.remove();
      disposeObject3D(lights);
      for (const t of [signals, relief.colour, relief.height, plan, glow]) t.dispose();
      stage.dispose();
    },
  };
}
