import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { blend, BRASS, carry, notesOf, overlap, sampled, strike } from '@/lib/representation-theory/plate';
import { between, film, views, type View } from './course';
import { createPanel } from './panel';
import { bowGeometry, brushTexture, GROUND, hideTexture, plateGeometry, seating, stemGeometry } from './place';
import { createSand, type Sand } from './sand';
import {
  DUST_FRAGMENT, DUST_VERTEX, FLAT_VERTEX, FRAMES, GRAIN_FRAGMENT, GRAIN_VERTEX, LENS_FRAGMENT, PLATE_FRAGMENT, PLATE_VERTEX, SHADE_FRAGMENT, SHADE_VERTEX,
  SOLID_FRAGMENT, SOLID_VERTEX, SWELL_FRAGMENT, SWELL_VERTEX, TABLE_FRAGMENT, TABLE_VERTEX,
} from './shaders';
import { ALL_SAY, BACK_SAY, FAMILY_SAY, type Move, moveSay, noteSay, pickSay, STILL, strikeSay, SWEEP_SAY, TIMES } from './words';

const FOV = 28;
const TAN = Math.tan((FOV * Math.PI) / 360);
/** The highest note offered, in units of ω a² √(ρh/D) */
const HIGHEST = 1965;
/** Above this, a soft mallet hardly starts a note */
const SOFT = 420;
/** Notes of the opening, counted from 0: the first, two finer ones, one that turns into itself, one that reverses, a pair, and the last */
const PLAYED = { first: 10, finer: 27, finest: 68, same: 14, reversed: 13, pair: 29, last: 133 };
/** How the front plate stands on the table */
const STAND = 0.40;
/** How far the light reaches round the front plate, and how far when all the plates are to be seen */
const POOL = 1.22, FLOOD = 18;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Half a wavelength as part of the side: bending waves get shorter with the square root of the pitch */
const waveOf = (frequency: number) => clamp(Math.PI / Math.sqrt(frequency), 0.062, 0.34);

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.5, threshold: 1.0 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, glow: 0.12,
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  camera.fov = FOV;
  const notes = notesOf(BRASS, HIGHEST);

  // ---- sand on the front plate, and on all the others
  const CELLS = 160, FEW = 96;
  const GRAIN = small ? 0.00114 : 0.00090, COARSE = small ? 0.0034 : 0.0026;
  const front = createSand(renderer, { grain: GRAIN, tiles: [1, 1], rows: small ? 300 : 430, cells: CELLS, pile: 512 });
  const { seats, groups, tiles } = seating(small);
  const back = createSand(renderer, { grain: COARSE, tiles, rows: small ? 300 : 620, cells: FEW, pile: 128 });

  const light = { uEye: { value: new THREE.Vector3() }, uLens: { value: new THREE.Vector4(3, 0, 0, 0) }, uDay: { value: 1 }, uPool: { value: new THREE.Vector3(POOL, 0, 0) } };
  const heroPose = new THREE.Vector4(0, 0, STAND, 0);
  const poses = [heroPose], seatPoses = seats.map((s) => new THREE.Vector4(s.x, s.z, s.yaw, 0));
  const everyPose = [heroPose, ...seatPoses];
  const brush = brushTexture(), hide = hideTexture();
  const world = new THREE.Scene();
  const time = { value: 0 }, rowsNow = { value: 1 };
  const right = { value: new THREE.Vector3() }, up = { value: new THREE.Vector3() }, out = { value: new THREE.Vector3() };

  const many = (geometry: THREE.BufferGeometry, count: number, material: THREE.ShaderMaterial, order: number) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geometry.index;
    for (const [name, a] of Object.entries(geometry.attributes)) g.setAttribute(name, a);
    g.instanceCount = count;
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    world.add(mesh);
    return mesh;
  };

  // ---- the table
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader: TABLE_VERTEX, fragmentShader: TABLE_FRAGMENT, uniforms: {
      ...light, uHide: { value: hide },
      uFrame: { value: [...groups.map((g) => new THREE.Vector4(g.x, g.z, g.halfWide, g.halfDeep)), new THREE.Vector4(0, 0, 0.66, 0.66)].slice(0, FRAMES) }, uTurn: { value: [...groups.map((g) => g.yaw), STAND] },
    },
  }));
  table.position.y = GROUND;
  table.renderOrder = -5;
  world.add(table);
  many(new THREE.PlaneGeometry(2, 2), everyPose.length, new THREE.ShaderMaterial({
    vertexShader: SHADE_VERTEX(everyPose.length), fragmentShader: SHADE_FRAGMENT, uniforms: { uPose: { value: everyPose }, uGround: { value: GROUND } }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }), -4);

  // ---- brass
  const plate = plateGeometry(), stem = stemGeometry(), bow = bowGeometry();
  const shimmer = { value: 0 };
  const sandOf = (sand: Sand) => ({ uTiles: { value: new THREE.Vector2(sand === front ? 1 : tiles[0], sand === front ? 1 : tiles[1]) }, uEach: { value: sand.each }, uPile: { value: sand.heaps }, uPileCells: { value: sand.pile } });
  const plates = (sand: Sand, pose: THREE.Vector4[], grain: number, moves: { value: number }) => many(plate, pose.length, new THREE.ShaderMaterial({
    vertexShader: PLATE_VERTEX(pose.length), fragmentShader: PLATE_FRAGMENT,
    uniforms: { ...light, ...sandOf(sand), uPose: { value: pose }, uField: { value: sand.field }, uCells: { value: sand.cells }, uBrush: { value: brush }, uLayerHigh: { value: grain * 1.3 }, uShimmer: moves, uTime: time },
  }), 0);
  plates(front, poses, GRAIN, shimmer);
  plates(back, seatPoses, COARSE, { value: 0 });
  const solid = (pose: THREE.Vector4[]) => new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX(pose.length), fragmentShader: SOLID_FRAGMENT, uniforms: { ...light, uPose: { value: pose }, uGround: { value: GROUND } }, side: THREE.DoubleSide });
  many(stem, everyPose.length, solid(everyPose), 0);
  many(bow, 1, solid([small ? new THREE.Vector4(-1.05, 1.55, 0.35, GROUND) : new THREE.Vector4(1.00, -0.98, -1.50, GROUND)]), 0);

  // ---- grains
  const grains = (sand: Sand, pose: THREE.Vector4[], grain: number, shadow: boolean) => {
    const uniforms = { ...light, ...sandOf(sand), uA: { value: sand.places }, uPose: { value: pose }, uLayerHigh: { value: grain * 1.3 }, uSize: { value: grain }, uRows: rowsNow, uShadow: { value: shadow ? 1 : 0 }, uRight: right, uUp: up, uBack: out };
    const points = new THREE.Points(sand.grains, new THREE.ShaderMaterial({
      vertexShader: GRAIN_VERTEX(pose.length), fragmentShader: GRAIN_FRAGMENT, uniforms,
      ...(shadow ? { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}),
    }));
    points.frustumCulled = false;
    points.renderOrder = shadow ? 1 : 2;
    world.add(points);
    return { points, uniforms };
  };
  const frontShadow = grains(front, poses, GRAIN, true), frontGrains = grains(front, poses, GRAIN, false), backGrains = grains(back, seatPoses, COARSE, false);

  // ---- the vibration, drawn far too large
  const swell = {
    ...light, uField: { value: front.field }, uHeroPose: { value: heroPose }, uMirror: { value: new THREE.Vector4(1, 0, 1, 0) }, uSwell: { value: new THREE.Vector2(0.088, 0.034) }, uCells: { value: CELLS }, uBeat: { value: 1 }, uSeen: { value: 0 },
  };
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 150, 150), new THREE.ShaderMaterial({
    vertexShader: SWELL_VERTEX, fragmentShader: SWELL_FRAGMENT, uniforms: swell, side: THREE.DoubleSide, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }));
  glass.frustumCulled = false;
  glass.renderOrder = 4;
  world.add(glass);

  const specks = new THREE.BufferGeometry();
  specks.setDrawRange(0, small ? 50 : 130);
  const dust = new THREE.Points(specks, new THREE.ShaderMaterial({ vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms: { ...light, uTime: time, uRows: rowsNow }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  dust.frustumCulled = false;
  dust.renderOrder = 5;
  world.add(dust);

  // ---- the lens
  const seen = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const lens = { uSeen: { value: seen.texture }, uGrid: { value: new THREE.Vector2(1, 1) }, uNear: { value: 0 } };
  scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: LENS_FRAGMENT(small ? 26 : 44), uniforms: lens, depthTest: false, depthWrite: false })));

  // ---- what the plates play
  const hero = { note: PLAYED.first, dial: 0, toDial: 0, yaw: 0, quarters: 0, loud: 0, toLoud: 0, wave: 0.25, stir: 0, rest: 0, shake: 0 };
  let parts = [sampled(notes[hero.note].shapes[0], CELLS), sampled(notes[hero.note].shapes[0], CELLS)];
  const mixed = new Float32Array(CELLS * CELLS);
  const lay = () => {
    const [c, s] = [Math.cos(hero.dial), Math.sin(hero.dial)];
    const [a, b] = parts;
    for (let i = 0; i < mixed.length; i++) mixed[i] = c * a[i] + s * b[i];
    // ∫w² = 1 over four units of area, so twice the shape has a typical size of 1
    front.lay(0, mixed, 2);
  };
  const play = (note: number, dial = 0) => {
    hero.note = note;
    hero.dial = hero.toDial = dial;
    const { shapes, frequency } = notes[note];
    parts = [sampled(shapes[0], CELLS), sampled(shapes[shapes.length - 1], CELLS)];
    hero.wave = waveOf(frequency);
    lay();
  };
  play(PLAYED.first);

  const ofKind = [0, 1, 2, 3, 4].map((k) => notes.map((_, i) => i).filter((i) => notes[i].kind === k));
  /** Which of its kind's notes each plate plays */
  const lifted = [0, 0, 0, 0, 0];
  const noteAt = (i: number) => { const s = seats[i], list = ofKind[s.kind]; return list[Math.min(list.length - 1, (s.kind === 4 ? s.rank >> 1 : s.rank) + lifted[s.kind])]; };
  const tune = (kind: number) => seats.forEach((s, i) => { if (s.kind === kind) { const { shapes } = notes[noteAt(i)]; back.lay(i, sampled(shapes[s.kind === 4 ? s.rank % 2 : 0], FEW), 2); } });
  for (let k = 0; k < 5; k++) tune(k);
  const choir = { leap: 0, loud: 0, toLoud: 0, stir: 0, next: 0, turn: 0 };

  // ---- a blow
  const struck = { on: false, age: 0, starts: [] as { f: number; much: number; shape: Float32Array }[] };
  const shelf = new Map<string, Float32Array>();
  const COARSER = 80;
  const wide = new Float32Array(CELLS * CELLS);
  const kept = (note: number, which: number) => {
    const name = `${note} ${which}`;
    let have = shelf.get(name);
    if (!have) { have = sampled(notes[note].shapes[which], COARSER); shelf.set(name, have); }
    return have;
  };
  /** Work ahead a little in every picture, so that the first blow does not stall */
  let ready = 0;
  const loudest = notes.filter((n) => n.frequency < SOFT * 1.75).length;
  const prepare = () => { if (ready < loudest) { notes[ready].shapes.forEach((_, j) => kept(ready, j)); ready++; } };
  const sum = new Float32Array(COARSER * COARSER);
  let peak = 1;
  const ring = (age: number) => {
    sum.fill(0);
    for (const s of struck.starts) {
      const a = (s.much / s.f) * Math.sin(s.f * age * 0.30) * Math.exp(-age * (0.35 + s.f * 0.0022));
      if (Math.abs(a) < 1e-6) continue;
      for (let i = 0; i < sum.length; i++) sum[i] += a * s.shape[i];
    }
    if (age < 0.5) { let top = 0; for (const v of sum) top = Math.max(top, Math.abs(v)); peak = Math.max(peak * (age < 0.05 ? 0 : 1), top, 1e-4); }
    const k = 2.4 / peak, last = COARSER - 1;
    for (let y = 0; y < CELLS; y++) for (let x = 0; x < CELLS; x++) {
      const [u, v] = [(x / (CELLS - 1)) * last, (y / (CELLS - 1)) * last], [i, j] = [Math.min(last - 1, u | 0), Math.min(last - 1, v | 0)], [p, q] = [u - i, v - j];
      const o = j * COARSER + i;
      wide[y * CELLS + x] = k * ((sum[o] * (1 - p) + sum[o + 1] * p) * (1 - q) + (sum[o + COARSER] * (1 - p) + sum[o + COARSER + 1] * p) * q);
    }
    front.lay(0, wide, 1);
  };

  // ---- what is shown now
  let free = calm;
  let clock = 0, flood = 0;
  const pane = { seen: 0, to: 0, left: 0, mirror: 1, diagonal: false, move: null as null | { how: Move; t: number; from: number; done: () => void } };
  const look = { azim: 0, elev: 0, toAzim: 0, toElev: 0, all: false, view: null as View | null };
  let shares: number[] | null = null;
  const spot = (() => {
    // A place on a still line of the first figure, where the opening begins
    const f = parts[0];
    for (let x = Math.round(CELLS * 0.56); x < CELLS * 0.9; x++) { const o = Math.round(CELLS * 0.60) * CELLS + x; if (f[o] * f[o + 1] <= 0) return [(x + 0.5) / (CELLS - 1) - 0.5, 0.60 * (CELLS / (CELLS - 1)) - 0.5]; }
    return [0.2, 0.1];
  })();
  const [cs, sn] = [Math.cos(STAND), Math.sin(STAND)];
  const shots = views(small, { x: cs * spot[0] - sn * spot[1], z: -(sn * spot[0] + cs * spot[1]) });

  const shape = () => { const { shapes } = notes[hero.note]; return shapes.length === 1 ? shapes[0] : blend(shapes[0], Math.cos(hero.toDial), shapes[1], Math.sin(hero.toDial)); };
  const partner = () => { const { shapes } = notes[hero.note]; return shapes.length === 1 ? null : blend(shapes[0], -Math.sin(hero.toDial), shapes[1], Math.cos(hero.toDial)); };
  /** The symmetry of the plate itself, when it has been turned on the table since */
  const symmetry = (how: Move) => (how === 'turn' ? 1 : 4 + ((((how === 'middle' ? 2 : 1) - 2 * hero.quarters) % 4) + 4) % 4);

  const quiet = () => {
    if (struck.on) { struck.on = false; lay(); }
    if (shares) { shares = null; panel.share(null); }
  };
  const sing = (loud = 1) => { hero.toLoud = loud; hero.rest = 0; };
  /** Without motion, let the sand find its figure at once */
  const settle = (sand: Sand, wave: number, times: number) => { sand.step(times / 60, 1, wave, 0, times); };
  const finishMove = () => { if (pane.move) { pane.move.done(); pane.move = null; } };

  const move = (how: Move) => {
    finishMove();
    quiet();
    const was = shape(), g = symmetry(how), moved = carry(was, g), other = partner();
    const [same, cross] = [overlap(moved, was), other ? overlap(moved, other) : null];
    pane.mirror = 1;
    pane.diagonal = how === 'diagonal';
    sing(0.45);
    // The glass reverses or not. In a pair, the sand then follows the reflected vibration.
    const dial = other && how !== 'turn' ? hero.toDial + Math.atan2(cross!, same) : hero.toDial;
    pane.to = 1;
    pane.left = 1e9;
    pane.move = {
      how, t: calm ? 1 : 0, from: hero.yaw,
      done: () => {
        if (how === 'turn') { hero.yaw = (hero.quarters + 1) * (Math.PI / 2); hero.quarters++; }
        pane.left = calm ? 1e9 : 3.4;
        if (other && how !== 'turn') { hero.dial = hero.toDial = ((dial % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); pane.mirror = 1; lay(); sing(); if (calm) settle(front, hero.wave, 420); }
        else pane.mirror = how === 'turn' ? 1 : -1;
        if (free) say(moveSay(how, same, cross));
      },
    };
    if (calm) finishMove();
  };

  const choose = (note: number, dial = 0) => {
    finishMove();
    quiet();
    pane.to = 0;
    pane.seen = Math.min(pane.seen, 0.3);
    play(note, dial);
    sing();
    hero.shake = 0.8;
    if (calm) { pane.seen = 0; settle(front, hero.wave, 560); }
  };

  const blow = (x: number, y: number) => {
    finishMove();
    const heard = notes.slice(0, loudest);
    const { starts, shares: found } = strike(heard, 2 * x, 2 * y, SOFT);
    shares = found;
    panel.share(found);
    say(strikeSay(found));
    struck.starts = [];
    starts.forEach((list, i) => list.forEach((much, j) => { if (Math.abs(much) > 1e-4) struck.starts.push({ f: heard[i].frequency, much, shape: kept(i, j) }); }));
    struck.on = true;
    struck.age = calm ? 0.16 : 0;
    peak = 1e-4;
    pane.mirror = 1;
    if (calm) { ring(0.16); pane.seen = 1; }
    pane.to = 1;
    pane.left = 4.6;
  };

  const toAll = (on: boolean) => {
    look.all = on;
    if (on) { choir.loud = choir.toLoud = choir.leap = 1; choir.stir = 0.6; }
  };

  const begin = () => {
    if (free) return;
    free = true;
    if (clock < TIMES.all) { play(PLAYED.last); sing(); hero.yaw = hero.quarters = 0; pane.move = null; pane.to = 0; pane.mirror = 1; choir.toLoud = 1; }
    panel.show();
    panel.dim(1);
  };

  const panel = createPanel(container, small, notes.length, {
    note(to) { begin(); choose(to); const n = notes[to]; say(n.kind === 4 ? FAMILY_SAY : BACK_SAY); },
    family(to) { begin(); finishMove(); quiet(); pane.to = 0; hero.toDial = (to * Math.PI) / 180; sing(); if (calm) { hero.dial = hero.toDial; lay(); settle(front, hero.wave, 420); } say(FAMILY_SAY); },
    move(how) { begin(); if (look.all) toAll(false); move(how); },
    all() { begin(); toAll(!look.all); say(look.all ? ALL_SAY : BACK_SAY); },
  });

  // ---- the opening
  const script: [number, () => void][] = [
    [1.4, () => { hero.toLoud = 0.13; }], [2.8, () => { hero.toLoud = 0.30; }], [4.4, () => sing(1)],
    [TIMES.notes, () => { play(PLAYED.finer); sing(); }], [TIMES.notes + 2.4, () => { play(PLAYED.finest); sing(); }],
    [TIMES.same - 0.3, () => { play(PLAYED.same); sing(); }], [TIMES.same + 1.2, () => { pane.to = 1; pane.left = 1e9; }], [TIMES.same + 2.6, () => move('turn')],
    [TIMES.reversed - 0.3, () => choose(PLAYED.reversed)], [TIMES.reversed + 0.8, () => { pane.to = 1; pane.left = 1e9; }], [TIMES.reversed + 2.1, () => move('turn')],
    [TIMES.pair - 0.3, () => choose(PLAYED.pair)], [TIMES.pair + 1.2, () => { hero.toDial = Math.PI * 0.75; }],
    [TIMES.all + 0.4, () => choose(PLAYED.last)], [TIMES.all + 1.9, () => { choir.loud = choir.toLoud = choir.leap = 1; choir.stir = 0.6; }],
  ];
  let act = 0;

  if (calm) {
    back.step(1 / 60, 0, 0.2, 0);
    front.step(1 / 60, 0, 0.2, 0);
    play(PLAYED.last);
    settle(front, hero.wave, 640);
    settle(back, 0.2, 560);
    hero.loud = hero.toLoud = choir.loud = choir.toLoud = 0;
    panel.show();
    panel.dim(1);
    say(STILL);
  }

  const world3 = new THREE.Vector3();
  const onScreen = (x: number, y: number, z: number) => { world3.set(x, y, z).project(camera); return { x: (world3.x * 0.5 + 0.5) * size.w, y: (0.5 - world3.y * 0.5) * size.h }; };

  const frame = (dt: number) => {
    const goal = !free ? film(clock, shots) : look.all ? shots.all : shots.rest;
    if (!free || calm || !look.view) look.view = { ...goal };
    else look.view = between(look.view, goal, 1 - Math.exp(-dt * 1.7));
    const v = look.view;
    const ease = calm ? 1 : 1 - Math.exp(-dt * 5);
    look.azim += (look.toAzim - look.azim) * ease;
    look.elev += (look.toElev - look.elev) * ease;
    const idle = calm ? 0 : 0.035 * Math.sin(clock * 0.13) * smooth(v.wide / 0.8);
    const far = Math.max(v.wide / (TAN * (size.w / size.h)), v.high / TAN);
    const azim = v.azim + look.azim + idle, elev = clamp(v.elev + look.elev + 0.3 * idle, 0.16, 1.42);
    camera.position.set(v.x + far * Math.sin(azim) * Math.cos(elev), v.y + far * Math.sin(elev), v.z + far * Math.cos(azim) * Math.cos(elev));
    camera.near = far * 0.08;
    camera.far = far * 6 + 30;
    camera.lookAt(v.x, v.y, v.z);
    // The words are above and the controls below, so the middle of the picture lies a little low
    camera.setViewOffset(size.w, size.h, 0, -size.h * v.low, size.w, size.h);
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right.value, up.value, out.value);
    light.uEye.value.copy(camera.position);
    light.uLens.value.set(far, v.blur, v.most, v.deep);
    lens.uNear.value = v.most * 0.8;
  };

  const advance = (dt: number) => {
    const near = (from: number, to: number, rate: number) => from + (to - from) * (1 - Math.exp(-dt * rate));
    hero.rest += dt;
    // Once the figure stands, the note sinks. Now and then it swells again and shakes the ridges.
    if (free && !struck.on && !pane.move && hero.rest > 6) { const beat = (hero.rest - 6) % 9; hero.toLoud = beat < 1.1 ? 1 : 0.5; hero.stir = beat < 0.5 ? 0.035 : 0; } else hero.stir = 0;
    hero.loud = near(hero.loud, hero.toLoud, 4);
    choir.loud = near(choir.loud, choir.toLoud, 2);
    if (struck.on) {
      struck.age += dt;
      ring(struck.age);
      hero.loud = 0.9;
      if (struck.age > 4.6) { struck.on = false; lay(); sing(); }
    } else {
      const go = hero.toDial - hero.dial;
      if (Math.abs(go) > 1e-4) { hero.dial += clamp(go, -dt * 0.56, dt * 0.56); hero.rest = 0; lay(); }
    }
    if (pane.move) {
      const m = pane.move;
      m.t += dt / 1.9;
      const e = smooth(clamp((m.t - 0.15) / 0.85, 0, 1));
      if (m.how === 'turn') hero.yaw = m.from + e * (Math.PI / 2);
      else pane.mirror = Math.cos(Math.PI * e);
      if (m.t >= 1) finishMove();
    }
    pane.left -= dt;
    if (pane.left < 0) pane.to = 0;
    pane.seen = near(pane.seen, pane.to, 3.2);
    // The choir changes its notes, one kind after another
    if (choir.toLoud > 0 && free) {
      choir.turn += dt;
      if (choir.turn > 7) {
        choir.turn = 0;
        const k = choir.next++ % 5;
        lifted[k] = lifted[k] ? 0 : small ? 4 : 5;
        tune(k);
      }
    }
    // A new note first shakes the sand all over the plate, so that every line gets its share
    hero.shake = Math.max(0, hero.shake - dt);
    const fresh = struck.on ? 0 : hero.shake;
    front.step(dt, hero.loud, struck.on ? 0.16 : hero.wave + 0.34 * fresh, hero.stir + 0.5 * fresh);
    // The first leap of all the plates together is the highest
    choir.leap = near(choir.leap, 0, 0.9);
    back.step(dt, choir.loud * (1 + 0.4 * choir.leap), 0.2 + 0.14 * choir.leap, choir.stir);
    choir.stir = 0;
  };

  stage.run((dt, now) => {
    clock = calm ? 1e3 : now;
    time.value = calm ? 5 : clock;
    if (!calm) {
      if (!free) {
        while (act < script.length && clock > script[act][0]) script[act++][1]();
        panel.dim((clock - TIMES.still) / 2);
        if (clock > TIMES.rest) begin();
      }
      advance(dt);
      if (clock > 1) prepare();
    }
    heroPose.z = STAND + hero.yaw;
    frame(dt);
    // In the opening the light runs out over the table, just before all the sand leaps
    const wants = free ? (look.all ? 1 : 0) : clamp((clock - TIMES.all + 0.1) / 3.2, 0, 1) * (1 - smooth((clock - TIMES.name - 3.2) / 1.6));
    flood = free && !calm ? flood + (wants - flood) * (1 - Math.exp(-dt * 1.5)) : wants;
    light.uPool.value.set(POOL * (FLOOD / POOL) ** flood, 0.55 * smooth(flood * 6) * (1 - smooth((flood - 0.6) / 0.4)), (small ? (calm ? -0.02 : -0.09) : 0) + (calm ? 0 : 0.055 * Math.sin(clock * 0.31) + 0.02 * Math.sin(clock * 0.83)));
    for (const g of [frontShadow, frontGrains]) g.uniforms.uA.value = front.places;
    backGrains.uniforms.uA.value = back.places;
    rowsNow.value = stage.rows / (2 * TAN);
    // The swell of the plate bends what it mirrors, slowed down so that we can see it
    shimmer.value = calm ? 0 : struck.on ? 0.012 : hero.loud * 0.06 * hero.wave * hero.wave * Math.sin(clock * 4);

    glass.visible = pane.seen > 0.01;
    swell.uSeen.value = smooth(pane.seen);
    const mirrorAt = STAND + (pane.diagonal ? Math.PI / 4 : Math.PI / 2);
    swell.uMirror.value.set(Math.cos(mirrorAt), Math.sin(mirrorAt), pane.mirror, 0);
    // Fine notes get lower hills, or the sheet would be all spikes
    swell.uSwell.value.y = 0.034 * (struck.on ? 1 : clamp(hero.wave / 0.17, 0.36, 1));
    swell.uBeat.value = struck.on ? 1 : 1 - 0.10 * (calm ? 0 : 0.5 - 0.5 * Math.cos(clock * 2.4));
    light.uDay.value = calm ? 1 : smooth(clock / 1.4);

    const grid = { w: Math.round(size.w * (stage.rows / size.h)), h: Math.round(stage.rows) };
    if (seen.width !== grid.w || seen.height !== grid.h) seen.setSize(grid.w, grid.h);
    lens.uGrid.value.set(grid.w, grid.h);
    renderer.setRenderTarget(seen);
    renderer.render(world, camera);
    renderer.setRenderTarget(null);

    const shown = free ? (look.all ? 1 : 0) : smooth((clock - TIMES.all - 5.2) / 1) * (1 - smooth((clock - TIMES.name - 3) / 0.7));
    groups.forEach((g, k) => {
      // Just beyond the last row, at the height of the plates
      const reach = 0.04 - g.halfDeep;
      const p = onScreen(g.x + Math.sin(g.yaw) * reach, 0, g.z + Math.cos(g.yaw) * reach);
      const far_ = free && look.view ? smooth((look.view.wide / shots.all.wide - 0.75) / 0.2) : 1;
      panel.tag(k, p.x, p.y - (small ? 35 : 46), shown * far_);
    });
    const n = notes[hero.note];
    panel.read(noteSay(hero.note, notes.length, n.kind, n.frequency / notes[0].frequency), (free && !(small && look.all)) || (!free && clock > TIMES.still + 2.6 && clock < TIMES.all - 0.6));
    if (free) panel.set({ note: hero.note, double: n.kind === 4, family: Math.round(((hero.toDial * 180) / Math.PI) % 180), all: look.all });
  });

  // ---- the visitor
  /** Where a finger touches the height of the plates */
  const under = (x: number, y: number) => {
    const ray = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position);
    if (ray.y >= 0) return null;
    return ray.multiplyScalar(-camera.position.y / ray.y).add(camera.position);
  };
  const on = (pose: THREE.Vector4, p: THREE.Vector3): [number, number] => {
    const [x, z] = [p.x - pose.x, p.z - pose.y], [c, s] = [Math.cos(pose.z), Math.sin(pose.z)];
    return [c * x - s * z, -(s * x + c * z)];
  };
  const inside = ([x, y]: [number, number]) => Math.abs(x) <= 0.5 && Math.abs(y) <= 0.5;
  let grip: 'new' | 'sand' | 'eye' = 'new';
  let last: [number, number] | null = null;
  let lift = 0, blows = 0;
  let entered = false;
  const press = () => { grip = 'new'; last = null; entered = false; };
  const release = () => { if (grip === 'sand') { clearTimeout(lift); lift = window.setTimeout(() => { sing(); if (calm) settle(front, hero.wave, 560); }, 350); } grip = 'new'; };
  const key = (e: KeyboardEvent) => { entered = e.key === 'Enter' || e.key === ' '; grip = 'eye'; };
  container.addEventListener('pointerdown', press);
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);
  container.addEventListener('keydown', key);

  return {
    drag(dx, dy, where) {
      begin();
      const p = where && grip !== 'eye' ? under(where.x, where.y) : null, q = p ? on(heroPose, p) : null;
      if (grip === 'new') grip = q && inside(q) && !look.all ? 'sand' : 'eye';
      if (grip === 'sand') {
        finishMove();
        quiet();
        if (pane.to) pane.to = 0;
        hero.toLoud = hero.loud = 0;
        hero.rest = 0;
        clearTimeout(lift);
        if (q && last) { front.sweep(...q, clamp(q[0] - last[0], -0.12, 0.12), clamp(q[1] - last[1], -0.12, 0.12)); if (calm) front.step(1 / 60, 0, 0.2, 0); }
        if (q) { if (!last) say(SWEEP_SAY); last = q; }
        return;
      }
      look.toAzim = clamp(look.toAzim - (dx / size.w) * 2.0, -0.75, 0.75);
      look.toElev = clamp(look.toElev + (dy / size.h) * 1.3, -0.26, 0.62);
    },
    tap(x, y) {
      begin();
      if (entered) {
        entered = false;
        // The keyboard strikes a new place each time
        blows++;
        blow(((blows * 0.7548777 + 0.2) % 1) * 0.9 - 0.45, ((blows * 0.5698403 + 0.35) % 1) * 0.9 - 0.45);
        return;
      }
      const p = under(x, y);
      if (!p) { say(BACK_SAY); return; }
      const q = on(heroPose, p);
      if (inside(q)) { if (look.all) toAll(false); if (Math.hypot(...q) < 0.02) q[0] = q[1] = 0; blow(...q); return; }
      // The others are only there to be touched while the light falls on them
      const i = look.all ? seatPoses.findIndex((s) => inside(on(s, p))) : -1;
      if (i < 0) { say(look.all ? ALL_SAY : BACK_SAY); return; }
      const s = seats[i], note = noteAt(i);
      choose(note, s.kind === 4 && s.rank % 2 ? Math.PI / 2 : 0);
      say(pickSay(note, s.kind));
    },
    hover(where) {
      const p = where && free ? under(where.x, where.y) : null;
      container.style.cursor = p && (look.all ? everyPose : poses).some((s) => inside(on(s, p))) ? 'pointer' : '';
    },
    dispose() {
      clearTimeout(lift);
      container.removeEventListener('pointerdown', press);
      container.removeEventListener('pointerup', release);
      container.removeEventListener('pointercancel', release);
      container.removeEventListener('keydown', key);
      container.style.cursor = '';
      world.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); });
      for (const t of [brush, hide, seen, front, back, plate, stem, bow]) t.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
}
