import * as THREE from 'three';
import { createStage, SCREEN_VERTEX, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { addNotes, NARROW, pureNote, type Notes } from '@/lib/string-theory/worldsheet';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { createPanel } from './panel';
import {
  CAUSTIC_FRAGMENT, CAUSTIC_VERTEX, DUST_FRAGMENT, DUST_VERTEX, FLOOR_FRAGMENT, FLOOR_VERTEX, GLASS_FRAGMENT, GLASS_VERTEX, HAZE_FRAGMENT, HILL,
  LINES_FRAGMENT, LINES_VERTEX, LOOP_FRAGMENT, LOOP_VERTEX, WAKE_FRAGMENT, WAKE_VERTEX,
} from './shaders';
import { createVessel, THIN, tight } from './vessel';
import { describeNote, describePluck, FACTS, OWN_NOTES, TIMES } from './words';

/** Height of the first loop over the water */
const FOOT = 0.4;

/** How far the moment now is lifted here, as in the shader */
const hill = (x: number, z: number) => {
  const r = x * x + z * z;
  return (-HILL.round * r) / (1 + HILL.flat * r) + HILL.wave * Math.sin(1.1 * x + 0.7) * Math.sin(0.9 * z - 0.5);
};

/** What the first loop plays, one after another. The last is what it plays when time begins to be drawn. */
const TUNES: Notes[] = [
  pureNote(2, 0.09, 0.09),
  pureNote(3, 0.075, 0.075, 1),
  pureNote(6, 0.09, 0),
  addNotes(pureNote(5, 0.055, 0.018, 0.4), pureNote(8, 0, 0.032, 2)),
];

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const tall = container.clientHeight > 1.1 * container.clientWidth;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.13, radius: 0.35, threshold: 0.95 }, sharpness: { max: small ? 2 : 1.75, min: 0.8 }, samples: 4, glow: 0.25,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;

  const fine = small ? 20 : 40;
  const step = fine / 32;
  /** Height of a row of glass */
  const rise = (tall ? 0.0248 : 0.0186) / step;
  const vessel = createVessel(fine, tall ? NARROW : 1, rise);
  const { rows, cells } = vessel;

  // ---- when: rows of glass, counted from the first whole vessel
  const BEGIN = rows + Math.round(114 * step);  // the first loop, alone
  const PART = rows + 176 * step;            // where it becomes two
  const PICTURE = rows + Math.round(308 * step); // one stem, a window where two branches joined again, and five mouths
  const SLOW = 1.1 * step;
  /** The rims rise from the water as the glass grows, and stay at about this height. After that the old glass sinks. */
  const RISE = tall ? 4.5 : 3.2;
  const levelAt = (grown: number) => { const g = (0.9 * grown * rise) / RISE; return FOOT + (RISE * g) / (1 + g ** 3) ** (1 / 3); };
  const FULL = levelAt(PICTURE - BEGIN);
  /** How deep under the rim the glass has become a stem */
  const LIP = tall ? 0.62 : 0.5;
  /** Rows a second while there is one loop, and while the vessel grows */
  const [EARLY, GROWING] = [(PART - BEGIN) / (TIMES.part - TIMES.time), (PICTURE - PART) / (TIMES.over - TIMES.part)];

  const spin = new THREE.Group();
  scene.add(spin);
  const shared = {
    uNow: { value: 0 }, uLast: { value: 0 }, uRows: { value: rows }, uRise: { value: rise }, uLevel: { value: FOOT }, uTall: { value: FULL }, uLip: { value: LIP }, uThin: { value: THIN }, uHue: { value: 2.85 / FULL }, uCells: { value: cells }, uTurn: { value: (2 * Math.PI) / cells },
    uGrown: { value: 0 }, uScreen: { value: new THREE.Vector2(1, 1) }, uAspect: { value: 1 }, uTime: { value: 0 }, uDawn: { value: 1 }, uPixel: { value: 1 }, uRing: { value: vessel.ring },
    uGlow: { value: 1 },
  };
  /** Glass over glass: light is added, and what lies behind is dimmed */
  const over = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor } as const;
  const plus = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
  const put = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, order: number, onto: THREE.Object3D = scene) => {
    // Drawn in pieces, one for each run of rows
    const mesh = new THREE.Mesh(geometry, geometry === vessel.glass ? [material] : material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    onto.add(mesh);
    return mesh;
  };
  const wall = (mirror: number, back: number) => new THREE.ShaderMaterial({
    vertexShader: GLASS_VERTEX, fragmentShader: GLASS_FRAGMENT, uniforms: { ...shared, uMirror: { value: mirror }, uBack: { value: back } }, side: THREE.DoubleSide, ...over,
  });
  // ---- strips for the loops, and sheets of light on the floor
  const strip = (steps: number[]) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('corner', new THREE.Float32BufferAttribute(steps.flatMap((y) => [0, y, 1, y]), 2));
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(steps.length * 6), 3));
    g.setIndex(steps.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]));
    g.instanceCount = cells;
    return g;
  };
  const band = strip([-1, 1]);
  const loop = (wide: number, mirror: number, gain: number) => new THREE.ShaderMaterial({
    vertexShader: LOOP_VERTEX, fragmentShader: LOOP_FRAGMENT, side: THREE.DoubleSide, ...over,
    uniforms: { ...shared, uWide: { value: wide }, uMirror: { value: mirror }, uGain: { value: gain } },
  });
  // What the floor mirrors is drawn first, small and by itself, and then blurred
  const below = new THREE.Scene();
  const spinBelow = new THREE.Group();
  below.add(spinBelow);
  put(vessel.glass, wall(-1, 1), 1, spinBelow);
  put(vessel.glass, wall(-1, 0), 2, spinBelow);
  put(band, loop(0.02, -1, 1), 3, spinBelow);
  const mirrored = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const haze = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERTEX, fragmentShader: HAZE_FRAGMENT, uniforms: { ...shared, uHaze: { value: 1 }, uLevel: { value: 0 } }, ...plus });
  const air0 = screenFiller(haze);
  air0.renderOrder = 0;
  scene.add(air0);
  put(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: FLOOR_VERTEX, fragmentShader: FLOOR_FRAGMENT, uniforms: { ...shared, uMirrored: { value: mirrored.texture } }, ...plus }), 4);
  const rays = Array.from({ length: 23 }, (_, i) => (i - 8) / 14).map((y) => (y < 0 ? y * 1.75 : y));
  const caustic = new THREE.ShaderMaterial({ vertexShader: CAUSTIC_VERTEX, fragmentShader: CAUSTIC_FRAGMENT, side: THREE.DoubleSide, uniforms: { ...shared, uGain: { value: 1 } }, ...plus });
  put(strip(rays), caustic, 5, spin);
  const entry = new THREE.ShaderMaterial({ vertexShader: WAKE_VERTEX, fragmentShader: WAKE_FRAGMENT, side: THREE.DoubleSide, uniforms: { ...shared, uRing: { value: vessel.wake }, uGain: { value: 0 } }, ...plus });
  const wake = put(strip(Array.from({ length: 41 }, (_, i) => (i / 40) ** 1.5)), entry, 6, spin);
  put(vessel.glass, wall(1, 1), 7, spin);
  put(vessel.glass, wall(1, 0), 8, spin);
  const core = loop(0.0125, 1, 1);
  put(band, core, 9, spin);

  // ---- the histories of points, down the middle of the glass at the first parting
  const thread = strip([-1, 1]);
  const after = PART + 28 * step;
  const corner = PART - 15 * step; // inside the glass, just under its saddle
  thread.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, BEGIN, 0, 0, corner, 0, 0, corner]), 3));
  thread.setAttribute('aTo', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, corner, 0, 0, after, 0, 0, after]), 3));
  thread.instanceCount = 3;
  const lines = new THREE.ShaderMaterial({
    vertexShader: LINES_VERTEX, fragmentShader: LINES_FRAGMENT, side: THREE.DoubleSide, ...plus,
    uniforms: { ...shared, uNow: { value: 0 }, uGain: { value: 0 } },
  });
  const points = put(thread, lines, 10, spin);

  const motes = small ? 70 : 170;
  const air = new THREE.BufferGeometry();
  air.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * motes), 3));
  air.setAttribute('aDust', new THREE.Float32BufferAttribute(Float32Array.from({ length: 4 * motes }, Math.random), 4));
  const dust = new THREE.Points(air, new THREE.ShaderMaterial({ vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms: { ...shared, uWide: { value: tall ? 5 : 12 }, uGain: { value: 1 } }, ...plus }));
  dust.frustumCulled = false;
  dust.renderOrder = 11;
  scene.add(dust);

  // ---- the eye
  const aim = new THREE.Vector3();
  let lens = 30;
  /** `out` runs from 0, close to one loop, to 1, when the whole plant is seen, from a little over its mouths. The eye rises with the loops. */
  const pose = (out: number) => {
    const near = tall ? 8 : 4.6;
    const far = tall ? 14.8 : 7.9;
    const wide = near * (far / near) ** out;
    const late = smooth((out - 0.25) / 0.75);
    const high = 0.62 + ((tall ? 0.38 : 0.36) - 0.62) * late;
    // A narrow window sees the vessel from further off
    const narrow = tall ? 1 : Math.max(1, 1.5 / camera.aspect);
    camera.fov = 2 * Math.atan(Math.tan(((lens + (tall ? 6 : 9) * late) * Math.PI) / 360) * narrow) * (180 / Math.PI);
    camera.updateProjectionMatrix();
    shared.uPixel.value = stage.rows / (2 * Math.tan((camera.fov * Math.PI) / 360));
    aim.set(0, shared.uLevel.value + (tall ? 0.45 : 0.32) - (tall ? 1.95 : 1.42) * late, 0);
    camera.position.set(0, aim.y + Math.sin(high) * wide, Math.cos(high) * wide);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    // Where the floor ends, on the screen
    haze.uniforms.uLevel.value = Math.tan(-high) / Math.tan((camera.fov * Math.PI) / 360) + 0.5;
  };

  // ---- time
  let clock = 0;
  let now = BEGIN;
  let pace = EARLY;
  let turn = 0;
  let tilt = 0;
  let sway = 0;
  if (calm) {
    vessel.begin(PICTURE - Math.round(260 * step));
    now = PICTURE;
  }

  // ---- plucking
  let pull: { cell: number; x: number; y: number; height: number } | null = null;
  let turning = false;
  let sound = false;
  let haste = 0; // after a pluck time hurries for a moment
  let ring = 0; // how far a pluck let go in calm still has to run
  const spot = new THREE.Vector3();
  /** The cell of a loop nearest to a place on the screen, and how far it is, in pixels */
  const nearest = (x: number, y: number) => {
    const data = vessel.ring.image.data as Float32Array;
    let best = { cell: 0, far: 1e9, outX: 0, outY: 0 };
    const seen = (cell: number, push: number) => {
      const [a, b] = [data[4 * (cells + cell)], data[4 * (cells + cell) + 1]];
      const [tx, tz] = [data[4 * a] - data[4 * b], data[4 * a + 1] - data[4 * b + 1]];
      const long = Math.hypot(tx, tz) || 1;
      spot.set(data[4 * cell] + (push * tz) / long, 0, data[4 * cell + 1] - (push * tx) / long);
      spot.setY(shared.uLevel.value + hill(spot.x, spot.z) * smooth(shared.uLevel.value / FULL)).applyMatrix4(spin.matrixWorld).project(camera);
      return [((spot.x + 1) / 2) * size.w, ((1 - spot.y) / 2) * size.h];
    };
    for (let cell = 0; cell < cells; cell++) {
      const [px, py] = seen(cell, 0);
      const far = Math.hypot(px - x, py - y);
      if (far < best.far) best = { cell, far, outX: px, outY: py };
    }
    const [ox, oy] = seen(best.cell, 0.1);
    best.outX = (ox - best.outX) * 10;
    best.outY = (oy - best.outY) * 10;
    return best;
  };
  let told = 0;
  const letGo = () => {
    if (!pull) return;
    const heard = Math.abs(pull.height) > 0.01 ? vessel.release() : (vessel.drop(), []);
    pull = null;
    if (calm) ring = 34 * step;
    haste = 1;
    if (heard.length) say(told % 2 ? FACTS[(told >> 1) % FACTS.length] : describePluck(heard));
    told++;
  };
  const up = () => { letGo(); turning = false; };
  container.addEventListener('pointerup', up);
  container.addEventListener('pointercancel', up);
  const panel = createPanel(container, tall, (n) => {
    vessel.play(n);
    say(n ? describeNote(n) : OWN_NOTES);
    if (calm) ring = 90 * step;
  });

  let shown = false;
  stage.run((dt, time) => {
    clock = time;
    const drawn = clock - TIMES.time;
    if (calm) {
      const go = Math.min(ring, dt * 60 * step);
      ring -= go;
      now += go;
    } else if (drawn > 0) {
      // Time starts gently, hurries while the vessel grows, and then settles
      const wanted = clock > TIMES.over ? SLOW : clock > TIMES.part ? GROWING : EARLY;
      pace += (wanted - pace) * (1 - Math.exp(-dt * 1.2));
      now += (pace + 7 * step * haste) * dt;
      haste *= Math.exp(-dt * 1.1);
    }
    const level = levelAt(Math.max(0, now - BEGIN));
    shared.uLevel.value = level;
    if (calm || drawn > 0) {
      if (!sound && !calm) { sound = true; vessel.begin(BEGIN, { notes: TUNES[3], from: 0 }); }
      vessel.run(now, level / rise, LIP);
    } else {
      // One loop, and no time yet
      const each = (TIMES.time - 1 - 1.5) / TUNES.length;
      const parts = TUNES.map((notes, i): [Notes, number] => [notes, smooth((clock - i * each) / 1.3 + (i ? 0 : 1)) * (i < 3 ? 1 - smooth((clock - (i + 1) * each) / 1.3) : 1)]);
      // Until time is drawn, it can run faster
      const left = -drawn;
      vessel.solo(BEGIN, BEGIN - (left + 1.5 * left ** 2 / (left + 3)) * 2.1 * EARLY, parts);
    }
    shared.uNow.value = now - Math.floor((vessel.last - 1) / rows) * rows;
    shared.uLast.value = (((vessel.last - 1) % rows) + rows) % rows;
    shared.uGrown.value = calm ? rows : Math.max(0, now - BEGIN);
    shared.uTime.value = calm ? 0 : clock;
    shared.uDawn.value = calm ? 1 : smooth(clock / 2.5);
    core.uniforms.uGain.value = calm ? 1 : smooth(clock / 1.5);

    const out = calm ? 1 : 0.6 * smooth((clock - TIMES.time - 1) / 8.5) + 0.4 * smooth((clock - TIMES.part - 2) / 14);
    pose(out);
    sway += calm || turning || pull ? 0 : dt;
    // It keeps turning, very slowly, and you see it from every side
    spin.rotation.y = turn + (calm ? 0 : 0.014 * (sway - TIMES.over));
    spin.rotation.x = tilt;
    spin.updateMatrixWorld();
    spinBelow.rotation.copy(spin.rotation);
    // The higher the loops, the less of their light falls on the water
    const high = level - FOOT;
    caustic.uniforms.uGain.value = 1 / (1 + 2.6 * high);
    shared.uGlow.value = 1 / (1 + 0.8 * high);
    const under = now - BEGIN - level / rise; // how much glass has sunk
    wake.visible = calm || under > 4;
    entry.uniforms.uGain.value = calm ? 1 : smooth((under - 4) / (25 * step));
    haze.uniforms.uHaze.value = shared.uDawn.value * (0.35 + 0.65 * out);

    const wide = smooth((clock - TIMES.part + 2) / 2) * (1 - smooth((clock - TIMES.whole + 1) / 3));
    points.visible = !calm && wide > 0;
    lines.uniforms.uGain.value = wide;
    lines.uniforms.uNow.value = now;
    if (points.visible) {
      const ends = thread.getAttribute('aTo') as THREE.InstancedBufferAttribute;
      [0, cells / 2].forEach((cell, i) => {
        const [x, z] = vessel.middleOf(cell, Math.round(after), tight((now - after) * rise, LIP));
        ends.setXY(i + 1, x, z);
      });
      ends.needsUpdate = true;
    }
    renderer.setRenderTarget(mirrored);
    renderer.render(below, camera);
    renderer.setRenderTarget(null);
    if (!shown && (calm || clock > TIMES.over)) { shown = true; panel.show(); }
  }, () => {
    lens = tall ? 34 : 30;
    camera.near = 0.5;
    camera.far = 80;
    shared.uAspect.value = camera.aspect;
    shared.uScreen.value.set(size.w, size.h).multiplyScalar(stage.rows / size.h);
    mirrored.setSize(Math.ceil(shared.uScreen.value.x / 2), Math.ceil(shared.uScreen.value.y / 2));
  });

  const ready = () => calm || clock > TIMES.time + 1;
  return {
    drag(dx, dy, at) {
      if (at && !turning && !pull && ready()) {
        const near = nearest(at.x - dx, at.y - dy);
        if (near.far < 34) pull = { cell: near.cell, x: near.outX, y: near.outY, height: 0 };
      }
      if (pull) {
        // Pull along the way outwards, as it looks from here. A finger can only pull sideways.
        const size2 = pull.x ** 2 + pull.y ** 2;
        const most = vessel.limit(pull.cell);
        pull.height = Math.min(most, Math.max(-0.45 * most, pull.height + (dx * pull.x + dy * pull.y) / Math.max(900, size2)));
        vessel.hold(pull.cell, pull.height);
        return;
      }
      turning = Boolean(at);
      turn += dx * 0.005;
      tilt = Math.min(0.22, Math.max(-0.12, tilt + dy * 0.002));
    },
    tap(x, y) {
      if (!ready()) return;
      const near = nearest(x, y);
      pull = { cell: near.cell, x: 0, y: 0, height: 0.8 * vessel.limit(near.cell) };
      vessel.hold(near.cell, pull.height);
      letGo();
    },
    dispose() {
      container.removeEventListener('pointerup', up);
      container.removeEventListener('pointercancel', up);
      panel.dispose();
      vessel.dispose();
      mirrored.dispose();
      disposeObject3D(below);
      stage.dispose();
    },
  };
}
