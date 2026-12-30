import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { dropped, History, SEEDS, SIDE, type Drop } from '@/lib/cellular-automata/history';
import { BOARD_FRAGMENT, BOARD_VERTEX, CELL_FRAGMENT, CELL_VERTEX } from './shaders';

/** Sheets in the stack of generations, and how many of them are shown */
const LAYERS = 256;
const KEPT = 190;
/** Height of one generation, where a cell is 1 wide: a good thick piece to begin with, and thinner as the history rises */
const CHUNKY = 0.62;
const THICK = 0.38;
/** Most cells drawn at once. The oldest give way. */
const MOST = 200_000;

/** The opening, in seconds: single steps, then keeping them all, then a new start */
const TEACH = 7.5; // when the gold comes, and the steps slow down to let it be read
const KEEP = 13.5;
const ERUPT = 20.9;
/** Seconds that a new start lies on the board before it moves. The first one stays longer, to be counted. */
const HOLD = [3.6, 1.4];
/** Generations a second afterwards: quickly while the history rises, and slowly once it is as high as it gets */
const PACE = 15;
const STROLL = 6;
/** Seconds that a history takes to drift away */
const LEAVE = 2.4;
/** Ways of looking: how steeply down, how much closer than the whole, and how far up the history to look */
const WHOLE = [0.34, 1, 0];
const LOW = [0.1, 0.66, 0];
const HIGH = [0.6, 0.85, 0];
const ABOVE = [1.15, 0.95, 0];
const INSIDE = [0.06, 0.45, -0.04];
const NEARER = [0.2, 0.8, 0];
const VIEW = 15;
/** What comes after the opening, over and over: how many generations each may have, and how to look at it once the whole has been seen */
const ORDER: [keyof typeof SEEDS, number, number[][]][] = [
  ['wheel', 430, [LOW, HIGH, ABOVE]], ['guns', 460, [HIGH, NEARER, ABOVE]], ['rose', 430, [INSIDE, HIGH, LOW]], ['pentomino', 560, [NEARER, WHOLE]],
];

const DROPS: [Drop, string][] = [
  ['glider', 'A glider, flying towards the middle. It moves one square diagonally every four steps, so its past is a slanting stair.'],
  ['pentomino', 'Five cells called the R-pentomino. Left alone, they take 1,103 steps to settle.'],
  ['blinker', 'A blinker. Its three cells turn from a row to a column and back, so its past is a stack of crosses.'],
  ['block', 'A block. Each of its cells has three living neighbours, so left alone it never changes, and its past is a tower.'],
];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.26, radius: 0.5, threshold: 0.6 }, sharpness: { max: 1.75, min: 0.8 }, samples: 4, glow: 0.2,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  camera.fov = 30;
  camera.near = 1;
  camera.far = 900;

  const looks = new Uint8Array(SIDE * SIDE * 2 * LAYERS);
  const history = new THREE.DataArrayTexture(looks, SIDE, SIDE, LAYERS);
  history.format = THREE.RGFormat;
  history.minFilter = history.magFilter = THREE.LinearFilter;
  const shared = {
    uHistory: { value: history }, uNow: { value: 0 }, uKept: { value: 1 }, uFirst: { value: 0 }, uThick: { value: CHUNKY }, uLeave: { value: 0 },
    uEye: { value: new THREE.Vector3() }, uPixel: { value: 0.001 }, uLight: { value: 0 }, uFar: { value: 100 }, uKey: { value: new THREE.Vector3() }, uBack: { value: new THREE.Vector3() }, uPane: { value: new THREE.Vector3() },
    uRows: { value: 800 }, uWords: { value: new THREE.Vector2(0.68, 0.77) }, uTeach: { value: 0 }, uDrop: { value: new THREE.Vector3(0, 0, 9) }, uReach: { value: 10 }, uCentre: { value: new THREE.Vector2() },
  };
  const defines = { SIDE, LAYERS };

  // Three faces of a box, each with its own axis
  const box = new THREE.InstancedBufferGeometry();
  box.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2].flatMap((axis) => [0, 0, axis, 1, 0, axis, 0, 1, axis, 1, 1, axis]), 3));
  box.setIndex([0, 1, 2].flatMap((i) => [0, 1, 2, 2, 1, 3].map((k) => 4 * i + k)));
  const cells = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  cells.setUsage(THREE.DynamicDrawUsage);
  box.setAttribute('aCell', cells);
  box.instanceCount = 0;
  // The reflection first, then the board over it, then the cells themselves
  const add = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = scene.children.length;
    scene.add(mesh);
  };
  const glass = (mirror: number) => new THREE.ShaderMaterial({
    vertexShader: CELL_VERTEX, fragmentShader: CELL_FRAGMENT, uniforms: { ...shared, uMirror: { value: mirror } }, defines,
    side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending,
  });
  add(box, glass(-1));
  add(new THREE.PlaneGeometry(700, 700), new THREE.ShaderMaterial({
    vertexShader: BOARD_VERTEX, fragmentShader: BOARD_FRAGMENT, uniforms: shared, defines, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  add(box, glass(1));

  // ---- the pattern, and the generations that have been stacked
  let life = new History([]);
  let last = -1; // the newest generation
  let written = 0;
  let limit = Infinity;
  let extent = { x: 0, y: 0, reach: 0 };
  const stack = () => {
    last++;
    const layer = life.layer();
    extent = life.extent();
    const sheet = last % LAYERS;
    looks.set(layer.looks, sheet * SIDE * SIDE * 2);
    history.addLayerUpdate(sheet);
    history.needsUpdate = true;
    for (let i = 0; i < layer.cells.length; i += 2) cells.array.set([layer.cells[i], last, layer.cells[i + 1]], ((written + i / 2) % MOST) * 3);
    const [from, count] = [written % MOST, layer.cells.length / 2];
    const whole = Math.min(count, MOST - from);
    if (whole) cells.addUpdateRange(from * 3, whole * 3);
    if (count > whole) cells.addUpdateRange(0, (count - whole) * 3);
    cells.needsUpdate = true;
    written += count;
    box.instanceCount = Math.min(written, MOST);
  };
  const begin = (seed: [number, number][], most: number) => {
    life = new History(seed);
    written = 0;
    limit = most;
    shared.uFirst.value = last + 1;
    shared.uLeave.value = 0;
    stack();
    time = last - (calm ? 0 : 1);
    reach = Math.max(5, extent.reach * 1.15 + 1);
  };

  let time = 0; // generations, and the part of the next one that has grown
  const centre = shared.uCentre.value;
  let reach = 10; // smoothly, how far out the pattern goes
  let thick = CHUNKY;
  let kept = 1;
  let tour = [WHOLE];
  let which = 0; // the next in the order
  let begun = 0; // patterns so far, after the opening
  let leaving = -1;
  let began = 0; // when the present pattern began
  let now = 0;
  let drops = 0;
  let early = 0; // how far a tap has moved the opening on
  const opening: [number, number][] = [...dropped('glider', -3, -3), ...dropped('block', 4, -3), ...dropped('blinker', -3, 4)];
  begin(opening, Infinity);

  const walk = { a: 0.65, e: 0, da: 0, de: 0 };
  let steered = -1e3;
  let turned = 0;
  const pose = { e: 0.43, zoom: 1, up: 0, high: 0, reach: size.w < size.h * 0.9 ? 7.4 : 5.4 };

  const next = () => {
    const [name, most, views] = ORDER[which];
    tour = views;
    which = (which + 1) % ORDER.length;
    began = now;
    begun++;
    begin(SEEDS[name], most);
  };
  if (calm) {
    next();
    kept = KEPT;
    for (let i = 0; i < 150; i++) { life.step(); stack(); }
    time = last;
  }

  stage.run((dt, clock) => {
    now = clock + early;
    const taught = calm || begun > 0;
    if (!calm) {
      if (leaving >= 0) {
        leaving += dt / LEAVE;
        shared.uLeave.value = Math.min(1, leaving);
        if (leaving >= 1) { leaving = -1; next(); }
      } else if (!taught && now > ERUPT - LEAVE + 1) leaving = 0;
      else if (life.settled || last - shared.uFirst.value > limit) leaving = 0;
      // Step by step at first, with a rest after each, and later without a pause
      const slow = !taught && now < KEEP;
      const first = shared.uFirst.value;
      // Five quick steps, then three slow ones with the gold
      const step = now < TEACH ? Math.max(0, now - 1.5) / 1.2 : 5 + (now - TEACH) / 2;
      const since = now - began - HOLD[Math.min(begun, HOLD.length) - 1];
      if (slow) time = Math.max(time, first + Math.floor(step) + smooth((step % 1) * (now < TEACH ? 2.4 : 3.2)));
      else if (!taught) time += dt * (2 + 5 * smooth((now - KEEP) / 2.5));
      else if (since < 0) time = Math.max(time, first - 1 + smooth((now - began) / 0.9));
      else {
        const full = smooth((last - first - 135) / 40);
        time += dt * (1.5 + (PACE + (STROLL - PACE) * full - 1.5) * smooth(since / 7));
      }
      // The live generation grows out of the board while time passes from one step to the next
      while (last < Math.ceil(time - 1e-6)) { life.step(); stack(); }
      kept = taught ? KEPT : slow ? 1 : Math.min(KEPT, kept + dt * 9);
      // Gold leaf where the next cells will be, warming until they come
      shared.uTeach.value = slow && now > TEACH - 0.6 ? smooth((now - TEACH + 0.6) / 0.8) * (0.45 + 0.55 * smooth((step % 1) * 1.6)) : 0;
      if (now - steered > 5) turned += dt * 0.06;
    }
    shared.uDrop.value.z += calm ? 9 : dt;
    thick = THICK + (CHUNKY - THICK) * (calm ? 0 : 1 - smooth((time - shared.uFirst.value - (taught ? 0 : 8)) / 40));
    shared.uThick.value = thick;
    shared.uNow.value = time + 1;
    shared.uKept.value = kept;
    shared.uLight.value = calm ? 1 : Math.min(1, now / 1.6);
    const { x, y, reach: far } = extent;
    reach += (Math.max(5, far * 1.15 + 1) - reach) * Math.min(1, dt * 0.7);
    // Follow a pattern that wanders off
    const follow = calm ? 1 : taught ? Math.min(1, dt * 0.3) : 0;
    centre.x += (x - centre.x) * follow;
    centre.y += (y - centre.y) * follow;
    shared.uReach.value = reach;

    walk.a += walk.da * dt;
    walk.e += walk.de * dt;
    walk.da *= Math.exp(-dt * 3.5);
    walk.de *= Math.exp(-dt * 3.5);
    aim(dt);
  });

  const turn = new THREE.Matrix4();
  function aim(dt: number) {
    const taught = calm || begun > 0;
    // The whole of it first, and then its own tour
    const turns = Math.floor(Math.max(0, now - began - 6) / VIEW);
    const tall = size.w < size.h * 0.9;
    const slow = !taught && now < KEEP;
    const [e, zoom, up] = !taught ? [slow ? 0.43 : 0.38, 1, 0] : calm || !turns ? WHOLE : tour[(turns - 1) % tour.length];
    const ease = calm ? 1 : Math.min(1, dt * 0.45);
    const high = Math.min(time + 1 - shared.uFirst.value, kept) * thick;
    pose.e += (e - pose.e) * ease;
    pose.zoom += (zoom - pose.zoom) * ease;
    pose.up += (up - pose.up) * ease;
    pose.high += (high - pose.high) * Math.min(1, dt * 3 + (calm ? 1 : 0));
    pose.reach += ((taught ? Math.min(46, Math.max(7.5, reach + 1)) : slow ? (tall ? 7.4 : 5.4) : 8) - pose.reach) * Math.min(1, dt * 0.9 + (calm ? 1 : 0));
    walk.e = Math.max(0.05 - pose.e, Math.min(1.45 - pose.e, walk.e));
    if (!calm && now - steered > 9) walk.e *= Math.exp(-dt * 0.4);
    const [a, tilt] = [walk.a + turned, pose.e + walk.e];
    const half = Math.tan((camera.fov * Math.PI) / 360);
    // Stand where the whole history fits between the words and the bottom of the picture, and across it
    const [top, bottom, across] = [tall ? 0.22 : 0.34, tall ? -0.62 : -0.76, tall ? 0.86 : 0.94];
    const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
    const tip = pose.reach * (1 - 0.5 * smooth(pose.high / 50));
    let [away, middle] = [pose.reach * 4, pose.high / 2];
    for (let i = 0; i < 14; i++) {
      const seen = (out: number, up: number) => (up * c - out * s) / (half * (away - out * c - up * s));
      const ups = [seen(tip, pose.high - middle), seen(-tip, pose.high - middle), seen(pose.reach, -middle), seen(-pose.reach, -middle)];
      const [low, most] = [Math.min(...ups), Math.max(...ups)];
      const sides = pose.reach / (half * camera.aspect * across * (away + middle * s));
      away *= Math.max((most - low) / (top - bottom), sides) ** 0.7;
      middle += (((most + low - top - bottom) / 2) * half * away * 0.7) / Math.max(0.35, c);
    }
    away *= pose.zoom;
    middle = middle * (0.4 + 0.6 * pose.zoom) + pose.high * pose.up;
    camera.position.set(Math.sin(a) * c, s, Math.cos(a) * c).multiplyScalar(away);
    camera.position.add(new THREE.Vector3(centre.x, middle, centre.y));
    camera.lookAt(centre.x, middle, centre.y);
    camera.position.y = Math.max(1.5, camera.position.y);
    camera.updateMatrixWorld();
    shared.uEye.value.copy(camera.position);
    // The lamps stay to the left of the visitor, and behind the pattern on the right
    shared.uKey.value.set(-0.72, 0.5, 0.48).normalize().transformDirection(turn.makeRotationY(a));
    shared.uBack.value.set(0.8, 0.25, -0.55).normalize().transformDirection(turn.makeRotationY(a));
    shared.uPane.value.set(-0.3, 0.55, -0.85).normalize().transformDirection(turn.makeRotationY(a));
    shared.uFar.value = away;
    shared.uWords.value.set(tall ? 0.63 : 0.68, tall ? 0.71 : 0.77);
    shared.uRows.value = stage!.rows;
    shared.uPixel.value = (2 * half) / stage!.rows;
  }

  return {
    drag(dx, dy) {
      steered = now;
      if (calm) { walk.a -= dx * 0.006; walk.e += dy * 0.004; } else { walk.da = -dx * 0.035; walk.de = dy * 0.025; }
    },
    tap(x, y) {
      if (leaving >= 0) return;
      const ray = new THREE.Vector3((2 * x) / size.w - 1, 1 - (2 * y) / size.h, 0.5).unproject(camera).sub(camera.position);
      const far = ray.y < 0 ? -camera.position.y / ray.y : 1e6;
      const place = camera.position.clone().addScaledVector(ray, far);
      const out = Math.min(1, 62 / Math.hypot(place.x, place.z));
      const [what, words] = DROPS[drops++ % DROPS.length];
      shared.uDrop.value.set(place.x * out, place.z * out, 0);
      life.add(dropped(what, Math.floor(place.x * out), Math.floor(place.z * out)));
      limit += 150;
      say(words);
      if (calm) {
        for (let i = 0; i < 48; i++) { life.step(); stack(); }
        time = last;
      } else if (begun === 0 && now < KEEP) early += KEEP - now;
    },
    dispose() {
      history.dispose();
      stage.dispose();
    },
  };
}
