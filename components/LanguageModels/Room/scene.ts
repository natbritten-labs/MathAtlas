import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { reshape, sample, topIndices } from '@/lib/language-models/sampling';
import { mostLookedAt, unpackLooks, type Look } from '@/lib/language-models/workshop';
import { RECORDED } from '@/lib/language-models/workshop-run';
import { FORME_FRAGMENT, FORME_VERTEX, SHOP_FRAGMENT, SHOP_VERTEX, SORTS, THREAD_FRAGMENT, THREAD_VERTEX } from './shaders';
import type { Answer, Ask } from './story.worker';
import { castType, CELL_EMS, setLines, widthOf, type Spot, type Typeface } from './typeface';
import { ACTS, HINT } from './words';

const PITCH = 1.22; // from one line to the next
const HALF = 0.545; // half a body, front to back
const CASE = SORTS - 1; // sorts that can stand in the case
const HEADS = 20;
const LAYERS = 4;
/** Only the strongest glances are drawn, so that each thread can be seen */
const THREADS = 14;
/** The tallest sort, in ems, and the most ems a certain piece could stand if nothing limited it */
const TALL = 2.3;
const STEEP = 45;
/** Pieces the model can read at once. In a longer story it has forgotten the beginning. */
const CONTEXT = 128;
/** A story ends at the end of a sentence after so many pieces, or at last after so many */
const [LONG, LONGEST] = [104, 190];
/** Beginnings, all from the lessons */
const STARTS = [
  'In the middle of the forest there was a', 'The wolf opened his mouth and said to the little', 'Once upon a time there was a',
  'The princess was so beautiful that the prince fell in', 'Once upon a',
];
const THREAD = new THREE.Color(0.30, 0.62, 1.0);

const percent = (p: number) => (p >= 0.995 ? '>99%' : p >= 0.0995 ? `${Math.round(p * 100)}%` : p >= 0.00095 ? `${(p * 100).toFixed(1)}%` : '<0.1%');
/** A piece as you would write it in a sentence */
const SIGNS: Record<string, string> = {
  '\n': 'a new line', '': 'a space', '.': 'a full stop', ',': 'a comma', ';': 'a semicolon', ':': 'a colon', '-': 'a hyphen', '!': 'an exclamation mark',
  '?': 'a question mark', '"': 'a quotation mark', "'": 'an apostrophe', '(': 'a bracket', ')': 'a bracket',
};
const quoted = (text: string) => (text === '\n' ? SIGNS[text] : SIGNS[text.trim()] ?? `“${text.trim()}”`);

interface Piece { id: number; text: string; looks: Look[]; chance?: number }
/** A body on the bed: where it is now, and where it belongs */
interface Body { x: number; row: number; glow: number }
interface Choice { id: number; text: string; p: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.1, radius: 0.3, threshold: 1.3 }, sharpness: { max: 1.75, min: 0.6 }, glow: 0.05,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  const cast = castType();
  if (!cast) { stage.dispose(); return null; }
  const face: Typeface = cast;
  const narrow = container.clientWidth < 700;
  const measure = narrow ? 9.9 : 18.4;
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;

  // ---- drawing seen from above, into textures
  const flat = new THREE.OrthographicCamera();
  const spare: { dispose(): void }[] = [face.texture];
  const keep = <T extends { dispose(): void }>(thing: T) => { spare.push(thing); return thing; };
  const square = keep(new THREE.PlaneGeometry(2, 2));
  const target = (w: number, h: number) => {
    const t = keep(new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false,
    }));
    t.texture.anisotropy = 4;
    return t;
  };
  /** Bodies and letters to be drawn together */
  const sheet = (most: number) => {
    const g = keep(new THREE.InstancedBufferGeometry());
    g.index = square.index;
    g.setAttribute('position', square.attributes.position);
    const attribute = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(most * n), n).setUsage(THREE.DynamicDrawUsage);
    const [box, glyph, own] = [attribute(4), attribute(4), attribute(3)];
    g.setAttribute('aBox', box);
    g.setAttribute('aSquare', glyph);
    g.setAttribute('aOwn', own);
    const uniforms = { uAtlas: { value: face.texture }, uWindow: { value: new THREE.Vector4() } };
    const mesh = new THREE.Mesh(g, keep(new THREE.ShaderMaterial({
      vertexShader: FORME_VERTEX, fragmentShader: FORME_FRAGMENT, uniforms, depthTest: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
    })));
    mesh.frustumCulled = false;
    let n = 0;
    return {
      window: uniforms.uWindow.value,
      clear() { n = 0; },
      /** One body and the letters on it. x is its left side; `trim` ems of space are missing there. */
      add(text: string, x: number, z: number, width: number, trim: number, glow: number, number: number, body = true) {
        if (n + text.length + 1 > most) return;
        if (body) {
          box.setXYZW(n, x + width / 2, z, width / 2 - 0.012, HALF);
          glyph.setXYZW(n, 0, 0, 0, 0);
          own.setXYZ(n++, glow, number, 0);
        }
        let at = x - trim;
        for (const c of text === '\n' ? '¶' : text) {
          const s = face.square(c);
          const w = face.advance(c);
          if (s) {
            box.setXYZW(n, at + w / 2, z, CELL_EMS / 2, CELL_EMS / 2);
            glyph.setXYZW(n, ...s);
            own.setXYZ(n++, 0, 0, 1);
          }
          at += w;
        }
      },
      paint(into: THREE.WebGLRenderTarget) {
        g.instanceCount = n;
        for (const a of [box, glyph, own]) a.needsUpdate = true;
        const before = renderer.getRenderTarget();
        const [colour, alpha] = [renderer.getClearColor(new THREE.Color()), renderer.getClearAlpha()];
        renderer.setRenderTarget(into);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(mesh, flat);
        renderer.setClearColor(colour, alpha);
        renderer.setRenderTarget(before);
      },
    };
  };
  const forme = target(small ? 1024 : 2048, small ? 1536 : 1536);
  const tray = target(1536, 1184);
  const [formeSheet, traySheet] = [sheet(1400), sheet(260)];
  formeSheet.window.set(0, 0, 1, 1);
  traySheet.window.set(-3.5, 0, 14, SORTS * 1.2);

  // Paper, wood and wear all come from one square of smooth noise
  const grain = (() => {
    const N = 256;
    const rough = Array.from({ length: 4 }, () => Float32Array.from({ length: N * N }, () => Math.random()));
    const data = new Uint8Array(N * N * 4);
    const at = (f: Float32Array, x: number, y: number, step: number) => {
      const [i, j, u, v] = [Math.floor(x / step), Math.floor(y / step), smooth((x / step) % 1), smooth((y / step) % 1)];
      const M = N / step;
      const g = (a: number, b: number) => f[((b % M) * step) * N + (a % M) * step];
      return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
    };
    for (let c = 0; c < 4; c++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let [s, a, sum] = [0, 1, 0];
      for (const step of [32, 16, 8, 4, 2, 1]) { s += a * at(rough[c], x, y, step); sum += a; a *= 0.72; }
      data[4 * (y * N + x) + c] = 255 * Math.min(1, Math.max(0, 0.5 + (s / sum - 0.5) * 1.9));
    }
    const t = keep(new THREE.DataTexture(data, N, N));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  })();

  // Scratches in red and dents in green, wrapped round at the edges
  const wear = (() => {
    const N = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = N;
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, N, N);
    pen.globalCompositeOperation = 'lighter';
    const everywhere = (draw: () => void) => {
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { pen.setTransform(1, 0, 0, 1, dx, dy); draw(); }
    };
    for (let i = 0; i < 260; i++) {
      const [x, y, a, long] = [Math.random() * N, Math.random() * N, (Math.random() - 0.5) * 1.5, 20 + 190 * Math.random() ** 3];
      pen.strokeStyle = `rgb(${60 + 190 * Math.random() ** 2} 0 0)`;
      pen.lineWidth = 1 + 1.6 * Math.random() ** 3;
      everywhere(() => { pen.beginPath(); pen.moveTo(x, y); pen.quadraticCurveTo(x + long * 0.5, y + long * a * 0.4, x + long, y + long * a); pen.stroke(); });
    }
    for (let i = 0; i < 420; i++) {
      const [x, y, size] = [Math.random() * N, Math.random() * N, 1.5 + 5 * Math.random() ** 4];
      pen.fillStyle = `rgb(0 ${90 + 160 * Math.random()} 0)`;
      everywhere(() => { pen.beginPath(); pen.ellipse(x, y, size, size * (0.5 + Math.random() * 0.5), x, 0, 7); pen.fill(); });
    }
    const t = keep(new THREE.CanvasTexture(canvas));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4;
    return t;
  })();

  // ---- the picture
  const vec4s = () => Array.from({ length: SORTS }, () => new THREE.Vector4());
  const [sorts, more] = [vec4s(), vec4s()];
  const TROUGH = { back: 2.15, front: 3.5, end: narrow ? 4.75 : 4.5 };
  const front = TROUGH.end + (narrow ? TROUGH.end - TROUGH.back : 0);
  const troughs = narrow ? 2 : 1;
  const [ray, project] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const words = new THREE.Vector4();
  const uniforms = {
    uRay: { value: ray }, uProject: { value: project }, uEye: { value: camera.position }, uLamp: { value: new THREE.Vector3(17, 7.6, -3) },
    uPixel: { value: 0.001 }, uForme: { value: forme.texture }, uWindow: { value: formeSheet.window },
    uTray: { value: tray.texture }, uNoise: { value: grain }, uWear: { value: wear }, uSway: { value: 0 }, uTwice: { value: 0 }, uInk: { value: 0 },
    uScroll: { value: 0 }, uHalf: { value: new THREE.Vector2(measure / 2 + 0.55, measure / 2 + 0.75) }, uSheet: { value: new THREE.Vector4(-30, -30, 0, 20) },
    uGap: { value: new THREE.Vector4() }, uCase: { value: new THREE.Vector4(TROUGH.back, TROUGH.front, measure / 2 + 0.6, TROUGH.end) }, uTroughs: { value: troughs },
    uSort: { value: sorts }, uMore: { value: more }, uThread: { value: THREAD }, uWords: { value: words },
  };
  scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SHOP_VERTEX, fragmentShader: SHOP_FRAGMENT, uniforms, depthFunc: THREE.AlwaysDepth })));

  // ---- threads
  const STEPS = 48;
  const ribbon = new THREE.InstancedBufferGeometry();
  ribbon.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: (STEPS + 1) * 2 }, (_, i) => [Math.floor(i / 2) / STEPS, i % 2 ? 1 : -1, 0]).flat(), 3));
  ribbon.setIndex(Array.from({ length: STEPS }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const threadAttribute = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(THREADS * n), n).setUsage(THREE.DynamicDrawUsage);
  const [from, to, look] = [threadAttribute(3), threadAttribute(3), threadAttribute(4)];
  ribbon.setAttribute('aFrom', from);
  ribbon.setAttribute('aTo', to);
  ribbon.setAttribute('aLook', look);
  const threadUniforms = {
    uScreen: { value: new THREE.Vector2(1, 1) }, uWide: { value: 3 }, uWords: { value: words }, uClock: { value: 0 }, uCalm: { value: calm ? 1 : 0 },
    uNear: { value: new THREE.Color(0.30, 0.52, 1.0) }, uFar: { value: new THREE.Color(0.86, 0.94, 1.0) },
  };
  const threads = new THREE.Mesh(ribbon, new THREE.ShaderMaterial({
    vertexShader: THREAD_VERTEX, fragmentShader: THREAD_FRAGMENT, uniforms: threadUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  threads.frustumCulled = false;
  threads.renderOrder = 1;
  scene.add(threads);

  // ---- the story as it is now
  /** Every story on the bed is one run of pieces. The model reads only the current one, which begins at `begins`. */
  let pieces: Piece[] = [];
  let bodies: Body[] = [];
  let spots: Spot[] = [];
  let begins = 0;
  const textOf = (id: number) => vocabulary?.[id] ?? RECORDED.texts.get(id) ?? '';
  let vocabulary: string[] | null = null;
  const place = () => { spots = setLines(face, pieces.map((p) => p.text), measure); };
  const push = (id: number, looks: Look[], from?: { x: number }, chance?: number) => {
    pieces.push({ id, text: textOf(id), looks, chance });
    place();
    const s = spots[spots.length - 1];
    bodies.push({ x: from?.x ?? s.x, row: s.row, glow: 0 });
  };
  RECORDED.ids.slice(0, RECORDED.given).forEach((id, i) => push(id, i ? unpackLooks(RECORDED.looks[i - 1]) : []));
  /** Where the next piece will go */
  const gapAt = () => {
    const s = spots[spots.length - 1];
    let [row, x] = s ? [s.row, s.x + s.width] : [0, 0];
    if (pieces[pieces.length - 1]?.text === '\n') { row++; x = 1; }
    if (x > measure - 0.8) { row++; x = 0; }
    return { row, x };
  };

  // ---- what could come next
  let temperature = RECORDED.temperature;
  let choices: Choice[] = [];
  let looks: Look[] = [];
  let logits: Float32Array | null = null;
  let order: { x: number; z: number; w: number }[] = [];
  const standing = new Float32Array(CASE);
  let scale = STEEP;
  /** Sorts in the case are cast a little wider than their letters, so that an f keeps its hook */
  const bodyOf = (text: string) => Math.max(0.55, widthOf(face, text) + (narrow ? 0.05 : 0.12));
  /** Stand the sorts side by side, likeliest first, and leave out what does not fit */
  const stand = () => {
    const across = measure + 0.6;
    const widths = choices.map((c) => bodyOf(c.text));
    order = [];
    const rows: number[][] = [[]];
    let used = 0;
    const room = (w: number) => Math.max(w, 1.75) + 0.28;
    widths.forEach((w, i) => {
      if (used + room(w) > across) { if (rows.length === troughs) return; rows.push([]); used = 0; }
      if (rows.flat().length < i) return;
      rows[rows.length - 1].push(i);
      used += room(w);
    });
    rows.forEach((row, r) => {
      const total = row.reduce((s, i) => s + room(widths[i]), 0);
      const slack = Math.min(0.7, (across - total) / Math.max(1, row.length));
      let x = -(total + slack * (row.length - 1)) / 2;
      for (const i of row) {
        order[i] = { x: x + room(widths[i]) / 2, z: (TROUGH.back + TROUGH.front) / 2 + r * (TROUGH.end - TROUGH.back), w: widths[i] };
        x += room(widths[i]) + slack;
      }
    });
    choices = choices.slice(0, order.length);
    drawTray();
  };
  let flying: { choice: Choice; from: { x: number; y: number; z: number; w: number }; at: number; took: number } | null = null;
  function drawTray() {
    traySheet.clear();
    const strip = (text: string, i: number) => {
      const w = bodyOf(text);
      traySheet.add(text, -w / 2, (i + 0.5) * 1.2, w, (widthOf(face, text) - w) / 2, 0, 0.2 + 0.6 * ((i * 0.37) % 1));
    };
    choices.forEach((c, i) => {
      strip(c.text, i);
      const label = percent(c.p);
      traySheet.add(label, 7 - widthOf(face, label) / 2, (i + 0.5) * 1.2, 0, 0, 0, 0, false);
    });
    if (flying) strip(flying.choice.text, CASE);
    traySheet.paint(tray);
  }
  /** The likeliest pieces at this temperature. A drawn piece from further down takes the last place. */
  const weighUp = (p: ArrayLike<number>, drawn: number, best = topIndices(p, CASE)) => {
    choices = best.map((id) => ({ id, text: textOf(id), p: p[id] }));
    stand();
    // Pieces differ in width, so it may take the room of more than one
    for (let n = choices.length; n > 0 && !choices.some((c) => c.id === drawn); n--) {
      choices = [...best.slice(0, n - 1), drawn].map((id) => ({ id, text: textOf(id), p: p[id] }));
      stand();
    }
    scale = Math.min(STEEP, (narrow ? 0.8 : 1) * TALL / Math.max(...choices.map((c) => c.p)));
  };

  // ---- the model, which arrives later than its recording
  let worker: Worker | null = null;
  let live: 'no' | 'coming' | 'yes' | 'failed' = 'no';
  const ask = (message: Ask) => {
    if (!worker) {
      worker = new Worker(new URL('./story.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<Answer | { failed: true }>) => (data.failed ? fail() : hear(data));
      worker.onerror = fail;
    }
    worker.postMessage(message);
  };
  const ids = () => pieces.slice(Math.max(begins, pieces.length - CONTEXT)).map((p) => p.id);
  function fail() {
    live = 'failed';
    if (fresh) replay();
    else if (!choices.length && !flying) startAgain();
    tell();
  }
  const wake = () => { if (live === 'no') { live = 'coming'; ask({ ids: ids() }); } };
  let pending: number | null = null; // what will be drawn from the choices on show
  let waiting = 0; // when to draw it
  function hear(answer: Answer) {
    vocabulary ??= answer.texts ?? null;
    live = 'yes';
    // The weighing of a story that has since been left
    if (fresh && !answer.opens) return;
    if (fresh) {
      // A new story: set its first words all at once
      fresh = false;
      answer.ids.forEach((id, i) => push(id, i ? answer.looks[i - 1] : [], { x: spots.length ? measure + 1 + i : 0 }));
    } else if (answer.ids.join() !== ids().join()) { ask({ ids: ids() }); return; }
    logits = answer.logits;
    // During the opening the recording is already showing the same numbers
    if (!handed && choices.length) return;
    const forgotten = pieces.length - begins - answer.ids.length;
    looks = answer.looks[answer.looks.length - 1].map((l) => ({ ...l, at: l.at + forgotten }));
    show();
  }
  let fresh = false;
  let clock = 0;
  let handed = calm;
  let leave = ACTS.write - 0.5; // when to step back from the first line
  let patient = 0; // someone is choosing: wait until then
  let wrote = 0; // pieces the recording has added
  const pace = () => (handed ? 3.4 : clock < ACTS.choose ? 1e9 : clock < ACTS.write ? ACTS.write + 0.5 - clock : 0.36 - 0.32 * smooth((clock - ACTS.write) / 4) + 1.3 * smooth((clock - ACTS.print) / 1.5));
  /** Raise the choices for the gap */
  function show() {
    const k = wrote;
    const recorded = !logits && k < RECORDED.likely.length;
    if (recorded) {
      const row = RECORDED.likely[k];
      const p = new Float32Array(1024);
      for (let i = 0; i < row.length; i += 2) p[row[i]] = row[i + 1] / 1e6;
      pending = RECORDED.ids[RECORDED.given + k];
      weighUp(p, pending, row.filter((_, i) => i % 2 === 0));
      looks = unpackLooks(RECORDED.looks[RECORDED.given + k - 1]);
    } else if (logits) {
      const p = reshape(logits, { temperature });
      luck = Math.random();
      const next = !handed && k < RECORDED.likely.length ? RECORDED.ids[RECORDED.given + k] : sample(p, () => luck);
      pending = next;
      weighUp(p, next);
    }
    raisedAt = clock;
    waiting = clock + pace();
    tell();
  }
  let raisedAt = 0;
  let luck = 0; // from 0 to 1, for the piece being drawn now
  let lookedAt: number | null = null; // a set piece whose looks are on show
  let lookUntil = 0;
  let threadsAt = calm ? -100 : 1e9;

  /** A piece leaves the case for the gap */
  function choose(i: number) {
    const c = choices[i];
    if (!c || flying || fresh) return;
    const o = order[i];
    flying = { choice: c, from: { x: o.x, y: standing[i], z: o.z, w: o.w }, at: clock, took: handed ? 0.75 : clock < ACTS.write ? 1.5 : Math.min(0.26, 0.055 + pace() * 0.6) };
    standing[i] = 0;
    choices = choices.map((d, k) => (k === i ? { ...d, p: 0, text: '' } : d));
    drawTray();
    if (calm) land();
  }
  function land() {
    if (!flying) return;
    const { choice } = flying;
    flying = null;
    const on = handed && live !== 'yes' && live !== 'failed';
    push(choice.id, looks, undefined, choice.p);
    wrote++;
    logits = null;
    lookedAt = null;
    for (const s of sorts) s.z = 0;
    choices = [];
    if (!calm) threadsAt = clock + (handed ? 0.5 : 1e9);
    tell();
    const n = pieces.length - begins;
    const ends = /[.!?]['"]?$/.test(pieces.slice(-2).map((p) => p.text).join('').trimEnd());
    if ((n >= LONG && ends) || n >= LONGEST) { startAgain(); return; }
    if (live === 'yes' && handed) { ask({ ids: ids() }); return; }
    if (on && live === 'no') wake();
    const follows = wrote <= RECORDED.likely.length && ids().every((id, k) => id === RECORDED.ids[k]);
    if (follows && wrote < RECORDED.likely.length) show();
    else if (live === 'yes') ask({ ids: ids() });
    else if (live === 'failed') startAgain();
  }
  let tale = 0;
  function startAgain() {
    pieces.push({ id: 0, text: '\n', looks: [] }, { id: 0, text: '\n', looks: [] });
    place();
    for (const s of spots.slice(-2)) bodies.push({ x: s.x, row: s.row, glow: 0 });
    begins = pieces.length;
    choices = [];
    logits = null;
    if (live === 'failed') { replay(); return; }
    live = live === 'no' ? 'coming' : live;
    fresh = true;
    ask({ text: STARTS[tale++ % STARTS.length] });
  }
  /** Without the model there is only its recording, which it plays again */
  function replay() {
    fresh = false;
    wrote = 0;
    temperature = RECORDED.temperature;
    RECORDED.ids.slice(0, RECORDED.given).forEach((id, i) => push(id, i ? unpackLooks(RECORDED.looks[i - 1]) : []));
    show();
  }
  const forget = () => {
    // Lines long out of sight
    const cut = spots.findIndex((s) => s.row >= bed - 30);
    if (cut < 60 || cut > begins) return;
    const down = spots[cut].row;
    if (down === 0) return;
    const first = spots.findIndex((s) => s.row === down);
    pieces = pieces.slice(first);
    bodies = bodies.slice(first);
    begins -= first;
    const before = spots[first].row;
    place();
    bed -= before;
    for (const b of bodies) b.row -= before;
  };

  // ---- words at the bottom
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.3rem;display:flex;flex-direction:column;align-items:center;gap:.5rem;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.82);text-shadow:0 0 6px rgb(4 4 6),0 0 14px rgb(4 4 6);text-align:center';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'padding:0 1rem;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.6rem;transition:opacity 1.2s;opacity:0;visibility:hidden';
  const button = (label: string, press: (b: HTMLButtonElement) => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.4rem 1rem;background:rgb(6 5 6/.6);border:1px solid rgb(255 255 255/.2);font:inherit;font-size:.95rem;color:rgb(255 255 255/.82)';
    // The picture must not take a press on a button for a tap on the type
    for (const kind of ['pointerdown', 'pointerup', 'pointermove', 'keydown'] as const) b.addEventListener(kind, (e) => e.stopPropagation());
    b.addEventListener('click', () => press(b));
    row.appendChild(b);
    return b;
  };
  let mine = calm;
  let anew = false; // a new story is wanted, once the piece in the air has landed
  if (!calm) button('Let me choose', (b) => {
    mine = !mine;
    b.textContent = mine ? 'Let it write' : 'Let me choose';
    waiting = clock + 0.6;
    say(mine ? 'The model waits for you now. Tap a piece in the case to set it.' : 'The model draws for itself again.');
  });
  button('New story', () => { if (fresh) return; hand(); say('A new sheet, and a new beginning.'); anew = true; });
  panel.append(readout, row);
  container.append(panel);
  function hand() {
    if (handed && row.style.opacity === '1') return;
    handed = true;
    leave = Math.min(leave, clock);
    row.style.visibility = 'visible';
    row.style.opacity = '1';
    waiting = Math.max(waiting, clock + 2);
    threadsAt = clock;
    wake();
    tell();
  }
  function tell() {
    const share = choices.reduce((s, c) => s + c.p, 0);
    const text = !handed ? (clock < ACTS.choose ? 'Real type is cut back to front. This is turned round so that you can read it.' : '')
      : live === 'failed' ? 'The model could not be loaded. This is a recording of it.'
        : `Temperature ${temperature.toFixed(1)}${choices.length && !flying ? `. The other ${narrow ? '' : `${(1024 - choices.length).toLocaleString('en-GB')} `}pieces share ${percent(Math.max(0, 1 - share))}.` : '.'}`;
    if (readout.textContent !== text) readout.textContent = text;
  }

  // ---- where you stand
  let back = calm ? 1 : 0; // 0 close to the first line, 1 with the whole page in sight
  let bed = 0; // the line being set, as the bed slides
  let landed = calm ? 1 : 0; // how far the sheet has come down
  let landing = 1e9; // when it began to
  let sheetRow = 0; // the first line the sheet does not cover
  let inkRow = -3; // how far down the ink has come
  const lean = { x: 0, to: 0 }; // the view follows the pointer a little
  const goal = new THREE.Vector3();
  const frame = () => {
    // Pixels taken by the title, its lines of words and the buttons
    const [head, foot] = [narrow ? 236 : 200, narrow ? 178 : 158];
    const tilt = 1.0;
    // The whole width of the bed fits, and so does everything from three lines back to the labels
    const unit = Math.min(size.w / (measure + THREE.MathUtils.lerp(2.0, narrow ? 1.5 : 4.6, back)), (size.h - head - foot) / (narrow ? 10.5 : 8.1));
    camera.fov = 20;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const far = size.h / unit / 2 / tan;
    goal.set(0, 0, front - (size.h / 2 - foot) / (unit * Math.sin(tilt)) + (narrow ? 0 : 0.25));
    camera.position.set(goal.x + lean.x, far * Math.sin(tilt), goal.z + far * Math.cos(tilt));
    words.set(1 - (head + 62) / size.h, 1 - (head - 4) / size.h, (foot - 62) / size.h, (foot + 8) / size.h);
    camera.near = far * 0.4;
    camera.far = far * 3;
    camera.lookAt(goal);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    project.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    ray.copy(project).invert();
    uniforms.uPixel.value = (2 * tan) / stage.rows;
    uniforms.uTwice.value = stage.rows > size.h * 0.95 && stage.rows < size.h * 1.3 ? 1 : 0;
  };
  const point = new THREE.Vector3();
  /** Where on the bench, at height y, a place on the screen is */
  const under = (x: number, y: number, height = 0) => {
    point.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 1).applyMatrix4(ray).sub(camera.position);
    const t = (height - camera.position.y) / point.y;
    return { x: camera.position.x + point.x * t, z: camera.position.z + point.z * t };
  };

  // ---- threads from one place to what the model looked at for it
  let drawn = 0;
  const string = (list: Look[], index: number, place: { x: number; z: number; w: number }, dt: number) => {
    const glow = new Float32Array(pieces.length);
    const age = lookedAt === null ? clock - threadsAt : clock - lookUntil + 9;
    const start = begins2(index);
    // They leave the gap side by side, in the order of the places they go to
    const kept = list.filter((l) => bodies[start + l.at] && pieces[start + l.at].text !== '\n')
      .sort((a, b) => b.weight - a.weight).slice(0, THREADS)
      .map((l) => ({ ...l, i: start + l.at, x: bodies[start + l.at].x + (0.25 + 0.125 * (l.head % 5)) * spots[start + l.at].width - measure / 2 }))
      .sort((a, b) => a.x - b.x);
    kept.forEach((l, n) => {
      const layer = Math.floor(l.head / (HEADS / LAYERS));
      const shown = calm ? 1 : smooth((age - 0.55 * layer * (handed ? 0.35 : 1.6)) / (handed ? 0.7 : 1.5));
      from.setXYZ(n, place.x + (place.w * (n + 0.5)) / kept.length, 0.05, place.z - 0.4);
      to.setXYZ(n, l.x, 0.06, (bodies[l.i].row - bed) * PITCH - 0.1);
      look.setXYZW(n, l.weight, layer / (LAYERS - 1), ((l.head * 0.618) % 1), shown);
      glow[l.i] += l.weight * shown * 0.35;
    });
    drawn = kept.length;
    bodies.forEach((b, i) => { b.glow += (Math.min(1, glow[i]) - b.glow) * (calm ? 1 : 1 - Math.exp(-dt * 7)); });
  };
  /** The story that a piece belongs to begins here */
  const begins2 = (index: number) => {
    if (index >= begins) return begins;
    let i = index;
    while (i > 0 && !(pieces[i - 1].text === '\n' && pieces[i - 1].id === 0 && i - 1 > 0 && pieces[i - 2].text === '\n' && pieces[i - 2].id === 0)) i--;
    return i;
  };

  // ---- the finished picture, for those who want nothing to move
  if (calm) {
    while (wrote < 74) { const k = RECORDED.given + wrote; push(RECORDED.ids[k], unpackLooks(RECORDED.looks[k - 1])); wrote++; }
    show();
    row.style.visibility = 'visible';
    row.style.opacity = '1';
    tell();
    bed = gapAt().row;
  } else show();
  tell();

  stage.run((dt, now) => {
    clock = now;
    // ---- the opening
    if (!handed) {
      if (threadsAt > 1e8 && clock > ACTS.look && clock < ACTS.choose) threadsAt = clock;
      if (waiting > 1e8 && clock > ACTS.choose && wrote === 0) waiting = clock;
      if (clock > 11) wake();
      if (clock > ACTS.hand) hand();
    }
    back = calm ? 1 : smooth((clock - leave) / 7);
    // The sheet comes down once there is a page to print
    const rows = gapAt().row;
    if (rows < 2) landing = 1e9;
    else if (landing > 1e8 && (handed ? rows > 2 : clock > ACTS.print)) landing = clock;
    landed = calm ? Number(rows > 2) : Math.min(1, Math.max(0, (clock - landing) / 7));
    // ---- drawing the next piece
    if (anew && !flying) { anew = false; startAgain(); }
    if (choices.length && !flying && clock > waiting && clock > patient && !calm && !(mine && handed)) {
      const i = choices.findIndex((c) => c.id === pending);
      if (i >= 0) choose(i);
    }
    if (flying && clock > flying.at + flying.took) land();
    if (lookedAt !== null && !calm && clock > lookUntil) { lookedAt = null; threadsAt = clock - 5; }

    // ---- everything glides to its place
    const gap = gapAt();
    const wanted = gap.row;
    bed += (wanted - bed) * (calm ? 1 : 1 - Math.exp(-dt * (handed ? 3 : 7)));
    forget();
    bodies.forEach((b, i) => {
      const s = spots[i];
      const k = calm ? 1 : 1 - Math.exp(-dt * 11);
      b.x += (s.x - b.x) * k;
      b.row += (s.row - b.row) * k;
    });
    const up = calm ? 1 : handed || clock > ACTS.rise ? 1 : 0;
    choices.forEach((c, i) => {
      const o = order[i];
      const want = c.p * scale * up;
      const delay = handed || clock > ACTS.write ? 0 : i * 0.16;
      if (clock - raisedAt > delay && (up === 0 || handed || clock > ACTS.rise + delay)) standing[i] += (want - standing[i]) * (calm ? 1 : 1 - Math.exp(-dt * (handed ? 7 : clock > ACTS.write ? 16 : 3)));
      sorts[i].set(o.x, o.z, c.text ? o.w / 2 - 0.012 : 0, standing[i] + (1 - up) * -0.35);
      more[i].set(-1.5, i, 0, c.text ? (calm || handed || clock > ACTS.write ? 1 : smooth((clock - ACTS.rise - delay - 0.6) / 0.8)) : 0);
    });
    for (let i = choices.length; i < CASE; i++) { sorts[i].z = 0; more[i].w = 0; standing[i] *= 0.4; }
    const at = { x: gap.x - measure / 2, z: (gap.row - bed) * PITCH };
    let open = 0.75;
    if (flying) {
      const t = Math.min(1, (clock - flying.at) / flying.took);
      const { from: f, choice } = flying;
      const go = smooth(smooth((t - 0.12) / 0.7));
      const trim = gap.x === 0 && choice.text[0] === ' ' ? face.advance(' ') : 0;
      const w = f.w / 2;
      const top = f.y * (1 - go) + 1.5 * Math.sin(Math.PI * Math.min(1, smooth(t))) + 0.02;
      sorts[CASE].set(f.x + (at.x - trim + w - f.x) * go, f.z + (at.z - f.z) * go, w - 0.012, top * (1 - smooth((t - 0.85) / 0.15)));
      more[CASE].set(sorts[CASE].w - 1.15, CASE, 0.25 * (1 - go), 0);
      open = THREE.MathUtils.lerp(0.75, w, go);
    } else sorts[CASE].z = 0;
    uniforms.uGap.value.set(at.x + open, at.z, open, fresh ? 0 : 1);

    // ---- threads
    if (lookedAt !== null && pieces[lookedAt]) {
      const b = bodies[lookedAt];
      string(pieces[lookedAt].looks, lookedAt, { x: b.x - measure / 2, z: (b.row - bed) * PITCH, w: spots[lookedAt].width }, dt);
    } else string(choices.length || flying ? looks : [], pieces.length, { x: at.x + 0.05, z: at.z, w: 2 * open - 0.1 }, dt);
    ribbon.instanceCount = Math.max(drawn, 0);
    threads.visible = drawn > 0;
    for (const a of [from, to, look]) a.needsUpdate = true;
    threadUniforms.uClock.value = clock;

    // ---- the picture
    frame();
    uniforms.uScroll.value = bed * PITCH;
    // It hangs over the lines from the far end, and settles towards you. Later it lifts its front edge for each new line.
    const last = gap.row - 1;
    if (landed < 1 || calm) sheetRow = last;
    const behind = last - sheetRow;
    sheetRow += behind * (1 - Math.exp(-dt * 1.5));
    const edge = (sheetRow - bed - 0.5) * PITCH;
    const [drop, settle] = [1 - smooth(landed / 0.42), smooth((landed - 0.30) / 0.70)];
    const lip = 0.10 + 0.45 * smooth(Math.abs(behind));
    const contact = THREE.MathUtils.lerp(-10, edge - 0.35 - 2.1 * smooth(Math.abs(behind)), settle);
    // Blind at first, then the ink comes through a little way behind
    const inked = landed < 1 ? contact / PITCH + bed - 1.3 : sheetRow - Math.min(1, 2 * Math.abs(behind));
    inkRow = calm ? sheetRow : landed < 1 ? inked : inkRow + (inked - inkRow) * (1 - Math.exp(-dt * 1.1));
    uniforms.uInk.value = (inkRow - bed) * PITCH;
    uniforms.uSheet.value.set(contact, edge, THREE.MathUtils.lerp(2.9, lip, settle), landed ? (narrow ? 9 : 6) * drop : 40);
    lean.x += (lean.to - lean.x) * (1 - Math.exp(-dt * 2));
    uniforms.uSway.value = calm ? 0.03 : 0.035 + 0.075 * Math.sin(clock * 0.23) + 0.03 * lean.x;
    const near = under(size.w / 2, size.h);
    const [w1, w2] = [under(0, 0), under(size.w, 0)];
    const half = Math.min(measure / 2 + 1.2, Math.max(Math.abs(w1.x), Math.abs(w2.x)));
    const top = Math.max(w1.z, narrow ? -20 : -14);
    const bottom = Math.min(near.z, 3);
    const step = (2 * half) / forme.width;
    const window = formeSheet.window.set(-half, Math.round(top / step) * step, 2 * half, bottom - top);
    formeSheet.clear();
    pieces.forEach((p, i) => {
      const s = spots[i];
      const z = (bodies[i].row - bed) * PITCH;
      if (p.text === '\n' || z < window.y - 1 || z > window.y + window.w + 1) return;
      formeSheet.add(p.text, bodies[i].x - measure / 2, z, s.width, s.trim, bodies[i].glow, (0.17 + i * 0.618034) % 1);
    });
    formeSheet.paint(forme);
  }, () => {
    threadUniforms.uScreen.value.set(size.w, size.h);
  });

  const wants = (x: number, y: number) => {
    // A sort in the case: its face, its side or its label
    for (let i = 0; i < choices.length; i++) {
      const o = order[i];
      if (!choices[i].text) continue;
      const w = Math.max(o.w / 2, 0.85) + 0.1;
      const [a, b] = [under(x, y, standing[i]), under(x, y)];
      if (Math.abs(b.x - o.x) < w && a.z > o.z - HALF - 0.1 && b.z < o.z + 1.55) return { sort: i };
    }
    const p = under(x, y);
    const at = bodies.findIndex((b, i) => Math.abs((b.row - bed) * PITCH - p.z) < PITCH / 2 && p.x + measure / 2 >= b.x && p.x + measure / 2 < b.x + spots[i].width);
    return at < 0 ? null : { word: at };
  };
  let toldAt = '';
  return {
    hover(at) { if (!calm) lean.to = at ? 0.7 * (at.x / size.w - 0.5) * 2 : 0; },
    drag(dx) {
      hand();
      wake();
      const before = temperature;
      temperature = Math.min(2, Math.max(0.1, temperature + dx * (narrow ? 0.0045 : 0.0026)));
      if (live === 'failed') { say('The model could not be loaded, so this is a recording at one temperature.'); temperature = before; return; }
      patient = clock + 3;
      if (logits && !flying) {
        // The same throw of the dice, on chances that have changed
        const p = reshape(logits, { temperature });
        pending = sample(p, () => luck);
        weighUp(p, pending);
      }
      tell();
      const kind = temperature < 0.35 ? 'Careful: nearly all the chance goes to the likeliest pieces, and the story soon repeats itself.'
        : temperature < 0.85 ? 'In between: likely pieces are favoured, and there is still room for surprise.'
          : temperature < 1.25 ? 'Near 1, these are the model’s own chances, left as they are.'
            : 'Wild: unlikely pieces get a real chance, and the story starts to fall apart.';
      if (kind !== toldAt) { toldAt = kind; say(kind); }
    },
    tap(x, y) {
      hand();
      wake();
      toldAt = '';
      // The Enter key always taps this place, which has nothing on it: let it set the likeliest piece
      const key = x === container.clientWidth * 0.62 && y === container.clientHeight * 0.6;
      const hit = key ? { sort: 0 } : wants(x, y);
      if (hit?.sort !== undefined) {
        const c = choices[hit.sort];
        if (flying || !c) return;
        if (live === 'failed') { say('The model could not be loaded, so this is a recording, and it always goes the same way.'); return; }
        say(`You set ${quoted(c.text)}, which had a chance of ${percent(c.p)}. Every chance is worked out again from here.`);
        patient = clock + 7;
        choose(hit.sort);
      } else if (hit?.word !== undefined) {
        const i = hit.word;
        const { looks: list, text } = pieces[i];
        if (!list.length) { say(`Nothing came before ${quoted(text)}, so there was nowhere to look.`); return; }
        lookedAt = i;
        lookUntil = clock + 9;
        patient = clock + 9;
        const start = begins2(i);
        const most = [...new Set(mostLookedAt(list, HEADS).map((m) => quoted(pieces[start + m.at].text)))].slice(0, 3);
        say(`For ${quoted(text)}, the model looked most at ${most.length > 1 ? `${most.slice(0, -1).join(', ')} and ${most[most.length - 1]}` : most[0]}. What it looks at most is not always what decides.`);
      } else {
        if (lookedAt !== null) lookUntil = clock;
        if (calm) lookedAt = null;
        say(HINT);
      }
    },
    dispose() {
      worker?.terminate();
      panel.remove();
      for (const thing of spare) thing.dispose();
      stage.dispose();
    },
  };
}
