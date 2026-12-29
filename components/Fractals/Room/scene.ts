import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { bottomOf, copyNear, DIVES, shift, type Copy } from '@/lib/fractals/dive';
import { referenceOrbit } from '@/lib/fractals/escape';
import { fromFixed } from '@/lib/fractals/fixed';
import { PICTURE_FRAGMENT, VIEW_FRAGMENT } from './shaders';

/** Doublings a second */
const SPEED = 1.45;
/** Smaller than this, the numbers on a graphics card run out */
const DEEPEST = 1e-33;
const LAYERS = 5;

type Pair = [number, number];
const times = (a: Pair, b: Pair): Pair => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const turn = (angle: number): Pair => [Math.cos(angle), Math.sin(angle)];

/** One picture along the way. Its centre is measured from the centre of the dive. */
interface Picture { target: THREE.WebGLRenderTarget; x: number; y: number; half: number; angle: number; done: number; shown: number }
interface Dive { copy: Copy; length: number; angle: number; orbit: THREE.DataTexture; found: string | null }
interface View { x: number; y: number; half: number; angle: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.09, radius: 0.25, threshold: 0.6 }, sharpness: { max: 1.6, min: 0.8 }, glow: 0.2,
  });
  if (!stage) return null;
  const { renderer } = stage;
  /** How the whole set is framed, and so also how a copy of it is framed at the end of a dive */
  const FRAME = { half: Math.max(1.42, (0.98 * container.clientHeight) / Math.max(1, container.clientWidth)), x: -0.62 };
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }

  const uniforms = {
    uAspect: { value: 1 }, uPicture: { value: Array<THREE.Texture | null>(LAYERS).fill(null) },
    uPlace: { value: Array.from({ length: LAYERS }, () => new THREE.Vector4()) },
    uFit: { value: Array.from({ length: LAYERS }, () => new THREE.Vector4()) },
    uDrift: { value: 0 }, uLight: { value: 0 }, uPixel: { value: 0.001 }, uShift: { value: 0.08 },
    uTouch: { value: new THREE.Vector3() },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: VIEW_FRAGMENT, uniforms, depthTest: false, depthWrite: false,
  })));

  // ---- working out pictures, a strip at a time, ahead of where you are
  const painter = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: PICTURE_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: {
      uOrbit: { value: null }, uEnd: { value: 0 }, uSteps: { value: 0 }, uCentre: { value: new THREE.Vector2() }, uTurn: { value: new THREE.Vector2() },
      uGuide: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2() }, uHalf: { value: 1 }, uAspect: { value: 1 }, uShallow: { value: true },
    },
  });
  const easel = new THREE.Scene();
  easel.add(screenFiller(painter));
  let aspect = 1;
  let rows = 256;
  const spare: THREE.WebGLRenderTarget[] = [];
  const canvas = () => {
    const w = Math.round(rows * aspect);
    let target = spare.pop();
    while (target && (target.width !== w || target.height !== rows)) { target.dispose(); target = spare.pop(); }
    return target ?? new THREE.WebGLRenderTarget(w, rows, {
      type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    });
  };
  const paint = (picture: Picture, dive: Dive, strip: number) => {
    const { target } = picture;
    const u = painter.uniforms;
    const { copy } = dive;
    const small = Math.hypot(...copy.size);
    u.uOrbit.value = dive.orbit;
    u.uEnd.value = copy.period;
    u.uSteps.value = picture.half > 0.01 ? 700 : Math.max(900, copy.period * 12);
    u.uCentre.value.set(picture.x, picture.y);
    u.uTurn.value.set(...turn(picture.angle));
    u.uGuide.value.set(fromFixed(copy.centre.re), fromFixed(copy.centre.im));
    u.uSize.value.set(small, Math.atan2(copy.size[1], copy.size[0]));
    u.uHalf.value = picture.half;
    u.uAspect.value = target.width / target.height;
    u.uShallow.value = picture.half > 1e-4;
    const from = picture.done;
    picture.done = Math.min(target.height, from + strip);
    target.scissorTest = true;
    target.scissor.set(0, from, target.width, picture.done - from);
    // The small versions for smooth shrinking are made once, with the last strip
    target.texture.generateMipmaps = picture.done === target.height;
    renderer.setRenderTarget(target);
    renderer.render(easel, stage.camera);
    renderer.setRenderTarget(null);
  };
  const finished = (p: Picture) => p.done >= p.target.height;

  // ---- the way down
  const startDive = (copy: Copy, found: string | null): Dive => {
    const { z } = referenceOrbit({ kind: 'mandelbrot' }, copy.centre, copy.period);
    const width = 1024;
    const data = new Float32Array(width * Math.ceil(z.length / 2 / width) * 2);
    data.set(z);
    const orbit = new THREE.DataTexture(data, width, data.length / 2 / width, THREE.RGFormat, THREE.FloatType);
    orbit.needsUpdate = true;
    return { copy, found, orbit, length: Math.log2(1 / Math.hypot(...copy.size)), angle: Math.atan2(copy.size[1], copy.size[0]) };
  };
  /** Where a dive begins: at the whole set, or wherever you were when you tapped */
  let origin = { level: 0, x: 0, y: 0, angle: 0 };
  const homeOf = (dive: Dive) => ({
    level: 0, x: FRAME.x - fromFixed(dive.copy.centre.re), y: -fromFixed(dive.copy.centre.im), angle: 0,
  });
  /** The view after `level` doublings. The target glides to the middle, and the copy arrives upright. */
  const viewAt = (dive: Dive, from: typeof origin, level: number): View => {
    const gone = level - from.level;
    const whole = Math.max(1, dive.length - from.level);
    const glide = Math.pow(2, -gone) * (1 - smooth(gone / Math.min(9, whole)));
    const end = times(dive.copy.size as Pair, [FRAME.x, 0]);
    let swing = dive.angle - from.angle;
    swing -= 2 * Math.PI * Math.round(swing / 2 / Math.PI);
    return {
      x: from.x * glide + end[0] * (1 - glide), y: from.y * glide + end[1] * (1 - glide),
      half: FRAME.half * Math.pow(2, -level), angle: from.angle + swing * smooth(gone / whole),
    };
  };

  let which = 0;
  let dive = startDive(bottomOf(DIVES[0]), DIVES[0].found);
  origin = homeOf(dive);
  let level = 0;
  let pictures: Picture[] = [];
  let painted = -1; // the next whole level to paint
  // While you look at a copy, the next dive is prepared behind it
  let next: { dive: Dive; pictures: Picture[]; painted: number } | null = null;
  let melt = 0;
  let waited = 0;

  const begin = (d: Dive, from: typeof origin, at: number): Picture => {
    const { x, y, angle } = viewAt(d, from, at + 0.35);
    // One picture reaches a little past the edges of the screen
    return { target: canvas(), x, y, angle, half: FRAME.half * Math.pow(2, -at) * 1.1, done: 0, shown: 0 };
  };
  const drop = (list: Picture[]) => { list.forEach((p) => spare.push(p.target)); };

  let speed = 0;
  let strip = 64;
  /** Do a frame's worth of painting */
  const work = (list: Picture[], d: Dive, from: typeof origin, to: number, at: number, most: number): number => {
    const current = list.find((p) => !finished(p));
    if (current) { paint(current, d, most); return at; }
    if (at > to) return at;
    list.push(begin(d, from, at));
    paint(list[list.length - 1], d, most);
    return at + 1;
  };

  const look = { x: 0, y: 0 };
  let still = 9;
  let now = 0;
  let view = viewAt(dive, origin, 0);
  const touch = uniforms.uTouch.value;

  const show = (list: Picture[]) => {
    for (let i = 0; i < LAYERS; i++) {
      const p = list[i];
      uniforms.uFit.value[i].y = 0;
      uniforms.uPicture.value[i] = p?.target.texture ?? list[0]?.target.texture ?? null;
      if (!p) continue;
      const scale = view.half / p.half;
      const spin = times(turn(view.angle - p.angle), [scale, 0]);
      const pan = times(turn(view.angle), [look.x * view.half, look.y * view.half]);
      const away = times(turn(-p.angle), [(view.x + pan[0] - p.x) / p.half, (view.y + pan[1] - p.y) / p.half]);
      uniforms.uPlace.value[i].set(...spin, ...away);
      uniforms.uFit.value[i].set(p.target.width / p.target.height, smooth(p.shown), Math.log2(1 / scale), Math.max(0, Math.log2((scale * p.target.height) / stage.rows)));
    }
  };

  stage.run((dt, clock) => {
    now = clock;
    const last = dive.length;
    const ending = level >= last - 0.02;
    const bottom = Math.ceil(last);
    // Paint faster when there is less in hand
    const lead = painted - 1 - level;
    const most = calm || now < 0.6 ? rows : Math.ceil(strip * (lead < 1.2 ? 2.2 : 1));
    if (painted <= Math.min(bottom, level + 3.2) || pictures.some((p) => !finished(p))) {
      painted = work(pictures, dive, origin, bottom, painted, most);
    } else if (ending || last - level < 3) {
      if (!next) {
        const route = DIVES[(which + 1) % DIVES.length];
        next = { dive: startDive(bottomOf(route), route.found), pictures: [], painted: -1 };
      }
      if (next.painted <= 3 || next.pictures.some((p) => !finished(p))) {
        next.painted = work(next.pictures, next.dive, homeOf(next.dive), 3, next.painted, most);
      }
    }
    for (const p of [...pictures, ...(next?.pictures ?? [])]) if (finished(p)) p.shown = calm ? 1 : Math.min(1, p.shown + dt * 2.5);

    if (!calm) {
      // Never fall past the last finished picture
      const ready = pictures.filter(finished).reduce((most, p) => Math.max(most, Math.log2((FRAME.half * 1.1) / p.half)), -1);
      const goal = SPEED * smooth((now - 2.2) / 5) * Math.min(1, Math.max(0, (ready - level + 0.1) / 0.8)) * Math.min(1, (last - level) / 2 + 0.02);
      speed += (goal - speed) * (1 - Math.exp(-dt * 2.5));
      level = Math.min(last, level + speed * dt);
      still += dt;
      const back = 1 - Math.exp(-dt * 1.1 * smooth((still - 1.2) / 1.5));
      look.x -= look.x * back;
      look.y -= look.y * back;
    }
    if (ending) {
      if (waited === 0 && dive.found) say(dive.found);
      waited += dt;
    }
    // The copy turns into the whole set itself, line upon line, and the fall begins again
    if (next && waited > 4.5 && next.pictures.filter(finished).length >= 3) melt = Math.min(1, melt + dt / 3);
    view = viewAt(dive, origin, level);
    if (melt >= 1 && next) {
      drop(pictures);
      dive.orbit.dispose();
      ({ dive, pictures, painted } = next);
      next = null;
      which = (which + 1) % DIVES.length;
      origin = homeOf(dive);
      level = speed = melt = waited = 0;
      view = viewAt(dive, origin, 0);
    }
    // Forget the pictures you have passed
    const passed = pictures.filter((p) => p.half > view.half * 9);
    drop(passed);
    pictures = pictures.filter((p) => !passed.includes(p));

    const layers = pictures.filter((p) => p.shown > 0).sort((a, b) => b.half - a.half).slice(-(melt ? 2 : LAYERS));
    if (melt && next) {
      // The next dive's pictures of the whole set, laid exactly over the copy
      const { size } = dive.copy;
      const small = Math.hypot(...size);
      const c: Pair = [fromFixed(next.dive.copy.centre.re), fromFixed(next.dive.copy.centre.im)];
      for (const p of next.pictures.slice(0, 3)) {
        const [x, y] = times(size as Pair, [p.x + c[0], p.y + c[1]]);
        layers.push({ ...p, x, y, half: p.half * small, angle: p.angle + dive.angle, shown: melt });
      }
    }
    show(layers);
    uniforms.uDrift.value = calm ? 0.4 : clock * 0.05;
    uniforms.uLight.value = calm ? 1 : smooth(clock / 2.5);
    touch.z *= Math.exp(-dt * 2.2);
  }, () => {
    aspect = stage.size.w / stage.size.h;
    uniforms.uAspect.value = aspect;
    uniforms.uPixel.value = 2 / stage.rows;
    const wanted = Math.round(Math.min(stage.rows * 1.25, Math.sqrt(4.2e6 / aspect)) / 16) * 16;
    if (Math.abs(wanted - rows) > 32) rows = wanted;
    strip = Math.ceil((rows * SPEED * 1.5) / 60);
  });

  return {
    drag(dx, dy) {
      still = 0;
      look.x = Math.min(0.7, Math.max(-0.7, look.x - (2 * dx) / stage.size.h));
      look.y = Math.min(0.7, Math.max(-0.7, look.y + (2 * dy) / stage.size.h));
    },
    tap(x, y) {
      if (melt > 0) return;
      const sx = ((2 * x) / stage.size.w - 1) * aspect;
      const sy = 1 - (2 * y) / stage.size.h;
      touch.set(sx, sy, 1);
      const at = times(turn(view.angle), [(sx + look.x) * view.half, (sy + uniforms.uShift.value + look.y) * view.half]);
      const point = shift(dive.copy.centre, view.x + at[0], view.y + at[1]);
      // The nearest copy worth the journey: look under your finger first, then in wider and wider rings
      let copy: Copy | null = null;
      for (const ring of [0, 0.04, 0.09, 0.16, 0.26, 0.4, 0.6, 0.9]) {
        for (let k = 0; k < (ring ? 10 : 1) && !copy; k++) {
          const [ox, oy] = turn((k * Math.PI) / 5 + ring * 40);
          const found = copyNear(shift(point, ox * ring * view.half, oy * ring * view.half), view.half * 0.02, 4000);
          const small = found ? Math.hypot(...found.size) : 0;
          if (small > DEEPEST && small < view.half * 0.0004) copy = found;
        }
        if (copy) break;
      }
      if (!copy) return;
      // Measure everything from the new centre
      const move: Pair = [fromFixed(dive.copy.centre.re - copy.centre.re), fromFixed(dive.copy.centre.im - copy.centre.im)];
      for (const p of pictures) { p.x += move[0]; p.y += move[1]; }
      const unfinished = pictures.filter((p) => !finished(p));
      drop(unfinished);
      pictures = pictures.filter(finished);
      dive.orbit.dispose();
      dive = startDive(copy, 'And there is the whole set again.');
      const turned = turn(view.angle);
      const pan = times(turned, [look.x * view.half, look.y * view.half]);
      origin = { level, x: view.x + move[0] + pan[0], y: view.y + move[1] + pan[1], angle: view.angle };
      look.x = look.y = waited = 0;
      painted = Math.floor(level) + 1;
      if (calm) {
        level = Math.min(dive.length, level + 6);
        painted = Math.floor(level) - 1;
      }
      view = viewAt(dive, origin, level);
    },
    dispose() {
      drop(pictures);
      if (next) { drop(next.pictures); next.dive.orbit.dispose(); }
      spare.forEach((t) => t.dispose());
      dive.orbit.dispose();
      painter.dispose();
      easel.children.forEach((c) => (c as THREE.Mesh).geometry.dispose());
      stage.dispose();
    },
  };
}
