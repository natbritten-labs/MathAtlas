import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { normG, showG, type G } from '@/lib/number-theory/gaussian';
import { isPrime } from '@/lib/number-theory/primes';
import { groupsOf, isUnit, panes, primeBelow, REACH, splitG, type Kind, type Pane } from '@/lib/number-theory/rose-window';
import { CAST_FRAGMENT, CUT_FRAGMENT, DUST_FRAGMENT, DUST_VERTEX, FILL_VERTEX, HEIGHT, LABEL_A, LABEL_B, NAVE_FRAGMENT, SHAFTS } from './shaders';

const HINT = 'Drag to move the sun. Tap a pane to take its number apart.';
const ROW = 2 * REACH + 1;
/** Light that each kind of glass lets through, for red, green and blue */
const GLASS: Record<Exclude<Kind, 'dark'>, [number, number, number]> = {
  ramified: [0.78, 0.66, 0.42],
  inert: [0.07, 0.72, 0.24],
  split1: [0.86, 0.018, 0.03],
  split5: [1.0, 0.4, 0.018],
};
/** Numbers to take apart in turn, for the keyboard and for taps on bare stone */
const TOUR: G[] = [[5, 0], [3, 0], [10, 0], [7, 4], [13, 0], [11, 7], [2, 1], [15, 10], [1, 1], [9, 19]];
/** Seconds at which the story takes its turns */
const STORY = { plane: 7.5, split: 14.5, grow: 21.5, whole: 32, sun: 33, end: 40 };
/** Tangent of half the angle of view: narrow for the panes, wide for the nave */
const CLOSE = 0.27;
const OPEN = 0.52;

/** How many primes, counted with repeats, a number is made of: the more there are, the darker its glass */
function countParts({ a, b }: Pane): number {
  const z: G = [a, b];
  return normG(z) < 2 ? 9 : splitG(z).length;
}

/** The names of the numbers near the start of the row, to be painted on their panes */
function paintLabels(): THREE.CanvasTexture {
  const cell = 128;
  const canvas = document.createElement('canvas');
  canvas.width = LABEL_A * cell;
  canvas.height = (2 * LABEL_B + 1) * cell;
  const pen = canvas.getContext('2d')!;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  for (let a = 0; a < LABEL_A; a++) for (let b = -LABEL_B; b <= LABEL_B; b++) {
    const text = showG([a, b]).replaceAll(' ', '\u2009');
    pen.font = `${b ? 'italic ' : ''}${b ? (text.length > 5 ? 34 : 40) : 66}px Georgia, serif`;
    pen.fillText(text, (a + 0.5) * cell, (LABEL_B - b + 0.53) * cell);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

/** Four smooth random numbers at every point of a square that repeats */
function noiseTexture(): THREE.DataTexture {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 256;
  const texture = new THREE.DataTexture(data, n, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** What the camera frames: a point of the window's plane at the middle of the screen, and how much height it sees */
interface View { x: number; y: number; tall: number; /** how far the eye stands to the side, and up */ side: number; up: number; tan: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.35, threshold: 0.85 }, sharpness: { max: 1.75, min: 0.7 }, glow: 0.12,
  });
  if (!stage) return null;
  const { renderer } = stage;

  // ---- the window: where the panes are, and the glass in them
  const all = panes();
  const index = (a: number, b: number) => (b + REACH) * ROW + a + REACH;
  const byNumber = new Map(all.map((p) => [index(p.a, p.b), p]));
  const places = new Float32Array(ROW * ROW * 4);
  for (const p of all) places.set([p.x, p.y, p.opening, 1], 4 * index(p.a, p.b));
  const colours = new Float32Array(ROW * ROW * 4);
  const table = (data: Float32Array) => {
    const t = new THREE.DataTexture(data, ROW, ROW, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const [placeTable, colourTable] = [table(places), table(colours)];
  const parts = new Map(all.map((p) => [p, countParts(p)]));
  // No two sheets of blue came out of the furnace alike
  const shades = new Map(all.map((p) => [p, 0.35 + 1.05 * Math.random() ** 1.6]));
  const labels = paintLabels();
  const noise = noiseTexture();

  const target = (size: number, extra: THREE.RenderTargetOptions) => new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, ...extra });
  const who = target(2048, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const edge = target(2048, { type: THREE.HalfFloatType });
  const cast = target(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const flat = new THREE.OrthographicCamera();
  const paint = (material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) => {
    filler.material = material;
    renderer.setRenderTarget(to);
    renderer.render(easel, flat);
    renderer.setRenderTarget(null);
  };
  const easel = new THREE.Scene();
  const cut = new THREE.ShaderMaterial({
    vertexShader: FILL_VERTEX, fragmentShader: CUT_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uPanes: { value: placeTable }, uReach: { value: REACH }, uEdges: { value: false } },
  });
  const filler = screenFiller(cut);
  easel.add(filler);
  paint(cut, who);
  cut.uniforms.uEdges.value = true;
  paint(cut, edge);
  cut.dispose();
  placeTable.dispose();

  // The shafts that show in the dust come from the closest groups of gold, red and green panes
  const shafts: G[] = [];
  const tints: THREE.Color[] = [];
  for (const [kind, count] of [['split5', 5], ['split1', 6], ['inert', SHAFTS - 11]] as const) {
    const found = groupsOf(all, kind, count, 6.5, shafts);
    shafts.push(...found);
    for (const [r, g, b] of found.map(() => GLASS[kind])) tints.push(new THREE.Color().setRGB(r, g + 0.05, b + 0.05));
  }
  const uniforms = {
    uShafts: { value: shafts.map(([x, y]) => new THREE.Vector2(x, y)) },
    uTints: { value: tints },
    uAspect: { value: 1 }, uTan: { value: CLOSE }, uShift: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3(0, HEIGHT, 40) },
    uPixel: { value: 0.001 }, uRows: { value: 900 }, uTime: { value: 0 }, uDay: { value: 1 }, uAir: { value: 0 },
    uRay: { value: new THREE.Vector3(0.4, -0.7, 0.6) }, uSun: { value: new THREE.Vector3() },
    uWho: { value: who.texture }, uEdge: { value: edge.texture }, uColour: { value: colourTable }, uLabels: { value: labels },
    uReach: { value: REACH }, uWrite: { value: 0 }, uNoise: { value: noise }, uCast: { value: cast.texture },
  };
  const casting = new THREE.ShaderMaterial({
    vertexShader: FILL_VERTEX, fragmentShader: CAST_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uWho: uniforms.uWho, uEdge: uniforms.uEdge, uColour: uniforms.uColour, uLabels: uniforms.uLabels, uReach: uniforms.uReach, uWrite: { value: 0 }, uNoise: uniforms.uNoise },
  });
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: NAVE_FRAGMENT, uniforms, depthTest: false, depthWrite: false,
  })));
  const specks = container.clientWidth < 700 ? 1800 : 5000;
  const seeds = new THREE.BufferGeometry();
  // Most of the dust that can be seen is in the shafts
  const bell = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.3;
  seeds.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: specks }, (_, i) => {
    if (i % 4) { const [x, y] = shafts[i % SHAFTS]; return [x + bell(), y + bell(), 0]; }
    return [66 * Math.random() - 33, 66 * Math.random() - 33, 0];
  }).flat(), 3));
  seeds.setAttribute('aSeed', new THREE.Float32BufferAttribute(Float32Array.from({ length: specks * 4 }, () => Math.random()), 4));
  const dust = new THREE.Points(seeds, new THREE.ShaderMaterial({
    vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
  }));
  dust.frustumCulled = false;
  dust.renderOrder = 1;
  stage.scene.add(dust);

  // ---- words over the picture: a shade behind them, and names for the panes that a tap lights
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(30rem,82vw) 9rem at 50% max(8.3rem,calc(7.5svh + 4rem)),rgb(4 5 12/.84),rgb(4 5 12/.78) 40%,rgb(4 5 12/.52) 64%,rgb(4 5 12/.2) 84%,transparent)';
  container.appendChild(shade);
  const names = document.createElement('div');
  names.setAttribute('aria-hidden', 'true');
  names.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;font:italic 1.05rem/1 Georgia,serif;color:#fff;text-shadow:0 0 3px #04050c,0 0 6px #04050c,0 0 14px #04050c';
  container.appendChild(names);

  // ---- the story
  let story = calm ? 1e3 : 0;
  let hurry = false;
  let chosen: { pane: Pane; factors: Pane[]; since: number; label: { pane: Pane; at: HTMLSpanElement; left: boolean }[] } | null = null;
  let lit = 0; // how strongly the chosen pane and its factors stand out
  let hint = 0;
  let turn = 0;
  let now = 0;
  const sun = { side: -0.35, high: 66 };
  // On a phone the light falls below the window, on a wide screen beside it
  const goal = container.clientWidth < container.clientHeight ? { side: 0.22, high: 42 } : { side: 0.97, high: 30 };
  let touched = -100;
  const view: View = { x: 0, y: 0, tall: 1, side: 0, up: 0, tan: CLOSE };
  let started = false;

  const portrait = () => stage.size.w < stage.size.h;
  /** The whole window, with room for its light on the floor */
  const wide = (): View => {
    const aspect = stage.size.w / stage.size.h;
    if (portrait()) { const tall = 73 / aspect; return { x: 0, y: HEIGHT - 0.06 * tall, tall, side: 0, up: 10, tan: OPEN }; }
    const tall = Math.max(131, 100 / aspect);
    return { x: 0.2 * tall * Math.min(1, aspect - 0.6), y: HEIGHT - 0.008 * tall, tall, side: -14, up: 13, tan: OPEN };
  };
  /** The start of the row, from 1 */
  const row = (): View => {
    const across = portrait() ? 6.3 : 11.6;
    const tall = (across * stage.size.h) / stage.size.w;
    return { x: 0.45 + across / 2, y: HEIGHT + 0.08 * tall, tall, side: 0, up: -0.12 * tall, tan: CLOSE };
  };
  const near = (): View => {
    const across = portrait() ? 7.4 : 15;
    const tall = (across * stage.size.h) / stage.size.w;
    return { x: portrait() ? 2.7 : 5.2, y: HEIGHT + 0.09 * tall, tall, side: 0.4, up: 0.2, tan: CLOSE };
  };
  const blend = (a: View, b: View, t: number): View => {
    // The height shrinks by equal factors in equal times, and the middle moves along with it
    const tall = a.tall * Math.pow(b.tall / a.tall, t);
    const s = Math.abs(b.tall - a.tall) < 1e-3 ? t : (tall - a.tall) / (b.tall - a.tall);
    const mix = (u: number, v: number) => u + (v - u) * s;
    return { tall, x: mix(a.x, b.x), y: mix(a.y, b.y), side: mix(a.side, b.side), up: mix(a.up, b.up), tan: mix(a.tan, b.tan) };
  };
  /** Close enough to see the chosen pane and the panes of its factors */
  const closer = (): View => {
    const group = [chosen!.pane, ...chosen!.factors];
    const [xs, ys] = [group.map((p) => p.x), group.map((p) => p.y)];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const aspect = stage.size.w / stage.size.h;
    const tall = Math.min(wide().tall, Math.max(17, (y1 - y0 + 5) / 0.58, (x1 - x0 + 7) / (aspect * 0.8)));
    return { x: (x0 + x1) / 2, y: HEIGHT + (y0 + y1) / 2 + 0.08 * tall, tall, side: 0.05 * tall, up: 0.03 * tall, tan: CLOSE };
  };
  const wanted = (): View => {
    if (chosen && story > STORY.end) return closer();
    if (story < STORY.grow) return blend(row(), near(), smooth((story - STORY.plane) / 3.5));
    return blend(near(), wide(), smooth((story - STORY.grow) / (STORY.whole - STORY.grow)));
  };

  /** Colour of a pane at this moment of the story, and how bright it is */
  const glaze = () => {
    const plane = smooth((story - STORY.plane) / 3.5);
    const split = story - STORY.split;
    const grown = story >= STORY.whole ? 99 : story < STORY.grow ? 0 : Math.pow((story - STORY.grow) / (STORY.whole - STORY.grow), 1.35) * (REACH + 3);
    const marked = new Set(chosen ? [chosen.pane, ...chosen.factors] : []);
    for (const p of all) {
      const at = 4 * index(p.a, p.b);
      const size = Math.hypot(p.a, p.b);
      const n = parts.get(p)!;
      // Numbers that are not prime: deep blue, darker the more primes they are made of
      const deep = n > 8 ? 0.02 : 0.5 * Math.pow(0.62, n - 2) * shades.get(p)!;
      let [r, g, b] = [0.018 * deep, 0.11 * deep, 0.98 * deep];
      let light = 1;
      const inRow = p.b === 0 && p.a > 0;
      const prime = p.kind !== 'dark' ? GLASS[p.kind] : null;
      if (story < STORY.whole + 3) {
        const old = inRow && isPrime(p.a);
        const oldColour = p.a % 4 === 3 ? GLASS.inert : p.a === 2 ? GLASS.ramified : GLASS.split5;
        // In the plane the first primes light with the split, and the others as the ring reaches them
        const start = Math.max(smooth((split - 1.2 * size) / 1.6) * (size < 2.4 ? 1 : 0), smooth((grown - size) / 1.8));
        const change = old && !prime ? smooth(split / 1.4) : 0;
        if (old) {
          const c = prime ?? oldColour;
          [r, g, b] = [c[0] + (r - c[0]) * change, c[1] + (g - c[1]) * change, c[2] + (b - c[2]) * change];
        } else if (prime) {
          const wait = [0.018 * 0.2, 0.11 * 0.2, 0.2];
          [r, g, b] = [wait[0] + (prime[0] - wait[0]) * start, wait[1] + (prime[1] - wait[1]) * start, wait[2] + (prime[2] - wait[2]) * start];
        }
        // Before the plane there is only the row. After it, a ring of light runs ahead of the camera.
        const shown = Math.max(plane * smooth((5 + 5 * plane - size) / 3), smooth((grown + 1.5 - size) / 2.5));
        if (!inRow) light *= 0.0004 + 0.9996 * shown;
        else light *= smooth((story - 0.15 * p.a) / 1.4) * (p.a > 13 ? Math.max(0.05, shown) : 1);
        light *= 1 + 0.9 * smooth((grown - size) / 1.2) * (1 - smooth((grown - size - 1.2) / 3)) * (grown > 0 && prime ? 1 : 0);
      } else if (prime) [r, g, b] = prime;
      if (lit > 0.001 && chosen) {
        if (marked.has(p)) {
          const c = prime ?? [0.16, 0.42, 1.0];
          const k = prime ? 1 : lit;
          [r, g, b] = [r + (c[0] - r) * k, g + (c[1] - g) * k, b + (c[2] - b) * k];
          light *= 1 + 0.5 * lit;
        } else light *= 1 - 0.9 * lit;
      }
      colours[at] = r; colours[at + 1] = g; colours[at + 2] = b; colours[at + 3] = light;
    }
    colourTable.needsUpdate = true;
  };

  /** Where a point of the window is on the screen */
  const onScreen = (x: number, y: number): [number, number] => {
    const { h, w } = stage.size;
    const eye = uniforms.uEye.value;
    const sx = ((x - eye.x) / eye.z - uniforms.uShift.value.x) / view.tan;
    const sy = ((HEIGHT + y - eye.y) / eye.z - uniforms.uShift.value.y) / view.tan;
    return [w / 2 + (sx * h) / 2, h / 2 - (sy * h) / 2];
  };
  const drop = () => { chosen = null; names.replaceChildren(); };

  let stale = true;
  stage.run((dt, clock) => {
    now = clock;
    const busy = story < STORY.end;
    story += dt * (hurry && busy ? 7 : 1);
    uniforms.uTime.value = calm ? 40 : clock;

    if (hint && clock > hint) { hint = 0; say(HINT); }
    if (chosen && !calm && clock > chosen.since + 14) chosen.since = -1;
    const pick = chosen && chosen.since >= 0 && !(hurry && busy) ? 1 : 0;
    const before = lit;
    lit = calm ? pick : lit + Math.sign(pick - lit) * Math.min(Math.abs(pick - lit), dt * 1.4);
    if (chosen && !pick && !lit && !busy) drop();
    if (stale || story < STORY.whole + 4 || lit !== before) {
      glaze();
      paint(casting, cast);
      stale = false;
    }

    // The camera
    const to = chosen && !pick && story > STORY.end ? wide() : wanted();
    const ease = calm || !started || story < STORY.end ? 1 : 1 - Math.exp(-dt * 1.7);
    started = true;
    const from = { ...view };
    view.tall = from.tall * Math.pow(to.tall / from.tall, ease);
    for (const k of ['x', 'y', 'side', 'up', 'tan'] as const) view[k] = from[k] + (to[k] - from[k]) * ease;
    const sway = calm ? 0 : Math.sin(clock * 0.13) * 0.012 * view.tall;
    const back = view.tall / (2 * view.tan);
    uniforms.uTan.value = view.tan;
    uniforms.uPixel.value = (2 * view.tan) / stage.rows;
    const eye = uniforms.uEye.value.set(view.x + view.side + sway, view.y + view.up, back);
    uniforms.uShift.value.set((view.x - eye.x) / back, (view.y - eye.y) / back);
    uniforms.uWrite.value = smooth((26 - view.tall) / 12) * (chosen && !busy ? 0 : 1);

    // The sun: it follows the finger, and wanders on by itself when nobody moves it
    const rest = smooth((clock - touched - 3) / 6);
    const wander = calm ? 0 : rest;
    const arrive = calm ? 1 : smooth((story - STORY.sun) / 6);
    const side = -0.35 + (goal.side + 0.35 + wander * 0.17 * Math.sin((clock - touched) * 0.085)) * arrive;
    const high = 66 + (goal.high - 66 + wander * 4 * Math.sin((clock - touched) * 0.061)) * arrive;
    const follow = calm ? 1 : 1 - Math.exp(-dt * 5);
    sun.side += (side - sun.side) * follow;
    sun.high += (high - sun.high) * follow;
    const e = (sun.high * Math.PI) / 180;
    uniforms.uRay.value.set(Math.sin(sun.side) * Math.cos(e), -Math.sin(e), Math.cos(sun.side) * Math.cos(e));
    const shine = calm ? 1 : smooth((story - STORY.grow - 3) / 9);
    // A lower sun is warmer and weaker
    const low = smooth((44 - sun.high) / 30);
    const passing = calm ? 1 : 0.86 + 0.14 * Math.sin(clock * 0.21) * Math.sin(clock * 0.13 + 1);
    // Slanting light is spread thinner on the floor. The eye makes up for some of that.
    const power = (9 + 7 * smooth((52 - sun.high) / 24)) * shine * passing * (1 - 0.6 * lit);
    uniforms.uSun.value.set(power, power * (0.93 - 0.16 * low), power * (0.82 - 0.36 * low));
    uniforms.uAir.value = 0.06;
    uniforms.uDay.value = (0.9 + 0.1 * passing);

    // Names stand beside their panes, where there is room
    const gap = (0.62 * stage.size.h) / view.tall + 5;
    if (chosen) for (const { pane, at, left } of chosen.label) {
      const [x, y] = onScreen(pane.x, pane.y);
      at.style.transform = `translate(${x + (left ? -gap : gap)}px,${y}px) translate(${left ? -100 : 0}%,-50%)`;
      at.style.opacity = String(lit * (busy ? 0 : 1));
    }
  }, () => {
    uniforms.uAspect.value = stage.size.w / stage.size.h;
    uniforms.uRows.value = stage.rows;
    started = false;
  });

  /** What there is to say about a number */
  const tell = (z: G): { line: string; factors: G[] } => {
    const name = showG(z);
    const [a, b] = z;
    if (!normG(z)) return { line: '0 sits at the centre of the window. Every number divides it.', factors: [] };
    if (isUnit(z)) return { line: `${name} divides every number, so it is not counted as a prime. The others like it are ${['1', '−1', 'i', '−i'].filter((u) => u !== name).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`, factors: [] };
    const bracket = (p: G) => (p[0] && p[1] ? `(${showG(p)})` : showG(p));
    const factors = splitG(z);
    if (factors.length === 1) {
      const below = primeBelow(z);
      if (!a || !b) return { line: `${name} is prime. ${below} leaves 3 when divided by 4, so it does not split, and its glass is green.`, factors };
      const pair = showG([a, -b]);
      if (below === 2) return { line: `${name} is prime. Times ${pair} it makes 2, so 2 is not prime here.`, factors };
      return { line: `${name} is prime. Times ${pair} it makes ${below}, which leaves ${below % 8} when divided by 8, so its glass is ${below % 8 === 1 ? 'red' : 'gold'}.`, factors };
    }
    const count = new Map<string, number>();
    for (const p of factors) count.set(bracket(p), (count.get(bracket(p)) ?? 0) + 1);
    const power = (n: number) => (n > 1 ? [...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('') : '');
    const whole = [...count].map(([p, n]) => (n > 1 && p.startsWith('−') ? `(${p})` : p) + power(n));
    const plain = whole.every((p) => p.startsWith('('));
    return { line: `${name} = ${whole.join(plain ? '' : ' × ')}. The panes of its factors are lit.`, factors };
  };

  return {
    drag(dx, dy) {
      if (story < STORY.end) hurry = true;
      if (chosen) { chosen.since = -1; hint = 0; say(HINT); if (calm) drop(); }
      // Start from where the sun has wandered to
      if (now - touched > 3) { goal.side = Math.max(-1.1, Math.min(1.1, sun.side)); goal.high = Math.max(24, Math.min(68, sun.high)); }
      touched = now;
      goal.side = Math.max(-1.1, Math.min(1.1, goal.side + dx * 0.0032));
      goal.high = Math.max(24, Math.min(68, goal.high - dy * 0.11));
      stale = calm;
    },
    tap(x, y) {
      const { w, h } = stage.size;
      const eye = uniforms.uEye.value;
      const px = eye.x + (((x - w / 2) / (h / 2)) * view.tan + uniforms.uShift.value.x) * eye.z;
      const py = eye.y + (((h / 2 - y) / (h / 2)) * view.tan + uniforms.uShift.value.y) * eye.z - HEIGHT;
      let best: Pane | null = null;
      let close = 1.6;
      for (const p of all) {
        const d = Math.hypot(p.x - px, p.y - py);
        if (d < close) { close = d; best = p; }
      }
      // The Enter key always lands on the same spot of the screen (RoomFrame), so it goes on to the next number
      const key = x === container.clientWidth * 0.62 && y === container.clientHeight * 0.6;
      if (key || !best) { const [a, b] = TOUR[turn++ % TOUR.length]; best = byNumber.get(index(a, b))!; }
      drop();
      if (story < STORY.end) hurry = true;
      stale = true;
      const z: G = [best.a, best.b];
      const { line, factors } = tell(z);
      const lights = [...new Set(factors.map(([a, b]) => byNumber.get(index(a, b))!))];
      const marked = [...new Set([best, ...lights])];
      chosen = {
        pane: best, factors: lights, since: calm ? now : now + (story < STORY.end ? (STORY.end - story) / 7 : 0),
        label: marked.map((pane) => {
          const at = document.createElement('span');
          at.textContent = showG([pane.a, pane.b]);
          at.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap;opacity:0';
          names.appendChild(at);
          // On the left if a lit pane is in the way on the right
          return { pane, at, left: pane.a < 0 || marked.some((q) => q.x > pane.x && q.x < pane.x + 4 && Math.abs(q.y - pane.y) < 0.8) };
        }),
      };
      hint = calm ? 0 : chosen.since + 14;
      say(line);
    },
    dispose() {
      shade.remove();
      names.remove();
      for (const t of [who, edge, cast, labels, noise, colourTable]) t.dispose();
      casting.dispose();
      filler.geometry.dispose();
      stage.dispose();
    },
  };
}
