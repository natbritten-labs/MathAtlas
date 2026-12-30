import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import type { Fraction } from '@/lib/diophantine/cf';
import {
  basisAt, betweenWhich, fractionGoal, fractionOf, nudged, pearlsAt, special, type Goal, type Pearl, type SpecialId,
} from '@/lib/diophantine/pearls';
import { DUST_FRAGMENT, DUST_VERTEX, HALL_FRAGMENT, PEARL_FRAGMENT, PEARL_VERTEX } from './shaders';
import { ABOUT, HINT, PLUNGE } from './words';

const MOST = 3000;
/** Seconds after which every pearl has rolled into its place */
const ROLLED = 13;
/** The scale at which you travel along the line from one number to another */
const HIGH = Math.log(1.45);
/** The scale at which a visited pearl is this tall */
const VISIT = 0.92;
/** Seconds of falling towards one number before the room moves on to the next by itself */
const LONG = 75;
const NAMES: Record<SpecialId, string> = { phi: 'the golden ratio', sqrt2: '√2', e: 'e', pi: 'π' };
const ORDER: SpecialId[] = ['phi', 'pi', 'sqrt2', 'e'];

/** 10ˣ as something to read, rounded up so that “within” stays true */
function tiny(x: number): string {
  let e = Math.floor(x);
  let m = Math.ceil(10 ** (x - e) - 1e-9);
  if (m > 9) { m = 1; e++; }
  return e >= -8 ? (m * 10 ** e).toFixed(-e) : `${m}\u00a0×\u00a010<sup style="font-size:.7em;line-height:0">−${-e}</sup>`;
}
const long = (f: Fraction) => f.q.toString().length > 9;
const minus = (n: bigint) => String(n).replace('-', '−');
const written = (f: Fraction) => (f.q === BigInt(1) ? minus(f.p) : `${minus(f.p)}/${f.q}`);

interface Trip {
  t: number;
  time: number;
  from: number;
  to: number;
  /** Where the view and the thread start, measured from the new number at the scale `from` */
  view: number;
  thread: number;
  then: () => void;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.35, threshold: 0.9 }, sharpness: { max: 1.5, min: 0.7 }, glow: 0.2,
  });
  if (!stage) return null;

  const shared = {
    uEye: { value: new THREE.Vector3() }, uLook: { value: new THREE.Matrix3() }, uTan: { value: 0.33 }, uPixel: { value: 0.001 },
    uClock: { value: 0 }, uShow: { value: 0 }, uThread: { value: 0 }, uDrop: { value: 0 }, uLit: { value: 0 }, uAspect: { value: 1 },
    uRoll: { value: calm ? 99 : 0 }, uRoot: { value: 1 }, uVeil: { value: 0 }, uScreen: { value: new THREE.Vector2(1, 1) },
    uDepth: { value: 0 }, uSpeed: { value: 0 },
  };
  const blend = {
    depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  } as const;
  const hall = screenFiller(new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: HALL_FRAGMENT, uniforms: shared, depthTest: false, depthWrite: false }));
  stage.scene.add(hall);
  // The pearls are drawn twice, first as the floor shows them
  const layers = [-1, 1].map((flip, i) => {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const ball = new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST), 4).setUsage(THREE.DynamicDrawUsage);
    const kind = new THREE.InstancedBufferAttribute(new Float32Array(3 * MOST), 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aBall', ball);
    geometry.setAttribute('aKind', kind);
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader: PEARL_VERTEX, fragmentShader: PEARL_FRAGMENT, uniforms: { ...shared, uFlip: { value: flip } }, side: THREE.DoubleSide, ...blend,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = i + 1;
    stage.scene.add(mesh);
    return { flip, geometry, ball, kind };
  });

  const motes = Array.from({ length: 420 }, () => {
    const [turn, rise] = [2 * Math.PI * Math.random(), Math.random() ** 1.5];
    const flat = Math.sqrt(1 - rise * rise);
    return [flat * Math.cos(turn), rise, flat * Math.sin(turn), Math.random()];
  });
  const dust = new THREE.BufferGeometry();
  dust.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6 * motes.length), 3));
  dust.setAttribute('aMote', new THREE.Float32BufferAttribute(motes.flatMap((m) => [...m, ...m]), 4));
  dust.setAttribute('aEnd', new THREE.Float32BufferAttribute(motes.flatMap(() => [0, 1]), 1));
  const air = new THREE.LineSegments(dust, new THREE.ShaderMaterial({ vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms: shared, ...blend }));
  air.frustumCulled = false;
  air.renderOrder = 3;
  stage.scene.add(air);

  // ---- words, fractions and buttons
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(33rem,92vw) 9.5rem at 50% max(7.6rem,calc(7.5svh + 3.4rem)),rgb(4 5 12/.8),rgb(4 5 12/.72) 45%,rgb(4 5 12/.4) 70%,transparent),linear-gradient(to top,rgb(4 5 12/.6),transparent 13rem)';
  const tags = Array.from({ length: 7 }, () => {
    const tag = document.createElement('div');
    tag.setAttribute('aria-hidden', 'true');
    tag.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;text-align:center;font:1.15rem/1.12 Georgia,serif;color:rgb(255 246 232/.95);text-shadow:0 0 4px rgb(4 5 12),0 0 12px rgb(4 5 12);opacity:0;font-variant-numeric:lining-nums';
    container.appendChild(tag);
    return { tag, text: '' };
  });
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.3rem;display:grid;justify-items:center;gap:.6rem;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.82);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);transition:opacity 1.2s;opacity:0';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'min-height:1.4em;padding:0 1rem;text-align:center;text-wrap:balance;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.55rem';
  const buttons = ORDER.map((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = { phi: 'Golden ratio', sqrt2: '√2', e: 'e', pi: 'π' }[id];
    b.setAttribute('aria-label', `Fall towards ${NAMES[id]}`);
    b.style.cssText = 'pointer-events:auto;cursor:pointer;min-width:2.9rem;border-radius:99px;padding:.4rem .95rem;background:rgb(4 5 12/.5);border:1px solid rgb(255 255 255/.16);font:inherit;color:rgb(255 255 255/.8);transition:border-color .4s,color .4s';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => { touch(); aim(id); words(ABOUT[id]); });
    row.appendChild(b);
    return { id, b };
  });
  panel.append(readout, row);
  container.append(shade, panel);

  // ---- where you are
  let goal: Goal = special('phi');
  let id: SpecialId | null = 'phi';
  let visiting: Fraction | null = null;
  let lnh = calm ? -5.16 : Math.log(0.86);
  let speed = 0;
  let view = 0;      // middle of the view, from the number, in units of the room
  let thread = 0;    // the same for the thread
  let trip: Trip | null = null;
  let falling = calm;
  let opening = !calm;
  let hold = 0;      // seconds to wait before falling on
  let dragged = 0;   // sideways, in units of the room, since the last picture
  let showing = 1;   // 0 while the room is dark for a jump
  let idle = 0;
  let clock = 0;
  let drop = calm ? 0 : 4;
  let basis = basisAt(goal, lnh, 30, 300);
  let pearls: (Pearl & { at: number; z: number; near: number })[] = [];
  const eye = shared.uEye.value;
  const frame = { away: 2.5, rise: 0.17, aim: 0.33, wide: 1 };

  const light = () => buttons.forEach(({ id: own, b }) => {
    b.style.borderColor = own === id ? 'rgb(255 214 160/.75)' : 'rgb(255 255 255/.16)';
    b.style.color = own === id ? 'rgb(255 236 208)' : 'rgb(255 255 255/.8)';
    b.setAttribute('aria-pressed', String(own === id));
  });
  const value = (g: Goal) => Number(g.scaled(15)) / 1e15;

  /** Whatever the opening was doing, it is over */
  function touch() {
    idle = 0;
    if (!opening) return;
    opening = false;
    say(HINT);
    shared.uRoll.value = 99;
    drop = 0;
    if (!trip) falling = true;
  }
  function travel(to: number, time: number, from: { view: number; thread: number }, then: () => void) {
    falling = false;
    speed = 0;
    trip = { t: 0, time: calm ? 0 : time, from: lnh, to, ...from, then };
  }
  /** Climb out, go along the line to another number, and fall again */
  function aim(next: SpecialId) {
    visiting = null;
    id = next;
    light();
    const over = () => {
      const from = (value(goal) - value(goalOf(next))) / Math.exp(lnh);
      goal = goalOf(next);
      view += from;
      thread += from;
      const far = Math.min(3.2, 1.5 + Math.abs(view) * 0.6);
      travel(calm ? { phi: -5.16, pi: -3.66, sqrt2: -3.1, e: -4.6 }[next] : Math.log(0.95), far, { view, thread }, () => { falling = true; });
    };
    // From deep down the way up would only flicker past
    if (lnh < -11 && !calm) {
      falling = false;
      trip = null;
      showing = 0;
      leap = () => { lnh = -3.5; travel(HIGH, 1.7, { view: 0, thread: 0 }, over); };
    } else travel(calm ? 0 : HIGH, Math.min(1.8, 0.5 + 0.3 * Math.abs(HIGH - lnh)), { view, thread }, over);
  }
  let leap: (() => void) | null = null;
  const goalOf = (next: SpecialId) => (goals[next] ??= special(next));
  const goals: Partial<Record<SpecialId, Goal>> = { phi: goal };

  /** Go to a pearl. Its fraction becomes the number, so the thread swings over and falls into the middle of it. */
  function visit(o: (typeof pearls)[number]) {
    const f = fractionOf(basis, o);
    goal = fractionGoal(f);
    visiting = f;
    id = null;
    light();
    const [v, t] = [view - o.x, thread - o.x];
    [view, thread] = [v, t];
    travel(lnh + Math.log(o.d / VISIT), 1.7, { view: v, thread: t }, () => {});
    const between = betweenWhich(f);
    if (f.q > BigInt(9999)) {
      const what = long(f) ? `This fraction has a denominator of ${f.q.toString().length} digits` : `This is ${written(f)}`;
      words(`${what}. The pearl of 1 is taller than this one by a factor that is ${(f.q * f.q).toString().length} digits long.`);
    }
    else if (!between) words(`${f.p} is a whole number. Its pearl is as tall as any, and touches those of ${f.p - BigInt(1)} and ${f.p + BigInt(1)}.`);
    else words(`${written(f)} is 1/${f.q * f.q} as tall as the pearls of 0 and 1. The two larger pearls it touches are ${written(between[0])} and ${written(between[1])}.`);
  }
  /** Leave a pearl, or change the number a little, and fall */
  function slip(by: number) {
    goal = nudged(goal, lnh, by);
    visiting = null;
    id = null;
    light();
    view -= by;
    thread -= by;
  }

  // ---- the picture
  const project = (x: number, y: number, z: number) => {
    const v = new THREE.Vector3(x, y, z).sub(eye).applyMatrix3(shared.uLook.value.clone().transpose());
    const k = 1 / (v.z * shared.uTan.value);
    return { x: (0.5 + (0.5 * v.x * k) / shared.uAspect.value) * stage.size.w, y: (0.5 - 0.5 * v.y * k) * stage.size.h, ahead: v.z > 0.05 };
  };
  const look = () => {
    const sway = calm ? 0.3 : 0.27 + 0.2 * Math.sin(clock * 0.09);
    const { away, rise, aim: height } = frame;
    eye.set(away * Math.sin(sway) * Math.cos(rise), away * Math.sin(rise), away * Math.cos(sway) * Math.cos(rise));
    const ahead = new THREE.Vector3(0, height, 0).sub(eye).normalize();
    const right = new THREE.Vector3().crossVectors(ahead, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, ahead);
    shared.uLook.value.set(right.x, up.x, ahead.x, right.y, up.y, ahead.y, right.z, up.z, ahead.z);
  };
  /** The same as in the shader: how far along its way in a ball is, and how far it still has to roll */
  const arrived = (q: number) => (q < 1.5 ? 1 : Math.min(1, Math.max(0, (shared.uRoll.value - 10.8 + 13 / q) / 1.7)));
  const rolled = (q: number) => Math.min(2.2, 9 / (q * q)) * (1 - arrived(q)) ** 3;
  const place = () => {
    // Pearls smaller than about half a pixel are left out
    const fine = (0.75 * 2 * shared.uTan.value) / stage.size.h;
    const least = (x: number) => fine * Math.hypot(x - view - eye.x, eye.z);
    const wide = 1 / Math.sqrt(fine * eye.z);
    const reach = 9 + Math.abs(view);
    basis = basisAt(goal, lnh, wide, wide * reach);
    const root = Math.exp(-lnh / 2);
    const rolling = shared.uRoll.value < ROLLED + 1;
    shared.uRoot.value = root;
    pearls = pearlsAt(basis, reach, wide, least).map((o) => {
      const at = o.x - view;
      const z = rolling ? rolled(o.Q * root) : 0;
      return { ...o, at, z, near: (at - eye.x) ** 2 + (z - eye.z) ** 2 };
    });
    if (rolling) pearls = pearls.filter((o) => arrived(o.Q * root) > 0 && (o.z === 0 || o.z < eye.z - 0.2));
    pearls.sort((a, b) => b.near - a.near);
    if (pearls.length > MOST) pearls = pearls.sort((a, b) => b.d - a.d).slice(0, MOST);
    for (const { flip, geometry, ball, kind } of layers) {
      // Balls that do not overlap hide each other in the order of their power, |eye − middle|² − radius²
      const power = (o: (typeof pearls)[number]) => o.near - flip * o.d * eye.y;
      const order = [...pearls].sort((a, b) => power(b) - power(a));
      order.forEach((o, i) => {
        ball.setXYZW(i, o.at, o.d, o.z, o.mate);
        kind.setXYZ(i, o.kind, o.mateKind, o.side);
      });
      ball.needsUpdate = kind.needsUpdate = true;
      geometry.instanceCount = order.length;
    }
    shared.uThread.value = thread - view;
  };

  const fractionHtml = (f: Fraction) => (f.q === BigInt(1) ? `<span>${minus(f.p)}</span>`
    : `<span style="display:block;border-bottom:1px solid rgb(255 246 232/.7);padding:0 .25em .1em">${minus(f.p)}</span><span style="display:block;padding-top:.12em">${f.q}</span>`);
  const label = () => {
    let used = 0;
    const taken: { x: number; half: number }[] = [];
    const put = (f: Fraction, at: number, strength: number) => {
      if (used >= tags.length || strength < 0.02 || long(f)) return;
      const p = project(at, 0, 0);
      if (!p.ahead || p.x < 12 || p.x > stage.size.w - 12) return;
      const half = 11 + 4.6 * f.q.toString().length;
      if (taken.some((o) => Math.abs(o.x - p.x) < half + o.half)) return;
      taken.push({ x: p.x, half });
      const slot = tags[used++];
      const text = written(f);
      if (slot.text !== text) { slot.text = text; slot.tag.innerHTML = fractionHtml(f); }
      slot.tag.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y + 12).toFixed(1)}px) translateX(-50%)`;
      slot.tag.style.opacity = (strength * shared.uShow.value).toFixed(3);
    };
    const drawn = (o: (typeof pearls)[number]) => smooth((o.d - 0.045) / 0.05) * smooth(1 - o.z * 3);
    const large = pearls.filter((o) => o.d > 0.05 && o.d < 60).sort((a, b) => b.d - a.d);
    if (opening && !trip && !falling) {
      for (const o of large) if (Math.abs(o.at) * Math.exp(lnh) < 0.501) put(fractionOf(basis, o), o.at, drawn(o));
    } else if (visiting) {
      const own = large.find((o) => Math.abs(o.x) < 1e-9);
      const f = visiting;
      if (own) put(f, own.at, 1);
      for (const o of large) {
        const g = fractionOf(basis, o);
        const det = f.p * g.q - f.q * g.p;
        if (det * det === BigInt(1)) put(g, o.at, 0.62 * drawn(o));
      }
    } else for (const o of large) if (Math.abs(o.x - thread) < o.d / 2) put(fractionOf(basis, o), o.at, drawn(o) * smooth((5 - o.d) / 3));
    for (; used < tags.length; used++) tags[used].tag.style.opacity = '0';
  };
  const tell = () => {
    let text = '';
    if (dragging > 0) {
      const k = Math.max(3, Math.ceil(-lnh / Math.LN10) + 2);
      const s = goal.scaled(k);
      const below = s < BigInt(0);
      const digits = (below ? -s : s).toString().padStart(k + 1, '0');
      const [whole, part] = [digits.slice(0, -k), digits.slice(-k)];
      text = `${below ? '−' : ''}${whole}.${part.length > 20 ? `${part.slice(0, 5)}…${part.slice(-10)}` : part}…`;
      if (part.length > 20) text += `, with ${k} decimals chosen`;
    } else if (!opening && !visiting && !trip) {
      // The last pearl the thread went through
      let n = goal.lastAbove(lnh - 1.6);
      while (n > 0 && Math.abs(goal.miss(n)) >= 0.5) n--;
      const f = goal.convergent(n);
      if (f && Math.abs(goal.miss(n)) < 0.5) {
        const off = Math.abs(goal.miss(n));
        const what = long(f) ? `A fraction with a ${f.q.toString().length}-digit denominator` : written(f);
        const how = 200 * off < 1 ? 'less than 1%' : `${Math.round(200 * off)}%`;
        text = `${what} is within ${tiny(Math.log10(off) - (2 * f.lnq) / Math.LN10)}${id ? ` of ${NAMES[id]}` : ' of your number'}. The thread is ${how} of the way from its middle to its edge.`;
      }
    }
    if (told !== text) readout.innerHTML = told = text;
  };
  let dragging = 0;
  let hint = 0; // when to go back to saying what you can do
  let plunged = false;
  const words = (line: string) => { say(line); hint = clock + 12; };
  let told = '';

  light();
  stage.run((dt, now) => {
    clock = now;
    shared.uClock.value = calm ? 3.1 : now;
    idle += dt;
    dragging = Math.max(0, dragging - dt);
    hold = Math.max(0, hold - dt);

    if (opening) {
      // Two pearls, then all the others, then the thread
      shared.uRoll.value = now;
      if (!trip && !falling) {
        lnh = Math.log((0.86 + 0.3 * smooth((now - 3) / 7)) * frame.wide);
        view = thread = (0.5 - value(goal)) / Math.exp(lnh);
        if (now > ROLLED) travel(Math.log(1.05), 3, { view, thread: 0 }, () => { falling = true; opening = false; idle = 0; });
      }
      if (now > ROLLED) drop = Math.max(0, 4 - 3.2 * (now - ROLLED - 0.6) ** 2 * (now > ROLLED + 0.6 ? 1 : 0));
    }
    if (hint && clock > hint) { hint = 0; say(HINT); }
    if (id !== 'pi') plunged = false;
    else if (!plunged && falling && lnh < -11.5) { plunged = true; words(PLUNGE); }
    if (dragged) {
      slip(dragged);
      dragged = 0;
      if (trip) trip = null;
      dragging = 2.4;
      hold = 1.1;
      falling = true;
      if (calm) { view = thread = 0; }
    }
    if (trip) {
      trip.t += dt;
      const s = trip.time ? smooth(trip.t / trip.time) : 1;
      lnh = trip.from + (trip.to - trip.from) * s;
      const grown = Math.exp(trip.from - lnh);
      view = trip.view * grown * (1 - s);
      thread = trip.thread * grown * (1 - (trip.time ? smooth((1.25 * trip.t) / trip.time) : 1));
      if (s >= 1) { const { then } = trip; trip = null; view = thread = 0; then(); }
    } else if (visiting && !calm && idle > LONG) {
      idle = 0;
      aim('phi');
      words(ABOUT.phi);
    } else if (falling && !calm) {
      const n = goal.lastAbove(lnh);
      const next = goal.convergent(n + 1);
      // Long gaps between good fractions are fallen through faster, though they still take longer
      const gap = next ? Math.max(0.9, 2 * (next.lnq - goal.convergent(n)!.lnq)) : 1;
      const pace = hold > 0 ? 0 : gap / (1.9 + 0.95 * gap ** 0.5);
      speed += (pace - speed) * Math.min(1, dt * (hold > 0 ? 6 : 0.9));
      lnh -= speed * dt;
      view *= Math.exp(-dt * 3);
      thread *= Math.exp(-dt * 6);
      if (id && idle > LONG) { idle = 0; const next = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length]; aim(next); words(ABOUT[next]); }
      else if (lnh < goal.deepest) { aim('phi'); words(ABOUT.phi); }
    }

    const dark = showing === 0;
    const fade = shared.uShow.value + (dark ? -dt * 2.5 : dt * (now < 3 ? 0.45 : 1.6));
    shared.uShow.value = calm ? 1 : Math.min(1, Math.max(0, fade));
    if (dark && shared.uShow.value === 0) { showing = 1; leap?.(); leap = null; }
    shared.uDrop.value = drop;
    shared.uDepth.value = -lnh % 6; // the dust repeats after this
    shared.uSpeed.value = calm || trip || !falling ? 0 : speed;
    shared.uLit.value = drop > 3.9 ? 0 : 1;
    shared.uVeil.value += ((visiting ? 0 : 1) - shared.uVeil.value) * (calm ? 1 : Math.min(1, dt * 2));
    panel.style.opacity = opening ? '0' : '1';
    look();
    place();
    label();
    tell();
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    shared.uAspect.value = aspect;
    // On a narrow screen stand farther back, so that the pearls on both sides still fit
    Object.assign(frame, aspect < 1 ? { away: 3.9, rise: 0.15, aim: 0.52, wide: 1.5 } : { away: 2.5, rise: 0.17, aim: 0.33, wide: 1 });
    shared.uPixel.value = (2 * shared.uTan.value) / stage.rows;
    shared.uScreen.value.set(stage.size.w, stage.size.h).multiplyScalar(stage.rows / stage.size.h).floor();
  });

  return {
    drag(dx, dy) {
      touch();
      const unit = (2 * shared.uTan.value * frame.away) / stage.size.h;
      dragged -= dx * unit;
      if (!trip && dy) { lnh = Math.min(HIGH, lnh + dy * 0.006); hold = 1.1; dragging = 2.4; }
    },
    tap(x, y) {
      touch();
      const at = new THREE.Vector3((2 * x / stage.size.w - 1) * shared.uAspect.value * shared.uTan.value, (1 - 2 * y / stage.size.h) * shared.uTan.value, 1)
        .applyMatrix3(shared.uLook.value).normalize();
      if (at.y < 0 && y > project(0, 0, 0).y + 8) at.y *= -1; // touching a reflection is touching the pearl
      let [best, found] = [Infinity, null as (typeof pearls)[number] | null];
      for (const o of pearls) {
        const [ox, oy, oz] = [eye.x - o.at, eye.y - o.d / 2, eye.z];
        const b = ox * at.x + oy * at.y + oz * at.z;
        const reach = 0.012 * eye.z; // small ones may be missed by a little
        const h = b * b - (ox * ox + oy * oy + oz * oz) + (o.d / 2 + reach) ** 2;
        const t = -b - Math.sqrt(Math.max(h, 0));
        if (h > 0 && t > 0 && t < best && o.d > 0.012 && o.d < 40) [best, found] = [t, o];
      }
      if (found && !(visiting && Math.abs(found.x) < 1e-9)) visit(found);
      else if (visiting) { slip(0.31); falling = true; hold = 0; }
    },
    dispose() {
      shade.remove();
      panel.remove();
      tags.forEach(({ tag }) => tag.remove());
      stage.dispose();
    },
  };
}
