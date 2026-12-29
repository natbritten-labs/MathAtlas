import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { FINISH } from '@/components/shared/room/finish';
import { disposeObject3D } from '@/components/shared/disposeThree';
import {
  colourOf, compose, fillSpace, lift, onSphere, STILL, turnAbout, turnPoint, undo, type Fibre, type Turn, type Vec3,
} from '@/lib/hopf-fibration/room';
import {
  BALL_FRAGMENT, BALL_VERTEX, BEAD_FRAGMENT, BEAD_VERTEX, THREAD_FRAGMENT, THREAD_VERTEX,
} from './shaders';

const FIELD = 24;
const PICKS = 24;
/** Where you stand at first: facing the opening pair squarely, one circle to each side */
const START = -0.08;
const REACH = 3.3;
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
// The room stands the vertical axis up the screen: (x, y, z) in the maths is (x, z, −y) on screen.
const toMaths = (v: THREE.Vector3): Vec3 => [v.x, -v.z, v.y];

export interface RoomOptions {
  calm: boolean;
  onPicks: (count: number) => void;
  onBall: (ball: { x: number; y: number; r: number }) => void;
}

export interface Room {
  /** Roll the ball by a drag in CSS pixels */
  roll(dx: number, dy: number): void;
  grab(): void;
  release(): void;
  orbit(dx: number, dy: number): void;
  /** Show the circle under the pointer, in CSS pixels from the room's corner, or null for none */
  hover(at: { x: number; y: number } | null): void;
  tap(at: { x: number; y: number }): void;
  tapFront(): void;
  fill(): void;
  dispose(): void;
}

export function createRoom(container: HTMLElement, options: RoomOptions): Room | null {
  const renderer = createRenderer(container, 420, { antialias: false, powerPreference: 'high-performance' });
  if (!renderer) return null;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD, 1, 0.1, 60);

  // The threads. One geometry (position = [along, around, 0]) is drawn once per circle.
  const field: Fibre[] = fillSpace(small ? 0.7 : 1);
  const total = field.length + PICKS + 1; // the last one follows the pointer
  const HOVER = total - 1;
  const [along, around] = small ? [150, 6] : [240, 8];
  const strip: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= along; i++) {
    for (let j = 0; j < around; j++) {
      strip.push(i / along, (j / around) * 2 * Math.PI, 0);
      if (i === along) continue;
      const [a, b] = [i * around + j, i * around + ((j + 1) % around)];
      faces.push(a, a + around, b, b, a + around, b + around);
    }
  }
  const pairs = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4);
  const colours = new THREE.InstancedBufferAttribute(new Float32Array(total * 3), 3);
  const states = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4);
  states.setUsage(THREE.DynamicDrawUsage);
  const place = (i: number, point: Vec3, colour = colourOf(point)) => {
    pairs.setXYZW(i, ...lift(point));
    colours.setXYZ(i, ...colour);
    pairs.needsUpdate = colours.needsUpdate = true;
  };
  field.forEach((f, i) => place(i, f.point));

  const instanced = (source: THREE.BufferGeometry) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = source.index;
    g.setAttribute('position', source.getAttribute('position'));
    g.setAttribute('aPair', pairs);
    g.setAttribute('aColour', colours);
    g.setAttribute('aState', states);
    g.instanceCount = total;
    return g;
  };
  const tube = new THREE.BufferGeometry();
  tube.setIndex(faces);
  tube.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));

  const uTurn = { value: new THREE.Vector4(...STILL) };
  const uTime = { value: 0 };
  const uReach = { value: REACH };
  const uAway = { value: 10 };
  const uBall = { value: new THREE.Vector3() };
  const uBallSize = { value: 0.2 };
  const threads = new THREE.Mesh(
    instanced(tube),
    new THREE.ShaderMaterial({
      vertexShader: THREAD_VERTEX, fragmentShader: THREAD_FRAGMENT, side: THREE.DoubleSide,
      uniforms: { uTurn, uTime, uAway, uReach },
    }),
  );
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 40),
    new THREE.ShaderMaterial({
      vertexShader: BALL_VERTEX, fragmentShader: BALL_FRAGMENT, transparent: true, depthWrite: false,
      uniforms: { uHover: { value: 0 } },
    }),
  );
  const beads = new THREE.Mesh(
    instanced(new THREE.IcosahedronGeometry(1, 2)),
    new THREE.ShaderMaterial({
      vertexShader: BEAD_VERTEX, fragmentShader: BEAD_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTurn, uReach, uBall, uBallSize },
    }),
  );
  threads.frustumCulled = beads.frustumCulled = false;
  ball.renderOrder = 1;
  beads.renderOrder = 2;
  scene.add(threads, ball, beads);

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
  );
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.26, 0.55, 0.5);
  const finish = new ShaderPass(FINISH);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(finish);

  // ---- state
  let turn: Turn = STILL;
  let clock = options.calm ? 1e3 : 0;
  let azimuth = START;
  let height = 0.42;
  const spin = new THREE.Vector3(); // how fast the ball rolls, about an axis in room space
  const drift = { a: 0, h: 0 };
  let held = false;
  let touched = -1e9;
  let picks: { born: number }[] = [];
  let next = 0;
  let mine = 0; // 0: the whole field, 1: only your circles
  let hovering = 0;
  let hoverOn = false;
  let pixels = { x: 0, y: 0, r: 60 };
  let size = { w: 1, h: 1 };
  let ratio = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75);

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    size = { w, h };
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // Sit the threads a little above the middle, and leave the ball its own space below
    camera.setViewOffset(w, h, 0, Math.round(h * 0.03), w, h);
    const r = Math.round(Math.min(92, Math.max(62, h * 0.098)));
    pixels = { x: w / 2, y: h - r - Math.max(58, h * 0.075), r };
    finish.uniforms.uAspect.value = w / h;
    options.onBall(pixels);
  };

  const ray = new THREE.Raycaster();
  const toClip = (x: number, y: number) => new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2);

  const settle = () => {
    // On a narrow screen step back, so the ring still fits
    const distance = 11.4 * Math.max(1, 1.02 / Math.pow(camera.aspect, 0.78));
    camera.position.set(
      Math.sin(azimuth) * Math.cos(height), Math.sin(height), Math.cos(azimuth) * Math.cos(height),
    ).multiplyScalar(distance);
    uAway.value = distance;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    ray.setFromCamera(toClip(pixels.x, pixels.y), camera);
    const away = 3;
    uBall.value.copy(ray.ray.origin).addScaledVector(ray.ray.direction, away);
    uBallSize.value = (pixels.r / size.h) * 2 * Math.tan((FIELD * Math.PI) / 360) * away;
    ball.position.copy(uBall.value);
    ball.scale.setScalar(uBallSize.value);
  };

  /** The point of the ball under a place on screen, or null if it misses */
  const pointAt = (x: number, y: number): Vec3 | null => {
    ray.setFromCamera(toClip(x, y), camera);
    const hit = ray.ray.intersectSphere(new THREE.Sphere(uBall.value, uBallSize.value), new THREE.Vector3());
    if (!hit) return null;
    return turnPoint(undo(turn), toMaths(hit.sub(uBall.value).normalize()));
  };

  const rollBy = (axis: THREE.Vector3, angle: number) => { turn = compose(turnAbout(toMaths(axis), angle), turn); };
  const touch = () => {
    touched = performance.now();
    // Whoever reaches in before the opening is over gets the whole room straight away
    if (clock < 14) clock = Math.max(clock, 9.4);
  };

  const pick = (point: Vec3) => {
    touch();
    const slot = next++ % PICKS;
    // Your own circles each get a different colour, so you can follow how they link
    place(field.length + slot, point, colourOf(onSphere(0, slot * 2.39996)));
    picks[slot] = { born: clock };
    hoverOn = false; // the new circle takes over from the one that followed the pointer
    options.onPicks(picks.length);
  };

  // ---- drawing
  let frame = 0;
  let last = performance.now();
  let visible = true;
  let slow = 0;
  let measured = 0;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const real = (now - last) / 1000;
    last = now;
    if (!visible) return;
    const dt = Math.min(real, 0.05);
    clock += dt;
    uTime.value = finish.uniforms.uTime.value = options.calm ? 0 : clock;

    // If this device cannot keep up, draw fewer pixels
    if (real < 0.2 && clock > 2) {
      slow += real;
      if (++measured === 50) {
        if (slow / measured > 0.026 && ratio > 1) { ratio = Math.max(1, ratio * 0.78); resize(); }
        slow = measured = 0;
      }
    }

    // Left alone, the ball rolls slowly by itself
    const idle = options.calm ? 0 : ease((clock - 13) / 4) * ease((now - touched - 2500) / 3000);
    if (!held) {
      const w = clock * 0.05;
      const wander = new THREE.Vector3(Math.cos(w), 0.35 * Math.sin(w * 1.7), Math.sin(w)).multiplyScalar(0.15 * idle);
      const speed = spin.clone().add(wander);
      if (speed.length() > 1e-5) rollBy(speed, speed.length() * dt);
      spin.multiplyScalar(Math.exp(-dt * 1.5));
    }
    azimuth += (drift.a + (options.calm ? 0 : 0.035)) * dt;
    height = Math.min(1.35, Math.max(-1.2, height + drift.h * dt));
    drift.a *= Math.exp(-dt * 3);
    drift.h *= Math.exp(-dt * 3);
    uTurn.value.set(...turn);
    settle();

    mine += ((picks.length ? 1 : 0) - mine) * (1 - Math.exp(-dt * 4));
    hovering += ((hoverOn ? 1 : 0) - hovering) * (1 - Math.exp(-dt * 10));
    ball.material.uniforms.uHover.value = hovering;
    const quiet = Math.max(mine, hovering * 0.7);
    field.forEach((f, i) => {
      const grown = ease((clock - f.birth) / (i < 2 ? 2 : 1.5));
      const lead = i < 2 ? 1 - ease((clock - 7) / 2) : 0;
      states.setXYZW(i, grown, (0.0125 + 0.012 * lead) * (1 - 0.72 * quiet), 1 - 0.93 * quiet, i * 2.399);
    });
    for (let k = 0; k < PICKS; k++) {
      const p = picks[k];
      states.setXYZW(field.length + k, p ? (options.calm ? 1 : ease((clock - p.born) / 1.3)) : 0, 0.028, 1.15, 0);
    }
    states.setXYZW(HOVER, hovering > 0.02 ? 1 : 0, 0.026 * hovering, 1.35 * hovering, 0);
    states.needsUpdate = true;
    composer.render(dt);
  };

  const sizes = new ResizeObserver(resize);
  sizes.observe(container);
  // While the room fills the window, the site's floating search button steps aside (globals.css)
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    document.documentElement.toggleAttribute('data-in-room', entry.intersectionRatio > 0.6);
  }, { threshold: [0, 0.6] });
  sight.observe(container);
  resize();
  settle();
  frame = requestAnimationFrame(draw);

  const axisFor = (dx: number, dy: number) => {
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    return right.multiplyScalar(dy).add(up.multiplyScalar(dx));
  };
  let lastRoll = 0;
  return {
    grab() { held = true; spin.set(0, 0, 0); touch(); lastRoll = performance.now(); },
    release() { held = false; if (performance.now() - lastRoll > 80) spin.set(0, 0, 0); touch(); },
    roll(dx, dy) {
      const axis = axisFor(dx, dy).divideScalar(pixels.r);
      const angle = axis.length();
      if (!angle) return;
      rollBy(axis, angle);
      const now = performance.now();
      const gap = Math.max(8, now - lastRoll) / 1000;
      lastRoll = now;
      if (!options.calm) spin.lerp(axis.divideScalar(gap).clampLength(0, 5), 0.35);
      touch();
    },
    orbit(dx, dy) {
      azimuth -= dx * 0.005;
      height = Math.min(1.35, Math.max(-1.2, height + dy * 0.005));
      if (!options.calm) { drift.a = -dx * 0.09; drift.h = dy * 0.09; }
      touch();
    },
    hover(at) {
      const point = at && pointAt(at.x, at.y);
      hoverOn = !!point;
      if (point) place(HOVER, point);
    },
    tap(at) { const point = pointAt(at.x, at.y); if (point) pick(point); },
    tapFront() { const point = pointAt(pixels.x, pixels.y); if (point) pick(point); },
    fill() { picks = []; next = 0; touch(); options.onPicks(0); },
    dispose() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      document.documentElement.removeAttribute('data-in-room');
      disposeObject3D(scene);
      tube.dispose();
      bloom.dispose();
      finish.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      removeFallback(container);
    },
  };
}
