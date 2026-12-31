import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { mulberry32 } from '@/lib/supply-and-demand/markets';
import { BANKS, CUSHIONS, FIRST, LINKS, liquidHeight, RISK, SEED } from '@/lib/bubbles-and-panics/glass-banks';
import { randomNetwork } from '@/lib/bubbles-and-panics/contagion';
import {
  BACK_FRAGMENT, BACK_VERTEX, DUST_FRAGMENT, DUST_VERTEX, GLOBE_FRAGMENT, GLOBE_MARK, GLOBE_VERTEX, LAMP_FRAGMENT, LAMP_VERTEX,
  SHARD_FRAGMENT, SHARD_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX,
} from './shaders';
import { brokenGlobe, hang, RADIUS, sites, TALL, WIDE } from './sculpture';
import { CRACK, createShow, grown, share, type Wreck } from './show';
import { CUE, HINT } from './words';

const FOV = 36;
const PIECES = 12;
/** How far the camera has gone back when the first bank breaks */
const HALFWAY = 0.6;
const WRECKS = 2 * BANKS;
/** What the coloured glasses take out of red, green and blue light: cobalt, ruby, emerald, amethyst, teal */
const JEWELS = [[9, 5, 0.3], [0.5, 9, 7], [8, 0.9, 4.5], [2.6, 8, 0.7], [9, 1.6, 1.2]];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.35, threshold: 0.9 }, sharpness: { max: 1.5, min: 0.7 }, samples: 4, glow: 0.12,
  });
  if (!stage) return null;
  const { scene, camera, renderer } = stage;
  camera.fov = FOV;
  camera.near = 0.2;
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const rng = mulberry32(3);
  const show = createShow();

  // ---- where everything hangs
  const net = randomNetwork(BANKS, 3, SEED);
  let wide = container.clientWidth >= container.clientHeight;
  let places = hang(net, sites(BANKS, wide ? WIDE : TALL), FIRST);
  const now3 = places.map((p) => p.clone());
  const swing = places.map(() => ({ x: 0, z: 0, vx: 0, vz: 0, phase: rng() * 6.28, turn: rng() * 6.28 }));
  const tints = places.map((_, i) => {
    const jewel = i !== FIRST && rng() < 0.24;
    return jewel ? JEWELS[Math.floor(rng() * JEWELS.length)] : [0.5, 0.2, 0.15];
  });

  // ---- what the shaders share
  const lampBox = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const shared = {
    uEye: { value: new THREE.Vector3() }, uPixel: { value: 0.001 }, uClock: { value: 0 }, uShow: { value: 0 }, uHall: { value: 1 },
    uView: { value: new THREE.Vector2(1, 1) }, uLamps: { value: lampBox.texture }, uDot: { value: 2 }, uDepth: { value: 0 }, uThin: { value: 1 },
  };
  const back = { uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uAhead: { value: new THREE.Vector3() } };
  const over = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true, depthWrite: false } as const;

  const live = (size: number, count: number) => new THREE.InstancedBufferAttribute(new Float32Array(size * count), size).setUsage(THREE.DynamicDrawUsage);
  const instanced = (geometry: THREE.BufferGeometry, attributes: Record<string, THREE.InstancedBufferAttribute>) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(geometry.index);
    for (const [name, a] of Object.entries({ ...geometry.attributes, ...attributes })) g.setAttribute(name, a);
    return g;
  };
  /** Draw a geometry in the room (1) or in the floor (−1), at its turn */
  const draw = (g: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, mirror: 1 | -1, order: number, more: Partial<THREE.ShaderMaterialParameters> = {}, dots = false) => {
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { ...shared, uMirror: { value: mirror } }, side: THREE.DoubleSide, depthTest: false, ...over, ...more,
    });
    const mesh = dots ? new THREE.Points(g, material) : new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
  };

  const hallMesh = screenFiller(new THREE.ShaderMaterial({ vertexShader: BACK_VERTEX, fragmentShader: BACK_FRAGMENT, uniforms: { ...shared, ...back, uMirror: { value: 1 } }, depthTest: false, depthWrite: false }));
  hallMesh.renderOrder = -1;
  scene.add(hallMesh);

  const globe = { iPlace: live(4, BANKS), iState: live(4, BANKS), iTint: live(4, BANKS) };
  const quad = new THREE.PlaneGeometry(2, 2);
  const globes = instanced(quad, globe);

  const threadCount = show.threads.length + BANKS;
  const thread = { iFrom: live(4, threadCount), iTo: live(4, threadCount), iCut: live(4, threadCount) };
  const ribbon = new THREE.BufferGeometry();
  const along: number[] = [];
  const piece: number[] = [];
  const strip: number[] = [];
  for (let p = 0; p < PIECES; p++) for (let k = 0; k < 2; k++) {
    const base = piece.length;
    for (const u of [(p + k / 2) / PIECES, (p + (k + 1) / 2) / PIECES]) { along.push(-1, u, 1, u); piece.push(p, p); }
    strip.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  }
  ribbon.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(piece.length * 3), 3));
  ribbon.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 2));
  ribbon.setAttribute('aPiece', new THREE.Float32BufferAttribute(piece, 1));
  ribbon.setIndex(strip);
  const threads = instanced(ribbon, thread);

  const wreck = { iPlace: live(4, WRECKS), iTurn: live(4, WRECKS), iTint: live(4, WRECKS), iWhen: live(2, WRECKS) };
  const shards = instanced(brokenGlobe(54), wreck);
  const specks = new THREE.BufferGeometry();
  const dust = Array.from({ length: 80 }, () => [rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1]);
  specks.setAttribute('position', new THREE.Float32BufferAttribute(dust.flat(), 3));
  specks.setAttribute('aLuck', new THREE.Float32BufferAttribute(dust.flatMap(() => [rng(), rng(), rng()]), 3));
  const dusts = instanced(specks, wreck);

  draw(threads, THREAD_VERTEX, THREAD_FRAGMENT, -1, 1);
  draw(globes, GLOBE_VERTEX, GLOBE_FRAGMENT, -1, 2);
  draw(shards, SHARD_VERTEX, SHARD_FRAGMENT, -1, 3);
  draw(dusts, DUST_VERTEX, DUST_FRAGMENT, -1, 4, {}, true);
  draw(globes, GLOBE_VERTEX, GLOBE_MARK, 1, 5, { depthTest: true, depthWrite: true, colorWrite: false });
  // What is behind the globes, the globes, and then what is in front of them
  const behind = { depthTest: true, depthFunc: THREE.GreaterDepth };
  const before = { depthTest: true, depthFunc: THREE.LessEqualDepth };
  draw(threads, THREAD_VERTEX, THREAD_FRAGMENT, 1, 6, behind);
  draw(shards, SHARD_VERTEX, SHARD_FRAGMENT, 1, 7, behind);
  draw(globes, GLOBE_VERTEX, GLOBE_FRAGMENT, 1, 8);
  draw(threads, THREAD_VERTEX, THREAD_FRAGMENT, 1, 9, before);
  draw(shards, SHARD_VERTEX, SHARD_FRAGMENT, 1, 10, before);
  draw(dusts, DUST_VERTEX, DUST_FRAGMENT, 1, 11, {}, true);

  // The lamps as every globe reflects them
  const lampScene = new THREE.Scene();
  const middle = new THREE.Vector3();
  const dots = instanced(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)), globe);
  for (const flip of [1, -1]) {
    const m = new THREE.Points(dots, new THREE.ShaderMaterial({
      vertexShader: LAMP_VERTEX, fragmentShader: LAMP_FRAGMENT, uniforms: { uMiddle: { value: middle }, uFlip: { value: flip } }, depthTest: false, ...over,
    }));
    m.frustumCulled = false;
    lampScene.add(m);
  }
  const lampCamera = new THREE.CubeCamera(0.1, 50, lampBox);

  // ---- words and buttons
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(36rem,98vw) 9.5rem at 50% max(7.4rem,calc(7.5svh + 3.2rem)),rgb(4 5 12/.84),rgb(4 5 12/.74) 45%,rgb(4 5 12/.38) 72%,transparent),radial-gradient(min(30rem,96vw) 7rem at 50% calc(100% - 4.6rem),rgb(4 5 12/.72),rgb(4 5 12/.55) 50%,transparent)';
  container.appendChild(shade);
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.2rem;display:grid;justify-items:center;gap:.55rem;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);transition:opacity 1.2s;opacity:0';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'padding:0 1rem;text-align:center;text-wrap:balance;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.5rem;align-items:center';
  const name = document.createElement('span');
  name.textContent = 'Cushion';
  row.append(name);
  const buttons = CUSHIONS.map((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${Math.round(c * 100)}%`;
    b.setAttribute('aria-label', `Cushion of ${Math.round(c * 100)}% of what each bank owns`);
    b.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.3rem .85rem;background:rgb(4 5 12/.55);border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.95rem;color:inherit;transition:border-color .4s';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => {
      takeOver();
      show.setCushion(i);
      say(`Each bank’s own capital is now ${Math.round(c * 100)}% of what it owns. ${risk()}`);
      rest();
    });
    row.append(b);
    return b;
  });
  panel.append(readout, row);
  container.appendChild(panel);

  const about = (z: number) => (z === 1 ? 'about one loan each' : `about ${z} loans each`);
  /** What the simulations say about a system like the one that hangs here */
  const risk = () => {
    const [spread, lost] = RISK[show.cushion][LINKS.indexOf(show.links)];
    if (!spread) return 'In 1,000 random systems like this, one failure never spread far.';
    const often = spread < 10 ? `${spread} times in 1,000` : `about ${Math.round(spread / 10)} times in 100`;
    return `In random systems like this, one failure spreads widely ${often}, and then takes ${lost > 98 ? 'nearly all' : `about ${lost}%`} of the banks.`;
  };

  // ---- the running of it
  let cues: [number, () => void][] = [];
  let pull = 0;          // the camera: 0 at the first globe, 1 far enough to see them all
  let speed = 0;
  let mending = 1e9;     // when the fallen are blown again
  let failing = 1e9;     // when a bank fails by itself
  let result: { bank: number; rounds: number[][]; own: boolean; many: boolean } | null = null;
  let hint = 1e9;        // when to say again what you can do
  let lift = 0;
  let across = 0;
  const near = (a: number) => places[a].distanceTo(places[FIRST]);

  const rest = () => { failing = show.now + 14; hint = show.now + 10; mending = 1e9; result = null; };
  /** End the opening: everything hangs, and it is the visitor’s */
  const takeOver = () => {
    if (cues.length) {
      cues = [];
      show.banks.forEach((b, i) => { if (b.blown > 1e8 || !b.standing && !show.fallen) show.blow(i, show.now + rng() * 0.8); });
    }
    panel.style.opacity = '1';
  };
  const strike = (bank: number, own: boolean) => {
    const many = show.busy || show.fallen > 0;
    result = { bank, rounds: show.shock(bank), own, many };
    mending = failing = hint = 1e9;
    for (const s of swing) { s.vx += (rng() - 0.5) * 0.05; s.vz += (rng() - 0.5) * 0.05; }
  };
  const tell = ({ bank, rounds, own, many }: NonNullable<typeof result>) => {
    const others = rounds.flat().length - 1;
    const lenders = show.net.lends.filter((l) => l.includes(bank)).length;
    const who = own ? 'One bank failed by itself. ' : '';
    if (many) return `Together, those failures took ${show.fallen} of the ${BANKS} banks.`;
    if (others) return `${who}Its failure brought down ${others} other bank${others > 1 ? 's' : ''}, in ${rounds.length - 1} round${rounds.length > 2 ? 's' : ''}.`;
    if (!lenders) return `${who}No bank had lent to it, so no other bank lost anything.`;
    return `${who}${lenders === 1 ? 'One bank had lent to it. That bank' : `${lenders} banks had lent to it. They`} lost some oil, and nobody else broke.`;
  };

  const sway = (dt: number) => {
    const t = show.now;
    places.forEach((p, i) => {
      const s = swing[i];
      const wind = calm ? 0 : 1;
      s.vx += dt * (-7 * s.x - 0.7 * s.vx + wind * 0.05 * Math.sin(t * 1.7 + s.phase));
      s.vz += dt * (-7 * s.z - 0.7 * s.vz + wind * 0.05 * Math.sin(t * 1.4 + s.turn));
      s.x += dt * s.vx;
      s.z += dt * s.vz;
      now3[i].set(p.x + s.x, p.y, p.z + s.z);
    });
  };
  const known = new Map<Wreck, { place: THREE.Vector3; turn: THREE.Quaternion; broke: boolean }>();
  const Z = new THREE.Vector3(0, 0, 1);

  const advance = (dt: number) => {
    show.advance(dt);
    while (cues.length && show.now >= cues[0][0]) cues.shift()![1]();
    sway(dt);
    for (const w of show.wrecks) {
      let k = known.get(w);
      if (!k) {
        const struck = new THREE.Vector3(rng() - 0.5, rng() * 0.8 - 0.3, 0.55).normalize();
        known.set(w, k = { place: new THREE.Vector3(), turn: new THREE.Quaternion().setFromUnitVectors(Z, struck), broke: false });
        k.turn.multiply(new THREE.Quaternion().setFromAxisAngle(Z, rng() * 6.28));
      }
      if (!k.broke) k.place.copy(now3[w.bank]);
      if (!k.broke && w.at <= show.now) {
        k.broke = true;
        // Whoever was tied to it feels it go
        for (const t of show.threads) if (t.cut === show.now && (t.lender === w.bank || t.borrower === w.bank)) {
          const other = t.lender === w.bank ? t.borrower : t.lender;
          const away = now3[other].clone().sub(k.place).normalize().multiplyScalar(0.10);
          swing[other].vx += away.x;
          swing[other].vz += away.z;
        }
      }
    }
    for (const w of known.keys()) if (!show.wrecks.includes(w)) known.delete(w);
    if (result && !show.busy) {
      if (!cues.length) { say(tell(result)); mending = show.now + 6; }
      result = null;
    }
    if (show.now > mending) { show.mend(); mending = 1e9; failing = show.now + 13; hint = show.now + 6; }
    if (show.now > hint) { hint = 1e9; if (!calm) say(HINT); }
    if (!calm && show.now > failing) {
      const standing = show.banks.flatMap((b, i) => (b.standing ? [i] : []));
      strike(standing[Math.floor(rng() * standing.length)], true);
    }
  };

  const ends = new THREE.Vector3();
  const fill = () => {
    const eye = shared.uEye.value;
    const now = show.now;
    // Far ones first
    const order = show.banks.map((_, i) => i).filter((i) => show.banks[i].standing && show.banks[i].blown <= now)
      .sort((a, b) => now3[b].distanceToSquared(eye) - now3[a].distanceToSquared(eye));
    order.forEach((i, k) => {
      const b = show.banks[i];
      const g = grown(b, now);
      const size = RADIUS * (0.10 + 0.90 * smooth(g * 1.15));
      const s = Math.min(1, share(b.oil));
      globe.iPlace.setXYZW(k, now3[i].x, now3[i].y - (RADIUS - size), now3[i].z, size);
      const flicker = calm ? 1 : 1 + 0.07 * Math.sin(now * 7 + swing[i].phase * 3) * Math.sin(now * 4.3 + swing[i].turn);
      const lamp = s > 0 ? (0.45 + 0.55 * Math.min(1, s / 0.24)) * smooth(s / 0.03) * flicker : 0;
      globe.iState.setXYZW(k, s > 0.0005 ? liquidHeight(s) * 0.958 : -2, lamp, 1 - smooth((g - 0.15) / 0.85), smooth(g * 6));
      globe.iTint.setXYZW(k, tints[i][0], tints[i][1], tints[i][2], i);
    });
    globes.instanceCount = dots.instanceCount = order.length;

    let n = 0;
    const loans = show.net.lends;
    for (const t of show.threads) {
      if (t.spun <= 0 || now - t.cut > 3.4) continue;
      const [a, b] = [now3[t.lender], now3[t.borrower]];
      ends.copy(b).sub(a).normalize().multiplyScalar(RADIUS * 0.985);
      thread.iFrom.setXYZW(n, a.x + ends.x, a.y + ends.y, a.z + ends.z, smooth(t.spun));
      // A thread’s cross-section is the size of the loan
      thread.iTo.setXYZW(n, b.x - ends.x, b.y - ends.y, b.z - ends.z, 0.021 * Math.sqrt(1 / Math.max(1, loans[t.lender].length)));
      thread.iCut.setXYZW(n, t.cut, t.loss ? 1 : 0, t.cut + (t.loss ? 0.45 : 0.1), 0.01 + ((t.lender * 7 + t.borrower) % 97) / 97);
      n++;
    }
    for (const i of show.banks.keys()) {
      if (show.banks[i].blown > 1e8) continue;
      const p = now3[i];
      thread.iFrom.setXYZW(n, p.x, p.y + RADIUS, p.z, smooth((now - show.banks[i].blown + 1) * 1.5));
      thread.iTo.setXYZW(n, places[i].x, 11, places[i].z, 0.006);
      thread.iCut.setXYZW(n, 1e9, 0, 1e9, -1);
      n++;
    }
    threads.instanceCount = n;

    let m = 0;
    for (const w of show.wrecks) {
      const k = known.get(w);
      if (!k || m >= WRECKS || now < w.at - CRACK) continue;
      wreck.iPlace.setXYZW(m, k.place.x, k.place.y, k.place.z, RADIUS);
      wreck.iTurn.setXYZW(m, k.turn.x, k.turn.y, k.turn.z, k.turn.w);
      wreck.iTint.setXYZW(m, tints[w.bank][0], tints[w.bank][1], tints[w.bank][2], 0);
      wreck.iWhen.setXY(m, w.at, w.fade);
      m++;
    }
    shards.instanceCount = dusts.instanceCount = m;
    for (const a of [...Object.values(globe), ...Object.values(thread), ...Object.values(wreck)]) a.needsUpdate = true;
  };

  const aim = new THREE.Vector3();
  const look = (clock: number) => {
    const shape = wide ? WIDE : TALL;
    const aspect = stage.size.w / stage.size.h;
    const k = smooth(pull);
    // Far enough for the whole cloud to fit, across or up
    const fit = wide ? Math.max((shape.half[0] + 0.55) / (tan * aspect), 2.95 / tan) : Math.max((shape.half[0] + 0.12) / (tan * aspect), 5.2 / tan);
    const turn = (calm ? 0.05 : 0.16 * Math.sin(clock * 0.07)) * k + (1 - k) * 0.12 * Math.sin(clock * 0.2);
    const first = places[FIRST];
    const close = aspect < 1 ? 2.2 : 1.42;
    aim.set(first.x * (1 - k), THREE.MathUtils.lerp(first.y + (aspect < 1 ? 0.05 : 0.09), shape.middle + (wide ? -0.2 : 0.35), k), first.z * (1 - k) ** 2);
    const far = Math.exp(THREE.MathUtils.lerp(Math.log(close), Math.log(fit), k));
    const low = (wide ? 0.03 : -0.02) * k + 0.03 * (1 - k) + lift;
    camera.position.set(aim.x + far * Math.sin(turn) * Math.cos(low), Math.max(0.6, aim.y + far * Math.sin(low)), aim.z + far * Math.cos(turn) * Math.cos(low));
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);
    const [r, u, f] = [back.uRight.value, back.uUp.value, back.uAhead.value];
    camera.matrixWorld.extractBasis(r, u, f);
    r.multiplyScalar(tan * aspect);
    u.multiplyScalar(tan);
    f.negate();
  };

  const words = () => {
    const z = show.links;
    const [spread] = RISK[show.cushion][LINKS.indexOf(z)];
    const text = show.fallen ? `${show.fallen} of ${BANKS} banks have fallen` : `${z === 1 ? 'About one loan' : `About ${z} loans`} per bank. One failure spreads widely in ${spread < 10 ? (spread / 10).toFixed(1) : Math.round(spread / 10)}% of such systems`;
    if (readout.textContent !== text) readout.textContent = text;
    buttons.forEach((b, i) => {
      const on = CUSHIONS[i] === show.cushion;
      b.style.borderColor = on ? 'rgb(255 214 160/.75)' : 'rgb(255 255 255/.16)';
      b.setAttribute('aria-pressed', String(on));
    });
  };

  const everyone = () => show.banks.forEach((b, i) => { if (i !== FIRST) show.blow(i, calm ? -5 : show.now + near(i) * 0.75 + rng() * 0.5); });
  if (calm) {
    everyone();
    show.setLinks(2);
    pull = 1;
    panel.style.opacity = '1';
    for (let i = 0; i < 100; i++) advance(0.05);
    // Stopped in the middle of a fall
    strike(FIRST, false);
    for (let i = 0; i < 77; i++) advance(0.05);
  } else {
    cues = [
      [CUE.others, everyone],
      [CUE.first - CRACK, () => strike(FIRST, false)],
      [CUE.mend, () => show.mend()],
      [CUE.links, () => { show.setLinks(2); }],
      [CUE.second - CRACK, () => strike(FIRST, false)],
      [CUE.hand, () => { show.mend(); failing = show.now + 16; panel.style.opacity = '1'; }],
    ];
  }

  stage.run((dt, clock) => {
    if (!calm) {
      advance(dt);
      // Halfway back to see the first bank break, then all the way
      const goal = !cues.length || show.now > CUE.away ? 1 : show.now > CUE.back ? HALFWAY : 0;
      speed += (Math.min(1, (goal - pull) * 1.2) * (cues.length ? 0.16 : 0.4) - speed) * Math.min(1, dt * 2);
      pull += speed * dt;
    }
    shared.uClock.value = show.now;
    shared.uShow.value = calm ? 1 : smooth(clock / 2);
    const thin = Math.min(1, (3 / show.links) ** 0.85);
    shared.uThin.value += (thin - shared.uThin.value) * (calm ? 1 : Math.min(1, dt * 2));
    shared.uDepth.value = smooth(pull);
    shared.uHall.value = shared.uShow.value;
    look(clock);
    fill();
    words();
    lampCamera.position.copy(middle.set(0, (wide ? WIDE : TALL).middle, 0));
    if (pull < 0.4) lampCamera.position.copy(middle.copy(places[FIRST]));
    lampCamera.update(renderer, lampScene);
  }, () => {
    const now = stage.size.w >= stage.size.h;
    if (now !== wide) {
      wide = now;
      places = hang(net, sites(BANKS, wide ? WIDE : TALL), FIRST);
      sway(0);
    }
    shared.uPixel.value = (2 * tan) / stage.rows;
    shared.uView.value.set(stage.rows * (stage.size.w / stage.size.h), stage.rows);
    shared.uDot.value = Math.max(1.6, stage.rows / 520);
  });

  /** Reduced motion: go straight to how it ends */
  const skip = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) advance(0.05); };
  const spot = new THREE.Vector3();
  return {
    drag(dx, dy) {
      takeOver();
      if (dy) lift = Math.max(-0.06, Math.min(0.5, lift + dy * 0.0022));
      across += dx;
      const wanted = Math.trunc(across / 28);
      if (!wanted) return;
      across -= wanted * 28;
      const at = LINKS.indexOf(show.links);
      const step = Math.max(0, Math.min(LINKS.length - 1, at + wanted));
      if (step === at) return;
      show.setLinks(step);
      if (calm) skip(4);
      rest();
      say(`The same banks, with ${about(show.links)}. ${risk()}`);
    },
    tap(x, y) {
      const opening = cues.length > 0;
      takeOver();
      if (opening && show.now < CUE.links) show.setLinks(2);
      if (calm && show.fallen) { show.mend(true); skip(5); }
      let best = -1;
      let gap = Infinity;
      show.banks.forEach((b, i) => {
        if (!b.standing) return;
        spot.copy(now3[i]).project(camera);
        const d = Math.hypot((spot.x * 0.5 + 0.5) * stage.size.w - x, (0.5 - spot.y * 0.5) * stage.size.h - y);
        // Of two globes in line, the one in front
        const reach = d + 0.4 * now3[i].distanceTo(camera.position);
        if (reach < gap) { gap = reach; best = i; }
      });
      if (best < 0) { show.mend(); rest(); return; }
      const lenders = show.net.lends.filter((l) => l.includes(best)).length;
      strike(best, false);
      say(lenders ? `This bank fails. ${lenders === 1 ? 'One bank has' : `${lenders} banks have`} lent to it.` : 'This bank fails. No bank has lent to it.');
      if (calm) {
        while (show.busy) advance(0.05);
        skip(0.7);
      }
    },
    dispose() {
      shade.remove();
      panel.remove();
      lampBox.dispose();
      lampScene.traverse((o) => { if (o instanceof THREE.Points) (o.material as THREE.Material).dispose(); });
      dots.dispose();
      quad.dispose();
      ribbon.dispose();
      stage.dispose();
    },
  };
}
