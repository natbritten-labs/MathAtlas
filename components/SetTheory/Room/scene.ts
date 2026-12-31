import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { gateNumbered, nameOf, numberOf, RATIO, type Gate } from '@/lib/set-theory/gates';
import { createPanel, type Press } from './panel';
import { FOOT, frameAt, LOG, LONG, onPath, ROW, rowsAfter, scaleAt, SLOPE, TURN } from './path';
import { createPlace, lampPlace, SUMMIT_TOP, wOf } from './place';
import { GREAT, POST } from './solids';
import { CLOSER, INVITE, NOTE, ON_PATH, ON_PATH_TOUCH, PAIRING, SUMMIT, tellGate, tellPairs, TIMES } from './words';

const DEGREE = Math.PI / 180;
/** The last light, as an angle round the mountain */
const BAND = 203 * DEGREE;
const EYE = 1.62;

interface Pose { eye: THREE.Vector3; aim: THREE.Vector3; fov: number; drop: number; haze: number }

/** A smooth line through [second, value] that never overshoots */
function glide(keys: [number, number][], clock: number): number {
  const i = keys.findIndex(([at]) => at > clock);
  if (i < 0) return keys[keys.length - 1][1];
  if (i === 0) return keys[0][1];
  const slope = (k: number) => (keys[k + 1][1] - keys[k][1]) / (keys[k + 1][0] - keys[k][0]);
  const speed = (k: number) => {
    if (k <= 0 || k >= keys.length - 1) return 0;
    const [a, b] = [slope(k - 1), slope(k)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const span = keys[i][0] - keys[i - 1][0];
  const s = (clock - keys[i - 1][0]) / span;
  const [s2, s3] = [s * s, s * s * s];
  return (2 * s3 - 3 * s2 + 1) * keys[i - 1][1] + (s3 - 2 * s2 + s) * span * speed(i - 1) + (3 * s2 - 2 * s3) * keys[i][1] + (s3 - s2) * span * speed(i);
}

/** Metres walked from gate 0, during the opening */
const WALK: [number, number][] = [[0, -5.5], [4, 3], [TIMES.crowd, 16], [10.8, 48], [14, 80], [16.9, ROW - 0.6], [19.2, ROW + 7.2], [TIMES.on - 0.2, ROW + 7.8], [TIMES.rise, ROW + 46], [TIMES.rise + 5, ROW + 62]];
/** How far the eye has turned to look back, from 0 to 1 */
const BACK: [number, number][] = [[18.0, 0], [19.9, 1], [TIMES.on - 1, 1], [TIMES.on + 0.8, 0]];
const RISING: [number, number][] = [[TIMES.rise - 0.4, 0], [TIMES.rise + 7.6, 1]];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > 1.1 * container.clientWidth;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, { calm, bloom: { strength: 0.16, radius: 0.45, threshold: 0.8 }, sharpness: { max: small ? 2 : 1.5, min: 0.7 }, samples: 4, glow: 0.15 });
  if (!stage) return null;
  const { camera, scene, size, renderer } = stage;
  const place = createPlace(scene, small);
  const { uniforms } = place;

  // ---- state
  let clock = 0;
  let over = calm;
  let view: 'path' | 'mountain' = 'mountain';
  /** Rows left behind. The world is always drawn as if this were none. */
  let first = 0;
  /** How many rows closer the visitor has come to the summit, and wants to come */
  let zoom = 0;
  let closer = 0;
  let holding: -1 | 0 | 1 = 0;
  let held = 0; // for how many seconds
  /** Metres into the present row, and how many more to go at a run */
  let metres = 12.5;
  let ahead = 0;
  let pace = 0;
  const hand = { yaw: 0, pitch: 0, spin: 0 };
  /** 0 on the path, 1 above the mountain */
  let high = 1;
  let paired: { from: number; seen: number } | null = null;
  let picked: { gate: Gate | 'summit'; until: number } | null = null;
  let pointed: Gate | 'summit' | null = null;
  let touched = -1e3;

  const summit = new THREE.Vector3(0, SUMMIT_TOP, 0);
  const rebase = (to: number) => {
    first = to;
    uniforms.uFirst.value = -first;
    const turned = first * TURN;
    // The sky and the light stay where they are while the numbers move on
    uniforms.uBand.value.set(Math.cos(BAND - turned), -Math.sin(BAND - turned));
    uniforms.uTurned.value.set(Math.cos(turned), -Math.sin(turned));
    place.from(first);
    summit.y = SUMMIT_TOP * scaleAt(-Math.min(first, 80));
  };
  rebase(0);

  // ---- where the eye is
  const walkPose = (m: number, back: number, yaw: number, pitch: number): Pose => {
    const w = rowsAfter(m);
    const scale = scaleAt(w);
    const eye = onPath(w);
    eye.y += EYE * scale;
    const { ahead: way } = frameAt(w);
    const { ahead: soon } = frameAt(rowsAfter(m + 7));
    const turn = Math.PI * back;
    const aim = way.clone().lerp(soon, 1 - back).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -turn - yaw);
    // Half way round, look down over the valley and its mist
    aim.y = 0.06 + 0.09 * back - 0.36 * Math.sin(turn) + pitch;
    return { eye, aim: aim.multiplyScalar(10 * scale).add(eye), fov: tall ? 62 : 50, drop: tall ? 0.10 : 0.16, haze: 0.021 };
  };
  const [rest, far] = tall ? [{ round: 22 * DEGREE, up: 7.6 * DEGREE }, 430] : [{ round: 22 * DEGREE, up: 8.4 * DEGREE }, 270];
  const orbitPose = (yaw: number, pitch: number, scale: number): Pose => {
    const up = Math.min(70 * DEGREE, Math.max(3 * DEGREE, rest.up + pitch));
    const round = rest.round - first * TURN + yaw;
    const aim = new THREE.Vector3(0, tall ? -48 : -37, 0).multiplyScalar(scale);
    const eye = new THREE.Vector3(Math.cos(up) * Math.cos(round), Math.sin(up), -Math.cos(up) * Math.sin(round)).multiplyScalar(far * scale).add(aim);
    return { eye, aim, fov: tall ? 40 : 46, drop: 0.07, haze: tall ? 0.0004 : 0.0006 };
  };
  /** From the walk to the view from above, round the mountain and never through it. `on` is where the walker is. */
  const between = (a: Pose, b: Pose, s: number, on: number): Pose => {
    if (s <= 0) return a;
    if (s >= 1) return b;
    const angle = (v: THREE.Vector3) => Math.atan2(-v.z, v.x);
    const [r0, r1] = [Math.hypot(a.eye.x, a.eye.z), Math.hypot(b.eye.x, b.eye.z)];
    let swing = angle(b.eye) - angle(a.eye);
    swing -= 2 * Math.PI * Math.round(swing / (2 * Math.PI));
    const [out, lift, turn] = [smooth(s * 1.1 - 0.1), smooth(s * 1.25), smooth(s * 1.05 - 0.05)];
    const round = angle(a.eye) + swing * turn;
    const r = r0 * Math.pow(r1 / r0, out);
    const eye = new THREE.Vector3(r * Math.cos(round), a.eye.y + (b.eye.y - a.eye.y) * lift, -r * Math.sin(round));
    const mix = (x: number, y: number) => x + (y - x) * s;
    // Keep an eye on the gates ahead, and only then look up to the summit
    const goal = onPath(rowsAfter(on + 13)).lerp(b.aim, smooth(s * 1.5 - 0.3));
    const way = a.aim.clone().sub(a.eye).normalize().lerp(goal.sub(eye).normalize(), smooth(s * 7)).normalize();
    return { eye, aim: eye.clone().add(way), fov: mix(a.fov, b.fov), drop: mix(a.drop, b.drop), haze: a.haze * Math.pow(b.haze / a.haze, smooth(s * 1.2)) };
  };

  // ---- the controls
  const ready = () => {
    touched = clock;
    if (over) return;
    over = true;
    view = 'mountain';
    if (high < 0.5) {
      view = 'path';
      const w = rowsAfter(glide(WALK, clock));
      const row = Math.max(0, Math.floor(w));
      if (row) rebase(row);
      metres = LONG * (1 - scaleAt(w - row));
    }
    paired = null;
  };
  const press = (which: Press) => {
    ready();
    picked = null;
    told = 0;
    if (which === 'view') {
      hand.yaw = hand.pitch = 0;
      if (view === 'mountain') {
        view = 'path';
        zoom = closer = first;
        metres = 12.5;
        ahead = pace = 0;
        paired = null;
        say(tall ? ON_PATH_TOUCH : ON_PATH);
      } else { view = 'mountain'; zoom = closer = first; say(INVITE); }
      if (calm) high = view === 'path' ? 0 : 1;
    } else if (which === 'pairs') {
      closer = 0;
      if (calm) zoom = 0;
      paired = { from: clock + (zoom > 0.5 ? 2 : 0.3), seen: calm ? 465 : 0 };
      say(PAIRING);
    } else if (view === 'path') {
      if (which === 'near') {
        ahead = ROW + 7 - metres;
        if (metres > ROW - 3) ahead += ROW * RATIO;
        if (calm) { step(ahead); ahead = 0; }
      }
    } else {
      // Where a long hold has let go, it stays
      if (held <= 0.3) closer = Math.max(0, Math.round(closer) + (which === 'near' ? 5 : -5));
      held = 0;
      paired = null;
      if (calm) zoom = closer;
      say(which === 'near' ? CLOSER : INVITE);
    }
  };
  const panel = createPanel(container, tall, NOTE, { press, hold(way) { if (way) { ready(); held = 0; picked = null; paired = null; } holding = view === 'mountain' ? way : 0; } });
  if (calm) panel.showButtons();

  /** Walk this far. After each row the eye is put back by one row, and the numbers go on. */
  function step(far_: number) {
    metres += far_;
    if (metres > ROW + 14) {
      const w = rowsAfter(metres);
      rebase(first + 1);
      metres = LONG * (1 - scaleAt(w - 1));
    } else if (metres < 4 && first > 0) {
      const w = rowsAfter(metres);
      rebase(first - 1);
      metres = LONG * (1 - scaleAt(w + 1));
    }
    metres = Math.max(first ? -1e3 : -6, metres);
  }

  // ---- places on the screen
  const p = new THREE.Vector3();
  const screen = (at: THREE.Vector3) => {
    p.copy(at).project(camera);
    return { x: (p.x + 1) * 0.5 * size.w, y: (1 - p.y) * 0.5 * size.h, ahead: p.z < 1 };
  };
  /** Whether the mountain itself hides a place on it, 0 to 1 */
  const facing = (at: THREE.Vector3) => {
    const out = new THREE.Vector3(at.x, Math.hypot(at.x, at.z) / SLOPE, at.z).normalize();
    return smooth(p.copy(camera.position).sub(at).normalize().dot(out) * 9 + 0.2);
  };
  const ray = new THREE.Raycaster();
  const gateAt = (x: number, y: number): Gate | 'summit' | null => {
    if (high < 0.5) {
      // Follow the line of sight from gate to gate until it meets wood
      ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
      const { origin: o, direction: d } = ray.ray;
      let best: { t: number; gate: Gate } | null = null;
      for (const row of [-1, 0, 1]) for (let k = 0; k < 70; k++) {
        if (row + first < 0) break;
        const great = k === 0 && row + first > 0;
        const w = wOf(row, k);
        const foot = onPath(w);
        const { ahead: way, out } = frameAt(w);
        const across = way.dot(d);
        if (Math.abs(across) < 1e-4) continue;
        const t = way.dot(foot.clone().sub(o)) / across;
        if (t < 0.3 || (best && t > best.t)) continue;
        const hit = o.clone().addScaledVector(d, t).sub(foot).divideScalar(scaleAt(row) * (great ? GREAT : 1));
        const [side, up] = [Math.abs(hit.dot(out)), hit.y];
        const slack = 0.1;
        const post = Math.abs(side - POST) < 0.16 + slack && up > -0.1 && up < 3.3;
        const beam = side < 2.1 && up > 2.0 && up < 3.45;
        if (post || beam) best = { t, gate: { row: row + first, step: k } };
      }
      return best && best.t < 75 ? best.gate : null;
    }
    let best: { score: number; gate: Gate | 'summit' } | null = null;
    // `over` and `under` are how far the gate and its sign reach above and below that place
    const consider = (at: THREE.Vector3, gate: Gate | 'summit', favour: number, over_: number, under: number) => {
      const s = screen(at);
      const score = Math.hypot(s.x - x, Math.max(0, s.y - over_ - y, y - s.y - under)) - favour;
      if (s.ahead && score < 20 && (!best || score < best.score) && (gate === 'summit' || facing(at) > 0.4)) best = { score, gate };
    };
    const base = Math.max(0, first - 9);
    for (let row = base; row < first + 20; row++) for (let k = 0; k < 40; k++) consider(lampPlace(row - first, k, k === 0 && row > 0), { row, step: k }, k ? -0.12 * k : 9, k ? 0 : 26, 0);
    if (first < 40) consider(summit, 'summit', 4, 34, screen(p.set(0, 0, 0).clone()).y - screen(summit).y);
    return best ? (best as { gate: Gate | 'summit' }).gate : null;
  };

  // A tap without a pointer comes from the keyboard. Each names the next gate ahead, or the next great gate.
  let pressed = false;
  let told = 0;
  const down = () => { pressed = true; };
  container.addEventListener('pointerdown', down, true);
  const nextGate = (): Gate | 'summit' => {
    if (high >= 0.5) return told++ % 7 === 6 && first < 40 ? 'summit' : { row: first + ((told - 1) % 7), step: 0 };
    const gone = Math.max(0, metres) / ROW;
    if (gone >= 1) return { row: first + 1, step: 1 + (told++ % 6) };
    return { row: first, step: Math.min(39, Math.ceil(Math.log(1 - gone) / Math.log(RATIO) + 0.02) + (told++ % 6)) };
  };

  const ease = (dt: number, rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
  let warm = false;
  const WARM = 'rgb(255 214 160)';
  const JADE = 'rgb(190 246 228)';

  stage.run((dt, time) => {
    clock = time;
    if (!over && clock >= TIMES.over) { over = true; view = 'mountain'; }

    // ---- moving
    hand.yaw += hand.spin * dt;
    hand.spin *= Math.exp(-dt * 2.6);
    if (over) {
      if (view === 'mountain') {
        if (holding) { held += dt; if (held > 0.3) closer = Math.max(0, closer + holding * dt * 5); }
        zoom += (closer - zoom) * ease(dt, 1.7);
        if (Math.abs(closer - zoom) < 1e-3) zoom = closer;
        const to = Math.floor(zoom + 1e-6);
        if (to !== first) rebase(to);
      } else {
        // A slow stroll, unless asked to go on to the next great gate
        const wanted = ahead > 0 ? Math.min(12, 0.7 + ahead * 0.75) : calm ? 0 : clock - touched > 5 ? 0.75 : 0;
        pace += (wanted - pace) * ease(dt, 1.6);
        const go = calm ? 0 : pace * dt;
        ahead = Math.max(0, ahead - go);
        if (go) step(go);
      }
      const to = view === 'mountain' ? 1 : 0;
      high = calm ? to : high + Math.sign(to - high) * Math.min(Math.abs(to - high), dt / 4.2);
    } else high = Math.min(1, Math.max(0, glide(RISING, clock)));

    // ---- the eye
    const scale = scaleAt(zoom - first);
    const sway = calm ? 0 : 0.10 * Math.sin((clock - TIMES.over) * 0.07) * (over ? 1 : 0);
    const above = orbitPose((high > 0.5 ? hand.yaw : 0) + sway, high > 0.5 ? hand.pitch : 0, view === 'mountain' ? scale : 1);
    const low = over ? walkPose(metres, 0, high < 0.5 ? hand.yaw : 0, high < 0.5 ? hand.pitch : 0) : walkPose(glide(WALK, clock), glide(BACK, clock), hand.yaw, 0);
    const pose = between(low, above, high, over ? metres : glide(WALK, clock));
    camera.fov = pose.fov;
    camera.position.copy(pose.eye);
    camera.near = 0.08 + 3 * scale * high;
    camera.far = 900;
    camera.lookAt(pose.aim);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = pose.drop;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    uniforms.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    uniforms.uPixel.value = (2 * Math.tan((pose.fov * DEGREE) / 2)) / stage.rows;
    uniforms.uView.value = high > 0.98 ? scale : 1;
    uniforms.uHaze.value = pose.haze;
    uniforms.uHigh.value = smooth((high - 0.15) / 0.6);
    const lost = scaleAt(-first);
    uniforms.uFloor.value.set(-SLOPE * FOOT * 1.14 * lost, 11 * lost);
    uniforms.uTime.value = calm ? 40 : clock;
    uniforms.uDusk.value = calm ? 1 : 0.25 + 0.75 * smooth(clock / 2.2);
    // Somebody with a light goes up the path at an even pace, and so passes every gate before reaching the summit
    const gone = (clock * 0.036) % 1.15;
    uniforms.uPulse.value = calm || high < 0.6 || gone >= 1 ? -99 : Math.log(1 - gone) / LOG;

    // ---- pairing the gates off with the whole numbers
    if (!over && clock > TIMES.pairs && !paired) paired = { from: clock, seen: 0 };
    if (over && paired && !calm && clock - paired.from > 34 && clock - touched > 20) paired = null;
    let count = 0;
    if (paired) {
      const t = calm ? 1e3 : clock - paired.from;
      // One at a time, and then faster and faster
      paired.seen = calm ? 465 : t < 0 ? 0 : t < 3 ? 2 * t : Math.min(4e3, 6 * Math.exp((t - 3) * 0.62));
      count = Math.floor(paired.seen);
    }
    uniforms.uPaired.value = paired ? paired.seen : -1;

    // ---- signs
    let used = 0;
    // Signs in the order they matter: one that would cover another is left out
    const boxes: { x: number; y: number; wide: number; high: number; seen: number }[] = [];
    const sign = (at: THREE.Vector3, text: string, seen: number, large: number, colour = WARM, lift = 8) => {
      if (used >= 24) return;
      const s = screen(at);
      const box = { x: s.x, y: s.y - lift, wide: (tall ? 9 : 10) * large * (1 + 0.62 * text.length), high: (tall ? 27 : 30) * large, seen: s.ahead ? seen : 0 };
      if (box.seen < 0.02) return;
      // It fades as it comes close to another, so nothing blinks while the mountain turns
      for (const b of boxes) {
        const gap = Math.max(Math.abs(b.x - box.x) - (b.wide + box.wide) / 2, Math.abs(b.y - box.y) - (b.high + box.high) / 2);
        box.seen *= 1 - (1 - smooth(gap / 5)) * b.seen;
      }
      if (box.seen < 0.02) return;
      boxes.push(box);
      panel.sign(used++, text, box.x, box.y, box.seen, large, colour);
    };
    const chosen = picked && clock < picked.until ? picked.gate : null;
    const aboveIt = smooth((high - 0.8) / 0.18);
    const named = new Set<string>();
    const show = (gate: Gate | 'summit', large: number) => {
      if (gate === 'summit') { sign(summit, 'ω²', 1, large); named.add('summit'); return; }
      const key = `${gate.row},${gate.step}`;
      if (named.has(key)) return;
      named.add(key);
      const at = lampPlace(gate.row - first, gate.step, gate.step === 0 && gate.row > 0);
      if (high < 0.5) at.y += 1.5 * scaleAt(gate.row - first);
      sign(at, nameOf(gate), high < 0.5 ? 1 : smooth((facing(at) - 0.3) / 0.3), large, WARM, gate.step ? 8 : 15);
    };
    if (chosen) show(chosen, tall ? 1.15 : 1.3);
    if (pointed && over) show(pointed, 1.1);
    if (aboveIt > 0.01) {
      if (first < 12 && !named.has('summit')) sign(summit, 'ω²', aboveIt * smooth((12 - zoom) / 3), tall ? 1.25 : 1.5);
      if (paired && count > 0) {
        for (let n = 0; n < Math.min(count, tall ? 10 : 15); n++) {
          const { row, step: k } = gateNumbered(n);
          const at = lampPlace(row - first, k, k === 0 && row > 0);
          sign(at, String(n), aboveIt * facing(at) * smooth(paired.seen - n), tall ? 0.85 : 1, JADE, 6);
        }
      } else for (let row = Math.max(0, first); row < first + 7; row++) {
        const at = lampPlace(row - first, 0, row > 0);
        if (!named.has(`${row},0`)) sign(at, nameOf({ row, step: 0 }), aboveIt * smooth((facing(at) - 0.6) / 0.3) * smooth((first + 6.5 - row) / 2), tall ? 0.9 : 1.1, WARM, 15);
      }
    }
    while (used < 24) panel.sign(used++, '', -9, -9, 0, 1, WARM);

    // ---- figures
    if (over || clock > 2.5) {
      if (paired && count > 0) { const t = tellPairs(count, gateNumbered(count - 1)); panel.figures(t.main, t.below); }
      else if (high < 0.5) {
        const m = over ? metres : glide(WALK, clock);
        const w = rowsAfter(m);
        const row = Math.floor(w);
        const left = m < 0 && first === 0 ? ROW : (LONG * (scaleAt(w - row) - RATIO));
        panel.figures(`${left < 10 ? left.toFixed(1) : Math.round(left)} metres to ${nameOf({ row: Math.max(0, row + first) + 1, step: 0 })}`, 'Endlessly many gates before it');
      } else {
        const grown = RATIO ** -zoom;
        panel.figures(zoom < 0.5 ? 'A path of endless rows' : `Row ${(first + 1).toLocaleString('en-GB')}, magnified ${grown < 10 ? grown.toFixed(1) : grown < 1e6 ? Math.round(grown).toLocaleString('en-GB') : `10${[...Math.round(zoom * -Math.log10(RATIO)).toString()].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`} times`,
          zoom < 0.5 ? 'ω² comes after them all' : 'Endlessly many rows still to come');
      }
    }
    if (over && !warm) { warm = true; panel.showButtons(); }
    panel.buttons(view === 'path'
      ? { near: 'Walk on', far: null, pairs: null, view: 'See the mountain' }
      : { near: tall ? 'Closer' : 'Closer to ω²', far: closer > 0.5 ? 'Back' : null, pairs: tall ? 'Pair off' : 'Pair them off', view: tall ? 'Walk' : 'Walk the path' });
  });

  return {
    drag(dx, dy, at) {
      if (!over) { if (clock > 1) ready(); return; }
      touched = clock;
      const turn = dx * (at ? 0.0042 : 0.0035) * (high < 0.5 ? 0.8 : -1);
      hand.yaw += turn;
      if (!calm) hand.spin = turn * 12;
      if (high > 0.5) hand.pitch = Math.min(45 * DEGREE, Math.max(-5 * DEGREE, hand.pitch + dy * 0.0035));
      else if (Math.abs(dy) > Math.abs(dx) * 0.6) { ahead = 0; step(dy * 0.035); }
    },
    hover(at) { pointed = at && over ? gateAt(at.x, at.y) : null; },
    tap(x, y) {
      const early = !over;
      const key = !pressed;
      pressed = false;
      ready();
      pointed = null;
      if (early) { say(view === 'path' ? (tall ? ON_PATH_TOUCH : ON_PATH) : INVITE); return; }
      const gate = key ? nextGate() : gateAt(x, y);
      if (!gate) { say(view === 'path' ? (tall ? ON_PATH_TOUCH : ON_PATH) : INVITE); return; }
      picked = { gate, until: calm ? Infinity : clock + 9 };
      say(gate === 'summit' ? SUMMIT : tellGate(gate) + (paired && numberOf(gate) < paired.seen ? ` Its whole number is ${numberOf(gate)}.` : ''));
    },
    dispose() {
      container.removeEventListener('pointerdown', down, true);
      panel.dispose();
      place.dispose();
      renderer.renderLists.dispose();
      stage.dispose();
    },
  };
}
