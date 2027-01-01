import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import type { Clause } from '@/lib/complexity/cnf';
import { blindSearch, checkRules, makePuzzle, MOST_BLIND, smartSearch, type StormSearch } from '@/lib/complexity/storm';
import { stormShape, type StormShape } from '@/lib/complexity/storm-shape';
import { atOnce, channelsOf, createLines, inOrder, routeTo, sideBySide, spark, type Lines, type Times } from './lines';
import { createPanel, QUESTIONS, RATES } from './panel';
import { SCENE_FRAGMENT, SCENE_VERTEX, STAND, TOP } from './shaders';
import { createSky, GAP } from './sky';
import { ABOUT_SMART, aboutRules, aboutStep, CHECKING, checked, INVITE, keptBy, LARGE, NOTHING, outcome, SEARCHING, size as sizeWords, SMALL, STILL, ticking, TIMES, TOO_LARGE, verdict } from './words';

/** How bright the path stays after the stroke, when the stroke itself is 1 */
const REST = 0.48;
/**
 * Bright flashes can harm people with photosensitive epilepsy. There is never more than one in this
 * many seconds, however often a visitor asks for a new search: an answer found sooner lights up slowly,
 * to the resting brightness and no further. With reduced motion there is none at all.
 */
const BETWEEN_FLASHES = 9;
const EYE = 0.105;
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));

interface Show {
  search: StormSearch;
  shape: StormShape;
  times: Times;
  lines: Lines;
  seed: number;
  clock: number;
  /** When the answer lit up, on the clock of the room, and how */
  struck: { at: number; how: Strike } | null;
  over: boolean;
  seen: number;
}
type Strike = 'flash' | 'slow' | 'faint';

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, { calm, bloom: { strength: 0.26, radius: 0.6, threshold: 0.7 }, sharpness: { max: 1.5, min: 0.7 }, glow: 0.4 });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const tall = () => size.w / size.h < 0.8;
  renderer.setClearColor(0x000000, 1);

  const sky = createSky(renderer, small, calm);
  const layers = { upright: new THREE.Scene(), mirrored: new THREE.Scene(), soft: new THREE.Scene() };
  const picture = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const [bolt, mirror] = [picture(), picture()];
  // Smaller and smaller copies of this one serve as its blur
  const soft = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const unproject = { value: new THREE.Matrix4() };
  const view = {
    uUnproject: unproject, uOld: { value: sky.old }, uNew: { value: sky.fresh }, uBolt: { value: bolt.texture }, uMirror: { value: mirror.texture }, uSoft: { value: soft.texture }, uSea: { value: 0.25 }, uGap: { value: small ? GAP.small : GAP.large }, uNoise: { value: sky.noise },
    uBlend: { value: 0 }, uTime: { value: 0 }, uLit: { value: 0 }, uGloom: { value: 1 }, uHigh: { value: 1000 }, uLight: { value: -0.2 }, uStrike: { value: new THREE.Vector2(0, STAND) },
  };
  scene.add(screenFiller(new THREE.ShaderMaterial({ vertexShader: SCENE_VERTEX, fragmentShader: SCENE_FRAGMENT, uniforms: view, depthTest: false, depthWrite: false })));

  // ---- searches
  const wide = container.clientWidth / container.clientHeight < 0.8 ? 2.3 : 4.7;
  const rig = (search: StormSearch, times: Times, seed: number): Show => {
    const shape = stormShape(search, TOP, wide, seed);
    const lines = createLines(layers, channelsOf(search, shape, times, seed));
    return { search, shape, times, lines, seed, clock: 0, struck: null, over: false, seen: 0 };
  };
  const puzzle = { questions: LARGE.questions, rate: RATES.indexOf(LARGE.rules), seed: LARGE.seed, first: LARGE.first, blind: false };
  let slow = false;
  let show: Show | null = null;
  let leaving: Show[] = [];
  const bring = (next: Show) => {
    if (show) leaving.push(show);
    if (calm) { for (const old of leaving) old.lines.dispose(); leaving = []; }
    show = next;
    unpick();
    checking = null;
  };
  const large = () => smartSearch(makePuzzle(LARGE.questions, LARGE.rules, LARGE.seed), LARGE.first);
  const lit = { sky: 0, line: 0, front: 0, gloom: 1, hush: 0 };
  let clock = 0;
  let flashed = -Infinity;
  const strike = (how?: Strike) => {
    if (!show || show.struck) return;
    const kind = how ?? (clock - flashed > BETWEEN_FLASHES ? 'flash' : 'slow');
    if (kind === 'flash') flashed = clock;
    show.struck = { at: clock, how: kind };
  };

  // ---- a channel that was touched, and the light that runs along the path when the answer is checked
  const FUCHSIA = new THREE.Vector3(1.0, 0.30, 0.92);
  let picked: { step: number; lines: Lines } | null = null;
  const dot = createLines(layers, spark());
  dot.uniforms.uCeiling.value = TOP + 1;
  dot.uniforms.uTint.value.set(2.0, 0.62, 1.8);
  dot.uniforms.uSeen.value = 0;
  const unpick = () => { picked?.lines.dispose(); picked = null; };
  const pick = (step: number) => {
    unpick();
    if (!show) return;
    picked = { step, lines: createLines(layers, routeTo(show.search, show.shape, step, show.seed)) };
    picked.lines.uniforms.uTint.value.copy(FUCHSIA);
    say(aboutStep(show.search, step));
  };
  let checking: { rules: { rule: Clause; question: number; step: number }[]; time: number } | null = null;

  let over = calm;
  // While it searches, the button must not give away whether there is an answer
  const settle = () => panel.set(puzzle.questions, puzzle.rate, puzzle.blind, slow, !show?.over || !!show.search.answer);
  /** Look for an answer to the puzzle that the sliders describe */
  const run = () => {
    const rules = makePuzzle(puzzle.questions, RATES[puzzle.rate], puzzle.seed);
    const search = puzzle.blind ? blindSearch(rules) : smartSearch(rules, puzzle.first);
    const k = slow ? 3 : 1;
    const times = calm ? atOnce(search) : puzzle.blind ? sideBySide(search, 0, 0, 0.5 * k) : inOrder(search, k * clamp(1.4 + 0.75 * Math.log(search.channels), 1.8, 7));
    bring(rig(search, times, puzzle.seed));
    if (calm) finishShow();
    settle();
  };
  const finishShow = () => {
    if (!show || show.over) return;
    show.over = true;
    if (show.search.answer) strike();
    if (over) { settle(); say(verdict(show.search)); }
  };
  const fresh = () => { puzzle.seed = 1 + Math.floor(Math.random() * 1e6); puzzle.first = puzzle.seed; };
  const leave = () => {
    if (over) return;
    over = true;
    panel.show();
    // Whoever does not wait for the end finds the last storm of the opening
    if (!show || show.search.puzzle.n !== LARGE.questions) { puzzle.blind = false; run(); }
    settle();
  };
  const choose = (blind: boolean) => {
    leave();
    if (blind === puzzle.blind) { run(); return; }
    puzzle.blind = blind;
    const before = puzzle.questions;
    if (blind) puzzle.questions = Math.min(before, MOST_BLIND);
    run();
    say(!blind ? ABOUT_SMART : before > MOST_BLIND ? TOO_LARGE(before, MOST_BLIND) : verdictSoon);
  };
  const verdictSoon = 'A blind search follows every channel to the end, and looks at the rules only there.';
  const check = () => {
    leave();
    if (!show) return;
    if (!show.over) { show.clock = show.times.finish; finishShow(); }
    if (!show.search.answer) { say(NOTHING); return; }
    unpick();
    // From the cloud to the sea, so that the light runs down the path once instead of leaping about
    const { steps, path, puzzle: { clauses } } = show.search;
    const rules = checkRules(show.search).map((question, k) => ({ rule: clauses[k], question, step: path!.find((i) => steps[i].question === question)! }));
    checking = { rules: rules.sort((a, b) => steps[a.step].level - steps[b.step].level), time: 0 };
    say(CHECKING);
    if (calm) { checking = null; say(checked(show.search.puzzle.clauses.length)); }
  };
  const ask = (n: number) => { leave(); puzzle.questions = clamp(n, QUESTIONS[0], puzzle.blind ? MOST_BLIND : QUESTIONS[1]); fresh(); run(); say(`${puzzle.questions} yes-or-no questions have ${sizeWords(puzzle.questions)}.`); };
  const rate = (index: number) => { leave(); puzzle.rate = clamp(index, 0, RATES.length - 1); fresh(); run(); say(aboutRules(RATES[puzzle.rate])); };
  const again = () => { leave(); fresh(); run(); say(INVITE); };
  const dawdle = () => { leave(); slow = !slow; run(); };
  const panel = createPanel(container, small, { blind: choose, slow: dawdle, check, again, questions: ask, rules: rate });

  // ---- the opening
  const smallPuzzle = makePuzzle(SMALL.questions, SMALL.rules, SMALL.seed);
  let ready: Show | null = null;
  const acts: [number, () => void][] = [
    [TIMES.puzzle + 0.2, () => {
      const search = blindSearch(smallPuzzle);
      bring(rig(search, sideBySide(search, 0.72, TIMES.blind - TIMES.puzzle, 0.62), 5));
      panel.tell();
    }],
    [TIMES.smart, () => { const search = smartSearch(smallPuzzle, SMALL.first); bring(rig(search, inOrder(search, 3.0), 5)); }],
    [TIMES.large, () => { if (ready) { bring(ready); ready = null; } }],
    [TIMES.strike, () => { strike(); }],
  ];
  if (calm) { run(); panel.show(); say(STILL); }
  else {
    const search = large();
    // It ends a moment before the stroke, and then there is silence
    const times = inOrder(search, TIMES.strike - TIMES.large - 1.3);
    ready = rig(search, times, LARGE.seed);
    ready.lines.uniforms.uSeen.value = 0;
  }

  // ---- the eye
  const hand = { yaw: 0, pitch: 0 };
  const turn = { yaw: 0, pitch: 0 };
  const p = new THREE.Vector3();
  const look = (dt: number) => {
    const ease = calm ? 1 : 1 - Math.exp(-dt * 6);
    turn.yaw += (hand.yaw - turn.yaw) * ease;
    turn.pitch += (hand.pitch - turn.pitch) * ease;
    const narrow = tall();
    const half = narrow ? 0.52 : 0.325 * Math.max(1, 1.5 / (size.w / size.h));
    const horizon = narrow ? 0.585 : 0.745;
    camera.fov = 2 * Math.atan(half) * 180 / Math.PI;
    camera.near = 0.05;
    camera.position.set(0, EYE, 0);
    const sway = calm ? 0 : 0.006 * Math.sin(clock * 0.07);
    camera.rotation.set(Math.atan((horizon - 0.5) * 2 * half) + turn.pitch, turn.yaw + sway, 0, 'YXZ');
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    p.set(0, EYE, -50).project(camera);
    view.uSea.value = p.y * 0.5 + 0.5;
    view.uHigh.value = stage.rows / (2 * half);
    view.uLight.value = narrow ? -0.125 : -0.305;
  };
  /** How far the lightning itself turns when the view does, so that its depth can be seen */
  const swing = () => turn.yaw * 1.6;
  const seenAt = (x: number, y: number, z: number) => {
    const [c, s] = [Math.cos(swing()), Math.sin(swing())];
    p.set(c * x + s * z, y, -s * x + c * z + STAND).project(camera);
    return { x: (p.x + 1) * 0.5 * size.w, y: (1 - p.y) * 0.5 * size.h };
  };
  const stepAt = ({ shape }: Show, i: number) => seenAt(shape.x[i], shape.y[i], shape.z[i]);

  const nearest = (x: number, y: number): number => {
    if (!show) return -1;
    let [best, found] = [46, -1];
    for (let i = 1; i < show.search.steps.length; i++) {
      if (show.times.end[i] > show.clock || show.shape.y[i] > TOP * 0.86) continue;
      const s = stepAt(show, i);
      const d = Math.hypot(s.x - x, s.y - y) - (show.search.steps[i].broken >= 0 ? 7 : 0);
      if (d < best) [best, found] = [d, i];
    }
    return found;
  };
  let byKey = false;
  let visited = 0;
  /** With the keyboard: the next of the channels that ended, from left to right */
  const nextDead = () => {
    if (!show) return;
    const { search, shape } = show;
    const dead = search.steps.flatMap((s, i) => (s.broken >= 0 ? [i] : [])).sort((a, b) => shape.ends[search.steps[b].parent] - shape.ends[search.steps[a].parent] || shape.x[a] - shape.x[b]);
    if (!dead.length) { say(verdict(search)); return; }
    visited = (visited + 1) % dead.length;
    pick(dead[(visited * 37) % dead.length]);
  };

  const keys = (e: KeyboardEvent) => {
    byKey = true;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const act: Record<string, () => void> = {
      n: again, c: check, b: () => choose(true), s: () => choose(false), l: dawdle,
      '+': () => ask(puzzle.questions + 1), '=': () => ask(puzzle.questions + 1), '-': () => ask(puzzle.questions - 1),
      '.': () => rate(puzzle.rate + 1), ',': () => rate(puzzle.rate - 1),
      escape: () => {
        leave();
        hand.yaw = hand.pitch = 0;
        slow = false;
        Object.assign(puzzle, { questions: LARGE.questions, rate: RATES.indexOf(LARGE.rules), seed: LARGE.seed, first: LARGE.first, blind: false });
        run();
        say(INVITE);
      },
    };
    if (act[key]) { e.preventDefault(); act[key](); }
  };
  const byHand = () => { byKey = false; };
  container.addEventListener('keydown', keys, true);
  container.addEventListener('pointerdown', byHand, true);

  // ---- light
  const shine = (dt: number) => {
    let [line, above, front] = [0, 0, 0];
    if (show?.struck) {
      const age = calm ? 99 : clock - show.struck.at;
      if (show.struck.how === 'flash') {
        // It rises for two thirds of a second and then fades for several
        above = line = (REST + (1 - REST) * Math.exp(-Math.max(0, age - 0.75) / 1.5)) * smooth(age / 0.72);
        front = smooth(age / 0.62);
      } else {
        const k = smooth(age / 1.9);
        [line, above, front] = show.struck.how === 'faint' ? [0.26 * k, 0.05 * k, k] : [REST * k, REST * k, k];
      }
    }
    if (calm) { lit.sky = lit.line = above; lit.front = front; } else {
      lit.sky = above > lit.sky ? above : Math.max(above, lit.sky - dt * 0.55);
      [lit.line, lit.front] = [line, front];
    }
    const searching = show && !show.over;
    const gloom = show?.over && !show.struck && show.search.outcome !== 'found' ? 0.42 : searching && show!.search.channels > 200 ? 0.80 : 1;
    lit.gloom += (gloom - lit.gloom) * (calm ? 1 : 1 - Math.exp(-dt * 0.9));
  };
  /** The resting light breathes, slowly and by very little */
  const breath = () => (calm ? 1 : 1 + 0.05 * Math.sin(clock * 0.55));

  const feed = (lines: Lines, at: number) => {
    const u = lines.uniforms;
    u.uClock.value = at;
    u.uTurn.value = swing();
    u.uView.value.set(bolt.width, bolt.height);
    u.uPixel.value = (stage.rows / size.h) * clamp(size.h / 900, 0.85, 1.3);
    lines.water.uView.value.set(mirror.width, mirror.height);
    lines.water.uPixel.value = u.uPixel.value * 0.5;
    lines.soft.uView.value.set(soft.width, soft.height);
    lines.soft.uPixel.value = u.uPixel.value * 0.25;
  };
  const resized = () => {
    const [w, h] = [Math.round(stage.rows * size.w / size.h), Math.round(stage.rows)];
    bolt.setSize(w, h);
    soft.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    mirror.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
  };

  let act = 0;
  stage.run((dt, time) => {
    if (bolt.height !== Math.round(stage.rows)) resized();
    clock = time;
    if (!over) {
      while (act < acts.length && clock >= acts[act][0]) acts[act++][1]();
      if (clock >= TIMES.over) { over = true; panel.show(); settle(); }
    }
    sky.step(dt);
    Object.assign(view.uOld, { value: sky.old });
    Object.assign(view.uNew, { value: sky.fresh });
    view.uBlend.value = sky.blend;
    view.uTime.value = calm ? 31 : time;
    look(dt);

    if (show) {
      show.clock += dt;
      show.seen = calm ? 1 : Math.min(1, show.seen + dt / 0.5);
      if (!show.over && show.clock >= show.times.finish + (over ? 0.35 : 0)) {
        if (over) finishShow();
        else {
          show.over = true;
          // In the opening only the large puzzle ends in a real stroke, and its moment is set above
          if (show.search.puzzle.n === SMALL.questions) strike('faint');
        }
      }
    }
    shine(dt);
    view.uLit.value = lit.sky * breath();
    view.uGloom.value = lit.gloom * (calm ? 1 : smooth(sky.shown));

    for (const old of leaving) {
      old.seen -= dt / 0.9;
      old.clock += dt;
      feed(old.lines, old.clock);
      old.lines.uniforms.uSeen.value = smooth(old.seen);
      if (old.seen <= 0) old.lines.dispose();
    }
    leaving = leaving.filter((old) => old.seen > 0);
    if (show) {
      const { lines, times, search } = show;
      feed(lines, show.clock);
      const u = lines.uniforms;
      // The path steps back a little while the point of light runs along it
      lit.hush += ((checking ? 1 : 0) - lit.hush) * (calm ? 1 : 1 - Math.exp(-dt * 2));
      const light = lit.line * breath() * (1 - 0.5 * lit.hush);
      u.uSeen.value = show.seen;
      u.uGlow.value = light;
      u.uLit.value = light;
      u.uFront.value = lit.front;
      // On a phone the lightning begins lower in the cloud, clear of the caption. The blind search forks at once, so its top must show.
      u.uCeiling.value = TOP + (search.blind ? 0.12 : small ? -0.16 : -0.02);
      u.uThick.value = (search.steps.length < 700 ? 1.35 : 1) * (small ? 0.9 : 1);
      u.uGhost.value = show.over ? 0.36 + 0.54 * smooth(lit.line * 3) : 0.26;
      // Long after the search, a faint glimmer goes over the channels again in the order in which they were tried
      if (show.over && !calm && times.finish > 0) u.uSweep.value = ((show.clock - times.finish - 9) * 0.3) % (times.finish + 3);
      const foot = show.shape.spine[show.shape.spine.length - 1];
      const [c, s] = [Math.cos(swing()), Math.sin(swing())];
      view.uStrike.value.set(c * show.shape.x[foot] + s * show.shape.z[foot], -s * show.shape.x[foot] + c * show.shape.z[foot] + STAND);

      // ---- words in the picture
      let [first, second] = [sizeWords(search.puzzle.n), show.over ? outcome(search) : SEARCHING];
      if (!over && search.blind) {
        const level = clamp(Math.floor((show.clock - (TIMES.blind - TIMES.puzzle)) / 0.62 + 1), 0, search.puzzle.n);
        second = level < 1 ? 'One channel' : `${2 ** level} channels`;
      }
      first = `${search.puzzle.n} questions, ${search.puzzle.clauses.length} rules. ${first}`;
      if (checking) {
        checking.time += dt;
        const e = checking.time;
        const all = checking.rules.length;
        const k = Math.min(all - 1, Math.floor(e < 6 ? e / 1.2 : 5 + (e - 6) * 2 + (e - 6) ** 2 * 3.5));
        const { rule, question, step: at } = checking.rules[k];
        [first, second] = [ticking(k + 1, all), keptBy(rule, question)];
        const goal = p.set(show.shape.x[at], show.shape.y[at], show.shape.z[at]);
        const place = dot.place;
        place.lerp(goal, 1 - Math.exp(-dt * 7));
        dot.uniforms.uSeen.value = Math.min(1, dot.uniforms.uSeen.value + dt * 3);
        if (k === all - 1 && e > 1.2) { checking = null; say(checked(all)); }
      } else dot.uniforms.uSeen.value = calm ? 0 : Math.max(0, dot.uniforms.uSeen.value - dt * 1.5);
      panel.read(first, second);
    }
    feed(dot, 0);
    dot.uniforms.uThick.value = 4.5;
    if (picked) feed(picked.lines, 0);

    // ---- names of the questions: along the first channel of the opening, or at the fork that was touched
    for (let i = 0; i < panel.marks; i++) {
      let [words, step, seen] = ['', -1, 0];
      if (!over && show?.search.blind) {
        step = show.search.path![0];
        for (let k = 0; k <= i; k++) step = show.search.steps[step]?.kids[0] ?? -1;
        if (step > 0) {
          words = `${show.search.steps[step].question} yes`;
          seen = smooth((show.clock - show.times.end[step]) / 0.3) * (1 - smooth((show.clock - 6.9) / 0.6));
        }
      } else if (picked && show && i === 0) {
        step = picked.step;
        words = `${show.search.steps[step].question} ${show.search.steps[step].yes ? 'yes' : 'no'}`;
        seen = 1;
      }
      if (step <= 0 || !show) { panel.mark(i, '', 0, 0, 0); continue; }
      const at = stepAt(show, step);
      panel.mark(i, words, at.x, at.y, seen, !!picked && at.x > size.w * 0.8);
    }

    renderer.setRenderTarget(bolt);
    renderer.clear();
    renderer.render(layers.upright, camera);
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(layers.mirrored, camera);
    renderer.setRenderTarget(soft);
    renderer.clear();
    renderer.render(layers.soft, camera);
    renderer.setRenderTarget(null);
  }, resized);

  return {
    drag(dx, dy) {
      hand.yaw = clamp(hand.yaw + dx * 0.0011, -0.24, 0.30);
      hand.pitch = clamp(hand.pitch + dy * 0.0006, -0.05, 0.13);
    },
    tap(x, y) {
      leave();
      if (byKey) { nextDead(); return; }
      const step = nearest(x, y);
      if (step > 0) pick(step);
      else { unpick(); say(INVITE); }
    },
    dispose() {
      container.removeEventListener('keydown', keys, true);
      container.removeEventListener('pointerdown', byHand, true);
      panel.dispose();
      for (const old of [...leaving, ...(show ? [show] : []), ...(ready ? [ready] : [])]) old.lines.dispose();
      unpick();
      dot.dispose();
      sky.dispose();
      bolt.dispose();
      mirror.dispose();
      soft.dispose();
      stage.dispose();
    },
  };
}
