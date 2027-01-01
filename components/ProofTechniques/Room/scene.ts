import * as THREE from 'three';
import { createStage, screenFiller, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { claimOf, createTally, runFrom, TILE, type Claim, type ClaimId, type Run } from '@/lib/proofs/dominoes';
import { filmOf, type Film } from '@/lib/proofs/dominoFall';
import { createRows, createTiles, pick, type RowState } from './field';
import { createCourt } from './court';
import { createPanel } from './panel';
import * as glsl from './shaders';
import { ROWS, TABLE } from './shaders';
import { AHEAD, ALREADY, CLAIM_SAY, falseSay, figures, GAP_SAY, GAPS, INVITE, pushedSay, RISEN, rowName, STILL, TAKE, TAKEN, TIMES } from './words';

const FLAT = Math.PI / 2;
const RAD = Math.PI / 180;
/** How fast time runs in the picture: while the wave runs out, and when the eye goes along with it */
const PACE = 0.5;
const SLOW = 0.11;
/** In the opening the wave runs at its real speed while the eye is high up */
const REAL = 1;
/** Where the sun stands, seen from the middle line of the field: to the left, and low */
const SUN = { around: -62 * RAD, high: 18 * RAD, early: 9.3 * RAD };
/** How far off the far sides of the court are, and how much field is always left before them */
const COURT = { far: 410, left: 280 };
const BALL = 0.3;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pace = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

/** A place to look from: behind the first domino and beside the middle line, how high, and which way */
interface Pose { back: number; side: number; high: number; around: number; down: number; fov: number }
const between = (a: Pose, b: Pose, t: number): Pose => {
  const line = (k: keyof Pose) => mix(a[k], b[k], t);
  return { back: line('back'), side: line('side'), high: Math.exp(mix(Math.log(a.high), Math.log(b.high), t)), around: line('around'), down: line('down'), fov: line('fov') };
};

/** A slab this thin falls once it leans by more than 5.9 degrees. These pushes bring it to 2.9 and then, slowly, to 5.4. */
const ROCKS = [[0.05, 0, 0.7], [-0.018, 0.7, 0.35], [0.094, 1.25, 2.0], [-0.040, 3.25, 0.6], [0.017, 3.85, 0.4], [-0.006, 4.25, 0.25]];
const rocking = (t: number) => ROCKS.reduce((sum, [lean, at, long]) => sum + (t > at && t < at + long ? lean * Math.sin((Math.PI * (t - at)) / long) ** (long > 1 ? 1.3 : 1) : 0), 0);
const ROCKED = 4.5;

/** A wave that somebody has started. `time` is in seconds of falling. */
interface Wave extends Run { time: number }

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;
  const stage = createStage(container, {
    calm, glow: 0, samples: 4,
    bloom: { strength: 0.10, radius: 0.5, threshold: 1.6 },
    sharpness: { max: small ? 2 : 1.5, min: 0.8 },
  });
  if (!stage) return null;
  const { scene, camera, size, renderer } = stage;

  // ---- what the shaders share
  const rows = createRows();
  const table = new THREE.WebGLRenderTarget(TABLE.across, TABLE.down * TABLE.panels, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const shared = {
    uSun: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector3(5.9, 4.3, 2.75) }, uPitch: { value: 1 }, uTriangle: { value: 0 }, uRow: { value: rows.texture },
    uTable: { value: table.texture }, uEye: { value: new THREE.Vector3() }, uPixel: { value: 0.001 }, uView: { value: new THREE.Vector2() },
    uBall: { value: new THREE.Vector4(0, -9, 0, BALL) }, uClock: { value: 0 }, uAxis: { value: 0 }, uUnproject: { value: new THREE.Matrix4() }, uCourt: { value: new THREE.Vector3(1, 0, COURT.far) },
  };
  const stuff = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: shared, ...more });
  const add = (mesh: THREE.Mesh, order: number) => { mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); return mesh; };
  const tiles = createTiles(small ? 26000 : 60000, stuff(glsl.TILE_VERTEX, glsl.TILE_FRAGMENT, { side: THREE.DoubleSide }));
  tiles.meshes.forEach((m) => add(m, 1));
  const ball = add(new THREE.Mesh(new THREE.SphereGeometry(BALL, 48, 32), stuff(glsl.PLAIN_VERTEX, glsl.BALL_FRAGMENT)), 0);
  const court = createCourt(stuff(glsl.COURT_VERTEX, glsl.COURT_FRAGMENT), stuff(glsl.COURT_VERTEX, glsl.COURT_FRAGMENT, { defines: { LEAVES: '' } }));
  court.group.traverse((m) => { m.renderOrder = 2; });
  scene.add(court.group);
  const floor = new THREE.PlaneGeometry(60000, 60000, 24, 24).rotateX(-Math.PI / 2);
  add(new THREE.Mesh(floor, stuff(glsl.GROUND_VERTEX, glsl.GROUND_FRAGMENT)), 3);
  const sky = screenFiller(stuff(glsl.SKY_VERTEX, glsl.SKY_FRAGMENT, { depthWrite: false, depthFunc: THREE.LessEqualDepth }));
  add(sky, 4);

  // The far picture: the same dominoes, looked at from every direction and averaged once
  const alike = { uAlike: { value: new THREE.Vector4() }, uPanel: { value: 0 } };
  const baker = screenFiller(new THREE.ShaderMaterial({ vertexShader: glsl.TABLE_VERTEX, fragmentShader: glsl.TABLE_FRAGMENT, uniforms: { ...shared, ...alike }, depthTest: false }));
  baker.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const bench = new THREE.Scene();
  bench.add(baker);
  const bake = () => {
    for (let k = 0; k < TABLE.panels; k++) {
      alike.uPanel.value = k;
      alike.uAlike.value.set(k % 2 ? FLAT : 0, 0, 0, 0);
      table.viewport.set(0, k * TABLE.down, TABLE.across, TABLE.down);
      renderer.setRenderTarget(table);
      renderer.autoClear = false;
      renderer.render(bench, camera);
    }
    renderer.autoClear = true;
    renderer.setRenderTarget(null);
  };

  // ---- the state of things
  let claim: Claim = claimOf('odds');
  let tally = createTally('odds');
  let gap = 0;
  let film: Film = filmOf('odds', 1);
  let free = calm;
  let clock = 0;
  let waves: Wave[] = [];
  let taken = new Map<number, number>();
  let rising = false;
  let taking = false;
  /** When the first domino was last nudged without falling */
  let nudged = { row: 0, at: -9 };
  let coming = -1;
  let shown = 0;
  let quick = PACE;
  /** How far along the middle line the corner of the wave is, and how closely the eye goes with it */
  let along = 0;
  let follow = 0;
  let last = -9;
  const look = { around: 0, down: 0, aroundTo: 0, downTo: 0 };
  const axis = () => (claim.layout === 'odds' ? 45 * RAD : 0);

  const shine = (high: number) => {
    const a = axis() + SUN.around;
    shared.uSun.value.set(Math.cos(a) * Math.cos(high), Math.sin(high), Math.sin(a) * Math.cos(high));
  };
  let sun = calm ? SUN.high : SUN.early;
  const arrange = () => {
    const a = axis();
    shared.uAxis.value = a;
    shared.uTriangle.value = claim.layout === 'triangle' ? 1 : 0;
    shared.uPitch.value = GAPS[gap].pitch;
    shared.uCourt.value.set(Math.cos(a - 45 * RAD), Math.sin(a - 45 * RAD), shared.uCourt.value.z);
    shine(SUN.high);
    bake();
  };
  const layRows = () => { film = filmOf(claim.layout, GAPS[gap].pitch); tally = createTally(claim.layout); arrange(); };
  arrange();

  const standing: RowState = { arm: 0, corner: 0, lift: 0, glow: 0 };
  const inWave = (w: Wave, n: number) => n >= w.from && (w.to === null || n < w.to);
  /** How far a wave has come: the number of rows that have begun to fall, counted from the corner */
  const frontOf = (w: Wave) => {
    let m = 0;
    if (film.beat > 0 && w.time > film.start(12)) m = Math.floor((w.time - film.start(12)) / film.beat) + 12;
    while (film.start(m + 1) < w.time && film.reaches) m++;
    return Math.min(w.from + m + 1, w.to ?? ROWS);
  };
  const stateOf = (n: number): RowState => {
    const s = { ...standing };
    const wave = waves.find((w) => inWave(w, n));
    if (wave) {
      const end = wave.to !== null && n === wave.to - 1;
      s.arm = film.arm(n - wave.from, wave.time, end);
      if (claim.layout === 'odds') s.corner = film.corner(n - wave.from, wave.time, end);
    }
    const gone = taken.get(n);
    if (gone !== undefined) s.lift = -1.6 * gone;
    if (nudged.row === n && clock > nudged.at && clock < nudged.at + ROCKED) {
      s.arm = s.corner = rocking(clock - nudged.at);
      // Leaning back, it turns on its other edge
      if (s.arm < 0) s.lift += TILE.thick * Math.sin(-s.arm);
    }
    return s;
  };

  // ---- the opening
  const T = TIMES;
  const LAID = [T.lay, T.lay + 1.9, T.lay + 3.9, T.check + 0.3, T.check + 3.0, T.step + 4.4];
  const opening = (n: number, t: number): RowState => {
    const s = { ...standing };
    const rise = T.stand + 0.3 + n * 0.12;
    if (n < LAID.length) {
      const at = LAID[n];
      const up = pace(t, rise, rise + 1.5);
      if (n === 0) s.arm = s.corner = FLAT * pace(t, at - 1, at) * (1 - up);
      else {
        // Each L comes up through the floor, and is set down flat. The sixth hangs over its place for a while.
        const from = n === 5 ? T.step + 0.3 : at - 1.7;
        const over = pace(t, from, from + 1.0);
        s.arm = s.corner = FLAT * (1 - up);
        s.lift = over <= 0 ? -3 : mix(-0.16, n === 5 ? 1.0 : 0.55, over) * (1 - pace(t, at - 0.7, at));
        s.glow = n === 5 ? 0.5 * pace(t, T.step + 1, T.step + 2) * (1 - pace(t, at + 0.6, at + 2)) : 0;
      }
    } else {
      // The rest of the field comes up out of the floor, farther and farther out
      const start = T.stand + 1.1 + 1.35 * Math.log(1 + (n - 5) * 0.16);
      s.lift = -1.6 * (1 - pace(t, start, start + 1.3));
      if (t < start) s.lift = -3;
    }
    return s;
  };

  let active = ROWS;
  const pose = (): Pose => {
    const tall = size.h / size.w > 1.1;
    const close: Pose = tall ? { back: 7, side: 0, high: 1.2, around: 0, down: 4.2, fov: 34 } : { back: 6, side: -0.45, high: 1.0, around: 0, down: 4.6, fov: 30 };
    const over: Pose = tall ? { back: 14, side: 0, high: 10.5, around: 0, down: 23, fov: 49 } : { back: 9.6, side: -0.3, high: 7.4, around: -1, down: 25, fov: 38 };
    const low: Pose = tall ? { back: 6.5, side: 0, high: 2.9, around: 0, down: 8, fov: 46 } : { back: 6.2, side: -1.5, high: 2.3, around: -1, down: 6.6, fov: 38 };
    const grand: Pose = tall ? { back: 84, side: 0, high: 88, around: 0, down: 15, fov: 50 } : { back: 74, side: -6, high: 86, around: 0, down: 14.5, fov: 45 };
    // At rest: near the corner when everything stands, and behind the wave while it runs
    const home: Pose = tall ? { back: 13, side: 0, high: 7.5, around: 0, down: 9.2, fov: 50 } : { back: 11.5, side: 1.2, high: 5.0, around: 0, down: 8, fov: 40 };
    const behind: Pose = tall ? { back: 31 - along, side: 0, high: 11.5, around: 0, down: 9.2, fov: 50 } : { back: 33 - along, side: -1.5, high: 9.2, around: -3, down: 8, fov: 40 };
    // From beside the first domino, to see it lean
    const beside: Pose = tall ? { back: 4.6, side: 4.6, high: 1.5, around: -46, down: 7, fov: 40 } : { back: 3.3, side: 3.6, high: 1.25, around: -47, down: 6, fov: 34 };
    const rest = between(home, behind, follow);
    if (free) {
      const t = clock - nudged.at;
      return nudged.row === 0 && !claim.first ? between(rest, beside, pace(t, -0.9, 0.2) * (1 - pace(t, ROCKED - 0.1, ROCKED + 1.5))) : rest;
    }
    let p = between(close, over, pace(clock, T.lay - 0.4, T.lay + 4.6));
    p = between(p, low, pace(clock, T.stand + 0.2, T.stand + 4.2));
    p = between(p, grand, pace(clock, T.push + 0.5, T.push + 5.6));
    return between(p, behind, pace(clock, T.proof, T.over - 0.6));
  };
  const frame = () => {
    const p = pose();
    const breath = calm ? 0 : 1;
    const a = axis() + p.around * RAD + look.around + breath * 0.012 * Math.sin(clock * 0.13);
    const down = clamp(p.down * RAD + look.down, 0.06, 1.2);
    const mid = axis();
    const [cx, cz] = [Math.cos(mid), Math.sin(mid)];
    const swing = look.around;
    // Turning goes round a place on the floor ahead, so that the field stays in the picture
    const ahead = p.high * 2.2;
    const [hx, hz] = [-cx * p.back - cz * p.side + cx * ahead, -cz * p.back + cx * p.side + cz * ahead];
    camera.position.set(hx - Math.cos(mid + swing) * ahead, p.high * (1 + 0.9 * clamp(look.down, -0.4, 1)) + breath * 0.02 * p.high * Math.sin(clock * 0.19), hz - Math.sin(mid + swing) * ahead);
    camera.fov = p.fov;
    camera.near = Math.max(0.05, p.high * 0.12);
    camera.far = 42000;
    camera.up.set(0, 1, 0);
    camera.lookAt(camera.position.x + Math.cos(a) * Math.cos(down), camera.position.y - Math.sin(down), camera.position.z + Math.sin(a) * Math.cos(down));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const tan = Math.tan((p.fov * RAD) / 2);
    const pixel = (2 * tan) / stage.rows;
    shared.uEye.value.copy(camera.position);
    shared.uPixel.value = pixel;
    shared.uView.value.set(size.w * (stage.rows / size.h), stage.rows);
    court.set(axis() - 45 * RAD, shared.uCourt.value.z);
    shared.uUnproject.value.copy(camera.projectionMatrix).multiply(new THREE.Matrix4().copy(camera.matrixWorldInverse).setPosition(0, 0, 0)).invert();
    // The clouds begin where they leave the first hundred rows in the sun
    shared.uClock.value = 340 + (calm ? 25 : clock);
    const bottom = down + (p.fov * RAD) / 2;
    const near = bottom > FLAT - 0.02 ? -1e3 : (camera.position.y - 1.4) / Math.tan(bottom);
    // Beyond this the far picture has taken over altogether (the same bound as `fade` in the shader)
    const reach = Math.sqrt((0.44 * camera.position.y * GAPS[gap].pitch) / pixel) + 3;
    tiles.fill(claim.layout, GAPS[gap].pitch, active, { eye: camera.position, fx: Math.cos(a), fz: Math.sin(a), wide: (tan * size.w) / size.h * (1 + 0.5 * Math.sin(down)) / Math.cos(down), near, reach });
  };
  const onScreen = (x: number, y: number, z: number) => {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (0.5 - v.y * 0.5) * size.h };
  };

  /** The brass ball comes rolling along the middle line, touches the first domino, and stays */
  const roll = () => {
    const touch = claim.layout === 'odds' ? 0.03 - BALL : -0.06 - BALL;
    let away = 2.3;
    if (!free) away = 5.5 * (1 - pace(clock, T.push - 1.9, T.push + 0.35)) ** 1.0;
    else if (coming >= 0) away = 1.6 * (coming / 0.5);
    else if (waves.some((w) => w.from === 0) && !rising) away = 0;
    // It leans on the false first domino twice, and rolls back
    else if (nudged.row === 0 && !claim.first && clock - nudged.at < 2.2) away = 0;
    shown += calm ? away - shown : (away - shown) * (free && coming < 0 ? 0.06 : 1);
    const at = touch - shown;
    const hidden = !free && clock < T.push - 2.2;
    ball.visible = !hidden;
    ball.position.set(Math.cos(axis()) * at, BALL, Math.sin(axis()) * at);
    ball.updateMatrixWorld();
    shared.uBall.value.set(ball.position.x, hidden ? -9 : BALL, ball.position.z, BALL);
  };

  const front = () => waves.reduce((most, w) => Math.max(most, w.to === null ? frontOf(w) : 0), 0);
  const tell = () => {
    panel.set({ claim: claim.id, gap, taking, fallen: waves.length > 0 || taken.size > 0 });
    if (!free) {
      // The sums as the Ls are laid down
      const laid = LAID.filter((at) => clock > at - 0.15).length;
      const n = clock < T.push ? laid : Math.max(0, front());
      if (n && clock < T.stand + 1.5) panel.read(...figures('odds', n, tally), true);
      else if (n && clock > T.push) { if (clock - last > 0.2) { panel.read(...figures('odds', n, tally), true); last = clock; } } else panel.read('', '', false);
      const arm = T.step + 1.4;
      const seen = pace(clock, arm, arm + 0.8) * (1 - pace(clock, T.stand - 0.6, T.stand));
      const lift = opening(5, clock).lift;
      const spots: [string, number, number][] = [['5', 5.5, 2.3], ['5', 2.3, 5.5], ['1', 5.5, 5.5]];
      spots.forEach(([word, x, z], i) => { const p = onScreen(x, lift + 0.1, z); panel.tag(i, word, p.x, p.y, seen); });
      return;
    }
    if (clock - last < 0.2 && !calm) return;
    last = clock;
    // Everything that has fallen without a break from the first row on
    let n = 0;
    for (let w = waves.find((v) => v.from === 0); w; w = waves.find((v) => v.from === n)) { const to = frontOf(w); if (to <= n) break; n = to; }
    if (n) {
      panel.read(...figures(claim.id, n, tally), true);
    } else if (waves.length) {
      const w = waves[0];
      const [a, b] = [w.from + 1, frontOf(w)];
      panel.read(a === b ? `${rowName(claim.id, a)} has fallen` : `${rowName(claim.id, a)} to ${rowName(claim.id, b)} have fallen`, `${w.from === 1 ? 'The first still stands' : `The first ${w.from.toLocaleString('en')} still stand`}`, true);
    } else panel.read(taken.size ? `${rowName(claim.id, Math.min(...taken.keys()) + 1)} is missing` : claim.id === 'odds' ? 'Every L stands' : 'Every row stands', `Gap ${Math.round((GAPS[gap].pitch - 0.1) * 50)} mm, height 49 mm`, true);
  };
  const write = () => {
    active = ROWS;
    for (let n = 0; n < ROWS; n++) {
      const s = !free && clock < T.push ? opening(n, clock) : stateOf(n);
      rows.set(n, s);
      if (s.lift < -2 && active === ROWS && n >= LAID.length) { active = n; }
    }
    rows.sent();
  };

  // ---- what the visitor may do
  const start = (row: number) => {
    const blocked = [...taken.keys(), ...waves.map((w) => w.from)];
    if (waves.some((w) => inWave(w, row) && frontOf(w) > row)) return null;
    return runFrom(row, film.reaches, blocked);
  };
  const push = (row: number) => {
    rising = false;
    if (!claim.first) { nudged = { row, at: clock + (calm ? -9 : row ? 0.05 : 0.9) }; say(falseSay(row + 1)); return; }
    if (taken.has(row)) { say(TAKEN(claim.id, row + 1)); return; }
    const run = start(row);
    if (!run) { say(ALREADY(claim.id, row + 1)); return; }
    const missing = run.to !== null && taken.has(run.to);
    // A wave on its way here will end at the rows that now fall before it comes
    const behind = waves.some((w) => w.from < row && (w.to === null || w.to > row));
    for (const w of waves) if (w.from < row && (w.to === null || w.to > row)) w.to = row;
    waves.push({ ...run, time: calm ? (run.to === null ? stillTime() : 9) : 0 });
    quick = 0.2;
    // A wave that ends at rows which had fallen before has not been stopped by anything
    const joined = run.to !== null && !missing && film.reaches;
    say(behind && film.reaches ? AHEAD(claim.id, row + 1) : pushedSay(claim.id, row + 1, joined ? null : run.to, missing));
  };
  const stillTime = () => film.start(12) + film.beat * 22;
  const first = () => {
    begin();
    if (waves.some((w) => w.from === 0)) { again(); return; }
    if (calm || !claim.first) { push(0); return; }
    coming = 0.5;
  };
  const again = () => {
    begin();
    taking = false;
    coming = -1;
    if (calm) { waves = []; taken = new Map(); say(RISEN); return; }
    rising = true;
    say(RISEN);
  };
  const take = (row: number) => {
    taking = false;
    if (waves.some((w) => inWave(w, row) && frontOf(w) > row)) { say(ALREADY(claim.id, row + 1)); return; }
    taken.set(row, calm ? 1 : 0);
    for (const w of waves) if (w.from < row && (w.to === null || w.to > row)) w.to = row;
    say(TAKEN(claim.id, row + 1));
  };
  const change = (to: ClaimId, gapTo: number) => {
    begin();
    claim = claimOf(to);
    gap = gapTo;
    waves = [];
    taken = new Map();
    rising = taking = false;
    coming = -1;
    layRows();
  };
  const begin = () => {
    if (free) return;
    free = true;
    if (clock < T.push) { waves = []; follow = 0; }
    panel.show();
    panel.dim(1);
    say(INVITE);
  };
  const panel = createPanel(container, small, {
    claim(to) { change(to, gap); say(CLAIM_SAY[to]); },
    gap(to) { change(claim.id, to); say(GAP_SAY[to]); },
    push: first,
    take() { begin(); taking = !taking; say(taking ? TAKE : INVITE); },
    again,
  });
  if (calm) {
    waves = [{ from: 0, to: null, time: 0 }];
    waves[0].time = stillTime();
    panel.show();
    panel.dim(1);
    say(STILL);
  }

  const move = (dt: number) => {
    if (!free && clock >= T.push && !waves.length) { waves = [{ from: 0, to: null, time: 0 }]; quick = 0.16; }
    if (coming >= 0) { coming -= dt; if (coming < 0) push(0); }
    const fast = free ? PACE : mix(PACE, REAL, pace(clock, T.push + 0.6, T.push + 2));
    quick += (mix(fast, SLOW, free ? pace(front(), 75, 115) : pace(clock, T.proof - 2, T.proof + 0.3)) - quick) * (1 - Math.exp(-dt * 0.9));
    for (const w of waves) {
      // Setting up again is the same film run backwards, slower and slower towards the corner
      if (rising) w.time = Math.min(w.time, 6) - dt * (0.25 + 1.5 * Math.max(0, Math.min(w.time, 6)));
      else w.time += dt * quick;
    }
    if (rising) {
      waves = waves.filter((w) => w.time > 0);
      for (const [row, gone] of taken) { if (gone <= 0) taken.delete(row); else taken.set(row, gone - dt * 1.6); }
      if (!waves.length && !taken.size) rising = false;
    } else for (const [row, gone] of taken) if (gone < 1) taken.set(row, Math.min(1, gone + dt * 1.8));
  };

  stage.run((dt, time) => {
    clock = calm ? 1e3 : time;
    if (!free && clock > T.over) begin();
    const soft = calm ? 1 : 1 - Math.exp(-dt * 6);
    look.around += (look.aroundTo - look.around) * soft;
    look.down += (look.downTo - look.down) * soft;
    if (!calm) move(dt);
    const n = front();
    const goal = n * GAPS[gap].pitch * (claim.layout === 'odds' ? Math.SQRT2 : 1);
    if (n) along = calm ? goal : along + clamp((goal - along) * (1 - Math.exp(-dt * 1.6)), -60 * dt, 42 * dt);
    const going = n > 14 && !rising ? 1 : 0;
    follow = calm ? going : free ? follow + (going - follow) * (1 - Math.exp(-dt * 0.8)) : 1;
    if (follow < 0.01) along = goal;
    // The sun comes up over the arcade as the dominoes stand up
    sun = calm ? SUN.high : free ? sun + (SUN.high - sun) * (1 - Math.exp(-dt * 1.2)) : mix(SUN.early, SUN.high, pace(clock, T.stand - 0.5, T.push - 1));
    shine(sun);
    shared.uCourt.value.z = Math.max(COURT.far, n * GAPS[gap].pitch + COURT.left);
    write();
    roll();
    frame();
    tell();
    if (!free) panel.dim((clock - T.lay) / 1.5);
  });

  const under = (x: number, y: number) => {
    const d = new THREE.Vector3((x / size.w) * 2 - 1, 1 - (y / size.h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    return pick(claim.layout, GAPS[gap].pitch, camera.position, d, (n) => rows.get(n));
  };
  let entered = false;
  const keys = (e: KeyboardEvent) => {
    entered = e.key === 'Enter' || e.key === ' ';
    const by = e.key === '+' || e.key === '=' ? 1 : e.key === '-' ? -1 : 0;
    const to = clamp(gap + by, 0, GAPS.length - 1);
    if (by && to !== gap) { change(claim.id, to); say(GAP_SAY[to]); }
  };
  const touch = () => { entered = false; };
  container.addEventListener('keydown', keys);
  container.addEventListener('pointerdown', touch);

  return {
    drag(dx, dy) {
      begin();
      look.aroundTo = clamp(look.aroundTo - (dx / size.w) * 1.3, -0.75, 0.75);
      look.downTo = clamp(look.downTo + (dy / size.h) * 0.9, -0.08, 0.7);
    },
    tap(x, y) {
      const early = !free;
      begin();
      if (entered) { first(); return; }
      if (early) { say(INVITE); return; }
      const piece = under(x, y);
      if (!piece) { say(taking ? TAKE : INVITE); return; }
      if (taking) take(piece.row);
      else push(piece.row);
    },
    hover(at) { container.style.cursor = at && free && under(at.x, at.y) ? 'pointer' : ''; },
    dispose() {
      container.removeEventListener('keydown', keys);
      container.removeEventListener('pointerdown', touch);
      container.style.cursor = '';
      baker.geometry.dispose();
      (baker.material as THREE.Material).dispose();
      court.dispose();
      rows.texture.dispose();
      table.dispose();
      panel.dispose();
      stage.dispose();
    },
  };
}
