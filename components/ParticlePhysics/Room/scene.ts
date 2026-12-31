import * as THREE from 'three';
import { createStage, screenFiller, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { chargeOf, type Leg } from '@/lib/particle-physics/bubble-chamber';
import { seeded, type Track } from '@/lib/particle-physics/chamber-events';
import { choose, type Spec, type Type } from './events';
import { PATH_FRAGMENT, PATH_VERTEX, TANK_FRAGMENT, TANK_VERTEX } from './shaders';
import { over, show, type Shown } from './show';
import { clue, fieldNews, INVITE, news, PAIR_AT, SPRAY_AT, VEES_AT } from './words';

const FIELDS = [0, 1, 2, 3];
/** The opening: when each event comes, and how many of the beam pass by with it */
const PLAN: [number, Spec, number][] = [
  [0.4, { type: 'electron', at: [-8, -17, 0], seed: 3 }, 0],
  [PAIR_AT, { type: 'pair', at: [30, -3, 0], seed: 2 }, 0],
  [VEES_AT, { type: 'vees', at: [-26, -2, 0], seed: 48 }, 0],
  [SPRAY_AT, { type: 'spray', at: [-24, -2, 0], seed: 51 }, 5],
];
/** Where the camera looks, from how far, and how much from the side */
interface View { at: [number, number]; far: number; turn: number; lift: number; /** On a tall screen: how far, and how much lower to look */ tall: [number, number] }
const WIDE: View = { at: [0, 0], far: 130, turn: 0.1, lift: 0.03, tall: [146, 0] };
const VIEWS: [number, View][] = [
  [0, { at: [0, 0], far: 7, turn: 0.75, lift: 0.12, tall: [7.5, 0] }],
  [6.2, { at: [-8, 1.5], far: 76, turn: 0.18, lift: 0.04, tall: [124, 0] }],
  [PAIR_AT - 1.2, { at: [31, -1], far: 64, turn: -0.12, lift: 0.03, tall: [122, 0] }],
  [VEES_AT - 1, { at: [2, 0], far: 108, turn: 0.08, lift: -0.03, tall: [135, 12] }],
  [SPRAY_AT - 1, WIDE],
];
/** Left alone, something new comes in after this many seconds */
const REST = 16;
/** and the tank is cleared this long before */
const CLEAR = 4;
const ORDER: Type[] = ['vees', 'spray', 'kink', 'spray', 'pair', 'spray'];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.11, radius: 0.25, threshold: 0.8 }, sharpness: { max: 2, min: 0.8 }, glow: 0.1,
  });
  if (!stage) return null;
  const { scene, camera, size } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;

  const shared = {
    uRows: { value: 1 }, uTan: { value: 1 }, uFocus: { value: 10 }, uBlur: { value: 0.03 }, uFine: { value: 1.2 },
    uUp: { value: new THREE.Vector3(0, 1, 0) }, uLamp: { value: new THREE.Vector2(-0.72, 0.69) }, uWords: { value: new THREE.Vector4(0, 0.7, 0.4, 0.25) },
  };
  const tank = { uBack: { value: new THREE.Matrix4() }, uNow: { value: 0 }, uShow: { value: 0 }, uPixel: { value: 0.001 }, uFocus: shared.uFocus, uSoft: { value: 0 } };
  const vessel = screenFiller(new THREE.ShaderMaterial({ vertexShader: TANK_VERTEX, fragmentShader: TANK_FRAGMENT, uniforms: tank, depthTest: false, depthWrite: false }));
  scene.add(vessel);
  const pathShow = { value: 0 };
  const path = new THREE.Line(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    vertexShader: PATH_VERTEX, fragmentShader: PATH_FRAGMENT, uniforms: { uShow: pathShow }, transparent: true, depthTest: false, depthWrite: false,
  }));
  path.frustumCulled = false;
  path.visible = false;
  path.renderOrder = 3;
  scene.add(path);

  // ---- what is in the tank
  const rng = seeded(calm ? 5 : Date.now());
  let shown: Shown[] = [];
  let field = 2;
  let now = 0;
  let hand = calm; // the opening is over
  let since = 0;   // when the last event came in
  let turn = 0;
  let hint = 0;

  const drop = (s: Shown) => { scene.remove(s.mesh); disposeObject3D(s.mesh); };
  const enter = (spec: Spec, beam: number, clear: boolean) => {
    if (calm) { shown.forEach(drop); shown = []; }
    // Clear the tank for the new event
    for (const s of shown) if (clear || now - s.start > 6) s.end = Math.min(s.end, now);
    const s = show(spec, field, beam, calm ? now - 1e3 : now, small ? 0.7 : 1, shared);
    shown.push(s);
    scene.add(s.mesh);
    since = now;
    return s;
  };

  // ---- words and buttons
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(38rem,100vw) 10rem at 50% max(7.4rem,calc(7.5svh + 3.2rem)),rgb(2 4 10/.86),rgb(2 4 10/.74) 45%,rgb(2 4 10/.36) 72%,transparent),radial-gradient(min(24rem,96vw) 6.4rem at 50% calc(100% - 3.6rem),rgb(2 4 10/.74),rgb(2 4 10/.5) 50%,transparent)';
  const tag = document.createElement('div');
  tag.setAttribute('aria-hidden', 'true');
  tag.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;font:italic 1.05rem/1.3 Georgia,serif;font-variant-numeric:lining-nums;color:#fff;padding:.2rem .7rem;border-radius:.6rem;background:rgb(2 4 10/.74);opacity:0;transition:opacity .35s';
  const panel = document.createElement('div');
  panel.style.cssText = `position:absolute;left:0;right:0;bottom:4.3rem;display:flex;gap:.45rem;justify-content:center;align-items:center;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(2 4 10),0 0 12px rgb(2 4 10);transition:opacity 1.2s;opacity:${calm ? 1 : 0}`;
  const title = document.createElement('span');
  title.textContent = 'Magnet';
  title.style.marginRight = '.2rem';
  panel.append(title);
  const buttons = FIELDS.map((b) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = b ? `${b} T` : 'Off';
    button.setAttribute('aria-label', b ? `Magnet at ${b} tesla` : 'Magnet off');
    button.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.32rem .85rem;background:rgb(2 4 10/.6);border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.95rem;font-variant-numeric:lining-nums;color:inherit;transition:border-color .4s';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) button.addEventListener(type, (e) => e.stopPropagation());
    button.addEventListener('click', () => {
      take();
      forget();
      const was = field;
      field = b;
      light();
      const last = shown[shown.length - 1];
      enter(last && last.spec.type !== 'electron' ? last.spec : { ...PLAN[3][1] }, crowd(last?.spec.type ?? 'spray'), true);
      say(fieldNews(b, was));
      hint = now + 14;
    });
    panel.append(button);
    return button;
  });
  const light = () => buttons.forEach((b, i) => {
    b.style.borderColor = FIELDS[i] === field ? 'rgb(190 220 255/.85)' : 'rgb(255 255 255/.16)';
    b.setAttribute('aria-pressed', String(FIELDS[i] === field));
  });
  light();
  container.append(shade, tag, panel);

  /** The visitor takes over from the opening */
  const take = () => { hand = true; panel.style.opacity = '1'; };
  const crowd = (type: Type) => (type === 'spray' ? 5 : 3) - (small ? 1 : 0);

  // ---- picking out a track
  const underline = (text: string) => {
    const line = document.createElement('div');
    line.textContent = text;
    line.style.cssText = 'font-size:.88rem;color:rgb(255 255 255/.72)';
    return line;
  };
  let pick: { from: Shown; track: Track; leg: Leg; until: number } | null = null;
  const forget = () => {
    pick = null;
    tag.style.opacity = '0';
  };
  const spot = new THREE.Vector3();
  const place = (at: readonly number[]) => {
    spot.set(at[0], at[1], at[2]).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h };
  };
  const nearest = (x: number, y: number) => {
    let best: { from: Shown; track: Track; leg: Leg } | null = null;
    let least = small ? 26 : 20;
    for (const from of shown) {
      if (now > from.end + 1) continue;
      for (const track of from.event.tracks) {
        if (chargeOf(track.kind)) {
          for (const leg of track.legs) {
            if (track.legs.length < 3 || from.when(leg) > now) break;
            const p = place(leg.at);
            const d = Math.hypot(p.x - x, p.y - y);
            if (d < least) { least = d; best = { from, track, leg }; }
          }
        } else if (track.legs[1] && track.end !== 'left' && ['K0', 'Lambda', 'gamma'].includes(track.kind) && from.when(track.legs[1]) < now
          // Only where something charged came out, or there would be nothing to see
          && from.event.tracks.some((t) => t.from >= 0 && from.event.vertices[t.from].at === track.legs[1].at && t.legs.length > 3)) {
          // A tap on the point of a V asks for what made it, and so does one in the gap
          const [a, b] = track.legs.map((l) => place(l.at));
          const l2 = Math.max(1, (b.x - a.x) ** 2 + (b.y - a.y) ** 2);
          const k = Math.min(1, Math.max(0.3, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / l2));
          const d = Math.hypot(a.x + k * (b.x - a.x) - x, a.y + k * (b.y - a.y) - y) * (k === 1 ? 0.55 : 1.3);
          if (d < least) { least = d; best = { from, track, leg: track.legs[1] }; }
        }
      }
    }
    return best;
  };
  const choosePick = (found: NonNullable<ReturnType<typeof nearest>>) => {
    pick = { ...found, until: now + 14 };
    const { name, facts, line } = clue(found.track, found.leg, found.from.event);
    tag.replaceChildren(name, underline(facts));
    tag.style.opacity = '1';
    say(line);
    hint = now + 16;
    // Keep what is being looked at
    if (now < found.from.end + 0.8) found.from.end = Infinity;
    since = Math.max(since, now - REST + CLEAR + 14);
    const legs = found.track.legs;
    path.visible = !chargeOf(found.track.kind);
    if (path.visible) {
      const s = legs[1].s / 0.9;
      path.geometry.dispose();
      path.geometry = new THREE.BufferGeometry();
      path.geometry.setAttribute('position', new THREE.Float32BufferAttribute([...legs[0].at, ...legs[1].at], 3));
      path.geometry.setAttribute('aAlong', new THREE.Float32BufferAttribute([0, s], 1));
    }
  };

  // ---- the camera
  const eye = { at: new THREE.Vector3(0, 0, 0), far: 7, turn: 0.75, lift: 0.12 };
  const turned = { by: 0, lift: 0, toBy: 0, toLift: 0 };
  const [up, side, out, aim] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 0, 1), new THREE.Vector3()];
  const look = (dt: number) => {
    // On a tall screen the beam comes in from below
    const tall = size.w < 0.8 * size.h;
    up.set(tall ? 1 : 0, tall ? 0 : 1, 0);
    side.crossVectors(up, out);
    let view = VIEWS[0][1];
    for (const [t, v] of VIEWS) if (now >= t) view = v;
    if (hand) view = WIDE;
    aim.set(view.at[0] - (tall ? view.tall[1] : 0), view.at[1], 0);
    // At first the eye goes along with the electron
    const first = shown[0];
    if (!hand && now < VIEWS[1][0] && first) {
      const track = first.event.tracks.find((t) => t.kind === 'e-')!;
      let leg = track.legs[0];
      for (const l of track.legs) { if (first.when(l) > now + 0.1) break; leg = l; }
      aim.set(leg.at[0] - 1.5, leg.at[1] - 0.2, leg.at[2]);
    }
    const ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    const pace = now < VIEWS[1][0] ? 2.4 : 0.95;
    if (now < 0.6) eye.at.copy(aim); else eye.at.lerp(aim, ease(pace));
    const far = tall ? view.tall[0] : view.far * Math.max(1, 1.45 / camera.aspect);
    eye.far += (far - eye.far) * ease(0.85);
    eye.turn += (view.turn - eye.turn) * ease(0.8);
    eye.lift += (view.lift - eye.lift) * ease(0.8);
    turned.by += (turned.toBy - turned.by) * ease(7);
    turned.lift += (turned.toLift - turned.lift) * ease(7);
    const sway = calm ? 0 : 0.12 * Math.sin(now * 0.19);
    const a = eye.turn + turned.by + sway;
    const b = eye.lift + turned.lift + (calm ? 0 : 0.05 * Math.sin(now * 0.13 + 1));
    camera.position.copy(eye.at).addScaledVector(out, eye.far * Math.cos(a) * Math.cos(b)).addScaledVector(side, eye.far * Math.sin(a) * Math.cos(b)).addScaledVector(up, eye.far * Math.sin(b));
    camera.up.copy(up);
    camera.near = 1;
    camera.far = 600;
    camera.lookAt(eye.at);
    // The middle of the picture sits a little low, clear of the words
    camera.setViewOffset(size.w, size.h, 0, -size.h * 0.075, size.w, size.h);
    camera.updateMatrixWorld();
    tank.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    shared.uUp.value.copy(up);
    shared.uFocus.value = eye.far;
    shared.uRows.value = stage.rows;
    // Where RoomFrame puts the title and its line, in pixels
    const top = Math.max(68, 0.075 * size.h);
    const [tallest, widest] = [size.w < 640 ? 150 : 128, Math.min(size.w, 660)];
    shared.uWords.value.set(0, 1 - (2 * (top + tallest / 2)) / size.h, widest / size.w, tallest / size.h);
    shared.uTan.value = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // Points stay visible on a coarse screen without growing fat on a fine one
    shared.uFine.value = Math.max(1, stage.rows / size.h) ** 0.6;
    tank.uSoft.value = eye.far < 60 ? 0.05 * (1 - eye.far / 60) : 0;
    tank.uPixel.value = (2 * shared.uTan.value) / stage.rows;
  };

  let next = 0;
  if (calm) enter(PLAN[3][1], 5, true);

  stage.run((dt, clock) => {
    now = clock;
    if (!hand && next < PLAN.length && now >= PLAN[next][0]) {
      const [, spec, beam] = PLAN[next++];
      enter(spec, beam, true);
    }
    // Clear the tank in good time for the next
    if (!hand && next < PLAN.length && now > PLAN[next][0] - 2.6) for (const s of shown) s.end = Math.min(s.end, now);
    if (!hand && now > SPRAY_AT + 7) take();
    if (!calm && hand && now - since > REST - CLEAR) for (const s of shown) s.end = Math.min(s.end, now);
    if (!calm && hand && now - since > REST) {
      forget();
      const type = ORDER[turn++ % ORDER.length];
      enter(choose(type, [-30 + 22 * rng(), -14 + 28 * rng(), -8 + 16 * rng()], rng, field), crowd(type), false);
    }
    if (hint && now > hint) { say(INVITE); hint = 0; }
    look(dt);
    if (pick && now > pick.until && !calm) forget();
    for (const s of shown) if (over(s, now)) drop(s);
    shown = shown.filter((s) => !over(s, now));
    const ease = calm ? 1 : 1 - Math.exp(-dt * 6);
    for (const { uniforms: u, start, end } of shown) {
      u.uNow.value = now - start;
      u.uEnd.value = end - start;
      u.uPicked.value += ((pick ? 1 : 0) - u.uPicked.value) * ease;
    }
    if (pick) for (const s of shown) s.uniforms.uPick.value = s === pick.from ? s.event.tracks.indexOf(pick.track) : -1;
    pathShow.value += ((pick ? 0.85 : 0) - pathShow.value) * ease;
    if (pick) {
      const p = place(pick.leg.at);
      const w = tag.offsetWidth;
      const x = Math.min(size.w - w - 10, Math.max(10, p.x + 16 + w > size.w - 10 ? p.x - w - 16 : p.x + 16));
      tag.style.transform = `translate(${x}px,${Math.min(size.h - 150, Math.max(size.h * 0.26, p.y - 58))}px)`;
    }
    tank.uNow.value = calm ? 0 : now;
    tank.uShow.value = calm ? 1 : Math.min(1, now / 2.5);
  });

  return {
    drag(dx, dy) {
      turned.toBy = Math.min(0.62, Math.max(-0.62, turned.toBy - dx * 0.005));
      turned.toLift = Math.min(0.5, Math.max(-0.5, turned.toLift + dy * 0.005));
    },
    tap(x, y) {
      take();
      const found = nearest(x, y);
      if (found) { choosePick(found); return; }
      forget();
      // Where the finger points, on the plane through the middle of the tank
      const ray = new THREE.Vector3((2 * x) / size.w - 1, 1 - (2 * y) / size.h, 0.5).unproject(camera).sub(camera.position);
      const at = camera.position.clone().addScaledVector(ray, -camera.position.z / ray.z).clampLength(0, 46);
      const type = ORDER[(turn++ + 1) % ORDER.length];
      const s = enter(choose(type, [at.x, at.y, 0], rng, field), crowd(type), true);
      say(news(type, s.event));
      hint = now + 13;
    },
    dispose() {
      shade.remove();
      tag.remove();
      panel.remove();
      stage.dispose();
    },
  };
}
