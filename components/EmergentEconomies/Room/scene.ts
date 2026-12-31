import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { COINS, PEOPLE, placeOf, SHARES, standings } from '@/lib/emergent-economies/coin-table';
import { CoinList, heightOf, layCoin, layPile, topOf, type Pile } from './coins';
import { strikeFaces } from './mint';
import { reachOf, THICK } from './piles';
import {
  COIN_FRAGMENT, COIN_VERTEX, DEVELOP_FRAGMENT, FLAT_VERTEX, HALF_FRAGMENT, SHADOW_FRAGMENT, SHADOW_VERTEX, SOFT_FRAGMENT, TABLE_FRAGMENT, TABLE_VERTEX,
} from './shaders';
import { createShow } from './show';
import { CUE, HINT } from './words';

/** Between one person's place and the next */
const SPACE = new THREE.Vector2(1.66, 1.72);
/** Whoever has nearly everything at the end of the opening sits near the middle of the table */
const WINNER = 84;
const NEAR = 0.3, FAR = 140;

interface View { x: number; y: number; z: number; round: number; up: number; far: number; blur: number; pool: number }
const view = (x: number, y: number, z: number, round: number, up: number, far: number, blur: number, pool: number): View => ({ x, y, z, round: (round * Math.PI) / 180, up: (up * Math.PI) / 180, far, blur, pool });

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.12, radius: 0.4, threshold: 0.95 }, sharpness: { max: 1.5, min: 0.75 }, glow: 0.25,
  });
  if (!stage) return null;
  const { renderer } = stage;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const tall = window.innerHeight > window.innerWidth;

  // ---- everybody's place at the table
  const across = tall ? 12 : 20;
  const deep = PEOPLE / across;
  const seats = Array.from({ length: PEOPLE }, (_, i) => {
    const [c, r] = [i % across, Math.floor(i / across)];
    const wobble = (k: number) => (((i * k) % 89) / 89 - 0.5) * 0.12;
    return new THREE.Vector2((c - (across - 1) / 2) * SPACE.x + wobble(41), (r - (deep - 1) / 2) * SPACE.y + wobble(67));
  });
  const homes: THREE.Vector2[] = [];
  {
    const middle = Math.floor(deep / 2) * across + across / 2;
    const taken = new Map([[WINNER, middle], [0, middle + 3 * across - 1], [1, middle + 3 * across]]);
    const free = seats.map((_, i) => i).filter((i) => ![...taken.values()].includes(i));
    for (let i = 0; i < PEOPLE; i++) homes[i] = seats[taken.get(i) ?? free.splice((i * 7919) % free.length, 1)[0]];
  }
  const show = createShow(calm, (a, b) => homes[a].distanceTo(homes[b]));
  if (calm) {
    // In the still picture the tall piles stand together near the lamp
    const byWealth = homes.map((_, i) => i).sort((a, b) => show.table.piles[b] - show.table.piles[a]);
    const byPlace = seats.map((p, i) => ({ p, d: p.length() + (((i * 53) % 71) / 71) * Math.min(6, 2 * p.length()) + 9 * Math.max(0, p.y - 0.5) })).sort((a, b) => a.d - b.d);
    byWealth.forEach((who, i) => { homes[who] = byPlace[i].p; });
  }
  const piles: Pile[] = homes.map((h, i) => ({ x: h.x, z: h.y, turn: ((i * 137.5) % 360) / 57.3, kind: i < 2 ? i * 2 : i, coins: 0, bright: 0, person: i }));
  const reach = new Float64Array(PEOPLE);
  const { table } = show;

  /** Large piles take room, and the others are moved up */
  const makeRoom = (rounds: number) => {
    for (let i = 0; i < PEOPLE; i++) {
      reach[i] = reachOf(piles[i].coins);
      piles[i].x += (homes[i].x - piles[i].x) * 0.05;
      piles[i].z += (homes[i].y - piles[i].z) * 0.05;
    }
    for (let k = 0; k < rounds; k++) for (let i = 0; i < PEOPLE; i++) for (let j = i + 1; j < PEOPLE; j++) {
      const [dx, dz] = [piles[j].x - piles[i].x, piles[j].z - piles[i].z];
      const gap = reach[i] + reach[j] + 0.12;
      if (Math.abs(dx) > gap || Math.abs(dz) > gap) continue;
      const d = Math.hypot(dx, dz) || 1e-3;
      if (d >= gap) continue;
      const [wi, wj] = [reach[i] ** 3, reach[j] ** 3];
      const push = ((gap - d) / d) * 0.8;
      const mine = (push * wj) / (wi + wj);
      const other = (push * wi) / (wi + wj);
      piles[i].x -= dx * mine;
      piles[i].z -= dz * mine;
      piles[j].x += dx * other;
      piles[j].z += dz * other;
    }
  };

  // ---- the coins
  const most = COINS + PEOPLE + 1700;
  const close = new CoinList(true, small ? 44 : 60, 1100);
  const distant = new CoinList(false, 30, most);
  const every = new CoinList(false, 24, most);

  const target = (w: number, h: number, options: THREE.RenderTargetOptions) => new THREE.WebGLRenderTarget(w, h, options);
  const cells = small ? 2048 : 4096;
  const shadow = target(cells, cells, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(cells, cells, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const mirror = target(4, 4, { type: THREE.HalfFloatType });
  const sharp = target(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const soft = target(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });

  const struck = strikeFaces(small ? 512 : 768);
  const faces = new THREE.DataTexture(struck.data, struck.width, struck.height, THREE.RGBAFormat);
  faces.generateMipmaps = true;
  faces.minFilter = THREE.LinearMipmapLinearFilter;
  faces.magFilter = THREE.LinearFilter;
  faces.anisotropy = 8;
  faces.needsUpdate = true;

  const camera = new THREE.PerspectiveCamera(30, 1, NEAR, FAR);
  const lampCamera = new THREE.PerspectiveCamera(70, 1, 6, 60);
  const lamp = {
    uLamp: { value: new THREE.Vector3(-19, 13.5, -13) }, uAim: { value: new THREE.Vector3() }, uLit: { value: new THREE.Vector3(0, 0, 1e3) }, uPool: { value: new THREE.Vector3(0, 0, 9) }, uRig: { value: new THREE.Vector2(1, 0) }, uShadow: { value: shadow.depthTexture },
    uToLamp: { value: new THREE.Matrix4() }, uLampRange: { value: new THREE.Vector2(lampCamera.near, lampCamera.far) }, uLampSize: { value: 0.02 },
  };
  const uEye = { value: new THREE.Vector3() };
  const uFlip = { value: 1 };
  const uRing = { value: new THREE.Vector4() };
  const uCells = { value: new THREE.Vector2(4, 4) };
  const coinMaterial = new THREE.ShaderMaterial({
    vertexShader: COIN_VERTEX, fragmentShader: COIN_FRAGMENT, side: THREE.DoubleSide, uniforms: { ...lamp, uEye, uFlip, uFaces: { value: faces } },
  });
  const plain = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return mesh;
  };
  const top = plain(new THREE.PlaneGeometry(240, 240), new THREE.ShaderMaterial({
    vertexShader: TABLE_VERTEX, fragmentShader: TABLE_FRAGMENT, uniforms: { ...lamp, uEye, uRing, uCells, uMirror: { value: mirror.texture } },
  }));
  top.rotation.x = -Math.PI / 2;
  const world = new THREE.Scene().add(plain(close.geometry, coinMaterial), plain(distant.geometry, coinMaterial), top);
  const below = new THREE.Scene().add(plain(every.geometry, coinMaterial));
  const dark = new THREE.Scene().add(plain(every.geometry, new THREE.ShaderMaterial({ vertexShader: SHADOW_VERTEX, fragmentShader: SHADOW_FRAGMENT, side: THREE.DoubleSide })));

  const half = target(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const softly = {
    uSharp: { value: sharp.texture }, uDepth: { value: sharp.depthTexture }, uRange: { value: new THREE.Vector2(NEAR, FAR) },
    uFocus: { value: new THREE.Vector2(5, 0) }, uAspect: { value: 1 }, uHalf: { value: half.texture }, uRows: { value: 4 },
  };
  const halver = new THREE.Scene().add(screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: HALF_FRAGMENT, uniforms: softly, depthTest: false, depthWrite: false })));
  const softener = new THREE.Scene().add(screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: SOFT_FRAGMENT, uniforms: softly, depthTest: false, depthWrite: false })));
  const developed = { uSharp: { value: sharp.texture }, uSoft: { value: soft.texture }, uShow: { value: 0 }, uRows: { value: 4 } };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: DEVELOP_FRAGMENT, uniforms: developed, depthTest: false, depthWrite: false })));

  // ---- words and buttons
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(36rem,98vw) 9.5rem at 50% max(7.4rem,calc(7.5svh + 3.2rem)),rgb(4 5 12/.8),rgb(4 5 12/.68) 45%,rgb(4 5 12/.34) 72%,transparent),radial-gradient(min(27rem,98vw) 6rem at 50% calc(100% - 5.6rem),rgb(4 5 12/.8),rgb(4 5 12/.62) 50%,transparent),linear-gradient(to top,rgb(4 5 12/.78),rgb(4 5 12/.5) 5rem,transparent 11rem)';
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.2rem;display:grid;justify-items:center;gap:.55rem;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);transition:opacity 1.2s;opacity:0';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'padding:0 1rem;text-align:center;text-wrap:balance;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.45rem;align-items:center;transition:opacity 1.2s;opacity:0;visibility:hidden';
  const name = document.createElement('span');
  name.textContent = 'Shared out';
  row.append(name);
  const buttons = SHARES.map(({ share }, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = share ? `${Math.round(share * 100)}%` : 'None';
    b.setAttribute('aria-label', share ? `Share out ${Math.round(share * 100)}% of everybody’s wealth after every 300 trades` : 'Share nothing out');
    b.style.cssText = `pointer-events:auto;cursor:pointer;border-radius:99px;padding:.3rem ${small ? .62 : .8}rem;background:rgb(4 5 12/.55);border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.95rem;color:inherit;transition:border-color .4s`;
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => {
      show.choose(i);
      say(show.outcome());
      hint = now + 16;
    });
    row.append(b);
    return b;
  });
  const tag = document.createElement('div');
  tag.setAttribute('aria-hidden', 'true');
  tag.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;font:italic 1rem/1.3 Georgia,serif;color:rgb(255 255 255/.92);text-shadow:0 0 3px rgb(4 5 12),0 0 10px rgb(4 5 12),0 0 18px rgb(4 5 12);font-variant-numeric:lining-nums tabular-nums;opacity:0;transition:opacity .4s';
  panel.append(readout, row);
  container.append(shade, tag, panel);

  const words = (n: number) => (n >= 9.95 ? Math.round(n).toLocaleString('en-GB') : n >= 0.095 ? n.toFixed(1).replace('.0', '') : 'less than 0.1');
  const coins = (n: number) => `${words(n)} ${words(n) === '1' ? 'coin' : 'coins'}`;
  let told = -1;
  const tell = () => {
    if (now - told < 0.2 && !calm) return;
    told = now;
    const { richest, half } = standings(table);
    const pace = show.pace;
    const speed = calm || now < 9 ? '' : pace < 20 ? '' : `${(pace > 1000 ? Math.round(pace / 1000) * 1000 : Math.round(pace / 10) * 10).toLocaleString('en-GB')} trades a second. `;
    readout.textContent = `${speed}Richest: ${coins(richest)}. Poorer half together: ${coins(half)}.`;
    buttons.forEach((b, i) => {
      const on = i === show.level;
      b.setAttribute('aria-pressed', String(on));
      b.style.borderColor = on ? 'rgb(255 205 130/.75)' : 'rgb(255 255 255/.16)';
    });
  };

  // ---- the camera
  const spot = { x: (homes[0].x + homes[1].x) / 2, z: homes[0].y };
  const [wx, wz] = [homes[WINNER].x, homes[WINNER].y];
  const VIEWS: [number, View][] = tall ? [
    [0, view(spot.x, 0.9, spot.z, 12, 13, 11.2, 0.012, 7)],
    [CUE.back, view(spot.x, 0.85, spot.z, 5, 16, 12, 0.012, 7)],
    [12.6, view(0, 0.6, -1, -6, 25, 40, 0.007, 14)],
    [CUE.tower, view(wx, 4.6, wz, -10, 18, 50, 0.007, 11)],
    [CUE.share + 1.6, view(wx, 4.2, wz, -12, 20, 49, 0.007, 12)],
    [35, view(wx, 1.9, wz, -10, 14, 24, 0.012, 7.5)],
  ] : [
    [0, view(spot.x, 0.62, spot.z, 16, 12, 5.2, 0.013, 7)],
    [CUE.back, view(spot.x, 0.68, spot.z, 8, 15, 6.0, 0.013, 7)],
    [12.6, view(0, 0.6, 2.5, -8, 19, 27, 0.010, 15)],
    [CUE.tower, view(wx, 5.7, wz, -14, 12, 43.5, 0.009, 11)],
    [CUE.share + 1.6, view(wx, 5.4, wz, -16, 14, 43, 0.009, 12)],
    [35, view(wx, 1.55, wz, -12, 12.5, 15.5, 0.013, 7.5)],
  ];
  const HOME = VIEWS.length - 1;
  let shot = calm ? VIEWS[HOME][0] : 0;
  let hand = calm;
  let round = 0, roundGoal = 0, up = 0, upGoal = 0;
  // What the lamp and the lens are turned on: the richest pile, or the one you asked about
  const subject = new THREE.Vector2(wx, wz);
  let star = WINNER;
  let lofty = 0; // how far the camera has stepped back for a high tower
  const aim = (dt: number) => {
    let i = 0;
    while (i < HOME - 1 && shot > VIEWS[i + 1][0]) i++;
    const [[t0, a], [t1, b]] = [VIEWS[i], VIEWS[i + 1]];
    const s = smooth((shot - t0) / (t1 - t0));
    const mix = (p: number, q: number) => p + (q - p) * s;
    const ease = 1 - Math.exp(-dt * 6);
    round += (roundGoal - round) * ease;
    up += (upGoal - up) * ease;
    // After the opening the camera steps back whenever a tower outgrows the picture
    const { richest, who } = standings(table);
    if (table.piles[who] > 1.25 * table.piles[star]) star = who;
    const home = shot >= VIEWS[HOME][0];
    const high = home ? smooth((richest - 90) / 1500) : 0;
    const slow = calm ? 1 : 1 - Math.exp(-dt * 0.9);
    lofty += (high - lofty) * slow;
    const chosen = piles[home ? (asked >= 0 ? asked : star) : WINNER];
    subject.x += (chosen.x - subject.x) * slow;
    subject.y += (chosen.z - subject.y) * slow;
    const drift = calm ? 0 : 0.05 * Math.sin(now * 0.11) * smooth((shot - 9) / 8);
    const azimuth = mix(a.round, b.round) + round + drift;
    const lift = Math.min(1.2, Math.max(0.1, mix(a.up, b.up) + up - 0.05 * lofty));
    const far = Math.exp(mix(Math.log(a.far), Math.log(b.far))) * (1 + 1.75 * lofty);
    const at = new THREE.Vector3(mix(a.x, b.x), mix(a.y, b.y) + 4.0 * lofty, mix(a.z, b.z));
    const led = smooth((shot - 30) / 5);
    at.x += (subject.x - at.x) * led;
    at.z += (subject.y - at.z) * led;
    camera.position.set(at.x + far * Math.sin(azimuth) * Math.cos(lift), at.y + far * Math.sin(lift), at.z + far * Math.cos(azimuth) * Math.cos(lift));
    camera.lookAt(at);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // The picture sits a little low, clear of the words
    camera.projectionMatrix.elements[9] = tall ? 0.10 : 0.17;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    uEye.value.copy(camera.position);
    softly.uFocus.value.set(far * 0.97, mix(a.blur, b.blur));

    // The lamp's shadow picture covers only as much of the table as can be seen
    const wide = smooth((far - 6) / 16);
    lamp.uAim.value.set(at.x, 1.2 * wide, at.z);
    lamp.uPool.value.set(at.x, at.z, mix(a.pool, b.pool) * (1 + 0.6 * lofty));
    // The lights stay where they are while the table is turned under them
    lamp.uRig.value.set(Math.cos(round - 0.2), Math.sin(round - 0.2));
    lamp.uLamp.value.set(at.x, 13.5, at.z).add(new THREE.Vector3(-19 * Math.cos(round) - 13 * Math.sin(round), 0, 19 * Math.sin(round) - 13 * Math.cos(round)));
    lamp.uLit.value.set(spot.x, spot.z, shot > 14 ? 1e3 : 2.2 + 0.35 * Math.max(0, shot - CUE.back) ** 2.6);
    lampCamera.fov = 17 + 47 * wide;
    lampCamera.position.copy(lamp.uLamp.value);
    lampCamera.lookAt(lamp.uAim.value);
    lampCamera.updateMatrixWorld();
    lampCamera.updateProjectionMatrix();
    lamp.uLampSize.value = 0.45 / Math.tan((lampCamera.fov * Math.PI) / 360);
    lamp.uToLamp.value.multiplyMatrices(lampCamera.projectionMatrix, lampCamera.matrixWorldInverse);
  };

  // ---- laying it all out
  let now = calm ? 1e3 : 0;
  let hint = 0;
  let asked = -1;
  let over = -1;
  const flat = new THREE.Quaternion();
  const roll = new THREE.Quaternion();
  const [from, to, at, axis] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const UP = new THREE.Vector3(0, 1, 0);
  const lay = (coin: Float32Array) => {
    every.add(coin);
    const d = Math.hypot(coin[0] - uEye.value.x, coin[1] - uEye.value.y, coin[2] - uEye.value.z);
    (d < 22 && close.count < 1100 ? close : distant).add(coin);
  };
  const pair = [0, 1];
  const layAll = () => {
    close.count = distant.count = every.count = 0;
    for (let i = 0; i < PEOPLE; i++) {
      const p = piles[i];
      p.coins = table.piles[i];
      const glow = i === asked ? 1 : i === over ? 0.45 : 0;
      p.bright += (glow - p.bright) * (calm ? 1 : 0.15);
      // At first only two people can be seen, and the others come out of the dark
      const hidden = smooth((Math.hypot(p.x - spot.x, p.z - spot.z) - lamp.uLit.value.z + 1.2) / 0.65);
      if (hidden > 0.99) continue;
      layPile(hidden ? { ...p, bright: -hidden } : p, lay);
    }
    table.pieces.forEach((f, i) => {
      if (f.wait > 0) return;
      topOf(piles[f.from], from);
      topOf(piles[f.to], to);
      const u = Math.min(1, f.age / f.span);
      const d = Math.hypot(to.x - from.x, to.z - from.z);
      at.lerpVectors(from, to, u);
      at.y += 4 * u * (1 - u) * (0.75 + 0.13 * d);
      axis.set(to.z - from.z, 0, from.x - to.x).normalize();
      flat.setFromAxisAngle(UP, f.from * 2.1 + f.amount * 9);
      roll.setFromAxisAngle(axis, -u * Math.PI * (2 + 2 * Math.round(0.6 + d * 0.07)));
      layCoin(at, roll.multiply(flat), f.amount, f.amount < 1 - 1e-6 ? 1 : 0, ((f.from * 31 + i * 17) % 100) / 100, lay);
    });
    // The copper coin that is tossed. It belongs to nobody and is worth nothing.
    if (show.story && now < CUE.back + 2.6) toss();
    for (const list of [close, distant, every]) list.send();
  };
  const toss = () => {
    const ground = THICK / 2;
    const [x, z] = [(piles[pair[0]].x + piles[pair[1]].x) / 2, piles[pair[0]].z + 0.85];
    // Each toss: when it starts, how long it is in the air, how high it goes, and half turns
    const throws: [number, number, number, number][] = [[-1.9, 4.4, 1.45, 9], [3.7, 1.8, 1.25, 9], [CUE.back - 0.5, 3.2, 14, 22]];
    let turn = 0, height = 0, wobble = 0;
    for (const [start, span, high, halves] of throws) {
      const t = now - start;
      if (t < 0) break;
      const u = Math.min(1, t / span);
      turn = halves * Math.PI * u;
      height = 4 * u * (1 - u) * high;
      const rest = t - span;
      wobble = rest > 0 && rest < 0.8 ? 0.16 * (1 - rest / 0.8) ** 2 * Math.cos(rest * 26) : 0;
    }
    axis.set(0.94, 0, 0.34).normalize();
    roll.setFromAxisAngle(axis, turn + wobble);
    at.set(x, ground + height + Math.abs(wobble) * 0.45, z);
    layCoin(at, roll, 1, 2, 0.3, lay);
  };

  const paint = (scene: THREE.Scene, by: THREE.Camera, on: THREE.WebGLRenderTarget) => {
    renderer.setRenderTarget(on);
    renderer.clear();
    renderer.render(scene, by);
  };
  const paintAll = () => {
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setClearColor(0, 1);
    paint(dark, lampCamera, shadow);
    uFlip.value = -1;
    paint(below, camera, mirror);
    uFlip.value = 1;
    paint(world, camera, sharp);
    paint(halver, camera, half);
    paint(softener, camera, soft);
    renderer.setRenderTarget(null);
    renderer.autoClear = clear;
  };

  /** The pile under a place on the screen */
  const ray = new THREE.Raycaster();
  const under = (x: number, y: number): number => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / stage.size.w - 1, 1 - (2 * y) / stage.size.h), camera);
    const { origin: o, direction: d } = ray.ray;
    let best = -1, nearest = Infinity;
    piles.forEach((p, i) => {
      // The point of the ray that comes closest to the pile's axis, no higher than its top
      const top = heightOf(p) + THICK;
      const flat2 = d.x * d.x + d.z * d.z;
      let t = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / flat2;
      const [high, low] = [(top - o.y) / d.y, -o.y / d.y];
      if (d.y < 0) t = Math.min(Math.max(t, high), low);
      const off = Math.hypot(o.x + d.x * t - p.x, o.z + d.z * t - p.z);
      const room = reach[i] + 0.12;
      if (off < room && t < nearest) { nearest = t; best = i; }
      else if (nearest === Infinity && off < room + 0.6 && best < 0) best = i;
    });
    return best;
  };
  const ask = (i: number) => {
    asked = i;
    if (i < 0) return;
    const has = table.economy.wealth[i];
    const place = placeOf(table, i);
    const { won, lost } = table;
    say(`Person ${i + 1} started with 10 coins and had ${words(has)} when you asked, which is place ${place} of ${PEOPLE} from the top. They have won ${won[i].toLocaleString('en-GB')} of ${(won[i] + lost[i]).toLocaleString('en-GB')} tosses.`);
    hint = now + 14;
  };
  show.onDeal = () => { say('One person had nearly everything. All the coins are dealt out again, ten each, and the trading goes on.'); hint = now + 12; };

  stage.run((dt, clock) => {
    now = clock;
    const step = calm ? 0 : dt;
    show.step(step);
    if (!show.story && shot < VIEWS[HOME][0]) shot = Math.min(VIEWS[HOME][0], shot + dt * 4);
    else if (show.story) shot = Math.min(VIEWS[HOME][0], clock);
    if (!hand && (clock > CUE.hand - 1 || !show.story)) hand = true;
    panel.style.opacity = calm || clock > 10 ? '1' : '0';
    row.style.visibility = hand ? 'visible' : 'hidden';
    row.style.opacity = hand ? '1' : '0';
    if (hint && clock > hint) { hint = 0; say(HINT); if (!calm) asked = -1; }

    makeRoom(calm ? 1 : 3);
    aim(step);
    layAll();
    if (asked >= 0) {
      const p = piles[asked];
      uRing.value.set(p.x, p.z, reach[asked] + 0.13, Math.min(1, uRing.value.w + (calm ? 1 : dt * 4)));
      to.set(p.x, heightOf(p) + 0.4, p.z).project(camera);
      tag.textContent = coins(table.economy.wealth[asked]);
      const [x, y] = [(to.x * 0.5 + 0.5) * stage.size.w, (0.5 - to.y * 0.5) * stage.size.h];
      tag.style.transform = `translate(${x}px,${Math.max(y, 170)}px) translate(-50%,-100%)`;
      // Not over the words and buttons at the bottom
      tag.style.opacity = y < stage.size.h - 170 ? '1' : '0';
    } else {
      uRing.value.w = Math.max(0, uRing.value.w - dt * 3);
      tag.style.opacity = '0';
    }
    tell();
    developed.uShow.value = calm ? 1 : smooth(clock / 1.6);
    paintAll();
  }, () => {
    const canvas = renderer.domElement;
    const [w, h] = [canvas.width, canvas.height];
    sharp.setSize(w, h);
    mirror.setSize(Math.ceil(w * 0.6), Math.ceil(h * 0.6));
    for (const t of [half, soft]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    uCells.value.set(w, h);
    developed.uRows.value = softly.uRows.value = h;
    camera.aspect = softly.uAspect.value = w / h;
  });

  for (let i = 0; i < PEOPLE; i++) piles[i].coins = table.piles[i];
  if (calm) for (let i = 0; i < 40; i++) makeRoom(3);

  return {
    drag(dx, dy) {
      roundGoal -= dx * 0.005;
      upGoal = Math.min(0.55, Math.max(-0.05, upGoal + dy * 0.003));
      if (calm) { round = roundGoal; up = upGoal; }
    },
    tap(x, y) {
      ask(under(x, y));
    },
    hover(at) {
      over = at ? under(at.x, at.y) : -1;
      container.style.cursor = over >= 0 ? 'pointer' : '';
    },
    dispose() {
      container.style.cursor = '';
      for (const el of [shade, tag, panel]) el.remove();
      for (const t of [shadow, mirror, sharp, half, soft]) { t.depthTexture?.dispose(); t.dispose(); }
      for (const scene of [world, below, dark, halver, softener]) scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      faces.dispose();
      stage.dispose();
    },
  };
}
