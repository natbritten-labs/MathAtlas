import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { ribbonPoint, SHELLS, shellTurn, TIE, type Motion, type Vec3 } from '@/lib/lie-groups/ribbons';
import { mulberry32 } from '@/lib/statistics/random';
import { createPanel } from './panel';
import { PLACE, SHADERS, SUN } from './shaders';
import { aboutGlobe, aboutRibbon, FREED, INVITE, tally, TIMES, WOUND } from './words';

const TURN = 2 * Math.PI;
const POSTS = 12;
const COUNTS = [3, 6, 12] as const;
const UP: Vec3 = [0, 1, 0];
/** The first ribbon runs from the globe to the right, and a little away */
const FIRST = 0;
const bearingOf = (i: number) => FIRST + (i * TURN) / POSTS;
/** Which ribbons are there, when there are `count` of them: spaced evenly, and always with the first */
const shown = (i: number, count: number) => i % (POSTS / count) === 0;
/** In the opening the globe turns about the line of the first ribbon, which climbs a little */
const TILT = 0.12;
const LINE: Vec3 = [Math.cos(TILT), Math.sin(TILT), 0];
const BESIDE: Vec3 = [0, 0, 1];
const WIDTH = 0.38;
const LEAN: Vec3 = [1, 0, 0];
const MOST = 5; // the most turns shown without the trick

interface View { bearing: number; height: number; far: number; at: Vec3 }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientWidth < container.clientHeight * 0.8;
  const stage = createStage(container, {
    calm,
    bloom: { strength: 0.16, radius: 0.5, threshold: 0.86 },
    sharpness: { max: tall ? 2 : 1.75, min: 0.8 },
    samples: 4,
    glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = 40;
  camera.near = 0.3;
  camera.far = 60;
  renderer.setClearColor(0x04090b);

  // --- What everything shares
  const shade = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const sun = new THREE.OrthographicCamera(-4.9, 4.9, 4.9, -4.9, 1, 17);
  sun.position.set(...SUN).normalize().multiplyScalar(9);
  sun.lookAt(0, 0, 0);
  sun.updateMatrixWorld();
  const shadeView = new THREE.Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  const shared = {
    uShade: { value: shade.texture },
    uShadeView: { value: shadeView },
    uTime: { value: 0 },
    uAngle: { value: 0 },
    uAxis: { value: new THREE.Vector3() },
    uAside: { value: new THREE.Vector3() },
    uFree: { value: 1 },
    uPass: { value: 0 },
    uWidth: { value: WIDTH },
    uEdge: { value: 0 },
    uFlutter: { value: calm ? 0 : 1 },
    uPicked: { value: 0 },
    uScale: { value: 1 },
  };
  const material = (shader: { vertexShader: string; fragmentShader: string }, mirror = false, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({
    ...shader,
    ...more,
    uniforms: { ...shared, uMirror: { value: mirror ? 1 : 0 } },
  });
  const casters = new THREE.Scene();

  // --- The ribbons
  const [LONG, ACROSS] = [300, 8];
  const silk = new THREE.InstancedBufferGeometry();
  {
    const place = new Float32Array((LONG + 1) * (ACROSS + 1) * 2);
    const index: number[] = [];
    for (let i = 0, n = 0; i <= LONG; i++) for (let j = 0; j <= ACROSS; j++) {
      place[n++] = i / LONG;
      place[n++] = (2 * j) / ACROSS - 1;
      if (i < LONG && j < ACROSS) {
        const a = i * (ACROSS + 1) + j;
        index.push(a, a + 1, a + ACROSS + 1, a + 1, a + ACROSS + 2, a + ACROSS + 1);
      }
    }
    silk.setAttribute('aPlace', new THREE.BufferAttribute(place, 2));
    silk.setAttribute('position', new THREE.BufferAttribute(new Float32Array((LONG + 1) * (ACROSS + 1) * 3), 3));
    silk.setIndex(index);
  }
  const marks = new THREE.InstancedBufferAttribute(new Float32Array(POSTS * 4), 4);
  marks.setUsage(THREE.DynamicDrawUsage);
  silk.setAttribute('aRibbon', marks);
  silk.instanceCount = POSTS;
  const both = { side: THREE.DoubleSide };
  const add = (to: THREE.Scene, geometry: THREE.BufferGeometry, m: THREE.Material, order = 0) => {
    const mesh = new THREE.Mesh(geometry, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    to.add(mesh);
    return mesh;
  };
  add(scene, silk, material(SHADERS.ribbon, false, both), 3);
  add(scene, silk, material(SHADERS.ribbon, true, both), 0);
  add(casters, silk, material(SHADERS.ribbonShade, false, both));

  // --- The globe, with a small finial at each pole
  const lathe = (points: [number, number][], round: number) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), round);
  const ball = new THREE.SphereGeometry(SHELLS.globe, 96, 64);
  const knob = lathe([[0.001, 0.80], [0.012, 0.785], [0.014, 0.755], [0.034, 0.735], [0.046, 0.705], [0.034, 0.672], [0.02, 0.66], [0.075, 0.64], [0.11, 0.622], [0.135, 0.596]].reverse() as [number, number][], 32);
  const foot = knob.clone().rotateX(Math.PI);
  const loops = mergeGeometries(Array.from({ length: POSTS }, (_, i) => new THREE.TorusGeometry(0.03, 0.009, 8, 20).rotateY(-bearingOf(i)).translate((SHELLS.globe + 0.012) * Math.cos(bearingOf(i)), 0, (SHELLS.globe + 0.012) * Math.sin(bearingOf(i)))));
  const finials = mergeGeometries([knob, foot, loops])!;
  for (const g of [knob, foot, loops]) g.dispose();
  const globes = [false, true].map((mirror) => {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(ball, material(SHADERS.globe, mirror, both)), new THREE.Mesh(finials, material(SHADERS.post, mirror, both)));
    group.traverse((o) => { o.frustumCulled = false; o.renderOrder = mirror ? 0 : 3; });
    scene.add(group);
    return group;
  });
  const cast = new THREE.Group();
  cast.add(new THREE.Mesh(ball, material(SHADERS.solidShade)), new THREE.Mesh(finials, material(SHADERS.solidShade)));
  casters.add(cast);
  globes.push(cast);

  // --- The posts
  const top = TIE - PLACE.floor;
  const post = lathe(([
    [0.001, 0], [0.24, 0], [0.24, 0.07], [0.20, 0.10], [0.21, 0.16], [0.12, 0.24], [0.075, 0.40], [0.062, 0.60], [0.085, 0.68], [0.085, 0.72], [0.055, 0.80],
    [0.048, 1.8], [0.042, top - 0.62], [0.07, top - 0.56], [0.07, top - 0.52], [0.04, top - 0.46], [0.036, top - 0.10], [0.06, top - 0.07], [0.06, top + 0.07], [0.034, top + 0.11],
    [0.05, top + 0.16], [0.105, top + 0.24], [0.112, top + 0.31], [0.075, top + 0.40], [0.026, top + 0.48], [0.012, top + 0.58], [0.001, top + 0.62],
  ] as [number, number][]).map(([x, y]) => [x * 0.78, y]), 40);
  const stand = new THREE.Matrix4();
  const stands: THREE.InstancedMesh[] = [];
  for (const [to, m, order] of [[scene, material(SHADERS.post, false, both), 3], [scene, material(SHADERS.post, true, both), 0], [casters, material(SHADERS.solidShade), 0]] as const) {
    const posts = new THREE.InstancedMesh(post, m, POSTS);
    stands.push(posts);
    posts.frustumCulled = false;
    posts.renderOrder = order;
    to.add(posts);
  }

  // --- The courtyard
  {
    const [place, wall, normal]: [number[], number[], number[]] = [[], [], []];
    const half = PLACE.wall * Math.tan(Math.PI / PLACE.sides);
    for (let i = 0; i < PLACE.sides; i++) {
      const a = ((i + 0.5) * TURN) / PLACE.sides;
      const at = (u: number, v: number) => {
        place.push(PLACE.wall * Math.cos(a) - u * Math.sin(a), PLACE.floor + v, PLACE.wall * Math.sin(a) + u * Math.cos(a));
        wall.push(u, v);
        normal.push(-Math.cos(a), 0, -Math.sin(a));
      };
      for (const [u, v] of [[-half, 0], [half, 0], [half, PLACE.height], [-half, 0], [half, PLACE.height], [-half, PLACE.height]]) at(u, v);
    }
    const walls = new THREE.BufferGeometry();
    walls.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
    walls.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    walls.setAttribute('aWall', new THREE.Float32BufferAttribute(wall, 2));
    add(scene, walls, material(SHADERS.wall, false, both), 1);
    add(scene, new THREE.CircleGeometry(PLACE.wall * 2, 72).rotateX(-Math.PI / 2).translate(0, PLACE.floor, 0), material(SHADERS.floor, false, { transparent: true, depthWrite: true }), 2);
  }
  // A row of slender columns before the walls
  {
    const h = PLACE.height;
    const column = lathe([[0.34, 0], [0.34, 0.16], [0.27, 0.22], [0.29, 0.34], [0.20, 0.44], [0.17, 0.6], [0.155, h * 0.62], [0.20, h * 0.63], [0.17, h * 0.65], [0.30, h * 0.72], [0.34, h * 0.735], [0.34, h]], 24);
    const columns = new THREE.InstancedMesh(column, material(SHADERS.column), PLACE.sides);
    const out = (PLACE.wall / Math.cos(Math.PI / PLACE.sides)) - 0.35;
    for (let i = 0; i < PLACE.sides; i++) columns.setMatrixAt(i, stand.makeTranslation(out * Math.cos((i * TURN) / PLACE.sides), PLACE.floor, out * Math.sin((i * TURN) / PLACE.sides)));
    columns.frustumCulled = false;
    columns.renderOrder = 1;
    scene.add(columns);
  }

  // --- Dust in the sun
  {
    const count = tall ? 160 : 340;
    const rng = mulberry32(720);
    const [at, mote] = [new Float32Array(count * 3), new Float32Array(count * 4)];
    for (let i = 0; i < count; i++) {
      at.set([(rng() - 0.5) * 11, PLACE.floor + 0.3 + rng() * 5.6, (rng() - 0.5) * 11], i * 3);
      mote.set([0.5 + rng(), 0.4 + rng(), 0.5 + rng(), rng() * 7], i * 4);
    }
    const dust = new THREE.BufferGeometry();
    dust.setAttribute('position', new THREE.BufferAttribute(at, 3));
    dust.setAttribute('aMote', new THREE.BufferAttribute(mote, 4));
    const points = new THREE.Points(dust, material(SHADERS.dust, false, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    points.frustumCulled = false;
    points.renderOrder = 4;
    scene.add(points);
  }

  // --- What happens
  let story = calm ? 1e3 : 0;       // seconds into the opening
  let hurry = false;                // the visitor has not waited for it to end
  let turns = calm ? 0.72 : 0;      // the globe's turns, with the trick or without
  let way: 'free' | 'wound' = 'free';
  let wanted: 'free' | 'wound' = 'free';
  let edge = 0;
  let speed = 0;
  let hold = 0;                     // seconds before the globe goes on by itself
  let resting = 0;
  let unwinding = false;
  let count: number = POSTS;
  let picked = -1;
  let keyed = false;
  let above = 0;                    // 0 from the side, 1 from straight above
  let raised = 0;                   // the visitor's own change of the camera's height
  let [ribbonTaps, globeTaps] = [0, 0];
  const there = new Float32Array(POSTS);
  const chosen = new Float32Array(POSTS);
  const over = () => story >= TIMES.over;
  const live = () => story >= TIMES.turn;

  const motion = (): Motion => {
    if (!live()) {
      const [a, b] = [smooth((story - TIMES.first - 0.5) / 3), smooth((story - TIMES.second - 0.3) / 3)];
      const pass = smooth((story - TIMES.pass - 0.4) / (TIMES.passed - TIMES.pass - 0.4));
      return { angle: (a + b) * TURN, axis: LINE, aside: BESIDE, way: pass };
    }
    return { angle: turns * TURN, axis: UP, aside: LEAN, way: way === 'free' ? 'free' : 0 };
  };

  const panel = createPanel(container, tall, COUNTS, {
    count(n) { begin(); count = n; if (picked >= 0 && !shown(picked, n)) picked = -1; },
    wound(on) {
      begin();
      wanted = on ? 'wound' : 'free';
      say(on ? WOUND : FREED);
      if (calm) { way = wanted; edge = on ? 1 : 0; turns = on ? 2 : 0.72; }
    },
    above(on) { begin(); target.above = on ? 1 : 0; raised = 0; },
  });
  panel.choose(count);
  const target = { above: 0 };
  /** Touching anything ends the opening */
  function begin() {
    if (over() || hurry) return;
    hurry = true;
    say(INVITE);
  }

  // --- Where to look from
  const mix = (a: View, b: View, t: number): View => ({
    bearing: a.bearing + (b.bearing - a.bearing) * t,
    height: a.height + (b.height - a.height) * t,
    far: a.far + (b.far - a.far) * t,
    at: a.at.map((x, i) => x + (b.at[i] - x) * t) as unknown as Vec3,
  });
  const look = (): View => {
    const all: View = tall
      ? { bearing: 1.83, height: 0.40, far: 16.2, at: [0, 0.15, 0] }
      : { bearing: 1.83, height: 0.36, far: 9.9, at: [0, 0.42, 0] };
    const close: View = tall
      ? { bearing: 2.35, height: 0.42, far: 12, at: [1.85, 0.3, -0.3] }
      : { bearing: 1.72, height: 0.27, far: 5.7, at: [1.8, 0.72, 0] };
    const passing: View = tall ? { ...close, far: 15, at: [1.05, 0.1, -0.2] } : { bearing: 1.74, height: 0.34, far: 9.2, at: [0.9, 0.35, 0] };
    const high: View = tall ? { bearing: 1.83, height: 1.42, far: 17.5, at: [0, 0, -0.2] } : { bearing: 1.83, height: 1.42, far: 13.6, at: [0, 0, -0.55] };
    let now = mix(close, passing, smooth((story - TIMES.second - 1) / 6));
    now = mix(now, all, smooth((story - TIMES.passed - 0.6) / 4.6));
    now = mix(now, high, smooth(above));
    if (!calm) now.bearing += 0.05 * Math.sin(story * 0.11) * (1 - above);
    now.height = Math.min(1.45, Math.max(0.12, now.height + raised));
    return now;
  };
  const eye = new THREE.Vector3();
  const aim = () => {
    const view = look();
    eye.set(Math.cos(view.bearing) * Math.cos(view.height), Math.sin(view.height), Math.sin(view.bearing) * Math.cos(view.height)).multiplyScalar(view.far);
    camera.position.set(eye.x + view.at[0], eye.y + view.at[1], eye.z + view.at[2]);
    camera.lookAt(...view.at);
    camera.updateMatrixWorld();
  };

  // --- Finding what was tapped
  const spot = new THREE.Vector3();
  const seen = (p: Vec3) => {
    spot.set(...p).project(camera);
    return { x: (spot.x * 0.5 + 0.5) * size.w, y: (0.5 - spot.y * 0.5) * size.h, depth: spot.z };
  };
  const find = (x: number, y: number) => {
    const m = motion();
    const middle = seen([0, 0, 0]);
    const side = camera.position.length();
    const round = ((SHELLS.globe / Math.sqrt(side * side - SHELLS.globe ** 2)) / Math.tan((camera.fov * Math.PI) / 360)) * size.h * 0.5;
    const onGlobe = Math.hypot(x - middle.x, y - middle.y) < round;
    let best = { i: -1, off: tall ? 30 : 24, depth: 2 };
    for (let i = 0; i < POSTS; i++) {
      if (there[i] < 0.5) continue;
      for (let k = 0; k <= 150; k++) {
        const r = SHELLS.rim * (SHELLS.post / SHELLS.rim) ** (k / 150);
        const [a, b] = [-0.8, 0.8].map((v) => seen(ribbonPoint(bearingOf(i), r, v, shared.uWidth.value, m)));
        const t = Math.min(1, Math.max(0, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / Math.max(1, (b.x - a.x) ** 2 + (b.y - a.y) ** 2)));
        const off = Math.max(0, Math.hypot(x - a.x - t * (b.x - a.x), y - a.y - t * (b.y - a.y)) - 3);
        const depth = a.depth + t * (b.depth - a.depth);
        // What lies under the finger wins, and of those the nearest to the eye
        if (off < best.off - 0.5 || (off === best.off && depth < best.depth)) best = { i, off, depth };
      }
    }
    return { ribbon: best.i, direct: best.off === 0 && best.depth < middle.depth, globe: onGlobe };
  };
  const pick = (i: number) => {
    picked = i;
    if (i >= 0) say(aboutRibbon(ribbonTaps++));
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') keyed = true;
    if (e.key === 'Escape') { picked = -1; say(INVITE); }
  };
  container.addEventListener('keydown', keys, true);

  const step = (dt: number, clock: number) => {
    if (!calm && !over()) story += hurry ? dt * (live() ? 40 : 9) : dt;
    else if (!calm) story += dt;
    shared.uTime.value = calm ? 0 : clock;

    if (live() && !calm) {
      hold = Math.max(0, hold - dt);
      if (hold === 0) {
        let rate = 1 / 3.5;
        if (way !== wanted || unwinding) {
          // Go to where the ribbons are at rest before changing how they are wound
          const rest = way === 'free' ? 2 * Math.round(turns / 2 + (speed > 0 ? 0.35 : 0)) : 0;
          const gap = rest - turns;
          if (Math.abs(gap) < 0.004) {
            turns = rest;
            speed = 0;
            unwinding = false;
            if (way !== wanted) {
              const to = wanted === 'wound' ? 1 : 0;
              edge += Math.sign(to - edge) * Math.min(Math.abs(to - edge), dt * 1.4);
              if (edge === to) { way = wanted; turns = 0; resting = 0; }
            }
          } else {
            const by = Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.min(1.5, 0.12 + Math.abs(gap) * 2.4));
            turns += by;
            speed = 0;
          }
        } else {
          if (way === 'free') {
            // Linger a little where the ribbons are at rest
            const from = Math.abs(turns / 2 - Math.round(turns / 2)) * 2;
            rate *= 0.38 + 0.62 * smooth(from / 0.3);
          } else if (turns >= MOST) {
            rate = 0;
            resting += dt;
            if (resting > 3.5) { unwinding = true; resting = 0; }
          }
          speed += (rate - speed) * Math.min(1, dt * 1.6);
          if (way === 'wound' && turns >= MOST) speed = 0;
          turns += speed * dt;
          if (way === 'wound') turns = Math.min(MOST, turns);
        }
      } else speed = 0;
    }

    const m = motion();
    shared.uAngle.value = m.angle;
    shared.uAxis.value.set(...m.axis);
    shared.uAside.value.set(...m.aside);
    shared.uFree.value = m.way === 'free' ? 1 : 0;
    shared.uPass.value = m.way === 'free' ? 0 : m.way;
    shared.uEdge.value = smooth(edge);
    // Alone, the first ribbon is wide enough to show its twists
    shared.uWidth.value = WIDTH + 0.24 * (1 - smooth((story - TIMES.many) / 1.6));

    const near = calm ? 1 : Math.min(1, dt * 7);
    for (let i = 0; i < POSTS; i++) {
      const at = i === 0 ? smooth((story + 1.6) / 2.4) : smooth((story - TIMES.many - 0.5 - Math.min(i, POSTS - i) * 0.22) / 2);
      const want = shown(i, count) ? at : 0;
      there[i] = !over() && count === POSTS ? at : there[i] + Math.sign(want - there[i]) * Math.min(Math.abs(want - there[i]), calm ? 1 : dt * 1.3);
      chosen[i] += ((i === picked ? 1 : 0) - chosen[i]) * near;
      marks.setXYZW(i, bearingOf(i), i, smooth(there[i] * 1.8 - 0.8), chosen[i]);
    }
    marks.needsUpdate = true;
    // A post grows up from the floor before its ribbon unrolls
    for (const posts of stands) {
      for (let i = 0; i < POSTS; i++) {
        const up = smooth(there[i] * 2.2);
        stand.makeTranslation((SHELLS.post + 0.04) * Math.cos(bearingOf(i)), PLACE.floor, (SHELLS.post + 0.04) * Math.sin(bearingOf(i)));
        stand.scale(spot.set(up && 1, up, up && 1));
        posts.setMatrixAt(i, stand);
      }
      posts.instanceMatrix.needsUpdate = true;
    }
    shared.uPicked.value += ((picked >= 0 ? 1 : 0) - shared.uPicked.value) * near;
    above += (target.above - above) * (calm ? 1 : Math.min(1, dt * 2.2));

    // The globe turns with the innermost shell
    const q = shellTurn(SHELLS.inner, m);
    for (const g of globes) g.quaternion.set(q[1], q[2], q[3], q[0]);
    aim();
    shared.uScale.value = stage.rows / (2 * Math.tan((camera.fov * Math.PI) / 360));

    if (live() || calm) { panel.showFigures(); panel.read(tally(turns, way === 'wound')); }
    if (over() || calm) panel.showControls();

    renderer.setRenderTarget(shade);
    renderer.setClearColor(0xffffff, 1);
    renderer.clear();
    renderer.render(casters, sun);
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x04090b, 1);
  };
  stage.run(step);

  return {
    drag(dx, dy, at) {
      if (!over()) { begin(); return; }
      const by = dx / (at ? Math.min(size.w, 900) : 900);
      hold = 0.9;
      unwinding = false;
      resting = 0;
      if (way === wanted) turns = way === 'wound' ? Math.max(-MOST, Math.min(MOST, turns + by)) : turns + by;
      raised = Math.max(-1.2, Math.min(1.2, raised + dy * 0.004));
    },
    tap(x, y) {
      const byKey = keyed;
      keyed = false;
      if (!over()) { begin(); return; }
      if (byKey) {
        let i = picked;
        do i = (i + 1) % POSTS; while (!shown(i, count));
        pick(i);
        return;
      }
      const hit = find(x, y);
      if (hit.globe && !hit.direct) { say(aboutGlobe(globeTaps++)); return; }
      pick(hit.ribbon === picked ? -1 : hit.ribbon);
    },
    dispose() {
      container.removeEventListener('keydown', keys, true);
      panel.dispose();
      casters.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose(); });
      shade.dispose();
      stage.dispose();
    },
  };
}
