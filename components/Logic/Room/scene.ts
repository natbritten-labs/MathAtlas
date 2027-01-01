import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { COPIES, drawing, GREAT, named, necks, pick, sever, SMALL, wholeGame, type Knot, type Neck } from '@/lib/logic/beast';
import { cut, heads, HYDRAS, ordinal, type Hydra, type Spot, type Strategy } from '@/lib/logic/hydra';
import { mulberry32 } from '@/lib/logic/random';
import { Body, SOIL, type Limb } from './body';
import { ARCH, greenery, stonework } from './garden';
import { createPanel, KINDS } from './panel';
import * as glsl from './shaders';
import { flowerShape, neckShape, petalShape } from './shapes';
import * as words from './words';

const { TIMES, GAME } = words;
/** As many necks as are drawn, and as many as the page will keep in mind */
const DRAWN = 900;
const KEPT = 20000;
const FOV = 30;
const EYE = 1.95;
const SUN = new THREE.Vector3(-0.66, 0.60, 0.50).normalize();

interface Turn { h: Hydra; root: Knot; cuts: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, { calm, bloom: { strength: 0.04, radius: 0.4, threshold: 1.7 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0 });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  const random = mulberry32(8);
  const any = (a: number, b: number) => a + (b - a) * random();

  // ---- light and shade
  const shade = new THREE.WebGLRenderTarget(small ? 1536 : 2560, small ? 1536 : 2560, { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const sunEye = new THREE.OrthographicCamera(-13, 13, 9.5, -9.5, 1, 60);
  const middle = new THREE.Vector3(0, 2.2, -2);
  sunEye.position.copy(middle).addScaledVector(SUN, 32);
  sunEye.lookAt(middle);
  sunEye.updateMatrixWorld();
  const uniforms = {
    uTime: { value: calm ? 40 : 0 }, uShade: { value: shade.depthTexture }, uSunView: { value: new THREE.Matrix4().multiplyMatrices(sunEye.projectionMatrix, sunEye.matrixWorldInverse) },
    uSun: { value: SUN }, uArch: { value: new THREE.Vector4(...ARCH) }, uSharp: { value: 1 },
  };
  const casts: { mesh: THREE.Mesh; lit: THREE.Material; dark: THREE.Material }[] = [];
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, shadow: boolean, more: THREE.ShaderMaterialParameters = {}) => {
    const lit = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: THREE.DoubleSide, ...more });
    const mesh = new THREE.Mesh(geometry, lit);
    mesh.frustumCulled = false;
    scene.add(mesh);
    if (shadow) casts.push({ mesh, lit, dark: new THREE.ShaderMaterial({ vertexShader, fragmentShader: glsl.DEPTH_FRAGMENT, uniforms, side: THREE.DoubleSide, colorWrite: false }) });
    return mesh;
  };
  const glowing = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

  // ---- the garden
  add(new THREE.SphereGeometry(70, 24, 16), glsl.SKY_VERTEX, glsl.SKY_FRAGMENT, false, { depthWrite: false }).renderOrder = -5;
  add(stonework(), glsl.STONE_VERTEX, glsl.STONE_FRAGMENT, true);
  add(greenery(small), glsl.GREEN_VERTEX, glsl.GREEN_FRAGMENT, true);
  for (const [x, z, w] of [[-6.2, -3.4, 5.5], [-3.2, -4.6, 6.5], [1.5, -5.2, 6]]) {
    const g = new THREE.BufferGeometry();
    const [dx, dy] = [6.2, -6.6];
    g.setAttribute('position', new THREE.Float32BufferAttribute([x - w / 2, 7.2, z, x + w / 2, 7.2, z, x + w / 2 + dx, 7.2 + dy, z + 1.5, x - w / 2 + dx, 7.2 + dy, z + 1.5], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    add(g, glsl.BEAM_VERTEX, glsl.BEAM_FRAGMENT, false, glowing).renderOrder = 3;
  }
  {
    const g = new THREE.BufferGeometry();
    const many = small ? 130 : 320;
    g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: many }, () => [any(-8, 8), any(0.3, 6.5), any(-5.5, 6)]).flat(), 3));
    g.setAttribute('aOwn', new THREE.Float32BufferAttribute(Array.from({ length: many }, () => random()), 1));
    const points = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: glsl.POLLEN_VERTEX, fragmentShader: glsl.POLLEN_FRAGMENT, uniforms, ...glowing }));
    points.frustumCulled = false;
    points.renderOrder = 4;
    scene.add(points);
  }

  // ---- the beast: every neck and every head is one instance
  const list = (many: number, width: number) => new THREE.InstancedBufferAttribute(new Float32Array(many * width), width).setUsage(THREE.DynamicDrawUsage);
  const instanced = (shape: THREE.BufferGeometry, lists: Record<string, THREE.InstancedBufferAttribute>) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(shape.index);
    for (const [name, a] of [...Object.entries(shape.attributes), ...Object.entries(lists)]) g.setAttribute(name, a as THREE.BufferAttribute);
    g.instanceCount = 0;
    return g;
  };
  const neckList = { iFrom: list(DRAWN, 4), iTo: list(DRAWN, 4), iStart: list(DRAWN, 4), iEnd: list(DRAWN, 4), iMore: list(DRAWN, 4) };
  const headList = { iPlace: list(DRAWN, 4), iFace: list(DRAWN, 4), iOwn: list(DRAWN, 4) };
  const neckShapes = [instanced(neckShape(40, 20, 5, 22), neckList), instanced(neckShape(small ? 12 : 16, small ? 7 : 9, 3, 9), neckList)];
  const headShapes = [instanced(flowerShape(true), headList), instanced(flowerShape(false), headList)];
  const neckMesh = neckShapes.map((g) => add(g, glsl.NECK_VERTEX, glsl.NECK_FRAGMENT, true));
  const headMesh = headShapes.map((g) => add(g, glsl.FLOWER_VERTEX, glsl.FLOWER_FRAGMENT, true));

  // ---- loose petals and the strokes that cut
  const LOOSE = small ? 6000 : 13000;
  const looseList = { iFrom: list(LOOSE, 4), iWay: list(LOOSE, 4), iOwn: list(LOOSE, 4) };
  looseList.iFrom.array.fill(1e9);
  const loose = instanced(petalShape(), looseList);
  add(loose, glsl.LOOSE_VERTEX, glsl.LOOSE_FRAGMENT, false);
  let nextLoose = 0, firstNew = -1, newOnes = 0;
  /** Lets one petal go, and works out when it will land */
  const letGo = (at: THREE.Vector3, way: THREE.Vector3, kind: number, big: number, when: number, turn: number) => {
    const high = (s: number, floor: number) => { const e = (1 - Math.exp(-1.5 * s)) / 1.5; return at.y + way.y * e - 0.95 * (s - e) - floor; };
    const land = (floor: number) => { let [a, b] = [0.05, 30]; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (high(m, floor) > 0 || (m < 1 && way.y > 0.5)) a = m; else b = m; } return b; };
    let T = land(0.03);
    const e = 1 / 1.5;
    const r = Math.hypot(at.x + way.x * e + 0.26 * T, at.z + way.z * e + 0.1 * T);
    if (r < 1.42) T = land(SOIL + 0.02); else if (r < 1.85) T = land(0.79);
    if (!newOnes) firstNew = nextLoose;
    looseList.iFrom.setXYZW(nextLoose, at.x, at.y, at.z, when);
    looseList.iWay.setXYZW(nextLoose, way.x, way.y, way.z, T);
    looseList.iOwn.setXYZW(nextLoose, kind, random(), big, turn);
    nextLoose = (nextLoose + 1) % LOOSE;
    newOnes++;
    loose.instanceCount = Math.max(loose.instanceCount, nextLoose || LOOSE);
  };
  const sendLoose = () => {
    if (!newOnes) return;
    for (const a of Object.values(looseList)) {
      a.clearUpdateRanges();
      if (newOnes < LOOSE) {
        const end = firstNew + newOnes;
        a.addUpdateRange(firstNew * 4, Math.min(LOOSE - firstNew, newOnes) * 4);
        if (end > LOOSE) a.addUpdateRange(0, (end - LOOSE) * 4);
      }
      a.needsUpdate = true;
    }
    newOnes = 0;
  };
  const STROKES = 24;
  const strokeList = { iFrom: list(STROKES, 4), iTurn: list(STROKES, 2) };
  strokeList.iFrom.array.fill(1e9);
  const strokes = instanced(new THREE.PlaneGeometry(1, 1), strokeList);
  strokes.instanceCount = STROKES;
  add(strokes, glsl.STROKE_VERTEX, glsl.STROKE_FRAGMENT, false, { ...glowing, depthTest: false }).renderOrder = 5;
  let nextStroke = 0;

  // ---- the game
  let name = 0;
  const next = () => name++;
  const body = new Body(small ? 1.12 : 1.55);
  const fresh = (h: Hydra): Turn => { body.root = name; return { h, root: named(h, next), cuts: 0 }; };
  const game = calm ? [] : wholeGame();
  let turn = fresh(calm ? GREAT : SMALL);
  let past: Turn[] = [];
  let hydra = 'great';
  let copies = 1;
  let play: Strategy | null = null;
  let free = calm;
  let drawnHeads = 0;
  let changed = true;
  let clock = 0;
  const copiesNow = () => copies || turn.cuts + 1;
  const hydraOf = (id: string) => (id === 'great' ? GREAT : HYDRAS[id].hydra);

  const follow = (grown: boolean, sulk = true) => {
    const plan: Neck[] = drawing(turn.root, DRAWN);
    body.follow(plan, grown, sulk);
    drawnHeads = plan.reduce((n, p) => n + (p.tall ? 0 : 1), 0);
    changed = false;
  };
  const tmp = new THREE.Vector3(), way = new THREE.Vector3();
  const burst = (l: Limb, many: number, lift: number) => {
    const s = body.flower;
    for (let i = 0; i < many; i++) {
      const a = any(0, 6.283), u = any(-0.5, 1), o = Math.sqrt(1 - u * u);
      way.set(Math.cos(a) * o, u, Math.sin(a) * o);
      tmp.copy(l.tip).addScaledVector(way, s * any(0.1, 0.5));
      way.multiplyScalar(any(0.6, 2.0)).addScaledVector(l.face, 0.5);
      way.y += 0.5 + lift * any(0.3, 1);
      way.x += 0.5;
      letGo(tmp, way, l.kind, s * any(0.42, 0.72), uniforms.uTime.value + (calm ? -100 : 0), lift * any(-0.45, 0.75));
    }
  };
  const stroke = (at: THREE.Vector3, big: number) => {
    strokeList.iFrom.setXYZW(nextStroke, at.x, at.y, at.z, uniforms.uTime.value);
    strokeList.iTurn.setXY(nextStroke, any(-0.9, 0.5), big);
    nextStroke = (nextStroke + 1) % STROKES;
    for (const a of Object.values(strokeList)) a.needsUpdate = true;
  };
  const nameAt = (spot: Spot) => spot.reduce((k, i) => k.kids[i], turn.root).id;
  /** Makes one cut, and tells whether it could be made */
  const chop = (spot: Spot, n: number, petals: number, lift = 0): boolean => {
    const h = cut(turn.h, spot, n);
    const deep = spot.length;
    // Only the neck below it is copied, so this is how much the cut can add
    if (deep > 1) {
      const below = spot.slice(0, -1).reduce((k, i) => k.kids[i], turn.root);
      if (necks(turn.root) + n * necks(below) > KEPT) return false;
    }
    const l = body.limb(nameAt(spot));
    if (l) {
      burst(l, petals, lift);
      // A stroke for each cut would be too much when they rain down
      if (petals > 9 || turn.cuts % (petals > 7 ? 4 : 17) === 0) stroke(l.tip, body.flower * (petals > 7 ? 2.9 : 2));
    }
    turn = { h, root: sever(turn.root, spot, n, next), cuts: turn.cuts + 1 };
    changed = true;
    return true;
  };
  const strike = (spot: Spot): boolean => {
    const before = { ...turn };
    if (!chop(spot, copiesNow(), 26, 0.3)) { say(words.tooBig(KEPT)); return false; }
    past = [...past.slice(-199), before];
    return true;
  };
  const report = (deep: number, n: number, before: Hydra) => say(turn.h.length ? words.afterCut(deep, n, heads(before), heads(turn.h)) : words.dead(turn.cuts));

  const panel = createPanel(container, small, {
    hydra(id) { start(id); say(words.grown(KINDS.find(([k]) => k === id)![1], heads(turn.h))); },
    copies(n) { begin(); copies = n; show(); say(words.copied(n)); },
    play(s) {
      begin();
      if (!turn.h.length) start(hydra);
      play = play === s ? null : s;
      show();
      say(play ? words.PLAYS[play][1] : words.PAUSED);
      if (calm && play) rushOn();
    },
    back: undo,
  });
  const show = () => { panel.set(hydra, copies, play); panel.change(null, []); };
  function start(id: string) {
    begin();
    hydra = id;
    play = null;
    past = [];
    turn = fresh(hydraOf(id));
    follow(calm);
    if (calm) rest();
    show();
  }
  function undo() {
    begin();
    play = null;
    const last = past.pop();
    if (last) { turn = last; follow(calm, false); if (calm) rest(); }
    show();
    say(last ? words.BACK : words.NO_BACK);
  }
  const rest = () => body.step(Infinity, 40, 0);
  /** Without motion, a strategy plays a stretch of the game at once */
  const rushOn = () => {
    const since = performance.now();
    while (play && turn.h.length && performance.now() - since < 120) {
      const s = pick(turn.h, play, copiesNow());
      if (!s || !chop(s, copiesNow(), 4)) break;
    }
    follow(true);
    rest();
    play = null;
    show();
    say(turn.h.length ? `${words.cutsOf(turn.cuts)} made, ${words.headsOf(heads(turn.h), drawnHeads)}. ${words.PAUSED}` : words.dead(turn.cuts));
  };
  /** The visitor takes over. Whatever the opening was doing, the great hydra grows. */
  function begin() {
    if (free) return;
    free = true;
    told = words.STORY.length;
    body.bow = 0;
    past = [];
    turn = fresh(GREAT);
    follow(false);
    panel.show();
    show();
  }

  // ---- the opening
  let told = 0;
  /** The game of the opening is over, and the great hydra grows */
  let played = false;
  /** How many cuts have been made at each moment */
  const made = (t: number): number => {
    const first = TIMES.cut + 2.0;
    if (t < first) return 0;
    if (t < first + 3.6) return 1;
    if (t < TIMES.more) return 2;
    if (t < TIMES.lost + 4) return Math.floor(3 + (GAME.top - 3) * ((t - TIMES.more) / (TIMES.lost + 4 - TIMES.more)) ** 2.1);
    if (t < TIMES.turn + 0.4) return GAME.top;
    const end = TIMES.rain;
    const u = (t - TIMES.turn - 0.4) / (end - TIMES.turn - 0.4);
    const slow = 7;
    if (u < 1) return Math.floor(GAME.top + (GAME.cuts - slow - GAME.top) * (0.35 * u + 0.65 * smooth(u)));
    return Math.min(GAME.cuts - 1, GAME.cuts - slow + Math.floor((t - end) / 0.25)) + (t > TIMES.last ? 1 : 0);
  };
  const film = () => {
    while (told < words.STORY.length && clock >= words.STORY[told][0]) say(words.STORY[told++][1]);
    const goal = made(clock);
    const many = goal - turn.cuts;
    if (many > 0 && !played) {
      const falling = turn.cuts >= GAME.top;
      // Fewer petals for each, when a great many heads fall at once, and hardly any near the end, to keep the last head in sight
      for (let i = 0; i < many; i++) chop(game[turn.cuts], COPIES, turn.cuts < 3 ? 40 : falling ? (turn.cuts > GAME.cuts - 2 ? 40 : turn.cuts > GAME.cuts - 150 ? 2 : small ? 3 : 7) : 9, falling && goal < GAME.cuts - 400 ? 2.6 : 0.5);
    }
    if (!played) body.bow = smooth((clock - TIMES.last + 1.1) / 0.9);
    if (clock > TIMES.proof + 0.8 && !played) { played = true; body.bow = 0; turn = fresh(GREAT); changed = true; }
    if (clock > TIMES.over) { free = true; panel.show(); show(); }
    panel.figures(clock > 2.2);
  };
  follow(true);
  rest();
  if (calm) {
    for (let i = 0; i < (small ? 260 : 620); i++) {
      const a = any(0, 6.283), r = 1.9 + 3.6 * random() ** 1.6;
      letGo(tmp.set(Math.cos(a) * r - 0.5, 0.2, Math.sin(a) * r * 0.8), way.set(0, 0, 0), Math.floor(any(0, 2.999)), any(0.2, 0.3), -100, 0);
    }
    panel.show();
    show();
  } else {
    for (const l of body.limbs) if (!l.tall) l.bud = -1.5 - 2.5 * l.seed[2];
    for (let i = 0; i < 70; i++) { const a = any(0, 6.283), r = 1.9 + 2.6 * random(); letGo(tmp.set(Math.cos(a) * r, 0.2, Math.sin(a) * r), way.set(0, 0, 0), Math.floor(any(0, 2.999)), any(0.2, 0.28), -100, 0); }
  }

  // ---- the eye
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  const view = { wide: body.wide, high: body.high };
  const aim = new THREE.Vector3();
  const pointer = new THREE.Vector3();
  let pointing = false, pointed = 0;
  const lens = Math.tan((FOV * Math.PI) / 360);
  const setCamera = (dt: number) => {
    const ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    look.x += (look.toX + (calm ? 0 : 0.03 * Math.sin(clock * 0.16)) - look.x) * ease(5);
    look.y += (look.toY - look.y) * ease(5);
    // Room for the whole beast between the words and the buttons, and never nearer than a few steps
    // In the opening it steps back before the great hydra grows
    const ahead = !free && clock > TIMES.proof - 1.2;
    const wide = Math.max(small ? 1.9 : 2.6, body.wide, ahead ? 2.6 : 0), high = Math.max(3.1, body.high, ahead ? 5.2 : 0);
    // Quick to step back from a growing hydra, and slow to come nearer
    view.wide += (wide - view.wide) * ease(wide > view.wide ? 2.2 : 0.7);
    view.high += (high - view.high) * ease(high > view.high ? 2.2 : 0.7);
    const [top, bottom] = small ? [0.265, 0.645] : [0.235, 0.835];
    const across = (view.wide * 1.06) / (lens * camera.aspect);
    const upright = (view.high + 0.15) / ((bottom - top) * 2 * lens);
    const away = Math.max(across + 0.8, upright) + (small ? 0 : 0.6);
    const yaw = 0.05 + look.x, pitch = look.y;
    camera.position.set(Math.sin(yaw) * away, Math.max(0.5, EYE + Math.sin(pitch) * away), Math.cos(yaw) * Math.cos(pitch) * away);
    aim.set(0, EYE + 0.02, 0);
    camera.fov = FOV;
    camera.near = 0.4;
    camera.far = 160;
    camera.up.set(0, 1, 0);
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    // The foot of the basin stands at `bottom`. The lens is shifted, so that walls stay upright.
    const foot = bottom - EYE / (2 * lens * away);
    camera.projectionMatrix.elements[9] = -(1 - 2 * foot);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    // They look at us, or at whatever points at them
    pointed = Math.max(0, pointed - dt);
    if (!calm && (pointing || pointed > 0)) {
      tmp.copy(pointer).unproject(camera).sub(camera.position).normalize();
      tmp.multiplyScalar((away * 0.5) / Math.max(0.2, -tmp.dot(aim.copy(camera.position).setY(0).normalize()))).add(camera.position);
    } else tmp.copy(camera.position).setY(camera.position.y + 0.5);
    body.look.lerp(tmp, ease(4));
  };
  const spotOnScreen = (p: THREE.Vector3) => { tmp.copy(p).project(camera); return [(tmp.x + 1) * 0.5 * size.w, (1 - tmp.y) * 0.5 * size.h]; };
  const headAt = (x: number, y: number, far: number): Limb | null => {
    let best: Limb | null = null, least = Infinity;
    const scale = size.h / (2 * lens);
    for (const l of body.limbs) {
      if (l.tall || l.grow < 0.5) continue;
      const [a, b] = spotOnScreen(l.tip);
      const d = camera.position.distanceTo(l.tip);
      const reach = Math.max(small ? 24 : 16, (body.flower * 0.95 * scale) / d);
      const off = Math.hypot(a - x, b - y) / reach;
      // Of two that overlap, the nearer one
      const score = off + d * 0.06;
      if (off < far && score < least) { least = score; best = l; }
    }
    return best;
  };
  /** Where a drawn head is in the whole hydra */
  const spotOf = (l: Limb): Spot | null => {
    const go = (k: Knot, path: Spot): Spot | null => {
      if (k.id === l.id) return path;
      for (let i = 0; i < k.kids.length; i++) { const s = go(k.kids[i], [...path, i]); if (s) return s; }
      return null;
    };
    return go(turn.root, []);
  };

  // ---- every picture
  let keen: Limb | null = null;
  const send = () => {
    const { limbs } = body;
    let heads_ = 0;
    const t = uniforms.uTime.value;
    limbs.forEach((l, i) => {
      const p = l.parent;
      const inside = Math.hypot(l.tip.x / (body.wide * 0.95), (l.tip.y - body.high * 0.35) / (body.high * 0.62), (l.tip.z - 0.2) / (body.wide * 0.62));
      const lit = smooth((inside - 0.15) / 0.7);
      const foot = p ? p.thick * 0.92 : l.thick * 1.18;
      neckList.iFrom.setXYZW(i, l.from.x, l.from.y, l.from.z, Math.min(foot, l.thick * 1.45));
      neckList.iTo.setXYZW(i, l.to.x, l.to.y, l.to.z, l.thick);
      neckList.iStart.setXYZW(i, l.start.x, l.start.y, l.start.z, l.grow);
      neckList.iEnd.setXYZW(i, l.end.x, l.end.y, l.end.z, l.seed[3]);
      neckList.iMore.setXYZW(i, l.family, p ? 0 : 1, lit, l.tall || !p ? 1 : 0.75);
      if (l.tall) return;
      const k = heads_++;
      const open = Math.max(0, l.bud);
      const breath = 0.03 * Math.sin(t * 0.9 + l.seed[0] * 30);
      l.keen += ((l === keen ? 1 : 0) - l.keen) * 0.15;
      const beat = (t * (0.16 + 0.1 * l.seed[1]) + l.seed[2] * 9) % 1;
      const blink = calm ? 1 : smooth(Math.abs(beat - 0.03) / 0.025);
      headList.iPlace.setXYZW(k, l.tip.x, l.tip.y, l.tip.z, body.flower * (0.25 + 0.75 * smooth(l.grow)) * (0.55 + 0.45 * smooth(open)) * (0.9 + 0.2 * l.seed[3]) * (1 + 0.14 * l.keen));
      headList.iFace.setXYZW(k, l.face.x, l.face.y, l.face.z, Math.max(0, smooth(open) * (0.80 + 0.14 * l.seed[1] + breath + 0.10 * l.keen) - 0.42 * l.sulk));
      headList.iOwn.setXYZW(k, l.seed[0], l.kind, Math.min(blink, smooth(open * 1.4 - 0.4)) * (1 - 0.55 * l.sulk), lit);
    });
    for (const a of [...Object.values(neckList), ...Object.values(headList)]) a.needsUpdate = true;
    const far = heads_ > (small ? 24 : 75) ? 1 : 0;
    [0, 1].forEach((k) => {
      neckMesh[k].visible = headMesh[k].visible = k === far;
      neckShapes[k].instanceCount = limbs.length;
      headShapes[k].instanceCount = heads_;
    });
  };
  const castShade = () => {
    for (const c of casts) c.mesh.material = c.dark;
    const others = scene.children.filter((c) => c.visible && !casts.some((k) => k.mesh === c));
    for (const o of others) o.visible = false;
    renderer.setRenderTarget(shade);
    renderer.clear();
    renderer.render(scene, sunEye);
    renderer.setRenderTarget(null);
    for (const o of others) o.visible = true;
    for (const c of casts) c.mesh.material = c.lit;
  };

  let wait = 0, drift = 2, counted = 0;
  let rush = 0;
  stage.run((dt, time) => {
    clock = time;
    if (!calm) uniforms.uTime.value = 40 + clock;
    uniforms.uSharp.value = stage.rows / size.h;
    if (!free) film();
    else if (play && !calm) {
      wait -= dt;
      if (wait <= 0) {
        // Faster as the fight drags on, as in the lesson
        const many = 1 + Math.floor(turn.cuts / 25);
        wait = turn.cuts < 25 ? 0.42 - 0.01 * turn.cuts : 0.12;
        const since = performance.now();
        for (let i = 0; i < many && play; i++) {
          const before = turn;
          const s = pick(turn.h, play, copiesNow());
          if (s && !chop(s, copiesNow(), many > 3 ? 5 : 14, 0.4)) { play = null; show(); say(words.tooBig(KEPT)); break; }
          if (i === 0) past = [...past.slice(-199), before];
          if (!turn.h.length) { play = null; show(); say(words.dead(turn.cuts)); }
          if (performance.now() - since > 9) break;
        }
      }
    }
    const before = turn.cuts;
    if (changed) follow(false);
    const busy = !free && clock > TIMES.more ? smooth((clock - TIMES.more - 3) / 5) * (clock < TIMES.rain ? 1 : 0) : play ? Math.min(1, turn.cuts / 90) : 0;
    rush += (busy - rush) * (1 - Math.exp(-dt * 3));
    if (!calm) body.step(dt, 40 + clock, rush);
    setCamera(dt);
    // Now and then a petal comes loose by itself
    if (!calm && (drift -= dt) < 0) {
      drift = 0.5 + random() * 0.9;
      const l = body.limbs[Math.floor(random() * body.limbs.length)];
      if (l && !l.tall && l.bud > 0.9) letGo(l.tip, way.copy(l.face).multiplyScalar(0.5), l.kind, body.flower * 0.8, uniforms.uTime.value, 0.1);
    }
    send();
    sendLoose();
    if ((counted -= dt) <= 0 || before !== turn.cuts) {
      counted = 0.12;
      const n = heads(turn.h);
      panel.count(turn.h.length ? `${words.headsOf(n, drawnHeads)}, ${words.cutsOf(turn.cuts)}` : `No hydra left, ${words.cutsOf(turn.cuts)}`);
      panel.size(ordinal(turn.h));
    }
    castShade();
  }, () => {
    shade.depthTexture!.needsUpdate = true;
    setCamera(1);
  });
  setCamera(10);

  // ---- the visitor
  let entered = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['0', '1', '2', '3'].includes(k)) { begin(); copies = +k; show(); say(words.copied(+k)); }
    const s = ({ n: 'nearest', f: 'furthest', g: 'greedy' } as const)[k as 'n' | 'f' | 'g'];
    if (s) { begin(); if (!turn.h.length) start(hydra); play = play === s ? null : s; show(); say(play ? words.PLAYS[play][1] : words.PAUSED); if (calm && play) rushOn(); }
    if (k === 'u') undo();
    if (k === 'h') { begin(); const i = KINDS.findIndex(([id]) => id === hydra); const [id, title] = KINDS[(i + 1) % KINDS.length]; start(id); say(words.grown(title, heads(turn.h))); }
    if (k === 'i') { begin(); panel.about(!panel.open); }
    if (e.key === 'Escape') { if (panel.open) { panel.about(false); return; } copies = 1; look.toX = look.toY = 0; start('great'); say(words.INVITE); }
  };
  container.addEventListener('keydown', keys);

  return {
    hover(at) {
      pointing = !!at;
      keen = null;
      if (!at) return;
      pointer.set((at.x / size.w) * 2 - 1, 1 - (at.y / size.h) * 2, 0.5);
      if (free) keen = headAt(at.x, at.y, 1);
      container.style.cursor = keen ? 'pointer' : '';
    },
    drag(dx, dy, at) {
      look.toX = Math.max(-0.62, Math.min(0.62, look.toX - (dx / size.w) * 1.5));
      look.toY = Math.max(-0.06, Math.min(0.42, look.toY + (dy / size.h) * 1.0));
      if (at) { pointer.set((at.x / size.w) * 2 - 1, 1 - (at.y / size.h) * 2, 0.5); pointed = 0.8; }
    },
    tap(x, y) {
      if (!free) { begin(); say(words.INVITE); entered = false; return; }
      pointer.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5);
      pointed = 0.9;
      const byKey = entered;
      entered = false;
      if (!turn.h.length) { start(hydra); say(words.grown(KINDS.find(([k]) => k === hydra)![1], heads(turn.h))); return; }
      const l = headAt(x, y, byKey ? Infinity : 1.15);
      const spot = l && spotOf(l);
      if (!spot) { say(words.MISSED); return; }
      if (play) { play = null; show(); }
      const [before, n] = [turn.h, copiesNow()];
      if (!strike(spot)) return;
      // The neck on the ground that was cut, before and after: one power, and what takes its place
      const neck = before[spot[0]];
      const now = spot.length === 1 ? [] : turn.h.slice(spot[0], spot[0] + (spot.length === 2 ? n + 1 : 1));
      panel.change(ordinal([neck]), ordinal(now));
      follow(calm);
      if (calm) rest();
      report(spot.length, n, before);
    },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.style.cursor = '';
      panel.dispose();
      shade.depthTexture?.dispose();
      shade.dispose();
      for (const c of casts) c.dark.dispose();
      for (const g of [...neckShapes, ...headShapes]) g.dispose();
      stage.dispose();
    },
  };
}

