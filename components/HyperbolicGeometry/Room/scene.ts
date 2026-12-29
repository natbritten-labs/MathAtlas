import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import {
  across, HOME, mdot, mix, reflect, tangent, unit, wallAhead, wallCentre, WALLS, type Vec4,
} from '@/lib/hyperbolic-geometry/honeycomb';
import { HONEYCOMB_FRAGMENT } from './shader';

const CENTRES = WALLS.map(wallCentre);
/** Hyperbolic distance flown in a second */
const SPEED = 0.3;

/** A smooth way across the cell: four points, joined by a cubic curve drawn on the hyperboloid */
type Path = [Vec4, Vec4, Vec4, Vec4];
function along([a, b, c, d]: Path, t: number): Vec4 {
  const s = 1 - t;
  return unit(mix(mix(a, s * s * s, b, 3 * s * s * t), 1, mix(c, 3 * s * t * t, d, t * t * t), 1));
}
const between = (a: Vec4, b: Vec4, t: number) => unit(mix(a, 1 - t, b, t));

export function createRoom(container: HTMLElement, { calm }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.3, radius: 0.6, threshold: 0.6 }, sharpness: { max: 1.5, min: 0.6 }, glow: 0.3,
  });
  if (!stage) return null;
  const uniforms = {
    uAspect: { value: 1 }, uFrame: { value: new THREE.Matrix4() }, uTan: { value: 0.8 }, uShift: { value: 0.06 },
    uPixel: { value: 0.001 }, uReveal: { value: 0 }, uParity: { value: 0 },
    uWall: { value: new THREE.Vector4() }, uPointed: { value: 0 },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: HONEYCOMB_FRAGMENT, uniforms, depthTest: false, depthWrite: false,
  })));

  // Fly in from the middle of one wall, through the middle of the cell, to another wall
  let exit = 0;
  let path: Path = [HOME, HOME, HOME, HOME];
  let t = 0;
  let chosen: number | null = null; // the wall to leave the next cell by
  const plan = (from: Vec4, control: Vec4, to: number) => {
    exit = to;
    path = [from, control, between(CENTRES[to], HOME, 0.6), CENTRES[to]];
    t = 0;
  };
  const enter = (by: number, to: number) => plan(CENTRES[by], between(CENTRES[by], HOME, 0.6), to);
  enter(across(0), 0);
  if (calm) t = 0.3;

  // Your frame: right, up and forward, perpendicular to each other and to where you are
  let place = along(path, t);
  let right: Vec4 = [0.96, 0.28, 0, 0]; // the first flight is along the z axis
  let up: Vec4 = [-0.28, 0.96, 0, 0];
  let forward: Vec4 = [0, 0, 0, 0];
  const settle = () => {
    const ahead = t < 0.995 ? along(path, t + 0.005) : path[3];
    const behind = along(path, Math.max(0, t - 0.005));
    place = along(path, t);
    forward = unit(tangent(mix(ahead, 1, behind, -1), place));
    up = tangent(up, place);
    up = unit(mix(up, 1, forward, -mdot(up, forward)));
    right = tangent(right, place);
    right = mix(right, 1, forward, -mdot(right, forward));
    right = unit(mix(right, 1, up, -mdot(right, up)));
  };
  settle();
  const cross = () => {
    // Through the window. Reflecting in it puts us back in the home cell, and nothing on screen changes.
    const wall = WALLS[exit];
    [place, right, up, forward] = [place, right, up, forward].map((v) => reflect(v, wall));
    uniforms.uParity.value = 1 - uniforms.uParity.value;
    const by = exit;
    enter(by, chosen ?? across(by));
    chosen = null;
  };

  const look = { yaw: 0.0, pitch: 0.0 };
  let still = 0; // seconds since you last looked around
  let eye: [Vec4, Vec4, Vec4] = [right, up, forward];
  const face = () => {
    const [cy, sy, cp, sp] = [Math.cos(look.yaw), Math.sin(look.yaw), Math.cos(look.pitch), Math.sin(look.pitch)];
    const flat = mix(forward, cy, right, sy);
    eye = [mix(right, cy, forward, -sy), mix(up, cp, flat, -sp), mix(flat, cp, up, sp)];
    uniforms.uFrame.value.set(
      eye[0][0], eye[1][0], eye[2][0], place[0], eye[0][1], eye[1][1], eye[2][1], place[1],
      eye[0][2], eye[1][2], eye[2][2], place[2], eye[0][3], eye[1][3], eye[2][3], place[3],
    );
  };
  const wallAt = (x: number, y: number) => {
    const { w, h } = stage.size;
    const sx = ((2 * x) / w - 1) * (w / h) * uniforms.uTan.value;
    const sy = (1 - (2 * y) / h + uniforms.uShift.value) * uniforms.uTan.value;
    return wallAhead(place, unit(mix(mix(eye[0], sx, eye[1], sy), 1, eye[2], 1)));
  };

  let pointer: { x: number; y: number } | null = null;
  let skip = 0;
  let now = 0;
  let speed = 0;
  stage.run((dt, clock) => {
    now = clock + skip;
    // First the nearest cell alone, then its neighbours, then all of them
    uniforms.uReveal.value = 0.4 + 2.0 * smooth(now / 2.5) + 1.5 * smooth((now - 4) / 3) + 7 * smooth((now - 7) / 5);
    if (!calm) {
      speed += (SPEED * smooth((now - 0.5) / 5) - speed) * (1 - Math.exp(-dt * 2));
      const step = 1e-3;
      const pace = Math.acosh(Math.max(1 + 1e-12, -mdot(along(path, t), along(path, Math.min(1, t + step))))) / step;
      t += (speed * dt) / Math.max(pace, 0.4);
      if (t >= 1) { t = 1; settle(); cross(); }
      settle();
      still += dt;
      const back = 1 - Math.exp(-dt * 0.7 * smooth((still - 2.5) / 2));
      look.yaw -= look.yaw * back;
      look.pitch -= look.pitch * back;
    }
    face();
    const wall = pointer ? wallAt(pointer.x, pointer.y) : -1;
    if (wall >= 0) uniforms.uWall.value.set(...WALLS[wall]);
    uniforms.uPointed.value += ((wall >= 0 && now > 9 ? 1 : 0) - uniforms.uPointed.value) * (1 - Math.exp(-dt * 8));
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    uniforms.uAspect.value = aspect;
    uniforms.uTan.value = aspect < 1 ? 0.95 : 0.78;
    uniforms.uPixel.value = (2 * uniforms.uTan.value) / stage.rows;
  });

  const arrive = () => { if (now < 11) skip += 11 - now; };
  return {
    drag(dx, dy) {
      arrive();
      still = 0;
      look.yaw -= dx * 0.0032;
      look.pitch = Math.min(1.3, Math.max(-1.3, look.pitch + dy * 0.0032));
    },
    hover(at) { pointer = at; },
    tap(x, y) {
      arrive();
      const wall = wallAt(x, y);
      pointer = null; // the light in the window goes out as you set off
      if (wall < 0) return;
      if (calm) { exit = wall; t = 0; cross(); settle(); look.yaw = look.pitch = 0; t = 0.3; settle(); return; }
      if (wall === exit) return;
      // Turn off the old way without a jerk: keep going a little, then curve to the window you chose.
      // What you were looking at stays put, because the turn of the head is worked out again below.
      const gaze = eye[2];
      plan(place, unit(mix(place, 1, forward, 0.22)), wall);
      settle();
      look.yaw = Math.atan2(mdot(gaze, right), mdot(gaze, forward));
      look.pitch = Math.asin(Math.max(-1, Math.min(1, mdot(gaze, up))));
      still = 2;
    },
    dispose: stage.dispose,
  };
}
