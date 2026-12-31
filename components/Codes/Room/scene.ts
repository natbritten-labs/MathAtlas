import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { MARS_HEIGHT, MARS_WIDTH } from '@/lib/codes/mars';
import { FLASHES, type Way } from '@/lib/codes/photograph';
import { makeRng } from '@/lib/codes/random';
import { createCard, createPanel } from './card';
import { buildCraft } from './craft';
import { growGrass, layGround } from './grass';
import { shapeHill, TAN } from './hill';
import { createSending, DOTS, FLIGHT, ROOM } from './sending';
import {
  FLASH_FRAGMENT, FLASH_VERTEX, GRASS_FRAGMENT, GRASS_VERTEX, GROUND_FRAGMENT, GROUND_VERTEX, LAMP_FRAGMENT, LAMP_VERTEX,
  PLANET, PLANET_FRAGMENT, STAR_FRAGMENT, STAR_VERTEX,
} from './shaders';
import { BARE, BROKEN, COSTS, DONE, INVITE, LEAVE, story } from './words';

/** Noise can be turned up to this: then nearly half the flashes are wrong and nothing is left to read */
const MOST = 0.45;
/** From the field to Mars, in lamp spacings. Nothing like the true scale. */
const FAR = 2800;
/** How sharply the crossing speeds up and slows down */
const STEEP = 15;

/** The colour of a glowing filament: deep red when it is barely warm, pale gold when it is white hot */
const HEAT = Array.from({ length: 1025 }, (_, i) => {
  const v = i / 1024;
  const l = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  return [1, 0.12 + 0.62 * l ** 0.5, 0.012 + 0.46 * l].map((x) => x * 2 * l ** 1.12);
});

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.11, radius: 0.3, threshold: 0.75 }, sharpness: { max: 2, min: 0.75 }, samples: 4, glow: 0.05,
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  const sending = createSending(calm);

  // ---- where everything is, for this shape of window
  const home = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  const low = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  /** On the way, looking back at Mars */
  const mid = new THREE.Quaternion();
  const start = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  const mars = new THREE.Vector3();
  const [out, side, up, first] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const sun = new THREE.Vector3();
  const facing = (d: THREE.Vector3, top: THREE.Vector3, q: THREE.Quaternion) =>
    q.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), d, top));
  const deg = THREE.MathUtils.degToRad;
  let hill = shapeHill(1.6);
  const arrange = () => {
    const aspect = size.w / size.h;
    const tall = aspect < 0.85;
    hill = shapeHill(aspect);
    home.at.set(0, 0, 0);
    facing(new THREE.Vector3(0, Math.sin(hill.lift), -Math.cos(hill.lift)), new THREE.Vector3(0, 1, 0), home.turn);
    // Mars hangs in a chosen corner of the finished picture
    mars.set((tall ? 0.5 : 0.70) * TAN * aspect, (tall ? 0.405 : 0.66) * TAN, -1).applyQuaternion(home.turn).normalize().multiplyScalar(FAR).add(home.at);
    // The first landing place is close to the lamps that light first
    // In a tall window the hillside is steep, and has to be seen from further off
    const [y, z] = hill.rows[tall ? 5 : 11];
    low.at.set(tall ? -40 : -31, y + (tall ? 0 : 3.4), z + (tall ? 13 : 3.2));
    facing(new THREE.Vector3(-0.12, tall ? 0.27 : 0.30, -1), new THREE.Vector3(0, 1, 0), low.turn);

    // The opening looks over the edge of the planet, and the edge is where the light is
    out.copy(home.at).sub(mars).normalize();
    side.crossVectors(new THREE.Vector3(0, 1, 0), out).normalize();
    up.crossVectors(out, side);
    const over = deg(-22);
    const lean = deg(tall ? 33 : 34.5);
    const to = up.clone().multiplyScalar(Math.cos(over)).addScaledVector(side, Math.sin(over));
    const view = out.clone().multiplyScalar(-Math.cos(lean)).addScaledVector(to, Math.sin(lean));
    start.at.copy(mars).addScaledVector(out, PLANET * 2.1);
    facing(view, up, start.turn);
    facing(out.clone().multiplyScalar(-1).addScaledVector(side, tall ? -0.03 : -0.16).addScaledVector(up, 0.10), up, mid);
    const spin = deg(50);
    const back = deg(31);
    sun.copy(out).multiplyScalar(-Math.sin(back)).addScaledVector(up, Math.cos(back) * Math.cos(spin)).addScaledVector(side, Math.cos(back) * Math.sin(spin)).normalize();
    // The craft, a few lengths in front of the camera
    first.set(tall ? -0.1 : -1.9, tall ? -1.3 : -0.62, -(tall ? 15 : 12.6)).applyQuaternion(start.turn).add(start.at);
  };
  size.w = container.clientWidth;
  size.h = container.clientHeight;
  arrange();

  // ---- sky
  const rng = makeRng(3);
  const uShow = { value: 0 };
  const uSharp = { value: 1 };
  const stars = new THREE.BufferGeometry();
  const [places, lights] = [[] as number[], [] as number[]];
  for (let i = 0; i < 5200; i++) {
    const z = 2 * rng() - 1;
    const a = 2 * Math.PI * rng();
    const r = Math.sqrt(1 - z * z);
    places.push(r * Math.cos(a), z, r * Math.sin(a));
    const warm = rng();
    lights.push(Math.min(1.5, 0.05 * rng() ** -0.72), 0.78 + 0.22 * warm, 0.86, 1.02 - 0.3 * warm);
  }
  stars.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  stars.setAttribute('aStar', new THREE.Float32BufferAttribute(lights, 4));
  // The sky is drawn before anything solid, and so without `transparent`, which would put it last
  const over = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const premultiplied = { transparent: true, ...over } as const;
  const sky = new THREE.Points(stars, new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, uniforms: { uShow, uSharp }, depthTest: false, depthWrite: false, ...over,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -3;
  const planet = { uAspect: { value: 1 }, uBack: { value: new THREE.Matrix4() }, uPlanet: { value: new THREE.Vector3() }, uSun: { value: sun }, uPixel: { value: 0.001 }, uShow };
  const ball = screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: PLANET_FRAGMENT, uniforms: planet, depthTest: false, depthWrite: false, ...over,
  }));
  ball.renderOrder = -2;
  scene.add(sky, ball);

  // ---- the craft
  const built = calm ? null : buildCraft(renderer, sun, out.clone().negate());
  const mouth = { value: first.clone() };
  const key = new THREE.DirectionalLight(0xfff4e6, 5.2);
  if (built) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 20 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.01;
    scene.add(key, key.target, built.craft);
  }

  // ---- the field of lamps
  const glow = new Float32Array(DOTS * 4);
  const lamps = new THREE.DataTexture(glow, MARS_WIDTH, MARS_HEIGHT, THREE.RGBAFormat, THREE.FloatType);
  lamps.needsUpdate = true;
  const uLamps = { value: lamps };
  const uRow = { value: hill.rows.map(([y, z]) => new THREE.Vector2(y, z)) };
  const land = new THREE.Mesh(layGround(hill), new THREE.ShaderMaterial({ vertexShader: GROUND_VERTEX, fragmentShader: GROUND_FRAGMENT, uniforms: { uLamps, uRow, uShow }, side: THREE.DoubleSide }));
  const uClock = { value: 0 };
  const few = Math.min(size.w, size.h) < 560;
  const grass = new THREE.Mesh(growGrass(hill, few), new THREE.ShaderMaterial({ vertexShader: GRASS_VERTEX, fragmentShader: GRASS_FRAGMENT, uniforms: { uLamps, uRow, uShow, uClock }, side: THREE.DoubleSide }));
  land.frustumCulled = grass.frustumCulled = false;
  const [uRight, uUp] = [{ value: new THREE.Vector3(1, 0, 0) }, { value: new THREE.Vector3(0, 1, 0) }];
  const uFocus = { value: 1 };
  const square = new THREE.InstancedBufferGeometry();
  square.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  square.setIndex([0, 1, 2, 0, 2, 3]);
  // The far rows come first, so each lamp is drawn over those behind it
  square.setAttribute('aDot', new THREE.InstancedBufferAttribute(Float32Array.from({ length: DOTS }, (_, i) => i), 1));
  square.instanceCount = DOTS;
  const field = new THREE.Mesh(square, new THREE.ShaderMaterial({
    vertexShader: LAMP_VERTEX, fragmentShader: LAMP_FRAGMENT, uniforms: { uLamps, uRow, uRight, uUp, uShow, uFocus }, depthWrite: false, ...premultiplied,
  }));
  field.frustumCulled = false;
  field.renderOrder = 1;
  scene.add(land, grass, field);

  // ---- the flashes
  const flashes = {
    uRow, uDish: mouth, uLeave: { value: start.at }, uArrive: { value: low.at }, uNow: { value: 0 }, uNoise: { value: sending.noise }, uSharp, uRows: { value: 900 }, uSteep: { value: STEEP },
    uAside: { value: new THREE.Vector2(1, 0) }, uWords: { value: new THREE.Vector4() }, uAspect: planet.uAspect,
  };
  const stream = new THREE.InstancedBufferGeometry();
  stream.setAttribute('position', square.getAttribute('position').clone());
  stream.setIndex([0, 1, 2, 0, 2, 3]);
  const air = new THREE.InstancedBufferAttribute(sending.air, 4).setUsage(THREE.DynamicDrawUsage);
  stream.setAttribute('aFlash', air);
  stream.instanceCount = ROOM;
  const showers = new THREE.ShaderMaterial({
    vertexShader: FLASH_VERTEX, fragmentShader: FLASH_FRAGMENT, uniforms: flashes, depthTest: false, depthWrite: false, ...premultiplied,
  });
  const rain = new THREE.Mesh(stream, showers);
  rain.frustumCulled = false;
  rain.renderOrder = 2;
  scene.add(rain);

  // ---- words and choices
  let now = 0;
  let hand = calm;
  let hint = 0;
  let told = false;
  let whole = true; // every flash has to be handed over again, not only the new ones
  const words = (line: string, hold = 12) => { say(line); hint = now + hold; };
  const panel = createPanel(container, (way) => { take(); forget(); change(() => sending.choose(way)); words(COSTS[way]); });
  const card = createCard(container);
  if (calm) panel.show();
  let pick: { dot: number; at: number; gap: number; until: number } | null = null;
  const forget = () => { pick = null; card.hide(); };

  // Lamps settle towards what they should show, the far ones first after a change
  const shown = new Float32Array(DOTS).fill(calm ? 0 : -1);
  const flare = new Float32Array(DOTS);
  let wave = -10;
  const change = (work: () => void) => { work(); wave = now; whole = true; };
  const settle = (dt: number) => {
    const { grey, landed } = sending;
    // Every lamp flares as it is set, so the row being set is a bright line
    for (const i of landed) flare[i] = 1;
    landed.length = 0;
    for (let i = 0; i < DOTS; i++) {
      const goal = grey[i];
      if (goal !== shown[i]) {
        const wait = wave + 0.9 * Math.floor(i / MARS_WIDTH) / MARS_HEIGHT;
        if (calm) shown[i] = goal;
        else if (now > wait) {
          if (shown[i] < 0) shown[i] = 0;
          const gap = goal - shown[i];
          shown[i] = Math.abs(gap) < 0.4 ? goal : shown[i] + gap * (1 - Math.exp(-dt * 11));
        }
      }
      flare[i] = calm ? 0 : flare[i] * Math.exp(-dt * 5);
      const v = Math.max(0, shown[i]) / 63;
      const c = HEAT[Math.round(v * 1024)];
      const f = flare[i] * flare[i];
      const k = 1 + 1.1 * f;
      glow[4 * i] = c[0] * k + 1.5 * f;
      glow[4 * i + 1] = c[1] * k + 1.2 * f;
      glow[4 * i + 2] = c[2] * k + 0.8 * f;
    }
    lamps.needsUpdate = true;
  };

  /** The visitor takes over from the opening */
  let leaving = 0;
  const take = () => {
    if (hand) return;
    hand = true;
    leaving = now;
    from.at.copy(camera.position);
    from.turn.copy(camera.quaternion);
    sending.settle();
    whole = true;
    panel.show();
  };

  // ---- the camera
  const from = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  const s = (x: number) => 1 / (1 + Math.exp(-x));
  const rush = (u: number) => { const e = s(-STEEP / 2); return (s(STEEP * (Math.min(1, Math.max(0, u)) - 0.5)) - e) / (1 - 2 * e); };
  const look = () => {
    if (hand) {
      const k = calm ? 1 : smooth((now - leaving) / 2.2);
      camera.position.lerpVectors(from.at, home.at, k);
      camera.quaternion.slerpQuaternions(from.turn, home.turn, k);
    } else if (now < BARE + 1.2) {
      const u = (now - LEAVE) / (BARE + 0.4 - LEAVE);
      camera.position.lerpVectors(start.at, low.at, rush(u));
      camera.quaternion.slerpQuaternions(start.turn, mid, smooth(u / 0.42));
      if (u > 0.72) camera.quaternion.slerp(low.turn, smooth((u - 0.72) / 0.28));
      // A slow drift past the craft
      const drift = Math.min(now, LEAVE + 2) - LEAVE;
      camera.position.addScaledVector(side, 0.16 * drift).addScaledVector(out, 0.10 * drift);
    } else {
      const k = smooth((now - BARE - 1.2) / 7.5);
      camera.position.lerpVectors(low.at, home.at, k);
      camera.quaternion.slerpQuaternions(low.turn, home.turn, smooth(k * (size.w < size.h ? 3.4 : 1.9)));
    }
    if (!calm) {
      const sway = hand || now > BARE ? smooth((now - BARE) / 8) : 0;
      camera.position.x += sway * (size.w < size.h ? 0.6 : 1.5) * Math.sin(now * 0.11);
      camera.position.y += sway * 0.45 * Math.sin(now * 0.083);
    }
    const close = camera.position.distanceTo(first) < 400;
    camera.near = close ? 0.4 : 1;
    camera.far = 4000;
    camera.fov = 40;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (built) built.craft.visible = key.visible = close;
    planet.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    planet.uPlanet.value.copy(mars).sub(camera.position);
    uRight.value.setFromMatrixColumn(camera.matrixWorld, 0);
    uUp.value.setFromMatrixColumn(camera.matrixWorld, 1);
  };

  const spot = new THREE.Vector3();
  const place = (dot: number) => {
    const [y, z] = hill.rows[Math.floor(dot / MARS_WIDTH)];
    spot.set((dot % MARS_WIDTH) - (MARS_WIDTH - 1) / 2, y, z);
    const near = 1 / spot.distanceTo(camera.position);
    spot.project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h, near };
  };

  const poseCraft = () => {
    if (!built) { mouth.value.copy(first); return; }
    // The dish looks home
    built.craft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), out);
    built.craft.rotateZ(deg(-125));
    built.craft.position.copy(first);
    built.craft.updateMatrixWorld();
    mouth.value.copy(built.mouth).applyMatrix4(built.craft.matrixWorld);
    key.target.position.copy(first);
    key.position.copy(first).addScaledVector(sun, 10);
  };

  if (calm) {
    // A moment out of the middle of a sending
    now = 1000;
    for (let t = now - 9; t < now; t += 0.05) sending.step(t, t + 0.05);
  }

  stage.run((dt, clock) => {
    const before = now;
    if (!calm) {
      now = clock;
      if (!hand && now > DONE) take();
      const slot = sending.slot;
      sending.step(before, now);
      const fresh = (sending.slot - slot + ROOM) % ROOM;
      if (fresh && !whole) {
        const run = Math.min(fresh, ROOM - slot);
        air.addUpdateRange(slot * 4, run * 4);
        if (fresh > run) air.addUpdateRange(0, (fresh - run) * 4);
        air.needsUpdate = true;
      }
    }
    if (whole) { air.clearUpdateRanges(); air.needsUpdate = true; whole = false; }
    settle(dt);
    look();
    uShow.value = calm ? 1 : smooth(now / 2.2);
    flashes.uNow.value = now;
    showers.depthTest = false;
    if (built) {
      built.spark.intensity = (3.6 / (1 + sending.pace(now) / 12)) * Math.exp(-Math.max(0, now - sending.last) * 9);
    }
    uClock.value = calm ? 0 : now;
    // Focus on the third row or so of whatever is nearest
    uFocus.value = hand || now > BARE + 3 ? 1.28 * -hill.rows[71][1] : 6;
    panel.tell(sending.way, sending.noise, MOST, sending.wrong);
    if (pick) {
      const p = place(pick.dot);
      card.move(p.x, p.y, size.w, size.h, (p.near * size.h) / (2 * TAN));
      card.landed(calm ? 99 : Math.floor((now - pick.at - FLIGHT) / pick.gap) + 1);
      if (!calm && (now > pick.until || sending.watched !== pick.dot)) forget();
    }
    if (hint && now > hint) { hint = 0; say(INVITE); }
  }, () => {
    arrange();
    poseCraft();
    panel.place(size.w > 900);
    uRow.value.forEach((v, i) => v.set(...hill.rows[i]));
    for (const [mesh, make] of [[land, layGround], [grass, (h: typeof hill) => growGrass(h, few)]] as const) {
      mesh.geometry.dispose();
      mesh.geometry = make(hill);
    }
    // The title and its line are never wider than this, or lower
    flashes.uWords.value.set(Math.min(1, 700 / size.w), 1 - (2 * (Math.max(68, 0.075 * size.h) + (size.w < 640 ? 175 : 128))) / size.h, hill.top, 0);
    flashes.uAside.value.set(side.x, side.z);
    uSharp.value = stage.rows / size.h;
    flashes.uRows.value = stage.rows / TAN;
    planet.uAspect.value = size.w / size.h;
    planet.uPixel.value = (2 * TAN) / stage.rows;
  });

  return {
    drag(dx) {
      take();
      if (pick) say(INVITE);
      forget();
      const was = sending.noise;
      const p = Math.min(MOST, Math.max(0, was + (dx * MOST) / Math.min(700, size.w * 0.8)));
      if (p === was) return;
      sending.setNoise(p);
      flashes.uNoise.value = p;
      if (sending.way === 'code' && was < 0.3 && p >= 0.3 && !told) { told = true; words(BROKEN); }
      if (p < 0.2) told = false;
    },
    tap(x, y) {
      take();
      let [best, least] = [-1, 34];
      for (let i = 0; i < DOTS; i++) {
        const p = place(i);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < least) { least = d; best = i; }
      }
      forget();
      if (best < 0) { words(INVITE); return; }
      const { received, grey } = sending.follow(best);
      const way: Way = sending.way;
      const gap = way === 'plain' ? 0.22 : 0.075;
      pick = { dot: best, at: now, gap, until: now + 16 };
      card.show(best, way, received, grey);
      sending.replay(best, calm ? now - FLIGHT * 0.86 : now, calm ? (FLIGHT * 0.7) / FLASHES[way] : gap);
      whole = true;
      words(story(best, way, received, grey), 16);
    },
    dispose() {
      panel.dispose();
      card.dispose();
      lamps.dispose();
      built?.dispose();
      stage.dispose();
    },
  };
}
