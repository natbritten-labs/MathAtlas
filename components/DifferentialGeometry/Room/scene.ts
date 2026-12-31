import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { onBall, reach, shortfall, stripLength, threadTriangle } from '@/lib/differential-geometry/orange-peel';
import { bakeSkins, bareGeometry } from './fruit';
import { makePeel, THICK, type Peel } from './peel';
import {
  antAt, bladeGeometry, bolsterGeometry, domeGeometry, faceGeometry, handleGeometry, inkTexture, leafGeometry, makeSheet, SHEET, starGeometry, threadGeometry, twigGeometry,
} from './props';
import {
  BALL_VERTEX, CLOTH_FRAGMENT, CLOTH_VERTEX, DEPTH_FRAGMENT, DEPTH_VERTEX, FACE_FRAGMENT, FLESH_FRAGMENT, LEAF_FRAGMENT, MIST_FRAGMENT, MIST_VERTEX, PAPER_FRAGMENT, PEEL_DEPTH_FRAGMENT, PEEL_DEPTH_VERTEX,
  PEEL_FRAGMENT, PEEL_VERTEX, PLAIN_FRAGMENT, PLAIN_VERTEX, WHOLE_FRAGMENT,
} from './shaders';
import { angles, centimetres, CM, HINT, measured, newCut, onPeel, PAPER, pinned, summed } from './words';

/** What only the window sees, to work out the shadows */
const SHADE = 2;
/** When the parts of one orange's story end, in seconds: whole, cut, rolled, rolled away, turned over */
const WHOLE = 6;
const CUT = 11;
const ROLLED = 25;
const AWAY = 28.5;
const OVER = 31.5;
const DAY = 46;
/** Widths of the cut, in radii of the orange */
const WIDTHS = [0.25, 0.5, 0.75, 1.25];
const DARK = 2.2;
const PANEL_AT = 33;
/** Curvature at which the sheet closes to a tube */
const FULL = (2 * Math.PI) / SHEET[0];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.03, radius: 0.3, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.75, min: 0.7 }, samples: 4, glow: 0.12,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;

  const MAP = small ? 1024 : 2048;
  const sun = new THREE.PerspectiveCamera(50, 1, 2, 40);
  sun.layers.set(SHADE);
  const depth = new THREE.WebGLRenderTarget(MAP, MAP, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const balls = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()];
  const shared = {
    uWindow: { value: new THREE.Vector3(-9.6, 4.9, -2.6) }, uAcross: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() },
    uSun: { value: new THREE.Matrix4() }, uDepth: { value: depth.texture }, uSpread: { value: new THREE.Vector2(0.5, MAP) },
    uDay: { value: DAY }, uPool: { value: new THREE.Vector4() }, uOpen: { value: 1 }, uFlat: { value: new THREE.Vector4() }, uClear: { value: new THREE.Vector3() }, uEye: { value: camera.position }, uBalls: { value: balls },
  };
  const window1 = shared.uWindow.value;
  const light = (to: THREE.Vector3, radius: number) => {
    sun.position.copy(window1);
    sun.lookAt(to);
    sun.fov = (2 * Math.atan(radius / window1.distanceTo(to)) * 180) / Math.PI;
    sun.updateProjectionMatrix();
    sun.updateMatrixWorld();
    shared.uSpread.value.x = Math.tan((sun.fov * Math.PI) / 360);
    shared.uAcross.value.setFromMatrixColumn(sun.matrixWorld, 0).multiplyScalar(1.5);
    shared.uUp.value.setFromMatrixColumn(sun.matrixWorld, 1).multiplyScalar(2.1);
    shared.uSun.value.copy(sun.projectionMatrix).multiply(sun.matrixWorldInverse);
  };
  const skins = bakeSkins(renderer, small);
  const { uZest, uPith, uFlesh } = skins;

  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(30, 24, 300, 240).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: CLOTH_VERTEX, fragmentShader: CLOTH_FRAGMENT, uniforms: shared }));
  const clothShade = new THREE.Mesh(cloth.geometry, new THREE.ShaderMaterial({ vertexShader: CLOTH_VERTEX, fragmentShader: DEPTH_FRAGMENT, uniforms: shared, side: THREE.DoubleSide }));
  clothShade.layers.set(SHADE);
  cloth.frustumCulled = clothShade.frustumCulled = false;
  scene.add(cloth, clothShade);
  const shade = new THREE.ShaderMaterial({ vertexShader: DEPTH_VERTEX, fragmentShader: DEPTH_FRAGMENT, side: THREE.DoubleSide });
  /** Something solid, and the shadow it casts */
  const solid = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, to: THREE.Object3D = scene) => {
    const group = new THREE.Group();
    const dark = new THREE.Mesh(geometry, shade);
    dark.layers.set(SHADE);
    group.add(new THREE.Mesh(geometry, material), dark);
    to.add(group);
    return group;
  };

  // ---- the orange that is being peeled
  const fruitTurn = { value: new THREE.Matrix3() };
  const bare = solid(bareGeometry(), new THREE.ShaderMaterial({ vertexShader: BALL_VERTEX, fragmentShader: FLESH_FRAGMENT, uniforms: { ...shared, uFlesh, uTurn: fruitTurn } }));
  const peelUniforms = {
    ...shared, uZest, uPith, uTurn: fruitTurn, uCentre: { value: new THREE.Vector3() }, uFront: { value: new THREE.Vector4() }, uLay: { value: new THREE.Vector4(1, 0, 0, 0) },
    uOver: { value: new THREE.Vector4() }, uCurl: { value: 0.8 }, uThick: { value: THICK }, uSplit: { value: 0.5 },
  };
  let peel: Peel = makePeel(0.5);
  const skin = new THREE.Mesh(peel.geometry, new THREE.ShaderMaterial({ vertexShader: PEEL_VERTEX, fragmentShader: PEEL_FRAGMENT, uniforms: peelUniforms, side: THREE.DoubleSide, alphaToCoverage: true }));
  const skinShade = new THREE.Mesh(peel.geometry, new THREE.ShaderMaterial({ vertexShader: PEEL_DEPTH_VERTEX, fragmentShader: PEEL_DEPTH_FRAGMENT, uniforms: peelUniforms, side: THREE.DoubleSide }));
  skinShade.layers.set(SHADE);
  skin.frustumCulled = skinShade.frustumCulled = false;
  scene.add(skin, skinShade);

  // ---- the orange that waits
  const waitTurn = { value: new THREE.Matrix3() };
  const waiting = solid(new THREE.SphereGeometry(1, 128, 96), new THREE.ShaderMaterial({ vertexShader: BALL_VERTEX, fragmentShader: WHOLE_FRAGMENT, uniforms: { ...shared, uZest, uPith, uTurn: waitTurn } }));

  // ---- small things
  const plain = (base: [number, number, number], shine: number, blur: number, metal = 0, pattern = 0) => new THREE.ShaderMaterial({
    vertexShader: PLAIN_VERTEX, fragmentShader: PLAIN_FRAGMENT, side: THREE.DoubleSide,
    uniforms: { ...shared, uBase: { value: new THREE.Vector3(...base) }, uKind: { value: new THREE.Vector4(shine, blur, metal, pattern) } },
  });
  const green = new THREE.ShaderMaterial({ vertexShader: PLAIN_VERTEX, fragmentShader: LEAF_FRAGMENT, uniforms: shared, side: THREE.DoubleSide });
  const bark = plain([0.10, 0.12, 0.035], 0.03, 0.5, 0, 4);
  const star = starGeometry();
  const heroStar = solid(star, bark);
  heroStar.matrixAutoUpdate = false;
  solid(star, bark, waiting);
  solid(twigGeometry(), bark, waiting);
  ([[1.45, 0.36, -0.75, 0.25, 0.35, 0.12], [1.05, 0.29, -0.6, 1.9, 0.16, 0.09]] as const).forEach(([long, wide, bend, heading, up, along]) => {
    const leaf = solid(leafGeometry(long, wide, bend), green, waiting);
    leaf.position.set(along * 0.8, 1.16 + along, 0.02);
    leaf.rotation.set(0, heading, up, 'YXZ');
  });

  const half = new THREE.Group();
  const halfTurn = { value: new THREE.Matrix3() };
  solid(domeGeometry(), new THREE.ShaderMaterial({ vertexShader: BALL_VERTEX, fragmentShader: WHOLE_FRAGMENT, uniforms: { ...shared, uZest, uPith, uTurn: halfTurn } }), half);
  solid(faceGeometry(), new THREE.ShaderMaterial({ vertexShader: PLAIN_VERTEX, fragmentShader: FACE_FRAGMENT, uniforms: shared }), half);
  const knife = new THREE.Group();
  solid(bladeGeometry(), plain([0.78, 0.76, 0.72], 0.8, 0.10, 1, 3), knife);
  solid(bolsterGeometry(), plain([0.85, 0.58, 0.24], 0.8, 0.08, 1), knife).position.set(-0.06, 0.10, 0);
  solid(handleGeometry(), plain([0.075, 0.034, 0.013], 0.055, 0.05, 0, 2), knife).position.set(-0.12, 0.13, 0);
  scene.add(half, knife);

  const sheet = makeSheet();
  const ink = inkTexture();
  const ant = { value: new THREE.Vector4() };
  const paper = solid(sheet.geometry, new THREE.ShaderMaterial({
    vertexShader: PLAIN_VERTEX, fragmentShader: PAPER_FRAGMENT, side: THREE.DoubleSide,
    uniforms: { ...shared, uInk: { value: ink }, uSheet: { value: new THREE.Vector2(...SHEET) }, uAnt: ant },
  }));

  const upright = () => size.w < size.h;

  // ---- words, numbers and buttons
  const veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  veil.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(26rem,96vw) 7rem at 50% max(8rem,calc(7.5svh + 3.8rem)),rgb(4 5 12/.62),rgb(4 5 12/.5) 45%,rgb(4 5 12/.24) 72%,transparent),linear-gradient(to top,rgb(4 5 12/.6),rgb(4 5 12/.3) 5rem,transparent 9rem)';
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;display:flex;align-items:center;gap:.5rem;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);transition:opacity 1.2s;opacity:0;visibility:hidden';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'padding:0 1rem;text-align:center;text-wrap:balance;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.45rem;align-items:center';
  const name = document.createElement('span');
  name.textContent = 'Cut';
  const buttons = WIDTHS.map((width, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = centimetres(width);
    b.setAttribute('aria-label', `Cut another orange ${centimetres(width)} wide`);
    b.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.3rem .8rem;background:rgb(4 5 12/.55);border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.95rem;color:inherit;transition:border-color .4s';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => another(i));
    return b;
  });
  row.append(name, ...buttons);
  panel.append(readout, row);
  const tags = [0, 1, 2].map(() => {
    const tag = document.createElement('div');
    tag.setAttribute('aria-hidden', 'true');
    tag.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;font:italic 1.05rem/1 Georgia,serif;color:rgb(255 250 240);text-shadow:0 0 3px rgb(20 8 0),0 0 6px rgb(20 8 0),0 0 12px rgb(20 8 0);font-variant-numeric:lining-nums;opacity:0;transition:opacity .4s';
    return tag;
  });
  container.append(veil, ...tags, panel);

  // ---- where things lie. A narrower cut makes a longer strip, and everything moves apart to give it room.
  let room = 1;
  const spots = () => {
    const tall = upright();
    const at2 = (wide: [number, number], high: [number, number]) => (tall ? high : wide).map((v) => v * room) as [number, number];
    // The widest strip ends nearer the middle, where the fruit would lie on it
    const aside = peel.cut.width > 1 ? 1.35 : 0;
    return {
      wait: at2([-4.68, -3.42], [2.0, -6.3]), rest: at2([2.65 + aside, 2.35], [-1.55, 3.75]), half: at2([1.05 + aside, 3.5], [-3.0, 2.35]),
      knife: at2([-3.45, 3.72], [-9, 9]), paper: at2([5.2, -3.6], [-2.3, -6.6]),
    };
  };
  const turn = new THREE.Matrix4(), about = new THREE.Matrix4(), at = new THREE.Vector3(), rest = new THREE.Vector3(), way = new THREE.Vector3(), axis = new THREE.Vector3();
  const lay = (v: THREE.Vector3) => { const l = peelUniforms.uLay.value; return v.set(l.x * v.x - l.y * v.z + l.z, v.y, l.y * v.x + l.x * v.z + l.w); };
  const cutTo = (u: number) => (peel.cut.end + 7) * Math.min(1, Math.max(0, (u - WHOLE) / (CUT - WHOLE)));
  /** How the orange stands at moment u of its story, up to where it has rolled over its peel */
  const roll = (u: number) => {
    peel.stand(peel.reached((u - CUT) / (ROLLED - CUT)), turn, at);
    turn.premultiply(about.makeRotationY(-Math.atan2(peelUniforms.uLay.value.y, peelUniforms.uLay.value.x)));
    lay(at);
    // It turns on its end against the knife
    if (u < CUT) turn.multiply(about.makeRotationY(-Math.PI * 3 * (1 - smooth(u / CUT))));
  };
  const show = (u: number) => {
    const { cut, box } = peel;
    const angle = upright() ? 1.18 : -0.12;
    peelUniforms.uLay.value.set(Math.cos(angle), Math.sin(angle), 0, upright() ? 0.2 : 0.05);
    roll(u);
    const phi = peel.reached((u - CUT) / (ROLLED - CUT));
    const gone = smooth((u - ROLLED) / (AWAY - ROLLED));
    if (gone > 0) {
      const [x, z] = spots().rest;
      way.copy(rest.set(x, 0, z)).sub(at).setY(0);
      const far = way.length();
      axis.set(way.z, 0, -way.x).normalize();
      turn.premultiply(about.makeRotationAxis(axis, (far * gone) / (1 - THICK)));
      at.addScaledVector(way, gone);
      at.y = 1 - THICK * smooth((far * gone - 1.2) / 1.3);
    }
    fruitTurn.value.setFromMatrix4(turn);
    bare.matrix.copy(turn).setPosition(at);
    bare.matrixWorldNeedsUpdate = true;
    heroStar.matrix.copy(bare.matrix);
    heroStar.matrixWorldNeedsUpdate = true;
    heroStar.visible = u < ROLLED;
    balls[0].set(at.x, at.y, at.z, u > CUT ? 1 - THICK : 1);
    peelUniforms.uCentre.value.copy(at);
    if (gone > 0) peelUniforms.uCentre.value.y = 0.98; // the shader's sign that nothing holds the peel down any more
    peelUniforms.uFront.value.set(u > CUT ? phi : -1, u > CUT ? peel.lengthAt(phi) + 3 * gone : 0, cutTo(u), cut.width);
    peelUniforms.uOver.value.set(Math.min(1, Math.max(0, (u - AWAY + 1.2) / (OVER - AWAY + 1.2))), 0, box.x, box.z);
    peelUniforms.uSplit.value = 0.3 + 0.36 * cut.width;
    peelUniforms.uCurl.value = cut.width > 1 ? 0.42 : 0.75;
    mist.uniforms.uNow.value = u;
  };

  // ---- oil that sprays from the knife
  const DROPS = small ? 500 : 1100;
  const drops = new THREE.BufferGeometry();
  drops.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * DROPS), 3));
  drops.setAttribute('aDrop', new THREE.BufferAttribute(new Float32Array(4 * DROPS), 4));
  const mist = new THREE.ShaderMaterial({
    vertexShader: MIST_VERTEX, fragmentShader: MIST_FRAGMENT, uniforms: { uDay: shared.uDay, uNow: { value: 0 }, uPixel: { value: 1000 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const cloud = new THREE.Points(drops, mist);
  cloud.frustumCulled = false;
  scene.add(cloud);
  const spray = () => {
    const where = drops.getAttribute('position'), how = drops.getAttribute('aDrop');
    const p = new THREE.Vector3(), o = new THREE.Vector3();
    for (let i = 0; i < DROPS; i++) {
      const u = WHOLE + ((i + Math.random()) / DROPS) * (CUT - WHOLE);
      const phi = Math.min(cutTo(u), peel.cut.end);
      const { point } = onBall(peel.cut, phi, reach(peel.cut, phi)[1]);
      roll(u);
      o.set(point.x, point.y, point.z).applyMatrix4(turn);
      p.copy(o).add(at);
      where.setXYZ(i, p.x, p.y, p.z);
      const speed = 0.35 + 1.5 * Math.random() ** 2;
      const [a, b, c] = [0, 0, 0].map(() => (Math.random() - 0.5) * 1.1);
      how.setXYZW(i, (o.x + a) * speed, (o.y + b) * speed + 0.35, (o.z + c) * speed, u);
    }
    where.needsUpdate = how.needsUpdate = true;
  };

  // ---- pins and thread
  const white = plain([0.80, 0.74, 0.62], 0.02, 0.6, 0, 1), pearl = plain([0.86, 0.80, 0.72], 0.07, 0.03);
  const pins = new THREE.Group();
  const headShape = new THREE.SphereGeometry(0.052, 24, 16);
  let host: THREE.Object3D = waiting;
  let corners: THREE.Vector3[] = [];
  let sums: number[] = [];
  const pin = (on: THREE.Object3D, where: THREE.Vector3[]) => {
    for (const child of [...pins.children]) {
      child.traverse((o) => { if (o instanceof THREE.Mesh && o.geometry !== headShape) o.geometry.dispose(); });
      pins.remove(child);
    }
    host = on;
    corners = where;
    host.add(pins);
    const r = on === waiting ? 1 : 1 - THICK;
    corners.forEach((c, i) => {
      solid(headShape, pearl, pins).position.copy(c).multiplyScalar(r + 0.045);
      if (corners.length > 1 && (i || corners.length === 3)) solid(threadGeometry(corners[(i + corners.length - 1) % corners.length], c, r, 0.0095), white, pins);
    });
    sums = corners.length === 3 ? threadTriangle(corners as [THREE.Vector3, THREE.Vector3, THREE.Vector3]).angles.map((a) => Math.round((a * 180) / Math.PI)) : [];
  };

  // ---- one orange after another
  let chosen = 1;
  let u = calm ? OVER : 0;
  let first = true; // the opening, with the camera close
  let dark = 0;     // seconds left of the cloud that passes while the table is laid again
  let waitingFor = -1;
  let touched = -1e3;
  let hint = 0;
  let now = 0;
  const tell = (line: string, seconds = 13) => { say(line); hint = now + seconds; };
  const short = () => shortfall(Math.PI / 2, WIDTHS[chosen] / 2);
  const setTable = (i: number) => {
    chosen = i;
    const next = makePeel(WIDTHS[i]);
    peel.geometry.dispose();
    peel = next;
    skin.geometry = skinShade.geometry = next.geometry;
    room = Math.min(1.42, Math.max(1, next.box.x / 5.97));
    show(0);
    spray();
    if (host === bare) pin(waiting, []);
    readout.textContent = measured(WIDTHS[i], stripLength(next.cut), short());
    buttons.forEach((b, j) => {
      b.setAttribute('aria-pressed', String(i === j));
      b.style.borderColor = i === j ? 'rgb(255 190 110/.8)' : 'rgb(255 255 255/.16)';
    });
  };
  function another(i: number) {
    if (dark > 0) return;
    touched = now;
    first = false;
    tell(newCut(WIDTHS[i], shortfall(Math.PI / 2, WIDTHS[i] / 2)), 22);
    if (calm) { setTable(i); u = OVER; return; }
    waitingFor = i;
    dark = DARK;
  }

  // ---- the camera, and what is under a finger
  const look = new THREE.Vector3(), close = new THREE.Vector3();
  let back = calm ? 1 : 0;
  const aim = (clock: number) => {
    const tall = upright();
    back = first ? Math.max(back, smooth((u - 10) / 8.5)) : 1;
    const sway = calm ? 0 : Math.sin(clock * 0.11);
    const pitch = tall ? 0.95 - 0.40 * (1 - back) : 0.74 - 0.32 * (1 - back);
    camera.fov = tall ? 34 : 26;
    const off = (wide: number) => wide / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    const near = tall ? 3.3 : Math.min(6.2, 3.7 * camera.aspect), far = tall ? Math.max(9.9, 21.4 * camera.aspect) : Math.max(15.2, 9.5 * camera.aspect);
    const d = off(near) + (off(far * room) - off(near)) * back;
    close.copy(at).setY(tall ? 1.15 : 1.12);
    look.set(0, 0, (tall ? -1.55 : -0.85) * room).lerp(close, 1 - back);
    const yaw = 0.035 * sway + (tall ? 0.42 : -0.58) * (1 - back);
    camera.position.set(look.x + d * Math.sin(yaw) * Math.cos(pitch), look.y + d * Math.sin(pitch), look.z + d * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    light(look, 3.3 + (tall ? 6.4 : 5.2) * room * back);
  };
  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector3();
  const under = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    let best: { on: THREE.Object3D; where: THREE.Vector3 } | null = null, least = Infinity;
    for (const [on, r] of [[waiting, 1], [bare, 1 - THICK]] as const) {
      const hit = ray.ray.intersectSphere(new THREE.Sphere(spot.setFromMatrixPosition(on.matrixWorld).clone(), r), new THREE.Vector3());
      const far = hit?.distanceTo(camera.position) ?? Infinity;
      if (hit && far < least) { least = far; best = { on, where: on.worldToLocal(hit).normalize() }; }
    }
    return best as { on: THREE.Object3D; where: THREE.Vector3 } | null;
  };
  /** Place on the cloth, or a little above it */
  const ground = (height: number) => ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3());
  const onPaper = () => {
    const p = ground(0.35);
    if (!p) return false;
    paper.worldToLocal(p);
    return Math.abs(p.x) < 1.6 && Math.abs(p.z) < 1.25;
  };

  let curl = 0.75, curlTo = 0.75;
  let hand: 'peel' | 'orange' | 'paper' = 'peel';
  let heldAt = -1;
  const spin = new THREE.Vector2();
  const spinBy = (x: number, y: number) => {
    waiting.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis.set(0, 1, 0), x));
    waiting.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis.set(1, 0, 0), y));
  };

  waiting.rotation.set(0.34, 0.2, 0.55);
  half.rotation.set(0.34, 0, 0.50, 'YXZ');
  bare.matrixAutoUpdate = false;
  pin(waiting, [[-0.42, 0.52, 0.74], [0.62, 0.40, 0.68], [0.02, -0.42, 0.90]].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize().applyQuaternion(waiting.quaternion.clone().invert())));
  setTable(chosen);

  const tagPlace = new THREE.Vector3(), middle = new THREE.Vector3(), facing = new THREE.Vector3();
  const label = () => {
    const shown1 = sums.length === 3 && back > 0.8 && dark <= 0;
    if (shown1) middle.copy(corners[0]).add(corners[1]).add(corners[2]).normalize();
    tags.forEach((tag, i) => {
      if (!shown1) { tag.style.opacity = '0'; return; }
      tagPlace.copy(corners[i]).addScaledVector(middle, -0.34).normalize();
      facing.copy(tagPlace).transformDirection(host.matrixWorld);
      host.localToWorld(tagPlace.multiplyScalar(1.03));
      const seen = facing.dot(spot.copy(camera.position).sub(tagPlace).normalize());
      tagPlace.project(camera);
      tag.textContent = `${sums[i]}°`;
      tag.style.transform = `translate(${(((tagPlace.x + 1) / 2) * size.w).toFixed(1)}px,${(((1 - tagPlace.y) / 2) * size.h).toFixed(1)}px) translate(-50%,-50%)`;
      tag.style.opacity = seen > 0.12 ? '1' : '0';
    });
  };

  let shown = 0;
  stage.run((dt, clock) => {
    now = clock;
    shown += dt;
    if (dark > 0) {
      const was = dark;
      dark = Math.max(0, dark - dt);
      if (was > DARK / 2 && dark <= DARK / 2) { setTable(waitingFor); u = WHOLE - 1.6; }
    } else if (!calm && now - touched > 3) u = Math.min(OVER, u + dt);
    if (first && u >= OVER) first = clock < 40;
    if (!calm && dark <= 0 && u >= OVER && now - touched > 22 && clock > 58) another((chosen + (chosen === 1 ? 2 : 1)) % WIDTHS.length);
    if (hint && clock > hint) { hint = 0; say(HINT); }

    show(u);
    const place = spots();
    waiting.position.set(place.wait[0], 1, place.wait[1]);
    if (!calm) { spinBy(spin.x * dt, spin.y * dt); spin.multiplyScalar(Math.exp(-2.6 * dt)); }
    waiting.updateMatrixWorld();
    waitTurn.value.setFromMatrix4(waiting.matrixWorld);
    balls[1].set(place.wait[0], 1, place.wait[1], 1);
    half.position.set(place.half[0], 1, place.half[1]);
    half.updateMatrixWorld();
    halfTurn.value.setFromMatrix4(half.matrixWorld);
    balls[2].set(place.half[0], 0.72, place.half[1], 0.82);
    knife.position.set(place.knife[0], 0.01, place.knife[1]);
    knife.rotation.y = 0.17;
    paper.position.set(place.paper[0], 0, place.paper[1]);
    paper.rotation.y = -0.32;
    curl += (curlTo - curl) * (calm ? 1 : 1 - Math.exp(-2.4 * dt));
    sheet.curl(curl + (calm ? 0 : 0.10 * Math.sin(clock * 0.35)));
    ant.value.set(...antAt(calm ? 1.1 : clock * 0.16), clock * 14);
    aim(clock);
    label();
    const tall = upright();
    shared.uFlat.value.set(...(tall ? [4.8, 7.6, 0, -0.6] : [6.6, 4.4, 0, 0.2]) as [number, number, number, number]).multiplyScalar(room);
    // In the opening the light falls on one orange only
    const [px, pz, rx, rz] = (tall ? [-0.5, -0.3, 4.6, 7.4] : [-0.9, 0.6, 6.4, 4.0]).map((v) => v * room);
    const wide = smooth((back - 0.12) / 0.8);
    const mix = (a: number, b: number) => a + (b - a) * wide;
    shared.uPool.value.set(mix(at.x - 0.25, px), mix(at.z + 0.1, pz), mix(2.7, rx), mix(2.4, rz));
    shared.uOpen.value = wide;
    shared.uClear.value.set(place.paper[0], place.paper[1], 1.7);
    const cloudy = dark > 0 ? smooth(Math.abs(dark / DARK - 0.5) * 2.4 - 0.2) : 1;
    shared.uDay.value = DAY * cloudy * (calm ? 1 : smooth(shown / 1.8) * (1 + 0.04 * Math.sin(clock * 0.23)));
    if (panel.style.visibility === 'hidden' && (calm || clock > PANEL_AT)) { panel.style.visibility = 'visible'; panel.style.opacity = '1'; }

    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(depth);
    renderer.clear();
    renderer.render(scene, sun);
    renderer.setRenderTarget(null);
  }, () => {
    mist.uniforms.uPixel.value = stage.rows / Math.tan((13 * Math.PI) / 180) / 2;
    // On a wide screen the numbers and the buttons stand in the corners, clear of the fruit
    const wide = size.w > 1000;
    Object.assign(panel.style, { flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', padding: wide ? '0 1.6rem 0 4rem' : '0', bottom: wide ? '1.5rem' : '4.2rem' });
  });

  return {
    drag(dx, dy, where) {
      if (now - heldAt > 0.3) {
        const hit = where && under(where.x, where.y);
        hand = hit?.on === waiting ? 'orange' : where && onPaper() ? 'paper' : 'peel';
      }
      heldAt = touched = now;
      const step = 900 / Math.max(420, size.w);
      if (hand === 'orange') {
        spinBy(dx * 0.009, dy * 0.009);
        if (!calm) spin.set(dx * 0.25, dy * 0.25);
      } else if (hand === 'paper') curlTo = Math.min(FULL, Math.max(0, curlTo + dx * 0.006 * step));
      else { if (dark <= 0) u = Math.min(OVER, Math.max(CUT, u + dx * 0.022 * step)); }
    },
    tap(x, y) {
      touched = now;
      const hit = under(x, y);
      if (hit) {
        const next = host === hit.on && corners.length < 3 ? [...corners, hit.where] : [hit.where];
        // Two pins at the same place, or opposite each other, do not say which way the thread should go
        if (next.length > 1 && next.slice(0, -1).some((c) => { const a = c.angleTo(hit.where); return a < 0.12 || a > 3; })) return;
        pin(hit.on, next);
        if (next.length < 3) { tell(pinned(next.length)); return; }
        const total = sums.reduce((a, b) => a + b);
        readout.textContent = angles(sums);
        tell(summed(total, threadTriangle(next as [THREE.Vector3, THREE.Vector3, THREE.Vector3]).excess * (hit.on === waiting ? CM : CM * (1 - THICK)) ** 2), 16);
        return;
      }
      if (onPaper()) { curlTo = curlTo > 1.4 ? 0.5 : FULL; tell(PAPER, 16); return; }
      readout.textContent = measured(WIDTHS[chosen], stripLength(peel.cut), short());
      const p = ground(0.05);
      if (!p) return;
      const l = peelUniforms.uLay.value;
      const [a, b] = [p.x - l.z, p.z - l.w];
      const over = peelUniforms.uOver.value.x > 0.5 ? -1 : 1;
      const near = peel.nearest(l.x * a + l.y * b, over * (l.x * b - l.y * a));
      if (near.off < Math.max(0.5, 0.7 * peel.cut.width)) tell(onPeel(near.along, Math.abs(Math.tan(near.middle))), 14);
      else tell(HINT);
    },
    dispose() {
      [veil, panel, ...tags].forEach((e) => e.remove());
      skins.dispose();
      ink.dispose();
      headShape.dispose();
      depth.dispose();
      stage.dispose();
    },
  };
}
