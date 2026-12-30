import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { gyroid, nearestJunction, straightTunnel, type Point } from '@/lib/minimal-surfaces/gyroid';
import { BREAKING_HALF_GAP, filmColour, waist } from '@/lib/minimal-surfaces/soap-film';
import { LABYRINTH_FRAGMENT, LAMP_FRAGMENT, LAMP_VERTEX, SMOOTH_FRAGMENT, STUDIO_FRAGMENT } from './shaders';

/** When things happen in the opening, in seconds */
const PULL = 11.5;
const SNAP = 18;
const TURN = 19.5;
const OPEN = 21.5;
const GROW = 27;
const FIRST_HALF_GAP = 0.40;
/** How large the rings are in the labyrinth, whose pattern repeats every 2π */
const RING_SIZE = 6.5;
const CRUISE = 1.15;
/** How far below the middle the picture sits, away from the words */
const SHIFT = 0.08;
/** Where along the tunnel the doorway stands */
const START = 0.7;
/** How much farther on the still picture is taken */
const GOOD_VIEW = 7.1;
/** A touched wall: its two curves are drawn, then it opens and you go through */
const DRAWN = 2.6;

/** The four diagonals of the repeating cube, both ways. Straight tunnels run along each. */
const COURSES = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]].flatMap((d) => [1, -1].map((sign) => new THREE.Vector3(...(d as Point)).multiplyScalar(sign / Math.sqrt(3))));

/** The view from outside comes back once the visitor has left the picture alone for a while. Its parts, in seconds. */
const NEXT_LOOK = 70;
const QUIET = 9;
const OUT = 6;
const AROUND = 13;
const BACK = 18;
/** Half the side of the block: it is three repeats across */
const HALF_BLOCK = 3 * Math.PI;
/** How far behind the ring the block's middle is. The ring then fits inside the block's slanting cut. */
const BEHIND = 6.9;

const v3 = (p: Point) => new THREE.Vector3(...p);
const field = (p: THREE.Vector3) => gyroid([p.x, p.y, p.z]);

/** The colours of a film, for 0 to 3000 nanometres of extra path */
function filmTexture() {
  const n = 512;
  const data = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    // A few of these colours are too pure for a screen, which cannot take away red or green
    const colour = filmColour(((i + 0.5) / n) * 3000).map((v) => Math.max(0, v));
    data.set([...colour, 1].map(THREE.DataUtils.toHalfFloat), i * 4);
  }
  const texture = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.5, threshold: 0.75 }, sharpness: { max: 1.5, min: 0.6 }, glow: 0.3,
  });
  if (!stage) return null;

  const uniforms = {
    uAspect: { value: 1 }, uTurn: { value: new THREE.Matrix3() }, uEye: { value: new THREE.Vector3() },
    uTan: { value: 0.6 }, uShift: { value: 0 }, uShow: { value: 1 }, uCell: { value: new THREE.Vector3() }, 
    uLow: { value: new THREE.Vector3() }, uHigh: { value: new THREE.Vector3() }, uPlane: { value: new THREE.Vector4(0, 0, 1, -1e4) }, uDoor: { value: 1 }, uRings: { value: 1 }, uLamps: { value: 1 }, uCone: { value: 0.001 },
    uFilm: { value: filmTexture() }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) },
    uTouch: { value: new THREE.Vector3() }, uAlong: { value: new THREE.Vector3() }, uAcross: { value: new THREE.Vector3() }, uArc: { value: 0 }, uBend: { value: 0 },
    uRingAt: { value: new THREE.Vector3() }, uRingTurn: { value: new THREE.Matrix3() }, uRingSize: { value: RING_SIZE },
    uHalf: { value: FIRST_HALF_GAP }, uWaist: { value: 1 }, uDrain: { value: 0 }, uOpen: { value: 0 }, uAge: { value: 0 },
    uFunnel: { value: new THREE.Vector2(0, 0.5) }, uSnapped: { value: 0 },
  };
  // The picture is drawn finer than an ordinary screen shows, then smoothed on its way there
  const finer = 1.5 / Math.min(1.5, window.devicePixelRatio || 1);
  const picture = new THREE.Scene();
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const texel = new THREE.Vector2();
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: SMOOTH_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uAspect: uniforms.uAspect, uPicture: { value: target.texture }, uTexel: { value: texel } },
  })));
  const paint = (fragmentShader: string) => {
    const mesh = screenFiller(new THREE.ShaderMaterial({
      vertexShader: SCREEN_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, defines: small ? { LITE: 1 } : {},
    }));
    picture.add(mesh);
    return mesh;
  };
  const studio = paint(STUDIO_FRAGMENT);
  const halls = paint(LABYRINTH_FRAGMENT);

  const lampCone = { value: 0.001 };
  // The lamps of the 7 × 7 × 7 repeats around the eye
  const cells = new Float32Array(343 * 4 * 3).map((_, i) => Math.floor(Math.floor(i / 12) / [1, 7, 49][i % 3]) % 7 - 3);
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(cells, 3));
  const lamps = new THREE.Points(geometry, new THREE.ShaderMaterial({
    vertexShader: LAMP_VERTEX, fragmentShader: LAMP_FRAGMENT, uniforms: { ...uniforms, uCone: lampCone }, blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false,
  }));
  lamps.frustumCulled = false;
  stage.scene.add(lamps);

  let side: 1 | -1 = 1;
  let course = COURSES[0].clone();
  /** The straight tunnel nearest to a place */
  const tunnel = (p: THREE.Vector3, along: THREE.Vector3) => v3(straightTunnel([p.x, p.y, p.z], [along.x, along.y, along.z], side));
  let axis = tunnel(new THREE.Vector3(2.1, 0, -2.1), course).addScaledVector(course, START);
  const eye = axis.clone().addScaledVector(course, calm ? GOOD_VIEW : 0);
  const look = course.clone();
  const up = new THREE.Vector3(0, 1, 0).addScaledVector(look, -look.y).normalize();
  // The rings stand across the start of the way
  const ringAt = eye.clone();
  const ringTurn = new THREE.Matrix4().makeBasis(look.clone().negate(), up.clone(), look.clone().negate().cross(up));
  uniforms.uRingAt.value.copy(ringAt);
  uniforms.uRingTurn.value.setFromMatrix4(ringTurn);

  const orbit = { a: 0, h: 0 };
  const [right, over, ahead] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const aim = (direction: THREE.Vector3, roof: THREE.Vector3) => {
    ahead.copy(direction).normalize();
    right.crossVectors(ahead, roof).normalize();
    over.crossVectors(right, ahead);
    uniforms.uTurn.value.set(right.x, over.x, -ahead.x, right.y, over.y, -ahead.y, right.z, over.z, -ahead.z);
  };

  let skip = 0;
  let now = 0;
  let inside = calm;
  let speed = CRUISE;
  let quiet = 0; // seconds since the visitor last did something
  let touched = -1;
  /** The way through an opened wall */
  let crossing: { from: THREE.Vector3; to: THREE.Vector3; time: number } | null = null;
  /** The view from outside */
  let block: { centre: THREE.Vector3; begun: number; near: number; out: THREE.Vector3; back: THREE.Vector3; a: THREE.Vector3; b: THREE.Vector3; up: THREE.Vector3; first: boolean } | null = null;
  const swing = { yaw: 0, pitch: 0 };
  let nextLook = 0;
  uniforms.uLow.value.setScalar(-1e4);
  uniforms.uHigh.value.setScalar(1e4);

  const filmAt = (t: number) => {
    const u = uniforms;
    const half = t < PULL ? FIRST_HALF_GAP : FIRST_HALF_GAP + (BREAKING_HALF_GAP - FIRST_HALF_GAP) * (1 - (1 - Math.min(1, (t - PULL) / (SNAP - PULL))) ** 1.6);
    const since = t - SNAP;
    u.uHalf.value = half;
    u.uAge.value = t;
    u.uDrain.value = 1 - Math.exp(-t / 9);
    // The waist shuts in a fraction of a second, and each half springs back flat
    const shut = 0.32;
    u.uWaist.value = since < 0 ? waist(half) : Math.max(0.006, waist(half) * (1 - (since / shut) ** 2.2));
    u.uSnapped.value = since > shut ? 1 : 0;
    const flat = Math.max(0, since - shut);
    u.uFunnel.value.set(half * Math.exp(-flat * 5) * Math.cos(flat * 17), 0.01 + 0.6 * smooth(flat / 0.25));
    u.uOpen.value = smooth((t - OPEN) / 4);
  };

  const arrived = () => (side < 0
    ? 'This is the other labyrinth, the mirror image of the first. Without an opening, no path leads from one to the other.'
    : 'You are back in the first labyrinth. Tap a wall to cross again.');

  /** Stand in the studio */
  const watch = (t: number, dt: number) => {
    filmAt(t);
    const face = smooth((t - TURN) / (GROW - TURN)); // from the side of the rings to the front of one
    const azimuth = (1.02 + 0.10 * Math.sin(t * 0.16) + orbit.a) * (1 - face);
    const height = (0.24 + 0.04 * Math.sin(t * 0.21) + orbit.h) * (1 - face);
    const wide = uniforms.uAspect.value;
    const roomy = Math.max(1, 0.78 / wide) * 1.08;
    const near = (1.92 + 0.36 * smooth((t - 6) / 10)) * roomy;
    const stand = near + (1.75 * Math.max(1, 0.88 / wide) - near) * face;
    const away = stand;
    const local = new THREE.Vector3(Math.cos(azimuth) * Math.cos(height), Math.sin(height), Math.sin(azimuth) * Math.cos(height)).multiplyScalar(away);
    // Looks at the middle of the film, then of the nearer ring
    // a little to one side, because the nearer ring looks larger
    const target = new THREE.Vector3(-uniforms.uHalf.value, 0.13, 0).addScaledVector(new THREE.Vector3(-Math.sin(azimuth), 0, Math.cos(azimuth)), 0.13).multiplyScalar(1 - face);
    const place = (p: THREE.Vector3) => p.applyMatrix4(ringTurn).multiplyScalar(RING_SIZE).add(ringAt);
    const at = place(local.clone().add(target));
    uniforms.uEye.value.copy(at);
    aim(place(target.clone()).sub(at), up);
    if (dt) { orbit.a *= Math.exp(-dt * 0.25); orbit.h *= Math.exp(-dt * 0.25); }
    if (t >= GROW) {
      // The labyrinth grows out of the ring into a whole block, and the eye draws back
      inside = true;
      startTour(eye.clone().addScaledVector(course, BEHIND), away * RING_SIZE + BEHIND);
    }
  };

  /** Turn the view towards a direction, and carry the sense of up along */
  const face = (wish: THREE.Vector3, share: number) => {
    look.lerp(wish, share).normalize();
    up.addScaledVector(look, -up.dot(look)).normalize();
  };

  const cross = (dt: number) => {
    const since = now - touched;
    const time = crossing!.time;
    uniforms.uArc.value = 1.25 * smooth(since / 1.1) * (1 - smooth((since - DRAWN) / 0.6));
    uniforms.uHole.value.w = 1.1 * smooth((since - DRAWN + 0.5) / 1.2) * (1 - smooth((since - DRAWN - time + 0.2) / 1.2));
    const c = uniforms.uTouch.value;
    const q = (since - DRAWN) / time;
    if (q <= 0) {
      speed *= Math.exp(-dt * 2);
      eye.addScaledVector(course, speed * dt);
      crossing!.from.copy(eye);
    } else if (q < 1) {
      // Straight to the middle of the opening, slowly out of it, and on to the next junction
      const s = smooth(q * 0.5 + 0.25 * q * q * (3 - 2 * q) + 0.25 * q);
      if (s < 0.6) eye.lerpVectors(crossing!.from, c, s / 0.6);
      else eye.lerpVectors(c, crossing!.to, (s - 0.6) / 0.4);
    }
    const ahead1 = q < 0.45 ? c.clone().sub(eye).normalize() : course;
    face(ahead1, 1 - Math.exp(-dt * (q < 0.45 ? 1.6 : 1.3)));
    if (q >= 1) {
      crossing = null;
      speed = 0.3;
      axis = tunnel(eye, course);
      say(arrived());
    }
  };

  /** Draw back out of a finite block, go round it, and return */
  const tour = () => {
    const { centre, begun, near, out, back, a, b, up: roof, first } = block!;
    const t = now - begun;
    const reach = HALF_BLOCK * Math.sqrt(3);
    const away = Math.max(1, 0.76 / uniforms.uAspect.value) * 30;
    const [leave, turn, enter] = [smooth(t / (first ? 4.6 : OUT)), smooth((t - OUT + 3) / (AROUND - OUT + 1.5)), smooth((t - AROUND + 1.5) / (BACK - AROUND + 1.5))];
    const r = near + (away - near) * (first ? leave : leave * leave) + (-2 - away) * enter;
    const angle = out.angleTo(back);
    const w = out.clone().multiplyScalar(Math.sin((1 - turn) * angle)).addScaledVector(back, Math.sin(turn * angle)).divideScalar(Math.sin(angle));
    // The visitor can swing round the block while it is all in view
    const free = smooth((r - reach) / 8) * (first ? leave : 1);
    w.applyAxisAngle(roof, swing.yaw * free).applyAxisAngle(new THREE.Vector3().crossVectors(roof, w).normalize(), swing.pitch * free);
    eye.copy(a).lerp(b, turn).addScaledVector(w, r);
    look.copy(w).negate();
    up.copy(roof).addScaledVector(look, -roof.dot(look)).normalize();
    // Whichever way it is turned, the block's top and bottom stay between the words and the button
    let [top, bottom] = [-Infinity, Infinity];
    for (let i = 0; i < 8; i++) {
      const corner = new THREE.Vector3(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1).multiplyScalar(HALF_BLOCK).add(centre).sub(eye);
      const y = corner.dot(up) / Math.max(corner.dot(look), 2) / uniforms.uTan.value;
      top = Math.max(top, y);
      bottom = Math.min(bottom, y);
    }
    uniforms.uShift.value = SHIFT + ((top + bottom) / 2 + 0.14 - SHIFT) * smooth((r - reach) / 12) * (first ? leave : 1);
    // The block closes in while its ends are still out of sight, and opens again on the way back
    const size = HALF_BLOCK + 70 * (1 - smooth(t / 2.6)) ** 2 + (r < reach && t > AROUND ? 70 * smooth((reach - r) / reach) : 0);
    uniforms.uLow.value.copy(centre).subScalar(size);
    uniforms.uHigh.value.copy(centre).addScalar(size);
    if (first) {
      // On the screen it stays about as large as the ring was, so it keeps clear of the words
      uniforms.uDoor.value = Math.max(1, (r - BEHIND) / (near - BEHIND)) * (1 + 0.6 * smooth((t - 3.2) / 1.6));
      uniforms.uRings.value = 1 - smooth((t - 0.2) / 1.6);
      uniforms.uLamps.value = smooth((t - 3) / 2);
      // At first cut off level with the ring. The corner grows back towards the eye.
      uniforms.uPlane.value.w = ringAt.dot(out) * -1 - 12 * smooth((t - 1.2) / 3.4);
      if (t > 5) uniforms.uPlane.value.w = -1e4;
    }
    if (t > BACK) {
      block = null;
      uniforms.uLow.value.setScalar(-1e4);
      uniforms.uHigh.value.setScalar(1e4);
      course = back.clone().negate();
      axis = b.clone();
      speed = CRUISE;
      nextLook = now + NEXT_LOOK;
      say('Drag to steer. Tap a wall to open it and see the other labyrinth.');
    }
  };

  const startTour = (centre: THREE.Vector3, near: number, first = true) => {
    const out = course.clone().negate();
    // Come back along the diagonal that keeps most of the present view
    const back = COURSES.filter((d) => Math.abs(d.dot(out)) < 0.9 && d.dot(out) > 0).sort((p, q) => q.dot(up) - p.dot(up))[0].clone();
    swing.yaw = swing.pitch = 0;
    block = { centre, begun: now, near, out, back, a: centre.clone(), b: tunnel(centre, back), up: up.clone(), first };
    if (first) uniforms.uPlane.value.set(course.x, course.y, course.z, ringAt.dot(course));
    else say('A block of the gyroid from outside. Gold light fills one labyrinth and blue light fills the other.');
  };

  /** Fly through the labyrinth */
  const fly = (dt: number) => {
    quiet += dt;
    if (crossing) { cross(dt); return; }
    if (block) { tour(); return; }
    speed += (CRUISE - speed) * (1 - Math.exp(-dt * 0.7));
    // Along the tunnel, drawn to its middle and kept off its walls
    const off = axis.clone().sub(eye);
    off.addScaledVector(course, -off.dot(course));
    eye.addScaledVector(course, speed * dt * Math.max(0.2, 1 - 0.35 * off.length())).addScaledVector(off, 1 - Math.exp(-dt * 0.8));
    const { value, slope } = field(eye);
    if (side * value < 1) eye.addScaledVector(v3(slope).normalize(), side * (1 - side * value) * 3 * dt);
    if (quiet > 1.5) face(course, 1 - Math.exp(-dt * 0.6 * smooth((quiet - 1.5) / 2)));
    up.applyAxisAngle(look, 0.025 * dt);
    if (now > nextLook && quiet > QUIET && off.length() < 0.05 && look.dot(course) > 0.995) startTour(eye.clone().addScaledVector(course, 3), 3, false);
  };

  stage.run((dt, clock) => {
    now = clock + skip;
    uniforms.uShow.value = calm ? 1 : smooth(clock / 1.6);
    if (inside) {
      if (!calm) fly(dt);
      uniforms.uEye.value.copy(eye);
      aim(look, up);
    } else watch(now, dt);
    studio.visible = !inside || (!!block?.first && now - block.begun < 5);
    halls.visible = !studio.visible;
    lamps.visible = inside;
    uniforms.uCell.value.copy(eye).clamp(uniforms.uLow.value, uniforms.uHigh.value).divideScalar(2 * Math.PI).floor();
    stage.renderer.setRenderTarget(target);
    stage.renderer.render(picture, stage.camera);
    stage.renderer.setRenderTarget(null);
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    uniforms.uAspect.value = aspect;
    uniforms.uTan.value = 0.88;
    uniforms.uShift.value = SHIFT;
    lampCone.value = uniforms.uTan.value / stage.rows;
    uniforms.uCone.value = lampCone.value / finer;
    target.setSize(Math.round(stage.rows * aspect * finer), Math.round(stage.rows * finer));
    texel.set(1 / target.width, 1 / target.height);
  });

  /** The wall under a finger: the point, and the directions in which it bends most */
  const touch = (x: number, y: number) => {
    const { w, h } = stage.size;
    const tan = uniforms.uTan.value;
    const ray = new THREE.Vector3().addScaledVector(right, ((2 * x) / w - 1) * (w / h) * tan)
      .addScaledVector(over, (1 - (2 * y) / h + uniforms.uShift.value) * tan).add(ahead).normalize();
    const at = eye.clone();
    for (let i = 0; i < 200; i++) {
      const v = side * field(at).value;
      if (v < 0.001) break;
      at.addScaledVector(ray, v * 0.57);
      if (at.distanceTo(eye) > 24) return null;
    }
    const normal = v3(field(at).slope).normalize();
    const u = new THREE.Vector3(0.3, 0.5, 0.8).cross(normal).normalize();
    const v = normal.clone().cross(u);
    // How the normal turns along u and v gives the shape operator, whose eigenvectors are the two directions
    const bend = (d: THREE.Vector3) => v3(field(at.clone().addScaledVector(d, 0.01)).slope).normalize().sub(v3(field(at.clone().addScaledVector(d, -0.01)).slope).normalize());
    const [du, dv] = [bend(u), bend(v)];
    const angle = 0.5 * Math.atan2(du.dot(v) + dv.dot(u), du.dot(u) - dv.dot(v));
    const along = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
    return { at, normal, along, across: normal.clone().cross(along), bend: -bend(along).dot(along) / 0.02 };
  };

  return {
    drag(dx, dy) {
      if (!inside) {
        orbit.a = Math.min(0.5, Math.max(-0.9, orbit.a - dx * 0.004));
        orbit.h = Math.min(0.9, Math.max(-0.9, orbit.h + dy * 0.004));
        return;
      }
      quiet = 0;
      if (crossing) return;
      if (block) {
        swing.yaw -= dx * 0.005;
        swing.pitch = Math.min(0.7, Math.max(-0.7, swing.pitch - dy * 0.005));
        return;
      }
      look.applyAxisAngle(up, dx * 0.004);
      const across = new THREE.Vector3().crossVectors(look, up);
      look.applyAxisAngle(across, dy * 0.004);
      up.applyAxisAngle(across, dy * 0.004);
      // Take the straight tunnel that lies most nearly where the visitor looks
      const best = COURSES.reduce((p, q) => (q.dot(look) > p.dot(look) ? q : p));
      if (best.dot(look) > course.dot(look) + 0.15) { course = best.clone(); axis = tunnel(eye, course); }
    },
    tap(x, y) {
      if (!inside) {
        // Hurry the opening along: first to the snap, then to the flight
        const to = now < SNAP - 1.2 ? SNAP - 1.2 : now < GROW ? GROW : now;
        skip += to - now;
        say(to < SNAP ? 'When the gap is two thirds of a ring’s width, the film snaps into two flat discs.'
          : 'This surface is the gyroid. It obeys the same rule as the film, and divides space into two labyrinths.');
        return;
      }
      quiet = 0;
      if (block) { say('Drag to turn the block. The flight inside starts in a moment.'); return; }
      if (calm && crossing) {
        // The second tap goes through the wall, in one step
        eye.copy(tunnel(crossing.to, course));
        look.copy(course);
        up.addScaledVector(look, -up.dot(look)).normalize();
        crossing = null;
        uniforms.uArc.value = 0;
        say(arrived());
        return;
      }
      if (crossing) return;
      const wall = touch(x, y);
      if (!wall) return;
      touched = now;
      if (calm) uniforms.uArc.value = 1.25;
      uniforms.uTouch.value.copy(wall.at);
      uniforms.uHole.value.set(wall.at.x, wall.at.y, wall.at.z, 0);
      uniforms.uAlong.value.copy(wall.along);
      uniforms.uAcross.value.copy(wall.across);
      uniforms.uBend.value = wall.bend;
      const out = wall.normal.multiplyScalar(-side);
      side = side > 0 ? -1 : 1;
      const beyond = wall.at.clone().addScaledVector(out, 1.3);
      crossing = { from: eye.clone(), to: v3(nearestJunction([beyond.x, beyond.y, beyond.z], side)), time: 2.6 + 0.35 * wall.at.distanceTo(eye) };
      course = COURSES.reduce((p, q) => (q.dot(out) + q.dot(look) > p.dot(out) + p.dot(look) ? q : p)).clone();
      say('Here the wall bends as much one way, along the gold line, as it does the other way, along the blue one.' + (calm ? ' Tap again to go through.' : ''));
    },
    dispose() {
      uniforms.uFilm.value.dispose();
      target.dispose();
      disposeObject3D(picture);
      stage.dispose();
    },
  };
}
