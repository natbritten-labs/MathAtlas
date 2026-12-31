import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { arrangements, check, facing, fits, makePuzzle, Search, seams, type Laid, type Puzzle } from '@/lib/pnp/moths';
import { createPanel } from './panel';
import { MOTHS } from './species';
import { FLIGHT, Swarm } from './swarm';
import { createWall, SHADES, THICK } from './wall';
import { ABOUT, checking, FINISHED, found, invite, looking, starting, STILL, stopped, TIMES, verdict, wholeOf, yours } from './words';

/** The two puzzles of the opening, chosen for how they look and for a search of ordinary length */
const WALL = { n: 8, seed: 544 };
const FIRST = { n: 4, seed: 700 };
/** A few that belong to no tile and fly about the lamp: species, place and height in board widths, tone. The last is for upright screens. */
const GUESTS = [[1, -0.45, -0.05, 0.13, 0.6], [4, -0.56, -0.20, 0.20, -0.5], [3, -0.41, 0.21, 0.20, 0.2], [1, -0.19, 0.43, 0.04, 0.4]];
/** Seconds without a touch before the room says something, before the computer goes on by itself, and between remarks */
const QUIET = 22;
const PATIENCE = 45;
const REMARK = 13;
/** How far above the middle of the board the eye looks, in heights of the picture, when all the moths are up */
const SKY = 0.04;
/** Milliseconds of every frame that a long search may use */
const SLICE = 5;
/** Without movement there is nothing to watch, so a search stops here by itself */
const CALM_LIMIT = 5e7;
const TURN = Math.PI / 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The same angle, the nearest way round */
const near = (angle: number, to: number) => angle + 2 * Math.PI * Math.round((to - angle) / (2 * Math.PI));

/** How a tile lies: the middle of its underside, its turn, and its slope */
interface Lie { x: number; y: number; z: number; turn: number; sx: number; sy: number }
/** A tile on its way to where it belongs */
interface Piece {
  x: number; y: number; z: number; turn: number;
  /** How steeply it leans, along and up */
  sx: number; sy: number;
  /** Where to, and when to set out */
  to: Lie & { at: number };
  glow: number;
}
/** A moth is made where two halves meet, one for each seam */
interface Moth {
  whole: number; // 0 to 1, how much alive it is
  glow: number;
  phase: number;
  /** A short flight of its own above its place: when it began, and how long it lasts */
  flight: { from: number; long: number } | null;
  /** Which way it points in the air */
  head: number;
  /** When it last opened its wings */
  stir: number;
}

/**
 * Lay a tile down on those that are there already. It comes to rest on three points round its middle, as low as they
 * allow: of all such planes through what is below it, that is the one highest at the middle.
 */
function drop(x: number, y: number, turn: number, lying: Lie[]): Lie {
  const below = lying.filter((l) => Math.hypot(l.x - x, l.y - y) < 1.5);
  const spots: number[][] = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [dx, dy] = [((c * i - s * j) * 0.497) / 2, ((s * i + c * j) * 0.497) / 2];
    let high = 0;
    for (const l of below) {
      const [ex, ey] = [x + dx - l.x, y + dy - l.y], [a, b] = [Math.cos(l.turn), Math.sin(l.turn)];
      if (Math.max(Math.abs(a * ex + b * ey), Math.abs(a * ey - b * ex)) < 0.58) high = Math.max(high, l.z + l.sx * ex + l.sy * ey + THICK * Math.hypot(1, l.sx, l.sy) + 0.004);
    }
    // Inside the tile only what sticks up can carry it
    if (high > 0 || Math.max(Math.abs(i), Math.abs(j)) === 2) spots.push([dx, dy, high]);
  }
  const best = { x, y, z: 0, turn, sx: 0, sy: 0 };
  if (!below.length) return best;
  for (const [i, [ax, ay, az]] of spots.entries()) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++) {
    const [bx, by, bz] = spots[j], [cx, cy, cz] = spots[k];
    const all = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(all) < 1e-3) continue;
    const u = (bx * cy - cx * by) / all, v = (cx * ay - ax * cy) / all, w = 1 - u - v;
    const z = u * az + v * bz + w * cz;
    if (u < 0 || v < 0 || w < 0 || z <= best.z) continue;
    best.z = z;
    best.sx = ((bz - az) * (cy - ay) - (cz - az) * (by - ay)) / all;
    best.sy = ((cz - az) * (bx - ax) - (bz - az) * (cx - ax)) / all;
  }
  return best;
}

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const small = Math.min(container.clientWidth, container.clientHeight) < 600;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const stage = createStage(container, {
    calm, bloom: { strength: 0.16, radius: 0.5, threshold: 0.9 }, sharpness: { max: small ? 2 : 1.75, min: 0.8 }, samples: 4, glow: 0.25,
  });
  if (!stage) return null;
  const { renderer, scene, camera, size } = stage;
  camera.fov = 26;
  camera.far = 200;
  const wall = createWall(scene, renderer, small);
  const { shared } = wall;
  const upright = () => size.w < size.h;

  // ---- the puzzle and where its tiles are
  let puzzle: Puzzle = makePuzzle(WALL.n, WALL.seed);
  let joints = seams(puzzle.n);
  /** What lies on each place of the board */
  let board: (Laid | null)[] = [...puzzle.made];
  let pieces: Piece[] = [];
  let moths: Moth[] = [];
  /** Where a tile lies when it is not on the board */
  let heap: Lie[] = [];
  let clock = 0;
  let seed = calm ? 11 : 1 + Math.floor(Math.random() * 1e6);

  /** The great flight, when it began, and when it was called off */
  let swarm: Swarm | null = null;
  let lifted = 0;
  let recalled = Infinity;

  const place = (cell: number) => {
    const { n } = puzzle;
    return { x: (cell % n) - (n - 1) / 2, y: (n - 1) / 2 - Math.floor(cell / n) };
  };
  const cellAt = (x: number, y: number) => {
    const { n } = puzzle;
    const [column, row] = [Math.round(x + (n - 1) / 2), Math.round((n - 1) / 2 - y)];
    return column < 0 || row < 0 || column >= n || row >= n ? -1 : row * n + column;
  };
  /** Loose tiles lie beside the board, or below it on an upright screen, leaning on one another where they must */
  const pile = () => {
    const { n, tiles } = puzzle;
    let s = n * 977;
    const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const wide = upright();
    heap = [];
    tiles.forEach((_, i) => {
      const side = i % 2 ? 1 : -1;
      const reach = Math.max(0.9, 0.24 * n);
      let best: Lie | null = null, room = -Infinity;
      // Of a few places, one that is far from the others and not too steep
      for (let k = 0; k < 7; k++) {
        const x = wide ? (random() - 0.5) * (n - 0.2) : side * (n / 2 + 1.0 + random() * reach);
        const y = wide ? -n / 2 - 0.95 - random() * Math.max(0.5, n * 0.13) : side > 0 ? (random() - 0.5) * (n - 0.9) - 0.1 : -0.36 * n + random() * 0.55 * n; // clear of the lamp
        const lie = drop(x, y, random() * 2 * Math.PI, heap);
        const free = Math.min(1.2, ...heap.map((h) => Math.hypot(h.x - x, h.y - y))) - 4 * Math.max(0, Math.hypot(lie.sx, lie.sy) - 0.2) - 0.8 * lie.z;
        if (free > room) { room = free; best = lie; }
      }
      heap.push(best!);
    });
  };
  const send = (tile: number, lie: Lie, wait = 0) => {
    const p = pieces[tile];
    const goal = { ...lie, turn: near(lie.turn, p.turn) };
    if (Math.abs(p.to.x - goal.x) + Math.abs(p.to.y - goal.y) + Math.abs(p.to.z - goal.z) + Math.abs(p.to.turn - goal.turn) < 1e-4) return;
    p.to = { ...goal, at: clock + wait };
    if (calm) Object.assign(p, goal);
  };
  /** Send every tile to its place on the board, or to the heap */
  const settle = (wait: (tile: number) => number = () => 0) => {
    const loose = new Set(pieces.keys());
    board.forEach((laid, cell) => {
      if (!laid) return;
      loose.delete(laid.tile);
      const at = place(cell);
      send(laid.tile, { ...at, z: 0, turn: -laid.turn * TURN, sx: 0, sy: 0 }, wait(laid.tile));
    });
    loose.forEach((tile) => send(tile, heap[tile], wait(tile)));
  };
  /** Bring out another puzzle. Its tiles come in from outside. */
  const lay = (next: Puzzle, start: (Laid | null)[], far = 1.9) => {
    puzzle = next;
    board = start;
    joints = seams(next.n);
    wall.edges.array.fill(0);
    next.tiles.forEach((t, i) => wall.edges.setXYZW(i, t[0], t[1], t[2], t[3]));
    pieces = next.tiles.map((_, i) => {
      const a = i * 2.39996, r = next.n * far + 3;
      const spot = { x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.6, turn: a, sx: 0, sy: 0 };
      return { ...spot, to: { ...spot, at: 0 }, glow: 0 };
    });
    moths = joints.map((_, i) => ({ whole: 0, glow: 0, phase: (i * 2.4) % 6.283, flight: null, head: 0, stir: -99 }));
    swarm = null;
    pile();
    settle((tile) => (calm ? 0 : (tile % 13) * 0.05));
  };

  // ---- what is going on
  let search: Search | null = null;
  let began = 0;
  let pace = 0.75;
  let shown = 0;
  let still = false;
  /** Where a check has got to */
  let sweeping: { from: number; long: number; seen: number; tell: boolean } | null = null;
  /** The board has been solved, and the moths have been let out for it */
  let glory = -1;
  /** It is solved, but the last tile is still on its way */
  let due = false;
  let opened = calm;
  let touched = 0;
  let spoken = 0;
  let about = 0;
  let cursor: number | null = null;
  let carrying = false;
  const hand = { down: null as { x: number; y: number } | null, tile: -1, from: -1, x: 0, y: 0 };
  const lean = { x: 0, y: 0, toX: 0, toY: 0 };

  const good = () => check(puzzle, board);
  const solved = () => good().every(Boolean);
  /** Where the moth of seam i rests */
  const rest = (i: number) => {
    const { a, side } = joints[i], at = place(a);
    return side === 1 ? { x: at.x + 0.5, y: at.y } : { x: at.x, y: at.y - 0.5 };
  };
  /** Up from its seam, round above it and down again */
  const fly = (i: number, wait: number, long: number) => {
    if (!moths[i].flight && !swarm) moths[i].flight = { from: clock + wait, long };
  };
  /** How much of the height the picture shows of the plane of the board, so that the board sits between words and buttons */
  const frame = () => {
    const { n } = puzzle;
    return upright() ? Math.max((n + 0.32) / 0.96 / camera.aspect, (n + 0.3) / 0.58) : (n + 0.32) / 0.71;
  };
  /** How far the eye draws back for the great flight */
  const back = () => (upright() ? 1.6 : 1.4);
  /** A ripple of opening wings runs over the board, and then they all go up together */
  const celebrate = () => {
    due = false;
    glory = clock;
    const { n } = puzzle, high = frame() * back();
    moths.forEach((m, i) => {
      const at = rest(i);
      m.flight = null;
      m.stir = clock + 0.15 + (0.75 / n) * (at.x - at.y + n);
    });
    // Clear of the words above, and of the buttons below when they are there
    const [top, bottom] = [0.25, opened ? (upright() ? -0.30 : -0.37) : -0.40];
    swarm = new Swarm(joints.map((_, i) => rest(i)), {
      x: 0, y: high * (SKY + (top + bottom) / 2), across: high * camera.aspect * 0.48, along: (high * (top - bottom)) / 2,
    }, upright());
    lifted = clock + 1.9;
    recalled = Infinity;
    // They need all the room there is
    if (!opened) panel.tell('');
  };
  /** Back to the board at once, because the visitor wants it */
  const recall = () => { if (swarm && recalled === Infinity) recalled = clock; };

  const begin = (rate: number) => {
    search = new Search(puzzle);
    began = clock;
    pace = rate;
    shown = -1;
    still = false;
    board = board.map(() => null);
    cursor = null;
    glory = -1;
    due = false;
    moths.forEach((m) => { m.flight = null; });
    recall();
    settle((tile) => (tile % 7) * 0.03);
    panel.searching(true);
  };
  const end = () => {
    if (!search) return;
    const last = search;
    search = null;
    panel.searching(false);
    // Whatever is not on the board goes back into the gaps
    const loose = new Set(puzzle.tiles.keys());
    board.forEach((l) => l && loose.delete(l.tile));
    const rest = [...loose];
    board = board.map((l) => l ?? { tile: rest.pop()!, turn: 0 });
    settle();
    return last.tries;
  };
  const halt = () => { const n = end(); if (n !== undefined) say(stopped(n)); };
  const seek = () => {
    if (!search) return;
    const age = clock - began - 0.9;
    // Slow enough to follow at first, then as fast as this device goes
    const goal = calm ? CALM_LIMIT : age < 0 ? 0 : Math.ceil(5 * (Math.exp(pace * age) - 1));
    const stop = performance.now() + (calm ? 2 * SLICE : SLICE);
    while (search.tries < goal && !search.solved && performance.now() < stop) search.run(Math.min(goal, search.tries + 2e5));
    if (opened) panel.tell(looking(search.tries));
    // Without movement there is only the answer to show
    if (calm && !search.solved && search.tries < goal) return;
    if (search.solved || calm || clock - shown > (search.tries < 40 ? 0.1 : 0.2)) {
      shown = clock;
      board = search.board();
      settle();
    }
    if (search.solved) {
      const { tries } = search;
      search = null;
      panel.searching(false);
      if (opened) say(found(tries, puzzle.n));
      panel.tell(wholeOf(joints.length, puzzle.n));
      due = !calm;
    } else if (calm) halt(); else if (opened && !still && clock - began > 26) { still = true; say(STILL); }
  };
  const sweep = (long: number, tell: boolean) => { sweeping = { from: clock, long, seen: 0, tell }; };
  const fresh = (n: number, solvedAlready = false) => {
    if (search) end();
    search = null;
    sweeping = null;
    glory = -1;
    due = false;
    panel.searching(false);
    const next = makePuzzle(n, seed++);
    lay(next, solvedAlready ? [...next.made] : [...next.start]);
    cursor = null;
    panel.mark(n);
    panel.tell(wholeOf(good().filter(Boolean).length, n));
  };
  const panel = createPanel(container, small, {
    check() {
      act();
      if (search) halt();
      if (calm) { say(verdict(good().filter(Boolean).length, puzzle.n)); return; }
      sweep(Math.min(3.2, 1.1 + 0.25 * puzzle.n), true);
    },
    search() { act(); if (search) halt(); else begin(0.75); },
    fresh() { act(); fresh(puzzle.n); say(invite(touch)); },
    size(n) { act(); fresh(n); say(starting(n, arrangements(n))); },
  });
  const act = () => { touched = spoken = clock; };

  const width = { now: WALL.n };

  // ---- the eye: middle of the picture, how much of the height it shows, and how far it leans
  const view = { x: 0, y: 0, high: 2, lean: 0.36 };
  const goal = { ...view };
  const aim = (dt: number) => {
    const { n } = puzzle;
    const tall = upright();
    const two = !opened && clock < TIMES.wall;
    if (two) {
      const at = place(3 * n + 3);
      Object.assign(goal, { x: at.x + 0.5, y: at.y + (tall ? 0.15 : 0.13), high: tall ? 5.4 - 0.02 * clock : 2.02 - 0.02 * clock, lean: 0.42 });
    } else {
      const loose = !!search || (!opened && clock > TIMES.loose && clock < TIMES.solved);
      const high = frame();
      const [t, up] = [clock - lifted, swarm && recalled === Infinity];
      if (up && t > -0.8 && t < FLIGHT - 1.3) Object.assign(goal, { x: 0, y: SKY * high * back(), high: high * back(), lean: 0.3 });
      else Object.assign(goal, { x: 0, y: (tall ? (loose ? -0.068 : 0.03) : 0.078) * high, high: high * (loose ? (tall ? (n === 3 ? 1.42 : 1.24) : 1.06) : 1), lean: 0.3 });
    }
    const k = calm || clock < 0.1 ? 1 : 1 - Math.exp(-dt * (two ? 1.5 : 2.1));
    view.x += (goal.x - view.x) * k;
    view.y += (goal.y - view.y) * k;
    view.high = Math.exp(mix(Math.log(view.high), Math.log(goal.high), k));
    view.lean += (goal.lean - view.lean) * k;
    const idle = calm ? 0 : 0.018 * Math.sin(clock * 0.21);
    lean.x += (lean.toX - lean.x) * (calm ? 1 : 1 - Math.exp(-dt * 4));
    lean.y += (lean.toY - lean.y) * (calm ? 1 : 1 - Math.exp(-dt * 4));
    const away = view.high / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const [a, b] = [view.lean, idle + lean.x * 0.05];
    camera.position.set(view.x + away * Math.sin(b), view.y - away * Math.sin(a) * Math.cos(b), away * Math.cos(a) * Math.cos(b));
    camera.lookAt(view.x, view.y, 0);
    camera.near = Math.max(0.05, away * 0.1);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // The lamp stands low on the left of the board, and follows the hand a little
    const board2 = (width.now + 0.32) / 0.71, drift = calm ? 0 : 0.012 * Math.sin(clock * 0.33);
    wall.lamp.position.set((-0.56 + lean.x * 0.035 + drift) * board2, (0.05 + lean.y * 0.05) * board2, 0.40 * board2);
    wall.lamp.scale.setScalar(0.17 * board2);
    shared.uLamp.value.copy(wall.lamp.position);
    shared.uPool.value.set(view.x, view.y, board2, 1);
    shared.uHigh.value = view.high;
  };

  // ---- moving things
  const matrix = new THREE.Matrix4(), spin = new THREE.Matrix4(), bank = new THREE.Matrix4();
  const lies = Array.from({ length: 100 }, () => new THREE.Matrix4()), flat = new THREE.Matrix4().setPosition(0, 0, 0.0015);
  const [UP, slope, spot, lying] = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion()];
  /** How far the guests have gone */
  let absent = 1;
  const flying: { cell: number; order: number }[] = [];
  const step = (dt: number) => {
    const { tiles, n } = puzzle;
    width.now += (n - width.now) * (calm ? 1 : 1 - Math.exp(-dt * 4));
    wall.fence(width.now);
    const quick = 1 - Math.exp(-dt * 10.5), slow = 1 - Math.exp(-dt * 7);
    pieces.forEach((p, i) => {
      const held = i === hand.tile;
      const off = Math.hypot(p.to.x - p.x, p.to.y - p.y);
      if (calm && !held) Object.assign(p, p.to);
      else if (held) {
        p.x += (hand.x - p.x) * (calm ? 1 : 1 - Math.exp(-dt * 24));
        p.y += (hand.y - p.y) * (calm ? 1 : 1 - Math.exp(-dt * 24));
        p.z += (0.42 - p.z) * quick;
        p.sx -= p.sx * quick;
        p.sy -= p.sy * quick;
      } else if (clock >= p.to.at) {
        const spun = Math.abs(p.to.turn - p.turn);
        // It lifts to travel and to turn, and comes down where it belongs
        const lift = off > 0.04 ? Math.min(0.75, 0.16 + off * 0.45) : Math.min(0.3, spun * 0.4);
        p.x += (p.to.x - p.x) * slow;
        p.y += (p.to.y - p.y) * slow;
        p.turn += (p.to.turn - p.turn) * slow;
        p.z += (p.to.z + lift - p.z) * quick;
        const level = off > 0.5 ? 0 : 1;
        p.sx += (p.to.sx * level - p.sx) * quick;
        p.sy += (p.to.sy * level - p.sy) * quick;
        if (off < 0.002 && spun < 0.004) Object.assign(p, { x: p.to.x, y: p.to.y, turn: p.to.turn });
      }
      const picked = held || (cursor !== null && board[cursor]?.tile === i) ? (held || carrying ? 1.4 : 0.8) : 0;
      p.glow += (picked - p.glow) * (calm ? 1 : quick);
      // First its turn, then its slope
      slope.set(-p.sx, -p.sy, 1).normalize();
      lies[i].makeRotationFromQuaternion(lying.setFromUnitVectors(UP, slope)).multiply(matrix.makeRotationZ(p.turn));
      lies[i].setPosition(p.x + (slope.x * THICK) / 2, p.y + (slope.y * THICK) / 2, p.z + (slope.z * THICK) / 2);
      wall.tiles.setMatrixAt(i, lies[i]);
      wall.tile.setY(i, p.glow);
    });

    // Every tile shades the velvet, and those that are up shade the tiles below them
    let shades = 0;
    const shade = (on: THREE.Matrix4, x: number, y: number, turn: number, high: number, tile: number) => {
      if (shades >= SHADES) return;
      wall.shades.setMatrixAt(shades, on);
      wall.from.setXYZW(shades, x, y, turn, high);
      wall.on.setX(shades++, tile);
    };
    pieces.forEach((p) => shade(flat, p.x, p.y, p.turn, Math.max(0, p.z), 0));
    pieces.forEach((p, i) => {
      if (p.z < 0.03) return;
      pieces.forEach((q, j) => {
        if (i === j || q.z > p.z - 0.02 || Math.abs(p.x - q.x) > 1.6 + p.z || Math.abs(p.y - q.y) > 1.6 + p.z) return;
        matrix.makeTranslation(0, 0, THICK / 2 + 0.0015).premultiply(lies[j]);
        spot.set(p.x, p.y, p.z).applyMatrix4(spin.copy(matrix).invert());
        if (spot.z > -0.12) shade(matrix, spot.x, spot.y, p.turn - q.turn, Math.max(0.004, spot.z), 1);
      });
    });

    // Which seams are whole and at rest
    const home = pieces.map((p) => Math.abs(p.x - p.to.x) + Math.abs(p.y - p.to.y) < 0.03 && Math.abs(p.turn - p.to.turn) < 0.05 && p.z - p.to.z < 0.05);
    const owner = new Map<number, Moth>();
    let count = 0;
    flying.length = 0;
    joints.forEach(({ a, b, side }, i) => {
      const m = moths[i], [p, q] = [board[a], board[b]];
      const whole = !!p && !!q && home[p.tile] && home[q.tile] && hand.tile !== p.tile && hand.tile !== q.tile
        && fits(facing(tiles[p.tile], p.turn, side), facing(tiles[q.tile], q.turn, side + 2));
      const was = m.whole;
      m.whole = calm ? Number(whole) : whole ? Math.min(1, m.whole + dt * 2.2) : Math.max(0, m.whole - dt * 6);
      if (whole && was === 0) { m.stir = clock; if (!sweeping && !search) m.glow = 0.7; else if (!sweeping) m.glow = 0.25; }
      if (!whole) m.flight = null;
      m.glow *= calm ? 0 : Math.exp(-dt * 1.7);
      if (m.whole > 0 && p && q) {
        owner.set(p.tile * 4 + ((side - p.turn + 8) & 3), m);
        owner.set(q.tile * 4 + ((side + 2 - q.turn + 8) & 3), m);
      }
    });
    if (due && moths.every((m) => m.whole > 0.4)) celebrate();
    if (swarm && (clock > lifted + FLIGHT || clock > recalled + 1)) swarm = null;
    if (swarm) {
      swarm.step(Math.max(0, clock - lifted), dt);
      // They look where they fly, and turn to their seams as they come down
      swarm.flyers.forEach((f, i) => {
        const m = moths[i], laid = board[joints[i].a];
        const home = laid ? TURN * (1 - joints[i].side) + (facing(tiles[laid.tile], laid.turn, joints[i].side) < 0 ? Math.PI : 0) : m.head;
        const to = f.up > 0.22 && recalled === Infinity ? Math.atan2(f.vy, f.vx) - TURN : home;
        m.head = clock < lifted ? home : m.head + (near(to, m.head) - m.head) * (1 - Math.exp(-dt * (f.up > 0.22 ? 3.5 : 6)));
      });
    }
    if (sweeping) {
      const { x, y } = shared.uSweep.value;
      const reach = (n / 2) * (Math.abs(x) + Math.abs(y)) + 0.4;
      const t = (clock - sweeping.from) / sweeping.long;
      shared.uSweep.value.z = mix(-reach, reach, t);
      shared.uSweep.value.w = smooth(t * 8) * smooth((1 - t) * 8);
      shared.uCell.value = 0.6 + 0.05 * n;
      const list = good();
      let seen = 0;
      joints.forEach((_, i) => {
        const at = rest(i);
        const d = at.x * x + at.y * y - shared.uSweep.value.z;
        if (d < 0) seen++;
        if (d < 0 && d > -0.35 && list[i]) moths[i].glow = Math.max(moths[i].glow, 0.75);
      });
      sweeping.seen = seen;
      panel.tell(checking(seen, n));
      if (t >= 1) {
        shared.uSweep.value.w = 0;
        const whole = list.filter(Boolean).length;
        if (sweeping.tell) { say(verdict(whole, n)); panel.tell(wholeOf(whole, n)); }
        sweeping = null;
      }
    }

    // Every half goes with its tile, and the two halves of a whole moth go together
    const halves: { cell: number; order: number }[] = flying;
    tiles.forEach((tile, i) => tile.forEach((edge, side) => {
      const m = owner.get(i * 4 + side);
      if (edge) halves.push({ cell: i * 4 + side, order: pieces[i].z + (m?.flight ? 1 : 0) + (m && swarm ? swarm.flyers[moths.indexOf(m)].size : 0) });
    }));
    halves.sort((a, b) => a.order - b.order);
    for (const { cell } of halves) {
      const i = cell >> 2, side = cell & 3, p = pieces[i], edge = tiles[i][side];
      const m = owner.get(cell);
      const right = edge < 0;
      const alive = m ? smooth(m.whole) : 0;
      // The way out of the tile through this edge; a left half looks out along its moth's right
      const out = p.turn + TURN * (1 - side);
      const heading = right ? out + Math.PI : out;
      // The two halves of a whole moth must agree, so it is only a loose half that follows the slope of its tile
      let x = p.x + 0.5 * Math.cos(out), y = p.y + 0.5 * Math.sin(out), z = p.z + THICK;
      let raise = 0, blur = 0;
      if (!m) {
        const across2 = TURN * (1 - side);
        spin.makeRotationZ(heading - p.turn);
        spin.setPosition(0.5 * Math.cos(across2), 0.5 * Math.sin(across2), THICK / 2);
        spin.premultiply(lies[i]);
      } else {
        const since = clock - m.stir;
        // At rest the wings breathe. When it stirs they open, close and settle.
        const flutter = since >= 0 && since < 2.2 ? Math.sin(since * 11) ** 2 * Math.exp(-since * 1.5) * 1.1 : 0;
        raise = alive * (0.20 + (calm ? 0.05 * Math.sin(m.phase * 3) : 0.055 * Math.sin(clock * 0.9 + m.phase)) + flutter);
        let up = 0, head = heading;
        if (swarm) {
          const f = swarm.flyers[moths.indexOf(m)];
          const free = alive * (1 - smooth((clock - recalled) / 0.9));
          up = smooth(f.up * 3) * free;
          const large = 1 + (f.size - 1) * free;
          // Nearer to the eye, along the line on which it is seen
          spot.set(mix(x, f.x, free), mix(y, f.y, free), z).sub(camera.position).divideScalar(large).add(camera.position);
          ({ x, y, z } = spot);
          head = clock < lifted ? heading : heading + (near(m.head, heading) - heading) * free;
          blur = Math.max(0, large - 1.5) * 1.9;
        } else if (m.flight) {
          const t = (clock - m.flight.from) / m.flight.long;
          if (t > 0 && t < 1) {
            up = smooth(t / 0.3) * smooth((1 - t) / 0.3);
            const way = m.phase > 3.14 ? 1 : -1, w = m.phase + way * t * 2 * Math.PI, wide = 0.07 * n * up;
            x += wide * Math.cos(w) - 0.1 * x * up;
            y += wide * Math.sin(w) - (0.15 * y + 0.06 * n) * up;
            z += up * (0.14 * n + 0.05 * Math.sin(clock * 5 + m.phase));
            head += (near(w + (way > 0 ? 0 : Math.PI), heading) - heading) * smooth(up * 1.2);
          }
        }
        // Each beats in its own time, and glides now and then
        const effort = mix(0.22, 1, smooth(0.8 + 1.6 * Math.sin(clock * 0.8 + m.phase * 3)));
        raise = mix(raise, 0.30 + 0.72 * effort * Math.sin(clock * (13 + 0.9 * m.phase) + m.phase * 4), smooth(up * 3));
        spin.makeRotationZ(head).multiply(bank.makeRotationY(up * 0.32 * Math.sin(clock * 0.7 + m.phase * 2))).setPosition(x, y, z);
      }
      wall.moths[0].setMatrixAt(count, spin);
      wall.half.setXYZW(count, Math.abs(edge), right ? 1 : -1, raise, alive);
      wall.look.setXYZW(count, m?.glow ?? 0, blur, p.z + THICK, m ? Math.sin(m.phase * 7) : 0);
      count++;
    }

    // The guests, who leave when all the others come
    const away = !opened && clock < TIMES.wall + 1 || (swarm && clock < lifted + FLIGHT - 2.5) || (upright() && (search || (!opened && clock > TIMES.loose && clock < TIMES.solved))) ? 1 : 0;
    absent += (away - absent) * (calm || clock < 0.1 ? 1 : 1 - Math.exp(-dt * 1.4));
    const wide2 = (width.now + 0.32) / 0.71;
    GUESTS.forEach(([kind, gx, gy, gz, tone], k) => {
      if (upright() !== (k === GUESTS.length - 1) || absent > 0.98) return;
      const way = k % 2 ? 1 : -1, w = way * (calm ? 0 : clock * 0.55) + 2.2 * k + 0.7;
      const beat = calm ? 0.45 + 0.2 * Math.sin(5 * k) : 0.30 + 0.62 * Math.sin(clock * (14 + 1.3 * k) + k);
      const wander = upright() ? 0.012 : 0.045;
      const [cx, cy] = [Math.cos(w), Math.sin(w)];
      spin.makeRotationZ(Math.atan2(way * cx, -way * cy) - TURN).multiply(bank.makeRotationY(0.25 * Math.sin(k + 1)));
      spin.setPosition((gx - 0.6 * absent + wander * cx) * wide2, (gy + wander * cy) * wide2, gz * wide2);
      for (const side of [1, -1]) {
        wall.moths[0].setMatrixAt(count, spin);
        wall.half.setXYZW(count, kind, side, beat, 1);
        wall.look.setXYZW(count++, 0, 0, upright() ? THICK : 0, tone);
      }
    });
    wall.send(tiles.length, shades, count);
  };

  // ---- the opening
  let act2 = 0;
  const story = () => {
    if (act2 === 0) {
      // Two tiles of the finished wall, a little apart
      act2 = 1;
      const [a, b] = [3 * puzzle.n + 3, 3 * puzzle.n + 4];
      pieces.forEach((p, i) => { p.to.at = Infinity; if (board[a]!.tile !== i && board[b]!.tile !== i) return;
        const left = board[a]!.tile === i, at = place(left ? a : b);
        const laid = board[left ? a : b]!;
        Object.assign(p, { x: at.x + (left ? -1 : 1) * (upright() ? 0.14 : 0.32), y: at.y + (left ? -0.05 : 0.07), z: 0, turn: near(-laid.turn * TURN, 0) + (left ? 0.09 : -0.13) });
        p.to.turn = near(p.to.turn, p.turn);
        p.to.at = TIMES.join;
      });
    }
    if (act2 === 1 && clock > TIMES.wall) {
      act2 = 2;
      pieces.forEach((p) => {
        if (p.to.at !== Infinity) return;
        const far = Math.hypot(p.to.x, p.to.y), a = Math.atan2(p.to.y, p.to.x);
        Object.assign(p, { x: p.to.x + Math.cos(a) * 7, y: p.to.y + Math.sin(a) * 7, z: 1.5, turn: p.to.turn + (a > 0 ? 0.8 : -0.8) });
        p.to.at = clock + far * 0.11;
      });
    }
    if (act2 === 2 && clock > TIMES.sweep) { act2 = 3; sweep(3, false); }
    if (act2 === 3 && clock > TIMES.loose) {
      act2 = 4;
      panel.tell('');
      pieces.forEach((p) => {
        const a = Math.atan2(p.to.y, p.to.x);
        p.to = { x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, z: 0.4, turn: p.turn + 1.2, sx: 0, sy: 0, at: clock + 0.25 * Math.random() };
      });
      board = board.map(() => null);
    }
    if (act2 === 4 && clock > TIMES.loose + 0.75) { act2 = 5; lay(makePuzzle(FIRST.n, FIRST.seed), Array(FIRST.n ** 2).fill(null)); }
    if (act2 === 5 && clock > TIMES.search) {
      act2 = 6;
      const trial = new Search(puzzle);
      trial.run(1e6);
      begin(Math.log(trial.tries / 5 + 1) / (TIMES.solved - TIMES.search - 0.9));
    }
    if (act2 === 6 && search) panel.tell(looking(search.tries));
    if (clock > TIMES.over) { opened = true; act(); fresh(3); panel.show(); }
  };

  if (calm) {
    lay(makePuzzle(FIRST.n, FIRST.seed), []);
    board = [...puzzle.made];
    settle();
    width.now = puzzle.n;
    panel.show();
    panel.mark(puzzle.n);
    panel.tell(wholeOf(joints.length, puzzle.n));
    say(FINISHED);
  } else {
    lay(puzzle, board);
    width.now = puzzle.n;
  }

  stage.run((dt, time) => {
    clock = time;
    if (!opened) story();
    seek();
    step(dt);
    aim(dt);
    if (opened && !calm) {
      const quiet = clock - touched;
      if (!search && glory >= 0) {
        // The moths of a solved board stretch their wings now and then, and go for a turn
        const i = Math.floor(clock * 1.3) % moths.length;
        if (Math.sin(clock * 91.7) > 0.965) { const k = (i * 7) % moths.length, m = moths[k]; if (!swarm && !m.flight && clock - m.stir > 4) { m.stir = clock; if (i % 2) fly(k, 0.5, 6); } }
        if (quiet > PATIENCE && clock - glory > PATIENCE) { touched = clock; fresh(puzzle.n >= 6 ? 3 : puzzle.n === 3 ? 4 : 6); }
      } else if (!search && quiet > PATIENCE) { touched = clock; begin(0.75); }
      if (!search && quiet > QUIET && clock - spoken > REMARK) {
        spoken = clock;
        say(about < ABOUT.length ? ABOUT[about] : invite(touch));
        about = (about + 1) % (ABOUT.length + 1);
      }
    }
  });

  // ---- the hand
  const ray = new THREE.Raycaster();
  /** The place on the board or the velvet under a point of the screen */
  const under = (x: number, y: number, high = THICK) => {
    ray.setFromCamera(new THREE.Vector2((2 * x) / size.w - 1, 1 - (2 * y) / size.h), camera);
    const { origin, direction } = ray.ray;
    const t = (high - origin.z) / direction.z;
    return { x: origin.x + direction.x * t, y: origin.y + direction.y * t };
  };
  const after = () => {
    glory = -1;
    due = false;
    recall();
    settle();
    const whole = good().filter(Boolean).length;
    panel.tell(wholeOf(whole, puzzle.n));
    if (whole < joints.length) return;
    say(yours(puzzle.n));
    due = !calm;
  };
  const swap = (a: number, b: number) => { [board[a], board[b]] = [board[b], board[a]]; after(); };
  const spinTile = (cell: number) => {
    const laid = board[cell];
    if (!laid) return;
    board[cell] = { tile: laid.tile, turn: (laid.turn + 1) % 4 };
    const p = pieces[laid.tile];
    // Always clockwise, even when tapped again before it has come to rest
    p.to = { ...p.to, turn: p.to.turn - TURN, at: 0 };
    if (calm) p.turn = p.to.turn;
    after();
  };
  const box = () => container.getBoundingClientRect();
  const press = (e: PointerEvent) => { const b = box(); hand.down = { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const release = (e: PointerEvent) => {
    const { tile, from } = hand;
    hand.down = null;
    hand.tile = -1;
    if (tile < 0) return;
    const to = e.type === 'pointerup' ? cellAt(hand.x, hand.y) : -1;
    if (to >= 0 && to !== from) swap(from, to); else settle();
  };
  const keys = (e: KeyboardEvent) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.target !== container) return;
    e.preventDefault();
    e.stopPropagation();
    if (!opened) return;
    act();
    if (search) { halt(); return; }
    if (cursor === null) { cursor = 0; return; }
    if (e.key === ' ') carrying = !carrying; else spinTile(cursor);
  };
  const leave = () => { cursor = null; carrying = false; };
  container.addEventListener('pointerdown', press);
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);
  container.addEventListener('keydown', keys);
  container.addEventListener('blur', leave);

  return {
    drag(dx, dy, at) {
      if (!opened) return;
      act();
      if (!at) {
        // An arrow key: on to the next tile, taking along the one that is held
        if (search) return;
        const { n } = puzzle, was = cursor ?? 0;
        const [column, row] = [(was % n) - Math.sign(dx), Math.floor(was / n) - Math.sign(dy)];
        if (cursor !== null && (column < 0 || row < 0 || column >= n || row >= n)) return;
        cursor = cursor === null ? 0 : row * n + column;
        if (carrying) swap(was, cursor);
        return;
      }
      if (hand.tile < 0 && hand.down) {
        const from = under(hand.down.x, hand.down.y);
        const cell = search ? -1 : cellAt(from.x, from.y);
        hand.down = null;
        cursor = null;
        if (cell >= 0 && board[cell]) { hand.tile = board[cell]!.tile; hand.from = cell; }
      }
      if (hand.tile >= 0) Object.assign(hand, under(at.x, at.y, 0.45));
      else {
        lean.toX = Math.max(-1, Math.min(1, lean.toX + (3 * dx) / size.w));
        lean.toY = Math.max(-1, Math.min(1, lean.toY - (3 * dy) / size.h));
      }
    },
    tap(x, y) {
      if (!opened) return;
      act();
      cursor = null;
      const at = under(x, y);
      // A moth in the air is nearer than the board
      let best = -1, close = 0.3;
      const list = good();
      const done = list.every(Boolean);
      joints.forEach((_, i) => {
        if (moths[i].whole < 0.5) return;
        const spot = rest(i);
        const d = Math.hypot(spot.x - at.x, spot.y - at.y) * (done ? 0.6 : 1.55);
        if (d < close) { close = d; best = i; }
      });
      if (best >= 0) {
        const { a, side } = joints[best], laid = board[a]!;
        const { name, about: line } = MOTHS[Math.abs(facing(puzzle.tiles[laid.tile], laid.turn, side)) - 1];
        say(`${name}. ${line}`);
        moths[best].stir = clock;
        if (!calm) fly(best, 0.4, 4.5);
        return;
      }
      if (search) { halt(); return; }
      const cell = cellAt(at.x, at.y);
      if (cell >= 0) { spinTile(cell); if (!solved()) say(invite(touch)); }
    },
    hover(at) {
      if (!at) return;
      lean.toX = (2 * at.x) / size.w - 1;
      lean.toY = 1 - (2 * at.y) / size.h;
    },
    dispose() {
      container.removeEventListener('pointerdown', press);
      container.removeEventListener('pointerup', release);
      container.removeEventListener('pointercancel', release);
      container.removeEventListener('keydown', keys);
      container.removeEventListener('blur', leave);
      panel.dispose();
      wall.dispose();
      stage.dispose();
    },
  };
}
