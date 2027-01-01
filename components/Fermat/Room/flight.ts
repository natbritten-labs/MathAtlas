import * as THREE from 'three';
import { smooth } from '@/components/shared/room/stage';

/** A box of blocks somewhere in the room */
export interface Stack {
  /** Middle of the underside */
  pos: THREE.Vector3;
  /** Width of one block */
  block: number;
  /** How many blocks each way are on show, and where they start in the list */
  size: THREE.Vector3;
  from: THREE.Vector3;
  fade: number;
  solid: 0 | 1 | 2;
}

/** One end of a flight: a place in a stack, or a place in the room */
export type End = { slot: number; cells: number[] } | { at: THREE.Vector3; turn: number; size: number };
export interface Trip { kind: 1 | 2; from: End; to: End; leave: number; land: number }

/** The most blocks in the air at once */
export const CAP = 4200;

/** Blocks on their way from one place to another, and the few that stay on the floor */
export function createFlight(small: boolean) {
  const pos = new THREE.InstancedBufferAttribute(new Float32Array(3 * CAP), 3);
  const spin = new THREE.InstancedBufferAttribute(new Float32Array(4 * CAP), 4);
  const look = new THREE.InstancedBufferAttribute(new Float32Array(3 * CAP), 3);
  const leftAt = new THREE.InstancedBufferAttribute(new Float32Array(3 * CAP), 3);
  const goesTo = new THREE.InstancedBufferAttribute(new Float32Array(4 * CAP), 4);
  const attributes = { aPos: pos, aSpin: spin, aLook: look, aFrom: leftAt, aTo: goesTo };
  for (const a of Object.values(attributes)) a.setUsage(THREE.DynamicDrawUsage);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = box.index;
  geometry.setAttribute('position', box.getAttribute('position'));
  geometry.setAttribute('normal', box.getAttribute('normal'));
  for (const [name, a] of Object.entries(attributes)) geometry.setAttribute(name, a);
  geometry.instanceCount = 0;

  /** How far out the ribbons swing */
  const broad = small ? 0.95 : 1.3;
  let trips: Trip[] = [];
  /** 0 waiting, 1 in the air, 2 there */
  let state = new Uint8Array(0);
  let clock = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3(), p = new THREE.Vector3();
  const toneA = new THREE.Vector3(), toneB = new THREE.Vector3();
  const q = new THREE.Quaternion(), yaw = new THREE.Quaternion(), axis = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  /** Where an end is, how wide a block is there, and in `tone` the place that gives the block its tone */
  const place = (end: End, stacks: Stack[], depth: (slot: number) => number, turn: number, out: THREE.Vector3, tone: THREE.Vector3): number => {
    if (!('slot' in end)) { out.copy(end.at); tone.set(-1, 0, 0); return end.size; }
    const s = stacks[end.slot], i = end.cells[0], n = Math.round(s.size.x), d = depth(end.slot);
    const [x, z, y] = [i % n, Math.floor(i / n) % d, Math.floor(i / (n * d))];
    tone.set(n - 1 - x, n - 1 - y, d - 1 - z);
    out.set((x + 0.5 - s.size.x / 2) * s.block, (y + 0.5) * s.block, (z + 0.5 - d / 2) * s.block).applyAxisAngle(UP, turn).add(s.pos);
    return s.block;
  };

  return {
    geometry,
    get busy() { return state.some((s, i) => s < 2 && trips[i].land < 1e8); },
    /** Blocks that lie on the floor, for the visitor's finger */
    resting: () => trips.filter((t, i) => state[i] === 2 && !('slot' in t.to) && t.to.at.y < 1).map((t) => t.to as { at: THREE.Vector3; size: number }),
    start(next: Trip[]) { trips = next; state = new Uint8Array(next.length); clock = 0; },
    /** Move everything on. `left` and `came` change the lists as blocks leave and land. */
    step(dt: number, stacks: Stack[], depth: (slot: number) => number, turn: number, hidden: (p: THREE.Vector3) => boolean,
      left: (slot: number, cells: number[]) => void, came: (slot: number, cells: number[], kind: 1 | 2) => void) {
      clock += dt;
      let n = 0;
      yaw.setFromAxisAngle(UP, turn);
      for (let i = 0; i < trips.length; i++) {
        const t = trips[i];
        if (state[i] === 0 && clock >= t.leave) { state[i] = 1; if ('slot' in t.from) left(t.from.slot, t.from.cells); }
        if (state[i] === 1 && clock >= t.land) { state[i] = 2; if ('slot' in t.to) came(t.to.slot, t.to.cells, t.kind); }
        if (state[i] === 0 || (state[i] === 2 && 'slot' in t.to)) continue;
        const u = state[i] === 2 ? 1 : (clock - t.leave) / (t.land - t.leave);
        const s0 = place(t.from, stacks, depth, turn, a, toneA), s1 = place(t.to, stacks, depth, turn, b, toneB);
        // A block without a place keeps the tone it has at the other end
        if (toneA.x < 0) toneA.copy(toneB);
        if (toneB.x < 0) toneB.copy(toneA);
        const r1 = ((i * 0.618034) % 1), r2 = ((i * 0.754878) % 1), r3 = ((i * 0.569840) % 1);
        // Each colour flows as one ribbon. The two wind round each other above the frame, and run backwards when the cube comes apart.
        const back = 'slot' in t.to && t.to.slot > 0, base = back ? b : a, s = back ? 1 - u : u;
        const r0 = Math.min(Math.max(Math.hypot(base.x, base.z), 0.4), broad);
        const round = (t.kind === 1 ? Math.PI : 0) - 6.283 * 1.15 * s, wide = r0 + (0.30 - r0) * smooth(s) + (broad - r0) * 0.9 * Math.sin(Math.PI * s) + (r1 - 0.5) * 0.24;
        m.set(wide * Math.cos(round), Math.max(base.y + 0.25, 0.85) * (1 - smooth(s / 0.7)) + 1.40 * smooth(s / 0.7) + (r2 - 0.5) * 0.22, wide * 0.8 * Math.sin(round));
        const up = smooth(u / 0.22), down = smooth((u - 0.70) / 0.22), drop = smooth((u - 0.86) / 0.14);
        p.copy(a).lerp(m, up);
        b.y += 0.28 * (1 - drop);
        p.lerp(b, down);
        const tumble = Math.sin(Math.PI * smooth(u)) * (0.7 + 0.9 * r1);
        axis.set(r1 - 0.5, r2 - 0.5, r3 - 0.5).normalize();
        q.setFromAxisAngle(axis, tumble).multiply(yaw);
        if (!('slot' in t.to)) q.setFromAxisAngle(UP, t.to.turn * smooth(u)).multiply(new THREE.Quaternion().setFromAxisAngle(axis, tumble)).multiply(yaw);
        pos.setXYZ(n, p.x, p.y, p.z);
        spin.setXYZW(n, q.x, q.y, q.z, q.w);
        look.setXYZ(n, (s0 + (s1 - s0) * smooth(u)) * (0.985 - 0.20 * Math.sin(Math.PI * smooth(u))), t.kind, hidden(p) ? 0 : 1);
        leftAt.setXYZ(n, toneA.x, toneA.y, toneA.z);
        goesTo.setXYZW(n, toneB.x, toneB.y, toneB.z, smooth(u));
        if (++n === CAP) break;
      }
      geometry.instanceCount = n;
      if (n) for (const attribute of Object.values(attributes)) attribute.needsUpdate = true;
    },
    dispose() { geometry.dispose(); box.dispose(); },
  };
}
