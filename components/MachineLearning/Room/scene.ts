import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import {
  apply, beadPattern, between, determinant, foldPoint, LAYERS, SHEET, silkFrame, times, transpose, type Bead, type Mat3, type SilkFrame, type Vec3,
} from '@/lib/machine-learning/silk';
import { advance, answer, BEADS, createRun, LONGEST, sewOn, stepAt, TRIED, type Run } from '@/lib/machine-learning/silk-run';
import { BEAD_FRAGMENT, BEAD_VERTEX, DEPTH_FRAGMENT, PANE_FRAGMENT, PANE_VERTEX, SHADE_FRAGMENT, SHADE_VERTEX, SILK_FRAGMENT, SILK_VERTEX } from './shaders';

/** Room for beads that visitors add */
const MOST = 1000;
const TASK = 'Tap the silk to sew on new beads, or the dark for a new pattern. Drag to turn it.';

type Phase = 'sew' | 'lift' | 'wait' | 'learn' | 'pass' | 'hold' | 'unfold' | 'rest' | 'refold' | 'show' | 'leave';
/** Where the camera is at a time: turned round, how high (both radians), how far, and the place (u, v) on the flat sheet it looks at */
type Shot = [at: number, turn: number, high: number, far: number, u: number, v: number];

/** The flat sheet lies on its back: (u, v, up) to the room's (x, −z, y) */
const LYING: Mat3 = [1, 0, 0, 0, 0, 1, 0, -1, 0];
const MIRROR: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, -1];

const matrix = (m: Mat3) => new THREE.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
const turnOf = (m: Mat3) => new THREE.Quaternion().setFromRotationMatrix(matrix(m));
const rowsOf = (q: THREE.Quaternion): Mat3 => {
  const e = new THREE.Matrix4().makeRotationFromQuaternion(q).elements;
  return [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]];
};

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = container.clientWidth < 700;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.45, threshold: 0.92 }, sharpness: { max: 1.5, min: 0.7 }, samples: 4, glow: 0.3,
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;
  camera.near = 0.03;

  // ---- what the shaders share
  const folds = {
    uStretch: { value: Array.from({ length: LAYERS }, () => new THREE.Matrix3()) },
    uTurn: { value: Array.from({ length: LAYERS }, () => new THREE.Matrix3()) },
    uShift: { value: Array.from({ length: LAYERS }, () => new THREE.Vector3()) },
    uDepth: { value: 0 }, uWorld: { value: new THREE.Matrix3() }, uCentre: { value: new THREE.Vector3() },
    uBillow: { value: 0 }, uBreath: { value: 0 },
  };
  const shadeSize = small ? 512 : 1024;
  const twoSheets = { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter } as const;
  const shade = new THREE.WebGLRenderTarget(shadeSize, shadeSize, { ...twoSheets, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const through = new THREE.WebGLRenderTarget(8, 8, twoSheets); // the same from the eye
  const light = { uSun: { value: new THREE.Matrix4() }, uToSun: { value: new THREE.Vector3(0, 1, 0) }, uShadeA: { value: shade.textures[0] }, uShadeB: { value: shade.textures[1] }, uVeilA: { value: through.textures[0] }, uVeilB: { value: through.textures[1] }, uScreen: { value: new THREE.Vector2(1, 1) }, uSpan: { value: new THREE.Vector2(0, 1) } };
  const seen = { uEye: { value: new THREE.Vector3() }, uShow: { value: 0 }, uPane: { value: new THREE.Vector4(1, 0, 0, 0) } };

  // ---- the silk, in small pieces
  const patches = small ? 56 : 80;
  const pieces = patches * patches;
  const middles = new Float32Array(pieces * 2);
  for (let i = 0; i < pieces; i++) {
    middles[2 * i] = (((i % patches) + 0.5) / patches * 2 - 1) * SHEET;
    middles[2 * i + 1] = ((Math.floor(i / patches) + 0.5) / patches * 2 - 1) * SHEET;
  }
  // Each piece is drawn as finely as it is bent, or its creases would look like saws
  const sheets = (small ? [3, 7, 16] : [3, 8, 20]).map((cells) => {
    const piece = new THREE.PlaneGeometry(1, 1, cells, cells).translate(0.5, 0.5, 0);
    const g = new THREE.InstancedBufferGeometry();
    g.index = piece.index;
    g.attributes = { ...piece.attributes };
    const at = new THREE.InstancedBufferAttribute(new Float32Array(pieces * 2), 2);
    at.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPatch', at);
    g.instanceCount = 0;
    return { g, at, cells };
  });
  const SEWN = small ? 1024 : 1536; // pixels across the picture of where the beads are
  const sewn = new THREE.DataTexture(new Uint8Array(SEWN * SEWN * 4), SEWN, SEWN);
  sewn.minFilter = sewn.magFilter = THREE.LinearFilter;
  const silk = {
    uPatches: { value: patches }, uNormal: { value: new THREE.Vector3() }, uOffset: { value: 0 }, uDye: { value: 0 }, uBorder: { value: 0 },
    uSewn: { value: sewn }, uSweep: { value: 0 }, uFlash: { value: 0 },
  };
  // Every layer added up; then how near the nearest is; then that one again, over the rest
  const uniforms = { ...folds, ...light, ...seen, ...silk };
  const over = { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const layers = [
    new THREE.ShaderMaterial({ vertexShader: SILK_VERTEX, fragmentShader: SILK_FRAGMENT, uniforms: { ...uniforms, uFront: { value: 0 } }, ...over }),
    new THREE.ShaderMaterial({ vertexShader: SILK_VERTEX, fragmentShader: DEPTH_FRAGMENT, uniforms, side: THREE.DoubleSide, transparent: true, colorWrite: false }),
    new THREE.ShaderMaterial({ vertexShader: SILK_VERTEX, fragmentShader: SILK_FRAGMENT, uniforms: { ...uniforms, uFront: { value: 1 } }, ...over }),
  ];
  layers.forEach((material, i) => {
    for (const { g } of sheets) {
      const mesh = new THREE.Mesh(g, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = i + 1;
      scene.add(mesh);
    }
  });
  const shadeScene = new THREE.Scene();
  const [shader, veiler] = [{}, { EYE: 1 }].map((defines) => new THREE.ShaderMaterial({
    vertexShader: SHADE_VERTEX, fragmentShader: SHADE_FRAGMENT, glslVersion: THREE.GLSL3, defines, uniforms: { ...folds, ...light, ...seen, uPatches: silk.uPatches },
    side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
  }));
  const shadeMeshes = sheets.map(({ g }) => new THREE.Mesh(g, shader));
  for (const mesh of shadeMeshes) { mesh.frustumCulled = false; shadeScene.add(mesh); }

  // ---- the beads
  const ball = new THREE.IcosahedronGeometry(1, 3);
  {
    // Each small face belongs to one of the 80 larger faces of a cut stone
    const cuts = new THREE.IcosahedronGeometry(1, 1).getAttribute('normal');
    const at = ball.getAttribute('position');
    const facets = new Float32Array(at.count * 3);
    const [a, b, middle, best] = [0, 0, 0, 0].map(() => new THREE.Vector3());
    const larger = Array.from({ length: cuts.count / 3 }, (_, i) => {
      const face = new THREE.Vector3();
      for (let k = 0; k < 3; k++) face.add(a.fromBufferAttribute(cuts, 3 * i + k));
      return face.normalize();
    });
    for (let i = 0; i < at.count; i += 3) {
      middle.set(0, 0, 0);
      for (let k = 0; k < 3; k++) middle.add(b.fromBufferAttribute(at, i + k));
      best.copy(larger.reduce((p, q) => (q.dot(middle) > p.dot(middle) ? q : p)));
      for (let k = 0; k < 3; k++) best.toArray(facets, 3 * (i + k));
    }
    ball.setAttribute('aFacet', new THREE.BufferAttribute(facets, 3));
  }
  const string = new THREE.InstancedBufferGeometry();
  string.index = ball.index;
  string.attributes = { ...ball.attributes };
  const beadAt = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  const beadState = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2);
  beadState.setUsage(THREE.DynamicDrawUsage);
  string.setAttribute('aBead', beadAt);
  string.setAttribute('aState', beadState);
  const bead = 0.023;
  const beadMesh = new THREE.Mesh(string, new THREE.ShaderMaterial({ vertexShader: BEAD_VERTEX, fragmentShader: BEAD_FRAGMENT, uniforms: { ...folds, ...light, ...seen, uBead: { value: bead } } }));
  beadMesh.frustumCulled = false;
  scene.add(beadMesh);

  // ---- the pane
  const glass = { uOpen: { value: 0 }, uClock: { value: 0 }, uPass: { value: 0 }, uRows: { value: 1 }, uFlash: silk.uFlash };
  const pane = new THREE.Group();
  // In front of the silk, and dimmer where it is seen through it
  for (const behind of [false, true]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: PANE_VERTEX, fragmentShader: PANE_FRAGMENT, uniforms: { ...seen, ...glass, uBehind: { value: behind ? 0.22 : 1 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
      depthFunc: behind ? THREE.GreaterDepth : THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    mesh.renderOrder = 4;
    pane.add(mesh);
  }
  scene.add(pane);

  // ---- words at the bottom, and quiet behind all words
  const veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  const dim = (reach: string, at: string) => `radial-gradient(${reach} at 50% ${at},rgb(4 5 12/.88),rgb(4 5 12/.82) 40%,rgb(4 5 12/.58) 62%,rgb(4 5 12/.24) 82%,transparent)`;
  veil.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(29rem,84vw) 9rem', 'max(8.3rem,calc(7.5svh + 4rem))')},radial-gradient(min(17rem,62vw) 5rem at 50% calc(100% - 3.7rem),rgb(4 5 12/.62),rgb(4 5 12/.5) 40%,rgb(4 5 12/.24) 70%,transparent)`;
  container.appendChild(veil);
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'position:absolute;left:0;right:0;bottom:4.4rem;text-align:center;pointer-events:none;font:italic 1rem/1.45 Georgia,serif;color:rgb(255 255 255/.8);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);font-variant-numeric:tabular-nums;transition:opacity .8s;opacity:0';
  container.appendChild(readout);

  // ---- the lesson: which beads, which run, and how far through it
  let lesson = 0;
  let beads: Bead[] = [];
  let run!: Run;
  let frame!: SilkFrame;
  let step = 0;
  let phase: Phase = 'sew';
  let since = 0; // seconds in this phase
  let depth = 0;
  let opening = !calm;
  let added = false; // whether the visitor has sewn on beads in this lesson
  let world: Mat3 = LYING; // how the folded silk is turned when it has been through every layer
  const centre = new THREE.Vector3();
  const folded = new THREE.Vector3(); // the middle of the beads after the last layer
  const flash = new Float32Array(MOST);
  const grown = new Float32Array(MOST);
  const wasRight = new Uint8Array(MOST);

  /** Draw where the beads are on the sheet, for the shade and the colour they throw */
  const stamp = () => {
    const data = sewn.image.data as Uint8Array;
    data.fill(0);
    const scale = SEWN / (2 * SHEET);
    const reach = bead * 4 * scale;
    for (const { u, v, label } of beads) {
      const [x, y] = [(u + SHEET) * scale, (v + SHEET) * scale];
      for (let b = Math.max(0, Math.floor(y - reach)); b <= Math.min(SEWN - 1, y + reach); b++) {
        for (let a = Math.max(0, Math.floor(x - reach)); a <= Math.min(SEWN - 1, x + reach); a++) {
          const d = Math.hypot(a + 0.5 - x, b + 0.5 - y) / (bead * scale);
          if (d > 4) continue;
          const at = 4 * (b * SEWN + a);
          const near = 255 * Math.exp(-0.9 * Math.max(0, d - 0.7)) * smooth((3.2 - d) / 1.2);
          data[at] = Math.max(data[at], 255 * smooth((1.9 - d) / 1.1));
          // The stitch: a thread through the bead, and into the cloth on either side
          const [along, aside] = [Math.abs(b + 0.5 - y) / (bead * scale), Math.abs(a + 0.5 - x) / (bead * scale)];
          data[at + 3] = Math.max(data[at + 3], 255 * smooth((0.26 - aside) / 0.14) * smooth((1.75 - along) / 0.25));
          if (near > data[at + 1]) { data[at + 1] = near; data[at + 2] = label * 255; }
        }
      }
    }
    sewn.needsUpdate = true;
  };
  /** Put these beads on the string. Those that were there already stay as they are. */
  const thread = (next: Bead[]) => {
    const old = new Map(beads.map((b, i) => [b, [grown[i], flash[i], wasRight[i]]]));
    beads = next;
    beads.forEach((b, i) => {
      beadAt.array.set([b.u, b.v, b.label, Math.hypot(b.u, b.v)], i * 4);
      [grown[i], flash[i], wasRight[i]] = old.get(b) ?? [0, 0, 0];
    });
    beadAt.needsUpdate = true;
    string.instanceCount = beads.length;
    stamp();
  };

  /** Turn the folded silk by the least that brings the pane upright, gold to the left of it and blue to the right */
  const upright = (w: Mat3, share: number): Mat3 => {
    const n = new THREE.Vector3(...apply(w, frame.normal)).normalize();
    const by = new THREE.Quaternion().setFromUnitVectors(n, new THREE.Vector3(1, 0, 0));
    const stood = times(rowsOf(new THREE.Quaternion().slerp(by, share)), w);
    // and round the pane's own axis, so that the silk is seen at its broadest
    let [yy, zz, yz, my, mz] = [0, 0, 0, 0, 0];
    const some = beads.filter((_, i) => i % 6 === 0).map(({ u, v }) => apply(stood, foldPoint(frame, u, v, LAYERS)));
    for (const [, y, z] of some) { my += y / some.length; mz += z / some.length; }
    for (const [, y, z] of some) { yy += (y - my) ** 2; zz += (z - mz) ** 2; yz += (y - my) * (z - mz); }
    const roll = -0.5 * Math.atan2(2 * yz, yy - zz) * share;
    const [c, s] = [Math.cos(roll), Math.sin(roll)];
    return times([1, 0, 0, 0, c, -s, 0, s, c], stood);
  };
  const setFrame = (next: SilkFrame) => {
    // A layer may be shown turned another way from one step to the next. The room takes that back, so the silk moves only as the network does.
    if (frame) world = times(times(world, frame.folds[LAYERS - 1].turn), transpose(next.folds[LAYERS - 1].turn));
    frame = next;
  };
  const begin = (which: number) => {
    lesson = which;
    const [name, seed] = TRIED[lesson % TRIED.length];
    thread(beadPattern(name, BEADS));
    added = false;
    run = createRun(beads, seed);
    step = 0;
    world = LYING;
    frame = silkFrame(run.nets[0]);
    world = upright(LYING, 1);
  };
  const showStep = (at: number) => {
    step = at;
    const i = Math.min(run.nets.length - 1, Math.floor(at));
    setFrame(silkFrame(i + 1 < run.nets.length ? between(run.nets[i], run.nets[i + 1], at - i) : run.nets[i]));
  };
  const go = (to: Phase) => {
    phase = to;
    since = 0;
    if (to === 'show') dive.tried = dive.most = 0;
  };

  begin(0);
  if (calm) {
    depth = LAYERS;
    phase = 'show';
  }

  /** Seconds that each part of the story lasts */
  const LASTS = { sew: 7.5, lift: 5, wait: 0.5, learn: 12, pass: 2.8, hold: 4.5, unfold: 5, rest: 7.5, refold: 7, show: 34, leave: 3 };

  // ---- the camera
  const SHOTS: Record<Phase, Shot[]> = {
    sew: [[0, -1.0, 0.62, 0.55, 0.42, -0.12], [2.2, -0.8, 0.60, 0.74, 0.30, 0.05], [7, -0.2, 0.86, 4.5, 0, 0]],
    lift: [[0, -0.2, 0.86, 4.5, 0, 0], [5, 0.25, 0.25, 3.9, 0, 0]],
    wait: [[0, 0.25, 0.22, 3.8, 0, 0]],
    learn: [[0, 0.25, 0.22, 3.8, 0, 0], [5, 0.75, -0.18, 2.9, 0, 0], [8, 0.6, 0.12, 3.1, 0, 0], [9.6, 0.3, 0.12, 4.1, 0, 0]],
    pass: [[0, 0.3, 0.12, 4.1, 0, 0], [2.8, 0.24, 0.12, 4.4, 0, 0]],
    hold: [[0, 0.24, 0.12, 4.4, 0, 0], [4.5, 0.55, 0.2, 4.6, 0, 0]],
    unfold: [[0, 0.55, 0.2, 4.6, 0, 0], [5, -0.1, 0.98, 4.7, 0, 0]],
    rest: [[0, -0.1, 0.98, 4.7, 0, 0], [2, 0.0, 0.9, 4.5, 0, 0], [7, 0.8, 0.24, 1.25, 0.35, 0.05]],
    refold: [[0, 0.8, 0.24, 1.25, 0.35, 0.05], [2.4, 0.8, 0.35, 3.2, 0, 0], [7, 0.5, 0.18, 3.8, 0, 0]],
    show: [[0, 0.5, 0.18, 3.8, 0, 0], [34, 2.2, 0.12, 3.8, 0, 0]],
    leave: [[0, 0.3, 0.6, 4.4, 0, 0], [3, -0.6, 0.7, 4.2, 0, 0]],
  };
  const STILL: Shot = [0, 0.42, 0.16, 3.9, 0, 0];
  const eye: Shot = calm ? [...STILL] : [...SHOTS.sew[0]];
  const own = { turn: 0, high: 0, vt: 0, vh: 0 }; // what the visitor has added by dragging
  let clock = 0;
  const aim = new THREE.Vector3();
  const way = new THREE.Vector3();
  let inside = 0; // how far the camera has flown in between the layers
  const placeAll = new Float32Array(pieces * 3); // where the middle of each piece of silk is
  const beadAll = new Float32Array(MOST * 3); // and each bead
  let touched = -100;

  /** From where the folded silk is seen at its broadest, and how large it is. Once the colours are apart, that is along the pane. */
  let broad = 0;
  let large = 1;
  const measure = (dt: number) => {
    let [xx, zz, xz, all] = [0, 0, 0, 0];
    for (let i = 0; i < pieces; i += 7) {
      const [x, , z] = apply(world, foldPoint(frame, middles[2 * i], middles[2 * i + 1], LAYERS));
      const [px, pz] = [x - folded.x, z - folded.z];
      xx += px * px; zz += pz * pz; xz += px * pz;
      all += placeAll[3 * i] ** 2 + placeAll[3 * i + 1] ** 2 + placeAll[3 * i + 2] ** 2;
    }
    const best = -0.5 * Math.atan2(2 * xz, xx - zz);
    broad = best + Math.PI * Math.round((broad - best) / Math.PI); // from the side that is nearer
    const now = Math.min(1.7, Math.max(0.85, Math.sqrt((all * 7) / pieces) / 1.25));
    large += (now - large) * (calm ? 1 : Math.min(1, dt * 3));
  };
  const wanted = (): Shot => {
    const shots = calm ? [STILL] : SHOTS[phase];
    const next = shots.findIndex(([at]) => at > since);
    const [a, b] = next < 0 ? [shots[shots.length - 1], shots[shots.length - 1]] : [shots[Math.max(0, next - 1)], shots[next]];
    const f = b[0] > a[0] ? smooth((since - a[0]) / (b[0] - a[0])) : 0;
    const shot = a.map((v, i) => v + (b[i] - v) * f) as Shot;
    shot[1] += broad * smooth(depth / LAYERS);
    shot[3] *= 1 + (large - 1) * smooth(depth);
    return shot;
  };

  // A place between two layers of the folded silk with beads of both colours before it, and the way out of it that is most open
  const ways = Array.from({ length: 60 }, (_, i) => {
    const y = 1 - (2 * i + 1) / 60;
    return new THREE.Vector3(Math.sqrt(1 - y * y) * Math.cos(i * 2.39996), y, Math.sqrt(1 - y * y) * Math.sin(i * 2.39996));
  });
  const dive = { tried: 0, most: 0, at: new THREE.Vector3(), out: new THREE.Vector3() };
  const gap = new THREE.Vector3();
  const to = new THREE.Vector3();
  /** Look at a few more places, so that no picture has to wait for the search */
  const seek = () => {
    for (const end = dive.tried + 3; dive.tried < end; dive.tried++) {
      // Halfway between two pieces of cloth
      const [p, q] = [(dive.tried * 1891) % pieces, (dive.tried * 3753 + 97) % pieces];
      gap.fromArray(placeAll, 3 * p).add(to.fromArray(placeAll, 3 * q)).multiplyScalar(0.5);
      const near = ways.map(() => Infinity); // how far one can see each way
      let clear = true;
      for (let i = 0; i < pieces && clear; i += 5) {
        const far = to.fromArray(placeAll, 3 * i).sub(gap).length();
        clear = far > 0.22;
        to.divideScalar(far);
        for (let k = 0; k < ways.length; k++) if (to.dot(ways[k]) > Math.max(0.93, 1 - 0.02 / (far * far))) near[k] = Math.min(near[k], far);
      }
      if (!clear) continue;
      ways.forEach((way, k) => {
        // The camera has to come in level, by a way that is clear for some width
        if (near[k] < Infinity || Math.abs(way.y) > 0.55) return;
        const room = ways.filter((other, j) => other.dot(way) > 0.85 && near[j] === Infinity).length;
        if (room < 3) return;
        const count = [0, 0];
        beads.forEach((b, i) => {
          const far = to.fromArray(beadAll, 3 * i).sub(gap).length();
          if (far > 0.4 && far < 1.7 && to.dot(way) < -0.86 * far) count[b.label]++;
        });
        const score = ways.filter((_, j) => near[j] < 0.9).length + 2 * room + 3 * Math.min(count[0], count[1], 14) + 0.2 * (count[0] + count[1]);
        if (score > dive.most) { dive.most = score; dive.at.copy(gap); dive.out.copy(way); }
      });
    }
  };

  // ---- where everything is now
  const eyeAt = new THREE.Vector3();
  const turnNow = new THREE.Matrix4();
  const shown = (p: Vec3, w: number[]): Vec3 => [
    w[0] * p[0] + w[1] * p[1] + w[2] * p[2] - centre.x, w[3] * p[0] + w[4] * p[1] + w[5] * p[2] - centre.y, w[6] * p[0] + w[7] * p[1] + w[8] * p[2] - centre.z,
  ];
  let turned: Mat3 = LYING;
  /** The same waves as in the shader */
  const height = (u: number, v: number) => {
    const t = folds.uBreath.value;
    return folds.uBillow.value * (0.5 * Math.sin(1.5 * u + 0.7 * v + 0.55 * t) + 0.32 * Math.sin(2.1 * v - u + 0.8 * t + 1.3) + 0.18 * Math.sin(3.2 * u + 1.4 * v - 0.9 * t));
  };
  const bent = new Float32Array(pieces);
  const placePieces = () => {
    for (let i = 0; i < pieces; i++) {
      const [u, v] = [middles[2 * i], middles[2 * i + 1]];
      const [x, y, z] = shown(foldPoint(frame, u, v, depth, folds.uBillow.value ? height(u, v) : 0), turned);
      placeAll[3 * i] = x; placeAll[3 * i + 1] = y; placeAll[3 * i + 2] = z;
    }
    // How far the silk bends within each piece, in pixels
    const pixels = size.h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const bend = (i: number, by: number) => Math.hypot(...[0, 1, 2].map((k) => placeAll[3 * (i - by) + k] - 2 * placeAll[3 * i + k] + placeAll[3 * (i + by) + k]));
    for (let i = 0; i < pieces; i++) {
      const [x, y] = [Math.max(1, Math.min(patches - 2, i % patches)), Math.max(1, Math.min(patches - 2, Math.floor(i / patches)))];
      const j = y * patches + x;
      const far = Math.hypot(placeAll[3 * j] - eyeAt.x, placeAll[3 * j + 1] - eyeAt.y, placeAll[3 * j + 2] - eyeAt.z);
      bent[i] = Math.max(bend(j, 1), bend(j, patches)) * pixels / Math.max(0.15, far);
    }
    for (const sheet of sheets) sheet.g.instanceCount = 0;
    for (let i = 0; i < pieces; i++) {
      const [x, y] = [i % patches, Math.floor(i / patches)];
      // A crease may lie just inside the next piece
      const most = Math.max(bent[i], x ? bent[i - 1] : 0, x < patches - 1 ? bent[i + 1] : 0, y ? bent[i - patches] : 0, y < patches - 1 ? bent[i + patches] : 0);
      const { g, at } = sheets.find(({ cells }) => most < cells * 0.8) ?? sheets[sheets.length - 1];
      at.setXY(g.instanceCount++, x, y);
    }
    for (const { at } of sheets) at.needsUpdate = true;
  };

  const sunCamera = new THREE.OrthographicCamera(-2.7, 2.7, 2.7, -2.7, 0.5, 7.5);
  const halfUp = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const tell = () => {
    const i = Math.min(run.nets.length - 1, Math.floor(step + 1e-6));
    const layer = Math.min(LAYERS, Math.ceil(depth));
    const on = layer > 0 && phase !== 'leave';
    readout.style.opacity = on ? '1' : '0';
    const text = depth < LAYERS || phase === 'lift' ? `Layer ${layer} of ${LAYERS}` : `Step ${i}: ${run.right[i]} of ${beads.length} beads on the right side`;
    if (on && readout.textContent !== text) readout.textContent = text;
  };

  let sweep = calm ? 9 : 0;
  let dye = calm ? 1 : 0;
  let border = 0;
  let sunTurn = 0.6;
  let learnFor = 12;
  let halfway = false;
  let told = false; // that there is something to do, before the silk is folded again

  const learn = () => {
    learnFor = opening ? 12 : run.state === 'stuck' ? 7 : Math.max(6, Math.min(12, run.travel[run.travel.length - 1] * 1.6));
    halfway = false;
    if (!added) say(opening ? 'Now it learns. At each step, every weight changes a little, in whichever way makes the error smaller.' : 'It learns again, from new random weights.');
    go('learn');
  };
  const learnt = () => {
    const wrong = beads.length - run.right[run.right.length - 1];
    if (run.state === 'stuck') say(`After ${LONGEST.toLocaleString('en-GB')} steps, ${wrong} ${wrong > 1 ? 'beads are' : 'bead is'} still on the wrong side. A network this small does not always find a way.`);
    else if (added) say(`Every bead is on the right side again. It took ${run.learntAt} more steps, and each of them changed every weight.`);
    else say('One flat pane of glass now passes between the two colours.');
  };
  /** What happens by itself, one thing after another */
  const story = (dt: number) => {
    const share = Math.min(1, since / (phase === 'learn' ? learnFor : LASTS[phase]));
    const over = share === 1;
    switch (phase) {
      case 'sew':
        if (!over) break;
        say(opening ? 'A small neural network folds the silk in five layers. The numbers that set the folds, its weights, are still random.' : 'Another network folds it, with random weights.');
        go('lift');
        break;
      case 'lift':
        depth = Math.min(LAYERS, depth + (dt * LAYERS) / LASTS.lift);
        if (depth === LAYERS) go('wait');
        break;
      case 'wait':
        if (over && run.state !== 'training') learn();
        break;
      case 'learn':
        showStep(stepAt(run, share));
        if (opening && !halfway && share > 0.42) { halfway = true; say('Nobody tells it how to fold. The silk is bent, stretched and squeezed, but never torn.'); }
        // The last bead has come over: the network rests, and the glass comes down
        if (run.state === 'learnt' && share >= 0.8) { showStep(run.learntAt); learnt(); go('pass'); }
        else if (over) { learnt(); go('hold'); }
        break;
      case 'pass':
        if (over) go('hold');
        break;
      case 'hold':
        if (run.state === 'learnt') showStep(stepAt(run, 0.8 + 0.2 * smooth(share)));
        if (!over) break;
        if (run.state === 'stuck') { go('show'); break; }
        say('Unfolded, the flat cut becomes a winding border. The network has found it from the beads alone.');
        go('unfold');
        break;
      case 'unfold':
        depth = LAYERS * (1 - share);
        if (over) go('rest');
        break;
      case 'rest':
        if (opening && since > 3) { opening = false; say(TASK); told = true; }
        if (!over) break;
        if (!told) say('The same folds again, layer by layer. Each layer folds what the one before has made.');
        told = false;
        opening = false;
        go('refold');
        break;
      case 'refold':
        depth = LAYERS * share;
        if (over) { say(TASK); go('show'); }
        break;
      case 'show':
        if (over && clock - touched > 14) next();
        break;
      case 'leave':
        depth = LAYERS * (1 - smooth(share));
        if (over) { begin(lesson + 1); go('sew'); }
        break;
    }
  };
  const next = () => {
    opening = false;
    say('A new pattern of beads, and new random weights.');
    if (calm) { begin(lesson + 1); depth = LAYERS; seen.uShow.value = 0; } else go('leave');
  };

  stage.run((dt, now) => {
    clock = now;
    since += dt;
    // Keep ahead of the picture
    const until = performance.now() + (phase === 'wait' ? 7 : 3);
    const busy = run.state === 'training';
    while (run.state === 'training' && performance.now() < until) advance(run);
    if (!calm) story(dt);
    else if (busy && run.state !== 'training') { showStep(run.nets.length - 1); world = upright(world, 1); if (added) learnt(); }

    // The silk
    if (phase === 'learn' || phase === 'hold') world = upright(world, 1 - Math.exp(-dt * 1.2));
    const flat = smooth(depth / LAYERS);
    const mirrored = determinant(world) < 0;
    const lying = mirrored ? times(LYING, MIRROR) : LYING; // the flat sheet looks the same either way
    const straight = (m: Mat3) => (mirrored ? times(m, MIRROR) : m);
    turned = straight(rowsOf(turnOf(straight(lying)).slerp(turnOf(straight(world)), flat)));
    folds.uDepth.value = depth;
    folds.uBillow.value = calm ? 0 : 0.24 * (1 - smooth(depth / 0.9));
    folds.uBreath.value = now;
    folds.uWorld.value.set(...(turned as Parameters<THREE.Matrix3['set']>));
    frame.folds.forEach(({ stretch, shift, turn }, l) => {
      folds.uStretch.value[l].set(...(stretch as Parameters<THREE.Matrix3['set']>));
      folds.uTurn.value[l].set(...(turn as Parameters<THREE.Matrix3['set']>));
      folds.uShift.value[l].set(...shift);
    });
    silk.uNormal.value.set(...frame.normal);
    silk.uOffset.value = frame.offset;

    // Beads: where they are, and which have just come to the right side
    const middle = new THREE.Vector3();
    folded.set(0, 0, 0);
    const [n0, n1, n2] = frame.normal;
    sweep = phase === 'sew' ? 0.62 + 2.2 * smooth((since - 1.2) / 4.8) : phase === 'leave' ? 3 * (1 - smooth(since / 2.6)) : 9;
    for (let i = 0; i < beads.length; i++) {
      const p = foldPoint(frame, beads[i].u, beads[i].v, LAYERS);
      folded.x += (world[0] * p[0] + world[1] * p[1] + world[2] * p[2]) / beads.length;
      folded.z += (world[6] * p[0] + world[7] * p[1] + world[8] * p[2]) / beads.length;
      const right = n0 * p[0] + n1 * p[1] + n2 * p[2] + frame.offset > 0 === (beads[i].label === 1);
      if (right && !wasRight[i] && phase === 'learn') flash[i] = 0.8;
      wasRight[i] = right ? 1 : 0;
      flash[i] *= Math.exp(-dt * 2.2);
      const goal = sweep > beadAt.array[4 * i + 3] ? 1 : 0;
      grown[i] = calm ? 1 : grown[i] + (goal - grown[i]) * Math.min(1, dt * 7);
      beadState.array[2 * i] = grown[i];
      beadState.array[2 * i + 1] = flash[i];
      const q = depth === LAYERS ? p : foldPoint(frame, beads[i].u, beads[i].v, depth, folds.uBillow.value ? height(beads[i].u, beads[i].v) : 0);
      beadAll.set(shown(q, turned), 3 * i);
      middle.x += (turned[0] * q[0] + turned[1] * q[1] + turned[2] * q[2]) / beads.length;
      middle.y += (turned[3] * q[0] + turned[4] * q[1] + turned[5] * q[2]) / beads.length;
      middle.z += (turned[6] * q[0] + turned[7] * q[1] + turned[8] * q[2]) / beads.length;
    }
    beadState.needsUpdate = true;
    centre.lerp(middle, calm ? 1 : Math.min(1, dt * 2.5));
    folds.uCentre.value.copy(centre);
    const clean = depth === LAYERS && run.state === 'learnt' && step >= run.learntAt;
    dye += (((phase === 'sew' || phase === 'leave') ? 0 : 1) - dye) * Math.min(1, dt * 0.7);
    silk.uDye.value = calm ? 1 : dye;
    silk.uSweep.value = sweep;
    border += ((phase === 'sew' || phase === 'leave' || (phase === 'lift' && !added) ? 0 : 1) - border) * (calm ? 1 : Math.min(1, dt * 1.5));
    silk.uBorder.value = border;

    // The pane: where the network's answer changes, as a plane in the last layer
    const normal = apply(turned, frame.normal);
    const size3 = Math.hypot(...normal);
    const nx = new THREE.Vector3(...normal).divideScalar(size3);
    seen.uPane.value.set(nx.x, nx.y, nx.z, frame.offset / size3 + nx.dot(centre));
    pane.position.copy(nx).multiplyScalar(-seen.uPane.value.w);
    const side = new THREE.Vector3(0, 1, 0).cross(nx).normalize();
    pane.quaternion.setFromRotationMatrix(turnNow.makeBasis(side, new THREE.Vector3().crossVectors(nx, side), nx));
    pane.scale.setScalar(1.55 * Math.max(1, large));
    const open = depth === LAYERS && phase !== 'lift' ? 1 : 0;
    glass.uOpen.value += (open - glass.uOpen.value) * (calm ? 1 : Math.min(1, dt * (open ? 1.6 : 6)));
    if (!open && glass.uOpen.value < 0.02) glass.uOpen.value = 0;
    // The glass comes down in a second and a half, with a soft flash when it is through
    const passed = glass.uPass.value;
    glass.uPass.value = clean ? (calm ? 1 : Math.min(1, passed + dt / 1.5)) : Math.max(0, passed - dt * 2);
    if (passed < 1 && glass.uPass.value === 1 && !calm) silk.uFlash.value = 1;
    silk.uFlash.value *= Math.exp(-dt * 1.7);
    glass.uClock.value = calm ? 0 : now;
    glass.uRows.value = stage.rows;
    pane.visible = glass.uOpen.value > 0;

    // The eye
    if (phase !== 'show') measure(dt);
    const goal = wanted();
    const follow = calm ? 1 : Math.min(1, dt * (depth ? 1.5 : 3));
    if (goal[1] - eye[1] > Math.PI) eye[1] += 2 * Math.PI;
    if (eye[1] - goal[1] > Math.PI) eye[1] -= 2 * Math.PI;
    for (let i = 1; i < eye.length; i++) eye[i] += (goal[i] - eye[i]) * follow;
    own.turn += own.vt * dt;
    own.high += own.vh * dt;
    own.vt *= Math.exp(-dt * 3);
    own.vh *= Math.exp(-dt * 3);
    const high = Math.max(-1.35, Math.min(1.35, eye[2] + own.high));
    own.high = high - eye[2];
    const turn = eye[1] + own.turn;
    const far = eye[3] * (size.w < size.h ? 1 + 0.75 * smooth((eye[3] - 0.8) / 2.5) : 1);
    aim.set(eye[4], height(eye[4], eye[5]), -eye[5]).sub(centre).multiplyScalar(1 - smooth(depth / 2));
    camera.position.set(Math.sin(turn) * Math.cos(high), Math.sin(high), Math.cos(turn) * Math.cos(high)).multiplyScalar(far).add(aim);
    if (depth < 1) {
      // Never through the cloth
      const [u, v] = [camera.position.x + centre.x, -camera.position.z - centre.z];
      if (Math.max(Math.abs(u), Math.abs(v)) < SHEET + 0.2) camera.position.y = Math.max(camera.position.y, height(u, v) - centre.y + 0.16);
    }
    // While nobody is turning the silk, fly in between its layers, and out again
    if (phase === 'show' && !calm) {
      if (dive.tried < 260) seek();
      const wish = clock - touched < 8 ? 0 : smooth((since - 2) / 9) * (1 - smooth((since - 19) / 9));
      inside += (wish - inside) * Math.min(1, dt * 1.6);
    } else inside *= Math.exp(-dt * 2.5);
    if (dive.most && inside > 0.001) {
      const door = way.copy(dive.at).addScaledVector(dive.out, 1.9);
      const f = inside;
      camera.position.multiplyScalar((1 - f) * (1 - f)).addScaledVector(door, 2 * f * (1 - f)).addScaledVector(dive.at, f * f);
      way.set(-dive.out.z, 0, dive.out.x).multiplyScalar(0.11 * f * Math.sin(since * 0.33));
      camera.position.add(way);
      aim.lerp(way.clone().multiplyScalar(-3).add(dive.at).addScaledVector(dive.out, -0.9), smooth(f * 1.3));
    }
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    eyeAt.copy(camera.position);
    seen.uEye.value.copy(eyeAt);
    seen.uShow.value = calm ? Math.max(seen.uShow.value, run.state === 'training' ? 0 : 1) : smooth(now / 2.5); // without movement, wait for the finished picture

    // The light goes slowly round, behind the silk more often than not
    if (!calm) sunTurn += dt * 0.06;
    way.subVectors(aim, eyeAt);
    const from = Math.atan2(way.x, way.z) + 0.75 + 0.45 * Math.sin(sunTurn);
    way.set(Math.sin(from) * 0.8, 0.62, Math.cos(from) * 0.8).normalize();
    const toSun = light.uToSun.value.lerp(way, calm || now < 0.1 ? 1 : Math.min(1, dt * 1.2)).normalize();
    sunCamera.position.copy(toSun).multiplyScalar(4);
    sunCamera.lookAt(0, 0, 0);
    sunCamera.updateMatrixWorld();
    light.uSun.value.multiplyMatrices(halfUp, turnNow.multiplyMatrices(sunCamera.projectionMatrix, sunCamera.matrixWorldInverse));

    placePieces();
    light.uScreen.value.set(stage.rows * size.w / size.h, stage.rows);
    light.uSpan.value.set(Math.max(0, eyeAt.length() - 2.6), eyeAt.length() + 2.6);
    renderer.setClearColor(0x000000, 0);
    for (const [target, material, eyes] of [[shade, shader, sunCamera], [through, veiler, camera]] as const) {
      for (const mesh of shadeMeshes) mesh.material = material;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(shadeScene, eyes);
    }
    renderer.setRenderTarget(null);
    tell();
  }, () => {
    camera.fov = size.w < size.h ? 48 : 40;
    through.setSize(Math.ceil(size.w / 2), Math.ceil(size.h / 2));
    camera.setViewOffset(size.w, size.h, 0, -Math.round(size.h * 0.055), size.w, size.h);
  });

  return {
    drag(dx, dy) {
      touched = clock;
      const k = 3.6 / size.h;
      own.turn -= dx * k;
      own.high += dy * k;
      if (!calm) { own.vt = -dx * k * 8; own.vh = dy * k * 8; }
    },
    tap(x, y) {
      touched = clock;
      if (phase === 'leave') return;
      // The nearest piece of silk under the finger
      let [best, near] = [-1, Infinity];
      const at = new THREE.Vector3();
      for (let i = 0; i < pieces; i++) {
        at.fromArray(placeAll, 3 * i);
        const far = at.distanceTo(eyeAt);
        if (at.project(camera).z > 1) continue; // behind the camera
        const off = Math.hypot((at.x + 1) * 0.5 * size.w - x, (1 - at.y) * 0.5 * size.h - y);
        const reach = (SHEET / patches) * size.h / far;
        if (off < Math.max(16, reach) && far < near) { near = far; best = i; }
      }
      if (best < 0 || beads.length + 7 > MOST) { next(); return; }
      const [u, v] = [middles[2 * best], middles[2 * best + 1]];
      const i = Math.min(run.nets.length - 1, Math.floor(step + 1e-6));
      const thought = answer(run.nets[i], u, v);
      thread(sewOn(beads, u, v, thought ? 0 : 1));
      added = true;
      run = createRun(beads, run.nets[i]);
      step = 0;
      opening = false;
      say(`You have sewn ${thought ? 'gold' : 'blue'} beads on, where the network says ${thought ? 'blue' : 'gold'}. It has to fold the silk another way.`);
      if (!calm) go(depth < LAYERS ? 'lift' : 'wait');
    },
    dispose() {
      veil.remove();
      readout.remove();
      shade.dispose();
      sewn.dispose();
      through.dispose();
      shader.dispose();
      veiler.dispose();
      stage.dispose();
    },
  };
}
