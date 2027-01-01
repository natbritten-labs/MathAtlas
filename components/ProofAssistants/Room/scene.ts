import * as THREE from 'three';
import { createStage, type Room, type RoomOptions, smooth } from '@/components/shared/room/stage';
import { type Library, libraryAtHand, loadLibrary, reach, total } from '@/lib/proof-assistants/mathlib';
import { arrange, chance, RADIUS, type Shelves } from '@/lib/proof-assistants/shelves';
import { bookShape, buildHall, buildIronwork, EYE, lampPlaces, shelfHeight, STOREY, TOP } from './hall';
import { createLights, createMaps } from './lights';
import { createPanel } from './panel';
import {
  BOOK_FRAGMENT, BOOK_VERTEX, DUST_FRAGMENT, DUST_VERTEX, FLOOR_FRAGMENT, FLOOR_VERTEX, GROW, HALL_FRAGMENT, HALL_VERTEX, IRON_FRAGMENT, IRON_VERTEX, LAMP_FRAGMENT, LAMP_VERTEX,
  SHAFT_FRAGMENT, SHAFT_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX, WINDOW_FRAGMENT, WINDOW_VERTEX,
} from './shaders';
import { describe, famous, FIRST_BOOK, GROUND, INVITE, LAST, type Mode, PLAIN, PYTHAGORAS, TIMES } from './words';

/** Leathers, one for each subject, in linear light */
const LEATHERS = [[0.016, 0.052, 0.135], [0.185, 0.020, 0.022], [0.34, 0.165, 0.040], [0.095, 0.022, 0.085], [0.018, 0.092, 0.050], [0.022, 0.092, 0.110], [0.27, 0.070, 0.022], [0.19, 0.115, 0.062]];

/** Where the eye is: how far along a line through the axis, which way that line points, how high; and which way it looks from there */
interface View { phi: number; rho: number; y: number; turn: number; pitch: number; fov: number }
const mix = (a: View, b: View, t: number): View => ({
  phi: a.phi + (b.phi - a.phi) * t, rho: a.rho + (b.rho - a.rho) * t, y: a.y + (b.y - a.y) * t,
  turn: a.turn + (b.turn - a.turn) * t, pitch: a.pitch + (b.pitch - a.pitch) * t, fov: a.fov + (b.fov - a.fov) * t,
});
const near = (angle: number, to: number) => angle + 2 * Math.PI * Math.round((to - angle) / (2 * Math.PI));

function titles(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 1024);
  [['PYTHAGORAS', 82], ['ORDER', 118]].forEach(([word, size], k) => {
    const x = 512 * k;
    g.fillStyle = '#0f0';
    g.fillRect(x + 66, 300, 380, 168);
    g.strokeStyle = '#ff0';
    g.lineWidth = 5;
    g.strokeRect(x + 78, 312, 356, 144);
    g.fillStyle = '#ff0';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `600 ${size}px Georgia, serif`;
    g.fillText(word as string, x + 256, 388, 316);
    // An ornament in each of the other panels
    for (const y of [150, 640, 880]) {
      g.save();
      g.translate(x + 256, y);
      g.strokeStyle = g.fillStyle = '#f00';
      g.lineWidth = 7;
      if (k === 0) {
        // A right-angled triangle with the squares on its sides, on the tail panel; stars elsewhere
        if (y === 640) {
          const [a, b, s] = [3, 4, 17];
          g.translate(-14, 22);
          g.strokeRect(0, 0, b * s, b * s * 0.98);
          g.strokeRect(-a * s, -a * s, a * s, a * s);
          g.beginPath(); g.moveTo(0, -a * s); g.lineTo(b * s, 0); g.lineTo((b + a) * s, -b * s); g.lineTo(a * s, -(a + b) * s); g.closePath(); g.stroke();
        } else for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -44, 11, 34, 0, 0, 7); g.fill(); }
      } else for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(0, i * 26, 8 + 3 * (i + 2), 0, 7); g.fill(); }
      g.restore();
    }
  });
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  return t;
}

/** Room for the names of the books beside the first one: three across, each four times as long as it is high */
const NAMES = 36;
function nameSheet(small: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = small ? 1024 : 2048;
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  const words = (part: string) => part.replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  return {
    texture,
    /** The last two parts of each file's name: the smaller above the larger */
    write(files: string[]) {
      const g = canvas.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#000';
      g.fillRect(0, 0, canvas.width, canvas.width);
      g.scale(canvas.width / 2048, canvas.width / 2048);
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      files.forEach((file, k) => {
        const [x, y] = [640 * (k % 3) + 320, 160 * Math.floor(k / 3)];
        const parts = file.split('.');
        g.font = '600 66px Georgia, serif';
        g.fillText(words(parts[parts.length - 1]), x, y + 104, 600);
        g.font = '38px Georgia, serif';
        g.fillText(words(parts[parts.length - 2] ?? '').toUpperCase(), x, y + 42, 560);
      });
      texture.needsUpdate = true;
    },
  };
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > 1.1 * container.clientWidth;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.45, threshold: 0.7 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, samples: 4, glow: 0.12,
  });
  if (!stage) return null;
  const { camera, scene, size, renderer } = stage;
  renderer.setClearColor(0x000000);

  // ---- the hall, which stands before its books arrive
  const maps = createMaps();
  const gilt = titles();
  const names = nameSheet(small);
  const shared = {
    uSpill: { value: maps.spill }, uExact: { value: maps.exact }, uLeathers: { value: maps.leathers }, uTitles: { value: gilt }, uNames: { value: names.texture },
    uDay: { value: 1 }, uLamps: { value: 1 }, uQuiet: { value: 1 }, uTime: { value: 0 }, uArrive: { value: 1 }, uAspect: { value: 1 }, uRows: { value: 900 },
    uSunFrom: { value: new THREE.Vector3() }, uSunTo: { value: new THREE.Vector3() }, uGrow: { value: 0 }, uFade: { value: 1 }, uClose: { value: 0.3 },
  };
  const material = (vertexShader: string, fragmentShader: string, more: Partial<THREE.ShaderMaterialParameters> = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: shared, ...more });
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const add = (geometry: THREE.BufferGeometry, m: THREE.Material, order = 0) => {
    const mesh = new THREE.Mesh(geometry, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  add(buildHall(small), material(HALL_VERTEX, HALL_FRAGMENT, { side: THREE.DoubleSide }), 1);
  add(new THREE.CircleGeometry(RADIUS, 96).rotateX(-Math.PI / 2), material(FLOOR_VERTEX, FLOOR_FRAGMENT), 2);
  add(new THREE.CircleGeometry(EYE.r, 72).rotateX(Math.PI / 2).translate(0, EYE.y, 0), material(WINDOW_VERTEX, WINDOW_FRAGMENT, { side: THREE.DoubleSide }), 2);
  add(buildIronwork(small), material(IRON_VERTEX, IRON_FRAGMENT, { side: THREE.DoubleSide, transparent: true, depthWrite: false }), 4);
  add(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), material(SHAFT_VERTEX, SHAFT_FRAGMENT, { ...glow, side: THREE.DoubleSide }), 5);
  {
    const motes = new Float32Array(4 * (small ? 160 : 420)).map((_, i) => chance(`mote ${i}`));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((motes.length / 4) * 3), 3));
    g.setAttribute('aMote', new THREE.BufferAttribute(motes, 4));
    const dust = new THREE.Points(g, material(DUST_VERTEX, DUST_FRAGMENT, glow));
    dust.frustumCulled = false;
    dust.renderOrder = 6;
    scene.add(dust);
  }
  {
    // A brass arm out from the pillar, a cap, a shade that is open below, and the bulb in it
    const parts: [THREE.BufferGeometry, number][] = [
      [new THREE.CylinderGeometry(0.010, 0.010, 0.3, 10).rotateZ(Math.PI / 2).translate(0.15, 0.125, 0), 0],
      [new THREE.CylinderGeometry(0.014, 0.042, 0.055, 18).translate(0, 0.093, 0), 0],
      [new THREE.CylinderGeometry(0.040, 0.105, 0.105, 28, 1, true).translate(0, 0.020, 0), 1],
      [new THREE.TorusGeometry(0.105, 0.005, 6, 28).rotateX(Math.PI / 2).translate(0, -0.032, 0), 0],
      [new THREE.SphereGeometry(0.030, 14, 10).translate(0, -0.006, 0), 2],
    ];
    const g = new THREE.InstancedBufferGeometry();
    const [p, n, part, index]: [number[], number[], number[], number[]] = [[], [], [], []];
    for (const [shape, kind] of parts) {
      const base = p.length / 3;
      p.push(...shape.attributes.position.array);
      n.push(...shape.attributes.normal.array);
      for (let i = 0; i < shape.attributes.position.count; i++) part.push(kind);
      for (const i of shape.index!.array) index.push(base + i);
      shape.dispose();
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
    g.setIndex(index);
    const places = lampPlaces();
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(places.flatMap((q) => q.toArray())), 3));
    g.instanceCount = places.length;
    add(g, material(LAMP_VERTEX, LAMP_FRAGMENT, { side: THREE.DoubleSide }), 1);
  }

  // ---- the books
  const shape = bookShape(small);
  const leather = material(BOOK_VERTEX, BOOK_FRAGMENT, { defines: { TITLES: 1 }, side: THREE.DoubleSide });
  const wall = add(shape, leather, 0);
  let state = new THREE.InstancedBufferAttribute(new Float32Array(2), 2);
  const stock = (n: number, one: (i: number) => { ring: number; x: number; y: number; turn: number; thick: number; tall: number; name: string; subject: number; sign?: number }) => {
    const [place, sizes, look] = [new Float32Array(4 * n), new Float32Array(3 * n), new Float32Array(4 * n)];
    const colours = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      const b = one(i);
      const own = chance(`${b.name} own`);
      const set = chance(`${b.name.slice(0, Math.max(0, b.name.lastIndexOf('.')))} set`);
      place.set([b.x / RADIUS, shelfHeight(b.ring) + b.y, b.turn, 0.02 + 0.10 * own * own], 4 * i);
      sizes.set([b.thick * 0.985, b.tall, 0.5], 3 * i);
      const strong = (0.55 + 0.75 * set) * (0.82 + 0.36 * own);
      const base = LEATHERS[b.subject];
      const grey = (base[0] + base[1] + base[2]) / 3;
      const c = base.map((v) => (v + (grey - v) * 0.22 * chance(`${b.name} age`)) * strong);
      colours.set(c, 3 * i);
      look.set([...c, b.name === PYTHAGORAS ? 2 : b.name === PLAIN ? 3 : b.sign !== undefined && b.sign >= 0 ? 4 + b.sign + 0.05 + 0.9 * own : own * 0.999], 4 * i);
    }
    // Each time a geometry of its own: the renderer remembers how many copies the first one had
    const stocked = new THREE.InstancedBufferGeometry();
    for (const name of ['position', 'normal', 'aFace']) stocked.setAttribute(name, shape.attributes[name]);
    stocked.setIndex(shape.index);
    stocked.setAttribute('aPlace', new THREE.InstancedBufferAttribute(place, 4));
    stocked.setAttribute('aSize', new THREE.InstancedBufferAttribute(sizes, 3));
    stocked.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 4));
    state = new THREE.InstancedBufferAttribute(new Float32Array(2 * n), 2).setUsage(THREE.DynamicDrawUsage);
    stocked.setAttribute('aState', state);
    stocked.instanceCount = n;
    wall.geometry.dispose();
    wall.geometry = stocked;
    return colours;
  };
  stock(1, () => ({ ...FIRST_BOOK, turn: 0, name: PYTHAGORAS, subject: 4 }));

  let lib: Library | null = null;
  let shelves: Shelves | null = null;
  let lights: ReturnType<typeof createLights> | null = null;
  let clock = 0;
  let gone = false;
  let cameAt = -1e3;
  let last = -1; // the theorem that stays lit at the end
  const angleOf = (i: number) => shelves!.x[i] / RADIUS;
  const heightOf = (i: number) => shelfHeight(shelves!.ring[i]) + shelves!.y[i];
  const pointOf = (i: number, r = RADIUS) => new THREE.Vector3(r * Math.cos(angleOf(i)), heightOf(i), r * Math.sin(angleOf(i)));
  const arrive = (got: Library) => {
    if (gone) return;
    lib = got;
    const s = shelves = arrange(got);
    // The books that can be seen beside the first one in the opening
    const first = got.names.indexOf(PYTHAGORAS);
    const away = (i: number) => Math.hypot(s.x[i] - s.x[first], 0.6 * (s.ring[i] - FIRST_BOOK.ring));
    const beside = got.names.map((_, i) => i).filter((i) => i !== first && s.turn[i] < 1 && s.ring[i] <= FIRST_BOOK.ring && s.ring[i] >= FIRST_BOOK.ring - 1)
      .sort((a, b) => away(a) - away(b)).slice(0, NAMES);
    names.write(beside.map((i) => got.names[i]));
    const signs = new Map(beside.map((i, k) => [i, k]));
    const colours = stock(got.names.length, (i) => ({
      sign: signs.get(i),
      ring: s.ring[i], x: s.x[i], y: s.y[i], turn: s.turn[i], thick: s.thick[i], tall: s.tall[i], name: got.names[i], subject: s.subject[i],
    }));
    lights = createLights(s, colours, maps, state);
    cameAt = clock;
    panel.offer(famous(got));
    last = famous(got).find((t) => t.n === LAST)!.file;
    rest = across(s.x[last] / RADIUS, HOME);
    sun.copy(home());
    if (calm) finish();
  };

  // ---- where the eye goes
  const hero = FIRST_BOOK.x / RADIUS;
  const heroHeight = shelfHeight(FIRST_BOOK.ring) + FIRST_BOOK.y;
  /** Looking across and down from the far side, with a book at an angle to the right of the middle */
  const aside = tall ? 0.2 : 0.62;
  /** Level with the last gallery, looking down; and near the floor, looking up, where the eye stays once the opening is over */
  const [HIGH, HOME] = [23.4, 3.7];
  /** The lowest and the highest the eye goes, and how far on a drag may then tip it up towards the round window */
  const [LOW, UP, SKY] = [2.6, 24.2, 30];
  const across = (book: number, y: number): View => {
    const down = smooth((17 - y) / 13);
    return { phi: book - aside, rho: tall ? -10.4 : -10.1, y: Math.min(UP, y), turn: 0, pitch: (tall ? -0.45 : -0.37) + (tall ? 0.56 : 0.64) * down + 1.06 * smooth((y - UP) / (SKY - UP)), fov: tall ? 84 : 72 + 8 * down };
  };
  const above_ = across(hero, HIGH);
  let rest = across(0, HOME); // turned to the last theorem once the library is here
  const close: View = { phi: hero - 0.045, rho: tall ? 9.9 : 10.1, y: heroHeight + 0.46, turn: tall ? 0.24 : 0.2, pitch: tall ? -0.13 : -0.12, fov: tall ? 42 : 36 };
  const closer: View = { ...close, phi: hero - 0.03, rho: close.rho + 0.12, turn: close.turn - 0.04 };
  let path: [at: number, view: View][] = [[0, close], [12.5, closer], [16.6, closer], [24.4, above_], [32.4, above_]];
  let look = { ...close };
  // Where the shaft of light lands: on the open floor, or on a book that has been taken out
  const home = () => new THREE.Vector3(Math.cos(rest.phi - 0.9), 0, Math.sin(rest.phi - 0.9)).multiplyScalar(tall ? 2.4 : 3.6);
  const sun = home();
  let under = -1; // that book
  let high = rest.y;
  const aim = { phi: rest.phi, y: rest.y };
  const hand = { spin: 0, rise: 0, last: -1e3 };

  // ---- what the visitor has chosen
  let chosen = -1;
  let mode: Mode = 'below';
  let [below, above]: Uint8Array[] = [new Uint8Array(0), new Uint8Array(0)];
  let counts = [0, 0];
  let over = false;
  let changed = 0;
  let telling = false; // whether the lines at the foot are shown
  let hovered = -1;
  const pointed = { x: 0, y: 0 }; // where the pointer was when it found that book
  let moods = { lamps: 1.25, quiet: 1, day: 1 };
  const theorems = new Map<number, string>();
  const titleOf = (i: number) => {
    if (!theorems.size && lib) { for (const [, title, , file] of lib.hundred) theorems.set(file, title); for (const t of famous(lib)) theorems.set(t.file, t.title); }
    return theorems.get(i) ?? lib!.names[i];
  };

  /** A file's name that is too long for a sign keeps its last two parts */
  const short = (name: string) => (tall && name.length > 38 && !name.includes(' ') ? `…${name.split('.').slice(-2).join('.')}` : name);

  /** Light what a book rests on or what rests on it, ring by ring, or take the book out */
  const choose = (i: number, how: Mode, pace = 0.095, show = false) => {
    if (!lib || !shelves || !lights) return;
    const { ring } = shelves;
    chosen = i;
    hovered = -1; // the sign goes to the new book until the pointer moves again
    mode = how;
    under = how === 'out' ? i : -1;
    below = reach(lib.imports, i);
    above = reach(lib.usedBy, i);
    counts = [total(below), total(above)];
    changed = clock;
    const start = (k: number, wait = 0.45) => clock + (k === i ? 0 : wait + pace * Math.abs(ring[k] - ring[i]) + 0.3 * chance(lib!.names[k]));
    if (how === 'out') lights.set((k) => (k === i ? 1.9 : above[k] ? -1 : 0.62), (k) => start(k, 1), 0.62);
    else {
      const set = how === 'below' ? below : above;
      lights.set((k) => (k === i ? 1.35 : set[k]), (k) => start(k), 0);
    }
    // A book that was taken out hangs in the hall; one that was just chosen comes forward for a moment
    if (how === 'out') lights.draw(i, 3.1); else if (show) lights.draw(i, 2.6, clock + 2.4); else lights.draw(i);
    moods = how === 'out' ? { lamps: 0.12, quiet: 0.35, day: 1 } : { lamps: 0.72, quiet: 1.25, day: 1 };
    panel.chosen(i, how);
  };
  const face = (i: number) => {
    aim.phi = near(angleOf(i) - aside, look.phi);
    aim.y = HOME;
  };
  const touched = () => { hand.last = clock; skip(); };

  const panel = createPanel(container, tall, {
    mode(to) {
      if (!lib) return;
      touched();
      if (to === 'out' && mode === 'out') { choose(chosen, 'below'); say('Back on its shelf, with everything it rests on.'); return; }
      choose(chosen, to);
      say(to === 'below' ? 'Lit: every file this one imports, directly or through others.'
        : to === 'above' ? counts[1] ? 'Lit: every file that imports this one, directly or through others.' : 'No other file in the library imports this one yet.'
          : counts[1] ? 'Dark: every file that could not be checked without it.' : 'Nothing in the library rests on this book, so no other goes dark.');
    },
    choose(file) {
      if (!lib) return;
      touched();
      choose(file, 'below', undefined, true);
      face(file);
      say(`${titleOf(file)} rests on ${counts[0].toLocaleString('en-US')} other files. Mathlib often proves a general form, so this can be many.`);
    },
    beside(by) {
      if (!shelves || chosen < 0) return;
      touched();
      // The next book along the same shelf, all the way round
      const { ring, x } = shelves;
      const round = 2 * Math.PI * RADIUS;
      let [to, least] = [chosen, Infinity];
      ring.forEach((r, i) => {
        const gap = (((x[i] - x[chosen]) * by) % round + round) % round;
        if (r === ring[chosen] && i !== chosen && gap < least) [to, least] = [i, gap];
      });
      choose(to, mode === 'out' ? 'below' : mode, undefined, true);
    },
    climb(by) { touched(); aim.y = Math.min(SKY, Math.max(LOW, aim.y + by * STOREY)); },
  });

  // ---- the threads of the opening
  let threads: THREE.Mesh | null = null;
  const spin = () => {
    if (!lib) return;
    const from = lib.names.indexOf(PYTHAGORAS);
    const pairs: [number, number, number][] = [];
    const seen = new Set([from]);
    let edge = [from];
    for (let level = 0; level < 3 && pairs.length < 26; level++) {
      const next: number[] = [];
      for (const a of edge) for (const b of lib.imports[a]) {
        pairs.push([a, b, level * 1.25 + 0.12 * next.length]);
        if (!seen.has(b)) { seen.add(b); next.push(b); }
      }
      edge = next;
    }
    const [p, q, run, index]: [number[], number[], number[], number[]] = [[], [], [], []];
    const pieces = 72;
    for (const [a, b, start] of pairs) {
      const [A, B] = [pointOf(a, RADIUS - (a === from ? 0.42 : 0.06)), pointOf(b, RADIUS - 0.06)];
      const far = Math.min(1, A.distanceTo(B) / 8);
      const pull = Math.min(0.62, 0.04 + A.distanceTo(B) * 0.024);
      const bend = (v: THREE.Vector3, k: number) => new THREE.Vector3(v.x * (1 - k), v.y, v.z * (1 - k));
      const curve = new THREE.CubicBezierCurve3(A, bend(A, pull).add(new THREE.Vector3(0, -0.4 * far, 0)), bend(B, pull).add(new THREE.Vector3(0, 0.6 * far, 0)), B);
      const line = curve.getPoints(pieces);
      const base = p.length / 3;
      line.forEach((v, i) => {
        const w = line[i + 1] ?? v.clone().multiplyScalar(2).sub(line[i - 1]);
        for (const side of [-1, 1]) { p.push(v.x, v.y, v.z); q.push(w.x, w.y, w.z); run.push(i / pieces, side, start); }
        if (i) { const k = base + 2 * (i - 1); index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aNext', new THREE.Float32BufferAttribute(q, 3));
    g.setAttribute('aRun', new THREE.Float32BufferAttribute(run, 3));
    g.setIndex(index);
    threads = add(g, material(THREAD_VERTEX, THREAD_FRAGMENT, { ...glow, side: THREE.DoubleSide }), 7);
    threadsAt = clock;
  };
  let threadsAt = 1e9;
  let threadsEnd = 1e9;

  // ---- the opening, step by step. Steps wait for the library if it is late.
  const pythagoras = () => lib!.names.indexOf(PYTHAGORAS);
  const script: [number, () => void][] = [
    [TIMES.lean - 1.4, () => {
      const i = pythagoras();
      lights!.set((k) => (k === i ? 0.55 : 0), () => clock, 0);
      lights!.draw(i);
      moods = { lamps: 1.25, quiet: 1, day: 1 };
    }],
    [TIMES.threads, spin],
    // The threads are for the shelf near by: they are gone before the hall opens up
    [TIMES.back - 0.4, () => { threadsEnd = clock; }],
    [TIMES.back + 2, () => { moods = { lamps: 1, quiet: 1, day: 1 }; }],
    [TIMES.pour, () => { choose(pythagoras(), 'below', 0.15); telling = true; }],
    [TIMES.wake, () => {
      telling = false;
      const plain = lib!.names.indexOf(PLAIN);
      const at = near(angleOf(plain), look.phi);
      under = plain;
      const low: View = { phi: at - (tall ? 0.1 : 0.34), rho: tall ? -6.5 : -4.6, y: 3.7, turn: 0, pitch: tall ? -0.12 : 0.1, fov: tall ? 72 : 62 };
      path = [[TIMES.wake, { ...look }], [TIMES.gone, low], [TIMES.returned - 1.2, { ...low, y: 4.6, pitch: low.pitch + 0.02, rho: low.rho - 1.6 }], [TIMES.returned, { ...low, y: 5, pitch: low.pitch + 0.01, rho: low.rho - 2 }], [TIMES.over + 0.5, { ...rest, phi: near(rest.phi, at) }]];
      aim.phi = near(rest.phi, at);
      lights!.set(() => 0.62, (k) => clock + 0.05 * shelves!.ring[k] + 0.4 * chance(lib!.names[k]), 0);
      lights!.draw(-1);
      moods = { lamps: 0.3, quiet: 0.8, day: 0.85 };
    }],
    [TIMES.gone, () => { choose(lib!.names.indexOf(PLAIN), 'out', 0.15); telling = true; }],
    [TIMES.returned, () => {
      under = -1;
      lights!.set(() => 0.62, (k) => clock + 0.4 + 0.07 * shelves!.ring[k] + 0.3 * chance(lib!.names[k]));
      lights!.draw(-1);
      telling = false;
      moods = { lamps: 0.3, quiet: 0.8, day: 0.85 };
    }],
    [TIMES.over - 1.6, () => { choose(last, 'below', 0.13); telling = true; }],
    [TIMES.over + 0.5, () => { over = true; panel.showButtons(); hand.last = clock; }],
  ];
  /** The visitor has touched the picture: leave the story and hand it over */
  const skip = () => {
    if (over || !lib) return;
    script.length = 0;
    over = telling = true;
    threadsEnd = Math.min(threadsEnd, clock);
    choose(last, 'below');
    aim.phi = near(rest.phi, look.phi);
    panel.showButtons();
  };
  const finish = () => {
    script.length = 0;
    over = telling = true;
    look = { ...rest };
    choose(last, 'below');
    panel.showButtons();
  };

  // ---- finding a book under the finger
  const eye = new THREE.Vector3();
  const bookAt = (x: number, y: number): number => {
    if (!shelves) return -1;
    const d = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(eye).normalize();
    const [a, b, c] = [d.x * d.x + d.z * d.z, eye.x * d.x + eye.z * d.z, eye.x * eye.x + eye.z * eye.z - RADIUS * RADIUS];
    const t = (-b + Math.sqrt(b * b - a * c)) / a;
    const h = eye.y + d.y * t;
    if (h < 0 || h > TOP) return -1;
    const across_ = ((Math.atan2(eye.z + d.z * t, eye.x + d.x * t) + 2 * Math.PI) % (2 * Math.PI)) * RADIUS;
    let [best, least] = [-1, 0.9];
    for (let i = 0; i < shelves.ring.length; i++) {
      const up = h - heightOf(i);
      if (Math.abs(up) > 1) continue;
      let side = Math.abs(across_ - shelves.x[i]);
      side = Math.min(side, 2 * Math.PI * RADIUS - side);
      if (side > 1) continue;
      const flat = shelves.turn[i] > 1;
      const [w, l] = flat ? [shelves.tall[i], shelves.thick[i]] : [shelves.thick[i], shelves.tall[i]];
      const off = Math.hypot(Math.max(0, side - w / 2), Math.max(0, Math.abs(up) - l / 2)) + 0.001 * side;
      if (off < least) [best, least] = [i, off];
    }
    return best;
  };

  let next = 0; // which famous theorem comes by itself after the first
  let signSeen = 0;
  const place = new THREE.Vector3();
  stage.run((dt, time) => {
    clock = time;
    while (lib && script.length && clock >= script[0][0]) script.shift()![1]();
    // Left alone, the hall lights another famous theorem from time to time
    if (over && lib && !calm && clock - Math.max(changed, hand.last) > (hand.last > changed ? 40 : 20)) {
      const list = famous(lib);
      const { file } = list[next++ % list.length];
      choose(file, 'below', 0.12, true);
      face(file);
      say(INVITE);
    }

    // ---- the eye
    if (!over) {
      const k = Math.max(0, path.findIndex(([at], i) => clock < (path[i + 1]?.[0] ?? Infinity) && clock >= at));
      const [[t0, a], [t1, b]] = [path[k], path[k + 1] ?? path[k]];
      look = t1 > t0 ? mix(a, b, smooth((clock - t0) / (t1 - t0))) : { ...a };
    } else {
      hand.spin *= Math.exp(-dt * 3);
      hand.rise *= Math.exp(-dt * 3);
      aim.phi += hand.spin * dt + (calm || hovered >= 0 ? 0 : 0.0035 * Math.sin(clock * 0.09) * dt * 6);
      aim.y += hand.rise * dt;
      const ease = calm ? 1 : 1 - Math.exp(-dt * 2.4);
      high += (aim.y - high) * ease;
      look = mix(look, { ...across(0, high), phi: aim.phi }, ease);
    }
    const breathe = calm ? 0 : 0.03 * Math.sin(clock * 0.31);
    eye.set(Math.cos(look.phi) * look.rho, look.y + breathe, Math.sin(look.phi) * look.rho);
    camera.position.copy(eye);
    const az = look.phi + look.turn;
    camera.up.set(0, 1, 0);
    camera.lookAt(eye.x + Math.cos(az) * Math.cos(look.pitch), eye.y + Math.sin(look.pitch), eye.z + Math.sin(az) * Math.cos(look.pitch));
    if (camera.fov !== look.fov) { camera.fov = look.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();

    // ---- the light
    const to = calm ? 1 : 1 - Math.exp(-dt * 1.7);
    for (const [u, goal] of [[shared.uLamps, moods.lamps], [shared.uQuiet, moods.quiet], [shared.uDay, moods.day]] as const) u.value += (goal - u.value) * to;
    lights?.step(dt, clock, calm);
    shared.uClose.value = over ? 1.3 : 0.16 + 1.1 * smooth((clock - TIMES.back - 2) / 4);
    shared.uTime.value = calm ? 30 : clock;
    // Books that come after the first picture appear out of the dark
    shared.uArrive.value = !lib || calm || cameAt < 0.5 ? 1 : smooth((clock - cameAt) / 1.2);
    shared.uAspect.value = size.w / size.h;
    shared.uRows.value = stage.rows;
    shared.uSunFrom.value.set(0, EYE.y, 0);
    const aimed = home();
    if (under >= 0) aimed.copy(pointOf(under, Math.min(10.4, (10.6 * EYE.y) / (EYE.y - heightOf(under))))).setY(0);
    shared.uSunTo.value.copy(sun.lerp(aimed, to));
    if (threads) {
      shared.uGrow.value = clock - threadsAt;
      shared.uFade.value = 1 - smooth((clock - threadsEnd) / 1.5);
      threads.visible = shared.uFade.value > 0.01;
    }

    // ---- the words
    if (lib && lights && chosen >= 0) {
      const title = titleOf(chosen);
      const { size: long, count } = describe(lib, chosen, mode, counts[0], counts[1], mode === 'below' ? lights.count(below) : mode === 'above' ? lights.count(above) : counts[1]);
      panel.figures(telling ? { title, count, about: tall || title === lib.names[chosen] ? long : `${lib.names[chosen]}. ${long}` } : null);
      const marked = hovered >= 0 && over ? hovered : chosen;
      const pull = lights.drawn(marked);
      place.copy(pointOf(marked, RADIUS - 0.4 * Math.max(1, pull)));
      place.y += (shelves!.tall[marked] / 2) * (1 + GROW * Math.max(0, pull - 1)) + 0.06;
      place.project(camera);
      // A book behind the words at the top, or higher still, has its sign just under them, with an arrow
      const top = tall ? 0.46 : Math.abs(place.x) > 0.5 ? 0.86 : 0.5;
      const higher = place.y > top;
      place.y = Math.min(place.y, top);
      const inside = place.z < 1 && Math.abs(place.x) < 1.02 && place.y > (tall ? -0.3 : -0.72) && telling;
      signSeen += ((inside ? 1 : 0) - signSeen) * (calm ? 1 : 1 - Math.exp(-dt * 6));
      panel.sign(`${higher ? '↑ ' : ''}${short(titleOf(marked))}`, (place.x + 1) * 0.5 * size.w, (1 - place.y) * 0.5 * size.h - 3, signSeen);
    }
  });

  const ready = libraryAtHand();
  if (ready) arrive(ready); else loadLibrary().then(arrive, () => {});

  return {
    drag(dx, dy, at) {
      touched();
      // The wall follows the finger
      const each = (2 * Math.tan((look.fov * Math.PI) / 360) * (RADIUS - look.rho)) / size.h;
      const rate = at ? 1 : 3.2;
      const angle = (-dx * each * rate) / RADIUS / 1.4;
      aim.phi += angle;
      aim.y = Math.min(SKY, Math.max(LOW, aim.y + dy * each * rate));
      hand.spin = at ? angle * 12 : 0;
      hand.rise = 0;
      hovered = -1;
    },
    tap(x, y) {
      const was = over;
      touched();
      if (!lib) return;
      // The book whose name was showing, even if the hall has moved a little since
      const i = hovered >= 0 && Math.hypot(x - pointed.x, y - pointed.y) < 4 ? hovered : bookAt(x, y);
      if (i < 0) { if (was) say(y > size.h / 2 ? GROUND : INVITE); return; }
      choose(i, mode === 'out' ? 'below' : mode, undefined, true);
    },
    hover(at) {
      hovered = at && over ? bookAt(at.x, at.y) : -1;
      if (at) Object.assign(pointed, at);
      renderer.domElement.style.cursor = hovered >= 0 ? 'pointer' : '';
    },
    dispose() {
      gone = true;
      panel.dispose();
      gilt.dispose();
      names.texture.dispose();
      for (const t of Object.values(maps)) t.dispose();
      stage.dispose();
    },
  };
}
