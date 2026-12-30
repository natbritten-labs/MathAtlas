import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { COLUMNS, PER_UNIT, primeLights, REACH, zerosPast, zetaRow } from '@/lib/rh/flight';
import { BEAM_FRAGMENT, BEAM_VERTEX, LAND_FRAGMENT, LAND_VERTEX, NUMBER_FRAGMENT, SKY_FRAGMENT, SKY_VERTEX } from './shaders';

/** The strip of ground held in memory, in units of height */
const LONG = 64;
const ROWS = LONG * PER_UNIT;
/** How far ahead of the camera the ground is worked out */
const AHEAD = 58;
const START = 9;
/** The numbers x that the sky spans, left to right, and the ones written under it */
const SPAN = [Math.log(1.72), Math.log(26)];
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23];
/** Waves are added until the lights are as thin as this many zeros can make them */
const SHARPEST = 260;
const BEAMS = 90;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.38, radius: 0.65, threshold: 0.5 }, sharpness: { max: 1.5, min: 0.7 }, samples: 4, glow: 0.2,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;

  const values = new Float32Array(COLUMNS * ROWS * 4);
  const strip = new THREE.DataTexture(values, COLUMNS, ROWS, THREE.RGBAFormat, THREE.FloatType);
  strip.minFilter = strip.magFilter = THREE.NearestFilter;
  const lights = new Float32Array(1536);
  const shown = new Uint16Array(lights.length * 4);
  const curtain = new THREE.DataTexture(shown, lights.length, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  curtain.minFilter = curtain.magFilter = THREE.LinearFilter;

  const uniforms = {
    uStrip: { value: strip }, uRows: { value: ROWS }, uNow: { value: START }, uFront: { value: 0 }, uTime: { value: 0 },
    uLights: { value: curtain }, uSpan: { value: new THREE.Vector2(-0.5, 0.5) }, uBright: { value: 0 }, uPicked: { value: 0 },
  };

  // The ground: a sheet that travels with the camera, fine near the line and one wide step beyond it
  const across: number[] = [-60, -14];
  for (let a = -REACH; a <= REACH + 1e-9; a += 1 / 14) across.push(a);
  across.push(9, 16, 40, 90);
  const along: number[] = [];
  for (let t = -2; t < AHEAD - 2; t += t < 20 ? 1 / 14 : 1 / 8) along.push(t);
  const places = new Float32Array(across.length * along.length * 3);
  const faces: number[] = [];
  along.forEach((t, j) => across.forEach((a, i) => {
    places.set([a, t, 0], (j * across.length + i) * 3);
    if (!i || !j) return;
    const k = j * across.length + i;
    faces.push(k - across.length - 1, k - across.length, k, k - across.length - 1, k, k - 1);
  }));
  const land = new THREE.BufferGeometry();
  land.setAttribute('position', new THREE.BufferAttribute(places, 3));
  land.setIndex(faces);
  const material = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...more });
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

  const dome = new THREE.BoxGeometry(2, 2, 2);
  const beam = new THREE.InstancedBufferGeometry();
  beam.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  beam.setIndex([0, 1, 2, 0, 2, 3]);
  const places2 = new THREE.InstancedBufferAttribute(new Float32Array(BEAMS), 1);
  beam.setAttribute('aZero', places2);
  const meshes = [
    new THREE.Mesh(dome, material(SKY_VERTEX, SKY_FRAGMENT, { side: THREE.BackSide, depthWrite: false })),
    new THREE.Mesh(land, material(LAND_VERTEX, LAND_FRAGMENT, { side: THREE.DoubleSide })),
    new THREE.Mesh(beam, material(BEAM_VERTEX, BEAM_FRAGMENT, { side: THREE.DoubleSide, ...glow })),
  ];
  meshes.forEach((m, i) => { m.frustumCulled = false; m.renderOrder = i; });
  scene.add(...meshes);

  // The primes, written on the horizon below their lights
  const numbers = PRIMES.map((p) => {
    const paper = document.createElement('canvas');
    paper.width = paper.height = 96;
    const pen = paper.getContext('2d')!;
    pen.font = 'italic 60px Georgia, serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = '#fff';
    pen.fillText(String(p), 48, 50);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: NUMBER_FRAGMENT, uniforms: { uText: { value: new THREE.CanvasTexture(paper) }, uSeen: { value: 0 } }, ...glow, depthTest: false,
    }));
    mesh.renderOrder = 5;
    scene.add(mesh);
    return mesh;
  });

  let ready = Math.floor((START - 2) * PER_UNIT); // the first row that has not been worked out
  /** Work out the ground as far as `height`, or until the time is up */
  const survey = (height: number, budget: number) => {
    const until = performance.now() + budget;
    const last = Math.floor(height * PER_UNIT);
    let any = false;
    while (ready <= last && performance.now() < until) {
      zetaRow(ready / PER_UNIT, values, (ready % ROWS) * COLUMNS * 4, 4);
      ready++;
      any = true;
    }
    if (any) strip.needsUpdate = true;
  };
  survey(START + AHEAD, calm ? 1e4 : 400);

  let look = 0;
  let lift = 0;
  const drift = { a: 0, h: 0 };
  let now = START;
  let front = 0;
  let zeros: number[] = zerosPast(START + AHEAD);
  let picked = -1;
  let since = 0; // seconds since a light was tapped
  let single = 0; // how far the sky has turned to that light's own wave
  let summed = -1;
  const sum = new Float32Array(lights.length);

  const paint = () => {
    const height = Math.min(front, SHARPEST);
    if (Math.abs(height - summed) > 0.25) { primeLights(zeros, Math.max(height, 1), SPAN[0], SPAN[1], sum); summed = height; }
    const g = picked >= 0 ? zeros[picked] : 0;
    for (let i = 0; i < lights.length; i++) {
      const u = SPAN[0] + ((SPAN[1] - SPAN[0]) * i) / (lights.length - 1);
      const v = single > 0 ? sum[i] * (1 - single) + single * 0.42 * (0.5 - 0.5 * Math.cos(g * u)) : sum[i];
      shown[i * 4] = THREE.DataUtils.toHalfFloat(v);
    }
    curtain.needsUpdate = true;
  };

  stage.run((dt, clock) => {
    if (!calm) now += dt * (0.55 + 1.05 * smooth((clock - 4) / 14));
    survey(now + AHEAD, 4);
    // The light runs ahead along the line, and finds the zeros one after another
    front = calm ? now + AHEAD - 4 : Math.min(now + AHEAD - 4, START + 3 + 3.2 * Math.max(0, clock - 4.5) + 0.16 * Math.max(0, clock - 4.5) ** 2);
    if (zeros[zeros.length - 1] < Math.max(now + AHEAD, 80)) zeros = zerosPast(now + AHEAD + 6);
    const first = zeros.findIndex((g) => g > now - 2);
    for (let i = 0; i < BEAMS; i++) places2.array[i] = zeros[first + i] ?? 1e6;
    places2.needsUpdate = true;
    beam.instanceCount = BEAMS;

    if (picked >= 0) {
      since += dt;
      if (since > 7 || zeros[picked] < now + 0.5) {
        say(`Now all ${zeros.filter((g) => g < Math.min(front, SHARPEST)).length} waves again, added together. They cancel almost everywhere, except at the primes and, faintly, their powers.`);
        picked = -1;
      }
    }
    single = calm ? (picked >= 0 ? 1 : 0) : Math.min(1, Math.max(0, single + (picked >= 0 ? dt : -dt) * 1.4));
    uniforms.uPicked.value = picked >= 0 ? zeros[picked] : 0;
    if (picked >= 0 || single === 0) paint();

    uniforms.uNow.value = now;
    uniforms.uFront.value = front;
    uniforms.uTime.value = calm ? 4 : clock;
    uniforms.uBright.value = calm ? 1 : smooth((clock - 7) / 8);
    look = Math.max(-0.75, Math.min(0.75, look + drift.a * dt));
    lift = Math.max(-0.12, Math.min(0.4, lift + drift.h * dt));
    drift.a *= Math.exp(-dt * 3);
    drift.h *= Math.exp(-dt * 3);
    const sway = calm ? 0 : clock;
    camera.position.set(0.95 + 0.3 * Math.sin(sway * 0.11), 1.62 + 0.14 * Math.sin(sway * 0.17), 0);
    const yaw = look - 0.05;
    const pitch = lift - 0.03;
    camera.lookAt(camera.position.x + Math.sin(yaw) * Math.cos(pitch), camera.position.y + Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    camera.updateMatrixWorld();
    const wide = uniforms.uSpan.value;
    numbers.forEach((m, i) => {
      const x = wide.x + ((wide.y - wide.x) * (Math.log(PRIMES[i]) - SPAN[0])) / (SPAN[1] - SPAN[0]);
      m.position.set(camera.position.x + x * 50, camera.position.y + 50 * 0.018, -50);
      m.scale.setScalar(50 * 0.052 * Math.min(1, (wide.y - wide.x) * 1.35));
      const at = Math.round(((Math.log(PRIMES[i]) - SPAN[0]) / (SPAN[1] - SPAN[0])) * (lights.length - 1));
      const strong = smooth((sum[at] / (Math.log(PRIMES[i]) / Math.sqrt(PRIMES[i])) - 0.6) / 0.35) * smooth((front - 34 - 5 * i) / 14);
      m.material.uniforms.uSeen.value = 2.4 * strong * (1 - single) * uniforms.uBright.value;
    });
  }, () => {
    camera.fov = size.w / size.h > 0.9 ? 40 : 52;
    camera.updateProjectionMatrix();
    const half = Math.min(0.56, 0.9 * Math.tan((camera.fov * Math.PI) / 360) * (size.w / size.h));
    uniforms.uSpan.value.set(-half - 0.05, half - 0.05);
  });

  return {
    drag(dx, dy) {
      look -= dx * 0.0016;
      lift += dy * 0.0012;
      if (!calm) { drift.a = -dx * 0.02; drift.h = dy * 0.015; }
    },
    tap(x, y) {
      // The lit zero whose beam is nearest to the finger
      let best = Infinity;
      const at = new THREE.Vector3();
      zeros.forEach((g, i) => {
        if (g < now + 2 || g > front || g > now + 45) return;
        const ends = [-0.4, 1.8].map((h) => at.set(0, h, -(g - now)).project(camera).clone());
        const [ax, bx] = ends.map((e) => ((e.x + 1) / 2) * size.w);
        const [ay, by] = ends.map((e) => ((1 - e.y) / 2) * size.h);
        const s = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        const d = Math.hypot(x - ax - s * (bx - ax), y - ay - s * (by - ay));
        if (d < best) { best = d; picked = i; }
      });
      if (best === Infinity) return;
      since = 0;
      say(`This is zero number ${picked + 1}, at height ${zeros[picked].toFixed(3)}. In the sky is its wave alone, with no sign of a prime.`);
    },
    dispose() {
      strip.dispose();
      curtain.dispose();
      numbers.forEach((m) => m.material.uniforms.uText.value.dispose());
      stage.dispose();
    },
  };
}
