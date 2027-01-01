import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import {
  bendPath, carve, gerverJoints, gerverPath, halfDiscPath, HANDLES, poseAt, squareCut, touches, type Cut, type Pose,
} from '@/lib/frontier-geometry/hallway';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';
import { HAMMERSLEY_RADIUS, hammersleyPath, improvePath, refinePath, sofaArea, toHallway, type Point, type SofaPath } from '@/lib/frontier-geometry/sofa';
import { createBuilding, lampSpots } from './building';
import { createPanel } from './panel';
import { DOOR, DOORS, LAMPS, PLAN } from './plan';
import { createSofa } from './sofa';
import { createThreads } from './threads';
import { ABOUT, DOOR_LINES, FINISHED, figures, HELD, KINDS, LET_GO, OWN, SAID, SEARCH, searching, SEARCHED, TIMES } from './words';

/** Places on the slider: the turn runs from 0 to 1, with a stretch of corridor before and after */
const ENDS = [-0.6, 1.6];
/** How many units the sofa slides for each unit of way */
const FAR = 4;
/** Samples of the visitor's own path, of which one in twelve is a ring */
const OWN_SAMPLES = 48;
/** The bolt of cloth ends here on the left */
const BOLT = -1.9;
const TRIES = 7000;
/** Seconds without a touch before the sofa goes on by itself, and between remarks */
const QUIET = 16;
const REMARK = 13;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Follow a list of [time, value], easing from each to the next */
const ride = (t: number, keys: [number, number][]) => {
  let value = keys[0][1];
  for (let i = 1; i < keys.length; i++) value = mix(value, keys[i][1], smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return value;
};

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.45, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.6, min: 0.75 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  renderer.setClearColor(0x000000, 1);
  camera.fov = 24;
  const tall = size.w < size.h || container.clientWidth < container.clientHeight;

  const lamps = lampSpots();
  const shared = {
    uLamp: { value: lamps.map((p) => new THREE.Vector4(p.x, p.y, p.z, 1)) },
    uTall: { value: 0.34 },
    uPose: { value: new THREE.Vector4(0, 0, 1, 0) },
    uEdge: { value: null as THREE.Texture | null },
    uBox: { value: new THREE.Vector4(0, 0, 1, 1) },
  };
  const building = createBuilding(scene, shared);
  const sofa = createSofa(scene, shared);
  const threads = createThreads(scene, shared);

  // ---- the sofas
  const paths: (SofaPath | null)[] = [null, halfDiscPath(), hammersleyPath(HAMMERSLEY_RADIUS, 180), gerverPath(), null];
  const cuts: (Cut | null)[] = paths.map((p, i) => (p ? carve(p) : i === 0 ? squareCut() : null));
  const joints = gerverJoints();
  let own: SofaPath = hammersleyPath(HAMMERSLEY_RADIUS, OWN_SAMPLES);
  let kind = -1;
  let shape: Cut | null = null;
  const wear = (cut: Cut | null, quick = false) => { shape = cut; if (cut) sofa.fit(cut, quick); };
  const choose = (next: number) => {
    if (kind === next) return;
    kind = next;
    wear(cuts[next]);
    sofa.uniforms.uBack.value = next === 0 ? 0 : 1;
    const path = paths[next], cut = cuts[next];
    if (path && cut) threads.weave(path, cut);
  };
  const ownPath = (quick: boolean) => {
    paths[OWN] = refinePath(own, 4);
    cuts[OWN] = carve(paths[OWN]!);
    if (kind === OWN) wear(cuts[OWN], quick);
    threads.follow(own);
  };
  ownPath(false);

  // ---- where everything is
  let clock = 0;
  let opened = calm;
  let way = calm ? 0.5 : -1;
  let goalWay = way;
  /** 1 when the sofa stays still on the screen and the corridor turns */
  let held = 0;
  let wantHeld = false;
  let cloth = 0;
  let share = 1;
  let touched = 0;
  let spoken = 0;
  let about = 0;
  let wander = 0;
  let told = 0;
  let search: { tries: number; area: number; random: () => number } | null = null;
  /** How far the picture has made room for the controls */
  let settled = calm ? 1 : 0;
  const lit = new Array<number>(LAMPS).fill(1);
  const glowing = new Array<number>(LAMPS).fill(calm ? 1 : 0);
  choose(calm ? 3 : 0);

  const act = () => { touched = spoken = clock; };
  const pose = (): Pose => poseAt(paths[kind], way, FAR);
  const stop = () => { search = null; };
  const mark = () => panel.mark(kind, wantHeld, !!search);
  const pick = (which: number) => {
    act();
    stop();
    choose(which);
    if (which === OWN) { wantHeld = true; if (Math.abs(way - 0.5) > 0.5) goalWay = 0.5; } else if (way < -0.05 || way > 1.05) goalWay = 0.5;
    if (calm) { way = goalWay; held = wantHeld ? 1 : 0; }
    threads.seen.value = 0;
    say(KINDS[which].about);
    mark();
  };
  const panel = createPanel(container, tall, HANDLES.length, {
    kind: pick,
    turn(s) { act(); goalWay = mix(ENDS[0], ENDS[1], s); if (calm) way = goalWay; },
    hold() {
      act();
      wantHeld = !wantHeld;
      if (calm) held = wantHeld ? 1 : 0;
      say(wantHeld ? HELD : LET_GO);
      mark();
    },
    better() {
      act();
      if (search) stop();
      else {
        search = { tries: 0, area: sofaArea(own, 200), random: mulberry32(1 + Math.floor(Math.random() * 1e6)) };
        say(SEARCH);
      }
      mark();
    },
    ring(i, dx, dy) {
      act();
      stop();
      mark();
      const k = view.high / size.h / Math.cos(view.lean * 0.5);
      const at = own[Math.round(HANDLES[i] * OWN_SAMPLES)], bound = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
      const a = pose().angle - view.turn; // from the screen to the sofa's frame
      const [mx, my] = [(dx * Math.cos(a) + dy * Math.sin(a)) * k, (dx * Math.sin(a) - dy * Math.cos(a)) * k];
      own = bendPath(own, i, bound(at.x + mx, -1.3, 1.3) - at.x, bound(at.y + my, -0.4, 1.1) - at.y);
      ownPath(true);
    },
  });

  const improve = () => {
    if (!search) return;
    const until = performance.now() + 5;
    const before = own;
    do {
      const step = improvePath(own, search.area, search.random, 0.03 * Math.max(0.05, 1 - search.tries / TRIES), 200);
      own = step.path;
      search.area = step.area;
      search.tries++;
    } while (performance.now() < until && search.tries < TRIES);
    if (own !== before) ownPath(true);
    if (search.tries >= TRIES) { stop(); ownPath(false); mark(); say(SEARCHED); }
  };

  // ---- the eye
  const view = { x: 0, y: 0, high: 5, lean: 0.5, turn: Math.PI / 4 };
  const EIGHTH = Math.PI / 4;
  const aim = () => {
    const p = pose();
    const h = smooth(held);
    // The building stands with its corner at the top; held, the sofa lies level and the building turns
    view.turn = mix(EIGHTH, p.angle, h);
    const aspect = camera.aspect;
    // Before the controls appear an upright screen has room to spare at the foot
    const spare = tall ? 1 - settled : 0;
    const open = tall ? { y: -0.30 + 0.85 * spare, high: 3.80 / aspect } : { y: 0.43, high: Math.max(4.35, 6.6 / aspect) };
    const close = tall ? { y: 0.10 + 0.85 * spare, high: 3.80 / aspect } : { y: 0.60, high: Math.max(3.45, 5.1 / aspect) };
    view.high = mix(open.high, close.high, h);
    view.lean = mix(0.52, 0.20, h);
    const sway = calm ? 0 : 0.012 * Math.sin(clock * 0.23);
    const [c, s] = [Math.cos(view.turn), Math.sin(view.turn)];
    const middle = toHallway({ x: 0, y: close.y }, p.corner, p.angle);
    view.x = mix(s * open.y, middle.x, h);
    view.y = mix(c * open.y, middle.y, h);
    const away = view.high / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const [up, right] = [[s, c], [c, -s]];
    camera.up.set(up[0], up[1], 0);
    camera.position.set(
      view.x - up[0] * away * Math.sin(view.lean) + right[0] * away * sway,
      view.y - up[1] * away * Math.sin(view.lean) + right[1] * away * sway,
      away * Math.cos(view.lean),
    );
    camera.lookAt(view.x, view.y, 0);
    camera.near = away * 0.3;
    camera.far = away * 3;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  const spot = new THREE.Vector3();
  const onScreen = (x: number, y: number, z: number) => {
    spot.set(x, y, z).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h };
  };

  // ---- the opening
  let cutAt = -1;
  const T = TIMES;
  const perform = () => {
    const t = clock;
    if (t < T.half) { choose(0); way = ride(t, [[0, -0.62], [2.9, 0.5], [3.3, 0.5], [6.3, 1.75]]); }
    else if (t < T.telephone) { choose(1); way = ride(t, [[T.half, -0.95], [8.5, -0.02], [8.7, 0], [10.9, 1], [11, 1.02], [12.6, 1.95]]); }
    else if (t < T.gerver) {
      choose(2);
      const turning = Math.min(1, Math.max(0, (t - T.wheel) / (T.carved - 0.5 - T.wheel)));
      way = t < T.hold ? ride(t, [[T.telephone, -1.1], [15, -0.02], [15.1, 0], [17.4, 0.5]])
        : t < T.wheel ? ride(t, [[T.hold + 0.2, 0.5], [T.wheel - 0.4, 0]])
          : t < T.back ? mix(turning, smooth(turning), 0.4) : ride(t, [[T.back, 1], [T.gerver, 2.0]]);
      held = ride(t, [[T.hold, 0], [T.hold + 1.9, 1], [T.carved + 1.5, 1], [T.back + 1.2, 0]]);
      cloth = ride(t, [[T.hold + 0.6, 0], [T.hold + 1.7, 1], [T.carved, 1], [T.carved + 1.1, 0]]);
      // The sofa unrolls into a bolt of cloth, and the corridor cuts it again
      share = t < T.hold + 0.5 ? 1 : t < T.wheel ? 1 - smooth((t - T.hold - 0.5) / 1.7) : way;
      if (t >= T.wheel && share >= 0.9999) share = 1;
      threads.share.value = t < T.wheel ? -1 : share;
      threads.seen.value = t < T.wheel ? 0 : 1 - smooth((t - T.back + 0.9) / 1.3);
      const now = Math.round(share * 180);
      if (now !== cutAt) { cutAt = now; wear(carve(paths[2]!, { share, left: share < 1 ? BOLT : undefined }) ?? cuts[2], share < 1); }
    } else if (t < T.over) {
      choose(3);
      held = cloth = 0;
      threads.seen.value = 0;
      way = t < T.module ? ride(t, [[T.gerver, -1.05], [33.3, -0.02], [33.4, 0], [35.8, 0.5]]) : 0.5 + 0.34 * Math.sin((t - T.module) * 1.05) * smooth((t - T.module) / 1.5) * smooth((T.over - t) / 1.2);
    } else {
      opened = true;
      goalWay = way;
      act();
    }
  };

  const open = () => {
    if (opened) return;
    opened = true;
    // Somebody was quicker than the opening: finish the picture
    share = 1;
    cloth = 0;
    threads.seen.value = 0;
    if (kind === 2) wear(cuts[2]);
    goalWay = Math.min(ENDS[1], Math.max(ENDS[0], way));
    act();
  };
  let shown = false;

  const step = (dt: number) => {
    if (!opened) perform();
    else {
      improve();
      if (!shown) { shown = true; panel.show(); mark(); }
      if (!calm) {
        // Left alone, the sofa goes round by itself
        const alone = clock - touched > QUIET && !search && kind !== OWN;
        wander = alone ? wander + dt : 0;
        if (alone) goalWay += (0.5 - 0.62 * Math.sin(wander * 0.3) - goalWay) * (1 - Math.exp(-dt * 0.9));
        if (clock - touched > QUIET && clock - spoken > REMARK && kind !== OWN) { spoken = clock; say(ABOUT[about++ % ABOUT.length]); }
        way += (goalWay - way) * (1 - Math.exp(-dt * 7));
        const to = wantHeld ? 1 : 0;
        held += Math.min(dt / 1.1, Math.abs(to - held)) * Math.sign(to - held);
      }
      const area = kind === OWN ? (shape?.area ?? 0) : KINDS[kind].area;
      const words = figures(kind, area);
      if (search) words[1] = searching(search.tries);
      panel.read(words);
      panel.way((goalWay - ENDS[0]) / (ENDS[1] - ENDS[0]), wantHeld);
      threads.seen.value = 0;
    }
    if (opened) settled += (1 - settled) * (1 - Math.exp(-dt * 2.5));
    aim();

    const p = pose();
    shared.uPose.value.set(p.corner.x, p.corner.y, Math.cos(p.angle), Math.sin(p.angle));
    const here = !!shape;
    shared.uTall.value = here ? mix(kind === 0 ? 0.23 : 0.33, 0.035, cloth) : 0;
    sofa.show(here);
    sofa.uniforms.uCloth.value = cloth;
    sofa.uniforms.uGlow.value = cloth * (threads.share.value > 0 ? 0.5 : 0) * (share > 0 ? 1 : 0);
    told *= Math.exp(-dt * 2.2);
    sofa.uniforms.uTold.value = calm ? 0 : told;
    const place = (x: number, y: number) => toHallway({ x, y }, p.corner, p.angle);
    sofa.roll(place, here && cloth < 0.1);
    threads.stud(kind === 3 && cloth < 0.1 ? joints.map((j) => ({ ...place(j.x, j.y), z: j.y > 0.05 ? (j.y > 0.655 && Math.abs(j.x) > 0.2 ? 0.27 : 0.21) : 0.19 })) : []);
    threads.touch(here && cloth < 0.5 && way > -0.02 && way < 1.02 ? touches(shape!, p, 3e-3) : []);
    threads.spotSeen.value = opened || clock > 7 ? 1 : 0.8;
    threads.trackSeen.value = opened && kind === OWN ? 1.5 : 0;
    const onFloor = view.high / stage.rows;
    threads.pixel(onFloor, (small ? 15 : 17) * (stage.rows / size.h));
    HANDLES.forEach((s, i) => {
      const at = own[Math.round(s * OWN_SAMPLES)], h = place(at.x, at.y);
      panel.ring(i, opened && kind === OWN && held > 0.95 ? onScreen(h.x, h.y, 0.055) : null);
    });
    for (let i = 0; i < LAMPS; i++) {
      // They come on one after another, from the far end to the corner
      const on = !calm && !opened ? Math.min(lit[i], smooth((clock - 0.15 - 0.16 * (4 - (i % 5))) / 0.5)) : lit[i];
      if (Math.abs(glowing[i] - on) > 1e-3) { glowing[i] = calm ? on : glowing[i] + (on - glowing[i]) * (1 - Math.exp(-dt * 12)); building.light(i, glowing[i]); }
      shared.uLamp.value[i].w = glowing[i] * (calm ? 1 : 1 + 0.015 * Math.sin(clock * 2.1 + i * 2.4));
    }
  };
  if (calm) say(FINISHED);
  stage.run((dt, now) => { clock = now; step(dt); });

  // ---- what did they tap?
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const meets = (nx: number, ny: number, nz: number, c: number): THREE.Vector3 | null => ray.ray.intersectPlane(plane.set(spot.set(nx, ny, nz), -c), hit);
  const inSofa = (h: Point) => {
    if (!shape) return false;
    const p = pose(), [c, s] = [Math.cos(p.angle), Math.sin(p.angle)];
    const x = p.corner.x + c * h.x - s * h.y, y = p.corner.y + s * h.x + c * h.y;
    const i = shape.x.findIndex((v) => v >= x);
    return i > 0 && y >= Math.min(shape.lo[i], shape.lo[i - 1]) && y <= Math.max(shape.hi[i], shape.hi[i - 1]);
  };
  const hear = (x: number, y: number): string => {
    let best = -1, near = small ? 26 : 30;
    lamps.forEach((l, i) => { const at = onScreen(l.x, l.y, l.z), d = Math.hypot(at.x - x, at.y - y); if (d < near) { near = d; best = i; } });
    if (best >= 0) { lit[best] = 1 - lit[best]; return SAID.lamp[lit[best]]; }
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    const over = meets(0, 0, 1, 0.25);
    if (over && inSofa(over)) { told = 1; return KINDS[kind].about; }
    for (const arm of [-1, 1]) {
      const at = meets(arm < 0 ? 0 : 1, arm < 0 ? 1 : 0, 0, 1);
      if (!at || at.z < 0 || at.z > PLAN.wall) continue;
      const e = 1 - (arm < 0 ? at.x : at.y);
      if (e < 0 || e > PLAN.long) continue;
      const door = DOORS.find((d) => d.arm === arm && Math.abs(d.at - e) < DOOR.wide / 2 + 0.06);
      if (door && at.z < DOOR.high + 0.05) return DOOR_LINES[door.number];
      if (e > PLAN.alcove.from && e < PLAN.alcove.to) return arm < 0 ? SAID.fern : SAID.luggage;
      return SAID.outer;
    }
    const floor = meets(0, 0, 1, 0);
    if (!floor) return SAID.rooms;
    const m = Math.max(floor.x, floor.y), corner = Math.hypot(floor.x, floor.y);
    if (corner < 0.14 || (m < 0 && m > -0.1)) return SAID.inner;
    return m > 0 && m < 1 ? SAID.carpet : SAID.rooms;
  };

  return {
    drag(dx, dy, at) {
      open();
      act();
      if (!at) {
        // The keys: left and right push the sofa, up and down change it
        if (dy) { pick((kind + (dy > 0 ? 1 : KINDS.length - 1)) % KINDS.length); return; }
        dx = -dx;
      }
      const inside = goalWay > 0 && goalWay < 1;
      const units = (dx / size.h) * view.high;
      goalWay += held > 0.5 ? units / (inside ? 3.2 : FAR) : units / (inside ? 1.6 : FAR * 0.707);
      goalWay = Math.min(ENDS[1], Math.max(ENDS[0], goalWay));
      if (calm) way = goalWay;
    },
    tap(x, y) {
      open();
      act();
      say(hear(x, y));
    },
    dispose() {
      panel.dispose();
      building.dispose();
      sofa.dispose();
      stage.dispose();
    },
  };
}
