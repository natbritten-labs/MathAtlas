import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { makeGaugeLattice, su2Cold, su2Hot, su2RandomGaugeTransform } from '@/lib/qft/lattice-gauge';
import { makeRng } from '@/lib/qft/numerics';
import { SU2_4D } from '@/lib/yang-mills/data';
import { bpst, densities as smoothDensities, type Vec4 } from '@/lib/yang-mills/instanton';
import { instantonUnits, su2StrongPlaquette, su2WeakPlaquette, topologicalCharge } from '@/lib/yang-mills/lattice';
import {
  between, densities, FLOW_TIMES, flowStep, lumpAt, makeMoment, packField, scrambleFrames, SHIPPED, unpackField, usual, workLamp, type LampSpec, type LampStage, type PackedStage,
} from '@/lib/yang-mills/lamp';
import { LAMP_SAMPLE } from '@/lib/yang-mills/lamp-sample';

const run = (spec: LampSpec) => {
  const stages: LampStage[] = [];
  let links = new Float64Array(0);
  for (const { reached } of workLamp(spec)) if (reached) { stages.push(reached.stage); links = reached.links as Float64Array<ArrayBuffer>; }
  return { stages, links, lat: makeGaugeLattice(spec.dims) };
};
const volume = (dims: readonly number[]) => dims.reduce((a, b) => a * b, 1);
/** The average plaquette, from the action in instanton units */
const plaquette = (action: number, dims: readonly number[]) => 1 - (action * 2 * Math.PI ** 2) / (6 * volume(dims));
const small: LampSpec['dims'] = [6, 6, 8, 8];

/** How many steps the usual strength is cut into, at each stage */
const TWIST_STEPS = [6, 9, 15, 20, 24, 24];
const ENERGY_STEPS = [5, 7, 10, 12, 14, 14];

describe('the shipped lamp', () => {
  // WRITE_LAMP=1 npx vitest run __tests__/yang-mills/lamp.test.ts writes lib/yang-mills/lamp-sample.ts afresh
  it.runIf(process.env.WRITE_LAMP)('is written from its seed', () => {
    const stages: PackedStage[] = [];
    const spec = { ...SHIPPED, seed: +(process.env.SEED ?? SHIPPED.seed) };
    for (const { reached } of workLamp(spec)) {
      if (!reached) continue;
      const { stage, index } = reached;
      stages.push({
        charge: +stage.charge.toFixed(3), action: +stage.action.toFixed(2),
        twist: packField(SHIPPED.dims, stage.twist, +(usual(stage.twist) / TWIST_STEPS[index]).toPrecision(5)),
        energy: packField(SHIPPED.dims, stage.energy, +(usual(stage.energy) / ENERGY_STEPS[index]).toPrecision(5)),
      });
    }
    const text = `import type { PackedStage } from './lamp';\n\n/** The densities of the field SHIPPED in lamp.ts, packed by packField. __tests__/yang-mills/lamp.test.ts writes this file and checks it. */\nexport const LAMP_SAMPLE: PackedStage[] = [\n${stages.map((s) => `  ${JSON.stringify(s)},`).join('\n')}\n];\n`;
    writeFileSync(process.env.LAMP_OUT ?? 'lib/yang-mills/lamp-sample.ts', text);
    expect(stages).toHaveLength(6);
  }, 120000);
});

describe('the field is drawn with the right weight', () => {
  it('matches the strong and weak coupling formulas', () => {
    for (const [beta, exact, tolerance] of [[1, su2StrongPlaquette(1, 4), 0.008], [8, su2WeakPlaquette(8, 4), 0.006]] as const) {
      const first = workLamp({ dims: small, beta, seed: 3, updates: 30 });
      let step = first.next();
      while (!step.value?.reached) step = first.next();
      expect(Math.abs(plaquette(step.value.reached.stage.action, small) - exact)).toBeLessThan(tolerance);
    }
  });
  it('lies between the published plaquettes on either side of β = 2.4', () => {
    const p = plaquette(LAMP_SAMPLE[0].action, SHIPPED.dims);
    const [low, high] = [SU2_4D.find((r) => r.beta === 2.3714)!, SU2_4D.find((r) => r.beta === 2.427)!];
    const along = (2.4 - low.beta) / (high.beta - low.beta);
    expect(Math.abs(p - (low.plaquette + along * (high.plaquette - low.plaquette)))).toBeLessThan(0.002);
  });
});

describe('the flow', () => {
  it('lowers the action at every step', () => {
    const lat = makeGaugeLattice([6, 6, 6, 6]);
    const links = su2Hot(lat, makeRng(4));
    const z = new Float64Array(3 * 4 * lat.volume);
    let last = instantonUnits(lat, links);
    for (let i = 0; i < 24; i++) {
      flowStep(lat, links, 0.125, z);
      const next = instantonUnits(lat, links);
      expect(next).toBeLessThan(last);
      last = next;
    }
    for (let l = 0; l < links.length; l += 4) expect(Math.hypot(links[l], links[l + 1], links[l + 2], links[l + 3])).toBeCloseTo(1, 10);
  });
  it('fades a gentle wave at the rate of the lattice’s own diffusion', () => {
    // A weak field along σ₃ that points across its own direction of travel obeys dA/dt = −(2 − 2 cos k)A
    const n = 8, k = (2 * Math.PI) / n, size = 1e-4, time = 2;
    const lat = makeGaugeLattice([n, 4, 4, 4]);
    const links = su2Cold(lat);
    for (let x = 0; x < lat.volume; x++) {
      const a = size * Math.cos(k * (x % n));
      links[4 * (4 * x + 1)] = Math.cos(a);
      links[4 * (4 * x + 1) + 3] = Math.sin(a);
    }
    const z = new Float64Array(3 * 4 * lat.volume);
    for (let i = 0; i < 16; i++) flowStep(lat, links, time / 16, z);
    expect(links[4 * 1 + 3] / size).toBeCloseTo(Math.exp(-(2 - 2 * Math.cos(k)) * time), 4);
  });
  it('brings the whole twist near a whole number', () => {
    // A weaker coupling than the lamp's, where lumps are wide compared with the grid, and a longer flow
    let whole = 0;
    for (const seed of [1, 2, 3, 4]) {
      const { links, lat } = run({ dims: [8, 8, 8, 8], beta: 2.5, seed, updates: 40 });
      const z = new Float64Array(3 * 4 * lat.volume);
      for (let i = 0; i < 48; i++) flowStep(lat, links, 0.125, z);
      const q = topologicalCharge(lat, links);
      expect(instantonUnits(lat, links)).toBeGreaterThan(0.85 * Math.abs(q) - 0.1);
      if (Math.abs(q - Math.round(q)) < 0.15) whole++;
    }
    expect(whole).toBeGreaterThanOrEqual(3);
  }, 60000);
});

describe('energy and twist', () => {
  const { stages, links, lat } = run({ dims: small, beta: 2.4, seed: 5, updates: 20 });
  it('agrees with the density of the cooling lesson, and energy is never below twist', () => {
    const known = new Float64Array(lat.volume);
    topologicalCharge(lat, links, known);
    const { twist, energy } = densities(lat, links);
    for (let x = 0; x < lat.volume; x++) {
      expect(twist[x]).toBeCloseTo(known[x], 12);
      expect(energy[x]).toBeGreaterThanOrEqual(Math.abs(twist[x]) - 1e-12);
    }
    expect(stages.map((s) => s.action)).toEqual([...stages.map((s) => s.action)].sort((a, b) => b - a));
  });
  it('tends to the action when the field is smooth', () => {
    const { energy } = densities(lat, links);
    const whole = energy.reduce((a, b) => a + b, 0);
    expect(whole / instantonUnits(lat, links)).toBeGreaterThan(0.85);
    expect(whole / instantonUnits(lat, links)).toBeLessThan(1.02);
  });
  it('does not change when every frame is turned at random, at any stage', () => {
    const before = links.slice();
    expect(scrambleFrames(lat, links, 9)).toBeLessThan(1e-13);
    let moved = 0;
    for (let i = 0; i < links.length; i += 4) if (Math.abs(links[i] - before[i]) + Math.abs(links[i + 1] - before[i + 1]) > 1e-3) moved++;
    expect(moved / (links.length / 4)).toBeGreaterThan(0.99);
  });
  it('flows to the same densities whichever frames it starts from', () => {
    const a = su2Hot(lat, makeRng(6));
    const b = a.slice();
    su2RandomGaugeTransform(lat, b, makeRng(7));
    const z = new Float64Array(3 * 4 * lat.volume);
    for (let i = 0; i < 6; i++) { flowStep(lat, a, 0.125, z); flowStep(lat, b, 0.125, z); }
    const [p, q] = [densities(lat, a), densities(lat, b)];
    expect(Math.max(...p.twist.map((v, i) => Math.abs(v - q.twist[i])))).toBeLessThan(1e-12);
  });
});

describe('one lump', () => {
  it('finds the charge and the size of an instanton', () => {
    const lat = makeGaugeLattice([12, 12, 12, 12]);
    const field = bpst(3);
    const twist = Float32Array.from({ length: lat.volume }, (_, x) => {
      const at = [x % 12, Math.floor(x / 12) % 12, Math.floor(x / 144) % 12, Math.floor(x / 1728)].map((c) => c - 6) as Vec4;
      return smoothDensities(field, at).charge;
    });
    const centre = 6 * (1 + 12 + 144 + 1728);
    const lump = lumpAt(lat, twist, centre + 2);
    expect(lump.peak).toBe(centre);
    // Its density (r² + ρ²)⁻⁴ falls to a quarter at r = ρ√(√2 − 1)
    expect(lump.radius / (3 * Math.sqrt(Math.SQRT2 - 1))).toBeGreaterThan(0.95);
    expect(lump.radius / (3 * Math.sqrt(Math.SQRT2 - 1))).toBeLessThan(1.05);
    // The part of an instanton within the box
    expect(Math.abs(lump.charge)).toBeGreaterThan(0.85);
    expect(Math.abs(lump.charge)).toBeLessThan(1.001);
  });
});

describe('between the points', () => {
  const dims: LampSpec['dims'] = [4, 4, 6, 5];
  const rng = makeRng(8);
  const field = Float32Array.from({ length: volume(dims) }, () => rng.gaussian());
  const fine = 3;
  const moment = makeMoment(dims, fine);
  const size = dims[0] * dims[1] * dims[2] * fine ** 3;
  const at = (time: number) => { const out = new Float32Array(size); moment(field, time, out); return out; };
  it('gives back the computed values at the lattice points', () => {
    for (const t of [0, 3]) {
      const out = at(t);
      for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        expect(out[fine * (i + fine * 4 * (j + fine * 4 * k))]).toBeCloseTo(field[i + 4 * (j + 4 * (k + 6 * t))], 5);
      }
    }
  });
  it('has no seam where time begins again, in value or in speed', () => {
    const [a, b] = [at(0.3), at(5.3)];
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 5));
    const h = 1e-2;
    const [before, now, after] = [at(5 - h), at(5), at(h)];
    for (let i = 0; i < size; i += 7) expect(Math.abs((after[i] - now[i]) / h - (now[i] - before[i]) / h)).toBeLessThan(0.25);
  });
  it('uses weights that add up to one and follow a straight line', () => {
    for (const t of [0, 0.2, 0.7]) {
      const w = between(t);
      expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      expect(w.reduce((a, b, i) => a + b * (i - 1), 0)).toBeCloseTo(t, 12);
    }
  });
});

describe('what the page brings with it', () => {
  it('packs and unpacks to within half a step', () => {
    const rng = makeRng(1);
    const dims = [3, 4, 5, 2];
    const field = Float32Array.from({ length: 120 }, () => rng.gaussian());
    const back = unpackField(dims, packField(dims, field, 0.05));
    field.forEach((v, i) => expect(Math.abs(v - back[i])).toBeLessThan(0.02501));
  });
  it('carries densities that agree with their totals at every stage', () => {
    const volumeOf = volume(SHIPPED.dims);
    expect(LAMP_SAMPLE).toHaveLength(FLOW_TIMES.length);
    LAMP_SAMPLE.forEach((packed, i) => {
      const twist = unpackField(SHIPPED.dims, packed.twist);
      const energy = unpackField(SHIPPED.dims, packed.energy);
      expect(twist).toHaveLength(volumeOf);
      // Each value is rounded by up to half a step, so a sum strays by about step·√(volume/12)
      const stray = 5 * packed.twist.step * Math.sqrt(volumeOf / 12);
      expect(Math.abs(twist.reduce((a, b) => a + b, 0) - packed.charge)).toBeLessThan(stray);
      const slack = packed.twist.step + packed.energy.step;
      let worst = Infinity;
      for (let x = 0; x < volumeOf; x++) worst = Math.min(worst, energy[x] - Math.abs(twist[x]));
      expect(worst).toBeGreaterThan(-slack);
      // Smoothing only ever lowers the action
      if (i) expect(packed.action).toBeLessThan(LAMP_SAMPLE[i - 1].action);
      expect(packed.action).toBeGreaterThan(Math.abs(packed.charge));
    });
  });
  // A change in the last digit of one cosine leads to another field, and computers differ in that digit. So this
  // holds only on the kind of machine that wrote the sample (an Apple one): CHECK_LAMP=1 npx vitest run <this file>
  it.runIf(process.env.CHECK_LAMP)('is the field of its seed, stage by stage', () => {
    const { stages } = run(SHIPPED);
    expect(LAMP_SAMPLE).toHaveLength(FLOW_TIMES.length);
    stages.forEach((stage, i) => {
      const packed = LAMP_SAMPLE[i];
      expect(packed.charge).toBeCloseTo(stage.charge, 2);
      expect(packed.action).toBeCloseTo(stage.action, 1);
      for (const key of ['twist', 'energy'] as const) {
        const back = unpackField(SHIPPED.dims, packed[key]);
        let worst = 0;
        for (let x = 0; x < back.length; x++) worst = Math.max(worst, Math.abs(back[x] - stage[key][x]));
        expect(worst).toBeLessThan(0.502 * packed[key].step);
      }
    });
  }, 60000);
});
