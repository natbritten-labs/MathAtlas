import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { CUBES, DODECA_VERTICES, ROTATIONS, ROTATION_CLASSES, composeRotations, type RotationKind } from '@/lib/simple-groups/icosahedral';
import { attempts, nearestTurn, part, thereAndBack, turnBetween, turnsFacing, TURNS } from '@/lib/simple-groups/jewel';
import { BOXES, createJewels, REACH } from './jewels';
import { FAR, hang, WALL } from './layout';
import { createPanel, type Mode } from './panel';
import { LENS_FRAGMENT, METAL_FRAGMENT, METAL_VERTEX, SHADE_FRAGMENT, SHADE_VERTEX, WALL_FRAGMENT, WALL_VERTEX } from './shaders';
import { ALL, INVITE, record, shuffleWords, SPLIT, STILL, STONES, sumWords, TIMES, verdict } from './words';

const UP = new THREE.Vector3(0, 1, 0);
const LENS = 30;
const SLOPE = 2 * Math.tan((LENS * Math.PI) / 360);
/** Seconds without a touch before it goes on turning by itself, and between turns */
const QUIET = 14, NEXT = 7;
/** Small enough to be hidden inside another cube */
const HIDDEN = 0.5;
/** Light on the other jewels while this one is looked at */
const DIM = 0.44;
const quat = (i: number) => new THREE.Quaternion(...TURNS[i]);
const settle = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** What the eye looks at, how much fits in the height there, from which side, and how far down the screen it lies */
interface View { x: number; y: number; z: number; span: number; yaw: number; pitch: number; at: number; blur: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const tall = container.clientWidth < container.clientHeight;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.5, threshold: 1.0 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  renderer.setClearColor(0x050302, 1);

  // ---- the cabinet behind, drawn by itself so that it can be out of focus
  const layout = hang(tall);
  const behind = new THREE.Scene();
  const glow = { uClick: { value: 0 }, uGlint: { value: new THREE.Vector2(-3, 0) } };
  const others = createJewels(59, true, { uClick: { value: 0 }, uGlint: { value: new THREE.Vector2(-3, 0) } });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.ShaderMaterial({
    vertexShader: WALL_VERTEX, fragmentShader: WALL_FRAGMENT,
    uniforms: { uBay: { value: layout.bays.map((b) => new THREE.Vector4(...b)) }, uRise: { value: layout.rise }, uBayLit: { value: [0, 0, 0, 0, 0] }, uSoft: { value: 0 } },
  }));
  wall.position.z = -WALL;
  const metal = (links: number, count: number) => {
    const shape = new THREE.CylinderGeometry(1, 1, 1, links ? 6 : 20);
    shape.setAttribute('aLit', new THREE.InstancedBufferAttribute(new Float32Array(count).fill(1), 1));
    const mesh = new THREE.InstancedMesh(shape, new THREE.ShaderMaterial({ vertexShader: METAL_VERTEX, fragmentShader: METAL_FRAGMENT, uniforms: { uLinks: { value: links }, uSeen: { value: 1 } }, transparent: !links }), count);
    mesh.frustumCulled = false;
    return mesh;
  };
  const chains = metal(3, 59);
  const shade = new THREE.InstancedBufferGeometry();
  const square = new THREE.PlaneGeometry(2, 2);
  shade.index = square.index;
  shade.setAttribute('position', square.getAttribute('position'));
  const shadeSpots = new THREE.InstancedBufferAttribute(new Float32Array(59 * 3), 3);
  shade.setAttribute('aSpot', shadeSpots);
  shade.instanceCount = 59;
  const shades = new THREE.Mesh(shade, new THREE.ShaderMaterial({ vertexShader: SHADE_VERTEX, fragmentShader: SHADE_FRAGMENT, transparent: true, depthWrite: false }));
  shades.frustumCulled = false;
  behind.add(wall, shades, chains, others.group);

  const picture = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const lensValues = { uPicture: { value: picture.texture }, uBlur: { value: 0 }, uAspect: { value: 1 }, uRows: { value: 1 } };
  const lens = screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: LENS_FRAGMENT, defines: { TAPS: small ? 24 : 44 }, depthTest: false, depthWrite: false, uniforms: lensValues,
  }));
  lens.renderOrder = -1;

  // ---- the jewel
  const jewel = createJewels(1, false, glow);
  const chain = metal(7, 1);
  const pin = metal(0, 1);
  scene.add(lens, chain, pin, jewel.group);
  /** It hangs from one of its corners */
  const hung = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...DODECA_VERTICES[7]).normalize(), UP);
  const rest = new THREE.Quaternion(), offset = new THREE.Quaternion(), held = new THREE.Quaternion();
  let state = 0;
  /** A turn under way: about an axis of the jewel's place, from −angle back to 0 */
  let turning: { axis: THREE.Vector3; angle: number; from: number; long: number; h: number } | null = null;
  let holding = false, released = -99, pinned = 0;
  let solo = -1;
  const wanted = [1, 1, 1, 1, 1];

  // ---- where the eye can be
  const views = () => {
    const aspect = camera.aspect;
    const wide = Math.max(layout.width / aspect, layout.height / (tall ? 0.432 : 0.545));
    return {
      one: { x: 0, y: 0, z: 0, span: Math.max(6.0, 4.05 / aspect), yaw: 0, pitch: 0.10, at: tall ? 0.475 : 0.585, blur: 0.0125 },
      all: { x: 0, y: 0, z: 0, span: wide - FAR * SLOPE, yaw: 0, pitch: 0, at: tall ? 0.452 + layout.middle / wide : 0.505, blur: 0 },
    } satisfies Record<string, View>;
  };
  let view: View = views().one;
  let from = view, to = view, moveAt = -99, moveLong = 1;
  let keep: 'one' | 'all' | null = 'one'; // refit this view when the window changes
  let clock = 0;
  const look = (next: View, seconds: number, name: typeof keep = null) => { from = { ...view }; to = next; moveAt = clock; moveLong = seconds; keep = name; };

  // ---- what is shown
  let mode: Mode = 'one';
  let chosen: number[] = [0];
  let opened = calm, touched = 0, turnedAt = 0;
  let spread = calm ? 1 : 0, lowered = calm ? 1 : 0; // how far the sixty have turned, and come down on their chains
  let spreading = calm, lowering = calm;
  let picked = -1, pickedAt = -99, cursor = 0;
  let level = DIM; // light on the others
  let only: number[] | null = null; // the families that are lit, or all
  const light = new Float32Array(60).fill(calm ? DIM : 0);
  let bright = 1;
  const bays = new Float32Array(5).fill(calm ? 0.5 : 0.3);
  const pressed: Record<string, number> = {};
  let later: [number, () => void][] = [];
  const at = (when: number, go: () => void) => { later.push([when, go]); };
  const occupants = (s: number) => [0, 1, 2, 3, 4].map((place) => ROTATIONS[s].cubePerm.indexOf(place));

  const turnBy = (h: number, seconds: number, aloud: boolean) => {
    const before = occupants(state), r = ROTATIONS[h];
    state = composeRotations(h, state);
    offset.identity();
    turning = calm ? null : { axis: new THREE.Vector3(...r.axis), angle: r.angle, from: clock, long: seconds, h };
    panel.beads(before, r.cubePerm, record(h));
    if (aloud) say(shuffleWords(h, before));
    turnedAt = clock;
  };
  const alone = (k: number) => { solo = k; wanted.forEach((_, i) => { wanted[i] = k < 0 || i === k ? 1 : HIDDEN; }); };
  const act = () => { touched = turnedAt = clock; };
  const choose = () => {
    const p = part(chosen), sizes = chosen.map((i) => ROTATION_CLASSES[i].members.length);
    only = [...chosen];
    panel.sum(sumWords(sizes, p.size), verdict(p));
    panel.families(true, mode === 'split', chosen);
  };
  const pick = (i: number) => {
    picked = i; pickedAt = clock; cursor = i;
    panel.beads([0, 1, 2, 3, 4], ROTATIONS[i].cubePerm, record(i));
    say(i ? shuffleWords(i, [0, 1, 2, 3, 4]) : 'This is the jewel as it was. Doing nothing counts as one of the sixty turns.');
  };
  const go = (next: Mode, seconds = 2.6) => {
    if (next === mode) return;
    mode = next;
    picked = -1;
    panel.mode(mode);
    if (mode === 'one') {
      only = null;
      level = DIM;
      panel.sum('', '');
      panel.families(false, false, []);
      panel.beads(occupants(state), [0, 1, 2, 3, 4], record(0));
      look(views().one, seconds, 'one');
      say(INVITE);
      return;
    }
    // Among the others the jewel stands for the turn that does nothing
    if (state) turnBy(turnBetween(state, 0), 1.6, false);
    alone(-1);
    level = 1;
    look(views().all, seconds, 'all');
    if (mode === 'split') { panel.noBeads(); chosen = [0]; choose(); say(SPLIT); }
    else { only = null; panel.noBeads(); panel.sum('', ''); panel.families(true, false, []); say(ALL); }
  };
  const begin = () => { open(); act(); };
  const panel = createPanel(container, tall, calm, {
    turn(kind: RotationKind) {
      begin();
      if (mode !== 'one') go('one', 1.8);
      if (solo >= 0) alone(-1);
      const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(rest.clone().invert());
      const all = turnsFacing(kind, [facing.x, facing.y, facing.z]), n = pressed[kind] ?? 0;
      pressed[kind] = n + 1;
      turnBy(all[n % Math.min(all.length, 6)], 1.9, true);
    },
    mode(next) { begin(); go(next); },
    family(i) { begin(); chosen = chosen.includes(i) ? chosen.filter((j) => j !== i) : [...chosen, i].sort((a, b) => a - b); choose(); say(SPLIT); },
  });

  // ---- the opening
  const script = () => {
    const T = TIMES;
    const near = (x: number, y: number, z: number, span: number, yaw: number, pitch: number, atY: number): View => ({ x, y, z, span, yaw, pitch, at: atY, blur: 0.035 });
    view = near(0.30, 0.02, 1.30, tall ? 1.7 : 1.45, -0.42, 0.34, tall ? 0.5 : 0.6);
    look(near(-0.25, 0.10, 1.32, tall ? 2.3 : 2.2, 0.30, 0.12, tall ? 0.5 : 0.6), T.cubes + 0.6);
    at(T.cubes - 0.9, () => look(views().one, 2.3, 'one'));
    at(T.cubes + 1.0, () => alone(4));
    [1, 3, 0, 2].forEach((k, i) => at(T.cubes + 3.4 + i * 0.62, () => { solo = -1; wanted[k] = 1; }));
    const ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(hung.clone().invert());
    const [half, third, fifth] = thereAndBack([ahead.x, ahead.y, ahead.z]);
    at(T.half + 0.7, () => turnBy(half, 2.4, false));
    at(T.more + 0.5, () => turnBy(third, 2.2, false));
    at(T.more + 3.5, () => turnBy(fifth, 2.0, false));
    at(T.sixty - 0.6, () => { lowering = true; level = 1; panel.noBeads(); });
    at(T.sixty + 0.2, () => look(views().all, 4.4, 'all'));
    at(T.sixty + 2.2, () => { spreading = true; });
    at(T.sixty + 4.6, () => panel.families(true, false, []));
    const sums = attempts();
    sums.forEach(({ families }, i) => {
      // The first and the last are read more slowly than those that fail
      const when = i === 0 ? T.split + 0.5 : i === sums.length - 1 ? T.none : T.split + 1.9 + (i - 1) * 0.52;
      at(when, () => { chosen = families; choose(); });
    });
    at(T.known - 0.3, () => { panel.sum('', ''); panel.families(false, false, []); only = null; level = DIM; look(views().one, 3.6, 'one'); });
    at(T.known + 3.2, () => { opened = true; act(); });
    later.sort((a, b) => a[0] - b[0]);
  };
  const open = () => {
    if (opened) return;
    // Somebody was quicker than the opening: hang up the sixty at once
    opened = true;
    later = [];
    turning = null;
    lowering = spreading = true;
    lowered = Math.max(lowered, 0.6);
    only = null;
    level = DIM;
    alone(-1);
    panel.sum('', '');
    panel.families(false, false, []);
    panel.beads(occupants(state), [0, 1, 2, 3, 4], record(0));
    look(views().one, 1.6, 'one');
  };
  if (calm) say(STILL); else script();

  // ---- drawing
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), v = new THREE.Vector3();
  const sway = new THREE.Quaternion();
  const spun = TURNS.map((_, i) => ({ axis: new THREE.Vector3(...ROTATIONS[i].axis), angle: ROTATIONS[i].angle }));
  let shown = false, clicked = -99;
  const rod = (mesh: THREE.InstancedMesh, i: number, a: THREE.Vector3, along: THREE.Quaternion, long: number, thick: number) => {
    mesh.setMatrixAt(i, matrix.compose(a, along, v.set(thick, long, thick)));
    mesh.instanceMatrix.needsUpdate = true;
  };
  const none = new THREE.Quaternion();
  const step = (dt: number) => {
    while (later.length && later[0][0] <= clock) later.shift()![1]();
    if (opened && !shown) { shown = true; panel.controls(); panel.mode(mode); if (!turning) panel.beads(occupants(state), [0, 1, 2, 3, 4], record(0)); }
    const quiet = opened && !calm && mode === 'one' && !holding && clock - touched > QUIET;
    if (quiet && clock - turnedAt > NEXT) {
      if (solo >= 0) { alone(-1); turnedAt = clock; }
      else {
        const kinds: RotationKind[] = ['edge', 'vertex', 'face72', 'face144'], n = (pressed.self = (pressed.self ?? 0) + 1);
        const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(rest.clone().invert());
        turnBy(turnsFacing(kinds[n % 4], [facing.x, facing.y, facing.z])[n % 3], 2.6, false);
      }
    }

    const e = calm ? 1 : smooth((clock - moveAt) / moveLong), fit = keep && moveAt + moveLong < clock ? views()[keep] : to;
    const mix = (a: number, b: number) => a + (b - a) * e;
    view = {
      x: mix(from.x, fit.x), y: mix(from.y, fit.y), z: mix(from.z, fit.z), yaw: mix(from.yaw, fit.yaw), pitch: mix(from.pitch, fit.pitch),
      at: mix(from.at, fit.at), blur: mix(from.blur, fit.blur), span: Math.exp(mix(Math.log(from.span), Math.log(fit.span))),
    };
    const away = view.span / SLOPE;
    camera.fov = LENS;
    camera.position.set(view.x + Math.sin(view.yaw) * Math.cos(view.pitch) * away, view.y + Math.sin(view.pitch) * away, view.z + Math.cos(view.yaw) * Math.cos(view.pitch) * away);
    camera.lookAt(view.x, view.y, view.z);
    camera.setViewOffset(size.w, size.h, 0, (0.5 - view.at) * size.h, size.w, size.h);
    const depth = (near: number, far: number) => { camera.near = near; camera.far = far; camera.updateProjectionMatrix(); };
    camera.updateMatrixWorld();

    // Everything sways a little on its chain
    sway.setFromAxisAngle(UP, 0.20 + (calm ? 0 : 0.20 * Math.sin(clock * 0.23) + 0.05 * Math.sin(clock * 0.61)));
    rest.copy(sway).multiply(hung);

    // The jewel: its place, what is still to turn, and which of the sixty it is in
    if (turning) {
      const t = (clock - turning.from) / turning.long;
      offset.setFromAxisAngle(turning.axis, -turning.angle * (1 - smooth(Math.min(1, t))));
      if (t >= 1) { turning = null; offset.identity(); clicked = clock; }
    } else if (!holding && clock - released > 0) {
      const left = 2 * Math.acos(Math.min(1, Math.abs(offset.w)));
      if (left > 0) {
        offset.slerp(none, calm ? 1 : settle(6.5, dt));
        if (left < 0.02) { offset.identity(); clicked = clock; }
      }
    }
    q.copy(rest).multiply(offset).multiply(quat(state)).normalize();
    jewel.turns[0].set(q.x, q.y, q.z, q.w);
    glow.uClick.value = calm ? 0 : Math.exp(-Math.max(0, clock - clicked) * 3.2) * smooth((clock - clicked) / 0.08);
    wanted.forEach((w, i) => { jewel.grow[i] += (w - jewel.grow[i]) * (calm ? 1 : settle(3.6, dt)); });
    // A light is carried past now and then
    const lap = calm ? 0 : opened ? ((clock - touched) % 11) / 3.4 : clock < TIMES.cubes ? (clock % 3.6) / 3.0 : ((clock - TIMES.cubes) % 9) / 3.4;
    glow.uGlint.value.set(-2.2 + 4.4 * lap, lap > 0 && lap < 1 ? Math.sin(Math.PI * lap) ** 0.6 : 0);

    const active = (holding || turning !== null || offset.w < 0.9999) && !calm ? 1 : 0;
    pinned += (active - pinned) * (calm ? 1 : settle(active ? 6 : 3, dt));
    rest.normalize();
    jewel.place.uTurn.value[0].set(rest.x, rest.y, rest.z, rest.w);
    jewel.place.uSeen.value = 0.55 * pinned;
    if (jewel.outline) jewel.outline.visible = pinned > 0.01;
    pin.visible = Boolean(turning);
    if (turning) {
      const t = (clock - turning.from) / turning.long;
      q.setFromUnitVectors(UP, p.copy(turning.axis).applyQuaternion(rest));
      (pin.material as THREE.ShaderMaterial).uniforms.uSeen.value = smooth(t * 6) * smooth((1 - t) * 6);
      rod(pin, 0, p.set(0, 0, 0), q, 4.7, 0.021);
    }
    // The families
    const mine = only === null || only.includes(0) ? 1 : 0.13;
    bright += (mine - bright) * (calm ? 1 : settle(9, dt));
    jewel.spots[0].set(0, 0, 0, bright);
    // Out of sight above, or up to the arch of its own niche when that is in view
    const sharp = 1 - Math.min(1, view.blur / 0.0125), long = 14 + (layout.bays[0][3] * away / (away + WALL) - REACH - 14) * smooth(sharp);
    rod(chain, 0, p.set(0, REACH + 0.02 + long / 2, 0), none, long, 0.030);
    chain.geometry.getAttribute('aLit').setX(0, 0.5 * bright);
    chain.geometry.getAttribute('aLit').needsUpdate = true;

    if (spreading) spread = calm ? 1 : Math.min(1, spread + dt / 3.0);
    if (lowering) lowered = calm ? 1 : Math.min(1, lowered + dt / 3.2);
    others.group.visible = chains.visible = shades.visible = lowered > 0;
    ROTATION_CLASSES.forEach((c, f) => {
      const lit = only === null ? level : only.includes(f) ? 1.15 : 0.07;
      bays[f] += ((only === null ? level * 0.8 : only.includes(f) ? 1 : 0.06) - bays[f]) * (calm ? 1 : settle(8, dt));
      for (const i of c.members) {
        if (!i) continue;
        const spot = layout.spots[i], n = i - 1;
        light[i] += (lit - light[i]) * (calm ? 1 : settle(8, dt));
        // They come down on their chains one after another
        const wait = ((i * 0.618) % 1) * 0.45, down = 1 - smooth((lowered - wait) / 0.55), y = spot.y + down * 30;
        const flash = picked === i ? 1 + 1.3 * Math.exp(-(clock - pickedAt) * (calm ? 0 : 0.9)) : picked >= 0 && only === null ? 0.6 : 1;
        const turn = spun[i], own = smooth((spread - ((i * 0.382) % 1) * 0.22) / 0.78);
        q.copy(rest).multiply(held.setFromAxisAngle(turn.axis, turn.angle * own));
        others.turns[n].set(q.x, q.y, q.z, q.w);
        others.spots[n].set(spot.x, y, spot.z, light[i] * flash);
        const chainLong = Math.max(0.1, spot.top - spot.y - REACH);
        rod(chains, n, p.set(spot.x, y + REACH + chainLong / 2, spot.z), none, chainLong, 0.045);
        chains.geometry.getAttribute('aLit').setX(n, 0.15 + 0.6 * light[i]);
        shadeSpots.setXYZ(n, spot.x + 0.9, y - 1.1, -WALL + 0.05);
      }
    });
    chains.geometry.getAttribute('aLit').needsUpdate = shadeSpots.needsUpdate = true;
    const w = wall.material.uniforms;
    for (let f = 0; f < 5; f++) w.uBayLit.value[f] = bays[f];
    w.uSoft.value = 1;

    const [pw, ph] = [Math.round((stage.rows * size.w) / size.h), Math.round(stage.rows)];
    if (picture.width !== pw || picture.height !== ph) picture.setSize(pw, ph);
    depth(Math.max(1, away * 0.5), away + 60);
    renderer.setRenderTarget(picture);
    renderer.render(behind, camera);
    renderer.setRenderTarget(null);
    lensValues.uBlur.value = view.blur;
    lensValues.uRows.value = ph;
    lensValues.uAspect.value = camera.aspect;

    // Only the jewel is left to draw: keep the depths close together, so that the joints are clean
    depth(Math.max(0.04, away - 2.6), away + 3);
    layout.bays.forEach(([x, y, , h], i) => {
      const s = onScreen(p.set(x, y - h, -WALL));
      panel.under(i, s.x, s.y + 12);
    });
  };
  const onScreen = (a: THREE.Vector3) => { a.project(camera); return { x: ((a.x + 1) / 2) * size.w, y: ((1 - a.y) / 2) * size.h }; };
  stage.run((dt, now) => { clock = now; step(dt); });

  // ---- what is under the finger?
  const ray = new THREE.Raycaster();
  const cubeAt = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    const t = jewel.turns[0], back = new THREE.Quaternion(t.x, t.y, t.z, t.w).invert();
    const [o, d] = [ray.ray.origin.clone().applyQuaternion(back), ray.ray.direction.clone().applyQuaternion(back)];
    let best = -1, near = Infinity;
    BOXES.forEach((axes, k) => {
      const inv = axes.clone().transpose(), s = jewel.grow[k];
      const r = new THREE.Ray(o.clone().applyMatrix3(inv), d.clone().applyMatrix3(inv));
      const hit = r.intersectBox(new THREE.Box3(new THREE.Vector3(-s, -s, -s), new THREE.Vector3(s, s, s)), new THREE.Vector3());
      if (hit && hit.distanceTo(r.origin) < near) { near = hit.distanceTo(r.origin); best = k; }
    });
    return best;
  };
  const copyAt = (x: number, y: number) => {
    let best = -1, near = Infinity;
    layout.spots.forEach((s, i) => {
      const c = onScreen(i ? p.set(s.x, s.y, s.z) : p.set(0, 0, 0)), d = Math.hypot(c.x - x, c.y - y);
      if (d < near) { near = d; best = i; }
    });
    return near < (tall ? 24 : 46) * (best ? 1 : 1.4) ? best : -1;
  };
  const showAlone = (k: number) => {
    alone(k);
    if (k < 0) { say('All five cubes again.'); return; }
    const at = ROTATIONS[state].cubePerm[k];
    say(`The ${STONES[k]} cube alone. Its ${CUBES[at].length} corners are also corners of the dodecahedron, which has ${DODECA_VERTICES.length}.`);
  };
  let byKey = false, keyed = -99;
  const key = (e: KeyboardEvent) => {
    byKey = e.key === 'Enter' || e.key === ' ';
    if (e.key !== 'Escape') return;
    begin();
    if (mode !== 'one') go('one'); else { alone(-1); say(INVITE); }
  };
  container.addEventListener('keydown', key);

  const start = () => {
    if (holding) return;
    // Take the jewel as it is, even in the middle of a turn
    turning = null;
    holding = true;
    grasped = state;
  };
  let grasped = 0;
  /** Let go: it settles in the nearest of the sixty */
  const letGo = () => {
    if (!holding) return;
    holding = false;
    released = clock;
    const now = offset.clone().multiply(quat(state)).normalize(), { turn } = nearestTurn([now.x, now.y, now.z, now.w]);
    const h = turnBetween(grasped, turn), before = occupants(grasped);
    offset.copy(now).multiply(quat(turn).invert()).normalize();
    if (offset.w < 0) offset.set(-offset.x, -offset.y, -offset.z, -offset.w);
    state = turn;
    panel.beads(before, ROTATIONS[h].cubePerm, record(h));
    say(h ? shuffleWords(h, before) : 'It went back to the position it came from. Turn it further to reach another.');
    act();
  };
  // The finger leaves without a word to the room, so listen for it here
  const up = () => { if (holding && keyed < 0) letGo(); };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  let timer = 0;

  return {
    drag(dx, dy, place) {
      begin();
      if (mode !== 'one') { if (place) return; go('one', 1.8); }
      if (solo >= 0) alone(-1);
      start();
      const rate = place ? (0.55 * view.span) / size.h : 0.0085;
      const by = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * rate, (place ? dx : -dx) * rate, 0));
      const inPlace = rest.clone().invert().multiply(by).multiply(rest);
      offset.premultiply(inPlace).normalize();
      keyed = place ? -99 : clock;
      if (!place) { clearTimeout(timer); timer = window.setTimeout(() => { keyed = -99; letGo(); }, 550); }
    },
    tap(x, y) {
      const enter = byKey;
      byKey = false;
      if (!opened) { begin(); return; }
      act();
      if (mode === 'one') { const k = enter ? (solo + 2) % 6 - 1 : cubeAt(x, y); showAlone(k === solo ? -1 : k); return; }
      const i = enter ? (mode === 'split' ? -1 : (cursor + 1) % 60) : copyAt(x, y);
      if (i < 0) return;
      if (mode === 'split') {
        const f = ROTATION_CLASSES.findIndex((c) => c.members.includes(i));
        chosen = chosen.includes(f) ? chosen.filter((j) => j !== f) : [...chosen, f].sort((a, b) => a - b);
        choose();
        say(SPLIT);
      } else pick(i);
    },
    dispose() {
      clearTimeout(timer);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      container.removeEventListener('keydown', key);
      behind.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      picture.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
}
