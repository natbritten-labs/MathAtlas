import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { GEMS, SPREAD, countCrowd, crowdShares, type Count, type DishRule } from '@/lib/social-choice/enamel';
import { gaussianOffsets, type Point } from '@/lib/social-choice/spatial';
import { createCount } from './count';
import { coil, cup, facets, rim, stone } from './gem';
import { createPanel } from './panel';
import {
  BENCH, BENCH_FRAGMENT, BENCH_VERTEX, CUP_FRAGMENT, CUP_VERTEX, DEEP, DISH_FRAGMENT, DISH_VERTEX, GEM, GEM_FRAGMENT, GEM_VERTEX,
  GRAIN_FRAGMENT, GRAIN_VERTEX, LOOSE, PARTS, RIM_FRAGMENT, RIM_VERTEX, SEAT, WIRE_FRAGMENT,
} from './shaders';
import { ABOUT, INVITE, NAMES, TIMES, tell } from './words';

/** Ruby, sapphire, emerald, topaz, amethyst: the glow of each, the light its enamel lets through, and the light its stone does */
const TINTS = [[0.95, 0.05, 0.12], [0.08, 0.26, 1.0], [0.03, 0.62, 0.30], [1.0, 0.50, 0.08], [0.52, 0.16, 0.95]];
const ENAMEL = [[0.74, 0.022, 0.050], [0.030, 0.125, 0.68], [0.018, 0.42, 0.19], [0.92, 0.42, 0.022], [0.36, 0.050, 0.60]];
const STONES = [[0.92, 0.22, 0.28], [0.30, 0.52, 0.95], [0.22, 0.85, 0.55], [0.97, 0.74, 0.30], [0.72, 0.40, 0.95]];

/** Loose stones on the bench: where, how large, and which colour. And a coil of wire: where, and its radius. */
const THINGS = [[-1.60, 0.10, 0.060, 0], [-1.49, -0.03, 0.040, 3], [-1.72, -0.10, 0.048, 1], [1.52, 0.42, 0.058, 4], [1.67, 0.30, 0.040, 2], [1.60, 0.58, 0.036, 0], [-1.42, 0.30, 0.032, 2]].slice(0, LOOSE);
const COIL = [-1.48, -0.62, 0.19];

/** Left alone for this long, the dish changes its rule by itself again, and then this often */
const PATIENCE = 40;
const TURN = 15;
const ROUND: DishRule[] = ['plurality', 'irv', 'borda', 'condorcet', 'irv'];
/** How far apart gems stay, and how far in from the edge */
const APART = 2.5 * GEM;
const IN = 1 - 1.7 * GEM;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.4, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.8 }, samples: 4, glow: 0.1,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.up.set(0, 0, 1);
  camera.near = 0.03;

  // On a phone held upright the dish is an upright oval: the same map, reaching further up and down
  const tall = container.clientHeight > container.clientWidth * 1.25;
  const shape: Point = tall ? [0.98, 1.24] : [1, 1];
  const map = createCount(renderer, small ? 640 : 1024, shape);

  // ---- things
  const vec2s = (list: readonly (readonly number[])[]) => list.map(([x, y]) => new THREE.Vector2(x, y));
  const vec3s = (list: readonly (readonly number[])[]) => list.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const gems = GEMS.map(([x, y]) => [x, y] as [number, number]);
  const ring = new THREE.Vector4(0, 0, 0.05, 0);
  const uniforms = {
    uShape: { value: new THREE.Vector2(...shape) }, uLamp: { value: 1 }, uSway: { value: 0 }, uTints: { value: vec3s(TINTS) }, uGlass: { value: vec3s(ENAMEL) },
    uMap: { value: null as THREE.Texture | null }, uStamp: { value: map.stamp }, uReach: { value: map.reach }, uTexel: { value: map.texel }, uSince: { value: 0 },
    uClock: { value: 0 }, uPour: { value: 0 }, uStir: { value: 0 }, uPass: { value: -0.5 }, uGems: { value: vec2s(gems) }, uRing: { value: ring },
  };
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own = {}, options: THREE.ShaderMaterialParameters = {}) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, ...own }, ...options }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  add(new THREE.PlaneGeometry(16, 16).translate(0, 0, BENCH), BENCH_VERTEX, BENCH_FRAGMENT, {
    uThings: { value: THINGS.map(([x, y, r, k]) => new THREE.Vector4(x, y, r, k)) }, uCoil: { value: new THREE.Vector3(...COIL) },
  });
  add(rim(shape, PARTS), RIM_VERTEX, RIM_FRAGMENT, {}, { side: THREE.DoubleSide });
  add(new THREE.RingGeometry(0, 1, 160, 24), DISH_VERTEX, DISH_FRAGMENT);
  const planes = facets();
  const f = (x: number) => x.toFixed(5);
  const cut = GEM_FRAGMENT(planes.map((p) => `vec4(${p.map(f).join()})`).join(), planes.length);
  const [gemShape, cupShape] = [stone(planes), cup()];
  const stones = gems.map((_, i) => {
    const own = {
      uAt: { value: new THREE.Vector3() }, uSize: { value: GEM }, uTurn: { value: 0.3 + i * 1.3 }, uShine: { value: 0 },
      uGlassy: { value: new THREE.Vector3(...STONES[i]) }, uOwn: { value: new THREE.Vector3(...TINTS[i]) },
    };
    add(gemShape, GEM_VERTEX, cut, own);
    add(cupShape, CUP_VERTEX, CUP_FRAGMENT, own, { side: THREE.DoubleSide });
    return own;
  });
  if (!tall) {
    THINGS.forEach(([x, y, r, k], i) => add(gemShape, GEM_VERTEX, cut, {
      uAt: { value: new THREE.Vector3(x, y, BENCH + 0.55 * r) }, uSize: { value: r }, uTurn: { value: i * 0.9 }, uShine: { value: 0 },
      uGlassy: { value: new THREE.Vector3(...STONES[k]) }, uOwn: { value: new THREE.Vector3(...TINTS[k]) },
    }));
    add(coil(), CUP_VERTEX, WIRE_FRAGMENT, { uAt: { value: new THREE.Vector3(COIL[0], COIL[1], BENCH) }, uSize: { value: COIL[2] } });
  }
  const bowl = (x: number, y: number) => -DEEP * Math.max(0, 1 - (x / shape[0]) ** 2 - (y / shape[1]) ** 2);
  const place = () => gems.forEach(([x, y], i) => {
    uniforms.uGems.value[i].set(x, y);
    stones[i].uAt.value.set(x, y, bowl(x, y) + SEAT);
  });
  place();

  // ---- a crowd
  // The count itself is exact. These grains only show how the crowd lies, so they need not be many.
  const luck = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const offsets = gaussianOffsets(small ? 600 : 1100).map(([x, y], i) => [x + 0.16 * (luck(i + 31.7) - 0.5), y + 0.16 * (luck(i + 77.1) - 0.5)]);
  const grainShape = new THREE.BufferGeometry();
  grainShape.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(offsets.length * 3), 3));
  grainShape.setAttribute('aOff', new THREE.Float32BufferAttribute(offsets.flat(), 2));
  grainShape.setAttribute('aLuck', new THREE.Float32BufferAttribute(offsets.flatMap((_, i) => [luck(i + 1), luck(i + 501.3), luck(i + 977.7)]), 3));
  const crowdUniforms = {
    uCrowd: { value: new THREE.Vector2(0.45, -0.42) }, uIn: { value: [1, 1, 1, 1, 1] }, uSpread: { value: SPREAD }, uGather: { value: 0 }, uVote: { value: 0 },
    uHop: { value: 0 }, uPixels: { value: 1 }, uLeast: { value: 1 }, uThere: { value: 0 }, uLag: { value: new THREE.Vector2() },
  };
  const grains = new THREE.Points(grainShape, new THREE.ShaderMaterial({
    vertexShader: GRAIN_VERTEX, fragmentShader: GRAIN_FRAGMENT, uniforms: { ...uniforms, ...crowdUniforms }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  grains.frustumCulled = false;
  scene.add(grains);

  // ---- the present picture
  let rule: DishRule = calm ? 'irv' : 'plurality';
  let changed = 0;          // when it last changed
  let settled = false;      // nothing left to redraw
  let clock = calm ? 1e3 : 0;
  const still = () => { map.front(() => -9); changed = clock; settled = false; };
  const recount = (fresh: boolean) => { map.count(rule, gems, SPREAD, fresh); settled = false; };
  /** Change the rule. The enamel melts from `from` outwards. */
  const change = (next: DishRule, from: Point = [-0.75 * shape[0], 0.5 * shape[1]]) => {
    if (next === rule && !uniforms.uPour.value) return;
    rule = next;
    panel.mark(rule);
    recount(true);
    uniforms.uPour.value = 0;
    if (calm) still();
    else {
      changed = clock;
      map.front((x, y) => 0.55 + 1.25 * Math.hypot(x - from[0], y - from[1]) + 0.22 * Math.sin(5 * x + 3 * y) * Math.cos(4 * y - 2 * x));
    }
    if (crowd) hold(crowd.at, crowd.home, false);
  };

  // ---- a crowd the visitor asked for
  let crowd: { at: Point; home: number; count: Count; since: number; turn: number } | null = null;
  const hold = (at: Point, home: number, speak: boolean) => {
    const count = countCrowd(rule, crowdShares(gems, at));
    crowd = { at, home, count, since: clock, turn: -1 };
    if (speak) say(tell(rule, count, home));
    if (calm) { crowdUniforms.uCrowd.value.set(...at); show(count.rows.length - 1); }
  };
  const show = (turn: number) => {
    if (!crowd || crowd.turn === turn) return;
    crowd.turn = turn;
    const { rows, winner } = crowd.count;
    crowdUniforms.uIn.value = rows[turn].map((v) => (v < 0 ? 0 : 1));
    panel.board(rule, crowd.count, turn);
    stones.forEach((s, i) => { s.uShine.value = turn === rows.length - 1 && i === winner ? 1 : 0; });
  };
  const leave = () => {
    crowd = null;
    panel.board(rule, null, 0);
    stones.forEach((s) => { s.uShine.value = 0; });
    crowdUniforms.uIn.value = [1, 1, 1, 1, 1];
  };

  let free = calm;          // the opening is over, or the visitor has begun
  let touched = -1e3;
  let played = 0;
  let turn = 1;
  const takeOver = () => {
    touched = clock;
    if (free) return;
    free = true;
    panel.show();
    if (uniforms.uPour.value) { uniforms.uPour.value = 0; still(); }
  };
  const panel = createPanel(container, small, (next) => {
    takeOver();
    change(next, crowd?.at);
    say(crowd ? tell(rule, crowd.count, crowd.home) : ABOUT[next]);
  });
  panel.mark(rule);

  // ---- the opening: the crowd wanders, and enamel is poured wherever it has voted
  const walk = new THREE.CatmullRomCurve3([...(tall ? [[0.22, -0.40], [0.22, -0.40]] : [[0.42, -0.42], [0.42, -0.42]]), [0.62, 0.05], [0.30, 0.42], [-0.12, 0.50], [-0.48, 0.18], [-0.42, -0.30], [0.02, -0.36]]
    .map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const START = 0.13;
  /** How far along the walk the crowd is at a time */
  const gone = (t: number) => START + (1 - START) * smooth((t - TIMES.vote - 2.2) / (TIMES.every - TIMES.vote - 1.4));
  // Counted twice, so that the picture before is this one too, and nothing false shows while it is poured
  recount(true);
  recount(true);
  if (calm) { still(); panel.show(); }
  else {
    uniforms.uPour.value = 1;
    const steps = Array.from({ length: 70 }, (_, i) => {
      const t = i ? TIMES.vote + 2.2 + ((i - 1) / 68) * (TIMES.every - TIMES.vote - 1.4) : TIMES.vote + 0.7;
      const p = walk.getPointAt(gone(t));
      return { t, x: p.x, y: p.y };
    });
    const wide = 0.12;
    map.front((x, y) => {
      let [first, near] = [1e9, 1e9];
      for (const s of steps) {
        const d = Math.hypot(x - s.x, y - s.y);
        near = Math.min(near, d);
        first = Math.min(first, s.t + 1.1 * (d / wide) ** 2 + 40 * Math.max(0, d / wide - 1));
      }
      return Math.min(first, TIMES.every + 1.4 + 2.6 * Math.max(0, near - wide));
    });
    changed = 0;
  }
  const opening: { at: number; act: () => void }[] = [
    { at: TIMES.irv + 1.2, act: () => change('irv') },
    { at: TIMES.home, act: () => { stones[0].uShine.value = 1; } },
    { at: TIMES.pairs + 0.6, act: () => { stones[0].uShine.value = 0; change('condorcet', [0.8 * shape[0], 0.2]); } },
    { at: TIMES.arrow + 1.5, act: () => change('borda', [0, -0.9 * shape[1]]) },
    { at: TIMES.over - 2.5, act: () => { change('irv', [0.1, 0.2]); free = true; played = clock; panel.show(); } },
  ];

  // ---- where the eye is
  const aim = new THREE.Vector3();
  const high = tall ? 1.16 : 0.82;
  const fits = { far: 3, shift: 0 };
  let turned = 0;           // how far the visitor has walked round it
  const seat = (round: number, lift: number, far: number) => {
    camera.position.set(aim.x + Math.sin(round) * Math.cos(lift) * far, aim.y - Math.cos(round) * Math.cos(lift) * far, aim.z + Math.sin(lift) * far);
    camera.lookAt(aim);
  };
  const fit = () => {
    // Between the words above, two lines of them, and the button below
    const box = tall ? { top: 0.225, bottom: 0.785, wide: 0.965 }
      : { top: (Math.max(68, 0.075 * size.h) + 134) / size.h, bottom: 1 - 84 / size.h, wide: 0.9 };
    const spot = new THREE.Vector3();
    camera.clearViewOffset();
    let [low, top] = [0, 0];
    for (let k = 0; k < 8; k++) {
      aim.set(0, 0, -0.04);
      seat(0, high, fits.far);
      camera.updateMatrixWorld();
      let across = 0;
      [low, top] = [1e9, -1e9];
      for (let i = 0; i < 64; i++) {
        const t = (i / 64) * 2 * Math.PI;
        for (const [wide, up] of [[0.16, 0.01], [0.11, -0.1], [0.01, BENCH]]) {
          spot.set((shape[0] + wide) * Math.cos(t), (shape[1] + wide) * Math.sin(t), up).project(camera);
          across = Math.max(across, Math.abs(spot.x));
          low = Math.min(low, spot.y);
          top = Math.max(top, spot.y);
        }
      }
      fits.far *= Math.max(across / box.wide, (top - low) / (2 * (box.bottom - box.top)));
    }
    fits.shift = ((low + top) / 2 - (1 - (box.top + box.bottom))) / 2;
  };
  const pose = (out: number) => {
    const e = smooth(out);
    const near = tall ? 2.75 : 1.36;
    aim.set((1 - e) * (tall ? 0.19 : 0.32), (1 - e) * (tall ? -0.12 : -0.18), -0.04 - 0.06 * (1 - e));
    const sway = calm ? 0 : Math.sin(clock * 0.21);
    seat(turned + 0.05 * sway + (1 - e) * (0.34 - 0.02 * clock), 0.62 + (high - 0.62) * e + (calm ? 0 : 0.018 * Math.cos(clock * 0.17)), near * (fits.far / near) ** e);
    const shift = fits.shift * e + (1 - e) * 0.10;
    camera.setViewOffset(size.w, size.h, 0, -shift * size.h, size.w, size.h);
    camera.updateMatrixWorld();
  };

  let out = calm ? 1 : 0;
  let stir = 0;
  const [spot, was] = [new THREE.Vector3(), new THREE.Vector2()];
  stage.run((dt, time) => {
    clock = time;
    uniforms.uClock.value = clock;
    if (!free) {
      while (opening.length && clock > opening[0].at) opening.shift()!.act();
    } else if (!calm && clock - touched > PATIENCE && clock - played > TURN) {
      played = clock;
      if (crowd) { leave(); say(INVITE); }
      const next = ROUND[turn++ % ROUND.length];
      change(next, [Math.cos(turn * 2.4) * 0.8 * shape[0], Math.sin(turn * 2.4) * 0.8 * shape[1]]);
    }

    const since = clock - changed;
    uniforms.uSince.value = since;
    if (!settled) {
      map.draw(since);
      uniforms.uMap.value = map.map;
      if (since > map.last) { settled = true; uniforms.uPour.value = 0; }
    }
    stir *= Math.exp(-dt * 1.6);
    uniforms.uStir.value = calm ? 0 : stir;
    uniforms.uLamp.value = calm ? 1 : smooth(clock / 2.5);
    uniforms.uPass.value = calm ? -0.5 : 1.35 * Math.sin(clock * 0.42 - 1.2);
    uniforms.uSway.value = calm ? 0 : 0.17 * Math.sin(clock * 0.33);

    // The crowd
    const u = crowdUniforms;
    const ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    was.copy(u.uCrowd.value);
    const inOpening = !free && clock < TIMES.irv;
    if (crowd) {
      u.uCrowd.value.lerp(spot.set(crowd.at[0], crowd.at[1], 0) as unknown as THREE.Vector2, ease(4.5));
      u.uGather.value = Math.min(1, u.uGather.value + (calm ? 1 : dt / 1.1));
      u.uVote.value += (1 - u.uVote.value) * ease(5);
      if (!calm) show(Math.min(crowd.count.rows.length - 1, Math.max(0, Math.floor((clock - crowd.since - 0.7) / 1.15))));
    } else if (inOpening) {
      walk.getPointAt(gone(clock), spot);
      u.uCrowd.value.set(spot.x, spot.y);
      u.uGather.value = smooth((clock - TIMES.gather + 0.6) / 3.2);
      u.uVote.value = smooth((clock - TIMES.vote) / 1.2);
    }
    const shown = crowd ? 1 : inOpening ? 1 - smooth((clock - TIMES.every - 1.4) / 2) : 0;
    u.uThere.value += (shown - u.uThere.value) * ease(4);
    if (!crowd && !inOpening && u.uThere.value < 0.02) u.uGather.value = u.uVote.value = 0;
    grains.visible = u.uThere.value > 0.01;
    if (dt > 0) u.uLag.value.lerp(was.sub(u.uCrowd.value).multiplyScalar(-0.16 / Math.max(dt, 1e-3)), ease(6));
    u.uHop.value = calm ? 0 : Math.min(1, u.uLag.value.length() * 9);
    ring.set(u.uCrowd.value.x, u.uCrowd.value.y, 0.05, u.uThere.value * smooth((u.uGather.value - 0.7) / 0.3));

    const target = calm || free || clock > TIMES.vote + 1.5;
    if (!calm && target) out = Math.min(1, out + dt / (touched > 0 ? 2.4 : 6));
    pose(out);
    u.uLeast.value = (3.6 * stage.rows) / size.h;
    u.uPixels.value = stage.rows / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }, () => {
    camera.fov = tall ? 34 : 30;
    camera.updateProjectionMatrix();
    fit();
  });

  // ---- fingers and keys
  const ray = new THREE.Raycaster();
  /** The place on the dish under a point of the screen */
  const onDish = (x: number, y: number): [number, number] => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    const { origin: o, direction: d } = ray.ray;
    let z = 0;
    for (let k = 0; k < 6; k++) z = bowl(o.x + ((z - o.z) / d.z) * d.x, o.y + ((z - o.z) / d.z) * d.y);
    const t = (z - o.z) / d.z;
    return [o.x + t * d.x, o.y + t * d.y];
  };
  const gemAt = (x: number, y: number, reach: number) => {
    let best = -1;
    stones.forEach((s, i) => {
      spot.copy(s.uAt.value).project(camera);
      const d = Math.hypot(((spot.x + 1) / 2) * size.w - x, ((1 - spot.y) / 2) * size.h - y);
      if (d < reach) { reach = d; best = i; }
    });
    return best;
  };
  const move = (i: number, x: number, y: number) => {
    const far = Math.hypot(x / shape[0], y / shape[1]) / IN;
    if (far > 1) { x /= far; y /= far; }
    // Two gems cannot sit in one place: slide round
    for (let k = 0; k < 4; k++) gems.forEach(([a, b], j) => {
      const d = Math.hypot(x - a, y - b);
      if (j !== i && d < APART) { const [ex, ey] = d > 1e-6 ? [(x - a) / d, (y - b) / d] : [1, 0]; x = a + ex * APART; y = b + ey * APART; }
    });
    gems[i] = [x, y];
    place();
    recount(false);
    // An unfinished change of rule is over at once
    if (clock - changed < map.last) still();
    stir = Math.min(1, stir + 0.12);
    if (crowd) hold(crowd.home === i ? [x, y] : crowd.at, crowd.home, false);
    if (crowd && !calm) { crowd.since = -1e3; }
  };

  let held = -1;            // the gem in hand
  let grip: [number, number] = [0, 0];
  let chosen = -1;          // the gem the keys move
  let keys = false;
  let begun = false;
  const reach = small ? 34 : 30;
  const down = (e: PointerEvent) => {
    keys = false;
    const box = container.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    held = gemAt(x, y, reach);
    begun = false;
    if (held >= 0) { const p = onDish(x, y); grip = [gems[held][0] - p[0], gems[held][1] - p[1]]; }
  };
  const drop = () => { held = -1; };
  // A finger on a gem moves the gem, and does not scroll the page
  const hush = (e: TouchEvent) => {
    const box = container.getBoundingClientRect();
    if (e.touches.length === 1 && gemAt(e.touches[0].clientX - box.left, e.touches[0].clientY - box.top, reach) >= 0) e.preventDefault();
  };
  const key = () => { keys = true; };
  container.addEventListener('pointerdown', down);
  container.addEventListener('pointerup', drop);
  container.addEventListener('pointercancel', drop);
  container.addEventListener('touchstart', hush, { passive: false });
  container.addEventListener('keydown', key, true);

  return {
    drag(dx, dy, at) {
      if (at && held < 0) { turned = Math.max(-0.6, Math.min(0.6, turned - dx * 0.003)); touched = Math.max(touched, clock - PATIENCE / 2); return; }
      takeOver();
      if (at) {
        const p = onDish(at.x, at.y);
        if (!begun) { begun = true; say(`The ${NAMES[held]} changes its opinions. Every crowd votes again as it moves.`); }
        move(held, p[0] + grip[0], p[1] + grip[1]);
      } else {
        chosen = Math.max(0, chosen);
        move(chosen, gems[chosen][0] - dx * 0.0008, gems[chosen][1] + dy * 0.0012);
      }
    },
    tap(x, y) {
      takeOver();
      if (keys) {
        chosen = (chosen + 1) % gems.length;
        hold(gems[chosen], chosen, true);
        return;
      }
      const home = gemAt(x, y, reach * 0.75);
      const p = home >= 0 ? gems[home] : onDish(x, y);
      if (Math.hypot(p[0] / shape[0], p[1] / shape[1]) > 0.99) {
        leave();
        say(INVITE);
        return;
      }
      hold([p[0], p[1]], home, true);
    },
    dispose() {
      container.removeEventListener('pointerdown', down);
      container.removeEventListener('pointerup', drop);
      container.removeEventListener('pointercancel', drop);
      container.removeEventListener('touchstart', hush);
      container.removeEventListener('keydown', key, true);
      panel.dispose();
      map.dispose();
      stage.dispose();
    },
  };
}
