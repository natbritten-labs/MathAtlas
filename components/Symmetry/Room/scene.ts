import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { away, compose, gestureOf, placeOf, rulesNear, symmetries, WALLPAPER_GROUPS, type Gesture, type Motion, type Place, type Rule } from '@/lib/symmetry/wallpaper';
import { CLOTH_FRAGMENT, CLOTH_VERTEX, HEIGHT_FRAGMENT, MARK_FRAGMENT, SEWN_FRAGMENT, SEWN_VERTEX } from './shaders';
import { grounds, sprig } from './sprig';
import { AREA, SETTINGS } from './settings';

type P2 = [number, number];
interface Copy {
  plant: number;
  size: number;
  /** The symmetry that puts it there */
  motion: Motion;
  /** Its way there: from where, from when, for how long, and round which point if it swings */
  from: Place;
  at: number;
  time: number;
  round: P2 | null;
  born: number;
  gone: number;
}
/** A rule being shown: a round piece of the wall is lifted, moved by it, and laid down again */
interface Show extends Gesture { rule: Rule; since: number }

const FOV = 26;
/** More copies than any window needs */
const MOST = 700;
/** How long a sprig takes to grow, and to find its new place when the pattern changes, in seconds */
const GROWING = 4.5;
const MOVING = 2.6;
/** The opening. The four copies come one after another, then the wall grows, and then the pattern changes. */
const ACTS = { mirror: 8.2, turn: 11, wall: 14.4, changes: [[22.6, 9], [27.4, 12], [32, 7], [36.4, 16]] as P2[], end: 41 };
/** An untouched wall goes on to the next pattern after this long */
const PATIENCE = 21;

/** How far a hand can move the sprig from its place */
const REACH = 0.8;

/** What each kind has, in words */
const ABOUT = [
  'steps only', 'half turns', 'mirrors', 'glides', 'mirrors, with glides between them', 'mirrors both ways, and half turns',
  'mirrors one way, glides the other, and half turns', 'glides both ways, and half turns', 'mirrors and glides both ways, and half turns', 'quarter turns',
  'quarter turns, all on mirrors', 'quarter turns away from the mirrors', 'third turns', 'third turns, all on mirrors', 'third turns, some off the mirrors',
  'sixth turns', 'sixth turns and mirrors',
];

/** Which cloth each kind is sewn on, so that neighbours differ */
const DYED = [1, 2, 3, 1, 2, 0, 1, 3, 0, 1, 2, 0, 2, 1, 3, 2, 0];
/** Four cloths. The threads go from dark to light: madder, rose, cream, sage, moss, blue, ochre, gold and ink. */
const GREENS = ['#1c4a34', '#4f8a4c', '#a9c96a', '#0d3a3c', '#1f7268', '#6cb898'];
const BLUES = ['#0f2f80', '#1f6cc4', '#8fd0f0'];
const GOLDS = ['#a34a0e', '#e8942a', '#ffd06a', '#8a4a10', '#dc9a34', '#ffdf92', '#04050c', '#0a0c18', '#20263c'];
const REDS = ['#6d0a14', '#c2202a', '#ee4a3c'];
const ROSES = ['#b8323c', '#ee7466', '#ffb79c'];
const CREAMS = ['#d98d5c', '#f6d9a6', '#fff4dc'];
const CLOTHS = [
  { cloth: '#0c1b4a', threads: [...REDS, ...ROSES, ...CREAMS, ...GREENS, ...BLUES, ...GOLDS] },
  { cloth: '#5c0c18', threads: ['#c98a5a', '#f3d7ae', '#fff3dc', '#c4505a', '#f49a86', '#ffd6bc', '#c2620e', '#f2ab3c', '#ffe08c', ...GREENS, ...BLUES, ...GOLDS] },
  { cloth: '#07372f', threads: ['#8a1238', '#d8385e', '#ff8a92', '#c65a6a', '#f8a8a0', '#ffe0cc', ...CREAMS, '#35602a', '#86a838', '#dfe07a', '#1d5a3a', '#4a9a58', '#a8d88a', ...BLUES, ...GOLDS] },
  { cloth: '#2a1038', threads: ['#a8440c', '#ec8a22', '#ffc85c', '#b4283a', '#e8584a', '#ffa88a', ...CREAMS, ...GREENS, '#134a78', '#2a90b8', '#a0e4e4', ...GOLDS] },
].map((c) => ({ cloth: new THREE.Color(c.cloth), threads: c.threads.map((t) => new THREE.Color(t)) }));

const put = (x: number, y: number, turn: number): Motion => ({ a: Math.cos(turn), b: -Math.sin(turn), c: Math.sin(turn), d: Math.cos(turn), e: x, f: y });
/** A new Vector4 has a 1 at its end */
const none = () => new THREE.Vector4(0, 0, 0, 0);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.06, radius: 0.2, threshold: 1.1 }, sharpness: { max: 1.75, min: 0.7 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = FOV;
  camera.near = 0.3;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;

  // ---- heights, seen from straight above, for shadows
  const heights = new THREE.WebGLRenderTarget(small ? 1024 : 2048, small ? 1024 : 2048, {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  const above = new THREE.OrthographicCamera(-1, 1, 1, -1, -5, 5);
  const low = new THREE.Scene();

  const shared = {
    uClock: { value: 0 }, uBreath: { value: none() }, uThreads: { value: CLOTHS[0].threads.map((c) => c.clone()) },
    uHeights: { value: heights.texture }, uWindow: { value: new THREE.Vector4(0, 0, 1, 1) }, uSun: { value: new THREE.Vector3(0, 0, 1) },
    uCloth: { value: CLOTHS[0].cloth.clone() }, uPixel: { value: 0.01 }, uTexel: { value: 0.01 },
    uAt: { value: new THREE.Vector2() }, uLine: { value: new THREE.Vector2(1, 0) },
  };
  const wall = { ...shared, uCarry: { value: none() }, uCut: { value: none() }, uShade: { value: new THREE.Vector4(0, 0, 0, 1) }, uSunRest: shared.uSun };
  const lifted = { ...shared, uCarry: { value: none() }, uCut: { value: new THREE.Vector4(0, 0, 1, 1) }, uShade: wall.uShade, uSunRest: { value: new THREE.Vector3(0, 0, 1) } };
  const sewn = (uniforms: typeof wall, fragmentShader: string) => new THREE.ShaderMaterial({ vertexShader: SEWN_VERTEX, fragmentShader, uniforms, side: THREE.DoubleSide });
  const [onWall, onPiece, fromAbove] = [sewn(wall, SEWN_FRAGMENT), sewn(lifted, SEWN_FRAGMENT), sewn(wall, HEIGHT_FRAGMENT)];

  // ---- the copies: one crowd for each plant, on the wall and on the lifted piece
  const shapes = { near: sprig(small ? 0.8 : 1), far: [sprig(small ? 0.5 : 0.62), ...grounds(small ? 0.5 : 0.62)] };
  const crowd = () => ({ place: new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), life: new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3) });
  const dress = (shape: THREE.InstancedBufferGeometry, { place, life }: ReturnType<typeof crowd>) => {
    const g = new THREE.InstancedBufferGeometry();
    for (const name of Object.keys(shape.attributes)) g.setAttribute(name, shape.attributes[name]);
    g.setIndex(shape.index);
    g.setAttribute('iPlace', place);
    g.setAttribute('iLife', life);
    g.instanceCount = 0;
    return g;
  };
  const add = (to: THREE.Scene | THREE.Group, g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    to.add(mesh);
    return mesh;
  };
  const piece = new THREE.Group();
  scene.add(piece);
  const crowds = shapes.far.map((shape) => {
    const [all, some] = [crowd(), crowd()];
    const [g, h] = [dress(shape, all), dress(shape, some)];
    return { all, some, g, h, mesh: add(scene, g, onWall), under: add(low, g, fromAbove), over: add(piece, h, onPiece) };
  });
  const close = dress(shapes.near, crowds[0].all);
  const closeUp = add(scene, close, onWall);

  const sheet = new THREE.PlaneGeometry(1, 1);
  const cloth = add(scene, sheet, new THREE.ShaderMaterial({ vertexShader: CLOTH_VERTEX, fragmentShader: CLOTH_FRAGMENT, uniforms: wall }));
  add(piece, sheet, new THREE.ShaderMaterial({ vertexShader: CLOTH_VERTEX, fragmentShader: CLOTH_FRAGMENT, uniforms: lifted, side: THREE.DoubleSide }));
  const marking = (carry: THREE.IUniform<THREE.Vector4>, z: number) => {
    const uniforms = { ...shared, uCarry: carry, uCentre: { value: new THREE.Vector2() }, uMark: { value: none() }, uSize: { value: 0.3 } };
    const mesh = add(scene, sheet, new THREE.ShaderMaterial({
      vertexShader: CLOTH_VERTEX, fragmentShader: MARK_FRAGMENT, uniforms, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    mesh.position.z = z;
    mesh.renderOrder = 5;
    return { mesh, uniforms };
  };
  const mark = marking({ value: none() }, 0.3);
  const rim = marking(lifted.uCarry, 0.12);

  // ---- the words below, and the quiet behind the words above
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  const dim = (extent: string, at: string) => `radial-gradient(${extent} at 50% ${at},rgb(4 5 16/.84),rgb(4 5 16/.78) 38%,rgb(4 5 16/.55) 62%,rgb(4 5 16/.2) 84%,transparent)`;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(31rem,96vw) 8.6rem', 'max(8.1rem,calc(7.5svh + 3.8rem))')}`;
  const panel = document.createElement('div');
  panel.style.cssText = `position:absolute;left:0;right:0;bottom:0;padding:4rem 0 4.4rem;background:${dim('min(19rem,80vw) 8.4rem', 'calc(100% - 4.6rem)')};display:flex;flex-direction:column;align-items:center;gap:.45rem;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.85);text-shadow:0 1px 8px rgb(4 5 16);transition:opacity 1.2s;opacity:0;visibility:hidden`;
  const about = document.createElement('div');
  about.style.cssText = 'padding:0 1.5rem;text-align:center';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;align-items:center;gap:.7rem';
  const name = document.createElement('div');
  name.style.cssText = 'min-width:8.2rem;text-align:center;font-variant-numeric:tabular-nums';
  const button = (text: string, label: string, by: number) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.setAttribute('aria-label', label);
    b.style.cssText = 'pointer-events:auto;cursor:pointer;width:2.6rem;height:2.6rem;border-radius:99px;background:rgb(4 5 16/.6);border:1px solid rgb(255 214 140/.4);font:inherit;font-size:1.25rem;line-height:1;color:inherit';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => { touch(); change((kind + by + 17) % 17); });
    return b;
  };
  row.append(button('\u2039', 'Previous kind of symmetry', -1), name, button('\u203a', 'Next kind of symmetry', 1));
  panel.append(about, row);
  container.append(shade, panel);
  const tell = () => {
    about.textContent = `${ABOUT[kind][0].toUpperCase()}${ABOUT[kind].slice(1)}`;
    name.textContent = `${WALLPAPER_GROUPS[kind].name}, ${kind + 1} of 17`;
  };

  // ---- which pattern, and how the copies get there
  let kind = calm ? 16 : 5;
  let copies: Copy[] = [];
  let laid: P2 = [0, 0];          // half the size of the wall that has copies
  let now = 0;
  let opened = calm;
  let acts = calm ? [] : [...ACTS.changes];
  let touched = 0;
  let hint = 0;
  let show: Show | null = null;
  const pull: P2 = [0, 0];        // how far a hand has moved the sprig, in its own frame
  const sway = { x: 0, y: 0, vx: 0, vy: 0 };
  const held = { copy: null as Copy | null, at: -9 };
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  const view = { x: 0, y: 0, tall: 11 };

  const tallness = () => (size.h > size.w ? 12.5 : 10.4);
  const seat = (plant: number, k: number, which = 0): { motion: Motion; size: number } => {
    const [, x, y, turn, scale] = plant ? SETTINGS[k].ground[which] : [0, ...SETTINGS[k].place, 1];
    return { motion: put(x, y, turn), size: scale };
  };
  /** Every copy the wall needs, in its place */
  const lay = (k: number): Copy[] => {
    const tall = tallness();
    const [across, up] = laid = [(tall / 2) * (size.w / size.h) + 2.7, tall / 2 + 2.7];
    const list: Copy[] = [];
    const cast = (plant: number, at: Motion, scale: number) => {
      for (const motion of symmetries(WALLPAPER_GROUPS[k], AREA, [at.e, at.f], [0, 0], across, up)) {
        const c: Copy = { plant, size: scale, motion: compose(motion, at), from: [0, 0, 0, 0], at: -99, time: 1, round: null, born: -99, gone: Infinity };
        c.from = placeOf(c.motion);
        list.push(c);
      }
    };
    const main = seat(0, k);
    cast(0, main.motion, main.size);
    SETTINGS[k].ground.forEach(([plant], i) => { const g = seat(plant, k, i); cast(plant, g.motion, g.size); });
    return list;
  };
  /** Where the copy belongs, now that a hand has moved the sprig */
  const goal = (c: Copy): Place => placeOf(c.plant ? c.motion : compose(c.motion, put(pull[0], pull[1], 0)));
  const place = (c: Copy): [Place, number] => {
    const to = goal(c);
    const t = (now - c.at) / c.time;
    if (t >= 1) return [to, 0];
    const e = smooth(t);
    const bend = Math.atan2(Math.sin(to[2] - c.from[2]), Math.cos(to[2] - c.from[2]));
    const p: Place = [lerp(c.from[0], to[0], e), lerp(c.from[1], to[1], e), c.from[2] + bend * e, lerp(c.from[3], to[3], e)];
    if (c.round) {
      const [x, y, a] = [c.from[0] - c.round[0], c.from[1] - c.round[1], Math.PI * e];
      p[0] = c.round[0] + x * Math.cos(a) - y * Math.sin(a);
      p[1] = c.round[1] + x * Math.sin(a) + y * Math.cos(a);
      p[2] = c.from[2] + a;
    }
    return [p, Math.sin(Math.PI * e) * (0.16 + 0.95 * Math.abs(Math.sin(p[3])))];
  };
  const grown = (c: Copy) => Math.min(1, Math.max(0, (now - c.born) / (c.plant ? 2 : GROWING))) * Math.min(1, Math.max(0, 1 - (now - c.gone) / 0.9));

  /** The old copies let go, and each goes to the nearest place that is free in the new pattern */
  const change = (k: number) => {
    show = null;
    kind = k;
    tell();
    const old = copies.filter((c) => c.gone > now);
    const next = lay(k);
    if (!calm) {
      const froms = old.filter((c) => !c.plant).map((c) => ({ c, p: place(c)[0], used: false }));
      pull[0] = pull[1] = 0;
      const sprigs = next.filter((c) => !c.plant);
      const pairs = sprigs.flatMap((c) => froms.map((f) => ({ c, f, d: Math.hypot(c.from[0] - f.p[0], c.from[1] - f.p[1]) + 0.25 * Math.abs(Math.sin((c.from[2] - f.p[2]) / 2)) + (Math.abs(c.from[3] - f.p[3]) > 1 ? 0.3 : 0) })))
        .filter((q) => q.d < 3).sort((a, b) => a.d - b.d);
      const settled = new Set<Copy>();
      for (const { c, f } of pairs) {
        if (f.used || settled.has(c)) continue;
        f.used = true;
        settled.add(c);
        const wait = Math.hypot(...c.from.slice(0, 2)) * 0.11;
        Object.assign(c, { from: f.p, at: now + wait, time: MOVING, born: f.c.born });
      }
      for (const c of next) {
        const wait = Math.hypot(c.from[0], c.from[1]) * 0.11;
        if (c.plant) c.born = now + wait + MOVING * 0.75;
        else if (!settled.has(c)) c.born = now + wait - 1;
      }
      for (const f of froms) if (!f.used) f.c.gone = now;
      const leaving = old.filter((c) => c.plant || froms.some((f) => f.c === c && !f.used));
      for (const c of leaving) c.gone = Math.min(c.gone, now);
      copies = [...next, ...leaving];
    } else {
      pull[0] = pull[1] = 0;
      copies = next;
    }
  };

  /** The visitor takes over, whatever is going on */
  const touch = () => {
    touched = now;
    acts = [];
    panel.style.opacity = '1';
    panel.style.visibility = '';
    if (opened) return;
    opened = true;
    for (const c of copies) { c.born = Math.min(c.born, now); if (c.at > now) c.at = -99; }
  };

  // ---- the opening: one sprig, its reflection, both turned half way round, and then the rest
  let first: { one: Place; middle: P2 } | null = null;
  const begin = () => {
    copies = lay(kind);
    tell();
    if (calm) { panel.style.opacity = '1'; panel.style.visibility = ''; return; }
    const near = (list: Copy[], [x, y]: Place | P2) => list.reduce((a, b) => (Math.hypot(a.from[0] - x, a.from[1] - y) <= Math.hypot(b.from[0] - x, b.from[1] - y) ? a : b));
    const sprigs = copies.filter((c) => !c.plant);
    const like = (over: boolean, upright: boolean) => sprigs.filter((c) => (c.from[3] > 1) === over && Math.cos(c.from[2]) > 0 === upright);
    const one = near(like(false, true), [0, 0]);
    const two = near(like(true, true), one.from);
    const three = near(like(false, false), one.from);
    const middle: P2 = [(one.from[0] + three.from[0]) / 2, (one.from[1] + three.from[1]) / 2];
    const four = near(like(true, false), [2 * middle[0] - two.from[0], 2 * middle[1] - two.from[1]]);
    first = { one: one.from, middle };
    for (const c of copies) c.born = ACTS.wall + 0.42 * Math.hypot(c.from[0] - middle[0], c.from[1] - middle[1]) + (c.plant ? 2.4 : -0.6);
    const set = (c: Copy, from: Copy, at: number, round: P2 | null) => Object.assign(c, { from: [...from.from], born: at, at, time: 2.3, round });
    set(three, one, ACTS.turn, middle);
    set(four, two, ACTS.turn, middle);
    set(two, one, ACTS.mirror, null);
    one.born = 0.7;
    fresh.push(two, three, four);
  };
  /** Copies that come out of another copy are whole from the start */
  const fresh: Copy[] = [];

  /** Where a place on the screen lies on the wall */
  const ray = new THREE.Vector3();
  const touchAt = (x: number, y: number): P2 => {
    camera.updateMatrixWorld();
    ray.set((2 * x) / size.w - 1, 1 - (2 * y) / size.h, 0.5).unproject(camera).sub(camera.position);
    const t = -camera.position.z / ray.z;
    return [camera.position.x + ray.x * t, camera.position.y + ray.y * t];
  };
  const pieceRadius = () => Math.min(view.tall * camera.aspect * 0.4, view.tall * 0.27);

  const showRule = (at: P2) => {
    const weigh = (r: Rule) => (r.kind === 'step' ? 50 : away(r, at) - (r.kind === 'turn' ? 0.3 : r.kind === 'mirror' ? 0.12 : 0));
    const rule = rulesNear(WALLPAPER_GROUPS[kind], AREA, at, 2.5).reduce((a, b) => (weigh(a) <= weigh(b) ? a : b));
    show = { ...gestureOf(rule, at), rule, since: now };
    const lands = 'and every branch lands exactly on another.';
    say(rule.kind === 'turn' ? `A turning point of order ${rule.order}. Turn the wall by ${360 / rule.order}° about it, ${lands}`
      : rule.kind === 'mirror' ? `A mirror line. Turn the wall over along it, ${lands}`
      : rule.kind === 'glide' ? `A glide line. Turn the wall over along it and slide it along the line, ${lands}`
      : `This pattern has no turns or mirrors. Slide the wall by one step, ${lands}`);
    hint = now + 11;
  };

  /** Move the lifted piece, its shadow and the marks */
  const perform = () => {
    piece.visible = rim.mesh.visible = false;
    mark.mesh.visible = !!show;
    wall.uShade.value.z = 0;
    if (!show) return;
    const t = calm ? 6 : now - show.since;
    if (t > 12 && !calm) { show = null; mark.mesh.visible = false; return; }
    const radius = pieceRadius();
    const up = smooth((t - 0.5) / 0.8) * (1 - smooth((t - 4.4) / 0.8));
    const go = smooth((t - 1.3) / 3);
    const over = show.over * go;
    shared.uAt.value.set(...show.at);
    shared.uLine.value.set(...show.line);
    const lift = 0.45 * up + radius * 0.96 * Math.abs(Math.sin(over));
    lifted.uCarry.value.set(show.turn * go, over, show.slide * go, lift);
    lifted.uCut.value.set(show.at[0], show.at[1], radius, 1);
    piece.visible = rim.mesh.visible = !calm && t > 0.45 && t < 5.25;
    const sun = shared.uSun.value;
    const [mx, my] = [show.at[0] + show.line[0] * show.slide * go, show.at[1] + show.line[1] * show.slide * go];
    wall.uCut.value.z = radius;
    wall.uShade.value.set(mx - (sun.x / sun.z) * lift * 0.5, my - (sun.y / sun.z) * lift * 0.5, 0.72 * up, Math.abs(Math.cos(over)));
    // The light, seen from where the piece came from
    const [ca, sa] = [Math.cos(show.turn * go), Math.sin(show.turn * go)];
    const [sx, sy] = [sun.x * ca + sun.y * sa, sun.y * ca - sun.x * sa];
    const [along, beside] = [sx * show.line[0] + sy * show.line[1], (sy * show.line[0] - sx * show.line[1]) * Math.cos(over)];
    lifted.uSunRest.value.set(along * show.line[0] - beside * show.line[1], along * show.line[1] + beside * show.line[0], sun.z).normalize();
    const { rule } = show;
    const sides = { turn: rule.kind === 'turn' ? rule.order : 0, mirror: -1, glide: -2, step: -3 }[rule.kind];
    mark.uniforms.uCentre.value.set(...show.at);
    mark.uniforms.uMark.value.set(sides, smooth(t / 0.6) * (calm ? 1 : 1 - smooth((t - 10.5) / 1.4)), 0, 0);
    rim.uniforms.uCentre.value.set(...show.at);
    rim.uniforms.uMark.value.set(-3, 0, radius, up);
    if (piece.visible) {
      const count = crowds.map(() => 0);
      crowds.forEach((c, k) => {
        for (let i = 0; i < c.g.instanceCount; i++) {
          const [x, y] = [c.all.place.getX(i), c.all.place.getY(i)];
          if (Math.hypot(x - show!.at[0], y - show!.at[1]) > radius + 1.6) continue;
          const j = count[k]++;
          c.some.place.setXYZW(j, x, y, c.all.place.getZ(i), c.all.place.getW(i));
          c.some.life.setXYZ(j, c.all.life.getX(i), c.all.life.getY(i), c.all.life.getZ(i));
        }
      });
      crowds.forEach((c, i) => { c.h.instanceCount = count[i]; c.some.place.needsUpdate = c.some.life.needsUpdate = true; });
    }
  };

  /** The camera comes close for the first sprig, and draws back as the others come */
  const frame = (dt: number) => {
    const wide = size.w / size.h;
    const all = tallness();
    let to = [0, 0, all];
    if (!opened && first) {
      const one = Math.max(3.95, 2.35 / wide);
      const two = Math.max(4.1, 3.5 / wide);
      const four = Math.max(6.9, 3.7 / wide);
      const [a, b, c] = [smooth((now - 7.4) / 2.6), smooth((now - 10.4) / 2.6), smooth((now - ACTS.wall + 0.4) / 6.5)];
      const mix3 = (p: number[], q: number[], t: number) => p.map((v, i) => lerp(v, q[i], t));
      const near = 1 - 0.1 * smooth((8 - now) / 7);
      to = mix3([first.one[0], first.one[1] + one * 0.055, one * near], [first.middle[0], first.one[1] + two * 0.055, two], a);
      to = mix3(to, [first.middle[0], first.middle[1] + four * 0.04, four], b);
      to = mix3(to, [0, 0, all], c);
      [view.x, view.y, view.tall] = to;
    } else {
      const near = calm ? 1 : Math.min(1, dt * 1.6);
      to[2] *= calm ? 1 : 0.95 + 0.05 * Math.cos(now * 0.11);
      view.x += (to[0] - view.x) * near;
      view.y += (to[1] - view.y) * near;
      view.tall += (to[2] - view.tall) * near;
    }
    const ease = calm ? 1 : Math.min(1, dt * 2.5);
    look.x += (look.toX - look.x) * ease;
    look.y += (look.toY - look.y) * ease;
    const t = calm ? 0 : now;
    const [tx, ty] = [0.05 * Math.sin(t * 0.21) + 0.1 * look.x, -0.09 + 0.04 * Math.sin(t * 0.17) + 0.07 * look.y];
    const far = view.tall / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.position.set(view.x + far * tx, view.y + far * ty, far * Math.sqrt(1 - tx * tx - ty * ty));
    camera.lookAt(view.x, view.y, 0);
    camera.far = far * 3;
    camera.updateProjectionMatrix();
    shared.uSun.value.set(-0.62 + 0.3 * Math.sin(t * 0.23) + 0.35 * look.x, 0.55 + 0.12 * Math.sin(t * 0.31), 0.72).normalize();
    shared.uPixel.value = view.tall / stage.rows;
    const [hx, hy] = [(view.tall / 2) * wide * 1.12 + 0.3, (view.tall / 2) * 1.12 + 0.3];
    shared.uWindow.value.set(view.x, view.y, hx, hy);
    shared.uTexel.value = (2 * Math.max(hx, hy)) / heights.width;
    above.left = -hx; above.right = hx; above.top = hy; above.bottom = -hy;
    above.position.set(view.x, view.y, 0);
    above.updateProjectionMatrix();
    cloth.scale.set(hx * 3, hy * 3, 1);
    cloth.position.set(view.x, view.y, 0);
    for (const m of [mark.mesh, rim.mesh]) { m.scale.copy(cloth.scale); m.position.x = view.x; m.position.y = view.y; }
    return [hx, hy];
  };

  const step = (dt: number, clock: number) => {
    now = clock;
    if (!copies.length) begin();
    if (!calm) {
      while (acts.length && now > acts[0][0]) change(acts.shift()![1]);
      if (!opened && now > ACTS.end) { opened = true; touched = now; panel.style.opacity = '1'; panel.style.visibility = ''; }
      if (opened && now - touched > PATIENCE) { touched = now; change((kind + 1) % 17); }
    }
    if (hint && now > hint && !(calm && show)) { hint = 0; say('Drag to move the branch, and every copy with it. Tap a place to see the rule that holds there.'); }
    const [hx, hy] = frame(dt);
    // Wind, the pull of a hand, and flowers that now and then close and open again
    const [ax, ay] = [-70 * sway.x - 6 * sway.vx, -70 * sway.y - 6 * sway.vy];
    sway.vx += ax * dt; sway.vy += ay * dt;
    sway.x += sway.vx * dt; sway.y += sway.vy * dt;
    const t = calm ? 3 : now;
    shared.uClock.value = t;
    const shut = calm ? 0.05 : 0.09 + 0.07 * Math.sin(t * 0.7) + 0.75 * Math.max(0, Math.sin(t * 0.31 - 1.9)) ** 12 * (opened ? 1 : 0);
    shared.uBreath.value.set(sway.x + 0.02 * Math.sin(t * 0.8), sway.y, 0.05 * Math.sin(t * 0.53) + 0.02 * Math.sin(t * 1.31), shut);
    // Threads and cloth change with the pattern
    const dye = CLOTHS[DYED[kind]];
    const soak = calm ? 1 : Math.min(1, dt * 1.1);
    shared.uCloth.value.lerp(dye.cloth, soak);
    shared.uThreads.value.forEach((c, i) => c.lerp(dye.threads[i], soak));

    const count = crowds.map(() => 0);
    copies = copies.filter((c) => now - c.gone < 1);
    for (const c of copies) {
      const g = fresh.includes(c) ? Number(now >= c.born) * Math.min(1, Math.max(0, 1 - (now - c.gone) / 0.9)) : grown(c);
      if (!g) continue;
      const [p, lift] = place(c);
      if (Math.abs(p[0] - view.x) > hx + 1.45 || Math.abs(p[1] - view.y) > hy + 1.45 || count[c.plant] >= MOST) continue;
      const { all } = crowds[c.plant];
      const i = count[c.plant]++;
      all.place.setXYZW(i, ...p);
      all.life.setXYZ(i, g, lift, c.size);
    }
    crowds.forEach((c, i) => { c.g.instanceCount = count[i]; c.all.place.needsUpdate = c.all.life.needsUpdate = true; });
    close.instanceCount = count[0];
    closeUp.visible = view.tall < 8 && count[0] < 14;
    crowds[0].mesh.visible = !closeUp.visible;
    perform();

    renderer.setRenderTarget(heights);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(low, above);
    renderer.setRenderTarget(null);
  };
  stage.run(step, () => {
    // A larger window needs more copies
    const tall = tallness();
    if (copies.length && (tall / 2) * (size.w / size.h) + 2.1 > laid[0] && opened) copies = lay(kind);
  });

  return {
    drag(dx, dy, at) {
      touch();
      const unit = view.tall / size.h;
      const from = at ? touchAt(at.x, at.y) : [view.x, view.y];
      if (now - held.at > 0.3 || !held.copy || !copies.includes(held.copy)) {
        const far = (c: Copy) => { const p = goal(c); return Math.hypot(p[0] - from[0], p[1] - from[1]); };
        held.copy = copies.filter((c) => !c.plant && c.gone > now).reduce((a, b) => (far(a) <= far(b) ? a : b));
      }
      held.at = now;
      show = null;
      if (hint) hint = Math.min(hint, now);
      // The copy under the finger follows it, and the others do the same in their own frames
      const { a, b, c, d } = held.copy.motion;
      const [x, y] = [dx * unit, -dy * unit];
      const [u, v] = [a * x + c * y, b * x + d * y];
      const next: P2 = [pull[0] + u, pull[1] + v];
      const far = Math.hypot(...next);
      // Further than this and the wall would show bare cloth
      pull[0] = next[0] * Math.min(1, REACH / far);
      pull[1] = next[1] * Math.min(1, REACH / far);
      if (calm) return;
      sway.vx = Math.max(-3, Math.min(3, sway.vx - u * 6));
      sway.vy = Math.max(-3, Math.min(3, sway.vy - v * 6));
    },
    tap(x, y) {
      touch();
      showRule(touchAt(x, y));
    },
    hover(at) {
      if (calm) return;
      look.toX = at ? (2 * at.x) / size.w - 1 : 0;
      look.toY = at ? 1 - (2 * at.y) / size.h : 0;
    },
    dispose() {
      shade.remove();
      panel.remove();
      heights.dispose();
      for (const g of [shapes.near, ...shapes.far]) g.dispose();
      for (const m of [onWall, onPiece, fromAbove]) m.dispose();
      stage.dispose();
    },
  };
}
