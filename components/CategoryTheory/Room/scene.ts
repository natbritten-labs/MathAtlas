import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { DRAWINGS } from '@/lib/category-theory/drawings';
import { pathInSpace, prepare, readPoints, spline, trace, type Line } from '@/lib/category-theory/shadows';
import { createPanel } from './panel';
import { bandFor, createRibbon } from './ribbon';
import { BEAD, BEAM, FLOOR, METAL, SHADE, WALL, WIRE } from './shaders';
import { aName, DRAW, FROM_LAMP, INVITE, LAMP_OFF, LAMP_ON, MEET, pairWords, SMALL, STILL, TIMES, YOURS } from './words';

/** Seconds without a touch before it goes on by itself, and between changes */
const QUIET = 18, NEXT = 11;
const DIAGONAL = Math.PI / 4;
/** The pairs it shows when nobody touches it */
const ROUND = [['cat', 'dove'], ['horse', 'fish'], ['hare', 'swan'], ['key', 'maple leaf'], ['dove', 'horse'], ['swan', 'hare']];

/** Where the eye is: how far round from the left wall’s lamp, how high, how much fits in the height, what it looks at, and where that is on the screen */
interface View { turn: number; tip: number; span: number; x: number; y: number; z: number; up: number }
interface Chosen { name: string; line: Line }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const tall = container.clientWidth < container.clientHeight * 0.85;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.4, threshold: 1.1 }, sharpness: { max: small ? 2 : 1.7, min: 0.8 }, samples: 4, glow: 0.1,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  renderer.setClearColor(0x050508, 1);

  // ---- the hall
  const centre = tall ? new THREE.Vector3(1.95, 1.62, 2.05) : new THREE.Vector3(2.95, 1.27, 3.25);
  const casts = [0, 1].map(() => new THREE.WebGLRenderTarget(1536, 1536, { depthBuffer: false, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }));
  const below = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const shared = {
    uCastA: { value: casts[0].texture }, uCastB: { value: casts[1].texture }, uCentre: { value: centre },
    uLamps: { value: new THREE.Vector2() }, uWarmth: { value: new THREE.Vector2(1, 1) }, uPens: { value: new THREE.Vector4(0, 0, 0, 0) },
    uWire: { value: new THREE.Vector3(0, 0, 99) }, uPencil: { value: 0 }, uRadius: { value: tall ? 1.72 : 2.2 }, uTime: { value: 0 },
    uEye: { value: new THREE.Vector3() }, uBead: { value: new THREE.Vector3() }, uTint: { value: new THREE.Color(0.80, 0.060, 0.040) },
    uBelow: { value: below.texture }, uView: { value: new THREE.Vector2(1, 1) },
  };
  const paint = (look: { vertexShader: string; fragmentShader: string }, own: Record<string, THREE.IUniform> = {}, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ ...look, ...more, uniforms: { ...shared, ...own } });
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  const rooms = [
    add(new THREE.PlaneGeometry(30, 12).rotateY(Math.PI / 2).translate(0, 6, 15), paint(WALL, { uSide: { value: 1 } })),
    add(new THREE.PlaneGeometry(30, 12).translate(15, 6, 0), paint(WALL, { uSide: { value: 0 } })),
    add(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2).translate(15, 0, 15), paint(FLOOR)),
  ];

  // ---- the metal, its picture below the floor, and what the two lamps see of it. While one ribbon pours in, the last one still drains away.
  const under = new THREE.Scene(), lampScenes = [new THREE.Scene(), new THREE.Scene()];
  const createMetal = () => {
    const ribbon = createRibbon(), own = { uGrown: { value: 2 }, uShow: { value: new THREE.Vector2(-1, 3) }, uSeen: { value: 0 }, uSketch: { value: 1 } };
    const put = (to: THREE.Scene, look: { vertexShader: string; fragmentShader: string }, more: Record<string, THREE.IUniform>, how: THREE.ShaderMaterialParameters) => {
      const mesh = new THREE.Mesh(ribbon.geometry, paint(look, { ...own, ...more }, how));
      mesh.frustumCulled = false;
      mesh.position.copy(centre);
      to.add(mesh);
      return mesh;
    };
    const meshes = [
      put(scene, METAL, { uMirror: { value: 0 } }, { side: THREE.DoubleSide }),
      put(under, METAL, { uMirror: { value: 1 } }, { side: THREE.BackSide }),
      ...lampScenes.map((to, i) => put(to, SHADE, { uSide: { value: 1 - i } }, { side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })),
    ];
    return {
      ribbon, own,
      show(from: number, to: number) { own.uShow.value.set(from <= 0 ? -1 : from, to >= 1 ? 3 : to); for (const m of meshes) m.visible = to > from + 0.02; },
      dispose() { for (const m of meshes) (m.material as THREE.Material).dispose(); ribbon.dispose(); },
    };
  };
  let metal = createMetal(), last = createMetal();
  last.show(0, 0);
  const lampEye = new THREE.Camera();
  const wire = add(new THREE.CylinderGeometry(0.0045, 0.0045, 10, 6).translate(0, 5, 0), paint(WIRE, { uBright: { value: 1 } }));

  // ---- two beams and the bead where they meet
  const glow: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const beams = [new THREE.Color(1.0, 0.74, 0.46), new THREE.Color(0.58, 0.78, 1.0)].map((colour) => {
    const own = { uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uColour: { value: colour }, uBright: { value: 0 } };
    add(new THREE.PlaneGeometry(1, 1, 1, 24), paint(BEAM, own, glow));
    return own;
  });
  const beadLight = { uBright: { value: 0 } };
  const bead = add(new THREE.SphereGeometry(0.058, 24, 16), paint(BEAD, beadLight, { transparent: true }));

  // ---- the drawings
  /** No wider than the lamps’ light, and a little narrower where the screen is narrow */
  const fit = (line: Line): Line => { const k = Math.min(tall ? 0.86 : 1, 1.45 / Math.max(...line.x)); return { x: line.x.map((v) => v * k), y: line.y }; };
  const drawings: Chosen[] = DRAWINGS.map(({ name, points }) => ({ name, line: fit(prepare(spline(readPoints(points)), 5)) }));
  const find = (name: string) => drawings.find((d) => d.name.toLowerCase() === name)!;
  let left = find('swan'), right = find('hare');
  const bands = new Map<string, ReturnType<typeof bandFor>>();
  const band = (a: Chosen, b: Chosen) => {
    const key = `${drawings.indexOf(a)} ${drawings.indexOf(b)}`, had = bands.get(key);
    if (had) return had;
    // There are two ways to pair the sides. Take the one that looks less like either drawing from between the
    // lamps, unless its ribbon is much longer.
    const [p, q] = [false, true].map((crossed) => {
      const walk = trace(a.line, b.line, crossed), { x, z, length } = pathInSpace(walk, 300);
      return { walk, length, likeness: x.reduce((sum, v, i) => sum + v * z[i], 0) };
    });
    const made = bandFor((p.likeness < q.likeness ? p.length < q.length * 1.4 : q.length > p.length * 1.4) ? p.walk : q.walk);
    bands.set(key, made);
    return made;
  };

  // ---- the eye
  const rest: View = tall
    ? { turn: DIAGONAL, tip: 0.56, span: 9.9, x: 1.0, y: 1.3, z: 1.26, up: 0.045 }
    : { turn: DIAGONAL, tip: 0.15, span: 4.75, x: 1.55, y: 1.07, z: 1.7, up: 0.050 };
  const view = { ...rest }, wish = { ...rest };
  let pace = 1.2;
  const look = (to: Partial<View>, speed = 1.2) => { Object.assign(wish, to); pace = speed; };

  // ---- what is shown
  let clock = 0, opened = calm, touched = 0, changedAt = 0, shown = false, round = 0;
  let later: [number, () => void][] = [];
  const at = (when: number, go: () => void) => { later.push([when, go]); };
  const lamps = [true, true], glowing = [0, 0];
  /** How much of the ribbon there is, and where the pens are on it */
  let grown = 1, growFrom = 1, growTo = 1, growAt = -99, growFor = 1, pens = 0, pensWish = 0, part = 0, pencil = 0, pencilWish = 0, drawing = false;
  const grow = (to: number, seconds: number) => { growFrom = grown; growTo = to; growAt = clock; growFor = seconds; };
  const tell = () => panel.set(left.name, right.name, [lamps[0], lamps[1]]);
  /** The new ribbon pours down from the wire, a little behind the last of the old one */
  let pourAt = -99, pourFor = 0, filled = 1, oldEnd = 1, drained = 0;
  const cast = (a: Chosen, b: Chosen, seconds: number) => {
    const shape = band(a, b);
    left = a;
    right = b;
    if (calm || seconds <= 0) { pourFor = 0; filled = 1; last.show(0, 0); }
    // Changed again while most of what hangs there is still the old ribbon: let that drain, and only pour in something else
    else if (!pourFor || filled >= oldEnd - drained) { [metal, last] = [last, metal]; oldEnd = filled; filled = drained = 0; pourAt = clock; pourFor = seconds; }
    metal.ribbon.take(shape);
    metal.show(0, filled);
    tell();
  };
  const pour = () => {
    if (!pourFor) return;
    const t = (clock - pourAt) / pourFor;
    drained = smooth(t / 0.62) * 1.02;
    filled = t >= 1 ? 1 : 1.02 * smooth((t - 0.24) / 0.76);
    metal.show(0, filled);
    last.show(drained, oldEnd);
    metal.own.uSeen.value = last.own.uSeen.value = 1 - smooth((t - 0.9) / 0.1);
    last.own.uSketch.value = 0;
    last.own.uGrown.value = 2;
    metal.own.uSketch.value = 1;
    if (t >= 1) { pourFor = 0; last.show(0, 0); }
  };
  const whole = () => { if (grown < 1 || growTo < 1) grow(1, calm ? 0 : 0.9); pensWish = pencilWish = 0; panel.pens(1); };
  const act = () => { touched = changedAt = clock; };
  const open = () => {
    if (opened) return;
    // Somebody was quicker than the opening: show everything at once
    opened = true;
    later = [];
    lamps[0] = lamps[1] = true;
    whole();
    if (left.name !== 'Swan' || right.name !== 'Hare') cast(find('swan'), find('hare'), 1.6);
    look(rest, 2);
  };
  const begin = () => { act(); open(); };
  const stopDrawing = () => { if (!drawing) return; drawing = false; panel.sheet(false); };
  const nameOf = (d: Chosen) => (d.name === 'Yours' ? 'your drawing' : aName(d.name));

  const panel = createPanel(container, tall, {
    choose(onLeft, by) {
      begin();
      stopDrawing();
      const now = drawings.indexOf(onLeft ? left : right), next = drawings[(now + by + drawings.length) % drawings.length];
      whole();
      cast(onLeft ? next : left, onLeft ? right : next, 2.2);
      say(pairWords(nameOf(left), nameOf(right)));
    },
    lamp(onLeft) {
      begin();
      const i = onLeft ? 0 : 1;
      lamps[i] = !lamps[i];
      tell();
      say(lamps[i] ? LAMP_ON : LAMP_OFF);
    },
    pens(to) {
      begin();
      stopDrawing();
      grown = growFrom = growTo = to;
      part = to;
      pensWish = to < 1 ? 1 : 0;
      pencilWish = to < 1 ? 1 : 0;
      say(to < 1 ? MEET : INVITE);
    },
    drawing(to) {
      begin();
      drawing = to;
      panel.sheet(to);
      if (to) { lamps[0] = lamps[1] = true; tell(); pensWish = pencilWish = 0; grow(0, calm ? 0 : 0.7); look(rest, 3); say(DRAW); }
      else { whole(); say(INVITE); }
    },
    drawn(stroke) {
      act();
      const places = stroke.map((p) => onWall(p.x, p.y)), side = places.find(Boolean)?.left;
      const kept = places.filter((p) => p && p.left === side) as { q: THREE.Vector2; left: boolean }[];
      const ys = kept.map((p) => p.q.y), xs = kept.map((p) => p.q.x);
      if (kept.length < 12 || Math.max(...ys) - Math.min(...ys) < 0.35 || Math.max(...xs) - Math.min(...xs) < 0.05) { say(SMALL); return; }
      const mine: Chosen = { name: 'Yours', line: fit(prepare({ x: xs, y: ys }, 9)) };
      stopDrawing();
      const old = drawings.findIndex((d) => d.name === 'Yours');
      if (old < 0) drawings.push(mine);
      else if (drawings[old] !== (side ? right : left)) drawings[old] = mine;
      else drawings.push(mine);
      bands.clear();
      cast(side ? mine : left, side ? right : mine, 0);
      grown = growFrom = growTo = 0;
      if (calm) { grown = growFrom = growTo = 1; } else { grow(1, 7); pensWish = pencilWish = 1; }
      say(YOURS);
    },
  });

  // ---- the opening
  const script = () => {
    const T = TIMES, c = centre;
    lamps[0] = lamps[1] = false;
    Object.assign(view, rest, { turn: 0.50, tip: 0.02, span: tall ? 4.3 : 3.1, x: c.x, y: c.y, z: c.z, up: tall ? 0.02 : 0.11 });
    look({ ...view, turn: 1.0, tip: 0.10, span: tall ? 4.6 : 3.3 }, 0.22);
    at(T.first - 0.2, () => { lamps[0] = true; look({ ...rest, turn: 0.52, x: rest.x * 0.9, z: rest.z * 1.25, span: rest.span * 0.94 }, 0.8); });
    at(T.second - 0.2, () => { lamps[1] = true; look(rest, 0.8); });
    at(T.empty - 0.2, () => { grow(0, 1.6); pencilWish = 1; });
    at(T.empty + 1.6, () => { pensWish = 1; grow(1, T.change - T.empty - 2.4); });
    at(T.empty + 3, () => band(find('horse'), find('fish')));
    at(T.beams + 1, () => band(find('key'), find('maple leaf')));
    at(T.change - 0.6, () => { pensWish = pencilWish = 0; look({ turn: 0.10, tip: 0.10 }, 0.6); });
    at(T.change + 0.9, () => cast(find('horse'), find('fish'), 2.4));
    at(T.change + 2.9, () => look({ turn: 1.47, tip: 0.08 }, 0.62));
    at(T.change + 4.4, () => cast(find('key'), find('maple leaf'), 2.4));
    at(T.name, () => look(rest, 0.5));
    at(T.name + 3.4, () => cast(find('swan'), find('hare'), 2.8));
    at(T.rest, () => { opened = true; act(); });
    later.sort((a, b) => a[0] - b[0]);
  };
  cast(left, right, 0);
  if (calm) say(STILL); else script();

  // ---- one step
  const p = new THREE.Vector3(), eye = new THREE.Vector3();
  const draw = (what: THREE.Scene, from: THREE.Camera, to: THREE.WebGLRenderTarget) => { renderer.setRenderTarget(to); renderer.clear(); renderer.render(what, from); };
  const ease = (now: number, to: number, rate: number, dt: number) => (calm ? to : now + (to - now) * (1 - Math.exp(-dt * rate)));
  const black = new THREE.Color(0), was = new THREE.Color();
  const step = (dt: number) => {
    while (later.length && later[0][0] <= clock) later.shift()![1]();
    if (opened && !shown) { shown = true; panel.controls(); tell(); }
    const quiet = opened && !calm && !drawing && clock - touched > QUIET;
    if (quiet && clock - changedAt > NEXT) {
      // Left alone, it goes on to other drawings
      changedAt = clock;
      lamps[0] = lamps[1] = true;
      whole();
      const [a, b] = ROUND[round++ % ROUND.length];
      cast(find(a), find(b), 3);
      say(pairWords(nameOf(left), nameOf(right)));
    }
    pour();
    if (growAt > -99) {
      const t = growFor > 0 ? (clock - growAt) / growFor : 1;
      const s = growFor > 4 ? t + 0.045 * Math.sin(2 * Math.PI * Math.min(1, t)) * -1 : smooth(t);
      grown = t >= 1 ? growTo : growFrom + (growTo - growFrom) * s;
      if (growFor > 4 || drawing) part = grown;
      if (t >= 1) { growAt = -99; if (growTo === 1 && growFor > 4) pensWish = pencilWish = 0; }
      if (opened && !drawing) panel.pens(grown);
    }
    pens = ease(pens, pensWish, 4, dt);
    pencil = ease(pencil, pencilWish, 2.5, dt);
    for (const i of [0, 1]) glowing[i] = ease(glowing[i], lamps[i] ? 1 : 0, 2.6, dt);
    shared.uLamps.value.set(glowing[0], glowing[1]).multiplyScalar(0.80);
    shared.uTime.value = calm ? 3 : clock;
    metal.own.uGrown.value = grown >= 1 ? 2 : grown - 1e-4;
    shared.uPencil.value = pencil;

    // The two pens stand where the lamps would throw the bead
    metal.ribbon.middle(part, p);
    shared.uPens.value.set(-p.z, p.x, p.y, pens);
    bead.position.copy(p).add(centre);
    shared.uBead.value.copy(bead.position);
    beadLight.uBright.value = pens;
    bead.visible = pens > 0.01;
    beams[0].uFrom.value.set(0, bead.position.y, bead.position.z);
    beams[1].uFrom.value.set(bead.position.x, bead.position.y, 0);
    for (const b of beams) { b.uTo.value.copy(bead.position); b.uBright.value = pens * 0.62; }
    metal.ribbon.middle(0, p);
    wire.visible = grown > 0.004 && filled > 0.01;
    wire.position.copy(p).add(centre);
    shared.uWire.value.set(-p.z, p.x, wire.visible ? p.y : 99);

    for (const key of Object.keys(view) as (keyof View)[]) view[key] = ease(view[key], wish[key], pace * 1.6, dt);
    const sway = calm ? 0 : 0.055 * Math.sin(clock * 0.21) * smooth((clock - touched) / 6);
    const turn = view.turn + sway;
    // Far round to one side, look at the metal itself and not past it
    const aside = smooth((Math.abs(turn - DIAGONAL) - 0.22) / 0.5) * (clock > TIMES.empty ? 1 : 0), tx = view.x + (centre.x - view.x) * aside, tz = view.z + (centre.z - view.z) * aside;
    camera.fov = tall ? 24 : 19;
    const away = view.span / (2 * Math.tan((camera.fov * Math.PI) / 360));
    eye.set(Math.cos(turn) * Math.cos(view.tip), Math.sin(view.tip), Math.sin(turn) * Math.cos(view.tip));
    camera.position.set(tx, view.y, tz).addScaledVector(eye, away);
    camera.lookAt(tx, view.y, tz);
    camera.near = 1;
    camera.far = 60;
    camera.setViewOffset(size.w, size.h, 0, -view.up * size.h, size.w, size.h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);

    renderer.getClearColor(was);
    renderer.setClearColor(black, 0);
    for (const i of [0, 1]) draw(lampScenes[i], lampEye, casts[i]);
    draw(under, camera, below);
    renderer.setRenderTarget(null);
    renderer.setClearColor(was, 1);
  };
  stage.run((dt, now) => { clock = now; step(dt); }, () => {
    const rows = stage.rows, w = Math.round((rows * size.w) / size.h);
    below.setSize(Math.max(2, w >> 1), Math.max(2, Math.round(rows) >> 1));
    shared.uView.value.set(w, Math.round(rows));
  });

  // ---- what is under the finger?
  const ray = new THREE.Raycaster();
  const aim = (x: number, y: number) => ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
  /** A place on one of the walls, in the units of its drawing */
  const onWall = (x: number, y: number) => {
    aim(x, y);
    const hit = ray.intersectObjects(rooms)[0];
    if (!hit || hit.object === rooms[2]) return null;
    const isLeft = hit.object === rooms[0];
    return { left: isLeft, q: new THREE.Vector2(isLeft ? centre.z - hit.point.z : hit.point.x - centre.x, hit.point.y - centre.y) };
  };
  const partAt = (x: number, y: number) => {
    let best = -1, near = small ? 26 : 20;
    for (let i = 0; i < 2400; i++) {
      metal.ribbon.middle(i / 2400, p).add(centre).project(camera);
      const d = Math.hypot(((p.x + 1) / 2) * size.w - x, ((1 - p.y) / 2) * size.h - y);
      if (d < near) { near = d; best = i / 2400; }
    }
    if (best >= 0) return best;
    const place = onWall(x, y);
    near = 0.13;
    if (place) for (let i = 0; i < 2400; i++) {
      metal.ribbon.middle(i / 2400, p);
      const d = Math.hypot((place.left ? -p.z : p.x) - place.q.x, p.y - place.q.y);
      if (d < near) { near = d; best = i / 2400; }
    }
    return best;
  };
  let byKey = false, lampTold = 0;
  const key = (e: KeyboardEvent) => { byKey = e.key === 'Enter' || e.key === ' '; };
  container.addEventListener('keydown', key);

  return {
    drag(dx, dy, to) {
      begin();
      if (drawing) return;
      const reach = 0.06;
      wish.turn = Math.min(Math.PI / 2 + reach, Math.max(-reach, wish.turn - dx * (to ? 0.0034 : 0.0029)));
      if (dy) wish.tip = Math.min(0.62, Math.max(-0.02, wish.tip + dy * 0.0026));
      pace = 5;
      const facing = wish.turn < 0.10 ? 1 : wish.turn > Math.PI / 2 - 0.10 ? 2 : 0;
      if (facing !== lampTold) { lampTold = facing; say(facing ? FROM_LAMP(nameOf(facing === 1 ? left : right)) : INVITE); }
    },
    tap(x, y) {
      const enter = byKey;
      byKey = false;
      act();
      if (!opened) { open(); return; }
      if (drawing) return;
      const found = enter ? (part + 1 / 24) % 1 : partAt(x, y);
      if (grown < 1) whole();
      if (found < 0) { pensWish = 0; say(INVITE); return; }
      part = found;
      pensWish = 1;
      say(MEET);
    },
    dispose() {
      container.removeEventListener('keydown', key);
      panel.dispose();
      for (const t of [...casts, below]) t.dispose();
      metal.dispose();
      last.dispose();
      stage.dispose();
    },
  };
}
