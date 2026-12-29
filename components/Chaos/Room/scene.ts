import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { longPath, STEP, stretchDirection, type Vec3 } from '@/lib/chaos/room';
import { FILL_VERTEX, PATH_FRAGMENT, PATH_VERTEX, SPECK_FRAGMENT, SPECK_VERTEX, STEP_FRAGMENT } from './shaders';

const COLOURS = ['#f2a33a', '#f0564f', '#c13f9a', '#6a45e8', '#2f7df6', '#4fc0e0', '#ffd56b'];
/** When the single path has shown the shape, and the cloud of specks is dropped */
const DROP = 7;
/** Units of Lorenz's time that pass in a second */
const PACE = 0.85;
/** Left alone, a cloud that has long been everywhere fades, and a new one starts. In seconds. */
const LIFE = 48;
const SCALE = 1 / 11;

export function createRoom(container: HTMLElement, { calm }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.3, radius: 0.55, threshold: 0.55 }, sharpness: { max: 1.75, min: 0.8 },
  });
  if (!stage) return null;
  const { renderer, scene, camera } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const side = small ? 256 : 512;

  // ---- the specks: their places live in a texture, and a shader moves them all at once
  const precise = renderer.getContext().getExtension('EXT_color_buffer_float');
  const makePlaces = () => new THREE.WebGLRenderTarget(side, side, {
    type: precise ? THREE.FloatType : THREE.HalfFloatType,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false,
  });
  let here = makePlaces();
  let there = makePlaces();
  const mover = new THREE.ShaderMaterial({
    vertexShader: FILL_VERTEX, fragmentShader: STEP_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uPlaces: { value: null }, uDrop: { value: new THREE.Vector3() }, uStretch: { value: new THREE.Vector3() },
      uGather: { value: 0 }, uSteps: { value: 0 } },
  });
  const sheet = new THREE.Scene();
  const fill = new THREE.Mesh(new THREE.BufferGeometry(), mover);
  fill.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  fill.frustumCulled = false;
  sheet.add(fill);
  const move = (steps: number, drop?: Vec3) => {
    mover.uniforms.uPlaces.value = here.texture;
    mover.uniforms.uGather.value = drop ? 1 : 0;
    mover.uniforms.uSteps.value = steps;
    if (drop) {
      mover.uniforms.uDrop.value.set(...drop);
      mover.uniforms.uStretch.value.set(...stretchDirection(drop));
    }
    renderer.setRenderTarget(there);
    renderer.render(sheet, camera);
    renderer.setRenderTarget(null);
    [here, there] = [there, here];
  };

  const uv = new Float32Array(side * side * 3);
  for (let i = 0; i < side * side; i++) uv.set([((i % side) + 0.5) / side, (Math.floor(i / side) + 0.5) / side, 0], i * 3);
  const dust = new THREE.BufferGeometry();
  dust.setAttribute('position', new THREE.BufferAttribute(uv, 3));
  const specks = new THREE.Points(dust, new THREE.ShaderMaterial({
    vertexShader: SPECK_VERTEX, fragmentShader: SPECK_FRAGMENT,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uPlaces: { value: null }, uSize: { value: 1 }, uLight: { value: 0 },
      uColours: { value: COLOURS.map((c) => new THREE.Color(c)) },
    },
  }));

  // ---- one long path, which draws the shape first and stays behind as silk
  const count = small ? 26000 : 60000;
  const places = longPath(count);
  const thread = new THREE.BufferGeometry();
  thread.setAttribute('position', new THREE.BufferAttribute(places, 3));
  thread.setAttribute('aAt', new THREE.BufferAttribute(Float32Array.from({ length: count }, (_, i) => i * STEP), 1));
  const path = new THREE.Line(thread, new THREE.ShaderMaterial({
    vertexShader: PATH_VERTEX, fragmentShader: PATH_FRAGMENT,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uHead: { value: 0 }, uSilk: { value: 0 }, uLead: { value: 1 } },
  }));
  specks.frustumCulled = path.frustumCulled = false;

  // Lorenz's z axis stands up the screen, and the middle of the butterfly sits in the middle of the room
  const butterfly = new THREE.Group();
  butterfly.scale.setScalar(SCALE);
  butterfly.rotation.x = -Math.PI / 2;
  butterfly.position.y = -25 * SCALE;
  butterfly.add(path, specks);
  scene.add(butterfly);

  let azimuth = -0.35;
  let height = 0.12;
  const drift = { a: 0, h: 0 };
  const settle = () => {
    const distance = 7.4 * Math.max(1, Math.pow(1.25 / camera.aspect, 0.8));
    camera.position.set(Math.sin(azimuth) * Math.cos(height), Math.sin(height), Math.cos(azimuth) * Math.cos(height)).multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  };

  let skip = 0;
  let now = 0;
  let born = -1; // when the present cloud was dropped
  let owed = 0;
  let lived = 0; // how long the cloud has existed, in Lorenz's time
  const drop = (at: Vec3) => {
    move(0, at);
    born = now;
    owed = lived = 0;
    // With reduced motion, show the cloud once it has been pulled out into a ribbon
    if (calm) for (let i = 0; i < 290; i++) move(8);
  };
  const place = (i: number): Vec3 => [places[i * 3], places[i * 3 + 1], places[i * 3 + 2]];

  stage.run((dt, clock) => {
    now = clock + skip;
    if (born < 0 && now > DROP) drop(place(300));
    if (!calm && born >= 0 && now - born > LIFE) drop(place((Math.floor(now * 977) % 20000) + 300));
    const lead = path.material.uniforms;
    // Slowly at first, so that you can follow it, then faster and faster
    lead.uHead.value = calm ? 1e3 : 1.1 * now + 0.55 * Math.pow(Math.max(0, now - 1.5), 2.6);
    // The silk steps back once the specks have spread over it
    lead.uSilk.value = 0.2 - 0.14 * (calm ? 1 : smooth((now - DROP - 4) / 8));
    lead.uLead.value = 1 - smooth((now - DROP + 1.5) / 1.5);
    if (born >= 0) {
      const age = calm ? 60 : now - born;
      if (!calm) {
        // Quicker while the cloud is still a single dot
        const passed = dt * PACE * (1 + 0.9 * (1 - smooth((lived - 5) / 3))) * smooth(age / 0.8);
        lived += passed;
        owed += passed;
        const steps = Math.min(8, Math.floor(owed / STEP));
        owed -= steps * STEP;
        if (steps) move(steps);
      }
      // Together they are blinding, apart they are faint
      specks.material.uniforms.uLight.value = (small ? 0.8 : 0.3) * smooth(age / 0.6) * smooth((LIFE - (calm ? 0 : age)) / 2) * (0.05 + 0.95 * Math.pow(smooth(((calm ? 20 : lived) - 3.4) / 9.4), 1.5));
    }
    specks.material.uniforms.uPlaces.value = here.texture;
    azimuth += (drift.a + (calm ? 0 : 0.06)) * dt;
    height = Math.min(1.4, Math.max(-1.4, height + drift.h * dt));
    drift.a *= Math.exp(-dt * 3);
    drift.h *= Math.exp(-dt * 3);
    settle();
  }, () => {
    camera.setViewOffset(stage.size.w, stage.size.h, 0, -Math.round(stage.size.h * 0.06), stage.size.w, stage.size.h);
    specks.material.uniforms.uSize.value = stage.rows * 0.0125;
  });

  const arrive = () => { if (now < DROP) skip += DROP + 0.01 - now; };
  const spot = new THREE.Vector3();
  return {
    drag(dx, dy) {
      arrive();
      azimuth -= dx * 0.005;
      height = Math.min(1.4, Math.max(-1.4, height + dy * 0.005));
      if (!calm) { drift.a = -dx * 0.09; drift.h = dy * 0.09; }
    },
    tap(x, y) {
      arrive();
      // Drop the new cloud on the butterfly itself, at the place nearest your finger
      let best = 0;
      let nearest = Infinity;
      for (let i = 0; i < count; i += 5) {
        spot.set(...place(i));
        butterfly.localToWorld(spot).project(camera);
        const away = Math.hypot(((spot.x + 1) / 2) * stage.size.w - x, ((1 - spot.y) / 2) * stage.size.h - y) + spot.z * 40;
        if (away < nearest) { nearest = away; best = i; }
      }
      now = Math.max(now, DROP + 0.01);
      drop(place(best));
    },
    dispose() {
      here.dispose();
      there.dispose();
      mover.dispose();
      fill.geometry.dispose();
      stage.dispose();
    },
  };
}
