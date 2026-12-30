import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { cooperators, oneDefector, stepTogether, type Grid } from '@/lib/game-theory/evolution';
import { changed, CHASE, helpers, mood, regime, SETTLED, type Regime } from '@/lib/game-theory/mosaic';
import { BED_FRAGMENT, BED_VERTEX, BORDER, COURT_FRAGMENT, COURT_VERTEX, STAR, THICK, TILE_FRAGMENT, TILE_VERTEX } from './shaders';

/**
 * Players along each side of the floor. The edges join up, so the pattern meets itself there, and what follows depends
 * on the size: on a floor of 65 all cooperation ends at generation 33. On this one it is rich early and goes on.
 */
const SIZE = 55;
const MIDDLE = (SIZE - 1) / 2;
/** Tiles are drawn in square blocks of this many, so that those out of sight cost nothing */
const BLOCK = 11;
const HINT = 'Drag left or right to change what defecting earns. Tap a star to change that player’s mind.';
const NINE = 'Nine players now cooperate, side by side. They earn enough from one another to spread.';
/** What a defector earns from each cooperating neighbour, to begin with, and how far it can be moved */
const START = 1.85;
const LEAST = 1.05;
const MOST = 3.1;
/** The opening, in seconds: the first defector, and when the copying begins */
const FIRST = 8.2;
const COPYING = 15.4;
/** The still picture for those who prefer no motion */
const STILL = 67;

/** Seconds that generation n stays before the next: slowly at first, and then quickly until the pattern has filled the floor */
function stay(n: number, rich: boolean): number {
  if (n < 6) return [2.2, 2.0, 1.7, 1.4, 1.1, 0.8][n];
  if (n < 26) return 0.4;
  if (n < 46) return rich && n < 32 ? 0.8 : 0.32;
  return rich ? 2.3 : 1;
}
/** Whether cooperators and defectors meet in many places, which is when the carpet is worth lingering on */
function isRich({ size, cells }: Grid): boolean {
  let borders = 0;
  for (let i = 0; i < cells.length; i++) borders += +(cells[i] !== cells[(i + 1) % cells.length]) + +(cells[i] !== cells[(i + size) % cells.length]);
  return borders > 0.18 * cells.length;
}

/** A way of looking: how steeply down, turned how far, how many tiles fit on the shorter side, and at what */
interface View { pitch: number; yaw: number; span: number; x: number; z: number }
/** Standing at the edge, with the carpet spread out in front and the arches behind it */
const STANDING: View = { pitch: 0.4, yaw: 0, span: 23, x: 0, z: 1 };
/** A little higher, to see what a change does */
const STEERING: View = { pitch: 0.72, yaw: 0, span: 23, x: 0, z: 1 };
/** A tall screen shows only a part of the floor, and a corner has more going on than the middle */
const CORNER = { span: 15, x: 15, z: 13 };
/** What the camera does later on, when nobody is steering: for how long, from where, and to where it drifts meanwhile */
const STROLL: [number, View, View][] = [
  [10, STANDING, { ...STANDING, yaw: 0.12 }],
  // Low over the turning tiles
  [15, { pitch: 0.24, yaw: 0.5, span: 5.6, x: 11, z: 17 }, { pitch: 0.2, yaw: 0.42, span: 5.6, x: -8, z: -15 }],
  [9, { pitch: 1.05, yaw: 0.1, span: 21, x: 0, z: 0 }, { pitch: 1.3, yaw: 0, span: 23, x: 0, z: 0 }],
  [16, { pitch: 0.46, yaw: -0.6, span: 20, x: 0, z: 0 }, { pitch: 0.4, yaw: -0.95, span: 18, x: 0, z: 0 }],
  [15, { pitch: 0.22, yaw: -0.35, span: 6.5, x: -13, z: 14 }, { pitch: 0.24, yaw: -0.6, span: 6.5, x: 12, z: -6 }],
  [14, { pitch: 0.5, yaw: 0.7, span: 14, x: 0, z: 0 }, { pitch: 0.42, yaw: 0.3, span: 20, x: 0, z: 0 }],
];
const ROUND = STROLL.reduce((sum, [seconds]) => sum + seconds, 0);

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.2, radius: 0.45, threshold: 0.85 }, sharpness: { max: small ? 2 : 1.5, min: 0.75 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { camera, scene } = stage;

  // ---- the floor
  const table = new Float32Array(SIZE * SIZE * 4);
  const players = new THREE.DataTexture(table, SIZE, SIZE, THREE.RGBAFormat, THREE.FloatType);
  const uniforms = {
    uPlayers: { value: players }, uNow: { value: 0 }, uSize: { value: SIZE }, uHalf: { value: SIZE / 2 + BORDER }, uShow: { value: 0 }, uTurning: { value: 0 },
    uPixel: { value: 0.001 }, uEye: { value: camera.position }, uMoon: { value: new THREE.Vector3(-0.52, 0.44, -0.73).normalize() }, uUnproject: { value: new THREE.Matrix4() },
  };
  const tile = starTile();
  const tiles = new THREE.ShaderMaterial({ vertexShader: TILE_VERTEX, fragmentShader: TILE_FRAGMENT, uniforms });
  for (let i = 0; i < SIZE; i += BLOCK) for (let j = 0; j < SIZE; j += BLOCK) {
    const cells: number[] = [];
    for (let r = i; r < Math.min(SIZE, i + BLOCK); r++) for (let c = j; c < Math.min(SIZE, j + BLOCK); c++) cells.push(c - MIDDLE, r - MIDDLE);
    const block = new THREE.InstancedBufferGeometry();
    for (const name of ['position', 'normal']) block.setAttribute(name, tile.getAttribute(name));
    block.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(cells), 2));
    block.instanceCount = cells.length / 2;
    block.boundingSphere = new THREE.Sphere(new THREE.Vector3(j + BLOCK / 2 - SIZE / 2, 0, i + BLOCK / 2 - SIZE / 2), BLOCK * 0.75 + 1);
    scene.add(new THREE.Mesh(block, tiles));
  }
  const sheet = new THREE.PlaneGeometry(SIZE + 2 * BORDER, SIZE + 2 * BORDER).rotateX(-Math.PI / 2);
  const bed = new THREE.Mesh(sheet, new THREE.ShaderMaterial({ vertexShader: BED_VERTEX, fragmentShader: BED_FRAGMENT, uniforms }));
  bed.renderOrder = 1;
  const court = screenFiller(new THREE.ShaderMaterial({ vertexShader: COURT_VERTEX, fragmentShader: COURT_FRAGMENT, uniforms, depthFunc: THREE.LessEqualDepth, depthWrite: false }));
  court.renderOrder = 2;
  scene.add(bed, court);

  // ---- words
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  const dim = (size: string, at: string) => `radial-gradient(${size} at 50% ${at},rgb(4 5 12/.84),rgb(4 5 12/.8) 40%,rgb(4 5 12/.56) 62%,rgb(4 5 12/.22) 82%,transparent)`;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(31rem,86vw) 8.8rem', 'max(8.3rem,calc(7.5svh + 4rem))')},${dim('min(17rem,66vw) 4.6rem', 'calc(100% - 3.4rem)')}`;
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'position:absolute;left:0;right:0;bottom:4.3rem;text-align:center;pointer-events:none;font:italic 1rem/1.45 Georgia,serif;color:rgb(255 255 255/.84);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);font-variant-numeric:tabular-nums;transition:opacity 1.2s;opacity:0';
  container.append(shade, readout);

  // ---- the game
  let grid: Grid = { size: SIZE, cells: new Uint8Array(SIZE * SIZE).fill(1) };
  let moods = new Int8Array(SIZE * SIZE).fill(SETTLED);
  let b = START; // to two decimals, as it is shown
  let pulled = START; // the same before rounding
  let hurry = -1; // until when to go quickly, so that a new b is felt at once
  let generation = -1; // −1 before the first defector
  let nextAt = calm ? Infinity : FIRST;
  let quietAt = 0; // when the last tile comes to rest
  let now = 0;
  let hintAt = Infinity;
  const words = (line: string, seconds = 11) => { say(line); hintAt = now + seconds; };
  const tell = () => {
    const share = 100 * cooperators(grid);
    readout.textContent = `Defecting earns ${b.toFixed(2)}. ${share > 0 && share < 1 ? 'Under 1' : share < 100 && share > 99 ? 'Over 99' : Math.round(share)}% cooperate.`;
  };

  /** Show a new state of the floor. The change runs outwards from `from` over `spread` seconds, and each tile takes `turn` to turn. */
  const show = (next: Grid, turn: number, spread: number, from = { r: MIDDLE, c: MIDDLE }) => {
    let last = 0;
    for (let i = 0; i < moods.length; i++) {
      const [was, is] = [moods[i], mood(moods[i], next.cells[i])];
      const away = Math.max(Math.abs(Math.floor(i / SIZE) - from.r), Math.abs((i % SIZE) - from.c)) / MIDDLE;
      const wait = calm ? 0 : spread * Math.min(1, away) + 0.12 * turn * Math.random();
      table.set([was, is, uniforms.uNow.value + wait, calm ? 0.001 : turn], i * 4);
      if (was * is < 0) last = Math.max(last, wait + turn);
      moods[i] = is;
    }
    grid = next;
    quietAt = uniforms.uNow.value + last;
    players.needsUpdate = true;
    tell();
  };
  const advance = () => {
    const next = stepTogether(grid, b);
    generation++;
    const wait = now < hurry ? 0.5 : stay(generation, isRich(next));
    show(next, Math.min(1.15, wait * 0.62), wait * 0.34);
    nextAt = now + wait;
  };
  const begin = (turn: number) => {
    generation = 0;
    show(changed(grid, MIDDLE, MIDDLE, 0), turn, 0);
    nextAt = Math.max(COPYING, now + 2.6);
  };
  /** Turn over one player, or nine together */
  const turnOver = (r: number, c: number, to: 0 | 1, reach: number) => {
    if (reach) generation = 5; // a new start, so go quickly again
    show(changed(grid, r, c, to, reach), 0.95, 0, { r, c });
    nextAt = calm ? Infinity : Math.max(nextAt, now + 2.6);
  };
  if (calm) {
    grid = oneDefector(SIZE);
    for (generation = 0; generation < STILL; generation++) {
      const next = stepTogether(grid, b);
      moods = moods.map((m, i) => mood(m, next.cells[i]));
      grid = next;
    }
  }
  moods.forEach((m, i) => table.set([m, m, -9, 1], i * 4));
  players.needsUpdate = true;
  tell();

  let toward: Regime = 'chase';
  let ended = -1; // when one side took the whole floor
  /** Keep the game alive once nobody is steering it */
  const revive = () => {
    if (generation < 1) return;
    if (now - steered > 24 && regime(b) !== 'chase') {
      b = pulled = START;
      toward = 'chase';
      tell();
      if (cooperators(grid) > 0) words('Back to 1.85, where neither side wins.');
    }
    const share = cooperators(grid);
    if (share > 0 && share < 1) { ended = -1; return; }
    if (ended < 0) {
      ended = now;
      if (!share) words(b < CHASE.to ? 'Everybody defects now, and nobody is left to copy.' : 'Everybody defects now, and nobody is left to copy. Drag back below 2 to give cooperators a chance.', 20);
    }
    if (now - ended < 5 || (!share && b >= CHASE.to)) return;
    ended = -1;
    if (share) { turnOver(MIDDLE, MIDDLE, 0, 0); return; }
    turnOver(MIDDLE, MIDDLE, 1, 1);
    words(NINE);
  };

  // ---- where to look from
  const view: View = calm ? { ...STANDING } : { pitch: 0.2, yaw: 0.3, span: 5.2, x: 0, z: -0.8 };
  const goal: View = { ...view };
  let travelled = 0;
  let steered = -1e3; // when the visitor last did something
  let tilt = 0; // how far they have tilted the view
  let strollFrom = Infinity;
  const place = () => {
    const { w, h } = stage.size;
    const portrait = w < h;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    // The span fits the height of a wide screen, or most of the width of a tall one
    const far = view.span / (2 * tan) / (portrait ? (w / h) * 1.6 : 1);
    const pitch = Math.max(0.12, Math.min(1.53, view.pitch - tilt));
    const back = far * Math.cos(pitch);
    camera.position.set(view.x + back * Math.sin(view.yaw), 0.3 + far * Math.sin(pitch), view.z + back * Math.cos(view.yaw));
    // Stay inside the walls
    const wall = SIZE / 2 + BORDER - 1;
    camera.position.x = Math.max(-wall, Math.min(wall, camera.position.x));
    camera.position.z = Math.max(-wall, Math.min(wall, camera.position.z));
    camera.up.set(-Math.sin(view.yaw), 0, -Math.cos(view.yaw));
    camera.lookAt(view.x, 0.3, view.z);
    camera.updateMatrixWorld();
    uniforms.uUnproject.value.copy(camera.projectionMatrix).invert().premultiply(camera.matrixWorld);
  };
  const follow = (dt: number) => {
    const n = Math.max(0, generation);
    if (now < strollFrom) {
      const rise = smooth((now - 13) / 15);
      goal.pitch = 0.2 + 0.16 * smooth((now - 6) / 6) + 0.22 * rise;
      goal.yaw = 0.3 * (1 - rise);
      goal.span = Math.min(STANDING.span, 5.2 + 2.6 * smooth((now - 7) / 5) + 0.75 * n);
      goal.z = -0.8 + 1.8 * rise;
    } else if (now - steered > 14) {
      let at = (now - strollFrom) % ROUND;
      const [seconds, from, to] = STROLL.find(([length]) => (at -= length) < 0)!;
      const part = 1 + at / seconds;
      for (const key of ['pitch', 'yaw', 'span', 'x', 'z'] as const) goal[key] = from[key] + (to[key] - from[key]) * part;
      if (from === STANDING && stage.size.w < stage.size.h) Object.assign(goal, CORNER);
      tilt *= Math.exp(-dt * 0.5);
    }
    const slow = 1 - Math.exp(-dt * (now < strollFrom ? 0.9 : 0.6));
    for (const key of ['pitch', 'yaw', 'x', 'z'] as const) view[key] += (goal[key] - view[key]) * slow;
    view.span *= Math.exp(Math.log(goal.span / view.span) * slow);
  };

  stage.run((dt, clock) => {
    now = clock;
    uniforms.uNow.value = clock;
    uniforms.uShow.value = calm ? 1 : smooth(clock / 3);
    uniforms.uTurning.value = clock < quietAt ? 1 : 0;
    readout.style.opacity = calm || clock > COPYING ? '1' : '0';
    if (!calm) {
      if (clock > nextAt) {
        if (generation < 0) {
          begin(1.7);
        } else advance();
      }
      revive();
      if (strollFrom === Infinity && generation >= 26) strollFrom = clock;
      follow(dt);
    }
    if (clock > hintAt) { hintAt = Infinity; say(HINT); }
    place();
  }, () => {
    const { w, h } = stage.size;
    // The middle of the floor lies a little under the middle of the screen, clear of the words
    camera.setViewOffset(w, h, 0, -0.055 * h, w, h);
    camera.near = 0.1;
    camera.far = 400;
    camera.updateProjectionMatrix();
    uniforms.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / stage.rows;
  });

  /** The player under a place on the screen */
  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const under = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2), camera);
    const at = ray.ray.intersectPlane(floor, new THREE.Vector3());
    if (!at) return null;
    const [r, c] = [Math.round(at.z) + MIDDLE, Math.round(at.x) + MIDDLE];
    return r >= 0 && c >= 0 && r < SIZE && c < SIZE ? { r, c } : null;
  };
  const takeOver = () => {
    if (generation < 0) begin(0.9);
    if (strollFrom === Infinity) strollFrom = now;
    steered = now;
    // From where they are, up to where they can see what comes of it
    if (!calm) Object.assign(goal, STEERING, stage.size.w < stage.size.h ? CORNER : {});
  };

  return {
    drag(dx, dy) {
      takeOver();
      pulled = Math.max(LEAST, Math.min(MOST, pulled + (dx / Math.max(320, stage.size.w)) * 1.3));
      b = Math.round(pulled * 100) / 100;
      tilt = Math.max(-0.6, Math.min(1.2, tilt + dy * 0.004));
      tell();
      // Nothing moves by itself in the still picture, so there the hand turns the generations
      if (calm && (travelled += Math.abs(dx)) > 40) { travelled = 0; show(stepTogether(grid, b), 0, 0); }
      const next = regime(b);
      if (next !== toward) {
        toward = next;
        hurry = now + 5;
        nextAt = Math.min(nextAt, now + 0.1);
        words({
          cooperators: 'At 1.8 and below, groups of cooperators spread, and defectors hold on in thin lines and small patches.',
          chase: 'Between 1.8 and 2, neither side wins. Each keeps growing into the other, and the pattern goes on changing.',
          defectors: 'At 2 and above, defectors take most of the floor. Only solid blocks of cooperators can hold out.',
        }[next], 14);
      }
    },
    tap(x, y) {
      const at = under(x, y);
      if (!at) return;
      takeOver();
      const { r, c } = at;
      const n = helpers(grid, r, c);
      if (cooperators(grid) === 0) {
        turnOver(r, c, 1, 1);
        words(b < CHASE.to ? NINE : 'Nine players now cooperate, side by side. When defecting earns 2 or more, that is not enough to spread.');
        return;
      }
      const was = grid.cells[r * SIZE + c];
      turnOver(r, c, was ? 0 : 1, 0);
      const beside = `${n === 1 ? 'One neighbour cooperates' : `${n === 8 ? 'All eight' : ['None', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][n]} of its neighbours cooperate`}`;
      // Each player also plays against itself, so a cooperator earns one more
      words(was
        ? `This player now defects. ${beside}, so it earns ${n ? (n * b).toFixed(2) : 'nothing'}, where cooperating would earn ${n + 1}.`
        : `This player now cooperates. ${beside}, so it earns ${n + 1}, counting one from itself. Defecting would earn ${n ? (n * b).toFixed(2) : 'nothing'}.`);
      if (calm) { show(stepTogether(grid, b), 0, 0); generation++; }
    },
    dispose() {
      shade.remove();
      readout.remove();
      players.dispose();
      tile.dispose();
      stage.dispose();
    },
  };
}

/** An eight-pointed star of glazed clay, two squares laid across each other, the same above and below */
function starTile(): THREE.BufferGeometry {
  const ring = (inset: number, y: number) => Array.from({ length: 16 }, (_, i) => {
    const r = (i % 2 ? 0.5 * Math.SQRT1_2 / Math.cos(Math.PI / 8) : 0.5) * STAR - inset;
    return new THREE.Vector3(Math.cos((i * Math.PI) / 8) * r, y, Math.sin((i * Math.PI) / 8) * r);
  });
  const rim = 0.032;
  const drop = 0.03;
  const rings = [ring(rim, THICK), ring(0, THICK - drop), ring(0, drop), ring(rim, 0)];
  const at: number[] = [];
  const normals: number[] = [];
  const [e, f, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const face = (a: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    n.crossVectors(e.subVectors(c, a), f.subVectors(d, a)).normalize();
    for (const p of [a, c, d]) { at.push(p.x, p.y, p.z); normals.push(n.x, n.y, n.z); }
  };
  const [above, below] = [new THREE.Vector3(0, THICK, 0), new THREE.Vector3()];
  for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16;
    face(above, rings[0][j], rings[0][i]);
    face(below, rings[3][i], rings[3][j]);
    for (let k = 0; k < 3; k++) {
      face(rings[k][i], rings[k][j], rings[k + 1][i]);
      face(rings[k][j], rings[k + 1][j], rings[k + 1][i]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geometry;
}
