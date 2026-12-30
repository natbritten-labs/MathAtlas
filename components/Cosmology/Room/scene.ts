import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { boxMass, course, findKnots, waveSizes, type Knot } from '@/lib/cosmology/room';
import {
  COARSE_FRAGMENT, GRAVITY_FRAGMENT, LIGHT_FRAGMENT, NOISE_FRAGMENT, NOW_FRAGMENT, RIPPLE_FRAGMENT, SHARE_FRAGMENT, SHARE_VERTEX,
  SPECK_FRAGMENT, SPECK_VERTEX, STAR_FRAGMENT, START_FRAGMENT, STEP_FRAGMENT, WAVES_FRAGMENT,
} from './shaders';

const FILL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const STEPS = 80;
/** Seconds of quiet at the start, seconds from the first ripples to today, and seconds of going back */
const QUIET = 2.5;
const GROWING = 20.5;
const REWIND = 2.6;
/** The ripples are never drawn fainter than they were at this scale factor */
const EARLIEST = 0.17;
/** How far from its middle a knot is weighed, in blocks of 2 × 2 × 2 cells */
const REACH = 2;
/** How far ahead the middle of the visible ball of matter lies, in boxes */
const AHEAD = 0.42;
/** Slices in a row, for a cube of side n kept on a flat sheet */
const rowOf = (n: number) => 2 ** Math.ceil(Math.log2(n) / 2);

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.08, radius: 0.1, threshold: 0.75 }, sharpness: { max: small ? 1.5 : 1.75, min: 0.8 }, glow: 0.35,
  });
  if (!stage) return null;
  const { renderer, scene, camera } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  // A phone gets a smaller piece of the universe at much the same sharpness, in an eighth of the memory
  const mesh = small ? 64 : 128;
  const side = mesh;
  const blocksWide = mesh / 2;
  /** Width of the box in Mpc/h */
  const wide = small ? 64 : 100;
  /** What you see is `scale` boxes across. A small box is repeated to fill it, which its joined faces allow. */
  const scale = small ? 1.6 : 1;
  const period = Math.ceil(scale);
  const most = side ** 3 * (small ? 8 : 3);
  const plan = course(STEPS);

  // ---- the sheets that hold the matter, the waves and the particles
  const sheet = (n: number, type: THREE.TextureDataType = THREE.FloatType, format: THREE.PixelFormat = THREE.RGBAFormat) =>
    new THREE.WebGLRenderTarget(n * rowOf(n), (n * n) / rowOf(n), {
      type, format, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false,
    });
  const matter = sheet(mesh, THREE.HalfFloatType, THREE.RedFormat);
  const blocks = sheet(blocksWide);
  const present = sheet(side);
  let [waves, spare, places, placesNext, momenta, momentaNext] = [mesh, mesh, side, side, side, side].map((n) => sheet(n));
  const seen = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const sizes = new THREE.DataTexture(waveSizes(wide, mesh, 256), 256, 1, THREE.RedFormat, THREE.FloatType);
  sizes.needsUpdate = true;

  // ---- one material for each thing that is done to them
  const cubes = { uMesh: { value: new THREE.Vector2(mesh, rowOf(mesh)) }, uSide: { value: new THREE.Vector2(side, rowOf(side)) } };
  const brush = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) => new THREE.ShaderMaterial({
    vertexShader: FILL_VERTEX, fragmentShader, depthTest: false, depthWrite: false, uniforms: { ...cubes, ...uniforms },
  });
  const tex = () => ({ value: null as THREE.Texture | null });
  const brushes = {
    noise: brush(NOISE_FRAGMENT, { uSeed: { value: 0 } }),
    wave: brush(WAVES_FRAGMENT, { uFrom: tex(), uAxis: { value: 0 }, uDone: { value: 1 }, uWay: { value: -1 } }),
    ripple: brush(RIPPLE_FRAGMENT, { uFrom: tex(), uSizes: { value: sizes }, uMost: { value: mesh } }),
    gravity: brush(GRAVITY_FRAGMENT, { uFrom: tex() }),
    start: brush(START_FRAGMENT, { uShift: tex(), uAmount: { value: 0 }, uRipple: { value: plan.shift }, uPlace: { value: true } }),
    step: brush(STEP_FRAGMENT, { uPlaces: tex(), uMomenta: tex(), uPull: tex(), uDrift: { value: 0 }, uKick: { value: 0 }, uPlace: { value: true } }),
    now: brush(NOW_FRAGMENT, { uPlaces: tex(), uMomenta: tex(), uDrift: { value: 0 }, uPart: { value: 0 }, uFlow: { value: 1 }, uBoost: { value: 1 } }),
    coarse: brush(COARSE_FRAGMENT, { uFrom: tex(), uBlocks: { value: new THREE.Vector2(blocksWide, rowOf(blocksWide)) } }),
  };
  const bench = new THREE.Scene();
  const page = screenFiller(brushes.noise);
  bench.add(page);
  const paint = (what: THREE.ShaderMaterial, onto: THREE.WebGLRenderTarget) => {
    page.material = what;
    renderer.setRenderTarget(onto);
    renderer.render(bench, camera);
    renderer.setRenderTarget(null);
  };

  const additive = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
  const list = (count: number, material: THREE.ShaderMaterial) => {
    const points = new THREE.Points(new THREE.BufferGeometry(), material);
    points.geometry.setDrawRange(0, count);
    points.frustumCulled = false;
    return points;
  };
  const sharer = list(side ** 3, new THREE.ShaderMaterial({
    vertexShader: SHARE_VERTEX, fragmentShader: SHARE_FRAGMENT, ...additive,
    uniforms: { ...cubes, uPlaces: tex(), uMomenta: tex(), uDrift: { value: 0 }, uCorner: { value: new THREE.Vector3() } },
  }));
  const sharing = new THREE.Scene();
  sharing.add(sharer);

  // ---- the picture
  const view = {
    ...cubes, uNow: { value: present.texture }, uSpread: { value: 1 }, uPeriod: { value: period }, uScale: { value: scale },
    uEye: { value: new THREE.Vector3() }, uLook: { value: new THREE.Matrix3() }, uAhead: { value: AHEAD },
    uView: { value: new THREE.Vector2(1, 1) }, uRows: { value: 1 }, uTime: { value: 0 }, uYoung: { value: 1 },
  };
  const specks = list(most, new THREE.ShaderMaterial({
    vertexShader: SPECK_VERTEX, fragmentShader: SPECK_FRAGMENT, ...additive, uniforms: { ...view, uLight: { value: 1 } },
  }));
  const stars = list(most / 6, new THREE.ShaderMaterial({
    vertexShader: SPECK_VERTEX, fragmentShader: STAR_FRAGMENT, defines: { STARS: '' }, ...additive, uniforms: { ...view, uLight: { value: 1 } },
  }));
  const crowd = new THREE.Scene();
  crowd.add(specks);
  const lit = screenFiller(new THREE.ShaderMaterial({
    vertexShader: FILL_VERTEX, fragmentShader: LIGHT_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uMatter: { value: seen.texture }, uShow: { value: 0 } },
  }));
  lit.renderOrder = -1;
  scene.add(lit, stars);

  // ---- growing the web. Each step is cut into small jobs, spread over the pictures until it is due.
  let jobs: (() => void)[] = [];
  let step = 0;   // steps finished
  let part = 0;   // of the step that is being shown
  let seed = 3;
  let knots: Knot[] = [];
  let gone = false;
  const transform = (way: 1 | -1) => {
    for (let axis = 0; axis < 3; axis++) for (let done = 1; done < mesh; done *= 2) {
      jobs.push(() => {
        const u = brushes.wave.uniforms;
        u.uFrom.value = waves.texture;
        u.uAxis.value = axis;
        u.uDone.value = done;
        u.uWay.value = way;
        paint(brushes.wave, spare);
        [waves, spare] = [spare, waves];
      });
    }
  };
  const turnInto = (what: THREE.ShaderMaterial) => jobs.push(() => {
    what.uniforms.uFrom.value = waves.texture;
    paint(what, spare);
    [waves, spare] = [spare, waves];
  });
  const lookForKnots = () => {
    brushes.coarse.uniforms.uFrom.value = matter.texture;
    paint(brushes.coarse, blocks);
    const { width, height } = blocks;
    const born = seed;
    renderer.readRenderTargetPixelsAsync(blocks, 0, 0, width, height, new Float32Array(width * height * 4)).then((got) => {
      if (gone || born !== seed) return;
      const row = rowOf(blocksWide);
      const one = findKnots((i) => {
        const [x, y, z] = [i % blocksWide, Math.floor(i / blocksWide) % blocksWide, Math.floor(i / blocksWide ** 2)];
        return got[4 * (x + blocksWide * (z % row) + width * (y + blocksWide * Math.floor(z / row)))];
      }, blocksWide, REACH, 60);
      const copies = Array.from({ length: period ** 3 }, (_, i) => [i % period, Math.floor(i / period) % period, Math.floor(i / period ** 2)]);
      knots = one.flatMap((k) => copies.map((c) => ({ ...k, at: k.at.map((v, axis) => v + c[axis]) as Knot['at'] })));
    }).catch(() => { /* without a list of knots you can still look around */ });
  };
  /** Work out the pull at the places where the present step ends */
  const planStep = () => {
    const u = sharer.material.uniforms;
    for (let i = 0; i < 8; i++) jobs.push(() => {
      u.uPlaces.value = places.texture;
      u.uMomenta.value = momenta.texture;
      u.uDrift.value = plan.drift[step];
      u.uCorner.value.set(i & 1, (i >> 1) & 1, i >> 2);
      renderer.setRenderTarget(matter);
      if (!i) renderer.clear();
      renderer.autoClear = false;
      renderer.render(sharing, camera);
      renderer.autoClear = true;
      renderer.setRenderTarget(null);
    });
    if (step === STEPS - 1 || (step > STEPS * 0.5 && step % 8 === 0)) jobs.push(lookForKnots);
    jobs.push(() => {
      brushes.wave.uniforms.uFrom.value = matter.texture;
      brushes.wave.uniforms.uAxis.value = 0;
      brushes.wave.uniforms.uDone.value = 1;
      brushes.wave.uniforms.uWay.value = -1;
      paint(brushes.wave, waves);
    });
    const from = jobs.length;
    transform(-1);
    jobs.splice(from, 1); // the first round has just been done, straight from the matter
    turnInto(brushes.gravity);
    transform(1);
  };
  const endStep = () => {
    const u = brushes.step.uniforms;
    u.uPlaces.value = places.texture;
    u.uMomenta.value = momenta.texture;
    u.uPull.value = waves.texture;
    u.uDrift.value = plan.drift[step];
    u.uKick.value = plan.kick[step];
    u.uPlace.value = true;
    paint(brushes.step, placesNext);
    u.uPlace.value = false;
    paint(brushes.step, momentaNext);
    [places, placesNext, momenta, momentaNext] = [placesNext, places, momentaNext, momenta];
    step++;
    part = 0;
    if (step < STEPS) planStep();
  };
  const work = (count = jobs.length) => { for (const job of jobs.splice(0, count)) job(); };
  const begin = () => {
    jobs = [];
    knots = [];
    step = part = 0;
    brushes.noise.uniforms.uSeed.value = seed;
    paint(brushes.noise, waves);
    transform(-1);
    turnInto(brushes.ripple);
    transform(1);
    work();
    const u = brushes.start.uniforms;
    u.uShift.value = waves.texture;
    u.uPlace.value = true;
    u.uAmount.value = plan.shift;
    paint(brushes.start, places);
    u.uPlace.value = false;
    u.uAmount.value = plan.pace;
    paint(brushes.start, momenta);
    planStep();
  };

  // ---- the age of what you see, in the corner
  const age = document.createElement('div');
  age.setAttribute('aria-hidden', 'true');
  age.style.cssText = 'position:absolute;left:0;right:0;bottom:4.6rem;text-align:center;pointer-events:none;font:italic 1rem Georgia,serif;color:rgb(255 255 255/.8);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12),0 0 22px rgb(4 5 12);background:radial-gradient(11rem 1.7rem,rgb(4 5 12/.72),transparent);font-variant-numeric:tabular-nums;transition:opacity 1.6s;opacity:0';
  container.appendChild(age);
  const tellAge = () => {
    const years = plan.age[step] + ((plan.age[step + 1] ?? 0) - plan.age[step]) * (step < STEPS ? part : 0);
    const text = years < 1
      ? `${Math.round(years * 100) * 10} million years after the Big Bang`
      : `${years.toFixed(1)} billion years after the Big Bang${step === STEPS ? ': today' : ''}`;
    if (age.textContent !== text) age.textContent = text;
  };

  // ---- flying
  const eye = new THREE.Vector3(0.5, 0.5, 0.5);
  const heading = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0.6, 0.1));
  const [right, up, ahead, way, turn] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const tilt = new THREE.Quaternion();
  let goal: Knot | null = null;
  /** How near to go to a knot. A narrow screen needs more distance to show what hangs on it. */
  const far = small ? 0.42 : 0.34;
  let stop = far;
  let circling = 0; // seconds spent at a knot
  let idle = 1e3;   // seconds since you steered
  let speed = 0.03;
  const lookRound = (yaw: number, pitch: number, roll = 0) => {
    heading.multiply(tilt.setFromEuler(new THREE.Euler(pitch, yaw, roll))).normalize();
  };
  /** From you to a knot, as far as it looks, by way of the ball of matter that is drawn */
  const toward = (k: Knot, out: THREE.Vector3) => {
    out.set(...k.at).sub(eye).addScaledVector(ahead, -AHEAD * scale).divideScalar(period);
    out.set(out.x - Math.round(out.x), out.y - Math.round(out.y), out.z - Math.round(out.z));
    return out.multiplyScalar(period / scale).addScaledVector(ahead, AHEAD);
  };
  const directions = () => {
    right.set(1, 0, 0).applyQuaternion(heading);
    up.set(0, 1, 0).applyQuaternion(heading);
    ahead.set(0, 0, -1).applyQuaternion(heading);
  };
  /** The next knot of the flight: a heavy one, not far off the way we are going */
  const choose = () => {
    let best: Knot | null = null;
    let most = 0;
    for (const k of knots) {
      const d = toward(k, way).length();
      const straight = way.dot(ahead) / d;
      if (k === goal || d < far + 0.02 || d > 0.75 || straight < 0.6) continue;
      const worth = Math.sqrt(k.share) * straight * straight;
      if (worth > most) { most = worth; best = k; }
    }
    goal = best;
    stop = far;
    circling = 0;
  };
  const fly = (dt: number) => {
    directions();
    // Keep out of the knots, where there would be nothing to see but specks
    for (const k of knots) {
      const d = toward(k, way).length();
      if (d < 0.2) eye.addScaledVector(way, (-0.12 * scale * (0.2 - d) * dt) / Math.max(d, 0.02));
    }
    let wish = step < STEPS / 2 ? 0.03 : 0.014;
    let aside = 0;
    if (goal && idle > 1.5) {
      const d = toward(goal, way).length();
      way.divideScalar(d);
      const close = smooth((stop + 0.1 - d) / 0.12);
      wish = 0.07 * (1 - close) * smooth((d - stop + 0.04) / 0.2) + 0.006 * (1 - close);
      aside = 0.03 * close;
      // Turn towards it, gently
      turn.set(way.dot(right), way.dot(up), way.dot(ahead));
      const rate = Math.min(1, dt * 0.55);
      lookRound(-Math.atan2(turn.x, Math.max(0.2, turn.z)) * rate, Math.atan2(turn.y, Math.max(0.2, turn.z)) * rate);
      if (close > 0.5) circling += dt;
      if (circling > 10) choose();
    } else lookRound(0.006 * dt, 0.003 * dt);
    lookRound(0, 0, 0.006 * dt);
    speed += (wish - speed) * Math.min(1, dt * 0.9);
    directions();
    eye.addScaledVector(ahead, speed * scale * dt).addScaledVector(right, aside * scale * dt);
    // Round and round the same boxes, so that the numbers stay small
    eye.set(...eye.toArray().map((v) => v - period * Math.floor(v / period)) as [number, number, number]);
  };

  let undo = 0; // from 1 down to 0 while the universe goes back to its beginning
  let fresh = 1; // from 0 to 1 while new ripples swell up
  let quiet = QUIET;
  let shown = 0;
  let finished = 0; // seconds since the web reached today
  let again = false;
  let count = most;
  let late = 0;
  let pictures = 0;
  begin();
  stage.run((dt, clock) => {
    if (undo > 0) {
      undo = Math.max(0, undo - (calm ? 1 : dt / REWIND));
      if (!undo) { seed++; begin(); quiet = 0.8; fresh = calm ? 1 : 0; }
    } else if (step < STEPS) {
      if (calm) {
        for (let i = 0; i < 2 && step < STEPS; i++) { work(); endStep(); }
      } else if (quiet > 0) quiet -= dt;
      else {
        part = Math.min(1, part + (dt * STEPS) / GROWING);
        // Enough jobs in each picture to be ready in time, and never so many that it stutters
        const left = ((1 - part) * GROWING) / STEPS / Math.max(dt, 0.004);
        work(Math.min(14, Math.ceil(jobs.length / Math.max(1, left))));
        if (part === 1 && !jobs.length) endStep();
      }
      if (step === STEPS && again) say('The ripples were as strong as before, only in other places. So it is the same kind of web, with every thread somewhere new.');
    }
    const ready = !calm || (step === STEPS && !undo);
    shown = calm ? (ready ? 1 : 0) : Math.min(1, shown + dt / 1.2);
    fresh = Math.min(1, fresh + dt / 1.5);
    idle += dt;
    if (!calm) {
      if (knots.length && !undo && !goal && idle > 6) choose();
      fly(dt);
    } else directions();

    // If this device cannot keep up, draw fewer specks
    late += dt;
    if (++pictures === 50) {
      if (late / pictures > 0.021 && clock > 4 && count > most / 6) count *= 0.75;
      late = pictures = 0;
    }
    specks.geometry.setDrawRange(0, Math.floor(count));
    const now = brushes.now.uniforms;
    now.uPlaces.value = places.texture;
    now.uMomenta.value = momenta.texture;
    now.uDrift.value = plan.drift[step] ?? 0;
    now.uPart.value = step < STEPS ? part : 1;
    now.uFlow.value = 34 / plan.a[step] ** 1.3;
    const size = plan.a[step] + ((plan.a[step + 1] ?? 1) - plan.a[step]) * part;
    now.uBoost.value = undo ? 1 : Math.hypot(size, EARLIEST) / size;
    paint(brushes.now, present);
    view.uSpread.value = undo ? smooth(undo) : smooth(fresh);
    view.uEye.value.copy(eye);
    view.uLook.value.set(right.x, up.x, ahead.x, right.y, up.y, ahead.y, right.z, up.z, ahead.z);
    view.uTime.value = calm ? 0 : clock;
    // Before anything has gathered, the matter is faint: let the eye get used to the dark
    const young = undo ? (1 - undo) ** 4 : 1 - smooth(plan.a[step] / 0.3);
    specks.material.uniforms.uLight.value = 0.9 * (1 + 0.6 * young) * (128 ** 3 / count) * (period / scale) ** 3;
    view.uYoung.value = young;
    stars.material.uniforms.uLight.value = shown * 0.8;
    (lit.material as THREE.ShaderMaterial).uniforms.uShow.value = shown;
    renderer.setRenderTarget(seen);
    renderer.render(crowd, camera);
    renderer.setRenderTarget(null);
    tellAge();
    if (step === STEPS && !undo) finished += dt; else finished = 0;
    age.style.opacity = undo || !ready || (!calm && finished > 8) ? '0' : '1';
  }, () => {
    const { w, h } = stage.size;
    const tall = Math.max(0.6, 0.42 / (w / h));
    view.uView.value.set((tall * w) / h, tall);
    view.uRows.value = stage.rows;
    seen.setSize(Math.round((stage.rows * w) / h), Math.round(stage.rows));
  });

  return {
    drag(dx, dy) {
      const pace = (2 * view.uView.value.y) / stage.size.h;
      directions();
      lookRound(dx * pace, dy * pace);
      idle = 0;
      goal = null;
    },
    tap(x, y) {
      directions();
      const [sx, sy] = [(2 * x) / stage.size.w - 1, 1 - (2 * y) / stage.size.h + 0.1];
      let best: Knot | null = null;
      let least = small ? 44 : 60;
      for (const k of knots) {
        toward(k, way);
        const z = way.dot(ahead);
        if (z < 0.03 || z > 0.85) continue;
        const { x: tx, y: ty } = view.uView.value;
        const off = Math.hypot(((way.dot(right) / (z * tx) - sx) * stage.size.w) / 2, ((way.dot(up) / (z * ty) - sy) * stage.size.h) / 2);
        if (off < least) { least = off; best = k; }
      }
      if (best && !undo) {
        goal = best;
        stop = far - 0.1;
        circling = 0;
        idle = 1e3;
        const suns = (best.share * boxMass(wide)) / 1e12;
        say(`This knot holds about ${Number(suns.toPrecision(1)).toLocaleString('en-GB')} trillion times the mass of the Sun. Most of it is dark matter.`);
        if (calm) {
          // Go there at once, and stop a little way off
          const d = toward(best, way).length();
          eye.addScaledVector(way, scale * (1 - stop / d));
          heading.setFromUnitVectors(new THREE.Vector3(0, 0, -1), way.divideScalar(d));
        }
      } else if (!undo) {
        undo = 1;
        again = true;
        goal = null;
        say('Back to the beginning, with new ripples.');
      }
    },
    dispose() {
      gone = true;
      age.remove();
      [matter, blocks, present, waves, spare, places, placesNext, momenta, momentaNext, seen].forEach((t) => t.dispose());
      sizes.dispose();
      Object.values(brushes).forEach((b) => b.dispose());
      page.geometry.dispose();
      for (const p of [specks, sharer]) { p.geometry.dispose(); p.material.dispose(); }
      stage.dispose();
    },
  };
}
