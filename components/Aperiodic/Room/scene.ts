import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { HAT_MIDDLE, KITE_CENTRES, hexCentre, kindOf, kiteAt, onFloor, openFloor, outlineOf, type FloorHat, type Group } from '@/lib/aperiodic/floor';
import { containsPoint, type Point } from '@/lib/aperiodic/hat';
import { FLOOR_FRAGMENT, FLOOR_VERTEX, TILE_FRAGMENT, TILE_VERTEX } from './shaders';

/** Ground is laid in squares of this many hexagons. The shader counts in the same squares. */
const PIECE = 32;
/** How far from the first hat the others are seen to fall. Farther out they just appear. */
const FALL = 34;
/** Generation of the group whose repeats are lit after a tap */
const GROUP = 1;

/** Seconds, height of the camera, degrees it looks down, and the generation of cluster in colour */
type Shot = [at: number, height: number, down: number, level: number];
const OPENING: Shot[] = [
  [0, 3.9, 46, -1], [4.6, 4.4, 40, -1], [11, 9, 27, -1], [18.5, 6, 21, -1], [21, 9, 25, 0], [24.5, 18, 29, 1], [29, 40, 31, 2], [35, 58, 30, 3],
];
const ROUND: Shot[] = [
  [0, 58, 30, 3], [8, 54, 30, 3], [16, 24, 25, 1], [23, 7, 21, 0], [27, 5.5, 20, -1], [44, 6.5, 21, -1], [49, 10, 25, 0], [56, 20, 29, 1], [64, 42, 31, 2], [72, 58, 30, 3],
];

function shotAt(shots: Shot[], t: number): number[] {
  const i = Math.max(1, shots.findIndex((s) => s[0] > t));
  const [a, b] = t >= shots[shots.length - 1][0] ? [shots[shots.length - 1], shots[shots.length - 1]] : [shots[i - 1], shots[i]];
  const f = smooth((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
  return [a[1] * (b[1] / a[1]) ** f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f];
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.3, radius: 0.6, threshold: 0.7 }, sharpness: { max: 1.5, min: 0.7 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.far = 500;

  const floor = openFloor();
  const near = { minX: floor.middle.x - 5, maxX: floor.middle.x + 5, minY: floor.middle.y - 5, maxY: floor.middle.y + 5 };
  // Begin on a hat that is the right way up, beside one that is turned over
  const first = floor.hatsIn(near).find((h) => h.pose < 6 && Math.floor(kindOf(h.chain[0]) / 6) === 0)!;
  const start = onFloor(first, HAT_MIDDLE);

  // The part of the floor that is held on the graphics card goes round and round, like a tyre
  const small = container.clientWidth < 700;
  const cells = small ? 256 : 512;
  const pieces = cells / PIECE;
  const kites = new THREE.DataTexture(null, cells * 6, cells, THREE.RGBAIntegerFormat, THREE.UnsignedIntType);
  kites.internalFormat = 'RGBA32UI';
  kites.needsUpdate = true;
  const patch = new Uint32Array(PIECE * PIECE * 6 * 4);
  const delivery = new THREE.DataTexture(patch, PIECE * 6, PIECE, THREE.RGBAIntegerFormat, THREE.UnsignedIntType);
  delivery.internalFormat = 'RGBA32UI';
  delivery.needsUpdate = true;
  const held: string[] = [];
  let finished = '';
  const corner = new THREE.Vector2();
  let edition = 0;
  let picked: FloorHat | undefined;
  let group: Group | undefined;

  const uniforms = {
    uKites: { value: kites }, uBase: { value: new THREE.Vector2() }, uCells: { value: cells }, uFar: { value: 200 },
    uTime: { value: 0 }, uAge: { value: -1 }, uStart: { value: new THREE.Vector2() }, uLevel: { value: -1 }, uScale: { value: 5 },
    uRake: { value: new THREE.Vector3() }, uLamp: { value: new THREE.Vector3() }, uLampOn: { value: 1 }, uView: { value: new THREE.Matrix3() },
  };

  /** Lay the ground around a point, nearest first, until the time is up */
  const lay = (around: Point, budget: number) => {
    const until = performance.now() + budget;
    const at = kiteAt(around);
    const [c0, r0] = [Math.round(at.col / PIECE - pieces / 2), Math.round(at.row / PIECE - pieces / 2)];
    const all = `${c0},${r0},${edition}`;
    if (finished === all) return;
    const todo: { c: number; r: number; far: number; slot: number; name: string }[] = [];
    for (let r = r0; r < r0 + pieces; r++) {
      for (let c = c0; c < c0 + pieces; c++) {
        const slot = (((r % pieces) + pieces) % pieces) * pieces + (((c % pieces) + pieces) % pieces);
        const name = `${c},${r},${edition}`;
        if (held[slot] === name) continue;
        const p = hexCentre((c + 0.5) * PIECE, Math.floor((r + 0.5) * PIECE));
        todo.push({ c, r, slot, name, far: Math.hypot(p.x - focus.x, p.y - focus.y) });
      }
    }
    todo.sort((a, b) => a.far - b.far);
    for (const { c, r, slot, name } of todo) {
      floor.lay(c * PIECE, r * PIECE, PIECE, patch, picked, group);
      corner.set((slot % pieces) * PIECE * 6, Math.floor(slot / pieces) * PIECE);
      renderer.copyTextureToTexture(delivery, kites, null, corner);
      held[slot] = name;
      if (performance.now() > until) return;
    }
    finished = all;
  };

  const paint = new THREE.ShaderMaterial({ vertexShader: FLOOR_VERTEX, fragmentShader: FLOOR_FRAGMENT, uniforms, depthTest: false, depthWrite: false });
  scene.add(screenFiller(paint));

  // The hats that fall: each is a slab whose top is painted by the shader that paints the floor
  const focus = { ...start };
  const slab = new THREE.InstancedBufferGeometry();
  {
    const rim = outlineOf({ a: 0, b: 0, pose: 0 }).map((p) => new THREE.Vector2(p.x, p.y));
    const places: number[] = [];
    const out: number[] = [];
    const corners = THREE.ShapeUtils.triangulateShape(rim, []);
    for (const depth of [0, -0.14]) for (const f of corners) for (const i of f) { places.push(rim[i].x, rim[i].y, depth); out.push(0, 0); }
    rim.forEach((p, i) => {
      const q = rim[(i + 1) % rim.length];
      const away = new THREE.Vector2(q.y - p.y, p.x - q.x).normalize();
      if (THREE.ShapeUtils.area(rim) < 0) away.negate();
      for (const [v, z] of [[p, -0.002], [q, -0.002], [q, -0.138], [p, -0.002], [q, -0.138], [p, -0.138]] as const) { places.push(v.x, v.y, z); out.push(away.x, away.y); }
    });
    slab.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
    slab.setAttribute('aOut', new THREE.Float32BufferAttribute(out, 2));
    const from: number[] = [];
    const bits: number[] = [];
    if (!calm) {
      const at = kiteAt(start);
      const around = Math.ceil(FALL / 1.5 / PIECE) * PIECE;
      const wide = 2 * around;
      const texels = new Uint32Array(wide * wide * 24);
      floor.lay(at.col - around, at.row - around, wide, texels);
      for (let i = 0; i < wide * wide * 6; i++) {
        const t = texels.subarray(i * 4, i * 4 + 4);
        if (!t[3] || ((t[0] >> 4) & 7) !== 0) continue; // each hat has one kite with number 0
        const hexagon = Math.floor(i / 6);
        const c = hexCentre(at.col - around + (hexagon % wide), at.row - around + Math.floor(hexagon / wide));
        const kite = onFloor({ a: 0, b: 0, pose: t[0] & 15 }, KITE_CENTRES[0]);
        const p = { x: c.x - kite.x - start.x, y: c.y - kite.y - start.y };
        if (Math.hypot(p.x, p.y) > FALL) continue;
        from.push(p.x, p.y);
        bits.push(...t);
      }
    }
    slab.setAttribute('aCorner', new THREE.InstancedBufferAttribute(new Float32Array(from), 2));
    const whole = new THREE.InstancedBufferAttribute(new Uint32Array(bits), 4);
    whole.gpuType = THREE.IntType;
    slab.setAttribute('aBits', whole);
    slab.instanceCount = from.length / 2;
  }
  const falling = new THREE.Mesh(slab, new THREE.ShaderMaterial({ vertexShader: TILE_VERTEX, fragmentShader: TILE_FRAGMENT, uniforms, side: THREE.DoubleSide }));
  falling.frustumCulled = false;
  scene.add(falling);

  let heading = 0.35;
  let height = 4;
  let down = 40;
  let level = -1;
  let age = -1;
  let hold = 0;
  let told = false;
  let aim: Point | null = null;
  let base = kiteAt(start);
  const push = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0, on: false };
  const lamp = { x: start.x, y: start.y };
  const eye = new THREE.Vector3();
  const goal = new THREE.Vector3();

  /** Where a place on the screen is on the floor, or null in the dark above it */
  const floorAt = (x: number, y: number): Point | null => {
    const ray = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position);
    if (ray.y > -1e-3) return null;
    const t = camera.position.y / -ray.y;
    const c = hexCentre(base.col, base.row);
    return { x: c.x + camera.position.x + ray.x * t, y: c.y - camera.position.z - ray.z * t };
  };
  /** Move by a distance across the screen, in pixels */
  const slide = (dx: number, dy: number) => {
    const a = (down * Math.PI) / 180;
    const unit = (2 * Math.tan((camera.fov * Math.PI) / 360) * height) / Math.sin(a) / size.h;
    const [r, f] = [-dx * unit, (dy * unit) / Math.sin(a)];
    focus.x += r * Math.cos(heading) + f * Math.sin(heading);
    focus.y += -r * Math.sin(heading) + f * Math.cos(heading);
  };

  if (calm) lay(focus, 1500);

  stage.run((dt, clock) => {
    const last = OPENING[OPENING.length - 1][0];
    const [h, d, l] = calm ? [11, 25, 1] : clock < last ? shotAt(OPENING, clock) : shotAt(ROUND, (clock - last) % ROUND[ROUND.length - 1][0]);
    if (age >= 0) {
      if (!calm) age += dt;
      if (age > 8 && !told) {
        told = true;
        say(`The same group of ${floor.cluster(picked!, GROUP).length} hats turns up again and again, but never at regular steps.`);
      }
      if (age > 17) { age = -1; aim = null; }
    }
    hold += ((age >= 0 && !calm ? 1 : 0) - hold) * Math.min(1, dt * 1.1);
    // A narrow screen shows less from side to side, so the first hat needs more room and the rest less height
    const own = camera.aspect < 0.9 ? Math.max(5.2, 0.7 * h) : h;
    // After a tap, step back as the clusters grow, and again to find the repeats
    const [seen, wide] = age < 0 ? [1, 20] : [2 * smooth((age - 0.8) / 4.2) - smooth((age - 7.4) / 1.6), 13 + 13 * smooth((age - 0.5) / 5) + 26 * smooth((age - 7) / 4)];
    height = own * (wide / own) ** hold;
    down = d + (33 - d) * hold;
    level = l + (seen - l) * hold;

    if (!calm) {
      if (aim) {
        const come = 1.6 * dt * Math.exp(-age * 0.6);
        focus.x += (aim.x - focus.x) * come;
        focus.y += (aim.y - focus.y) * come;
      }
      const speed = (0.2 * height ** 0.72 * smooth((clock - 9) / 8)) * (1 - 0.85 * hold);
      heading = 0.35 + 0.5 * Math.sin(clock * 0.021) + 0.004 * clock;
      focus.x += Math.sin(heading) * speed * dt;
      focus.y += Math.cos(heading) * speed * dt;
      slide(push.x * dt, push.y * dt);
      push.x *= Math.exp(-dt * 2.6);
      push.y *= Math.exp(-dt * 2.6);
    }

    const far = Math.min(small ? 170 : 350, 60 + height * 14);
    const ahead = 0.3 * far;
    lay({ x: focus.x + Math.sin(heading) * ahead, y: focus.y + Math.cos(heading) * ahead }, calm ? 30 : 3);

    // Everything is measured from a hexagon near the camera, so the numbers stay small
    const at = kiteAt(focus);
    base = { col: at.col, row: at.row - (((at.row % 2) + 2) % 2), kite: 0 };
    const zero = hexCentre(base.col, base.row);
    const a = (down * Math.PI) / 180;
    const back = height / Math.tan(a);
    const [x, y] = [focus.x - zero.x, focus.y - zero.y];
    camera.position.copy(eye.set(x - Math.sin(heading) * back, height, -y + Math.cos(heading) * back));
    // Look a little past the place in question, which puts it below the words
    camera.lookAt(goal.set(x + Math.sin(heading) * height * 0.2, 0, -y - Math.cos(heading) * height * 0.2));
    camera.updateMatrixWorld();

    const e = camera.matrixWorld.elements;
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const w = t * camera.aspect;
    uniforms.uView.value.set(e[0] * w, e[4] * t, e[8], e[1] * w, e[5] * t, e[9], e[2] * w, e[6] * t, e[10]);
    uniforms.uBase.value.set(base.col, base.row);
    uniforms.uStart.value.set(start.x - zero.x, start.y - zero.y);
    uniforms.uTime.value = calm ? 1e3 : clock;
    uniforms.uAge.value = age;
    uniforms.uFar.value = far;
    uniforms.uLevel.value = level;
    uniforms.uScale.value = height;
    const round = calm ? 1 : clock * 0.11 + 0.6;
    uniforms.uRake.value.set(Math.sin(round), 0.42, -Math.cos(round)).normalize();

    // The lamp follows the pointer, and otherwise wanders ahead
    const lit = pointer.on ? floorAt(pointer.x, pointer.y) : null;
    const want = lit ?? {
      x: focus.x + height * 0.9 * Math.sin((calm ? 2 : clock) * 0.5), y: focus.y + height * 0.5 * Math.cos((calm ? 2 : clock) * 0.37),
    };
    const follow = calm ? 1 : Math.min(1, dt * 7);
    lamp.x += (want.x - lamp.x) * follow;
    lamp.y += (want.y - lamp.y) * follow;
    uniforms.uLamp.value.set(lamp.x - zero.x, height * 0.28, -(lamp.y - zero.y));
    falling.visible = !calm && clock < 15;
  }, () => {
    camera.fov = size.w / size.h > 0.9 ? 40 : 50;
    camera.updateProjectionMatrix();
  });

  return {
    drag(dx, dy, at) {
      slide(dx, dy);
      aim = null;
      if (!calm) { push.x = dx * 22; push.y = dy * 22; }
      if (at) { pointer.x = at.x; pointer.y = at.y; }
    },
    hover(at) {
      pointer.on = at !== null;
      if (at) { pointer.x = at.x; pointer.y = at.y; }
    },
    tap(x, y) {
      const p = floorAt(x, y);
      if (!p) return;
      const hat = floor.hatsIn({ minX: p.x - 1, maxX: p.x + 1, minY: p.y - 1, maxY: p.y + 1 }).find((h) => containsPoint(outlineOf(h), p));
      if (!hat) return;
      picked = hat;
      group = floor.group(hat, GROUP);
      aim = p;
      edition++;
      age = calm ? 6 : 0;
      told = calm;
      const [one, two, three] = [0, 1, 2].map((k) => floor.cluster(hat, k).length);
      say(`This hat${hat.pose >= 6 ? ' is turned over. It' : ''} ${one > 1 ? `belongs to a cluster of ${one}` : 'is a cluster on its own'}, inside a cluster of ${two}, inside a cluster of ${three}, and so on.`);
    },
    dispose() {
      kites.dispose();
      delivery.dispose();
      stage.dispose();
    },
  };
}
