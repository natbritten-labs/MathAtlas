import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import {
  CARRY_FRAGMENT, GRID_VERTEX, INK_FRAGMENT, LIT_FRAGMENT, MEND_FRAGMENT, PRESSURE_FRAGMENT, PUSH_FRAGMENT, RELEASE_FRAGMENT, SPREAD_FRAGMENT,
} from './shaders';

const INKS = ['#ff9a1f', '#ff2f5e', '#1f8bff', '#12d6b0', '#8a3dff', '#ffd23d', '#ff5ac8', '#3df0ff'].map((c) => new THREE.Color(c));
/** The water reaches a little past the edges of the screen */
const MARGIN = 1.12;
const TICK = 1 / 60;

interface Pool { a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget; swap(): void; dispose(): void }

export function createRoom(container: HTMLElement, { calm }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.22, radius: 0.55, threshold: 0.6 }, sharpness: { max: 1.75, min: 0.8 }, glow: 0.6,
  });
  if (!stage) return null;
  const { renderer } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const reach = new THREE.Vector2(1, MARGIN);

  const pool = (w: number, h: number): Pool => {
    const make = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
    const p: Pool = { a: make(), b: make(), swap() { [p.a, p.b] = [p.b, p.a]; }, dispose() { p.a.dispose(); p.b.dispose(); } };
    return p;
  };
  let flow: Pool, pressure: Pool, ink: Pool, spare: Pool, stain: Pool;
  const flowCell = new THREE.Vector2();
  const inkCell = new THREE.Vector2();
  let shape = 0;
  const fill = () => {
    if (shape) [flow, pressure, ink, spare, stain].forEach((p) => p.dispose());
    shape = stage.size.w / stage.size.h;
    reach.set(shape * MARGIN, MARGIN);
    const rows = small ? 224 : 360;
    const [w, h] = [Math.round(rows * shape), rows];
    const inkRows = Math.round(Math.min(small ? 960 : 1440, stage.size.h * Math.max(1.5, Math.min(2, window.devicePixelRatio || 1)) * MARGIN));
    const inkColumns = Math.round(inkRows * shape);
    flow = pool(w, h);
    pressure = pool(w, h);
    spare = pool(w, h);
    ink = pool(inkColumns, inkRows);
    stain = pool(inkColumns, inkRows);
    flowCell.set(1 / w, 1 / h);
    inkCell.set(1 / inkColumns, 1 / inkRows);
  };

  // ---- one material for each thing that is done to the water
  const jets = { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 0, 0)) };
  const nozzle = { value: 0.07 };
  const line = new THREE.Vector4(0, 0, 0, 0);
  const brush = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) => new THREE.ShaderMaterial({
    vertexShader: GRID_VERTEX, fragmentShader, depthTest: false, depthWrite: false,
    uniforms: { uReach: { value: reach }, uCell: { value: flowCell }, ...uniforms },
  });
  const tex = () => ({ value: null as THREE.Texture | null });
  const brushes = {
    carry: brush(CARRY_FRAGMENT, { uFlow: tex(), uThing: tex(), uDt: { value: TICK } }),
    mend: brush(MEND_FRAGMENT, { uFlow: tex(), uThing: tex(), uCarried: tex(), uDt: { value: TICK }, uKeep: { value: 1 } }),
    push: brush(PUSH_FRAGMENT, {
      uFlow: tex(), uJet: jets, uNozzle: nozzle, uLine: { value: line }, uPush: { value: new THREE.Vector3() },
      uDrop: { value: new THREE.Vector4(0, 0, 0, 1) }, uPetals: { value: 5 }, uTilt: { value: 0 },
    }),
    spread: brush(SPREAD_FRAGMENT, { uFlow: tex() }),
    pressure: brush(PRESSURE_FRAGMENT, { uPressure: tex(), uSpread: tex() }),
    release: brush(RELEASE_FRAGMENT, { uFlow: tex(), uPressure: tex() }),
    ink: brush(INK_FRAGMENT, {
      uInk: tex(), uJet: jets, uNozzle: nozzle, uJetInk: { value: Array.from({ length: 6 }, () => new THREE.Color()) }, uClock: { value: 0 },
      uBlob: { value: Array.from({ length: 2 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uColour: { value: Array.from({ length: 2 }, () => new THREE.Color()) },
      uLine: { value: line }, uTrail: { value: new THREE.Vector4(0, 0, 0, 0) }, uWidth: { value: 0.03 },
    }),
  };
  const sheet = new THREE.Scene();
  const page = screenFiller(brushes.carry);
  sheet.add(page);
  const paint = (brush: THREE.ShaderMaterial, onto: Pool, textures: Record<string, Pool>, cell = flowCell) => {
    for (const [name, p] of Object.entries(textures)) brush.uniforms[name].value = p.a.texture;
    brush.uniforms.uCell.value = cell;
    page.material = brush;
    renderer.setRenderTarget(onto.b);
    renderer.render(sheet, stage.camera);
    renderer.setRenderTarget(null);
    onto.swap();
  };

  let jetting = 0; // how much longer the jets run
  let ticks = 0;
  const tick = () => {
    ticks++;
    if (jetting > 0) jetting -= TICK;
    else jets.value.forEach((j) => { j.w = 0; });
    brushes.ink.uniforms.uClock.value = ticks * TICK;
    const { carry, mend, push, spread, pressure: press, release, ink: stainBrush } = brushes;
    // The flow carries itself along
    mend.uniforms.uKeep.value = 0.9997;
    paint(carry, spare, { uFlow: flow, uThing: flow });
    paint(mend, flow, { uFlow: flow, uThing: flow, uCarried: spare });
    paint(push, flow, { uFlow: flow });
    paint(spread, spare, { uFlow: flow });
    for (let i = 0; i < (small ? 22 : 34); i++) paint(press, pressure, { uPressure: pressure, uSpread: spare });
    paint(release, flow, { uFlow: flow, uPressure: pressure });
    // And carries the ink
    mend.uniforms.uKeep.value = 0.9991;
    paint(stainBrush, ink, { uInk: ink }, inkCell);
    paint(carry, stain, { uFlow: flow, uThing: ink }, inkCell);
    paint(mend, ink, { uFlow: flow, uThing: ink, uCarried: stain }, inkCell);
    // Everything that was added is in the water now
    (stainBrush.uniforms.uBlob.value as THREE.Vector4[]).forEach((v) => { v.w = 0; });
    (push.uniforms.uPush.value as THREE.Vector3).z = 0;
    (push.uniforms.uDrop.value as THREE.Vector4).z = 0;
    (stainBrush.uniforms.uTrail.value as THREE.Vector4).w = 0;
    line.x = line.z;
    line.y = line.w;
  };

  const look = {
    uAspect: { value: 1 }, uInk: tex(), uReach: { value: reach }, uInkCell: { value: inkCell }, uLight: { value: 1 },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: LIT_FRAGMENT, uniforms: look, depthTest: false, depthWrite: false,
  })));

  const middle = -0.14; // a little below the words
  /** Jets that shoot towards the middle from the sides. Each half of a jet has its own colour. */
  const shoot = (angles: number[], inks: number[], speed = 1.5) => {
    const wide = stage.size.w / stage.size.h;
    nozzle.value = Math.min(0.075, wide * 0.1);
    jetting = Math.min(1.5, wide * 1.1);
    angles.forEach((a, i) => {
      // Start just inside the edge of the water, whichever edge the jet comes from
      const [dx, dy] = [-Math.cos(a), -Math.sin(a)];
      const away = Math.min(1.45, (wide * 1.02) / Math.max(1e-6, Math.abs(dx)), (dy > 0 ? 1.0 - middle : 1.0 + middle) / Math.max(1e-6, Math.abs(dy)));
      jets.value[i].set(dx * away, middle + dy * away, a, speed);
    });
    (brushes.ink.uniforms.uJetInk.value as THREE.Color[]).forEach((c, i) => c.copy(INKS[inks[i % inks.length]]));
  };

  let quiet = 0; // seconds since you last touched the water
  let turn = 0;
  let nextPuff = 11;
  let opened = false;
  let owed = 0;
  const TAU = 2 * Math.PI;
  // Three jets that meet, then two at a slant, then the first two again
  const shows: [number[], number[]][] = [
    [[-Math.PI / 2, -Math.PI / 2 + TAU / 3, -Math.PI / 2 - TAU / 3], [4, 6, 5, 1, 7, 2]],
    [[0.55, 0.55 + Math.PI], [3, 7, 6, 0]],
    [[0, Math.PI], [0, 1, 2, 3]],
  ];
  stage.run((dt, clock) => {
    if (!opened && (calm || clock > 0.5)) {
      opened = true;
      shoot([0, Math.PI], [0, 1, 2, 3]);
      if (calm) for (let i = 0; i < 300; i++) tick();
    }
    quiet += dt;
    if (!calm && clock > nextPuff && quiet > 5) {
shoot(...shows[turn % shows.length]);
      nextPuff = clock + 11;
      turn++;
    }
    if (opened && (!calm || quiet < 1.5)) {
      owed = Math.min(owed + dt, 2.5 * TICK);
      while (owed >= TICK) { tick(); owed -= TICK; }
    }
    look.uInk.value = ink.a.texture;
    look.uLight.value = 1.15;
  }, () => {
    look.uAspect.value = stage.size.w / stage.size.h;
    if (!shape || Math.abs(stage.size.w / stage.size.h - shape) > 0.02) fill();
  });

  const place = (at: { x: number; y: number }) => [
    ((2 * at.x) / stage.size.w - 1) * (stage.size.w / stage.size.h), 1 - (2 * at.y) / stage.size.h,
  ] as const;
  let last: { x: number; y: number; at: number } | null = null;
  let hue = 0;
  const stir = (at: { x: number; y: number }, strength: number, stained: number) => {
    const now = performance.now();
    const [x, y] = place(at);
    if (last && now - last.at < 120) {
      const time = Math.max(0.012, (now - last.at) / 1000);
      const [vx, vy] = [(x - last.x) / time, (y - last.y) / time];
      const speed = Math.hypot(vx, vy);
      const most = Math.min(1, 2.6 / Math.max(speed, 1e-6)) * strength;
      (brushes.push.uniforms.uPush.value as THREE.Vector3).set(vx * most, vy * most, 0.055);
      line.z = x;
      line.w = y;
      if (stained) {
        hue += Math.hypot(x - last.x, y - last.y) * 0.5;
        const i = Math.floor(hue) % INKS.length;
        const c = INKS[i].clone().lerp(INKS[(i + 1) % INKS.length], smooth(hue % 1));
        (brushes.ink.uniforms.uTrail.value as THREE.Vector4).set(c.r, c.g, c.b, stained);
      }
    } else line.set(x, y, x, y);
    last = { x, y, at: now };
    quiet = 0;
  };

  let petals = 5;
  return {
    drag(dx, dy, at) {
      if (at) stir(at, 0.8, 0.35);
      else {
        // The arrow keys push the water in the middle
        line.set(0, middle, dx * 0.003, middle - dy * 0.003);
        (brushes.push.uniforms.uPush.value as THREE.Vector3).set(-dx * 0.05, dy * 0.05, 0.12);
        quiet = 0;
      }
    },
    // A moving mouse stirs too, but gently, and leaves no ink
    hover(at) { if (at && !calm) stir(at, 0.35, 0); },
    tap(x, y) {
      const [px, py] = place({ x, y });
      const { push, ink: stainBrush } = brushes;
      (push.uniforms.uDrop.value as THREE.Vector4).set(px, py, 1.5, 0.13);
      push.uniforms.uPetals.value = petals;
      push.uniforms.uTilt.value = px * 7 + py * 3;
      petals = petals === 7 ? 3 : petals + 1;
      const blobs = stainBrush.uniforms.uBlob.value as THREE.Vector4[];
      const colours = stainBrush.uniforms.uColour.value as THREE.Color[];
      hue += 1.4;
      const i = Math.floor(hue);
      blobs[0].set(px, py, 0.16, 1.0);
      colours[0].copy(INKS[i % INKS.length]);
      blobs[1].set(px, py, 0.09, 1.3);
      colours[1].copy(INKS[(i + 3) % INKS.length]);
      quiet = 0;
    },
    dispose() {
      if (shape) [flow, pressure, ink, spare, stain].forEach((p) => p.dispose());
      Object.values(brushes).forEach((b) => b.dispose());
      page.geometry.dispose();
      stage.dispose();
    },
  };
}
