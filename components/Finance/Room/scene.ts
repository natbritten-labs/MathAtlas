import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import {
  countThreads, edgeAt, endDensity, heap, makePast, marketAt, peakDensity, priceOn, RATE, tellStory, TODAY,
} from '@/lib/finance/loom';
import { mulberry32 } from '@/lib/rl/random';
import { createPanel } from './panel';
import {
  DUST_FRAGMENT, DUST_VERTEX, FLAT_VERTEX, HEDDLE_FRAGMENT, SOLID_FRAGMENT, SOLID_VERTEX, WALL_FRAGMENT, YARN_FRAGMENT, YARN_VERTEX,
} from './shaders';
import { createSilk, rounded, yarn } from './silk';
import { describeStory, describeTally, FACTS, INVITE, RESTLESS, TIMES } from './words';

/** Ends within this much of each other in price share a row of the heap */
const ROW = 4;
const BAR = 0.055;
/** Trading days in the made-up past */
const DAYS = 300;
/** Counts are kept for this many threads, which takes hours to fill */
const KEEP = 1 << 18;
/** Left alone for this long, the rod moves by itself, and then this often */
const PATIENCE = 30;
const ROAM = 14;
const STRIKES = { least: 50, first: 110, most: 200 };

/** Prices are drawn as heights: 0 is today's price, and 1 is as much again */
const height = (price: number) => price / TODAY - 1;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  /** On a tall screen the loom is turned, so that time runs down and the threads fall */
  const tall = container.clientHeight > container.clientWidth;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.35, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.8 }, samples: 4, glow: 0.25,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  const count = small ? 1500 : 2400;
  /** Readings of each thread in its year. A short thread is read less often, or its silk would look like wool. */
  const steps = small ? 26 : 104;
  const readings = steps + 1;
  if (renderer.getContext().getParameter(renderer.getContext().MAX_TEXTURE_SIZE) < count) { stage.dispose(); return null; }
  camera.near = 0.05;
  camera.far = 40;

  const uniforms = {
    uVol: { value: 0.3 }, uRate: { value: RATE }, uLong: { value: 2.4 }, uFringe: { value: small ? 0.36 : 0.62 }, uGleam: { value: tall ? 0.20 : 0.30 }, uSide: { value: tall ? -1 : 1 }, uFine: { value: small ? 0.0008 : 0.00075 }, uClock: { value: 0 }, uDawn: { value: 1 },
    uStrike: { value: STRIKES.first / TODAY }, uPay: { value: 0 }, uCount: { value: 0 }, uChosen: { value: -1 }, uChose: { value: 0 },
    uScreen: { value: new THREE.Vector2(1, 1) },
  };
  const loom = new THREE.Group();
  if (tall) loom.rotation.z = -Math.PI / 2;
  scene.add(loom);

  // ---- the threads
  const rng = mulberry32(1973);
  const silk = createSilk(count, steps, rng, uniforms);
  silk.sort(-1);
  loom.add(silk.mesh);
  let market = marketAt(0.3);
  let places = heap(silk.prices(market), count, ROW, market);
  let settling = 0;
  const spread = (at_once: boolean) => {
    places = heap(silk.prices(market), count, ROW, market);
    settling = 2;
    if (at_once) { for (let i = 0; i < count; i++) silk.state[i * 4 + 2] = places[i]; silk.changed(); }
  };
  spread(true);

  // ---- every thread that has been counted, by where its walk ended
  const counted = new Float32Array(KEEP);
  let threads = count;
  for (let i = 0; i < count; i++) counted[i] = silk.end(i);
  let strike = STRIKES.first;
  let told = 0;
  const tell = () => panel.tell(describeTally(countThreads(counted, told, market, strike), strike));

  // ---- the past, which is made up
  const past = makePast(mulberry32(41), DAYS, 0.3);
  const yarnUniforms = { ...uniforms, uHalf: { value: 0.0044 }, uWoven: { value: 1e3 }, uBright: { value: 1.15 } };
  const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const pastThread = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: YARN_VERTEX, fragmentShader: YARN_FRAGMENT, uniforms: yarnUniforms, ...over }));
  pastThread.frustumCulled = false;
  pastThread.renderOrder = 3;
  loom.add(pastThread);

  // ---- the loom
  const material = (kind: number, near = 1, thin = 0) => new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT, uniforms: { ...uniforms, uKind: { value: kind }, uNear: { value: near }, uThin: { value: thin } } });
  const [walnut, brass, silver, shaded] = [material(0, 1.7), material(1, 1.25), material(2, 1, 0.55), material(0, 0.45)];
  const solid = (geometry: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = loom) => {
    const mesh = new THREE.Mesh(geometry, m);
    parent.add(mesh);
    return mesh;
  };
  const bar = new THREE.Group();
  loom.add(bar);
  const [low, high] = [-1.05, 2.1];
  solid(new THREE.CylinderGeometry(BAR, BAR, high - low, 48, 1), walnut, bar).position.set(0, (high + low) / 2, -BAR - 0.004);
  for (const b of [low, -0.72, 1.42, high]) {
    solid(new THREE.CylinderGeometry(BAR + 0.006, BAR + 0.006, 0.05, 48, 1), brass, bar).position.set(0, b, -BAR - 0.004);
    for (const side of [-1, 1]) solid(new THREE.TorusGeometry(BAR + 0.005, 0.005, 10, 48).rotateX(Math.PI / 2), brass, bar).position.set(0, b + side * 0.027, -BAR - 0.004);
  }
  // Today: the eye of one brass heddle, with the knot in it
  const thin = material(1, 1, 0.8);
  for (const side of [-1, 1]) solid(new THREE.CylinderGeometry(0.0035, 0.0035, 1.9, 10, 1).translate(0, side * 0.985, 0), thin);
  solid(new THREE.TorusGeometry(0.032, 0.0042, 12, 48).scale(0.75, 1.15, 1), brass);
  solid(new THREE.TorusKnotGeometry(0.0075, 0.0036, 90, 10, 2, 3), brass);

  // The other heddles, far behind, and the beams that hold them
  const heddles = [[0.42, -0.62, 0.034], [0.62, -0.78, 0.034]].map(([share, c, gap]) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 4.2), new THREE.ShaderMaterial({
      vertexShader: FLAT_VERTEX, fragmentShader: HEDDLE_FRAGMENT, uniforms: { ...uniforms, uGap: { value: gap }, uThere: { value: tall ? 0.45 : 1 } }, transparent: true, depthWrite: false,
    }));
    mesh.renderOrder = 1;
    loom.add(mesh);
    return { mesh, share, c };
  });
  const beams = [0, 1].map(() => solid(new THREE.BoxGeometry(0.16, 20, 0.16), shaded));
  for (const beam of beams) { beam.rotation.z = Math.PI / 2; beam.visible = !tall; }
  beams[0].position.set(1, 2.75, -0.55);
  beams[1].position.set(1, -0.98, -0.55);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: WALL_FRAGMENT, uniforms }));
  wall.position.z = -1.9;
  wall.renderOrder = -1;
  scene.add(wall);

  const motes = 170;
  const own = mulberry32(5);
  const dustShape = new THREE.BufferGeometry();
  dustShape.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: motes * 3 }, (_, i) => [(own() - 0.5) * 5, (own() - 0.5) * 3, own() * 1.6 - 0.8][i % 3]), 3));
  dustShape.setAttribute('aOwn', new THREE.Float32BufferAttribute(Float32Array.from({ length: motes }, own), 1));
  const dustUniforms = { ...uniforms, uSize: { value: 1 } };
  const dust = new THREE.Points(dustShape, new THREE.ShaderMaterial({ vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms: dustUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false;
  dust.renderOrder = 4;
  scene.add(dust);

  // ---- the rod at the fixed price
  const rod = new THREE.Group();
  const reach = uniforms.uFringe.value + 0.62;
  solid(new THREE.CylinderGeometry(0.0085, 0.0085, reach, 24, 1).rotateZ(Math.PI / 2), silver, rod);
  for (const side of [-1, 1]) solid(new THREE.SphereGeometry(0.0175, 24, 16), silver, rod).position.x = (side * reach) / 2;
  loom.add(rod);
  // A brass clasp holds it to the bar
  const clasp = solid(new THREE.TorusGeometry(0.018, 0.007, 12, 32).rotateY(Math.PI / 2), brass, rod);

  // ---- brass markers: the middle two thirds of the threads after a quarter of the year, and after all of it
  const markers = [0.25, 1, 1].map((t) => {
    const group = new THREE.Group();
    const stem = solid(new THREE.CylinderGeometry(0.0062, 0.0062, 1, 12, 1), brass, group);
    const tips = [0, 1].map(() => solid(new THREE.SphereGeometry(0.023, 24, 16), brass, group));
    loom.add(group);
    return { group, stem, tips, t };
  });
  const setMarker = (m: (typeof markers)[number], a: number, from: number, to: number, there: number) => {
    m.group.visible = there > 0.01;
    const [middle, half] = [(from + to) / 2, ((to - from) / 2) * Math.max(there, 0.01)];
    m.group.position.set(a, middle, 0.17);
    m.stem.scale.y = 2 * half;
    m.tips[0].position.y = -half;
    m.tips[1].position.y = half;
  };

  // ---- a brass wire bent to the lognormal curve
  const wire = solid(new THREE.BufferGeometry(), material(1, 1.9, 0.85));
  const bend = () => {
    const top = peakDensity(market);
    const points: THREE.Vector3[] = [];
    for (let z = -3.2; z <= 3.2; z += 0.08) {
      const price = edgeAt(1, z, market);
      points.push(new THREE.Vector3((endDensity(price, market) / top) * uniforms.uFringe.value, height(price), 0));
    }
    wire.geometry.dispose();
    wire.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 220, 0.0046, 8);
  };

  // ---- where the eye is
  let [turn, tilt] = [0, 0];
  let far = 6;
  const shift = { x: 0, y: 0 };
  let middle = { a: 1, b: 0.4 };
  const aim = new THREE.Vector3();
  const seat = (a: number, b: number, yaw: number, pitch: number, d: number) => {
    aim.set(tall ? b : a, tall ? -a : b, 0);
    camera.position.set(aim.x + d * Math.sin(yaw) * Math.cos(pitch), aim.y + d * Math.sin(pitch), d * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(aim);
  };
  /** The settled view is from low down, beside the end of the loom, so that the threads run towards us */
  const [YAW, PITCH] = tall ? [0.06, -0.34] : [0.50, -0.09];
  const fit = () => {
    const box = tall ? { top: 0.262, bottom: small ? 0.795 : 0.86, wide: 1.6 } : { top: 0.21, bottom: 0.90, wide: 0.99 };
    const shape = size.w / size.h;
    const top = 1.02 + Math.max(0, market.vol - 0.3) * 3.4;
    const next = tall ? THREE.MathUtils.clamp(0.95 / shape, 1.2, 1.78) : THREE.MathUtils.clamp(1.9 * shape, 2.2, 3.8);
    uniforms.uLong.value = next;
    const fringe = uniforms.uFringe.value;
    const edge = tall ? [[0, 0], [next, 0], [next + fringe + 0.03, 0]] : [[-0.42, 0], [next, -0.56], [next, top], [next + fringe + 0.1, 0]];
    bar.position.x = wire.position.x = next;
    rod.position.x = next + reach / 2 - 0.5;
    clasp.position.x = 0.5 - reach / 2;
    for (const { mesh, share, c } of heddles) mesh.position.set(next * share, 0.42, c);
    pastThread.geometry.dispose();
    pastThread.geometry = yarn(rounded(past.map(height), uniforms.uLong.value / 252));
    middle = tall ? { a: next * 0.55, b: 0.27 } : { a: next * 0.62, b: 0.18 };
    camera.clearViewOffset();
    const spot = new THREE.Vector3();
    far = 6;
    for (let k = 0; k < 10; k++) {
      seat(middle.a, middle.b, YAW, PITCH, far);
      camera.updateMatrixWorld();
      let [left, right, down, up] = [1e9, -1e9, 1e9, -1e9];
      for (const [a, b] of edge) {
        spot.set(tall ? b : a, tall ? -a : b, 0).project(camera);
        left = Math.min(left, spot.x);
        right = Math.max(right, spot.x);
        down = Math.min(down, spot.y);
        up = Math.max(up, spot.y);
      }
      shift.x = tall ? 0 : (left + right) / 4;
      shift.y = ((down + up) / 2 - (1 - (box.top + box.bottom))) / 2;
      far *= Math.max((right - left) / (2 * box.wide), (up - down) / (2 * (box.bottom - box.top)));
    }
  };
  const near = tall ? 0.85 : 0.76;
  /** `out` runs from the close view of one thread to the whole loom */
  const pose = (out: number, follow: number, yaw: number, pitch: number) => {
    const e = smooth(out);
    const a = follow + (middle.a - follow) * e;
    const b = middle.b * e;
    seat(a, b, YAW * e - 0.30 * (1 - e) + yaw, PITCH * e + 0.05 * (1 - e) + pitch, near * (far / near) ** e);
    camera.setViewOffset(size.w, size.h, shift.x * e * size.w, -(shift.y * e + 0.09 * (1 - e)) * size.h, size.w, size.h);
    camera.updateMatrixWorld();
  };

  // ---- new threads for old, once the opening is over
  const fresh: { slot: number; time: number; woven: boolean }[] = [];
  let chosen = -1;
  let rest = 0;
  const renew = (dt: number) => {
    rest -= dt;
    if (rest < 0 && threads + fresh.length + count / 200 < KEEP) {
      rest = 0.6;
      const busy = new Set(fresh.map((f) => f.slot));
      for (let i = 0; i < count / 200; i++) {
        const slot = Math.floor(rng() * count);
        if (slot !== chosen && !busy.has(slot)) { fresh.push({ slot, time: 0, woven: false }); busy.add(slot); }
      }
    }
    let changed = false;
    for (const f of fresh) {
      f.time += dt;
      if (f.time < 0.7) silk.state[f.slot * 4 + 1] = 1 - f.time / 0.7;
      else {
        if (!f.woven) { silk.reweave(f.slot); f.woven = true; changed = true; }
        silk.state[f.slot * 4 + 1] = 1;
        silk.state[f.slot * 4] = Math.min(2, (f.time - 0.7) * 0.42);
      }
    }
    if (changed) {
      silk.sort(chosen);
      places = heap(silk.prices(market), count, ROW, market);
      for (const f of fresh) if (f.woven && f.time < 1) silk.state[f.slot * 4 + 2] = places[f.slot];
      settling = 2;
    }
    let landed = false;
    while (fresh.length && fresh[0].time > 4.4) {
      const { slot } = fresh.shift()!;
      silk.state[slot * 4] = 2;
      counted[threads++] = silk.end(slot);
      landed = true;
    }
    if (landed) { told = threads; tell(); }
    silk.changed();
  };

  // ---- what the visitor does
  let clock = 0;
  let free = calm;
  let touched = -1e3;
  let roamed = 0;
  let target = STRIKES.first;
  let shown = STRIKES.first;
  let wanted = 0.3;
  let facts = 0;
  let [spin, nod] = [0, 0];
  const takeOver = () => {
    touched = clock;
    if (free) return;
    free = true;
    uniforms.uCount.value = told = count;
    for (let i = 0; i < count; i++) silk.state[i * 4] = 2;
    silk.changed();
    panel.show();
    tell();
  };
  /** Let the lit thread go back among the others */
  const letGo = () => { if (chosen >= 0) { chosen = -1; silk.sort(-1); } };
  const panel = createPanel(container, tall, wanted, (vol) => {
    if (!free) takeOver();
    touched = clock;
    wanted = vol;
    letGo();
    say(RESTLESS);
  });
  const reshape = (vol: number) => {
    market = marketAt(vol);
    uniforms.uVol.value = vol;
    bend();
    spread(calm);
    fit();
  };
  bend();

  let out = calm ? 1 : 0;
  let pay = calm ? 1 : 0;
  let ghost = 0;
  if (calm) { told = uniforms.uCount.value = count; tell(); panel.show(); }

  const flat = new THREE.Vector2();
  stage.run((dt, time) => {
    clock = time;
    uniforms.uClock.value = calm ? 0 : clock;
    const opening = !free;
    if (opening && clock > TIMES.over) { free = true; told = count; uniforms.uCount.value = count; touched = clock; tell(); }

    // The past is woven first, then every future at once
    uniforms.uDawn.value = calm ? 1 : smooth(clock / 1.1);
    const begun = opening ? smooth(clock / 5.4) : 1;
    const whole = pastThread.geometry.getAttribute('aMore');
    yarnUniforms.uWoven.value = begun < 1 ? whole.getY(whole.count - 1) * (0.91 + 0.09 * begun) : 1e3;
    if (opening) {
      const since = (clock - TIMES.fan - 0.4) / 7.4;
      const front = since < 0 ? 0 : 0.10 * Math.min(1, since * 4) + 1.3 * Math.max(0, since) ** 1.7;
      if (since < 1.4) {
        for (let i = 0; i < count; i++) {
          // The first dozen set out a little ahead of the rest
          const lead = i < 12 ? 1 : 0.80 + 0.13 * silk.state[i * 4 + 3];
          silk.state[i * 4] = Math.max(0, front * lead - (i < 12 ? 0 : 0.06));
        }
        silk.changed();
      }
    }
    silk.mesh.visible = !opening || clock > TIMES.fan;
    wire.visible = !opening || clock > TIMES.heap + 1.8;
    if (wire.visible) wire.geometry.setDrawRange(0, opening ? Math.floor(220 * smooth((clock - TIMES.heap - 1.8) / 2.5)) * 48 : Infinity);

    // Markers
    const near_ = [-1, 1].map((z) => height(edgeAt(0.25, z, market)));
    const last = [-1, 1].map((z) => height(edgeAt(1, z, market)));
    const there = opening ? smooth((clock - TIMES.root) / 1) * (1 - smooth((clock - TIMES.option + 0.2) / 0.8)) : 0;
    setMarker(markers[0], 0.25 * uniforms.uLong.value, near_[0], near_[1], there);
    // Two copies of the short marker travel along the threads, and together nearly fill the long one
    const go = smooth((clock - TIMES.root - 2.4) / 2.6);
    const wide = near_[1] - near_[0];
    const centre = (last[0] + last[1]) / 2;
    [-1, 1].forEach((side, i) => {
      const from = (near_[0] + near_[1]) / 2;
      const to = centre + (side * wide) / 2;
      const b = from + (to - from) * go;
      setMarker(markers[1 + i], (0.25 + 0.75 * go) * uniforms.uLong.value, b - wide / 2, b + wide / 2, go > 0 ? there : 0);
    });

    // The option
    if (opening && clock > TIMES.count) {
      const k = Math.min(1, (clock - TIMES.count) / 6);
      const next = Math.max(1, Math.floor(count * k ** 2.2));
      if (next !== told) { told = next; uniforms.uCount.value = told; tell(); }
      panel.show();
    }
    const paying = !opening || clock > TIMES.option + 1.6 ? 1 : 0;
    pay += (paying - pay) * (calm ? 1 : Math.min(1, dt * 2.2));
    uniforms.uPay.value = pay;
    if (free && !calm && clock - Math.max(touched, roamed) > (roamed > touched ? ROAM : PATIENCE)) {
      roamed = clock;
      target = 85 + 60 * own();
      letGo();
      say(INVITE);
    }
    if (Math.abs(target - strike) > 0.01) {
      const slow = roamed > touched ? 0.9 : 14;
      strike += (target - strike) * (calm ? 1 : Math.min(1, dt * slow));
      if (Math.abs(target - strike) < 0.02) strike = target;
      if (Math.abs(strike - shown) > 0.2 || strike === target) { shown = strike; if (told) tell(); }
    }
    uniforms.uStrike.value = strike / TODAY;
    const arrive = calm || free ? 1 : smooth((clock - TIMES.option - 0.2) / 1.8);
    rod.position.y = height(strike);
    rod.position.z = 0.062 + (1 - arrive) * 1.5;
    rod.visible = arrive > 0;
    rod.rotation.y = (1 - arrive) * -0.9;

    if (Math.abs(wanted - market.vol) > 1e-4) {
      const next = market.vol + (wanted - market.vol) * (calm ? 1 : Math.min(1, dt * 9));
      reshape(Math.abs(next - wanted) < 5e-4 ? wanted : next);
      tell();
    }
    if (settling > 0 && !calm) {
      settling -= dt;
      const e = Math.min(1, dt * 7);
      for (let i = 0; i < count; i++) silk.state[i * 4 + 2] += (places[i] - silk.state[i * 4 + 2]) * e;
      silk.changed();
    }
    if (free && !calm) renew(dt);

    ghost += ((chosen >= 0 ? 1 : 0) - ghost) * (calm ? 1 : Math.min(1, dt * 7));
    uniforms.uChose.value = ghost;

    out = calm || (free && touched < clock && touched > 0) ? Math.min(1, out + (calm ? 1 : dt / 2.5)) : Math.min(1, Math.max(0, (clock - TIMES.fan - 1.2) / 8));
    spin += (turn - spin) * (calm ? 1 : Math.min(1, dt * 6));
    nod += (tilt - nod) * (calm ? 1 : Math.min(1, dt * 6));
    const sway = calm ? 0 : smooth(out);
    pose(out, calm ? 0 : tall ? -0.24 + 0.24 * smooth(clock / 5.6) : -0.46 + 0.46 * smooth(clock / 5.6), spin + 0.07 * Math.sin(clock * 0.11) * sway, nod + 0.025 * Math.sin(clock * 0.083) * sway);

    renderer.getDrawingBufferSize(flat);
    uniforms.uScreen.value.copy(flat).multiplyScalar(0.5);
    dustUniforms.uSize.value = 0.016 * (flat.y / (2 * Math.tan((camera.fov * Math.PI) / 360)));
  }, () => {
    camera.fov = 36;
    camera.updateProjectionMatrix();
    fit();
  });

  // ---- choosing a thread: the one drawn nearest to a place on the screen
  const nearest = (x: number, y: number) => {
    const m = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(loom.matrixWorld).elements;
    let best = { slot: -1, gap: 60 };
    for (let slot = 0; slot < count; slot++) {
      if (slot === chosen || silk.state[slot * 4] < 2) continue;
      let [px, py] = [0, 0];
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const [a, b] = [t * uniforms.uLong.value, height(priceOn(silk.walks[slot * readings + k], t, market))];
        const w = m[3] * a + m[7] * b + m[15];
        const qx = (((m[0] * a + m[4] * b + m[12]) / w + 1) / 2) * size.w;
        const qy = ((1 - (m[1] * a + m[5] * b + m[13]) / w) / 2) * size.h;
        if (k) {
          const [dx, dy] = [qx - px, qy - py];
          const s = THREE.MathUtils.clamp(((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          const gap = Math.hypot(x - px - s * dx, y - py - s * dy);
          if (gap < best.gap) best = { slot, gap };
        }
        [px, py] = [qx, qy];
      }
    }
    return best.slot;
  };

  let finger = false;
  let way: 'rod' | 'turn' | null = null;
  let [wentX, wentY] = [0, 0];
  let moved = false;
  const down = (e: PointerEvent) => { finger = e.pointerType === 'touch'; way = null; wentX = wentY = 0; };
  const release = () => { if (moved) say(FACTS[facts++ % FACTS.length]); moved = false; way = null; };
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);

  return {
    drag(dx, dy, at) {
      takeOver();
      // How far the rod goes on the screen for a rise of 1
      const [here, there] = [0, 0.1].map((up) => loom.localToWorld(aim.set(uniforms.uLong.value, height(strike) + up, 0)).project(camera).clone());
      const pixels = 5 * Math.hypot((there.x - here.x) * size.w, (there.y - here.y) * size.h);
      const move = (by: number) => { letGo(); target = THREE.MathUtils.clamp(target + by * TODAY, STRIKES.least, STRIKES.most); };
      const look = (x: number, y: number) => {
        turn = THREE.MathUtils.clamp(turn - x * 0.004, -0.95, 0.35);
        tilt = THREE.MathUtils.clamp(tilt + y * 0.004, -0.4, 0.55);
      };
      if (!at) {
        // Keys: the ones that point along the price move the rod
        const step = tall ? -dx / 30 : dy / 20;
        if (step) { move(step * 0.03); say('The rod moves with the fixed price. Enter lights a thread.'); } else look(tall ? 0 : dx, tall ? dy : 0);
        return;
      }
      wentX += dx;
      wentY += dy;
      if (!way) {
        if (Math.hypot(wentX, wentY) < 8) return;
        // A finger can only go sideways, so there it always takes the rod
        way = finger || (Math.abs(wentX) > Math.abs(wentY)) === tall ? 'rod' : 'turn';
      }
      if (way === 'turn') { look(dx, dy); return; }
      move((tall || finger ? dx : -dy) / pixels);
      if (!moved) say('Only threads that end beyond the rod pay, and they shine by how much.');
      moved = true;
    },
    tap(x, y) {
      takeOver();
      const slot = nearest(x, y);
      if (slot < 0) { letGo(); say(INVITE); return; }
      chosen = slot;
      ghost = calm ? 1 : 0;
      uniforms.uChosen.value = slot;
      silk.sort(slot);
      say(`This thread is one possible year. ${describeStory(tellStory(silk.walks, slot * readings, steps, market), strike)}`);
    },
    dispose() {
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('pointerup', release);
      container.removeEventListener('pointercancel', release);
      panel.dispose();
      silk.dispose();
      stage.dispose();
    },
  };
}
