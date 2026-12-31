import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { mulberry32 } from '@/lib/rl/random';
import { Air, CEILING, choose, columnLift, Flight, flyWith, HALF_SPAN, middleAt, randomStart, RUN, STILL, WANDER, type Column, type Table } from '@/lib/rl/soaring';
import { gliderGeometry, UNIT } from './glider';
import { createLand } from './land';
import { createPanel } from './panel';
import { Trace } from './ribbon';
import { createSchool, goodFlight, VALLEY } from './school';
import { GLIDER_FRAGMENT, GLIDER_VERTEX, SPECK_FRAGMENT, SPECK_VERTEX } from './shaders';
import { ABOUT, FOUND, INVITE, KEPT, LEFT, LESSONS, MADE, picked, scored, TIMES } from './words';

/** Gliders in the air at once: the one we follow, some far off, and the one we followed before */
const FAR = 3;
const FAR_SMALL = 2;
/** Seconds of flight in one second of watching */
const PACE = 5;
/** How far away we stand from the glider we follow */
const NEAR = 7.6;
/** Columns a visitor can have at once */
const MADE_MOST = 5;
const PATIENCE = 28;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.10, radius: 0.5, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.5, min: 0.7 }, samples: 4, glow: 0,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  camera.far = 420;
  const land = createLand(renderer, camera, small);
  scene.add(land.backdrop);
  const shared = { ...land.dawn, ...land.ground, uPixel: { value: 1 } };

  // ---- gliders
  const shape = gliderGeometry();
  const CREW = 2 + (small ? FAR_SMALL : FAR), GUEST = CREW - 1;
  const gliders = Array.from({ length: CREW + 1 }, () => {
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      vertexShader: GLIDER_VERTEX, fragmentShader: GLIDER_FRAGMENT, side: THREE.DoubleSide, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...land.dawn, uShow: { value: 1 } },
    }));
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
    return mesh;
  });
  const [fore, over, wing, spot] = Array.from({ length: 4 }, () => new THREE.Vector3());
  /** Put a glider where its flight has got to. From far away it is drawn larger than it is. */
  const put = (i: number, trace: Trace, show = 1, size = 1) => {
    const [mesh, m] = [gliders[i], trace.at(trace.head)];
    mesh.visible = show > 0.01;
    spot.set(m.x / UNIT, m.z / UNIT, -m.y / UNIT);
    const large = size * Math.min(8.5, 1.5 + 0.46 * spot.distanceTo(camera.position));
    const [c, s] = [Math.cos(m.bank), Math.sin(m.bank)];
    fore.set(Math.cos(m.heading), 0, -Math.sin(m.heading));
    wing.set(Math.sin(m.heading) * c, s, Math.cos(m.heading) * c);
    over.crossVectors(wing, fore);
    mesh.matrix.makeBasis(fore.multiplyScalar(large), over.multiplyScalar(large), wing.multiplyScalar(large)).setPosition(spot);
    mesh.matrixWorldNeedsUpdate = true;
    mesh.material.uniforms.uShow.value = show;
    return large;
  };

  // ---- ribbons
  const ribbons = (count: number) => Array.from({ length: count }, (_, i) => {
    const t = new Trace(shared, 1.7 * i);
    t.mesh.renderOrder = 2;
    scene.add(t.mesh);
    return t;
  });
  const school = createSchool(small ? 330 : 620);
  const practice = ribbons(school.count);
  const crew = ribbons(CREW * 3);
  const [lone] = ribbons(1);
  lone.mesh.material.uniforms.uTips.value = 1;

  // ---- the air
  const air = new Air(VALLEY);
  const columns: Column[] = [];
  for (let i = -2; i <= 1; i++) for (let j = -2; j <= 1; j++) {
    const c = air.column(i, j);
    if (Math.abs(c.x) < 1250 && c.y > -700) columns.push(c);
  }
  const EACH = small ? 260 : 520;
  const specks = new THREE.BufferGeometry();
  const count = (columns.length + MADE_MOST) * EACH;
  const [speck, where, born] = [new Float32Array(count * 4), new Float32Array(count * 4), new Float32Array(count * 2).fill(-1e6)];
  const dust = mulberry32(3);
  for (let i = 0; i < count; i++) speck.set([0.94 * Math.sqrt(dust()), dust() * 6.2832, dust(), dust()], 4 * i);
  const fill = (slot: number, c: Column, since: number) => {
    for (let i = slot * EACH; i < (slot + 1) * EACH; i++) {
      where.set([c.x / UNIT, -c.y / UNIT, c.radius / UNIT, c.strength / UNIT], 4 * i);
      born.set([since, c.phase], 2 * i);
    }
  };
  columns.forEach((c, i) => fill(i, c, -1e6));
  specks.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  specks.setAttribute('aSpeck', new THREE.BufferAttribute(speck, 4));
  specks.setAttribute('aColumn', new THREE.BufferAttribute(where, 4));
  specks.setAttribute('aBorn', new THREE.BufferAttribute(born, 2));
  const gold = new THREE.Points(specks, new THREE.ShaderMaterial({
    vertexShader: SPECK_VERTEX, fragmentShader: SPECK_FRAGMENT, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { ...shared, uAir: { value: 0 }, uShow: { value: 0 }, uTop: { value: CEILING / UNIT }, uWander: { value: new THREE.Vector2(WANDER / UNIT, RUN / UNIT) } },
  }));
  gold.frustumCulled = false;
  gold.renderOrder = 4;
  scene.add(gold);
  const wind = gold.material.uniforms;

  // ---- flying with a finished table
  /** The middle of the circles we are looking at */
  const focus = new THREE.Vector3();
  const chance = mulberry32(11);
  let lesson = LESSONS.length - 1;
  const table = (): Table => school.tables[lesson];
  /** Fly on until `time` */
  const flyTo = (t: Trace, time: number, q: Table | null) => {
    const f = t.flight!;
    while (!f.over && t.flown < time) f.fly(q ? choose(q[f.now], 0, t.rng) : 1, (m) => t.moments.push(m));
    t.write();
  };
  /** Which ribbon each member of the crew is making now */
  const flying: (Trace | null)[] = new Array(CREW).fill(null);
  /** What has happened in the visitor's columns, so that it can be told once */
  const met = new Map<Trace, { column: Column; height: number; told: boolean }>();
  const news = new Map<Column, { found: boolean; kept: boolean; left: boolean }>();
  /**
   * Set out from a random place: near for the one we follow, further up the valley for the others.
   * Those are tried until one comes to an end well up the valley and clear of the rest, so that no two spirals hide each other.
   */
  const setOut = (i: number, rng: () => number): ReturnType<typeof goodFlight> => {
    const seed = Math.floor(rng() * 1e9);
    if (i === 0 && !air.made.length) return { start: randomStart(rng, small ? 260 : 420, 320), seed };
    if (i === 0) {
      // Near the newest column that the visitor has made, but not in it, and facing anywhere
      const c = air.made[air.made.length - 1], round = 6.28 * rng(), off = 180 + 120 * rng();
      return { start: { x: c.x + off * Math.cos(round), y: c.y + off * Math.sin(round), heading: 6.28 * rng() }, seed };
    }
    let best = { start: randomStart(rng), seed };
    let most = -Infinity;
    const view = (x: number, y: number) => (x / UNIT - focus.x) / (NEAR + y / UNIT + focus.z);
    const wide = small ? 0.15 : 0.52;
    const taken = [...flying.flatMap((t, k) => (t && k && k !== i && k < GUEST ? [view(t.at(t.flown).x, t.at(t.flown).y)] : []))];
    for (let tries = 0; tries < 24 && most < 0; tries++) {
      const s = randomStart(rng, small ? 700 : 1500, 500);
      const start = { ...s, y: s.y + 1900 }, key = Math.floor(rng() * 1e9);
      const end = flyWith(table(), air, start, mulberry32(key)), at = view(end.x, end.y);
      const fits = Math.min(0, ...taken.map((b) => Math.abs(at - b) - wide * 0.35)) + Math.min(0, Math.abs(at) - wide * 0.55) + Math.min(0, wide - Math.abs(at)) + Math.min(0, end.y / 1000 - 1.3);
      if (fits > most) { most = fits; best = { start, seed: key }; }
    }
    return best;
  };
  const launch = (i: number, first?: ReturnType<typeof goodFlight>) => {
    const free = crew.filter((t) => !flying.includes(t)).sort((a, b) => a.fade - b.fade)[0];
    met.delete(free);
    const { start: s, seed } = first ?? setOut(i, chance);
    free.clear(new Flight(air, s.x, s.y, s.heading), mulberry32(seed));
    flying[i] = free;
    return free;
  };
  /** The glider that has just found the visitor's column */
  let finder: Trace | null = null;
  const report = (t: Trace) => {
    const m = t.at(t.head);
    const was = met.get(t);
    if (!was) {
      const column = air.made.find((c) => columnLift(c, m.x, m.y, m.z) > 0.8);
      if (!column) return;
      met.set(t, { column, height: m.z, told: false });
      const n = news.get(column)!;
      if (!n.found) { n.found = true; tell(FOUND); finder = t; }
      return;
    }
    const n = news.get(was.column);
    if (!n || was.told) return;
    const [x, y] = middleAt(was.column, m.z);
    const away = Math.hypot(m.x - x, m.y - y) / was.column.radius;
    if (m.z - was.height > 150 && away < 1) { was.told = true; if (!n.kept) { n.kept = true; tell(KEPT); } }
    else if (away > 1.7) { met.delete(t); if (!n.kept && !n.left) { n.left = true; tell(LEFT); } }
  };

  // ---- words
  let clock = 0;
  let made = 0;
  let madeAt = 0;
  let calling = false;
  let touched = 0;
  let spoken = 0;
  let about = 0;
  let queue: string[] = [];
  let swept = -10;
  /** Say it, but let the line before it be read first */
  const tell = (line: string) => { queue.push(line); };
  const panel = createPanel(container, small, (k) => {
    if (k === lesson || !school.ready) return;
    lesson = k;
    touched = clock;
    panel.mark(k);
    panel.tell(scored(LESSONS[k], school.gained[k]));
    queue = [];
    spoken = clock;
    say(picked(LESSONS[k]));
    if (calm) { lay(); return; }
    // The old silk goes within a second, and new flights begin at once
    swept = clock;
    flying.forEach((_, i) => { flying[i] = null; });
  });

  // ---- the eye
  const turn = { x: 0, y: 0, tx: 0, ty: 0 };
  const eye = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const [closeEye, closeAim] = [new THREE.Vector3(), new THREE.Vector3()];
  const follow = new THREE.Vector3();
  let following: Trace | null = null;
  /** Look at a glider from close by: from the shadow side, with the sun ahead */
  const beside = (t: Trace, dt: number, right: number, back: number, up: number, lift: number) => {
    const m = t.at(t.head);
    spot.set(m.x / UNIT, m.z / UNIT, -m.y / UNIT);
    if (following !== t) { following = t; follow.copy(spot); } else follow.lerp(spot, 1 - Math.exp(-dt * (upright() ? 8 : 3.2)));
    closeEye.set(follow.x + right, follow.y + up, follow.z + back);
    closeAim.set(follow.x + right * 0.1, follow.y + lift, follow.z);
  };
  const upright = () => size.w < size.h;
  const heroAt = new THREE.Vector3();
  /** The whole valley, for the practice flights */
  const wide = () => {
    aim.set(upright() ? heroAt.x : 0, 7.0, upright() ? heroAt.z : 0);
    eye.set(aim.x, 5.6, aim.z + (upright() ? 25 : 23));
  };
  /** Near the glider we follow: its circles fill the height of the picture, and it is at the top of them */
  let settled = false;
  const settle = (t: Trace, dt: number) => {
    const m = t.at(t.head), c = t.middle(22);
    // Until it circles, stay close enough to keep it in the picture
    const off = Math.hypot(m.x - c.x, m.y - c.y) / UNIT, pull = Math.max(0, 1 - (upright() ? 0.75 : 1.8) / Math.max(off, 0.01));
    spot.set(mix(c.x, m.x, pull) / UNIT, m.z / UNIT, -mix(c.y, m.y, pull) / UNIT);
    if (!settled || calm) focus.copy(spot);
    else {
      const [k, up] = [1 - Math.exp(-dt / (upright() ? 0.8 : 1.7)), 1 - Math.exp(-dt / 1.2)];
      focus.set(mix(focus.x, spot.x, k), mix(focus.y, spot.y, up), mix(focus.z, spot.z, k));
    }
    settled = true;
    const away = upright() ? NEAR + 1.6 : NEAR;
    const [cos, sin] = [Math.cos(turn.x), Math.sin(turn.x)];
    const aside = upright() ? 0 : 0.62;
    closeAim.set(focus.x + aside * cos, Math.max(upright() ? 4.2 : 4.5, focus.y - (upright() ? 1.35 : 0.85)), focus.z - aside * sin);
    closeEye.set(closeAim.x + sin * Math.cos(turn.y) * away, closeAim.y - 0.25 + Math.sin(turn.y) * away, closeAim.z + cos * Math.cos(turn.y) * away);
  };

  // ---- the story
  let chosen: ReturnType<typeof goodFlight> | null = null;
  const prepare = () => {
    if (chosen || !school.ready) return;
    const best = school.tables[LESSONS.length - 1];
    chosen = goodFlight(best, air);
    const end = flyWith(best, air, chosen.start, mulberry32(chosen.seed));
    heroAt.set(end.x / UNIT, 0, -end.y / UNIT);
    practice.forEach((t, i) => {
      t.clear(null);
      t.moments.push(...school.drawn[i]);
      t.write();
      t.head = -1;
    });
  };
  /** Everything as it stands when nothing moves */
  const lay = () => {
    const rng = mulberry32(900);
    const best = lesson === LESSONS.length - 1 && !air.made.length;
    crew.forEach((t, i) => {
      met.delete(t);
      t.fade = 0;
      t.mesh.visible = false;
      if (i < CREW) { flying[i] = null; gliders[i].visible = false; }
      if (i >= GUEST) return;
      const { start: s, seed } = i === 0 && best ? chosen! : setOut(i, rng);
      t.clear(new Flight(air, s.x, s.y, s.heading), mulberry32(seed));
      flyTo(t, 1e4, table());
      flying[i] = t;
      // The one we follow is well up its climb, and flying away from us, so that its wings can be seen
      let k = t.moments.findIndex((m) => m.z > 960);
      if (k < 0 || i) k = Math.floor(t.moments.length * [0.5, 0.8, 0.62, 0.9][i]);
      else {
        const seen = (j: number) => { const m = t.moments[j]; return Math.cos(m.heading - Math.PI / 2 - 0.55 * Math.sign(m.bank)); };
        for (let j = k; j < Math.min(t.moments.length, k + 100); j++) if (seen(j) > seen(k)) k = j;
      }
      t.head = (k / Math.max(1, t.moments.length - 1)) * t.flown;
      if (i === 0) settle(t, 1);
    });
  };
  /** After the camera has found its place */
  const showCalm = () => flying.forEach((t, i) => {
    if (!t) return;
    put(i, t, 1, i ? 0.6 : 1);
    t.show(i ? 0.035 : 0.05, i ? 40 : 60);
  });

  /** Seconds of flight in a second: slowly beside the glider, then quickly up most of the first climb, then calmly */
  const pace = () => {
    const quick = smooth((clock - TIMES.climb) / 3) * (1 - smooth((clock - TIMES.climb - 5) / 4));
    return mix(4.2, PACE, smooth((clock - TIMES.climb) / 3)) + 20 * quick;
  };
  const story = (dt: number) => {
    // One glider in still air
    if (!lone.flight) lone.clear(new Flight(STILL, -260, -1150, 1.2));
    if (clock < TIMES.blind + 3) {
      lone.head += dt * mix(2.2, 9, smooth((clock - 5.5) / 5));
      flyTo(lone, lone.head + 2, null);
      lone.fade = 1 - smooth((clock - TIMES.blind) / 3);
      const large = put(CREW, lone, 1 - smooth((clock - TIMES.blind) / 2));
      lone.show((HALF_SPAN / UNIT) * large, 40);
    } else { lone.mesh.visible = false; gliders[CREW].visible = false; }

    // Practice: each ribbon is drawn in a few seconds, and is soon gone
    practice.forEach((t, i) => {
      const early = i < school.first;
      const begin = early ? TIMES.blind + 0.9 * i : TIMES.practise + ((i - school.first) / (school.count - 1 - school.first)) * 5.8;
      const takes = early ? 4.4 : 2.7;
      t.head = t.flown * Math.max(0, (clock - begin) / takes);
      t.fade = (1 - smooth((clock - begin - takes) / (early ? 2.4 : 3))) * (1 - smooth((clock - TIMES.learned) / 1.6));
      t.show(0.062, 260);
    });

    if (clock < TIMES.learned - 1.7 || !chosen) return;
    // One learned flight, and after it as many as you like
    const quick = pace();
    const started = clock > TIMES.climb;
    // A new column: another glider sets out not far from it, and we go with that one, unless ours is in the new air already
    if (calling && clock - madeAt > 1.2) {
      calling = false;
      if (!flying[0] || met.get(flying[0])?.column !== air.made[air.made.length - 1]) {
        if (flying[0]) flying[GUEST] = flying[0];
        launch(0);
      }
    }
    flying.forEach((t, i) => {
      if (!t) {
        if (i === 0) launch(0, lesson === LESSONS.length - 1 && !started ? chosen! : undefined);
        else if (started && i < GUEST) launch(i);
        return;
      }
      const far = i > 0 && i !== GUEST;
      t.head += dt * quick;
      flyTo(t, t.head + 2, table());
      put(i, t, (far ? 0.8 : 1) * Math.min(1, t.head / 6) * (t.flight!.over ? Math.min(1, Math.max(0, (t.flown - t.head) / 10)) : 1), far ? 0.6 : 1);
      if (air.made.length) report(t);
      if (t.flight!.over && t.head >= t.flown) { flying[i] = null; gliders[i].visible = false; }
    });
    // Go with it, if it is not the one we follow already
    const found = finder ? flying.indexOf(finder) : -1;
    if (found > 0) [flying[0], flying[found]] = [flying[found], flying[0]];
    finder = null;
    crew.forEach((t) => {
      const far = flying.indexOf(t) > 0 && t !== flying[GUEST];
      if (!flying.includes(t)) {
        t.head += dt * quick;
        t.fade = clock - swept < 1.2 ? Math.max(0, t.fade - dt / 0.8) : t.fade * Math.exp(-dt / 7);
      }
      t.show(far ? 0.035 : mix(0.02, 0.05, smooth((clock - TIMES.climb - 1) / 6)), far ? 34 : 44);
    });
  };

  let laid = false;
  let shown = false;
  const buffer = new THREE.Vector2();
  const last = { eye: new THREE.Vector3(), aim: new THREE.Vector3() };
  stage.run((dt, time) => {
    clock = time;
    if (!school.ready) school.work(calm ? 30 : 5);
    prepare();
    if (calm && school.ready && !laid) { laid = true; lay(); }
    if (!shown && school.ready && (calm || clock > TIMES.over - 6)) {
      shown = true;
      panel.show();
      panel.mark(lesson);
      panel.tell(scored(LESSONS[lesson], school.gained[lesson]));
    }
    const ease = calm ? 1 : 1 - Math.exp(-dt * 6);
    turn.x += (turn.tx - turn.x) * ease;
    turn.y += (turn.ty - turn.y) * ease;
    if (!calm) {
      wide();
      story(dt);
      const first = 1 - smooth((clock - 4.5) / 8.5);
      const lead = flying[0];
      const second = smooth((clock - TIMES.learned + 1.6) / 2.6);
      const third = smooth((clock - TIMES.climb - 0.3) / 6);
      shared.uPixel.value = stage.rows / (2 * Math.tan((camera.fov * Math.PI) / 360));
      if (first > 0) {
        beside(lone, dt, ...((upright() ? [-0.85, 1.25, 0.36, 0.26] : [-0.62, 0.80, 0.27, 0.17]) as [number, number, number, number]));
        eye.lerp(closeEye, first);
        aim.lerp(closeAim, first);
      } else if (lead && second > 0) {
        if (third < 1) {
          beside(lead, dt, 0.35, upright() ? 1.7 : 1.15, 0.27, 0.23);
          eye.lerp(closeEye, second);
          aim.lerp(closeAim, second);
        }
        if (third > 0) {
          settle(lead, dt);
          eye.lerp(closeEye, third);
          aim.lerp(closeAim, third);
        }
        last.eye.copy(eye);
        last.aim.copy(aim);
      } else if (second > 0) { eye.copy(last.eye); aim.copy(last.aim); }
      wind.uAir.value += dt * (clock < TIMES.learned ? mix(9, 4, first) : pace());
      const rise = smooth((clock - TIMES.rise) / 3) * (1 - 0.75 * smooth((clock - TIMES.blind) / 3)) + 0.6 * smooth((clock - TIMES.climb) / 4);
      wind.uShow.value = Math.min(1, rise);
      if (clock > TIMES.over) {
        if (queue.length && clock - spoken > 4.5) { spoken = clock; say(queue.shift()!); }
        else if (!queue.length && clock - Math.max(touched, TIMES.over) > PATIENCE && clock - spoken > 13) {
          spoken = clock;
          say(about < ABOUT.length ? ABOUT[about] : INVITE);
          about = (about + 1) % (ABOUT.length + 1);
        }
      }
    } else {
      wind.uShow.value = 0.8;
      wind.uAir.value = 3000;
      shared.uPixel.value = stage.rows / (2 * Math.tan((camera.fov * Math.PI) / 360));
      if (laid && flying[0]) { settle(flying[0], 1); eye.copy(closeEye); aim.copy(closeAim); }
      else wide();
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    if (calm && laid) showCalm();
    renderer.getDrawingBufferSize(buffer);
    land.draw(calm ? 40 : clock, buffer.x, buffer.y);
  }, () => {
    camera.fov = 40;
    camera.updateProjectionMatrix();
  });

  const ray = new THREE.Raycaster();
  return {
    drag(dx, dy) {
      touched = clock;
      turn.tx = Math.max(-0.6, Math.min(0.6, turn.tx - dx * 0.002));
      turn.ty = Math.max(-0.08, Math.min(0.5, turn.ty + dy * 0.0016));
    },
    tap(x, y) {
      if (!calm && clock < TIMES.rule) return;
      touched = spoken = clock;
      queue = [];
      ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
      const { origin, direction } = ray.ray;
      const level = Math.hypot(direction.x, direction.z);
      const reach = Math.min(direction.y < -0.02 ? (origin.y - 1) / -direction.y : 1e3, 10 / level);
      const c: Column = { x: 0, y: 0, strength: 4.8, radius: 165, phase: 6.28 * chance() };
      c.x = Math.max(-1200, Math.min(1200, (origin.x + direction.x * reach) * UNIT));
      c.y = Math.max(-1000, Math.min(1600, -(origin.z + direction.z * reach) * UNIT));
      const slot = columns.length + (made++ % MADE_MOST);
      if (air.made.length === MADE_MOST) news.delete(air.made.shift()!);
      air.made.push(c);
      news.set(c, { found: false, kept: false, left: false });
      fill(slot, c, wind.uAir.value - (calm ? 600 : 50));
      specks.getAttribute('aColumn').needsUpdate = true;
      specks.getAttribute('aBorn').needsUpdate = true;
      say(MADE);
      madeAt = clock;
      calling = true;
      if (calm && laid) lay();
    },
    dispose() {
      panel.dispose();
      [...practice, ...crew, lone].forEach((t) => t.dispose());
      shape.dispose();
      land.dispose();
      stage.dispose();
    },
  };
}
