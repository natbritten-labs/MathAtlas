import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { pairsOf } from '@/lib/goldbach/partitions';
import { above, along as alongLake, evenAt, grainOf, numberOf, sweep, type Comet } from '@/lib/goldbach/sky';
import { parseEven, splitLarge } from '@/lib/goldbach/window';
import { createLights, type Three } from './lights';
import { createPanel, type Band, type Tag } from './panel';
import * as glsl from './shaders';
import { starShape } from './sky';
import { along, rail, railFor, viewsFor, type View } from './views';
import { FLOOR, isSmall, LIMIT, said, THREE as THREE_PRIMES, TIMES } from './words';

/** Left alone for this long, the comet shows a number of its own choice */
const PATIENCE = 9;
/** Numbers worth asking for, in this order. A phone skips the ones beyond its tail. */
const FAMOUS = [30_030, 128, 2310, 100_000, 65_536, 98, 510_510, 992, 210, 524_288, 1742, 999_998, 63_274, 12];
/** Grains in a row of the texture, as in the shaders */
const ROW = 1024;
const STRIPS = 48;

const GOLD: Three = [1.0, 0.62, 0.22];
const ICE: Three = [0.45, 0.80, 1.0];
const ROSE: Three = [1.0, 0.42, 0.34];
const PEARL: Three = [0.86, 0.94, 1.0];
const NAMES: [string, number, string][] = [
  // which divisors, where along the tail to say so, and in what colour
  ['multiples of 15', 3, 'rgb(255 176 158)'], ['multiples of 3', 1, 'rgb(255 214 140)'], ['multiples of 5', 2, 'rgb(170 238 255)'], ['neither', 0, 'rgb(164 202 255)'],
];
/** Pairs shown one after another at the head, and when, in seconds after that part begins */
const SUMS: [number, [number, number][], number][] = [
  [4, [[2, 2]], 0], [6, [[3, 3]], 0.8], [8, [[3, 5]], 1.6], [10, [[3, 7], [5, 5]], 2.6],
];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = isSmall();
  const tall = container.clientHeight > container.clientWidth * 1.1;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.07, radius: 0.25, threshold: 0.85 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, glow: 0,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  const views = viewsFor(tall);
  const limit = small ? LIMIT.small : LIMIT.large;
  camera.fov = tall ? 46 : 36;
  const slope = Math.tan((camera.fov / 2) * (Math.PI / 180));

  // ---- the mountains, painted a few strips at a time while the first words are read
  const broad = Math.min(renderer.capabilities.maxTextureSize, small ? 6144 : 8192);
  const land = new THREE.WebGLRenderTarget(broad, small ? 512 : 720, { depthBuffer: false, wrapS: THREE.RepeatWrapping });
  const lake = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });

  const uniforms = {
    uTime: { value: 40 }, uMirror: { value: 1 }, uSeen: { value: 0 }, uLand: { value: land.texture }, uLake: { value: null as THREE.Texture | null },
    uUnproject: { value: new THREE.Matrix4() }, uTurnOnly: { value: new THREE.Matrix4() }, uBefore: { value: new THREE.Matrix4() },
    uEye: { value: new THREE.Vector3() }, uPixels: { value: new THREE.Vector2() }, uSlope: { value: slope }, uSharp: { value: 1 }, uPixel: { value: 1000 },
    uRings: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
    uGrains: { value: null as THREE.Texture | null }, uLeast: { value: 1.5 }, uWide: { value: 0.0115 }, uHue: { value: calm ? 1 : 0 }, uBand: { value: new THREE.Vector4() },
    uEnd: { value: alongLake(limit) }, uGain: { value: 0 }, uRush: { value: 0 }, uSpan: { value: 100 }, uComa: { value: 0 }, uBody: { value: 1 },
  };
  const make = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more });
  const glowing = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;

  const painter = new THREE.Scene();
  const canvas = screenFiller(new THREE.ShaderMaterial({ vertexShader: glsl.LAND_VERTEX, fragmentShader: glsl.LAND_FRAGMENT, depthTest: false }));
  painter.add(canvas);
  let strips = 0;
  const paint = (many: number) => {
    renderer.setRenderTarget(land);
    const [w, h] = [Math.ceil(broad / STRIPS), land.height];
    land.scissorTest = true;
    for (let i = 0; i < many && strips < STRIPS; i++, strips++) {
      // The part in front of the viewer first
      const k = (STRIPS / 2 + (strips % 2 ? -1 : 1) * Math.ceil(strips / 2) + STRIPS) % STRIPS;
      land.scissor.set(k * w, 0, w, h);
      renderer.setRenderTarget(land);
      renderer.render(painter, camera);
    }
    renderer.setRenderTarget(null);
  };

  const backdrop = screenFiller(make(glsl.SCREEN, glsl.SKY_FRAGMENT));
  backdrop.renderOrder = 0;
  const stars = new THREE.Points(starShape(small ? 1500 : 2800), make(glsl.STAR_VERTEX, glsl.STAR_FRAGMENT, glowing));
  stars.renderOrder = 1;
  const lights = createLights(make(glsl.THREAD_VERTEX, glsl.THREAD_FRAGMENT, { ...glowing, side: THREE.DoubleSide }), make(glsl.BEAD_VERTEX, glsl.BEAD_FRAGMENT, glowing));
  // The shaders find each grain by its place in line, so these shapes only say how many there are
  const [grainShape, strokeShape] = [new THREE.BufferGeometry(), new THREE.BufferGeometry()];
  const grains = new THREE.Points(grainShape, make(glsl.GRAIN_VERTEX, glsl.GRAIN_FRAGMENT, glowing));
  const strokes = new THREE.LineSegments(strokeShape, make(glsl.STROKE_VERTEX, glsl.PLAIN_FRAGMENT, glowing));
  grains.renderOrder = strokes.renderOrder = 3;
  strokes.visible = grains.visible = false;
  for (const o of [stars, grains, strokes]) o.frustumCulled = false;
  scene.add(backdrop, stars, grains, strokes, ...lights.meshes);

  // ---- counting
  let comet: Comet | null = null;
  let arrived = 0;
  let clock = calm ? 1e3 : 0;
  const waiting: (() => void)[] = [];
  const worker = new Worker(new URL('./comet.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<Comet>) => {
    comet = data;
    arrived = clock;
    const count = data.ways.length;
    const rows = Math.ceil(count / ROW);
    const texels = new Float32Array(4 * ROW * rows);
    texels.set(data.places);
    const t = new THREE.DataTexture(texels, ROW, rows, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    uniforms.uGrains.value = t;
    grainShape.setDrawRange(0, count);
    grains.visible = true;
    waiting.splice(0).forEach((f) => f());
    worker.terminate();
  };
  worker.postMessage(limit);

  // ---- the eye
  let rolling = calm ? 1 : 0; // along the rail, once the visitor has the view
  let rollingTo = 1;
  let [turn, turnTo] = [0, 0];
  let view: View = { ...(calm ? views.wide : views.near) };
  const spare = new THREE.Vector3();
  const turned = new THREE.Matrix4();
  const look = () => {
    const sway = calm ? 0 : 0.012 * Math.sin(clock * 0.13);
    const x = view.s * (view.x + view.far * Math.sin(view.yaw));
    const a = view.yaw + turn + sway - view.ride * Math.atan((sweep(x + 1) - sweep(x - 1)) / 2);
    const z = sweep(view.s * view.x) + view.s * (view.z + view.far * Math.cos(view.yaw + turn + sway));
    const low = view.s * view.eye * (calm ? 1 : 1 + 0.03 * Math.sin(clock * 0.21));
    camera.position.set(view.s * (view.x + view.far * Math.sin(view.yaw + turn + sway)), low + (lane(x) - low) * view.ride, z + (sweep(x) + view.s * view.z - z) * view.ride);
    camera.rotation.set(0, a, 0);
    camera.near = view.s * 0.002;
    camera.far = view.s * 40 + 400;
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // Slide the picture instead of tipping the eye, so that what is upright stays upright
    camera.projectionMatrix.elements[9] = -view.horizon;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    turned.extractRotation(camera.matrixWorldInverse);
    uniforms.uTurnOnly.value.multiplyMatrices(camera.projectionMatrix, turned);
    uniforms.uUnproject.value.copy(uniforms.uTurnOnly.value).invert();
    uniforms.uEye.value.copy(camera.position);
  };
  /** The height of the gap between the blue bands and the gold, by the usual estimate of the number of ways. The flight goes along it. */
  function lane(x: number) {
    const log = Math.log(Math.max(20, 100 * x * x));
    return above((1.76 * 0.66 * Math.exp(log) * (1 + 3 / log)) / log ** 2);
  }
  const onScreen = (p: Three) => {
    spare.set(...p).project(camera);
    return { x: ((spare.x + 1) / 2) * size.w, y: ((1 - spare.y) / 2) * size.h, ahead: spare.z < 1 };
  };

  const placeOf = (i: number): Three => {
    const [x, y, z] = comet!.places.subarray(4 * i, 4 * i + 3);
    return [x, y, sweep(x) + (z - sweep(x)) * uniforms.uBody.value];
  };
  const onWater = (p: number): Three => [alongLake(p), 0, sweep(alongLake(p))];
  /** From a prime on the water up to a grain */
  const arch = (p: number, g: Three) => {
    const [a, , b] = onWater(p);
    return (t: number): Three => {
      const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      return [a * (u + v) + g[0] * w, g[1] * (0.62 * v + w), b * (u + v) + g[2] * w];
    };
  };
  const colourOf = (i: number): Three => { const k = Math.floor(comet!.places[4 * i + 3]) & 3; return k === 3 ? ROSE : k === 1 ? GOLD : ICE; };

  // ---- the number being looked at
  interface Pick { grain: number; pair: [number, number]; begun: number }
  let pick: Pick | null = null;
  let touched = TIMES.over;
  let finished = calm;
  let band: Band = 0;
  let shownBand = 0;
  const many = (w: number) => (w === 1 ? '1 way' : `${said(w)} ways`);
  const choose = (i: number, tell: boolean) => {
    if (!comet) return;
    const n = numberOf(i);
    const pairs = pairsOf(n, comet.primes);
    const pair = pairs[Math.floor(pairs.length * (tall ? 0.92 : 0.8))] ?? pairs[0];
    pick = { grain: i, pair, begun: clock };
    touched = clock;
    if (tell) say(`${said(n)} is a sum of two primes in ${many(comet.ways[i])}. ${comet.ways[i] === 1 ? 'It is' : 'One of them is'} ${said(pair[0])} + ${said(pair[1])}.`);
  };
  const lit = (n: number) => band === 0 || n % band === 0;
  const visit = (n: number) => {
    const go = () => {
      choose(grainOf(n), true);
      rollingTo = n > limit * 0.12 ? 1 : railFor(views, alongLake(n), above(comet!.ways[grainOf(n)]), slope, (slope * size.w) / size.h);
      turnTo = 0;
    };
    if (comet) go(); else waiting.push(go);
  };

  let famous = 0;
  const panel = createPanel(container, small || tall, {
    another() {
      ready();
      const options = FAMOUS.filter((n) => n <= limit && lit(n));
      visit(options[famous++ % options.length]);
    },
    typed(text) {
      ready();
      const { n, error } = parseEven(text, 24);
      if (n === null) { say(`${error![0].toUpperCase()}${error!.slice(1)}.`); return; }
      if (n <= BigInt(limit)) {
        if (!lit(Number(n))) panelBand(0);
        visit(Number(n));
        return;
      }
      const { p } = splitLarge(n);
      if (!p) { say('That one took too long to split here. Try another.'); return; }
      pick = null;
      rollingTo = 1;
      say(`${said(n)} = ${said(p)} + ${said(n - BigInt(p))}. Its grain would lie beyond the end of this tail, which stops at ${said(limit)}.`);
    },
    band(b) { ready(); panelBand(b); say(BAND_WORDS[b]); },
  });
  const BAND_WORDS: Record<Band, string> = {
    0: `All the even numbers from 4 to ${said(limit)}.`,
    3: 'Multiples of 3. They have about twice as many ways as the other even numbers.',
    5: 'Multiples of 5. They have about a third more ways than the other even numbers.',
    7: 'Multiples of 7. They have about a fifth more ways than the other even numbers.',
  };
  const panelBand = (b: Band) => {
    band = b;
    if (b) uniforms.uBand.value.set(b === 3 ? 1 : 0, b === 5 ? 1 : 0, b === 7 ? 1 : 0, uniforms.uBand.value.w);
    if (pick && !lit(numberOf(pick.grain))) pick = null;
    touched = clock;
    panel.mark(b);
  };
  panel.mark(0);

  // ---- the opening
  const path: [number, View][] = [
    [0, views.near], [TIMES.primes + 1.2, views.wide], [TIMES.head + 1.4, views.head], [TIMES.fly - 0.5, { ...views.head, far: views.head.far * 0.94 }],
    [TIMES.fly + (tall ? 1.1 : 1.7), views.fly], [TIMES.bands - 0.2, views.gone], [TIMES.bands + 2.4, views.back], [TIMES.edge - 0.6, views.across],
    [TIMES.edge + 3.2, views.edge], [TIMES.over - 2.6, { ...views.edge, yaw: views.edge.yaw - 0.08 }], [TIMES.over + 1.4, views.wide],
  ];
  const ready = () => {
    if (finished) return;
    finished = true;
    from = { ...view };
    fromAt = clock;
    panel.show();
  };
  let from: View | null = null;
  let fromAt = 0;
  if (calm) { panel.show(); waiting.push(() => choose(grainOf(tall ? 90_090 : 180_180), false)); }
  /** 0 to 1 and back, over a stretch of the opening */
  const during = (a: number, b: number, soft = 0.7) => (finished ? 0 : smooth((clock - a) / soft) * (1 - smooth((clock - b + soft) / soft)));

  const step = (dt: number, time: number) => {
    clock = time;
    uniforms.uTime.value = calm ? 40 : 40 + clock;
    if (strips < STRIPS) { paint(calm ? STRIPS : 4); if (strips >= STRIPS && calm) uniforms.uSeen.value = 1; }
    else uniforms.uSeen.value = Math.min(1, uniforms.uSeen.value + dt * 1.6);
    if (!finished && clock > TIMES.over + 1.4) { finished = true; rolling = 1; panel.show(); }

    const nimble = calm ? 1 : 1 - Math.exp(-dt * 3.2);
    rolling += (rollingTo - rolling) * nimble;
    turn += (turnTo - turn) * nimble;
    if (finished) {
      view = rail(views, rolling);
      if (from) {
        const t = calm ? 1 : (clock - fromAt) / 2.4;
        if (t < 1) view = along([[0, from], [1, view]], t);
        else from = null;
      }
    } else view = along(path, clock);
    look();

    const s = view.s;
    uniforms.uSpan.value = s;
    uniforms.uBody.value = view.body;
    const reach = Math.log(s / views.head.s) / Math.log(views.wide.s / views.head.s); // 0 at the head, 1 with the whole comet in view
    uniforms.uGain.value = comet ? smooth(calm ? 1 : (clock - arrived) / 1.6) * (1 - 0.55 * during(TIMES.fly - 0.4, TIMES.fly + 5, 1.4)) * (1.35 + 0.35 * during(TIMES.fly + 1, TIMES.bands + 1, 1.5)) : 0;
    uniforms.uHue.value = finished ? Math.min(1, uniforms.uHue.value + dt * 0.8) : Math.max(uniforms.uHue.value, smooth((clock - TIMES.fly + 0.4) / 2.2));
    shownBand += ((band ? 1 : 0) - shownBand) * (calm ? 1 : 1 - Math.exp(-dt * 5));
    uniforms.uBand.value.w = shownBand;
    const rush = during(TIMES.fly + 0.6, TIMES.bands + 0.4, 1.0);
    uniforms.uRush.value = rush;
    strokes.visible = grains.visible && rush > 0.01;
    if (strokes.visible) {
      // Only grains near the viewer pass quickly, and the grains are in order along the tail
      const x = camera.position.x;
      const [a, b] = [x * 0.93, x * 1.0 + s * 0.22 + 0.3].map((v) => Math.min(comet!.ways.length, Math.max(0, grainOf(evenAt(v)))));
      strokeShape.setDrawRange(2 * a, 2 * Math.min(b - a, 90_000));
    }

    // ---- lights and labels
    lights.begin();
    const tags: Tag[] = [];
    const tagAt = (key: string, p: Three, text: string, clear: number, dx = 0, dy = 0, more: Partial<Tag> = {}) => {
      if (clear < 0.02) return;
      const at = onScreen(p);
      // Nothing behind the words and buttons at the foot
      if (at.ahead && at.x > -4 && at.x < size.w + 4 && at.y + dy < size.h - (small || tall ? 203 : 100)) tags.push({ key, text, x: at.x + dx, y: at.y + dy, clear, ...more });
    };
    // The coma: from far off, the grains of the head run together into one bright point
    const coma = smooth((reach - 0.55) / 0.45) * uniforms.uGain.value;
    lights.bead([0.3, 0.07, 0], PEARL, 0.9 * coma, tall ? 54 : 66);
    uniforms.uComa.value = coma;

    let line = '';
    let more = '';
    const head = during(TIMES.head + 0.2, TIMES.fly + 0.5, 0.9);
    if (head > 0.01 && comet) {
      const t = clock - TIMES.head - 1.0;
      for (let w = 1; w <= 3; w++) {
        const y = above(w);
        lights.thread((u) => [0.145 + 0.35 * u, y, 0], PEARL, 0.055 * head, 1, (u) => Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.5);
        tagAt(`level ${w}`, [0.145, y, 0], many(w), 0.62 * head, small ? 0 : -34, 0, { size: 0.82 });
      }
      const active = SUMS.filter(([, , at]) => t > at);
      const primes = new Map<number, number>();
      for (const [n, pairs, at] of SUMS) {
        const g = placeOf(grainOf(n));
        const latest = active.length > 0 && active[active.length - 1][0] === n;
        pairs.forEach(([p, q], j) => {
          const grow = (t - at - j * 1.5) / 0.7;
          for (const r of new Set([p, q])) {
            const power = smooth(grow * 2) * (latest ? 1 : 0.3);
            lights.thread(arch(r, g), j ? GOLD : ICE, 0.55 * power * head, smooth(grow));
            if (grow > 0) primes.set(r, Math.max(primes.get(r) ?? 0, power * head));
          }
        });
        if (t > at) {
          const text = pairs.reduce((words, [p, q], j) => (t > at + j * 1.5 ? `${words} = ${p} + ${q}` : words), String(n));
          tagAt(`sum ${n}`, g, latest ? text : String(n), head * (latest ? 1 : 0.75), 0, latest ? -34 : -26, { size: latest ? 1.35 : 1 });
        }
      }
      for (const [p, power] of primes) {
        lights.bead(onWater(p), PEARL, 0.8 * power, 46);
        tagAt(`prime ${p}`, onWater(p), String(p), Math.min(1, power * 1.6), 0, 24, { tint: 'rgb(170 214 255)' });
      }
      const others = tall ? [12, 14, 16] : [12, 14, 16, 18, 20, 22];
      for (const n of others) tagAt(`grain ${n}`, placeOf(grainOf(n)), String(n), 0.5 * head, 0, -24, { size: 0.86 });
      line = 'The more ways, the higher the grain';
    }

    const flying = during(TIMES.fly + 0.9, TIMES.bands - 0.2, 0.8);
    if (flying > 0.01 && comet) {
      line = `Passing ${said(Math.min(limit, evenAt(camera.position.x)))}`;
      for (const n of [1000, 10_000, 100_000]) {
        const p = placeOf(grainOf(n));
        const gap = Math.hypot(p[0] - camera.position.x, p[1] - camera.position.y, p[2] - camera.position.z) / s;
        const clear = flying * smooth((1.1 - gap) / 0.5) * smooth((p[0] - camera.position.x) / s / 0.12);
        lights.bead(p, PEARL, clear, 60);
        tagAt(`mile ${n}`, p, `${said(n)}: ${many(comet.ways[grainOf(n)])}`, clear, 0, -30, { size: 1.1, plate: true });
      }
    }

    const banded = during(TIMES.bands + 1.6, TIMES.edge - 0.1, 1);
    const named = Math.max(banded, 0);
    if (named > 0.01 && comet) {
      NAMES.forEach(([text, kind, tint], j) => {
        const p = middleOf(kind, tall ? 0.56 : 0.60);
        const beside = tall && kind & 1 ? -80 : 0; // so that a narrow picture still shows the tail
        tagAt(`band ${kind}`, p, text, named * smooth((clock - TIMES.bands - 1.8 - 0.5 * (3 - j)) / 0.8), beside, (kind ? -6 : 8) + beside * 0.3, { tint, size: tall ? 1 : 1.12, plate: true });
      });
      line = 'Colour shows what divides the number';
    }

    const floor = during(TIMES.edge + 1.6, TIMES.over + 0.6, 1.2);
    if (floor > 0.01) {
      lights.thread((u) => [4.2 * u, 0, sweep(4.2 * u)], ROSE, 0.85 * floor, smooth((clock - TIMES.edge - 1.6) / 2.4), (u) => 1 - 0.5 * u);
      tagAt('floor', [tall ? 1.5 : 2.4, 0, 0], 'no ways', floor * smooth((clock - TIMES.edge - 2.6) / 0.8), 0, 24, { tint: 'rgb(255 176 160)', size: 1.1 });
      line = 'The red line on the water marks no ways at all';
    }

    if (finished && comet) {
      const near = Math.min(limit, evenAt(s * view.x));
      line = rolling > 0.93 ? `Every even number from 4 to ${said(limit)}` : `Near ${said(near)}`;
      if (!calm && clock - touched > PATIENCE) {
        let i = 0;
        for (let k = 0; k < 40; k++) {
          i = grainOf(evenAt(s * (rolling > 0.9 ? 0.25 + 0.6 * Math.random() : view.x + (Math.random() - 0.5) * 0.4)));
          if (i >= 0 && i < comet.ways.length && lit(numberOf(i))) break;
        }
        choose(Math.min(comet.ways.length - 1, Math.max(0, i)), false);
      }
      if (pick) {
        const g = placeOf(pick.grain);
        const t = calm ? 9 : clock - pick.begun;
        const colour = colourOf(pick.grain);
        // Never across the title and the words under it: the name goes below the grain there, or the whole choice fades
        const high = onScreen(g).y;
        const words = tall ? 205 : 185;
        const clear = smooth((high - words) / 24);
        const n = numberOf(pick.grain);
        lights.bead(g, colour, 1.3 * clear * smooth(t * 3), 74);
        lights.bead(g, PEARL, 0.9 * clear * smooth(t * 3), 30);
        const twins = pick.pair[0] === pick.pair[1];
        const [left, right] = pick.pair.map((p) => onScreen(onWater(p)).x);
        const apart = twins ? 0 : Math.max(0, 74 - Math.abs(right - left)) / 2; // so that the two labels never touch
        for (const p of twins ? [pick.pair[0]] : pick.pair) {
          lights.thread((u) => arch(p, g)(1 - u), colour, 0.42 * clear * smooth(t * 2), smooth((t - 0.25) / 1.3), (u) => 1 - 0.45 * u);
          const there = clear * smooth((t - 1.3) / 0.5);
          lights.bead(onWater(p), PEARL, 0.8 * there, 40);
          tagAt(`foot ${p}`, onWater(p), said(p), there, p === pick.pair[0] ? -apart : apart, 22, { tint: 'rgb(178 218 255)' });
        }
        tagAt('chosen', g, said(n), clear * smooth(t * 3), 0, high - 44 < words ? 28 : -28, { size: 1.3 });
        more = `${said(n)} = ${said(pick.pair[0])} + ${said(pick.pair[1])}, ${comet.ways[pick.grain] === 1 ? 'its only way' : `one of its ${said(comet.ways[pick.grain])} ways`}`;
      }
    }
    lights.end();
    panel.label(tags);
    panel.tell(line, more);

    // ---- the world upside down, for the lake
    uniforms.uMirror.value = -1;
    uniforms.uLake.value = null;
    const [pixels, pixel, least, sharp] = [uniforms.uPixels.value.clone(), uniforms.uPixel.value, uniforms.uLeast.value, uniforms.uSharp.value];
    const share = lake.height / pixels.y;
    uniforms.uPixels.value.set(lake.width, lake.height);
    uniforms.uPixel.value *= share;
    uniforms.uSharp.value *= share;
    uniforms.uLeast.value = 1.3;
    renderer.setRenderTarget(lake);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    uniforms.uMirror.value = 1;
    uniforms.uLake.value = lake.texture;
    uniforms.uPixels.value.copy(pixels);
    uniforms.uPixel.value = pixel;
    uniforms.uLeast.value = least;
    uniforms.uSharp.value = sharp;
    moved.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  };
  /** The view of the last picture, taken over once this one is drawn */
  const moved = new THREE.Matrix4();

  /** The middle of a band at a share of the way along the tail: the height that half its grains there are below */
  const middles = new Map<string, Three>();
  function middleOf(kind: number, share: number): Three {
    const key = `${kind} ${share}`;
    let p = middles.get(key);
    if (!p) {
      const start = grainOf(evenAt(share * alongLake(limit)));
      const found: Three[] = [];
      for (let i = start; i < start + 1500 && i < comet!.ways.length; i++) if ((Math.floor(comet!.places[4 * i + 3]) & 3) === kind) found.push(placeOf(i));
      found.sort((a, b) => a[1] - b[1]);
      p = [found[0][0], found[found.length >> 1][1], sweep(found[0][0])];
      middles.set(key, p);
    }
    return p;
  }

  stage.run((dt, time) => { uniforms.uBefore.value.copy(moved); step(dt, time); }, () => {
    const rows = stage.rows;
    const ratio = rows / size.h;
    uniforms.uPixels.value.set(Math.floor(size.w * ratio), Math.floor(rows));
    uniforms.uPixel.value = rows / 2 / slope;
    uniforms.uSharp.value = ratio;
    uniforms.uLeast.value = small ? 1.7 : 1.45 * Math.max(0.8, ratio / 1.6);
    lake.setSize(Math.max(4, Math.round(size.w * ratio * 0.6)), Math.max(4, Math.round(rows * 0.6)));
  });

  let drops = 0;
  let ring = 0;
  let last: { x: number; y: number; nth: number } | null = null;
  return {
    drag(dx, dy) {
      if (!finished) ready();
      rollingTo = Math.min(1, Math.max(0, rollingTo - dx * (small ? 0.0021 : 0.0011)));
      turnTo = Math.min(0.55, Math.max(-0.75, turnTo - dy * 0.003));
      touched = Math.max(touched, clock);
    },
    tap(x, y) {
      if (!finished) { ready(); return; }
      if (!comet) return;
      const keys = x === size.w * 0.62 && y === size.h * 0.6; // where RoomFrame puts Enter
      const near = keys ? 200 : small ? 30 : 20;
      const found: { i: number; d: number }[] = [];
      const m = moved.elements;
      const { places } = comet;
      for (let i = 0; i < comet.ways.length; i++) {
        const [px, py] = [places[4 * i], places[4 * i + 1]];
        const pz = sweep(px) + (places[4 * i + 2] - sweep(px)) * uniforms.uBody.value;
        const w = m[3] * px + m[7] * py + m[11] * pz + m[15];
        if (w <= 0) continue;
        const sx = (((m[0] * px + m[4] * py + m[8] * pz + m[12]) / w + 1) / 2) * size.w - x;
        const sy = ((1 - (m[1] * px + m[5] * py + m[9] * pz + m[13]) / w) / 2) * size.h - y;
        const d = Math.hypot(sx, sy);
        if (d < near && lit(numberOf(i))) found.push({ i, d });
      }
      if (!found.length) {
        // The lake: a ring runs out from the finger and through the reflection
        spare.set((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position);
        touched = clock;
        if (spare.y >= -1e-6) return;
        const t = -camera.position.y / spare.y;
        const wide = Math.min(view.s * 0.3, spare.length() * t * 0.15);
        uniforms.uRings.value[ring++ % 4].set(camera.position.x + spare.x * t, camera.position.z + spare.z * t, uniforms.uTime.value, calm ? 0 : wide);
        say(drops++ % 2 ? THREE_PRIMES : FLOOR);
        return;
      }
      found.sort((a, b) => a.d - b.d);
      const again = last && Math.hypot(last.x - x, last.y - y) < 1.5;
      last = { x, y, nth: again ? last!.nth + 1 : 0 };
      choose(found[(last.nth * (keys ? 37 : 1)) % found.length].i, true);
    },
    dispose() {
      worker.terminate();
      panel.dispose();
      uniforms.uGrains.value?.dispose();
      canvas.geometry.dispose();
      (canvas.material as THREE.Material).dispose();
      land.dispose();
      lake.dispose();
      stage.dispose();
    },
  };
}
