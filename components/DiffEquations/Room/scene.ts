import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { agreement } from '@/lib/chaos/together';
import { createStepper, CRITICAL, flash, middle, PACE, rhythms, type Bank } from '@/lib/diff-equations/fireflies';
import { makeRng } from '@/lib/mechanics/numerics';
import { createGrove, HERO, LIGHT_ROW } from './bank';
import { beetleShape, LANTERN, leafHigh, leafShape } from './beetle';
import { createPanel } from './panel';
import * as glsl from './shaders';
import { heeded, INVITE, SCATTERED, startled, TIMES } from './words';

const TURN = 2 * Math.PI;
const DEGREE = Math.PI / 180;
/** Where the slider stands when the visitor takes over */
const USUAL = 0.8;
/** The pull between the two insects of the opening */
const PAIR = 0.8;
/** Seconds that the leaf takes to go dark */
const DARK = 1.1;
/** Fright runs through the leaves at this many metres a second, and rarely further than this */
const FRIGHT = { speed: 2.4, reach: 2.3 };

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const tall = container.clientHeight > 1.1 * container.clientWidth;
  const stage = createStage(container, { calm, bloom: { strength: 0.23, radius: 0.55, threshold: 0.6 }, sharpness: { max: small ? 2 : 1.5, min: 0.7 }, samples: 4, glow: 0.12 });
  if (!stage) return null;
  const { camera, scene, size, renderer } = stage;
  /** The two insects on the leaf: x, z and the way they face */
  const stand: [number, number, number][] = [[0, 0, 2.62], [tall ? -11.6 : -16.5, -2.2, 3.42]];
  const grove = createGrove(small, tall);
  const n = grove.flies.length / 3;
  const [firstClump, firstTree] = [n, n + grove.clumps.length];
  const count = firstTree + grove.trees.length;

  // ---- the insects
  const rng = makeRng(1975);
  const bank: Bank = { phase: Float64Array.from({ length: n }, () => TURN * rng.uniform()), own: new Float64Array(n) };
  {
    // The quicker ones are mostly down the river to the right. Everybody still sees everybody, so this changes neither the
    // threshold nor the agreement, only which insect flashes a little before the others, and light runs along the bank.
    const score = Array.from({ length: n }, (_, i) => {
      const [x, y, z] = [grove.flies[i * 3], grove.flies[i * 3 + 1], grove.flies[i * 3 + 2]];
      return [0.062 * x + 0.42 * Math.sin(x * 0.7 + 1.3 * Math.sin(y * 0.6)) + 0.05 * y + 0.1 * z + 0.42 * rng.gaussian(), i];
    }).sort((a, b) => a[0] - b[0]);
    const own = rhythms(n);
    const place = new Int32Array(n);
    score.forEach(([, i], rank) => { bank.own[i] = own[rank]; place[rank] = i; });
    // The two of the opening have moderately different rhythms
    for (const [which, share] of [[0, 0.36], [1, 0.66]]) {
      const other = place[Math.floor(share * n)];
      if (other > 1) [bank.own[which], bank.own[other]] = [bank.own[other], bank.own[which]];
    }
  }
  const step = createStepper(n);
  const stepPair = createStepper(2);
  const pair: Bank = { phase: Float64Array.of(-1.5, 1.4), own: bank.own.slice(0, 2) };
  /** When each is startled, as fright comes past */
  const due = new Float64Array(n).fill(Infinity);
  const bright = new Float32Array(n);

  // ---- what the shaders know
  const texels = new Float32Array(LIGHT_ROW * Math.ceil(count / LIGHT_ROW) * 4);
  for (let i = 0; i < n; i++) texels.set(grove.flies.subarray(i * 3, i * 3 + 3), i * 4);
  grove.clumps.forEach((c, i) => texels.set([c.at.x, c.at.y, c.at.z], (firstClump + i) * 4));
  grove.trees.forEach((t, i) => texels.set([t.x, t.y, t.z], (firstTree + i) * 4));
  const lights = new THREE.DataTexture(texels, LIGHT_ROW, texels.length / 4 / LIGHT_ROW, THREE.RGBAFormat, THREE.FloatType);
  const mirrored = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const rings = Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, -99, 0));
  const uniforms = {
    uTime: { value: 0 }, uAfter: { value: 0 }, uCrown: { value: 1 }, uLights: { value: lights }, uFirst: { value: firstClump }, uTrees: { value: firstTree },
    uSize: { value: 1 }, uRows: { value: 900 }, uLens: { value: 2.7 }, uFocus: { value: 0 }, uSharp: { value: 1 }, uShow: { value: 1 }, uNear: { value: 0 }, uMoon: { value: (tall ? new THREE.Vector3(0.150, 0.214, -1) : new THREE.Vector3(-0.395, 0.186, -1)).normalize() }, uFlash: { value: 0 },
    uUnproject: { value: new THREE.Matrix4() }, uMirrored: { value: mirrored.texture }, uPixels: { value: new THREE.Vector2(1, 1) }, uRings: { value: rings },
  };
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: THREE.DoubleSide, ...more }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const foliage = add(grove.leaves, glsl.LEAF_VERTEX, glsl.LEAF_FRAGMENT);
  const wood = add(grove.wood, glsl.WOOD_VERTEX, glsl.WOOD_FRAGMENT);
  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: glsl.SKY_VERTEX, fragmentShader: glsl.SKY_FRAGMENT, uniforms, depthWrite: false, depthFunc: THREE.LessEqualDepth }));
  sky.renderOrder = 2;
  scene.add(sky);
  const flat = (x: [number, number], a: [number, number], b: [number, number]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x[0], ...a, x[1], ...a, x[1], ...b, x[0], ...b], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  const river = add(flat([-260, 260], [0, 60], [0, -260]), glsl.RIVER_VERTEX, glsl.RIVER_FRAGMENT);
  const additive = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const mists = [-6, 0.5, 4.5].map((z) => { const m = add(flat([-90, 90], [0, z], [3.4, z]), glsl.MIST_VERTEX, glsl.MIST_FRAGMENT, additive); m.renderOrder = 4; return m; });

  const sparks = new THREE.BufferGeometry();
  sparks.setAttribute('position', new THREE.BufferAttribute(grove.flies, 3));
  sparks.setAttribute('aFly', new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => (i % 2 ? rng.uniform() : i / 2)), 2));
  const flies = new THREE.Points(sparks, new THREE.ShaderMaterial({ vertexShader: glsl.FLY_VERTEX, fragmentShader: glsl.FLY_FRAGMENT, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  flies.frustumCulled = false;
  flies.renderOrder = 5;
  scene.add(flies);

  // ---- the leaf of the opening, in millimetres
  const hero = new THREE.Group();
  hero.position.copy(HERO);
  hero.scale.setScalar(0.001);
  scene.add(hero);
  const lamps = [new THREE.Vector4(), new THREE.Vector4()];
  const close = { ...uniforms, uLamp: { value: lamps }, uEye: { value: new THREE.Vector3() }, uSeen: { value: 1 } };
  const lay = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, more: Record<string, THREE.IUniform>, how: THREE.ShaderMaterialParameters = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...close, ...more }, side: THREE.DoubleSide, ...how }));
    mesh.frustumCulled = false;
    hero.add(mesh);
    return mesh;
  };
  const bodies = stand.map(([x, z, a]) => new THREE.Vector4(x, z, Math.cos(a), -Math.sin(a)));
  lay(leafShape(), glsl.CLOSE_VERTEX, glsl.HERO_LEAF_FRAGMENT, { uSet: { value: new THREE.Matrix4() }, uLive: { value: 0 }, uBodies: { value: bodies } });
  const shape = beetleShape(small ? 1400 : 2800);
  const beetles = stand.map(([x, z, a], k) => {
    const set = new THREE.Matrix4().makeRotationY(a).setPosition(x, leafHigh(x, z) + 0.02, z);
    const lantern = new THREE.Vector3(...LANTERN).applyMatrix4(set);
    lamps[k].set(lantern.x, lantern.y, lantern.z, 0);
    texels.set(lantern.multiplyScalar(0.001).add(HERO).toArray(), k * 4);
    const own = { value: 0 };
    return { own, body: lay(shape, glsl.CLOSE_VERTEX, glsl.BEETLE_FRAGMENT, { uSet: { value: set }, uOwn: own, uLive: { value: k + 1 }, uBodyWay: { value: new THREE.Vector2(Math.cos(a), -Math.sin(a)) } }) };
  });
  const owns = beetles.map((b) => b.own);
  const second = beetles[1].body;
  {
    const drops: number[] = [];
    for (let tries = 0; drops.length < 4 * 34 && tries < 900; tries++) {
      const x = -34 + 58 * rng.uniform(), z = -17 + 27 * rng.uniform(), r = 0.28 + 1.15 * rng.uniform() ** 3.2;
      if (stand.some(([a, b]) => Math.hypot((x - a) * 0.8, z - b) < 3.6 + r)) continue;
      let free = true;
      for (let i = 0; i < drops.length; i += 4) free &&= Math.hypot(x - drops[i], z - drops[i + 2]) > r + drops[i + 3] + 0.3;
      if (free) drops.push(x, leafHigh(x, z) - 0.03, z, r);
    }
    const dome = new THREE.SphereGeometry(1, 28, 12, 0, TURN, 0, Math.PI / 2);
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(dome.index);
    g.setAttribute('position', dome.getAttribute('position'));
    g.setAttribute('aDrop', new THREE.InstancedBufferAttribute(new Float32Array(drops), 4));
    lay(g, glsl.DROP_VERTEX, glsl.DROP_FRAGMENT, {}, { transparent: true });
  }

  // ---- state
  let clock = 0;
  let over = calm;
  let heed = calm ? USUAL : 0;
  let joined = calm;
  let after = 0;
  /** How far the eye has risen from the water to its place over the river, 0 to 1. A visitor in a hurry is taken there quickly. */
  let gone = calm ? 1 : 0;
  /** When the leaf went dark, and the eye left it for the river */
  let left = calm ? -1e3 : Infinity;
  let turn = 0;
  const look = { x: 0, to: 0, up: 0, upTo: 0, spin: 0 };
  const seconds = (dt: number, k: number) => {
    const steps = Math.ceil(dt / 0.02);
    for (let i = 0; i < steps; i++) step(bank, k, dt / steps);
  };
  /** For a still picture: let them settle, and stop as the bank is at its brightest */
  const settle = () => {
    for (let i = 0; i < 420; i++) step(bank, heed, 0.06);
    const now = middle(bank.phase);
    const wait = (((0.12 - now) % TURN) + TURN) % TURN / PACE;
    for (let i = 0; i < 20; i++) step(bank, heed, wait / 20);
  };
  if (calm) settle();

  const take = () => { if (!over) { over = true; heed = USUAL; joinPair(); panel.equation(false); panel.showDial(); panel.showControls(); panel.set(heed); say(INVITE); } };
  const joinPair = () => { if (!joined) { joined = true; bank.phase[0] = pair.phase[0]; bank.phase[1] = pair.phase[1]; } };
  const panel = createPanel(container, tall, {
    heed(k) { heed = k; panel.set(k); if (calm) settle(); say(heeded(k)); },
    scatter() { for (let i = 0; i < n; i++) { bank.phase[i] = TURN * rng.uniform(); due[i] = Infinity; } say(SCATTERED); },
  });
  if (calm) { panel.showDial(); panel.showControls(); panel.set(heed); }

  // ---- the eye
  const restEye = tall ? new THREE.Vector3(0, 1.9, 39) : new THREE.Vector3(0, 1.9, 35);
  const drop = tall ? -0.03 : 0.10;
  const closeWays = [
    { away: tall ? 0.036 : 0.0225, up: 18 * DEGREE, round: 15 * DEGREE, aim: tall ? V(0.1, 0.9, 0) : V(0.6, 1.3, 0) },
    { away: tall ? 0.070 : 0.0335, up: 20 * DEGREE, round: 5 * DEGREE, aim: tall ? V(-5.5, 0.8, -1) : V(-7.8, 1.3, -1) },
  ];
  function V(x: number, y: number, z: number) { return new THREE.Vector3(x, y, z); }
  const eye = V(0, 0, 0), aim = V(0, 0, 0), way = V(0, 0, 0);
  const mirrorCamera = new THREE.PerspectiveCamera();
  mirrorCamera.matrixAutoUpdate = mirrorCamera.matrixWorldAutoUpdate = false;
  const flip = new THREE.Matrix4().makeScale(1, -1, 1);

  /** From the first insect to the pair */
  const onLeaf = (t: number) => {
    const both = smooth((t - TIMES.second + 0.6) / 3.4);
    const [a, b] = closeWays;
    const mix = (x: number, y: number) => x + (y - x) * both;
    const [up, round, distance] = [mix(a.up, b.up), mix(a.round, b.round) - t * 0.35 * DEGREE, mix(a.away, b.away)];
    aim.copy(a.aim).lerp(b.aim, both).multiplyScalar(0.001).add(HERO);
    way.set(Math.sin(round) * Math.cos(up), Math.sin(up), Math.cos(round) * Math.cos(up));
    eye.copy(aim).addScaledVector(way, distance);
    return { distance, focal: tall ? 38 : 34, near: 0.003, shift: tall ? 0.10 : 0.16 };
  };
  /** Up from the surface of the water, and back, to where the visitor takes over */
  const overRiver = (t: number) => {
    const rise = 1 - (1 - gone) ** 2.4;
    const sway = calm ? 0 : Math.sin(t * 0.05) * 0.5;
    eye.set(look.x + sway, 0.24, restEye.z - 4).lerp(way.set(look.x + sway, restEye.y + look.up, restEye.z), rise);
    aim.set(eye.x + look.x * 0.12, eye.y - look.up * 0.30, 0);
    return { distance: restEye.z, focal: tall ? 44 : 40, near: 0.1 + 0.4 * rise, shift: drop + (tall ? 0.10 : 0.16) * (1 - rise) };
  };

  // ---- touching
  const p = V(0, 0, 0);
  const flyAt = (x: number, y: number, mirror: boolean): number => {
    let [best, score] = [-1, 150]; // far enough for the Enter key, which points at the roots of the great tree
    for (let i = 2; i < n; i++) {
      p.set(texels[i * 4], texels[i * 4 + 1] * (mirror ? -1 : 1), texels[i * 4 + 2]).project(camera);
      const off = Math.hypot((p.x + 1) * 0.5 * size.w - x, (1 - p.y) * 0.5 * size.h - y) - 1.2 * texels[i * 4 + 2];
      if (p.z < 1 && off < score) { score = off; best = i; }
    }
    return best;
  };
  const ripple = (x: number, z: number, strength: number) => rings[turn++ % rings.length].set(x, z, uniforms.uTime.value, strength);
  const startle = (which: number): number => {
    const [x, y, z] = [0, 1, 2].map((k) => texels[which * 4 + k]);
    let caught = 0;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(texels[i * 4] - x, texels[i * 4 + 1] - y, texels[i * 4 + 2] - z);
      if (d > 3 * FRIGHT.reach || rng.uniform() > Math.exp(-((d / FRIGHT.reach) ** 2))) continue;
      caught++;
      if (calm) bank.phase[i] = TURN * rng.uniform();
      else due[i] = clock + d / FRIGHT.speed;
    }
    return caught;
  };

  const ease = (dt: number, rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
  let nextRipple = 30;
  let shown = false;
  let frames = 0;

  stage.run((dt, time) => {
    clock = time;
    // ---- the equation
    if (!over && clock >= TIMES.over) take();
    if (!calm) {
      if (!over) {
        // Raised steadily from the critical value, as the slider could be
        const since = clock - TIMES.river - 1.5;
        heed = since < 0 ? 0 : Math.min(1.2, CRITICAL + 0.11 * since);
        if (since > 0) joinPair();
      }
      seconds(dt, heed);
      if (!joined) {
        const k = clock > TIMES.second + 1.6 ? PAIR : 0;
        for (let i = 0; i < 2; i++) stepPair(pair, k, dt / 2);
        bank.phase[0] = pair.phase[0];
        bank.phase[1] = pair.phase[1];
      }
      for (let i = 0; i < n; i++) if (due[i] <= clock) { due[i] = Infinity; bank.phase[i] = TURN * rng.uniform(); }
    }

    // ---- light
    let all = 0;
    for (let i = firstClump; i < count; i++) texels[i * 4 + 3] = 0;
    for (let i = 0; i < n; i++) {
      const b = bright[i] = flash(bank.phase[i]);
      texels[i * 4 + 3] = b;
      const c = grove.clumpOf[i];
      texels[(firstClump + c) * 4 + 3] += b;
      texels[(firstTree + grove.clumps[c].tree) * 4 + 3] += b;
      all += b;
    }
    lights.needsUpdate = true;
    all /= n;
    after = calm ? all : after + (all - after) * (1 - Math.exp(-dt / (all > after ? 0.12 : 0.6)));
    uniforms.uAfter.value = after;
    uniforms.uFlash.value = all;

    // ---- the eye
    look.to = Math.max(-19, Math.min(21, look.to + look.spin * dt));
    look.spin *= Math.exp(-dt * 3);
    look.x += (look.to - look.x) * ease(dt, 5);
    look.up += (look.upTo - look.up) * ease(dt, 4);
    // Leave as a flash of the two is going out
    if (left === Infinity && (over || clock > TIMES.river - 0.2 || (clock > TIMES.river - 2.2 && bright[0] < 0.35 && bank.phase[0] % TURN < 3))) left = clock;
    const since = clock - left;
    const river_ = since > DARK;
    if (river_) gone = Math.min(1, gone + dt / (over ? 2.8 : 8));
    const lit = calm ? 1 : smooth((since - DARK) / 2);
    close.uSeen.value = 1 - smooth(since / DARK);
    const at = river_ ? overRiver(clock) : onLeaf(clock);
    camera.fov = at.focal;
    camera.near = at.near;
    camera.far = 420;
    camera.position.copy(eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = at.shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();

    uniforms.uTime.value = calm ? 40 : clock;
    uniforms.uCrown.value = river_ ? lit : 0;
    uniforms.uShow.value = river_ ? lit : close.uSeen.value;
    uniforms.uNear.value = river_ ? 0 : close.uSeen.value;
    uniforms.uFocus.value = 1 / at.distance;
    uniforms.uLens.value = 1 / Math.tan((at.focal * DEGREE) / 2);
    uniforms.uRows.value = stage.rows;
    uniforms.uSharp.value = stage.rows / size.h;
    uniforms.uPixels.value.set(Math.floor(stage.rows * (size.w / size.h)), Math.floor(stage.rows));
    hero.visible = !river_;
    foliage.visible = wood.visible = river_;
    close.uEye.value.copy(eye).sub(HERO).multiplyScalar(1000);
    // The second insect stays dark and unseen until it is introduced
    lamps.forEach((l, k) => { l.w = owns[k].value = bright[k] * (k && !calm ? smooth((clock - TIMES.second + 0.9) / 1.2) : 1); });
    second.visible = calm || clock > TIMES.second - 0.9;

    if (!calm && gone > 0.9 && clock > nextRipple) { ripple(-14 + 28 * rng.uniform(), 7 + 14 * rng.uniform(), 0.55); nextRipple = clock + 7 + 8 * rng.uniform(); }

    // ---- the river's picture of the bank
    river.visible = river_;
    for (const m of mists) m.visible = river_;
    if (river.visible) {
      const [w, h] = [Math.ceil(size.w * uniforms.uSharp.value * 0.6), Math.ceil(stage.rows * 0.6)];
      if (mirrored.width !== w || mirrored.height !== h) mirrored.setSize(w, h);
      mirrorCamera.matrixWorld.multiplyMatrices(flip, camera.matrixWorld);
      mirrorCamera.matrixWorldInverse.copy(mirrorCamera.matrixWorld).invert();
      mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
      mirrorCamera.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      uniforms.uUnproject.value.multiplyMatrices(mirrorCamera.matrixWorld, mirrorCamera.projectionMatrixInverse);
      const many = grove.leaves.instanceCount;
      grove.leaves.instanceCount = Math.floor(many * 0.5);
      uniforms.uSize.value = 1.34;
      uniforms.uSharp.value *= 0.6;
      uniforms.uRows.value *= 0.6;
      river.visible = false;
      for (const m of mists) m.visible = false;
      renderer.setRenderTarget(mirrored);
      renderer.render(scene, mirrorCamera);
      renderer.setRenderTarget(null);
      river.visible = true;
      for (const m of mists) m.visible = true;
      grove.leaves.instanceCount = many;
      uniforms.uSize.value = 1;
      uniforms.uSharp.value /= 0.6;
      uniforms.uRows.value /= 0.6;
    }
    uniforms.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);

    // ---- words and dial
    if (!calm && !over) {
      panel.equation(clock > TIMES.second + 1.2 && clock < TIMES.river - 1.9);
      if (!shown && clock > TIMES.river + 4.5) { shown = true; panel.showDial(); }
      if (shown && frames % 15 === 0) panel.set(Math.round(heed * 100) / 100);
    }
    if (frames++ % 2 === 0) panel.draw(bank.phase, bright, agreement(bank.phase, TURN), middle(bank.phase));
  });

  return {
    drag(dx, dy, at) {
      take();
      const metres = (dx / size.h) * 24;
      look.to = Math.max(-19, Math.min(21, look.to - metres * (at ? 1 : 1.6)));
      look.spin = at ? -metres * 6 : 0;
      look.upTo = Math.max(-0.7, Math.min(6, look.upTo + dy * 0.02));
    },
    tap(x, y) {
      take();
      if (gone < 0.9) { say(INVITE); return; }
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
      const { origin, direction } = ray.ray;
      const t = direction.y < -1e-3 ? -origin.y / direction.y : Infinity;
      const [wx, wz] = [origin.x + direction.x * t, origin.z + direction.z * t];
      const wet = t < 1e3 && wz > 2.4;
      if (wet && !calm) ripple(wx, wz, 1);
      const which = flyAt(x, y, wet);
      const together = agreement(bank.phase, TURN) > 0.6;
      say(which < 0 ? INVITE : startled(startle(which), heed, together));
    },
    dispose() {
      lights.dispose();
      mirrored.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
}
