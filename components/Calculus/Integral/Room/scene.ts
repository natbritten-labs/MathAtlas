import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { openRing, sliceAt } from '@/lib/calculus/equal-slices';
import { createPanel } from './panel';
import { FILL_VERTEX, HALL_FRAGMENT, MOTE_FRAGMENT, MOTE_VERTEX, STONE_FRAGMENT, STONE_VERTEX, VEIN_FRAGMENT } from './shaders';
import { countAt, inHand, MOST, opening, type Hand, type Shot } from './show';
import { createSlabs, type Slab } from './slab';
import { ABOUT_SLICES, TIMES } from './words';

/** Left alone for this long, the place where the stone parts wanders up and down by itself */
const PATIENCE = 7;
/** How long the disc takes to its ring and back, with a rest there */
const FLIGHT = 7;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.05, radius: 0.35, threshold: 0.9 }, sharpness: { max: small ? 2 : 1.5, min: 0.8 }, samples: 4, glow: 0.05,
  });
  if (!stage) return null;
  const { renderer, camera, scene, size } = stage;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { stage.dispose(); return null; }

  // ---- the block of stone, worked out once
  const grain = small ? 80 : 112;
  const block = new THREE.WebGL3DRenderTarget(grain, grain, grain, { type: THREE.HalfFloatType, depthBuffer: false });
  block.texture.wrapS = block.texture.wrapT = block.texture.wrapR = THREE.MirroredRepeatWrapping;
  block.texture.minFilter = block.texture.magFilter = THREE.LinearFilter;
  const vein = new THREE.ShaderMaterial({ vertexShader: FILL_VERTEX, fragmentShader: VEIN_FRAGMENT, uniforms: { uLevel: { value: 0 } }, depthTest: false, depthWrite: false });
  const page = screenFiller(vein);
  const quarry = new THREE.Scene();
  quarry.add(page);
  for (let i = 0; i < grain; i++) {
    vein.uniforms.uLevel.value = (i + 0.5) / grain;
    renderer.setRenderTarget(block, i);
    renderer.render(quarry, camera);
  }
  renderer.setRenderTarget(null);
  vein.dispose();
  page.geometry.dispose();

  // ---- the hall, the slices, and the slices seen in the floor
  const shared = {
    uKey: { value: new THREE.Vector3(-0.72, 0.66, 0.16).normalize() },
    uLamp: { value: new THREE.Vector3(0.62, 0.42, -0.66).normalize() },
    uColumn: { value: [new THREE.Vector4(), new THREE.Vector4()] },
    uDepth: { value: new THREE.Vector2() },
    uDawn: { value: 1 },
    uTime: { value: 0 },
  };
  const mirrored = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const hall = new THREE.ShaderMaterial({
    vertexShader: FILL_VERTEX, fragmentShader: HALL_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: {
      ...shared, uUnproject: { value: new THREE.Matrix4() }, uMirrored: { value: mirrored.texture }, uTexel: { value: new THREE.Vector2(1, 1) },
      uGlow: { value: [new THREE.Vector4(), new THREE.Vector4()] },
    },
  });
  const backdrop = screenFiller(hall);
  backdrop.renderOrder = -1;
  const most = 2 * MOST + 2;
  // Thick slices need a finely turned side, thin ones do not
  const shapes = { thick: createSlabs(small ? 112 : 160, 20, most), thin: createSlabs(small ? 80 : 128, 5, most) };
  const uPixel = { value: 0.001 };
  const stone = (mirror: number) => {
    const mesh = new THREE.Mesh(shapes.thick.geometry, new THREE.ShaderMaterial({
      vertexShader: STONE_VERTEX, fragmentShader: STONE_FRAGMENT, side: THREE.DoubleSide,
      uniforms: { ...shared, uVeins: { value: block.texture }, uPixel, uMirror: { value: mirror } },
    }));
    mesh.frustumCulled = false;
    return mesh;
  };
  const [stones, below] = [stone(1), stone(-1)];
  scene.add(backdrop, stones);
  // Dust that drifts through the shaft of light, before and behind the stone
  const motes = small ? 140 : 320;
  const dust = new THREE.BufferGeometry();
  dust.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 3 * motes }, (_, i) => (i % 3 === 1 ? 4.6 * Math.random() : (i % 3 ? 5 : 8) * (Math.random() - 0.5))), 3));
  dust.setAttribute('aSize', new THREE.Float32BufferAttribute(Array.from({ length: motes }, () => Math.random()), 1));
  const uRows = { value: 1 };
  const specks = new THREE.Points(dust, new THREE.ShaderMaterial({
    vertexShader: MOTE_VERTEX, fragmentShader: MOTE_FRAGMENT, uniforms: { ...shared, uRows }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  specks.frustumCulled = false;
  scene.add(specks);
  const beneath = new THREE.Scene();
  beneath.add(below);

  // ---- the eye
  camera.fov = small ? 30 : 26;
  camera.near = 0.5;
  camera.far = 80;
  const turn = { round: 0 };
  const aim = new THREE.Vector3();
  const look = (shot: Shot) => {
    // The words take the top of the picture, and the slider the foot of it
    const free = small ? 0.505 : 0.625;
    const tops = 1.5 * Math.max(0, Math.sin(shot.up) - 0.27); // seen from higher up, the round top takes room too
    const tall = Math.max((shot.tall + tops) / free, shot.wide / camera.aspect);
    const far = tall / 2 / Math.tan((camera.fov * Math.PI) / 360) + 0.6;
    const round = shot.round + turn.round;
    aim.set(shot.x, shot.y + tall * (small ? 0.045 : 0.055), 0);
    camera.position.set(aim.x + Math.sin(round) * Math.cos(shot.up) * far, Math.max(0.12, aim.y + Math.sin(shot.up) * far), Math.cos(round) * Math.cos(shot.up) * far);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
  };

  // ---- the hand
  const hand: Hand = { count: small ? 32 : 40, at: 0, over: 0, out: 0, begun: calm ? 1 : 0 };
  let height = 0.42;      // where the stone parts, from −1 to 1
  let flight = -1;        // seconds since the disc set off
  let touched = 0;
  let clock = 0;
  let turnOfPhrase = 0;
  let shift = 0;
  const place = () => sliceAt(height, hand.count);
  hand.at = place();
  hand.out = calm ? 1 : 0;
  const panel = createPanel(container, small, hand.count, (n) => {
    const was = hand.count;
    hand.count = n;
    hand.at = ((hand.at + 0.5) * n) / was - 0.5;
    flight = -1;
    touched = clock;
  });

  const describe = (slabs: readonly Slab[]) => {
    const columns = shared.uColumn.value;
    const glow = hall.uniforms.uGlow.value as THREE.Vector4[];
    [-1, 1].forEach((side, i) => {
      let [x, z, wide, lo, hi, n] = [0, 0, 0, 99, -99, 0];
      for (const s of slabs) {
        // Slices on their way throw little shadow
        if (s.cone || s.lean || s.bank || (side < 0 ? s.x > 0 : s.x <= 0)) continue;
        x += s.x;
        z += s.z;
        n++;
        wide = Math.max(wide, openRing(s.q, s.open)[1]);
        lo = Math.min(lo, s.y - s.half);
        hi = Math.max(hi, s.y + s.half);
      }
      const share = Math.min(1, (n / slabs.length) * 3);
      columns[i].set(n ? x / n : 0, n ? wide * smooth(share * 2) : 0, lo, hi);
      shared.uDepth.value.setComponent(i, n ? z / n : 0);
      glow[i].set(n ? x / n : 0, n ? Math.max(0.6, (lo + hi) / 2) : 1, 0.055 * share, 0);
    });
  };

  const spot = new THREE.Vector3();
  const onScreen = (x: number, y: number, z: number) => {
    spot.set(x, y, z).project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h };
  };
  let pairNow: [Slab, Slab] | null = null;
  let slabsNow: readonly Slab[] = [];
  let ready = false;

  stage.run((dt, time) => {
    clock = calm ? clock + dt : time;
    const playing = !calm && time < TIMES.over;
    let shot: Shot;
    if (playing) {
      const now = opening(time, small);
      slabsNow = now.slabs;
      shot = now.shot;
      panel.tell(countAt(time));
    } else {
      if (!ready) { ready = true; panel.allow(); touched = clock; }
      hand.begun = calm ? 1 : smooth((time - TIMES.over) / 2.4);
      if (!calm && clock - touched > PATIENCE && flight < 0) {
        shift += dt * smooth((clock - touched - PATIENCE) / 3);
        // It goes to one slice, rests there, and goes on to another
        if (shift > 0.5) height = 0.8 * Math.sin(Math.floor(shift / 7) * 1.1 - 0.4);
      }
      const goal = Math.min(hand.count - 1, Math.max(0, place()));
      hand.at += (goal - hand.at) * (calm ? 1 : 1 - Math.exp(-dt * (clock - touched > PATIENCE ? 1.6 : 7)));
      hand.out = calm ? 1 : smooth((time - TIMES.over - 1.6) / 2);
      if (flight >= 0) {
        flight += dt;
        hand.over = smooth(flight / 2) * (1 - smooth((flight - 4.6) / 2.2));
        if (flight > FLIGHT) { flight = -1; hand.over = 0; }
      } else hand.over += (0 - hand.over) * Math.min(1, dt * 6);
      if (hand.over < 0.001) hand.over = 0;
      const now = inHand(hand, small);
      slabsNow = now.slabs;
      pairNow = now.pair;
      shot = now.shot;
      // Take over gently from where the opening left the eye
      if (!calm && hand.begun < 1) {
        const was = opening(TIMES.over, small).shot;
        for (const key of ['x', 'y', 'tall', 'wide', 'up', 'round'] as const) shot[key] = was[key] + (shot[key] - was[key]) * hand.begun;
      }
      if (calm) shot.round = 0;
      else shot.round += 0.05 * Math.sin((time - TIMES.over) * 0.17) * hand.begun;
      panel.tell(hand.count);
    }
    turn.round *= calm ? 1 : Math.exp(-dt * 0.12);
    look(shot);
    shared.uDawn.value = calm ? 1 : smooth(time / 2.2);
    const shape = slabsNow.some((s) => !s.cone && s.half > 0.04) ? shapes.thick : shapes.thin;
    shape.fill(slabsNow);
    stones.geometry = below.geometry = shape.geometry;
    describe(slabsNow);
    shared.uTime.value = calm ? 0 : time;
    uRows.value = stage.rows;
    uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / stage.rows;
    (hall.uniforms.uUnproject.value as THREE.Matrix4).multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    renderer.setRenderTarget(mirrored);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(beneath, camera);
    renderer.setRenderTarget(null);

    if (pairNow && hand.out > 0.9) {
      const [disc, ring] = pairNow;
      const beside = (s: Slab, side: number) => onScreen(s.x + side * openRing(s.q, s.open)[1], s.y, s.z);
      const home = 1 - smooth(hand.over * 6);
      panel.label(disc.q, [{ ...beside(disc, -1), shown: home }, { ...beside(ring, 1), shown: 1 }]);
    } else panel.label(0, null);
  }, () => {
    camera.updateProjectionMatrix();
    const [w, h] = [Math.ceil(stage.rows * camera.aspect * 0.5), Math.ceil(stage.rows * 0.5)];
    mirrored.setSize(w, h);
    hall.uniforms.uTexel.value.set(1 / w, 1 / h);
  });

  /** The height in the stone nearest to this place on the screen */
  const heightAt = (y: number) => {
    let [best, near] = [height, Infinity];
    slabsNow.slice(0, hand.count).forEach((s, i) => {
      if (Math.abs(i - hand.at) < 1) return;
      const off = Math.abs(onScreen(0, s.y, 0.6).y - y);
      if (off < near) [best, near] = [s.h, off];
    });
    return best;
  };
  const fly = () => {
    flight = 0;
    say(ABOUT_SLICES[turnOfPhrase++ % ABOUT_SLICES.length]);
  };

  return {
    drag(dx, dy, at) {
      if (!ready) { turn.round -= dx * 0.004; return; }
      touched = clock;
      flight = -1;
      if (!at) {
        // The arrow keys: one slice up or down, or look round
        turn.round -= dx * 0.005;
        if (dy) height = Math.min(0.999, Math.max(-0.999, height + (2 / hand.count) * Math.sign(dy)));
      } else if (small) {
        // A finger moving up or down scrolls the page, so sideways goes through the stone
        height = Math.min(0.999, Math.max(-0.999, height + dx * 0.007));
      } else {
        turn.round = Math.min(1.1, Math.max(-1.1, turn.round - dx * 0.004));
        height = Math.min(0.999, Math.max(-0.999, height - (dy / size.h) * 4.2));
      }
    },
    tap(x, y) {
      if (!ready || !pairNow) return;
      touched = clock;
      // The Enter key always taps at the same place, and sends the disc across
      if (Math.abs(x - size.w * 0.62) < 0.01 && Math.abs(y - size.h * 0.6) < 0.01) { fly(); return; }
      const [disc] = pairNow;
      const [top, foot] = [onScreen(disc.x, disc.y + disc.half, disc.z - 0.9).y, onScreen(disc.x, disc.y - disc.half, disc.z + 1).y];
      // A tap on the pair itself leaves it where it is
      if (!(y > top - 8 && y < foot + 8)) {
        const found = heightAt(y);
        if (sliceAt(found, hand.count) !== place()) height = found;
      }
      fly();
    },
    dispose() {
      panel.dispose();
      block.dispose();
      mirrored.dispose();
      shapes.thick.geometry.dispose();
      shapes.thin.geometry.dispose();
      (below.material as THREE.Material).dispose();
      stage.dispose();
    },
  };
}
