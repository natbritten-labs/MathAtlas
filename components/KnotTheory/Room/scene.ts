import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { KNOTS, milnor, type TorusKnot } from '@/lib/knots/pages';
import { FILM_FRAGMENT } from './shader';

const TAU = 2 * Math.PI;
/** The wire is drawn, then the film closes in from it. In seconds. */
const WIRE_DONE = 5;
const FILM_FROM = 6;
const FILM_TIME = 4.5;
/** After a pop: the hole opens, the wire goes, and a new knot is drawn */
const POP = 0.75;
const REST = 0.9;
/** The film looks its best about here */
const FIRST_PAGE = 0.6;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.32, radius: 0.6, threshold: 0.6 }, sharpness: { max: 1.5, min: 0.6 }, glow: 0.5,
  });
  if (!stage) return null;
  const uniforms = {
    uAspect: { value: 1 }, uTurn: { value: new THREE.Matrix3() }, uEye: { value: new THREE.Vector3() },
    uTan: { value: 0.4 }, uShift: { value: 0.1 }, uPixel: { value: 0.001 }, uTime: { value: 0 },
    uPQ: { value: [3, 2] }, uUV: { value: new THREE.Vector2() }, uPage: { value: FIRST_PAGE }, uWobble: { value: 0 },
    uDrawn: { value: new THREE.Vector2(0, 0) }, uGrown: { value: 0 }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uLight: { value: 1 },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: FILM_FRAGMENT, uniforms, depthTest: false, depthWrite: false,
  })));

  let knot: TorusKnot = KNOTS[0];
  const tie = (next: TorusKnot) => {
    knot = next;
    uniforms.uPQ.value = [next.p, next.q];
    uniforms.uUV.value.set(next.u, next.v);
  };
  tie(knot);

  let azimuth = 0.5;
  let height = 1.12;
  const drift = { a: 0, h: 0 };
  let distance = 6;
  const [right, up, back] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const settle = () => {
    // The knot's axis is z, and stands up in the room
    back.set(Math.cos(height) * Math.cos(azimuth), Math.cos(height) * Math.sin(azimuth), Math.sin(height));
    right.set(-Math.sin(azimuth), Math.cos(azimuth), 0);
    up.crossVectors(back, right);
    uniforms.uEye.value.copy(back).multiplyScalar(distance);
    uniforms.uTurn.value.set(right.x, up.x, back.x, right.y, up.y, back.y, right.z, up.z, back.z);
  };

  /** Where the finger's ray first goes through the film */
  const touch = (x: number, y: number): THREE.Vector3 | null => {
    const { w, h } = stage.size;
    const tan = uniforms.uTan.value;
    const ray = new THREE.Vector3()
      .addScaledVector(right, ((2 * x) / w - 1) * (w / h) * tan)
      .addScaledVector(up, (1 - (2 * y) / h + uniforms.uShift.value) * tan)
      .sub(back).normalize();
    let before = 0;
    for (let t = 0.5; t < distance + 4; t += 0.01) {
      const at = uniforms.uEye.value.clone().addScaledVector(ray, t);
      const [a, b] = milnor(knot, [at.x, at.y, at.z]);
      let side = Math.atan2(b, a) - uniforms.uPage.value;
      side -= TAU * Math.round(side / TAU);
      if (side * before < 0 && Math.abs(side - before) < 2 && at.length() < 3) return at;
      before = side;
    }
    return null;
  };

  let now = 0;
  let skip = 0;
  let started = 0; // when the present wire began to be drawn
  let popped = -1;
  let which = 0;
  let rounds = 0;
  stage.run((dt, clock) => {
    now = clock + skip;
    const age = calm ? 1e3 : now - started;
    if (popped >= 0) {
      const since = now - popped;
      uniforms.uHole.value.w = 5.5 * Math.pow(Math.min(1, since / POP), 1.35);
      // The wire runs away after the film, and the next knot comes
      uniforms.uDrawn.value.x = TAU * 1.01 * smooth((since - POP) / REST);
      if (since > POP + REST || calm) {
        which = (which + 1) % KNOTS.length;
        tie(KNOTS[which]);
        popped = -1;
        started = now - 0.2;
        uniforms.uHole.value.w = 0;
        uniforms.uDrawn.value.set(0, 0);
        uniforms.uPage.value = FIRST_PAGE;
        uniforms.uGrown.value = 0;
        rounds++;
      }
    } else {
      const quick = rounds ? 1.7 : 1;
      uniforms.uDrawn.value.set(0, TAU * 1.001 * smooth((age * quick - 0.4) / (WIRE_DONE - 0.4)));
      uniforms.uGrown.value = 2.2 * Math.pow(smooth((age * quick - FILM_FROM) / FILM_TIME), 0.8);
      const free = smooth((age * quick - FILM_FROM - FILM_TIME - 3) / 4);
      if (!calm) uniforms.uPage.value = (uniforms.uPage.value + dt * 0.32 * free) % TAU;
      if (rounds && free > 0 && free < 0.02) say('A different knot, and it has a film too. One side is gold and the other is blue.');
    }
    uniforms.uTime.value = calm ? 3 : clock;
    uniforms.uWobble.value = calm ? 0.4 : 0.5 + 1.6 * Math.exp(-Math.max(0, age - FILM_FROM - 2) * 0.35);
    azimuth += (drift.a + (calm ? 0 : 0.10)) * dt;
    height = Math.min(1.5, Math.max(-1.5, height + drift.h * dt));
    drift.a *= Math.exp(-dt * 3);
    drift.h *= Math.exp(-dt * 3);
    settle();
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    uniforms.uAspect.value = aspect;
    distance = 6;
    uniforms.uTan.value = 0.42 * Math.max(1, 0.98 / aspect);
    uniforms.uPixel.value = (2 * uniforms.uTan.value) / stage.rows;
  });

  return {
    drag(dx, dy) {
      azimuth -= dx * 0.005;
      height = Math.min(1.5, Math.max(-1.5, height + dy * 0.005));
      if (!calm) { drift.a = -dx * 0.09; drift.h = dy * 0.09; }
    },
    tap(x, y) {
      if (popped >= 0) return;
      const full = rounds ? 6.5 : FILM_FROM + FILM_TIME;
      if (!calm && now - started < full) { skip += full - (now - started); return; }
      const at = touch(x, y) ?? new THREE.Vector3();
      uniforms.uHole.value.set(at.x, at.y, at.z, 0);
      popped = now;
    },
    dispose: stage.dispose,
  };
}
