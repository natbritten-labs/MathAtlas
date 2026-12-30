import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { descartesImpact, dropDeviation, rainbowAngle, waterIndex } from '@/lib/waves/dispersion';
import { BOW_ANGLES, BOW_NM, Rainbow, sunlight } from '@/lib/waves/rainbow';
import {
  AROUND, ASTRIDE, BACKDROP_FRAGMENT, CLOUD_FRAGMENT, DROP_FRAGMENT, GROUND_FRAGMENT, LAND_FRAGMENT, LAND_VERTEX, LEGS, LIGHT_FRAGMENT, LIGHT_VERTEX,
  RAIN_FRAGMENT, RAIN_VERTEX, SKY_FRAGMENT, WAVES, WITHIN,
} from './shaders';
import { HINT as MOUSE_HINT, OPENING_WORDS } from './words';

const DEG = Math.PI / 180;
/** Drops to choose from, by radius in micrometres: how large the near ones look, how misty it is, and what to say */
const SIZES = [
  { radius: 600, look: 1.1, mist: 0, words: 'Large drops, from a heavy shower. The colours are strong, and red is bright.' },
  { radius: 220, look: 0.9, mist: 0, words: 'Smaller drops. Look just inside the bow for faint extra arcs of pink and green.' },
  { radius: 90, look: 0.62, mist: 0.12, words: 'Fine drizzle. The extra arcs appear where two light waves arrive in step. Rays alone cannot explain them.' },
  { radius: 32, look: 0.4, mist: 0.4, words: 'Drops this small spread each colour over a wider band, so the colours begin to mix.' },
  { radius: 9, look: 0.22, mist: 0.85, words: 'Mist. Every colour is spread so wide that they overlap, and the bow turns white. This is called a fogbow.' },
];
/** The Sun's height in degrees, and how far it can be moved */
const SUN = 12;
/** On a tall screen it starts lower, which makes the bow nearly half a circle */
const LOW_SUN = 5;
const [LOWEST, HIGHEST] = [1, 55];
/** How far off a drop is before you go to it, and how near you come, in drop radii */
const FAR = 95;
const CLOSE = 3.5;
/** How far round to the side you go to watch the light in it */
const SIDE = 1.5;
/** You lean over until the light comes down from the left at this slope */
const SLOPE = 0.2;
const TELE = 0.5;

/** When things happen on the way to a drop and back, in seconds */
interface Times { near: number; reach: number; side: number; light: number; full: number; back: number }
const OPENING: Times = { near: 4.8, reach: 5, side: 14, light: 15.5, full: 24, back: 30.5 };
const TOUR: Times = { near: 0, reach: 3.6, side: 3.2, light: 6.2, full: 10, back: 17 };

interface Visit { d: THREE.Vector3; aside: THREE.Vector3; up: THREE.Vector3; plane: [THREE.Vector3, THREE.Vector3, THREE.Vector3]; turns: 1 | 2; begun: number; times: Times; words: string; told: boolean }

function noiseTexture() {
  const data = new Uint8Array(256 * 256 * 4);
  let seed = 7;
  for (let i = 0; i < data.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; data[i] = seed >>> 24; }
  const texture = new THREE.DataTexture(data, 256, 256);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function colourName(theta: number, turns: 1 | 2) {
  const miss = (nm: number) => Math.abs(rainbowAngle(waterIndex(nm), turns) - theta);
  const nm = BOW_NM.reduce((a, b) => (miss(b) < miss(a) ? b : a));
  return ([[440, 'violet'], [490, 'blue'], [565, 'green'], [590, 'yellow'], [620, 'orange']] as const).find(([to]) => nm < to)?.[1] ?? 'red';
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.2, radius: 0.45, threshold: 0.9 }, sharpness: { max: 1.5, min: 0.7 }, samples: 4, glow: 0.05,
  });
  if (!stage) return null;
  const { renderer } = stage;
  // Fingers that move up and down scroll the page, so there the Sun has buttons
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const HINT = touch ? 'Move the Sun, or change the size of the drops. Tap the sky to visit a drop there and follow its light.' : MOUSE_HINT;

  // ---- what the shaders share
  const bowPixels = new Uint16Array(4 * BOW_ANGLES);
  const bowTexture = new THREE.DataTexture(bowPixels, BOW_ANGLES, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  bowTexture.minFilter = bowTexture.magFilter = THREE.LinearFilter;
  const noise = noiseTexture();
  const target = (w: number, h: number, options: THREE.RenderTargetOptions = {}) =>
    new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
  const mipped = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
  const land = target(2048, 1024, mipped);
  const cloud = target(1024, 1024, { ...mipped, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const env = target(small ? 768 : 1280, small ? 768 : 1280, { ...mipped, depthBuffer: true, samples: 4 });
  const fineness = small ? 1024 : 2048;
  const within = target(fineness / 2, fineness / 2, mipped);
  const around = target(fineness, fineness, mipped);
  const uniforms = {
    uAspect: { value: 1 }, uTan: { value: 0.87 }, uShift: { value: 0.4 }, uLook: { value: new THREE.Matrix3() },
    uNoise: { value: noise }, uCloud: { value: cloud.texture }, uBow: { value: bowTexture }, uLand: { value: land.texture }, uEnv: { value: env.texture as THREE.Texture },
    uEnvLook: { value: new THREE.Matrix3() }, uEnvTan: { value: 2.3 }, uTaking: { value: 0 },
    uRay: { value: new THREE.Vector3(0, 0, -1) }, uSun: { value: new THREE.Vector3(1, 1, 1) }, uWind: { value: new THREE.Vector2() },
    uReach: { value: 0 }, uMist: { value: 0 }, uClock: { value: 0 }, uClose: { value: 0 }, uShow: { value: 1 },
    uFrom: { value: new THREE.Vector3() }, uHero: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(210, 150, 210) },
    uSize: { value: 1 }, uRows: { value: 900 }, uFall: { value: 0 }, uDrift: { value: 0 }, uFocus: { value: 40 }, uGlint: { value: 1 }, uStreak: { value: 34 / 60 },
    uPlane: { value: new THREE.Matrix3() }, uWithin: { value: within.texture }, uAround: { value: around.texture }, uPixel: { value: 0.001 }, uLight: { value: 0 }, uFineness: { value: fineness }, uWobble: { value: 0.012 }, uShown: { value: 0 },
  };

  // ---- the clouds' pattern and the land, worked out once by the graphics card
  for (const [fragmentShader, to] of [[CLOUD_FRAGMENT, cloud], [LAND_FRAGMENT, land]] as const) {
    const once = new THREE.Scene();
    once.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader, uniforms: { uAspect: { value: 1 }, uNoise: { value: noise } }, depthTest: false })));
    renderer.setRenderTarget(to);
    renderer.render(once, stage.camera);
    disposeObject3D(once);
  }
  renderer.setRenderTarget(null);

  /** A fan of small squares to lay the land on */
  const fan = (across: number, deep: number) => {
    const grid = new THREE.BufferGeometry();
    const places = new Float32Array((across + 1) * (deep + 1) * 3);
    for (let j = 0, k = 0; j <= deep; j++) for (let i = 0; i <= across; i++, k += 3) { places[k] = i / across; places[k + 1] = j / deep; }
    const faces = new Uint32Array(across * deep * 6);
    for (let j = 0, k = 0; j < deep; j++) for (let i = 0; i < across; i++, k += 6) {
      const a = j * (across + 1) + i;
      faces.set([a, a + 1, a + across + 1, a + 1, a + across + 2, a + across + 1], k);
    }
    grid.setAttribute('position', new THREE.BufferAttribute(places, 3));
    grid.setIndex(new THREE.BufferAttribute(faces, 1));
    return grid;
  };

  const flat = { depthTest: false, depthWrite: false };
  const over = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: SKY_FRAGMENT, uniforms, ...flat }));
  const ground = new THREE.Mesh(small ? fan(400, 260) : fan(700, 400), new THREE.ShaderMaterial({ vertexShader: LAND_VERTEX, fragmentShader: GROUND_FRAGMENT, uniforms, side: THREE.DoubleSide }));
  ground.frustumCulled = false;
  sky.renderOrder = 0;
  ground.renderOrder = 1;
  // The same world again but coarser, to be seen in the drops and the lake
  const outside = new THREE.Scene();
  const coarse = new THREE.Mesh(small ? fan(260, 160) : fan(480, 280), ground.material);
  coarse.frustumCulled = false;
  coarse.renderOrder = 1;
  outside.add(sky.clone(), coarse);
  const backdrop = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: BACKDROP_FRAGMENT, uniforms, transparent: true, ...flat }));
  backdrop.renderOrder = 2;

  // ---- the rain
  const count = small ? 2600 : 8000;
  const drops = new Float32Array(count * 4).map(() => Math.random());
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('aCorner', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  quad.setAttribute('aDrop', new THREE.InstancedBufferAttribute(drops, 4));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  quad.instanceCount = count;
  const rain = new THREE.Mesh(quad, new THREE.ShaderMaterial({ vertexShader: RAIN_VERTEX, fragmentShader: RAIN_FRAGMENT, uniforms, ...flat, ...over }));
  rain.frustumCulled = false;
  rain.renderOrder = 3;
  const hero = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: DROP_FRAGMENT, uniforms, ...flat, ...over }));
  hero.renderOrder = 4;
  stage.scene.add(sky, ground, backdrop, rain, hero);

  // ---- sunlight followed through the drop
  const perWave = small ? 420 : 1000;
  const nms = Array.from({ length: WAVES }, (_, i) => 400 + (290 * i) / (WAVES - 1));
  const rays = new Float32Array(perWave * WAVES * LEGS * 2 * 4);
  for (let w = 0, k = 0; w < WAVES; w++) for (let i = 0; i < perWave; i++) {
    // The colours start between one another, so that the rows of rays leave no pattern
    const b = Math.min(0.99995, (i + ((w * 0.618) % 1)) / perWave);
    for (let leg = 0; leg < LEGS; leg++) for (let end = 0; end < 2; end++, k += 4) rays.set([b, w, leg, end], k);
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('aRay', new THREE.BufferAttribute(rays, 4));
  lines.setDrawRange(0, rays.length / 4);
  const light = {
    uIndex: { value: nms.map(waterIndex) }, uColour: { value: nms.map(() => new THREE.Vector3()) }, uTurns: { value: 1 }, uScale: { value: 1 }, uCentre: { value: 0 }, uFull: { value: 0 }, uSheets: { value: small ? 13 : 20 },
    uStrength: { value: 1 }, uBand: { value: new THREE.Vector2(0.5, 0.1) },
  };
  const beams = new THREE.LineSegments(lines, new THREE.ShaderMaterial({
    vertexShader: LIGHT_VERTEX, fragmentShader: LIGHT_FRAGMENT, uniforms: light, ...flat, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  beams.frustumCulled = false;
  const bench = new THREE.Scene();
  bench.add(beams);
  let drawn = '';
  const drawLight = () => {
    const key = [light.uBand.value.x.toFixed(4), light.uBand.value.y.toFixed(4), light.uTurns.value, height.toFixed(1)].join();
    if (key === drawn) return;
    drawn = key;
    light.uFull.value = smooth((light.uBand.value.y - 0.05) / 0.5);
    renderer.setClearColor(0, 0);
    for (const [to, reach, centre] of [[within, WITHIN, 0], [around, AROUND, ASTRIDE]] as const) {
      light.uScale.value = reach;
      light.uCentre.value = centre;
      // As many rays to a pixel as make sunlight
      light.uStrength.value = to.width / (2 * reach) / perWave;
      renderer.setRenderTarget(to);
      renderer.clear();
      renderer.render(bench, stage.camera);
    }
    renderer.setRenderTarget(null);
  };

  // ---- the words, and a quiet place for them
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  const dim = (size: string, at: string, most: number) => `radial-gradient(${size} at 50% ${at},rgb(4 5 12/${most}),rgb(4 5 12/${most * 0.9}) 40%,rgb(4 5 12/${most * 0.62}) 62%,rgb(4 5 12/${most * 0.25}) 82%,transparent)`;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(32rem,88vw) 9rem', 'max(8.3rem,calc(7.5svh + 4rem))', 0.6)},${dim('min(24rem,96vw) 7.5rem', 'calc(100% - 4.2rem)', 0.6)}`;
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.5rem;display:flex;flex-direction:column;align-items:center;gap:.35rem;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.8);text-shadow:0 0 6px rgb(4 5 12),0 0 14px rgb(4 5 12);transition:opacity 1.5s;opacity:0';
  const readout = document.createElement('div');
  readout.style.fontVariantNumeric = 'tabular-nums';
  const pair = document.createElement('div');
  pair.style.cssText = 'display:flex;gap:.6rem;transition:opacity .8s';
  if (touch) { pair.style.display = 'grid'; pair.style.gridTemplateColumns = '1fr 1fr'; }
  const button = (text: string, press: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = 'cursor:pointer;border-radius:99px;padding:.45rem 1rem;background:rgb(4 5 12/.45);border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.95rem;color:rgb(255 255 255/.78);transition:opacity .4s';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', press);
    pair.appendChild(b);
    return b;
  };
  const smaller = button('Smaller drops', () => resize(1));
  const larger = button('Larger drops', () => resize(-1));
  if (touch) {
    button('Lower Sun', () => moveSun(chosen - 5));
    button('Higher Sun', () => moveSun(chosen + 5));
  }
  panel.append(readout, pair);
  container.append(shade, panel);

  // ---- where you are and what the weather does
  const rainbow = new Rainbow();
  const home = { tan: 0.87, shift: 0.42 };
  let yaw = 0;
  let sway = 0;           // how far you have moved round the drop you are visiting
  const start = container.clientWidth < container.clientHeight ? LOW_SUN : SUN;
  let height = start;       // of the Sun, in degrees
  let chosen = start;       // where the visitor put it
  let drift = 1;          // how much it wanders by itself
  let touched = -1e3;
  let size = 1;
  let shownSize = 1;
  let now = 0;
  let skip = 0;
  let fall = 0;
  let wind = 0;
  let hint = 0;
  let painted = '';
  let sunTold = '';
  let visit: Visit | null = null;
  const words = (line: string, seconds = 11) => { say(line); hint = now + seconds; };

  const ahead = (turn: number, up = 0) => new THREE.Vector3(Math.sin(turn) * Math.cos(up), Math.sin(up), -Math.cos(turn) * Math.cos(up));
  const setLook = (m: THREE.Matrix3, a: THREE.Vector3, over = new THREE.Vector3(0, 1, 0)) => {
    const right = new THREE.Vector3().crossVectors(a, over).normalize();
    const up = new THREE.Vector3().crossVectors(right, a);
    m.set(right.x, up.x, a.x, right.y, up.y, a.y, right.z, up.z, a.z);
  };

  /** Sunlight at this height, and the bow it makes in drops of this size */
  const paint = () => {
    const key = `${height.toFixed(1)} ${shownSize.toFixed(3)}`;
    if (key === painted) return;
    painted = key;
    uniforms.uRay.value.set(0, -Math.sin(height * DEG), -Math.cos(height * DEG));
    const total = (rows: number[][]) => rows.reduce((s, row) => s.map((v, i) => v + row[i]), [0, 0, 0]);
    const colours = sunlight(height * DEG);
    const sun = total(colours).map((v) => Math.max(v, 0.002));
    const most = Math.max(...sun);
    // The eye gets partly used to the colour of the light, and to how strong it is
    const seen = sun.map((v) => (v / most) ** 0.75 * (0.45 + 0.55 * Math.min(1, most / 0.75)));
    uniforms.uSun.value.fromArray(seen);
    const gain = seen.map((v, i) => v / sun[i]);
    const from = Math.floor(shownSize);
    const to = Math.min(SIZES.length - 1, from + 1);
    const out = new Float32Array(4 * BOW_ANGLES);
    rainbow.paint(SIZES[from].radius, SIZES[to].radius, shownSize - from, colours, out);
    // Small drops spread the bow's light out. The picture is made a little brighter to keep it in sight.
    const strength = 0.95 * (1 + 0.25 * shownSize);
    // The even glow inside the bow and outside both is toned down, and the second bow a little. The bow and its extra arcs are not.
    const inner = 34 - 5.5 * shownSize;
    for (let j = 0; j < BOW_ANGLES; j++) {
      const angle = ((j + 0.5) * 90) / BOW_ANGLES;
      const veil = 1 - 0.7 * (1 - uniforms.uMist.value) * (smooth((angle - 56) / 5) + 0.7 * smooth((angle - 42.8) / 1.5) * (1 - smooth((angle - 48) / 2)));
      const [red, green, blue] = [0, 1, 2].map((k) => out[4 * j + k] * gain[k] * strength * veil * (angle > 48 ? 0.6 : 1) * (0.3 + 0.7 * smooth((angle - inner) / 7)));
      const grey = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      [red, green, blue].forEach((v, k) => { bowPixels[4 * j + k] = THREE.DataUtils.toHalfFloat(grey + (v - grey) * 1.25); });
      bowPixels[4 * j + 3] = THREE.DataUtils.toHalfFloat(1);
    }
    bowTexture.needsUpdate = true;
    const beam = sunlight(height * DEG, nms);
    beam.forEach((c, i) => light.uColour.value[i].fromArray(c.map((v, j) => v * gain[j])));
  };

  /** Go to the drop that lies this way from you */
  const plan = (d: THREE.Vector3, times: Times): Visit => {
    const ray = uniforms.uRay.value;
    const theta = Math.acos(Math.min(1, Math.max(-1, d.dot(ray))));
    const angle = theta / DEG;
    const second = angle > 49.5 && angle < 60;
    const turns = second ? 2 : 1;
    const out = d.clone().negate();
    let across = out.clone().addScaledVector(ray, -out.dot(ray));
    if (across.length() < 0.05) across = new THREE.Vector3(0, 1, 0).addScaledVector(ray, -ray.y);
    across.normalize().multiplyScalar(second ? 1 : -1);
    const normal = new THREE.Vector3().crossVectors(ray, across).normalize();
    // Go round to the side from which sunlight comes in on the left and turns back below
    const aside = normal.clone().multiplyScalar(second ? 1 : -1);
    const over = new THREE.Vector3().crossVectors(ray, aside).multiplyScalar(Math.cos(SLOPE)).addScaledVector(ray, -Math.sin(SLOPE));
    const at = `This drop is ${angle.toFixed(0)}° away from the point opposite the Sun.`;
    const line = angle > 40 && angle < 42.9 ? `${at} At this angle ${colourName(theta, 1)} light crowds together, so that is the colour it sends you.`
      : angle > 50 && angle < 54.3 ? `${at} You see it in the second bow, by ${colourName(theta, 2)} light that has reflected twice inside.`
        : angle <= 40 ? `${at} Light of every colour comes back here, and the mixture is white. The sky inside the bow is brighter for it.`
          : angle <= 50 ? `${at} No light that has reflected once or twice comes out this way, so the sky between the bows is dark.`
            : `${at} Out here only a little light comes back, with all its colours mixed.`;
    return { d, aside, up: over, plane: [ray.clone(), across, normal], turns, begun: now, times, words: line, told: false };
  };
  const begin = (v: Visit) => {
    visit = v;
    sway = 0;
    uniforms.uHero.value.copy(uniforms.uFrom.value).addScaledVector(v.d, FAR);
    const [a, b, c] = v.plane;
    uniforms.uPlane.value.set(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z);
    light.uTurns.value = v.turns;
  };

  /** The drop's place in the visit: how near you are, and what the light does */
  const follow = () => {
    const { d, aside, times, turns } = visit!;
    const t = calm ? times.full + 4 : now - visit!.begun;
    const back = smooth((t - times.back) / 6.5);
    const near = smooth((t - times.near) / times.reach) * (1 - back);
    const side = smooth((t - times.side) / 5) * (1 - smooth((t - times.back) / 4.5));
    // On the way you come down level with the drop, so that the lake and the hills are in it
    const level = d.clone().setY(Math.min(d.y, 0.0)).normalize();
    const to = d.clone().lerp(level, smooth(near * 1.2)).normalize().multiplyScalar(Math.cos((SIDE + sway) * side)).addScaledVector(aside, Math.sin((SIDE + sway) * side)).normalize();
    // A little farther off once there is light around it to see
    const tall = uniforms.uAspect.value < 1;
    const close = Math.max(1, 1.02 / uniforms.uAspect.value) * CLOSE * (1 + (tall ? 0.4 : 0.75) * side);
    const away = Math.exp(Math.log(FAR) + (Math.log(close) - Math.log(FAR)) * near);
    uniforms.uFrom.value.copy(uniforms.uHero.value).addScaledVector(to, -away);
    uniforms.uFocus.value = away;
    const look = ahead(yaw).lerp(to, smooth(near * 1.6)).normalize();
    // The drop moves over to the right, to leave room for the light that comes back
    look.addScaledVector(new THREE.Vector3().crossVectors(look, new THREE.Vector3(0, 1, 0).lerp(visit!.up, side)).normalize(), -(tall ? 0.05 : 0.33) * side).normalize();
    setLook(uniforms.uLook.value, look, new THREE.Vector3(0, 1, 0).lerp(visit!.up, side));
    uniforms.uTan.value = home.tan + (TELE - home.tan) * near;
    uniforms.uShift.value = home.shift + (0.12 - 0.1 * side - home.shift) * near;
    uniforms.uClose.value = smooth((near - 0.35) / 0.5);
    uniforms.uShown.value = smooth((near - 0.02) / 0.12);
    // First a thin sheet that climbs to the edge of the drop, or to the place that matters, then sunlight everywhere
    const mark = descartesImpact(waterIndex(580), turns);
    const climb = smooth((t - times.light - 1) / (times.full - times.light - 1.5));
    const fill = smooth((t - times.full) / 2.5);
    const centre = visit!.times === OPENING ? 0.16 + 0.80 * climb : mark;
    const sheet = 0.05 - 0.038 * climb;
    light.uBand.value.set(centre + (0.5 - centre) * fill, sheet + (0.67 - sheet) * fill);
    uniforms.uLight.value = smooth((t - times.light) / 1.2) * (1 - smooth((t - times.back) / 2));
    if (visit!.times === OPENING) uniforms.uReach.value = smooth((t - times.back - 2.5) / 6);
    if (!visit!.told && t > times.light) { visit!.told = true; if (visit!.words) say(visit!.words); }
    if (uniforms.uLight.value > 0 && !fill) {
      const angle = Math.abs(180 - dropDeviation(centre, waterIndex(580), turns) / DEG);
      write(`Yellow light turns back at ${angle.toFixed(0)}°`);
    } else if (uniforms.uLight.value > 0) write('');
    if (t > times.back + 6.5) { hint = visit!.words ? now + 0.1 : 0; visit = null; }
  };

  /** Once the visitor taps ahead, the words of the opening come from here */
  let guided = false;
  let line = -1;
  const guide = () => {
    const at = OPENING_WORDS.findLastIndex(([when]) => when <= now);
    if (at === line) return;
    line = at;
    if (at === OPENING_WORDS.length - 1) { guided = false; say(HINT); } else if (at >= 0) say(OPENING_WORDS[at][1]);
  };

  let written = '';
  const write = (line: string) => { if (line !== written) { written = line; readout.textContent = line; } };

  const resize = (by: number) => {
    const next = Math.min(SIZES.length - 1, Math.max(0, size + by));
    if (next === size) return;
    size = next;
    words(SIZES[size].words);
    tell();
  };
  const moveSun = (to: number) => {
    touched = now;
    drift = 0;
    chosen = Math.min(HIGHEST, Math.max(LOWEST, to));
    const news = chosen > 43 ? 'high' : chosen < 4 ? 'low' : '';
    if (news && news !== sunTold) {
      words(news === 'high' ? 'Now the Sun is higher than 42°, and all of the first bow is below the horizon.'
        : 'Near sunset, sunlight has crossed so much air that most of its blue and green is gone. The bow turns red.');
    }
    sunTold = news;
  };
  const tell = () => {
    smaller.style.opacity = size === SIZES.length - 1 ? '.35' : '1';
    larger.style.opacity = size === 0 ? '.35' : '1';
  };
  tell();

  if (touch) { if (calm) say(HINT); else guided = true; }

  let frames = 0;
  /** A wide picture of the world, to look up what the drops and the lake show */
  const takeWorld = () => {
    const [tan, shift, aspect] = [uniforms.uTan.value, uniforms.uShift.value, uniforms.uAspect.value];
    uniforms.uEnvLook.value.copy(uniforms.uLook.value);
    uniforms.uTan.value = uniforms.uEnvTan.value;
    uniforms.uShift.value = 0;
    uniforms.uAspect.value = 1;
    uniforms.uTaking.value = 1;
    uniforms.uEnv.value = noise; // it cannot be read while it is being drawn
    renderer.setRenderTarget(env);
    renderer.clear();
    renderer.render(outside, stage.camera);
    renderer.setRenderTarget(null);
    uniforms.uEnv.value = env.texture;
    uniforms.uTaking.value = 0;
    uniforms.uAspect.value = aspect;
    uniforms.uTan.value = tan;
    uniforms.uShift.value = shift;
  };

  stage.run((dt, clock) => {
    now = calm ? 1e3 : clock + skip;
    uniforms.uShow.value = calm ? 1 : smooth(clock / 2);
    // Work out the bows a little at a time, while something else is on the screen
    if (!calm) for (const { radius } of SIZES) if (rainbow.prepare(radius)) break;
    if (!calm && !visit && now < 1) begin({ ...plan(ahead(0, (41.6 - height) * DEG), OPENING), begun: 0, words: '' });

    // ---- weather
    if (!calm) {
      drift += ((now - touched > 40 ? 1 : 0) - drift) * Math.min(1, dt * 0.25);
      if (now - touched > 60) chosen += (start - chosen) * Math.min(1, dt * 0.04);
      const wander = now > OPENING.back + 8 ? 0.5 * start * Math.sin((now - OPENING.back - 8) / 21) * drift : 0;
      const goal = Math.max(LOWEST, chosen + wander);
      // While you watch one drop, the Sun stands still
      if (!visit) height += (goal - height) * Math.min(1, dt * 3);
      shownSize += Math.sign(size - shownSize) * Math.min(Math.abs(size - shownSize), dt * 0.55);
      wind += dt * (1 - 0.8 * uniforms.uClose.value);
      // Time slows down near a drop
      const pace = 34 * (1 - 0.985 * uniforms.uClose.value);
      fall += dt * pace;
      uniforms.uDrift.value += dt * 2.2 * (1 - 0.8 * uniforms.uClose.value);
      // As long as a camera open for a thirtieth of a second would draw it
      uniforms.uStreak.value = pace / 60;
    } else { height = chosen; shownSize = size; }
    uniforms.uWind.value.set(wind * 0.0032, wind * 0.0021);
    uniforms.uClock.value = calm ? 40 : now;
    uniforms.uFall.value = fall;
    const [a, b] = [SIZES[Math.floor(shownSize)], SIZES[Math.min(SIZES.length - 1, Math.floor(shownSize) + 1)]];
    const part = shownSize % 1;
    uniforms.uMist.value = a.mist + (b.mist - a.mist) * part;
    uniforms.uSize.value = a.look + (b.look - a.look) * part;
    paint();

    if (visit) follow();
    else {
      uniforms.uReach.value = 1;
      uniforms.uClose.value = uniforms.uShown.value = uniforms.uLight.value = 0;
      uniforms.uTan.value = home.tan;
      uniforms.uShift.value = home.shift;
      setLook(uniforms.uLook.value, ahead(yaw));
      write(`The Sun is ${Math.round(height)}° up. The drops are ${size > 3 ? '0.02' : (SIZES[size].radius / 500).toFixed(1)} mm across.`);
    }
    if (guided) guide();
    if (hint && now > hint) { hint = 0; say(HINT); }
    const free = !visit && now > OPENING.back;
    panel.style.opacity = free || uniforms.uLight.value > 0.3 ? '1' : '0';
    // Beside a drop, the words go under it
    readout.style.transform = visit && uniforms.uAspect.value >= 1 ? 'translateX(25vw)' : '';
    pair.style.opacity = free ? '1' : '0';
    pair.style.pointerEvents = free ? 'auto' : 'none';

    // ---- the world as the drops and the lake see it
    uniforms.uPixel.value = (2 * uniforms.uTan.value) / stage.rows;
    frames++;
    if (visit || frames % 2) takeWorld();
    if (uniforms.uLight.value > 0) drawLight();
    // By then the blurred picture covers them
    sky.visible = ground.visible = uniforms.uClose.value < 0.36;
    backdrop.visible = uniforms.uClose.value > 0;
    hero.visible = uniforms.uShown.value > 0;
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    uniforms.uAspect.value = aspect;
    // Wide screens hold both feet of the bow. Tall ones step back until they do.
    const tall = smooth((1.25 - aspect) / 0.7);
    home.tan = Math.max(0.87, 0.95 / aspect);
    home.shift = 0.42 - 0.24 * tall;
    uniforms.uRows.value = stage.rows;
  });

  /** The way you look at this place on the screen */
  const towards = (x: number, y: number) => {
    const { w, h } = stage.size;
    const way = new THREE.Vector3(((2 * x) / w - 1) * (w / h) * home.tan, (1 - (2 * y) / h + home.shift) * home.tan, 1).applyMatrix3(uniforms.uLook.value).normalize();
    // A tap on the land means the sky just above it
    way.y = Math.max(way.y, 0.03);
    return way.normalize();
  };

  return {
    drag(dx, dy) {
      if (visit) { sway = Math.min(0.45, Math.max(-0.6, sway + dx * 0.003)); return; }
      yaw = Math.min(1, Math.max(-1, yaw - ((2 * home.tan) / stage.size.h) * dx));
      if (!dy) return;
      moveSun(height - dy * 0.11);
      height = chosen;
    },
    tap(x, y) {
      if (visit) {
        const { times, begun } = visit;
        if (calm) { visit = null; say(HINT); return; }
        const t = now - begun;
        // Hurry along: in the opening to the next thing, elsewhere back to the sky
        const next = times === OPENING ? [times.side, times.light, times.full, times.back].find((s) => s > t + 0.5) : times.back;
        if (next && t < next) { if (times === OPENING) { skip += next - t; guided = true; line = -1; } else { visit.begun -= next - t; say(HINT); } }
        return;
      }
      if (now < OPENING.back + 7) { guided = true; line = -1; return; }
      begin(plan(towards(x, y), TOUR));
      hint = 0;
      if (calm) say(visit!.words);
      else say('Down to one drop. Sunlight comes in from the left.');
    },
    dispose() {
      shade.remove();
      panel.remove();
      for (const t of [cloud, land, env, within, around, noise, bowTexture]) t.dispose();
      disposeObject3D(bench);
      disposeObject3D(outside);
      stage.dispose();
    },
  };
}
