/**
 * A coarse-grained elastic model of closed DNA: each circle is a ring of
 * beads joined by stiff springs, with
 *
 *   - bending energy  (A/ℓ) Σ (1 − tᵢ₋₁·tᵢ), the discrete ∫ A κ²/2 ds;
 *   - twist energy    (C/2)(2π)²(ΔLk − Wr)²/L for a covalently closed circle,
 *     since the excess twist is ΔTw = ΔLk − Wr (Lk = Tw + Wr) and an
 *     isotropic rod spreads its twist evenly;
 *   - excluded volume: beads closer than the effective diameter d repel, so
 *     the double helix can never pass through itself.
 *
 * The shape relaxes by FIRE (Bitzek et al. 2006), damped dynamics that slide
 * downhill in energy. Twist enters the forces through Fuller's formula for
 * how writhe changes under a small deformation,
 *   δWr = (1/2π) ∮ (t × δt) · t′ ds,
 * so writhe can only change continuously, unless the enzymes below cut it.
 */

import { writhe } from './ribbon';

export interface RodParams {
  /** Bending stiffness A. */
  bend: number;
  /** Twist stiffness C (DNA: C/A ≈ 1.5). */
  twist: number;
  /** Bond stiffness. */
  stretch: number;
  /** Effective diameter for excluded volume. */
  diameter: number;
  /** Excluded-volume stiffness. */
  repulsion: number;
}

export const DNA_PARAMS: RodParams = {
  bend: 4,
  twist: 6, // C/A = 1.5, as for DNA
  stretch: 40,
  diameter: 2.5,
  repulsion: 12,
};

interface RodLoop {
  start: number;
  count: number;
  /** Excess linking number ΔLk; null for a nicked circle (no twist constraint). */
  dLk: number | null;
}

export interface Rod {
  pos: Float64Array;
  vel: Float64Array;
  force: Float64Array;
  loops: RodLoop[];
  /** Bond rest length. */
  bond: number;
  /** Writhe of each loop, refreshed during relaxation. */
  wr: number[];
  // FIRE state
  dt: number;
  alpha: number;
  calm: number;
  /** Optional extra force on each bead (e.g. drifting unlinked circles apart). */
  extra?: (rod: Rod, force: Float64Array) => void;
  /** Segment pairs (global segment indices "u,v", u < v) whose repulsion is switched off. */
  ignore?: Set<string>;
  steps: number;
}

const FIRE = { dtMax: 0.12, dtStart: 0.04, nMin: 5, fInc: 1.1, fDec: 0.5, alphaStart: 0.1, fAlpha: 0.99 };

export function createRod(loops: { points: number[][]; dLk: number | null }[], bond = 1): Rod {
  const total = loops.reduce((s, l) => s + l.points.length, 0);
  const pos = new Float64Array(total * 3);
  const out: RodLoop[] = [];
  let k = 0;
  for (const l of loops) {
    out.push({ start: k, count: l.points.length, dLk: l.dLk });
    for (const p of l.points) pos.set(p, 3 * k++);
  }
  const rod: Rod = {
    pos,
    vel: new Float64Array(total * 3),
    force: new Float64Array(total * 3),
    loops: out,
    bond,
    wr: out.map(() => 0),
    dt: FIRE.dtStart,
    alpha: FIRE.alphaStart,
    calm: 0,
    steps: 0,
  };
  refreshWrithe(rod);
  return rod;
}

/** Positions of one loop as a flat array. */
export function loopPoints(rod: Rod, loop: number): Float64Array {
  const l = rod.loops[loop];
  return rod.pos.slice(3 * l.start, 3 * (l.start + l.count));
}

export function refreshWrithe(rod: Rod) {
  rod.wr = rod.loops.map((_, i) => writhe(loopPoints(rod, i)));
}

/** Total energy and its parts, for display. */
export function rodEnergy(rod: Rod, p: RodParams): { bend: number; twist: number } {
  let bend = 0;
  let tw = 0;
  rod.loops.forEach((l, li) => {
    const t = segmentTangents(rod, l);
    for (let i = 0; i < l.count; i++) {
      const a = (i - 1 + l.count) % l.count;
      bend += (p.bend / rod.bond) * (1 - (t[3 * a] * t[3 * i] + t[3 * a + 1] * t[3 * i + 1] + t[3 * a + 2] * t[3 * i + 2]));
    }
    if (l.dLk !== null) {
      const L = l.count * rod.bond;
      const ex = l.dLk - rod.wr[li];
      tw += ((p.twist / 2) * (2 * Math.PI) ** 2 * ex * ex) / L;
    }
  });
  return { bend, twist: tw };
}

function segmentTangents(rod: Rod, l: RodLoop): Float64Array {
  const t = new Float64Array(l.count * 3);
  const P = rod.pos;
  for (let i = 0; i < l.count; i++) {
    const a = 3 * (l.start + i);
    const b = 3 * (l.start + ((i + 1) % l.count));
    const x = P[b] - P[a];
    const y = P[b + 1] - P[a + 1];
    const z = P[b + 2] - P[a + 2];
    const len = Math.hypot(x, y, z) || 1;
    t[3 * i] = x / len;
    t[3 * i + 1] = y / len;
    t[3 * i + 2] = z / len;
  }
  return t;
}

/** Fills rod.force with −∇E. */
export function computeForces(rod: Rod, p: RodParams) {
  const F = rod.force;
  F.fill(0);
  const P = rod.pos;

  rod.loops.forEach((l, li) => {
    const n = l.count;
    const len = new Float64Array(n);
    const t = new Float64Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = 3 * (l.start + i);
      const b = 3 * (l.start + ((i + 1) % n));
      const x = P[b] - P[a];
      const y = P[b + 1] - P[a + 1];
      const z = P[b + 2] - P[a + 2];
      const d = Math.hypot(x, y, z) || 1e-9;
      len[i] = d;
      t[3 * i] = x / d;
      t[3 * i + 1] = y / d;
      t[3 * i + 2] = z / d;
    }
    // dE/de_i accumulated per segment, then distributed to its two beads.
    const g = new Float64Array(n * 3);
    const kb = p.bend / rod.bond;
    for (let i = 0; i < n; i++) {
      const a = (i - 1 + n) % n; // segment before vertex i is a, after is i
      const dot = t[3 * a] * t[3 * i] + t[3 * a + 1] * t[3 * i + 1] + t[3 * a + 2] * t[3 * i + 2];
      for (let c = 0; c < 3; c++) {
        // E_i = kb (1 − t_a·t_i); ∂/∂e_a = −kb (t_i − (t_a·t_i) t_a)/|e_a|
        g[3 * a + c] -= (kb * (t[3 * i + c] - dot * t[3 * a + c])) / len[a];
        g[3 * i + c] -= (kb * (t[3 * a + c] - dot * t[3 * i + c])) / len[i];
      }
    }
    for (let i = 0; i < n; i++) {
      const s = p.stretch * (len[i] - rod.bond);
      for (let c = 0; c < 3; c++) g[3 * i + c] += s * t[3 * i + c];
    }
    if (l.dLk !== null && p.twist > 0) {
      // E_t = (C/2)(2π)²(ΔLk − Wr)²/L, so ∂E/∂e = −(C(2π)²/L)(ΔLk − Wr) ∂Wr/∂e,
      // with ∂Wr/∂e_i = ((t_{i+1} − t_{i−1})/2 × t_i) / (2π|e_i|) from Fuller's formula.
      const L = n * rod.bond;
      const k = ((p.twist * (2 * Math.PI) ** 2) / L) * (l.dLk - rod.wr[li]);
      for (let i = 0; i < n; i++) {
        const a = 3 * ((i - 1 + n) % n);
        const b = 3 * ((i + 1) % n);
        const dx = (t[b] - t[a]) / 2;
        const dy = (t[b + 1] - t[a + 1]) / 2;
        const dz = (t[b + 2] - t[a + 2]) / 2;
        const tx = t[3 * i], ty = t[3 * i + 1], tz = t[3 * i + 2];
        const f = k / (2 * Math.PI * len[i]);
        g[3 * i] -= f * (dy * tz - dz * ty);
        g[3 * i + 1] -= f * (dz * tx - dx * tz);
        g[3 * i + 2] -= f * (dx * ty - dy * tx);
      }
    }
    // e_i = x_{i+1} − x_i
    for (let i = 0; i < n; i++) {
      const a = 3 * (l.start + i);
      const b = 3 * (l.start + ((i + 1) % n));
      for (let c = 0; c < 3; c++) {
        F[a + c] += g[3 * i + c];
        F[b + c] -= g[3 * i + c];
      }
    }
  });

  // Excluded volume between segments that are not near neighbours along a
  // loop: segments closer than the diameter push apart along the line
  // joining their closest points.
  const d0 = p.diameter;
  const skip = Math.ceil((1.6 * d0) / rod.bond);
  const segs: [number, number, number, number][] = []; // [loop, index, a, b]
  rod.loops.forEach((l, li) => {
    for (let i = 0; i < l.count; i++) segs.push([li, i, l.start + i, l.start + ((i + 1) % l.count)]);
  });
  for (let u = 0; u < segs.length; u++) {
    const [lu, iu, a0, a1] = segs[u];
    const ax = P[3 * a0], ay = P[3 * a0 + 1], az = P[3 * a0 + 2];
    const ux = P[3 * a1] - ax, uy = P[3 * a1 + 1] - ay, uz = P[3 * a1 + 2] - az;
    for (let v = u + 1; v < segs.length; v++) {
      const [lv, iv, b0, b1] = segs[v];
      if (lu === lv) {
        const cnt = rod.loops[lu].count;
        const sep = Math.abs(iu - iv);
        if (Math.min(sep, cnt - sep) <= skip) continue;
      }
      const bx = P[3 * b0], by = P[3 * b0 + 1], bz = P[3 * b0 + 2];
      // Quick reject on endpoint distance.
      const qx = bx - ax, qy = by - ay, qz = bz - az;
      if (qx * qx + qy * qy + qz * qz > (d0 + 2.2 * rod.bond) ** 2) continue;
      const vx = P[3 * b1] - bx, vy = P[3 * b1 + 1] - by, vz = P[3 * b1 + 2] - bz;
      // Closest points a0 + s·u and b0 + t·v.
      const uu = ux * ux + uy * uy + uz * uz;
      const vv = vx * vx + vy * vy + vz * vz;
      const uv = ux * vx + uy * vy + uz * vz;
      const uq = ux * qx + uy * qy + uz * qz;
      const vq = vx * qx + vy * qy + vz * qz;
      const den = uu * vv - uv * uv;
      let sPar = den > 1e-12 ? (uq * vv - vq * uv) / den : 0;
      sPar = Math.max(0, Math.min(1, sPar));
      let tPar = (uv * sPar - vq) / vv;
      if (tPar < 0) {
        tPar = 0;
        sPar = Math.max(0, Math.min(1, uq / uu));
      } else if (tPar > 1) {
        tPar = 1;
        sPar = Math.max(0, Math.min(1, (uq + uv) / uu));
      }
      const dx = ax + sPar * ux - (bx + tPar * vx);
      const dy = ay + sPar * uy - (by + tPar * vy);
      const dz = az + sPar * uz - (bz + tPar * vz);
      const r2 = dx * dx + dy * dy + dz * dz;
      if (r2 >= d0 * d0) continue;
      if (rod.ignore?.has(`${u},${v}`)) continue;
      const r = Math.sqrt(r2) || 1e-9;
      const f = (p.repulsion * (d0 - r)) / r;
      const fx = f * dx, fy = f * dy, fz = f * dz;
      F[3 * a0] += (1 - sPar) * fx;
      F[3 * a0 + 1] += (1 - sPar) * fy;
      F[3 * a0 + 2] += (1 - sPar) * fz;
      F[3 * a1] += sPar * fx;
      F[3 * a1 + 1] += sPar * fy;
      F[3 * a1 + 2] += sPar * fz;
      F[3 * b0] -= (1 - tPar) * fx;
      F[3 * b0 + 1] -= (1 - tPar) * fy;
      F[3 * b0 + 2] -= (1 - tPar) * fz;
      F[3 * b1] -= tPar * fx;
      F[3 * b1 + 1] -= tPar * fy;
      F[3 * b1 + 2] -= tPar * fz;
    }
  }
  rod.extra?.(rod, F);
}

/**
 * Advances the relaxation by `steps` FIRE steps. Writhe is recomputed
 * exactly every few steps. Returns the largest force, a measure of how far
 * from equilibrium the shape still is.
 */
export function relax(rod: Rod, p: RodParams, steps: number, writheEvery = 6): number {
  const { pos, vel, force } = rod;
  let fmax = 0;
  for (let s = 0; s < steps; s++) {
    if (rod.steps % writheEvery === 0) refreshWrithe(rod);
    rod.steps++;
    computeForces(rod, p);
    // FIRE: mix velocity toward the force direction while going downhill.
    let power = 0;
    let vv = 0;
    let ff = 0;
    for (let i = 0; i < pos.length; i++) {
      power += force[i] * vel[i];
      vv += vel[i] * vel[i];
      ff += force[i] * force[i];
    }
    fmax = Math.sqrt(ff / (pos.length / 3));
    if (power > 0) {
      const scale = rod.alpha * Math.sqrt(vv / (ff || 1));
      for (let i = 0; i < pos.length; i++) vel[i] = (1 - rod.alpha) * vel[i] + scale * force[i];
      if (++rod.calm > FIRE.nMin) {
        rod.dt = Math.min(rod.dt * FIRE.fInc, FIRE.dtMax);
        rod.alpha *= FIRE.fAlpha;
      }
    } else {
      vel.fill(0);
      rod.calm = 0;
      rod.dt *= FIRE.fDec;
      rod.alpha = FIRE.alphaStart;
    }
    // Semi-implicit Euler with unit mass.
    const dt = rod.dt;
    for (let i = 0; i < pos.length; i++) {
      vel[i] += dt * force[i];
      // Cap the step so nothing can tunnel through the excluded volume.
      const step = Math.max(-0.2, Math.min(0.2, dt * vel[i]));
      pos[i] += step;
    }
  }
  refreshWrithe(rod);
  return fmax;
}
