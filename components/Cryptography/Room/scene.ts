import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { firstScreen, pierce, secondScreen } from '@/lib/crypto/light-screens';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { createCard } from './card';
import { arch, draw, NAMES, type Name } from './pictures';
import {
  DUST_FRAGMENT, DUST_VERTEX, FLAT_VERTEX, GRAIN_FRAGMENT, LIGHT_FRAGMENT, ROOM_FRAGMENT, ROOM_VERTEX, SHAFT_FRAGMENT, SHAFT_VERTEX,
} from './shaders';
import { CUE, dotLine, DRAWING, DRAWN, INVITE, outOfLine, REUSED, swapped } from './words';

type Show = Name | 'yours' | 'reused';
const ORDER = Object.keys(NAMES) as Name[];
/** The distance between the screens */
const GAP = 0.06;
/** After the opening, how long the room waits for you before it changes the picture itself, in seconds */
const PATIENCE = 24;

/** How far the eye ends up from the wall */
const FAR = 5;
/** About how many shafts of light are drawn */
const SHAFTS = 170;

/** The dots, the size of a cell, and where the picture's top left corner falls on the wall. Upright frames get larger holes. */
const layout = (upright: boolean) => (upright
  ? { upright, across: 72, down: 96, cell: 0.03, x: 0.2, y: 6.2 }
  : { upright, across: 144, down: 98, cell: 0.02, x: 1.3, y: 4.4 });

/** Where the camera is, where it looks (turned left, in radians), half its height of view, and how the picture is shifted in the frame */
interface View { eye: [number, number, number]; turn: number; tan: number; x: number; y: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.022, radius: 0.2, threshold: 1.3 }, sharpness: { max: container.clientHeight > container.clientWidth ? 2 : 1.6, min: 0.75 }, glow: 0.1,
  });
  if (!stage) return null;
  const { renderer } = stage;

  // ---- the screens
  const seed = freshSeed();
  let plan = layout(container.clientHeight > container.clientWidth);
  let inside: Uint8Array, tosses: Uint8Array, yours: Uint8Array;
  let pictures: Partial<Record<Name, Uint8Array>> = {};
  const picture = (name: Name) => (pictures[name] ??= draw(name, plan.across, plan.down));
  const secondFor = (show: Show) => secondScreen(tosses, show === 'yours' ? yours : picture(show === 'reused' ? 'key' : show));
  const holes = () => {
    const t = new THREE.DataTexture(new Uint8Array(plan.across * plan.down * 4), plan.across * 2, plan.down * 2, THREE.RedFormat);
    t.unpackAlignment = 1;
    return t;
  };
  const pads = {} as Record<'first' | 'second', { bits: Uint8Array; texture: THREE.DataTexture }>;
  const punch = (which: 'first' | 'second', bits: Uint8Array) => {
    const { across } = plan;
    const pad = pads[which];
    pad.bits = bits;
    const cells = pierce(bits, across);
    const data = pad.texture.image.data as Uint8Array;
    // Outside the arch nothing is pierced, whatever the picture
    for (let i = 0; i < cells.length; i++) data[i] = 255 * cells[i] * inside[Math.floor(i / (4 * across)) * across + ((i % (2 * across)) >> 1)];
    pad.texture.needsUpdate = true;
  };

  // ---- drawing
  const scenes: THREE.Scene[] = [];
  const flat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => {
    const s = new THREE.Scene().add(screenFiller(new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false })));
    scenes.push(s);
    return s;
  };
  const target = (w: number, h: number, type: THREE.TextureDataType, wrap: THREE.Wrapping) => new THREE.WebGLRenderTarget(w, h, {
    type, wrapS: wrap, wrapT: wrap, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false,
  });
  const grain = target(1024, 1024, THREE.HalfFloatType, THREE.RepeatWrapping);
  grain.texture.anisotropy = 8;
  const glow = target(1024, 1024, THREE.HalfFloatType, THREE.ClampToEdgeWrapping);
  const screens = {
    uFirst: { value: null as THREE.Texture | null }, uSecond: { value: null as THREE.Texture | null }, uCells: { value: new THREE.Vector2() },
    uCell: { value: 1 }, uCorner: { value: new THREE.Vector2() }, uGap: { value: GAP }, uShift: { value: 0 }, uSun: { value: 1 },
  };
  const shared = {
    ...screens, uEye: { value: new THREE.Vector3() }, uLook: { value: new THREE.Matrix3() }, uLens: { value: new THREE.Vector4() }, uPixel: { value: 0.001 },
    uPixels: { value: new THREE.Vector2(4, 4) }, uClock: { value: 0 }, uShow: { value: 0 }, uSharp: { value: 1 }, uBold: { value: 1 }, uBack: { value: 0 }, uLock: { value: 0 }, uBlur: { value: 0 }, uMark: { value: new THREE.Vector4() },
    uGrain: { value: grain.texture }, uGlow: { value: glow.texture },
  };
  const lightScene = flat(LIGHT_FRAGMENT, screens);
  const paint = (scene: THREE.Scene, on: THREE.WebGLRenderTarget) => {
    renderer.setRenderTarget(on);
    renderer.render(scene, stage.camera);
    renderer.setRenderTarget(null);
  };
  paint(flat(GRAIN_FRAGMENT, {}), grain);

  const room = screenFiller(new THREE.ShaderMaterial({ vertexShader: ROOM_VERTEX, fragmentShader: ROOM_FRAGMENT, uniforms: shared, depthTest: false, depthWrite: false }));
  const add = { uniforms: shared, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
  const chance = seededRng(7);
  const strip = new THREE.InstancedBufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  strip.setIndex([0, 1, 2, 2, 1, 3]);
  strip.instanceCount = SHAFTS;
  const beams = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 3), 3);
  strip.setAttribute('aHole', beams);
  const shafts = new THREE.Mesh(strip, new THREE.ShaderMaterial({ ...add, vertexShader: SHAFT_VERTEX, fragmentShader: SHAFT_FRAGMENT, side: THREE.DoubleSide }));
  /** Give a few of the first screen's holes a shaft you can see */
  const aimShafts = () => {
    const { across } = plan;
    const data = pads.first.texture.image.data as Uint8Array;
    for (let n = 0; n < SHAFTS;) {
      const i = Math.floor(chance() * data.length);
      if (data[i]) beams.setXYZ(n++, i % (2 * across), Math.floor(i / (2 * across)), chance());
    }
    beams.needsUpdate = true;
  };
  const specks = new THREE.BufferGeometry();
  const motes = Math.min(container.clientWidth, container.clientHeight) < 600 ? 3000 : 6500;
  specks.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(motes * 3), 3));
  specks.setAttribute('aDust', new THREE.Float32BufferAttribute(Array.from({ length: motes * 4 }, chance), 4));
  const dust = new THREE.Points(specks, new THREE.ShaderMaterial({ ...add, vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT }));
  [room, shafts, dust].forEach((o, i) => { o.renderOrder = i; o.frustumCulled = false; stage.scene.add(o); });

  // ---- the camera
  let near: View, middle: View, home: View;
  /** The end of the opening: the picture fills most of the frame, and the brass stands along its left side */
  const frame = () => {
    const { upright, across, down, cell, x, y } = plan;
    const aspect = stage.size.w / stage.size.h;
    const [w, h] = [(across * 2 * cell) / FAR, (down * 2 * cell) / FAR];
    const [share, right] = upright ? [0.875, 0.975] : [0.62, 0.955];
    // Between the words at the top and the buttons at the bottom
    const low = upright ? 0.79 : Math.min(0.86, 1 - 126 / stage.size.h);
    const tan = Math.max(h / (2 * (upright ? 0.56 : Math.max(0.4, low - 190 / stage.size.h))), w / (2 * aspect * share));
    const eye: [number, number, number] = [upright ? 0.6 : 0.42, y * (upright ? 0.5 : 0.46), FAR];
    home = {
      eye, turn: 0, tan,
      x: (x - eye[0]) / FAR + w - (2 * right - 1) * tan * aspect,
      y: (y - eye[1]) / FAR - h + (2 * low - 1) * tan,
    };
    const size = cell / 0.045;
    const mid = { y: y - down * cell * 0.62, z: x + across * cell * 1.05 + GAP };
    near = { eye: [0.34 * size - GAP, mid.y + 0.03 * size, mid.z + 0.1 * size], turn: 1, tan: upright ? 0.42 : 0.3, x: 0, y: 0.07 };
    middle = { eye: [upright ? 3 : 3.6, mid.y + 0.25, 7.4], turn: 0.85, tan: upright ? 0.55 : 0.4, x: 0, y: 0.03 };
  };
  const lookAt = (s: number, wander: { x: number; y: number }) => {
    // One smooth curve from the first place to the last, bent towards the middle one
    const mix = (of: (v: View) => number) => (1 - s) ** 2 * of(near) + 2 * s * (1 - s) * of(middle) + s * s * of(home);
    const turn = mix((v) => v.turn);
    shared.uEye.value.set(mix((v) => v.eye[0]) + wander.x, mix((v) => v.eye[1]) + wander.y, mix((v) => v.eye[2]));
    const [c, n] = [Math.cos(turn), Math.sin(turn)];
    // Columns: right, up, ahead
    shared.uLook.value.set(c, 0, -n, 0, 1, 0, -n, 0, -c);
    const tan = mix((v) => v.tan);
    // The wall stays put in the frame while the eye moves, so what moves is the screens against it
    shared.uLens.value.set(tan * (stage.size.w / stage.size.h), tan, mix((v) => v.x) - (s * wander.x) / FAR, mix((v) => v.y) - (s * wander.y) / FAR);
    shared.uPixel.value = (2 * tan) / stage.rows;
  };

  // ---- words and buttons
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(36rem,98vw) 9rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(4 5 12/.72),rgb(4 5 12/.6) 45%,rgb(4 5 12/.3) 72%,transparent),linear-gradient(to top,rgb(4 5 12/.72),rgb(4 5 12/.4) 5rem,transparent 10rem)';
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.1rem;display:grid;justify-items:center;gap:.35rem;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);transition:opacity 1.2s;opacity:0;visibility:hidden';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'min-height:1.35em;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;padding:0 .6rem';
  panel.append(readout, row);
  container.append(shade, panel);
  const card = createCard(container);

  // ---- what is shown, and how it changes
  let now = 0;
  let showing: Show = 'bird';
  let wanted: Show = 'bird';
  let shift = calm ? 0 : 400;
  let hand = 0; // how far you have dragged the front screen
  let held = -1e3; // when you last did
  let started: number | null = null; // when the exchange of screens began
  let touched = 0;
  let handed = calm; // whether the opening is over
  let drawing = false;
  let hint = 0;
  let mark = -1;
  /** Far enough for the second screen to be out of the way */
  const away = () => plan.across * 2 + 70;
  /** How long the second screen takes to slide away, and the next one to come in */
  const OUT = 1.9, IN = 4.4;
  /** The last of the way in, where the picture gathers out of the noise: so many holes, in so many seconds */
  const LAST = 2.4, SLOW = 2.3;
  let lock = calm ? 1 : 0; // how nearly the screens are in line
  let flare = 0; // a little more light as they meet
  let back = 0; // how far the camera has drawn back, 0 to 1

  const install = (show: Show) => {
    const base = show === 'reused' ? secondFor('bird') : tosses;
    if (pads.first.bits !== base && (show === 'reused' || pads.first.bits !== tosses)) { punch('first', base); aimShafts(); }
    punch('second', secondFor(show));
    showing = show;
  };
  /** Cut both screens for the shape of the window */
  const lay = (upright: boolean) => {
    const old = { ...plan, yours };
    plan = layout(upright);
    const { across, down, cell, x, y } = plan;
    pictures = {};
    inside = arch(across, down);
    tosses = firstScreen(seededRng(seed), across * down);
    // What you have drawn is kept, from the middle outwards
    yours = Uint8Array.from({ length: across * down }, (_, i) => {
      if (!old.yours) return 1;
      const size = Math.min(old.across, old.down) / Math.min(across, down);
      const [u, v] = [Math.floor(((i % across) + 0.5 - across / 2) * size + old.across / 2), Math.floor((Math.floor(i / across) + 0.5 - down / 2) * size + old.down / 2)];
      return u >= 0 && v >= 0 && u < old.across && v < old.down ? old.yours[v * old.across + u] : 1;
    });
    for (const which of ['first', 'second'] as const) {
      pads[which]?.texture.dispose();
      pads[which] = { bits: tosses, texture: holes() };
    }
    screens.uFirst.value = pads.first.texture;
    screens.uSecond.value = pads.second.texture;
    screens.uCells.value.set(across * 2, down * 2);
    screens.uCell.value = cell;
    screens.uCorner.value.set(x, y);
    punch('first', showing === 'reused' ? secondFor('bird') : tosses);
    punch('second', secondFor(showing));
    aimShafts();
  };
  const unmark = () => { mark = -1; card.hide(); };
  const change = (show: Show) => {
    unmark();
    handed = true;
    wanted = show;
    hand = 0;
    if (calm) install(show);
    else if (started === null) started = shift > away() / 2 ? now - OUT : now;
    tell();
  };
  const talk = (line: string, seconds = 14) => { say(line); hint = now + seconds; };
  const setDrawing = (on: boolean) => {
    drawing = on;
    // While you draw, a finger moving up or down draws too, and does not scroll the page
    container.style.touchAction = on ? 'none' : '';
    container.style.cursor = on ? 'crosshair' : '';
  };
  const button = (text: string, label: string, press: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.setAttribute('aria-label', label);
    b.style.cssText = 'pointer-events:auto;cursor:pointer;border-radius:99px;padding:.3rem .8rem;background:rgb(4 5 12/.55);border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.95rem;color:inherit;transition:border-color .4s';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => { touched = now; press(); tell(); });
    row.append(b);
    return b;
  };
  const buttons = new Map<Show, HTMLButtonElement>();
  for (const name of ORDER) buttons.set(name, button(NAMES[name], `Exchange the second screen for one that shows: ${NAMES[name]}`, () => { setDrawing(false); const returned = pads.first.bits !== tosses; change(name); talk(swapped(name, returned)); }));
  buttons.set('yours', button('Draw', 'Draw a picture of your own on the wall', () => {
    if (drawing) { setDrawing(false); talk(DRAWN); return; }
    setDrawing(true);
    if (wanted !== 'yours') { yours.fill(1); change('yours'); }
    talk(DRAWING, 1e6);
  }));
  buttons.set('reused', button('Used twice', 'Show what happens when one first screen is used for two pictures', () => { setDrawing(false); change('reused'); talk(REUSED, 20); }));
  const tell = () => {
    buttons.forEach((b, name) => {
      const on = name === wanted;
      b.setAttribute('aria-pressed', String(on));
      b.style.borderColor = on ? 'rgb(255 205 130/.75)' : 'rgb(255 255 255/.16)';
    });
    buttons.get('yours')!.textContent = drawing ? 'Done' : 'Draw';
  };
  tell();

  /** The dot of the picture under a place on the screen, whether you point at the wall or at a brass screen */
  const under = (x: number, y: number) => {
    const { across, down, cell, x: left, y: top } = plan;
    const { uEye: { value: eye }, uLens: { value: lens }, uLook: { value: turn } } = shared;
    const d = new THREE.Vector3(((2 * x) / stage.size.w - 1) * lens.x + lens.z, (1 - (2 * y) / stage.size.h) * lens.y + lens.w, 1).applyMatrix3(turn);
    let across1 = eye.x - (d.x * eye.z) / d.z, high = eye.y - (d.y * eye.z) / d.z;
    if (across1 < 0) { const t = -eye.x / d.x; across1 = eye.z + d.z * t; high = eye.y + d.y * t; }
    const [c, r] = [Math.floor((across1 - left) / cell / 2), Math.floor((top - high) / cell / 2)];
    return { c, r, dot: c >= 0 && r >= 0 && c < across && r < down && inside[r * across + c] ? r * across + c : -1 };
  };
  let last: { c: number; r: number } | null = null;
  let lastAt = 0;
  const brush = (x: number, y: number) => {
    if (showing !== 'yours') return;
    const { across, down } = plan;
    const wide = 1 + across / 60;
    const to = under(x, y);
    const from = last && now - lastAt < 0.25 ? last : to;
    const steps = Math.max(1, Math.ceil(Math.hypot(to.c - from.c, to.r - from.r)));
    for (let k = 0; k <= steps; k++) {
      const [c, r] = [from.c + ((to.c - from.c) * k) / steps, from.r + ((to.r - from.r) * k) / steps];
      for (let v = Math.max(0, Math.floor(r - wide)); v <= Math.min(down - 1, r + wide); v++) for (let u = Math.max(0, Math.floor(c - wide)); u <= Math.min(across - 1, c + wide); u++) {
        if (Math.hypot(u - c, v - r) < wide) yours[v * across + u] = 0;
      }
    }
    last = to;
    lastAt = now;
    punch('second', secondFor('yours'));
  };

  /** Where the second screen stands at each moment of the opening */
  const story = (t: number) => {
    const go = (a: number, b: number, from: number, to: number) => from + (to - from) * smooth((t - a) / (b - a));
    if (t < CUE.close + 1.4) return go(CUE.second, CUE.close + 1.4, away() + 10, LAST);
    if (t < CUE.out) return go(CUE.close + 1.8, CUE.close + 1.8 + 2 * SLOW, LAST, 0);
    if (t < CUE.out + 2.2) return go(CUE.out + 0.3, CUE.out + 1.7, 0, 2);
    return go(CUE.out + 2.6, CUE.out + 2.6 + SLOW, 2, 0);
  };

  const wander = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
  stage.run((dt, clock) => {
    now = clock;
    const opening = !handed && clock < CUE.hand;
    if (opening && started === null && clock > CUE.swap && wanted === 'bird') { wanted = 'moon'; started = clock; tell(); }
    if (!handed && clock >= CUE.hand) { handed = true; touched = clock; }
    panel.style.visibility = handed ? 'visible' : 'hidden';
    panel.style.opacity = handed ? '1' : '0';
    // Left alone, the room exchanges the second screen now and then
    if (!calm && handed && !drawing && started === null && clock - touched > PATIENCE) {
      const next = ORDER[(ORDER.indexOf(showing as Name) + 1) % ORDER.length];
      touched = clock;
      const returned = pads.first.bits !== tosses;
      change(next);
      talk(swapped(next, returned), 9);
    }
    if (hint && clock > hint) { hint = 0; unmark(); say(INVITE); }

    // Let go, and the front screen glides back into line
    if (calm) { if (Math.abs(hand) < 0.4 && now - held > 0.3) hand = 0; }
    else if (clock - held > 1.6) {
      const far = Math.abs(hand);
      hand -= Math.sign(hand) * Math.min(far, dt * (far > LAST ? 2.6 * far : 0.15 + 0.75 * far));
    }
    if (Math.abs(hand) < 0.004) hand = 0;
    let place = handed ? 0 : story(clock);
    let dim = 1;
    if (started !== null) {
      const t = clock - started;
      if (t > OUT && showing !== wanted) install(wanted);
      const run = IN - SLOW;
      place = t < OUT ? away() * (t / OUT) ** 2 * (1.6 - 0.6 * t / OUT)
        : t < OUT + run ? LAST + (away() - LAST) * (1 - (t - OUT) / run) ** 3 : LAST * (1 - smooth((t - OUT - run) / SLOW));
      // A cloud passes while the first screen is exchanged as well
      if (wanted === 'reused' || pads.first.bits !== tosses) dim = Math.min(1, Math.max(0, Math.abs(t - OUT) * 1.6 - 0.1));
      if (t > OUT + IN) { started = null; if (showing !== wanted) started = clock; }
    }
    const goal = place + hand;
    shift += handed && started === null ? (goal - shift) * (calm ? 1 : 1 - Math.exp(-dt * 14)) : goal - shift;
    screens.uShift.value = Math.abs(shift) < 0.002 ? 0 : shift;
    const inLine = Math.abs(shift) < 0.12 ? 1 : 0;
    if (inLine && lock < 0.05) flare = 1;
    flare *= Math.exp(-dt * 0.9);
    lock += (inLine - lock) * (calm ? 1 : 1 - Math.exp(-dt * 3.2));
    shared.uLock.value = lock * (1 + (calm ? 0 : flare));
    screens.uSun.value = (1 + 0.14 * shared.uLock.value) * dim * (calm ? 1 : 0.94 + 0.06 * Math.sin(clock * 0.31) * Math.sin(clock * 0.173 + 1));

    const ease = calm ? 1 : 1 - Math.exp(-dt * 2);
    wander.x += (lean.x + (calm ? 0 : 0.045 * Math.sin(clock * 0.13)) - wander.x) * ease;
    wander.y += (lean.y + (calm ? 0 : 0.05 * Math.sin(clock * 0.17)) - wander.y) * ease;
    if (calm) back = 1;
    else if (handed) back += (1 - back) * (1 - Math.exp(-dt * 2.5));
    else back = smooth((clock - CUE.back + 0.6) / 7);
    lookAt(back, { x: wander.x * back + (1 - back) * (calm ? 0 : 0.005 * clock), y: wander.y * back });
    shared.uBold.value = 1 + 2 * (1 - back) ** 2;
    shared.uBack.value = back ** 3;
    shared.uBlur.value = 0.0035 * back ** 3;
    shared.uClock.value = calm ? 40 : clock;
    shared.uShow.value = calm ? 1 : smooth(clock / 1.8);
    if (mark >= 0) shared.uMark.value.set(mark % plan.across, Math.floor(mark / plan.across), 0, Math.min(1, shared.uMark.value.w + (calm ? 1 : dt * 4)));
    else shared.uMark.value.w = Math.max(0, shared.uMark.value.w - (calm ? 1 : dt * 4));
    const line = handed && started === null ? outOfLine(shift) : '';
    if (readout.textContent !== line) readout.textContent = line;
    paint(lightScene, glow);
  }, () => {
    const canvas = renderer.domElement;
    shared.uPixels.value.set(canvas.width, canvas.height);
    shared.uSharp.value = stage.rows / stage.size.h;
    const upright = stage.size.h > stage.size.w;
    if (!tosses || upright !== plan.upright) { lay(upright); unmark(); }
    frame();
  });

  return {
    drag(dx, _dy, at) {
      touched = now;
      if (drawing) { if (at) brush(at.x, at.y); return; }
      if (started !== null) return;
      handed = true;
      unmark();
      // Its shadow on the wall follows your hand, at a third of the pace so that single holes can be lined up
      const width = (plan.cell / FAR / shared.uLens.value.x) * (stage.size.w / 2);
      hand = Math.min(60, Math.max(-60, hand + dx / width / 3));
      held = now;
    },
    tap(x, y) {
      touched = now;
      if (drawing) { brush(x, y); talk(DRAWING, 1e6); return; }
      if (!handed) {
        // Skip to the end of the opening, bringing the second screen in if it has not come yet
        if (shift > away() / 2 && started === null) change(wanted);
        handed = true;
        talk(INVITE);
        return;
      }
      const { dot } = under(x, y);
      if (dot < 0 || started !== null) { unmark(); return; }
      mark = dot;
      hand = 0;
      const [first, second] = [pads.first.bits[dot], pads.second.bits[dot]];
      const { uEye: { value: eye }, uLens: { value: lens } } = shared;
      const { across, cell, x: left, y: top } = plan;
      const wall = { x: left + (2 * (dot % across) + 1) * cell, y: top - (2 * Math.floor(dot / across) + 1) * cell };
      card.show(first, second, showing === 'reused' ? ['Bird’s', 'Key’s'] : ['First', 'Second'], (((wall.x - eye.x) / eye.z - lens.z) / lens.x + 1) * stage.size.w / 2, (1 - ((wall.y - eye.y) / eye.z - lens.w) / lens.y) * stage.size.h / 2);
      talk(dotLine(first, second), 12);
    },
    hover(at) {
      if (calm) return;
      lean.x = at ? ((at.x / stage.size.w) * 2 - 1) * 0.13 : 0;
      lean.y = at ? (1 - (at.y / stage.size.h) * 2) * 0.14 : 0;
    },
    dispose() {
      setDrawing(false);
      for (const el of [shade, panel]) el.remove();
      card.dispose();
      for (const t of [grain, glow, pads.first.texture, pads.second.texture]) t.dispose();
      for (const s of scenes) s.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      stage.dispose();
    },
  };
}
